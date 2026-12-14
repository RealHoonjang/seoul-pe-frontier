import type { EvalPlan } from '../types';
import { MATE, RED, compose, foot, hand, screenShot, stand, task } from './frames';
import { SceneMap } from './kit';
import type { Frame, Other, Pt, RawFrame, Scene } from './types';

export const BASKET_SCENES: SceneMap = {};

/* ───────── 농구 종합 평가: 벽 패스 → 콘 드리블 → 골밑슛 ───────── */

const START: Pt = { x: 205, y: 398 };
const WALL: Pt = { x: 300, y: 392 };
const H = (h: Pt, face: 1 | -1 = 1): Pt => hand(h, face);

function courseFrames(): Frame[] {
  const f: Frame[] = [];
  f.push({ step: 0, dur: 1600, hero: START, ball: H(START), ballMode: 'held' });
  for (let i = 0; i < 3; i++) {
    f.push({ step: 1, dur: 520, hero: START, ball: WALL, ballMode: 'fly', timed: true });
    f.push({ step: 1, dur: 520, hero: START, ball: H(START), ballMode: 'fly', timed: true, gain: 1 });
  }
  const way: Pt[] = [{ x: 208, y: 345 }, { x: 152, y: 290 }, { x: 208, y: 228 }, { x: 152, y: 166 }];
  way.forEach((h, i) => {
    const face: 1 | -1 = i % 2 === 0 ? -1 : 1;
    f.push({ step: 2, dur: 700, hero: h, ball: H(h, face), ballMode: 'dribble', face, timed: true, gain: i < 3 ? 1 : 0 });
  });
  const shot: Pt = { x: 186, y: 112 };
  f.push({ step: 2, dur: 600, hero: shot, ball: H(shot), ballMode: 'dribble', timed: true });
  f.push({ step: 3, dur: 640, hero: shot, ball: { x: 180, y: 46 }, ballMode: 'fly', jump: true, timed: true });
  f.push({ step: 3, dur: 420, hero: shot, ball: { x: 180, y: 72 }, ballMode: 'drop', timed: true, burst: { at: { x: 180, y: 40 }, text: '성공!', ok: true }, gain: 1 });
  f.push({ step: 4, dur: 2600, hero: shot, ball: { x: 150, y: 128 }, ballMode: 'drop', overlay: 'record' });
  f.push({ step: 5, dur: 3000, hero: shot, ball: { x: 150, y: 128 }, ballMode: 'drop', overlay: 'level' });
  return f;
}

function courseSteps(plan: EvalPlan, timed: boolean) {
  const sc = plan.scoring;
  const levelA = (i: number) => sc[i]?.rows?.[0]?.male;
  return [
    { icon: '🎬', title: '준비', text: timed ? '정해진 구역에서 시작해요. 교사 패드의 모션 인식 타이머와 무선으로 연결돼 있어요.' : '정해진 구역에서 시작해요. 패스, 드리블, 슛 순서로 과제를 이어서 수행해요.' },
    { icon: '🏀', title: '패스', text: '체스트 패스·바운드 패스로 벽 패스 구역에 공을 보내요.' },
    { icon: '⛹️', title: '드리블', text: '정해진 구역의 콘 사이를 드리블하며 지나가요.' },
    { icon: '🎯', title: '슛', text: '마지막은 골밑슛으로 마무리해요.' },
    { icon: '⏱️', title: '기록', text: timed ? '성공한 과제 개수와 소요 시간이 패드에 자동으로 기록·누적돼요.' : '성공한 과제 개수를 세어 기록해요.' },
    {
      icon: '🏅',
      title: '성취수준',
      text: `기록에 따라 A~E가 정해져요.${levelA(0) ? ` 예) ${sc[0].title} ${levelA(0)}` : ''}${timed && levelA(1) ? ` · ${sc[1].title} ${levelA(1)}이면 A` : ''}`,
    },
  ];
}

const courseScene = (timed: boolean): Scene => ({
  aria: '캐릭터가 벽 패스, 콘 드리블, 골밑슛을 차례로 수행하는 장면',
  stage: { kind: 'basket' },
  ball: 'basket',
  frames: courseFrames(),
  hud: timed
    ? ({ timerSec, done }) => ({ left: ['⏱ 소요 시간', `${timerSec.toFixed(1)}초`], right: ['✅ 성공한 과제', `${done}개`] })
    : ({ done }) => ({ left: ['✅ 성공한 과제', `${done}개`], right: ['🏅 A 기준', '7개 이상'] }),
  recordLine: timed ? ({ timerSec, done }) => `성공 ${done}개 · ${timerSec.toFixed(1)}초` : ({ done }) => `성공한 과제 ${done}개`,
  hit: 0,
  steps: (plan) => courseSteps(plan, timed),
});

BASKET_SCENES['p-0ca7d5eba4'] = courseScene(true);
BASKET_SCENES['p-373fd69fb3'] = courseScene(false);

/* ───────── 농구 풀코트 정식 경기 ───────── */

const ME: Pt = { x: 180, y: 380 };
const MATES: Pt[] = [{ x: 100, y: 320 }, { x: 260, y: 320 }];
const FOES: Pt[] = [{ x: 150, y: 170 }, { x: 222, y: 190 }];
const ot = (extra: Other[] = []): Other[] => [
  ...MATES.map((at, i) => ({ at, color: MATE, num: String(i + 2) })),
  ...FOES.map((at, i) => ({ at, color: RED, num: String(i + 6), face: -1 as const })),
  ...extra,
];
const play = (goal: Pt, from: Pt, ok: boolean, tag: string): RawFrame[] => [
  { hero: ME, ball: hand(ME), ballMode: 'held', dur: 350, others: ot() },
  { hero: ME, ball: hand(MATES[0]), ballMode: 'fly', dur: 500, others: ot() },
  { hero: from, ball: hand(from), ballMode: 'dribble', moving: true, dur: 760, others: ot() },
  { hero: from, ball: goal, ballMode: 'fly', dur: 620, jump: true, pose: 'throw', others: ot(), pts: ok ? 1 : 0, gain: 0 },
  { hero: from, ball: { x: goal.x, y: goal.y + 30 }, ballMode: 'drop', dur: 400, others: ot(), burst: { at: goal, text: tag, ok } },
  { hero: ME, ball: hand(ME), ballMode: 'held', dur: 160, others: ot() },
];

BASKET_SCENES['p-66adbe5242'] = compose({
  aria: '캐릭터가 감독·선수·운영진 역할을 하며 농구 풀코트 경기를 하고 페어플레이와 팀 승률을 평가받는 장면',
  stage: { kind: 'basket', course: false },
  ball: 'basket',
  prep: { text: '남녀 각각 2팀으로 풀코트 경기를 3번 해요. 선수·운영진·감독 역할을 맡고, 교사는 체크리스트로 관찰해요.', hero: ME, others: ot() },
  tasks: [
    task('🧑‍🏫', '감독: AI 전술', 'AI 경기 분석 데이터(슈팅 차트)를 보고 상대 맞춤형 수비 전술을 세워 구글 설문지로 제출해요.', [
      screenShot({ title: 'AI 분석 · 상대 슈팅 차트', lines: ['상대 슛 성공 위치를 한눈에', '맞춤 수비 전술 활동지 제출'], badge: '전술' }, { hero: ME, ball: hand(ME), others: ot(), dur: 2400, gain: 1, bubble: '감독 역할!' }),
    ]),
    task('🏀', '선수: 경기 기여', '경기에 적극적으로 참여해 팀 경기력에 기여해요. 패스로 연결하고 슛을 던져요.', [
      ...play({ x: 180, y: 40 }, { x: 190, y: 150 }, true, '득점!'),
      ...play({ x: 182, y: 40 }, { x: 150, y: 120 }, true, '득점!'),
    ]),
    task('📋', '경기 운영', '경기를 운영하는 역할(기록·시간·심판)을 성실하고 정확하게 해요.', [
      screenShot({ title: '경기 기록지 · 슈팅 위치', lines: ['슛 위치·성공률을 수기로 기록', '경기 후 구글 시트에 입력'], badge: '기록' }, { hero: ME, ball: hand(ME), others: ot(), dur: 2400, gain: 1 }),
    ]),
    task('🤝', '페어플레이', '규칙을 지키고 팀 구호와 상호 인사를 하며 상대와 동료를 존중해요.', [
      { hero: ME, ball: null, ballMode: 'held', dur: 2000, pose: 'wave', gain: 1, bubble: { at: ME, text: '수고했어요!' }, others: ot() },
    ]),
  ],
  record: '경기 기여도, 경기 운영, 감독, 페어플레이, 팀 승률을 상·중·하로 평가해 합산해요.',
  recordLine: (s) => `팀 득점 ${s.pts}점 · 역할 ${s.done}가지 수행`,
  hud: (s) => ({ left: ['🏀 팀 득점', `${s.pts}점`], right: ['🎭 역할 수행', `${s.done}가지`] }),
});

void foot;
void stand;
