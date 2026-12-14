import type { Pt, Scene } from './types';
import type { Serve } from './frames';

/** 네트 코트에서 서브를 넣는 자리(엔드라인 밖) */
export const B0: Pt = { x: 150, y: 436 };
/** 자기 코트 가운데 */
export const OWN: Pt = { x: 180, y: 320 };

const POOL: Pt[] = [
  { x: 120, y: 118 }, { x: 205, y: 150 }, { x: 240, y: 104 }, { x: 100, y: 176 }, { x: 180, y: 128 },
  { x: 220, y: 188 }, { x: 140, y: 96 }, { x: 190, y: 164 }, { x: 90, y: 130 }, { x: 250, y: 150 },
];
const FAILS: { to: Pt; tag: string }[] = [
  { to: { x: 166, y: 232 }, tag: '네트' },
  { to: { x: 330, y: 150 }, tag: 'OUT' },
  { to: { x: 180, y: 52 }, tag: 'OUT' },
];

/** n 번의 서브 결과를 만든다. fails 는 실패하는 번호(0부터). */
export function serveSet(n: number, fails: number[] = [], o: { okTag?: string; pool?: Pt[] } = {}): Serve[] {
  const pool = o.pool ?? POOL;
  let f = 0;
  return Array.from({ length: n }, (_, i) => {
    if (fails.includes(i)) {
      const x = FAILS[f++ % FAILS.length];
      return { to: x.to, ok: false, tag: x.tag };
    }
    return { to: pool[i % pool.length], ok: true, tag: o.okTag ?? 'IN' };
  });
}

/** 9분할 구역 번호(1~9)의 가운데 좌표 */
export function zoneCenter(n: number): Pt {
  const c = (n - 1) % 3;
  const r = Math.floor((n - 1) / 3);
  return { x: 40 + c * 80 + 40, y: 70 + r * (160 / 3) + 27 };
}

/** 장면 하나를 모아 두는 상자 */
export type SceneMap = Record<string, Scene>;
