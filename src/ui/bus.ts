// 지도(Phaser)와 화면(DOM) 사이의 연락용 작은 이벤트 통
type Fn = (data?: any) => void;
const map = new Map<string, Set<Fn>>();
export const bus = {
  on(evt: string, fn: Fn) { (map.get(evt) ?? map.set(evt, new Set()).get(evt)!).add(fn); return () => map.get(evt)?.delete(fn); },
  emit(evt: string, data?: unknown) { map.get(evt)?.forEach((fn) => fn(data)); },
};
