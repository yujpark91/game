// Firebase 실시간 연동 모듈
// - 익명 로그인으로 플레이어마다 고유 uid 를 받습니다.
// - Firestore 구조
//     rooms/{roomId}                  방 공용 상태 (누구나 읽기/쓰기, 로그인 필요)
//     rooms/{roomId}/players/{uid}    플레이어별 상태 (본인만 쓰기, 같은 방 누구나 읽기)
// - 접속 표시: 20초마다 lastSeen 갱신, 60초 넘게 소식이 없으면 접속 끊긴 것으로 봅니다.
//
// 사용 예)
//   const room = await joinRoom('lobby', '유준', { x: 100, y: 100 });
//   room.onPlayers((players) => { ... });   // 나 포함 접속 중인 모든 플레이어
//   room.setState({ x: 120 });               // 내 상태 일부만 바꿔도 됨 (자동으로 묶어서 전송)
//   room.onRoom((data) => { ... });          // 방 공용 상태
//   room.setRoom({ round: 2 });
//   await room.leave();

import { firebaseConfig, FIREBASE_SDK_VERSION } from './firebaseConfig';

export type State = Record<string, unknown>;

export interface Player {
  uid: string;
  name: string;
  state: State;
  lastSeen: number; // ms
  online: boolean;
  isMe: boolean;
}

export interface Room {
  readonly roomId: string;
  readonly uid: string;
  setState(partial: State): void;
  setName(name: string): Promise<void>;
  onPlayers(cb: (players: Player[]) => void, opts?: { includeOffline?: boolean }): () => void;
  setRoom(partial: State): Promise<void>;
  onRoom(cb: (data: State) => void): () => void;
  leave(): Promise<void>;
}

const HEARTBEAT_MS = 20_000;
const OFFLINE_AFTER_MS = 60_000;
const SEND_INTERVAL_MS = 250; // 상태 전송 최소 간격 (무료 요금제 쓰기 횟수 절약)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface Sdk {
  auth: Any;
  db: Any;
  fs: Any;
  authMod: Any;
}

let sdkPromise: Promise<Sdk> | null = null;

function loadSdk(): Promise<Sdk> {
  if (sdkPromise) return sdkPromise;
  sdkPromise = (async () => {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
    const [appMod, authMod, fs] = await Promise.all([
      import(/* @vite-ignore */ `${base}/firebase-app.js`),
      import(/* @vite-ignore */ `${base}/firebase-auth.js`),
      import(/* @vite-ignore */ `${base}/firebase-firestore.js`),
    ]);
    const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
    const auth = authMod.getAuth(app);
    const db = fs.getFirestore(app);
    return { auth, db, fs, authMod };
  })();
  sdkPromise.catch(() => { sdkPromise = null; });
  return sdkPromise;
}

/** 익명 로그인 후 내 uid 를 돌려줍니다. 같은 브라우저에서는 uid 가 유지됩니다. */
export async function connect(): Promise<string> {
  const { auth, authMod } = await loadSdk();
  if (auth.currentUser) return auth.currentUser.uid;
  const existing: string | null = await new Promise((resolve) => {
    const off = authMod.onAuthStateChanged(auth, (u: Any) => { off(); resolve(u ? u.uid : null); });
  });
  if (existing) return existing;
  const cred = await authMod.signInAnonymously(auth);
  return cred.user.uid;
}

export async function getSdk() { const s = await loadSdk(); return s; }

function toMillis(v: Any): number {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v === 'number') return v;
  return 0;
}

/** 방에 들어갑니다. 방이 없으면 자동으로 생깁니다. */
export async function joinRoom(roomId: string, name: string, initialState: State = {}): Promise<Room> {
  const uid = await connect();
  const { db, fs } = await loadSdk();

  const roomRef = fs.doc(db, 'rooms', roomId);
  const playersRef = fs.collection(db, 'rooms', roomId, 'players');
  const meRef = fs.doc(db, 'rooms', roomId, 'players', uid);

  await fs.setDoc(meRef, {
    name,
    state: initialState,
    online: true,
    joinedAt: fs.serverTimestamp(),
    lastSeen: fs.serverTimestamp(),
  }, { merge: true });

  // --- 내 상태 전송 (짧은 시간 안의 변경은 하나로 묶음) ---
  let pending: State | null = null;
  let lastSent = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let left = false;

  const flush = () => {
    timer = null;
    if (!pending || left) return;
    const patch: State = { lastSeen: fs.serverTimestamp() };
    for (const [k, v] of Object.entries(pending)) patch[`state.${k}`] = v;
    pending = null;
    lastSent = Date.now();
    fs.updateDoc(meRef, patch).catch((e: unknown) => console.warn('[realtime] 상태 전송 실패', e));
  };

  const setState = (partial: State) => {
    if (left) return;
    pending = { ...(pending ?? {}), ...partial };
    if (timer) return;
    const wait = Math.max(0, SEND_INTERVAL_MS - (Date.now() - lastSent));
    timer = setTimeout(flush, wait);
  };

  // --- 접속 유지 ---
  const beat = () => {
    if (left) return;
    fs.updateDoc(meRef, { online: true, lastSeen: fs.serverTimestamp() })
      .catch((e: unknown) => console.warn('[realtime] 접속 갱신 실패', e));
  };
  const heartbeat = setInterval(beat, HEARTBEAT_MS);
  const onVisible = () => { if (document.visibilityState === 'visible') beat(); };
  document.addEventListener('visibilitychange', onVisible);
  const onPageHide = () => { if (!left) fs.updateDoc(meRef, { online: false }).catch(() => {}); };
  window.addEventListener('pagehide', onPageHide);

  // --- 구독 관리 ---
  const unsubs = new Set<() => void>();

  const onPlayers = (cb: (players: Player[]) => void, opts: { includeOffline?: boolean } = {}) => {
    let latest: Player[] = [];
    const emit = () => {
      const now = Date.now();
      const withOnline = latest.map((p) => ({ ...p, online: p.isMe || now - p.lastSeen < OFFLINE_AFTER_MS }));
      cb(opts.includeOffline ? withOnline : withOnline.filter((p) => p.online));
    };
    const off = fs.onSnapshot(playersRef, (snap: Any) => {
      latest = snap.docs
        .map((d: Any) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return {
            uid: d.id,
            name: String(data.name ?? ''),
            state: (data.state ?? {}) as State,
            lastSeen: data.online === false ? 0 : toMillis(data.lastSeen),
            online: true,
            isMe: d.id === uid,
          } as Player;
        });
      emit();
    }, (e: unknown) => console.warn('[realtime] 플레이어 목록 구독 실패', e));
    // 아무 변화가 없어도 오래 조용한 플레이어를 목록에서 빼기 위해 주기적으로 다시 알림
    const tick = setInterval(emit, 10_000);
    const unsub = () => { off(); clearInterval(tick); unsubs.delete(unsub); };
    unsubs.add(unsub);
    return unsub;
  };

  const onRoom = (cb: (data: State) => void) => {
    const off = fs.onSnapshot(roomRef, (snap: Any) => {
      cb((snap.exists() ? snap.data({ serverTimestamps: 'estimate' }) : {}) as State);
    }, (e: unknown) => console.warn('[realtime] 방 상태 구독 실패', e));
    const unsub = () => { off(); unsubs.delete(unsub); };
    unsubs.add(unsub);
    return unsub;
  };

  const setRoom = async (partial: State) => {
    await fs.setDoc(roomRef, { ...partial, updatedAt: fs.serverTimestamp() }, { merge: true });
  };

  const setName = async (newName: string) => {
    await fs.updateDoc(meRef, { name: newName, lastSeen: fs.serverTimestamp() });
  };

  const leave = async () => {
    if (left) return;
    if (timer) { clearTimeout(timer); flush(); }
    left = true;
    clearInterval(heartbeat);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('pagehide', onPageHide);
    for (const u of [...unsubs]) u();
    await fs.updateDoc(meRef, { online: false }).catch(() => {});
  };

  return { roomId, uid, setState, setName, onPlayers, setRoom, onRoom, leave };
}
