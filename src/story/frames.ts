import type { EvalPlan } from '../types';
import type { BallKind, Other, Pose, Pt, RawFrame, Scene, Screen, Stage, Stat, Task, Tool } from './types';

/* ───────── 좌표·색 ───────── */

export const hand = (p: Pt, face: 1 | -1 = 1): Pt => ({ x: p.x + 15 * face, y: p.y - 12 });
export const above = (p: Pt, h = 90): Pt => ({ x: p.x + 10, y: p.y - 14 - h });
export const foot = (p: Pt, face: 1 | -1 = 1): Pt => ({ x: p.x + 14 * face, y: p.y - 2 });

export const MATE = '#0ca678';
export const RED = '#e03131';
export const PINK = '#d6336c';
export const GOLD = '#f08c00';

export type Player = { at: Pt; color?: string; num?: string; face?: 1 | -1; tool?: Tool };
const toOther = (p: Player, i: number): Other => ({ at: p.at, color: p.color, num: p.num ?? String(i + 1), face: p.face, tool: p.tool });

/* ───────── 장면 조각(프레임 만들기) ───────── */

export type Serve = { to: Pt; ok: boolean; tag: string; pts?: number; zone?: number };

/** 한 자리에서 공을 보내고(서브·던지기) 결과를 표시한다. */
export function shots(
  from: Pt,
  list: Serve[],
  o: { others?: Other[]; tool?: Tool; pose?: Pose; fly?: number; face?: 1 | -1; count?: 'gain' | 'pts'; screen?: Screen } = {},
): RawFrame[] {
  const fd = o.fly ?? 560;
  const base = { hero: from, others: o.others, tool: o.tool, face: o.face };
  const out: RawFrame[] = [];
  list.forEach((s) => {
    out.push({ ...base, dur: fd, ball: s.to, ballMode: 'fly', gain: o.count === 'pts' ? 0 : s.ok ? 1 : 0, tries: 1, pts: o.count === 'pts' ? (s.pts ?? (s.ok ? 1 : 0)) : s.pts, screen: o.screen, pose: o.pose ?? (o.tool === 'racket' ? 'hit' : 'throw') });
    out.push({ ...base, dur: 280, ball: s.to, ballMode: 'drop', burst: { at: s.to, text: s.tag, ok: s.ok }, mark: s.zone });
    out.push({ ...base, dur: 160, ball: hand(from, o.face ?? 1), ballMode: 'held' });
  });
  return out;
}

/** 여러 명이 공을 주고받는다. seq 는 공을 가진 선수의 순서. */
export function rally(
  players: Player[],
  seq: number[],
  o: {
    dur?: number;
    countAll?: boolean;
    final?: { to: Pt; ok: boolean; tag: string; pts?: number; opp?: number; gain?: number; tries?: number };
    gainHop?: 'gain' | 'pts';
    netY?: number;
    tool?: Tool;
    pose?: Pose;
  } = {},
): RawFrame[] {
  const dur = o.dur ?? 520;
  const netY = o.netY ?? 230;
  const hero = players[0];
  const others = players.slice(1).map((p, i) => toOther(p, i + 1));
  const base = { hero: hero.at, others, tool: o.tool ?? hero.tool, face: hero.face };
  const out: RawFrame[] = [];
  out.push({ ...base, dur: 380, ball: hand(players[seq[0]].at), ballMode: 'held' });
  for (let i = 0; i < seq.length - 1; i++) {
    const a = players[seq[i]];
    const b = players[seq[i + 1]];
    const cross = (a.at.y < netY) !== (b.at.y < netY);
    out.push({ ...base, dur, ball: hand(b.at), ballMode: 'fly', gain: o.gainHop === 'pts' ? 0 : o.countAll || cross ? 1 : 0, pts: o.gainHop === 'pts' && (o.countAll || cross) ? 1 : undefined, pose: seq[i] === 0 ? o.pose : undefined });
  }
  if (o.final) {
    const f = o.final;
    out.push({ ...base, dur, ball: f.to, ballMode: 'fly', gain: f.gain ?? (f.ok ? 1 : 0), pts: f.pts, opp: f.opp, tries: f.tries ?? 1 });
    out.push({ ...base, dur: 420, ball: f.to, ballMode: 'drop', burst: { at: f.to, text: f.tag, ok: f.ok } });
  }
  return out;
}

/** 제자리에서 공을 위로 띄워 연속으로 받는다(토스·패스). */
export function solo(p: Pt, n: number, o: { height?: number; dur?: number; tool?: Tool; others?: Other[]; count?: 'gain' | 'pts'; track?: boolean[]; screen?: (i: number) => Screen } = {}): RawFrame[] {
  const d = o.dur ?? 400;
  const out: RawFrame[] = [{ hero: p, ball: hand(p), ballMode: 'held', dur: 300, others: o.others }];
  for (let i = 0; i < n; i++) {
    out.push({ hero: p, ball: above(p, o.height ?? 90), ballMode: 'fly', dur: d, tool: o.tool, others: o.others, pose: 'squat', screen: o.screen?.(i) });
    const okRep = o.track ? o.track[i % o.track.length] : true;
    out.push({
      hero: p,
      ball: hand(p),
      ballMode: 'fly',
      dur: d,
      tool: o.tool,
      others: o.others,
      screen: o.screen?.(i),
      gain: o.count === 'pts' ? 0 : o.track ? (okRep ? 1 : 0) : 1,
      pts: o.count === 'pts' || o.track ? (okRep ? 1 : 0) : undefined,
      tries: o.track ? 1 : undefined,
    });
  }
  return out;
}

/** 배팅 티 위의 공을 치는 장면 */
export function batting(home: Pt, tee: Pt, list: { to: Pt; ok: boolean; tag: string }[]): RawFrame[] {
  const out: RawFrame[] = [];
  list.forEach((s) => {
    out.push({ hero: home, ball: tee, ballMode: 'held', dur: 340, tool: 'bat', pose: 'swing' });
    out.push({ hero: home, ball: s.to, ballMode: 'fly', dur: 720, tool: 'bat', gain: s.ok ? 1 : 0, tries: 1 });
    out.push({ hero: home, ball: s.to, ballMode: 'drop', dur: 300, tool: 'bat', burst: { at: s.to, text: s.tag, ok: s.ok } });
    out.push({ hero: home, ball: tee, ballMode: 'held', dur: 160, tool: 'bat' });
  });
  return out;
}

/** 길을 따라 이동(드리블·달리기) */
export function route(
  points: Pt[],
  o: { ballAt?: (p: Pt, i: number) => Pt | null; mode?: 'dribble' | 'held'; dur?: number; timed?: boolean; others?: Other[]; pose?: Pose; gain?: number } = {},
): RawFrame[] {
  return points.map((p, i) => ({
    hero: p,
    ball: o.ballAt ? o.ballAt(p, i) : foot(p, i % 2 ? 1 : -1),
    ballMode: o.mode ?? 'dribble',
    face: (i % 2 ? 1 : -1) as 1 | -1,
    moving: true,
    dur: o.dur ?? 620,
    timed: o.timed,
    others: o.others,
    pose: o.pose,
    gain: o.gain,
  }));
}

export type Move = { label: string; pose: Pose; ok: boolean; line?: string; badge?: string };

/** 동작을 하나씩 수행하고 화면(웹앱·AI)이 판정한다. */
export function moves(list: Move[], o: { at?: Pt; screenTitle: string; dur?: number; tool?: Tool; others?: Other[]; ball?: Pt | null }): RawFrame[] {
  const at = o.at ?? { x: 180, y: 350 };
  const d = o.dur ?? 900;
  const out: RawFrame[] = [];
  list.forEach((m) => {
    out.push({ hero: at, ball: o.ball ?? null, ballMode: 'held', dur: d, pose: m.pose, tool: o.tool, others: o.others, bubble: { at, text: m.label } });
    out.push({
      hero: at,
      ball: o.ball ?? null,
      ballMode: 'held',
      dur: 800,
      tool: o.tool,
      others: o.others,
      gain: m.ok ? 1 : 0,
      tries: 1,
      screen: { title: o.screenTitle, lines: [m.label, m.line ?? ''].filter(Boolean), badge: m.badge ?? (m.ok ? '성공' : '다시'), ok: m.ok },
    });
  });
  return out;
}

/** 줄넘기 뛰기 */
export function hops(n: number, hero: Pt, o: { others?: Other[]; dur?: number } = {}): RawFrame[] {
  return Array.from({ length: n }, () => ({ hero, ball: null, ballMode: 'held' as const, dur: o.dur ?? 300, pose: 'hop' as Pose, rope: true, gain: 1, others: o.others }));
}

/** 화면 카드만 보여 주는 장면 */
export function screenShot(screen: Screen, o: { hero?: Pt; dur?: number; pose?: Pose; bubble?: string; ball?: Pt | null; others?: Other[]; gain?: number; tries?: number; pts?: number; tool?: Tool } = {}): RawFrame {
  const hero = o.hero ?? { x: 180, y: 350 };
  return {
    hero,
    ball: o.ball ?? null,
    ballMode: 'held',
    dur: o.dur ?? 1800,
    pose: o.pose,
    screen,
    others: o.others,
    tool: o.tool,
    bubble: o.bubble ? { at: hero, text: o.bubble } : undefined,
    gain: o.gain,
    tries: o.tries,
    pts: o.pts,
  };
}

/** 말풍선과 함께 서 있는 장면 */
export function stand(hero: Pt, o: { dur?: number; bubble?: string; pose?: Pose; others?: Other[]; ball?: Pt | null; tool?: Tool; gain?: number; timed?: boolean; moving?: boolean; mark?: number; lit?: number } = {}): RawFrame {
  return {
    hero,
    ball: o.ball === undefined ? null : o.ball,
    ballMode: 'held',
    dur: o.dur ?? 900,
    pose: o.pose,
    others: o.others,
    tool: o.tool,
    bubble: o.bubble ? { at: hero, text: o.bubble } : undefined,
    gain: o.gain,
    timed: o.timed,
    moving: o.moving,
    mark: o.mark,
    lit: o.lit,
  };
}

/* ───────── 장면 조립 ───────── */

const num = (n: number) => (Number.isFinite(n) ? n : 0);

export const HUD = {
  timeCount: (label = '성공한 과제', unit = '개') => (s: Stat) => ({
    left: ['⏱ 소요 시간', `${num(s.timerSec).toFixed(1)}초`] as [string, string],
    right: [`✅ ${label}`, `${s.done}${unit}`] as [string, string],
  }),
  triesCount: (total: number, label = '성공한 개수', tryLabel = '시도', unit = '개') => (s: Stat) => ({
    left: [`🎯 ${tryLabel}`, `${s.tries}/${total}회`] as [string, string],
    right: [`✅ ${label}`, `${s.done}${unit}`] as [string, string],
  }),
  count: (left: string, right: string, lUnit = '회', rUnit = '개') => (s: Stat) => ({
    left: [left, `${s.tries}${lUnit}`] as [string, string],
    right: [right, `${s.done}${rUnit}`] as [string, string],
  }),
  timeOnly: (label = '✅ 성공', unit = '개') => (s: Stat) => ({
    left: ['⏱ 경과 시간', `${num(s.timerSec).toFixed(1)}초`] as [string, string],
    right: [label, `${s.done}${unit}`] as [string, string],
  }),
  score: (me = '우리 팀', foe = '상대', rightLabel = '🎯 득점') => (s: Stat) => ({
    left: [`🏆 ${me} : ${foe}`, `${s.pts} : ${s.opp}`] as [string, string],
    right: [rightLabel, `${s.done}회`] as [string, string],
  }),
  points: (label = '🏆 합계 점수') => (s: Stat) => ({
    left: ['🎯 시도', `${s.tries}회`] as [string, string],
    right: [label, `${s.pts}점`] as [string, string],
  }),
};

export type Spec = {
  aria: string;
  stage: Stage;
  ball: BallKind;
  prep: { text: string; hero: Pt; ball?: Pt | null; tool?: Tool; others?: Other[]; screen?: Screen; bubble?: string; pose?: Pose };
  tasks: Task[];
  record: string;
  recordLine: (s: Stat) => string;
  hud: Scene['hud'];
  timeScale?: number;
  levelText?: string;
  hit?: number;
};

export function compose(spec: Spec): Scene {
  const prep = spec.prep;
  const frames: Scene['frames'] = [
    {
      step: 0,
      dur: 1600,
      hero: prep.hero,
      ball: prep.ball === undefined ? hand(prep.hero) : prep.ball,
      ballMode: 'held',
      tool: prep.tool,
      others: prep.others,
      screen: prep.screen,
      pose: prep.pose,
      bubble: prep.bubble ? { at: prep.hero, text: prep.bubble } : undefined,
    },
  ];
  spec.tasks.forEach((t, i) => t.frames.forEach((f) => frames.push({ ...f, step: i + 1 })));
  const lastIdx = frames.length - 1;
  const last = frames[lastIdx];
  const calm = { hero: last.hero, ball: last.ball, ballMode: 'held' as const, others: last.others, tool: last.tool };
  const nTask = spec.tasks.length;
  frames.push({ ...calm, step: nTask + 1, dur: 2600, overlay: 'record' });
  frames.push({ ...calm, step: nTask + 2, dur: 3000, overlay: 'level' });

  return {
    aria: spec.aria,
    stage: spec.stage,
    ball: spec.ball,
    frames,
    timeScale: spec.timeScale,
    hud: spec.hud,
    recordLine: spec.recordLine,
    hit: spec.hit,
    steps: (plan: EvalPlan) => {
      const row = plan.scoring[0]?.rows?.[0];
      const ex = row && row.male && row.male.length <= 30 ? ` 예) ${row.male} → ${row.level}` : '';
      return [
        { icon: '🎬', title: '준비', text: spec.prep.text },
        ...spec.tasks.map((t) => ({ icon: t.icon, title: t.title, text: t.text })),
        { icon: '⏱️', title: '기록', text: spec.record },
        { icon: '🏅', title: '성취수준', text: spec.levelText ?? `기록에 따라 성취수준이 정해져요.${ex}` },
      ];
    },
  };
}

export const task = (icon: string, title: string, text: string, frames: RawFrame[]): Task => ({ icon, title, text, frames });
