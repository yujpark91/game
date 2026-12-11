// 서버 채팅: rooms/{서버}/messages 에 글을 쌓고, 최근 50개만 구독한다 (무료 요금제 읽기 횟수 절약)
import { getSdk, connect } from './realtime';
import { profile } from '../state';

export interface Msg { id: string; uid: string; name: string; text: string; at: number }
type Any = any;

let myUid = '';
export const myChatUid = () => myUid;

export async function sendMessage(text: string) {
  const t = text.trim().slice(0, 200);
  if (!t) return;
  myUid = await connect();
  const { db, fs } = await getSdk();
  await fs.addDoc(fs.collection(db, 'rooms', profile.server, 'messages'), {
    uid: myUid, name: profile.name, text: t, createdAt: fs.serverTimestamp(),
  });
}

/** 최근 메시지를 실시간으로 받는다. onError 는 규칙 미게시 등으로 읽을 수 없을 때 */
export async function watchMessages(cb: (msgs: Msg[]) => void, onError: (e: unknown) => void) {
  try {
    myUid = await connect();
    const { db, fs } = await getSdk();
    const q = fs.query(fs.collection(db, 'rooms', profile.server, 'messages'), fs.orderBy('createdAt', 'desc'), fs.limit(50));
    return fs.onSnapshot(q, (snap: Any) => {
      const list: Msg[] = snap.docs.map((d: Any) => {
        const v = d.data({ serverTimestamps: 'estimate' });
        return { id: d.id, uid: String(v.uid ?? ''), name: String(v.name ?? ''), text: String(v.text ?? ''), at: v.createdAt?.toMillis?.() ?? Date.now() };
      }).reverse();
      cb(list);
    }, onError);
  } catch (e) { onError(e); return () => {}; }
}
