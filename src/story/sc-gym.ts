import { MATE, PINK, RED, compose, hops, moves, route, screenShot, stand, task } from './frames';
import type { Move } from './frames';
import { PAD_POS } from './art';
import { SceneMap } from './kit';
import type { Other, Pose, Pt, RawFrame, Stage } from './types';

export const GYM_SCENES: SceneMap = {};

const C: Pt = { x: 180, y: 350 };
const gym = (variant: Extract<Stage, { kind: 'gym' }>['variant'] = 'plain', label?: string): Stage => ({ kind: 'gym', variant, label });
const pctMoves = (labels: string[], poses: Pose[], pcts: number[], limit = 80): Move[] =>
  labels.map((label, i) => ({ label, pose: poses[i % poses.length], ok: pcts[i] >= limit, line: `일치도 ${pcts[i]}%`, badge: `${pcts[i]}%` }));
const mate = (at: Pt, color = MATE, num = '2', extra: Partial<Other> = {}): Other => ({ at, color, num, ...extra });

/* 청소년 체조 — 동작 비교 웹앱 (중1) */
const youthLabels = Array.from({ length: 10 }, (_, i) => `${i + 1}번 동작`);
GYM_SCENES['p-e3b8d452de'] = compose({
  aria: '캐릭터가 청소년체조 10개 동작을 하고 교사 시범 영상과 비교하는 웹앱이 일치도를 판정하는 장면',
  stage: gym('mat'),
  ball: 'none',
  prep: { text: '교사 시범 영상과 내 영상을 같은 음악 시작점에 맞춰 나란히 놓고 비교해요.', hero: C, ball: null },
  tasks: [
    task('🎞️', '시범 영상 맞춰 보기', '시범 영상과 내 영상을 겹쳐 보며 팔·다리 각도와 타이밍 차이를 확인해요.', [
      screenShot({ title: '동작비교분석 웹앱', lines: ['교사 시범 ▶  |  내 영상 ▶', '음악 시작점에 맞춰 겹쳐 재생'], badge: '비교' }, { hero: C, dur: 2200, pose: 'wave' }),
    ]),
    task('🧮', '10동작 판정', '동작 구간마다 관절 각도 일치도를 계산해요. 80% 이상이면 성공(1점)이에요.', moves(pctMoves(youthLabels, ['wave', 'squat', 'spin', 'wave', 'hop', 'balance', 'wave', 'squat', 'hop', 'wave'], [92, 88, 95, 81, 76, 90, 85, 93, 84, 89]), { screenTitle: '관절 각도 일치도', dur: 520 })),
  ],
  record: '성공한 동작 수(최대 10점)가 점수가 되고, 1차·2차 영상을 비교해 향상도를 기록해요.',
  recordLine: (s) => `${s.tries}개 동작 중 ${s.done}개 성공`,
  hud: (s) => ({ left: ['🤸 판정한 동작', `${s.tries}/10개`], right: ['✅ 성공', `${s.done}개`] }),
});

/* 마루 운동 (중2) */
const floorLabels = ['T 발란스', '360도 턴', '앞구르기', '뒤구르기', '다리벌려 앞구르기', '다리벌려 뒤구르기'];
GYM_SCENES['p-7004643075'] = compose({
  aria: '캐릭터가 마루 운동 6동작을 하고 짝이 촬영한 영상을 분석 웹앱이 전문가 시범과 비교하는 장면',
  stage: gym('mat'),
  ball: 'none',
  prep: { text: '2인 1조로 짝이 디벗으로 촬영해 줘요. 웹앱이 내 영상과 전문가 시범을 비교해요.', hero: C, ball: null, others: [mate({ x: 56, y: 400 }, MATE, '2')], bubble: '촬영해 줘!' },
  tasks: [
    task('🤸', '6동작 수행', 'T발란스, 360도 턴, 앞구르기, 뒤구르기, 다리벌려 앞·뒤구르기를 해요. 일치도 80% 이상이면 성공이에요.', moves(pctMoves(floorLabels, ['balance', 'spin', 'roll', 'roll', 'roll', 'roll'], [88, 91, 84, 79, 86, 90]), { screenTitle: '전문가 시범 일치도', dur: 1000, others: [mate({ x: 56, y: 400 }, MATE, '2')] })),
    task('🤖', 'AI 분석', '멀티모달 AI가 두 영상을 함께 보고 손 짚는 위치, 무릎 굽힘 같은 문제점을 설명해 줘요.', [
      screenShot({ title: '멀티모달 AI 분석', lines: ['뒤구르기: 손 짚는 위치가 멀어요', '→ 귀 옆에 손바닥을 두고 밀어 보세요'], badge: '피드백' }, { hero: C, dur: 2600, bubble: '아하!', others: [mate({ x: 56, y: 400 }, MATE, '2')] }),
    ]),
  ],
  record: '성공한 동작의 개수(5개 이상이면 A)로 평가해요. 관절 인식이 안 되면 교사가 영상을 보고 판정해요.',
  recordLine: (s) => `6동작 중 ${s.done}개 성공`,
  hud: (s) => ({ left: ['🤸 수행한 동작', `${s.tries}/6개`], right: ['✅ 성공', `${s.done}개`] }),
});

/* 모션탭 민첩성 (초4) */
const START: Pt = { x: 180, y: 430 };
const padTouch = (i: number): Pt => ({ x: PAD_POS[i].x, y: PAD_POS[i].y + 30 });
const postures: { label: string; pose: Pose; ok: boolean }[] = [
  { label: '서서 출발', pose: 'none', ok: true },
  { label: '앉아서 출발', pose: 'sit', ok: true },
  { label: '누워서 출발', pose: 'lie', ok: false },
];
const reaction: RawFrame[] = postures.flatMap((p) => [
  stand(START, { dur: 650, pose: p.pose, bubble: p.label }),
  stand(START, { dur: 350, pose: p.pose, lit: 1 }),
  { ...stand(padTouch(1), { dur: 780, lit: 1, moving: true, timed: true }), face: 1 as const },
  { ...stand(padTouch(1), { dur: 520, bubble: p.ok ? '기록 단축!' : '조금만 더!', timed: true }), pts: p.ok ? 1 : 0 },
]);
const mole = [0, 5, 2, 7, 3, 8, 1, 4, 6, 2, 0, 5];
GYM_SCENES['p-332720fd92'] = compose({
  aria: '캐릭터가 모션탭 신호에 반응해 세 가지 자세로 출발하고, 두더지 잡기로 불이 켜진 패드를 빠르게 터치하는 장면',
  stage: gym('pads'),
  ball: 'none',
  prep: { text: '바닥의 모션탭이 불규칙하게 켜져요. 켜진 탭에 빠르게 반응해 터치해요.', hero: START, ball: null },
  tasks: [
    task('⚡', '신호에 반응해 출발', '서서·앉아서·누워서 출발해 켜진 모션탭까지 달려가요. 1차보다 2차 기록이 줄어드는지 봐요.', reaction),
    task('🔨', '두더지 잡기', '제한 시간(30초) 동안 불규칙하게 켜지는 모션탭을 가능한 많이 터치해요.', mole.map((idx) => ({ ...stand(padTouch(idx), { dur: 560, lit: idx, moving: true }), gain: 1, tries: 1 }))),
    task('📈', '기록 비교', '1·2차 플레이 시간과 터치 성공 횟수를 비교해 나의 강점과 보완점을 설명해요.', [
      screenShot({ title: '모션탭 기록', lines: ['서서 · 앉아서 · 누워서 1차 → 2차', '두더지 잡기 터치 성공 횟수'], bars: [0.9, 0.7, 0.85, 0.65, 0.7, 0.5], badge: '비교' }, { hero: padTouch(4), dur: 2400, bubble: '빨라졌어!' }),
    ]),
  ],
  record: '자세별 기록 단축 개수와 두더지 잡기 터치 성공 횟수로 평가해요.',
  recordLine: (s) => `기록 단축 ${s.pts}가지 · 터치 ${s.done}개`,
  hud: (s) => ({ left: ['⚡ 기록 단축', `${s.pts}/3가지`], right: ['🔨 터치 성공', `${s.done}개`] }),
  timeScale: 1.6,
});

/* 단체줄넘기 (중3) */
const TURN_L: Pt = { x: 62, y: 372 };
const TURN_R: Pt = { x: 298, y: 372 };
const turners: Other[] = [mate(TURN_L, MATE, '2', { pose: 'wave' }), mate(TURN_R, MATE, '3', { pose: 'wave', face: -1 })];
const jumpers = (hero: Pt): Other[] => [...turners, mate({ x: hero.x - 50, y: 372 }, PINK, '4', { pose: 'hop' }), mate({ x: hero.x + 50, y: 372 }, PINK, '5', { pose: 'hop' })];
const figure8: Pt[] = [{ x: 140, y: 372 }, { x: 180, y: 346 }, { x: 220, y: 372 }, { x: 180, y: 398 }];
const group8: RawFrame[] = Array.from({ length: 16 }, (_, i) => ({
  hero: figure8[i % 4],
  ball: null,
  ballMode: 'held' as const,
  dur: 420,
  pose: 'hop' as const,
  rope: true,
  moving: true,
  timed: true,
  gain: 1,
  others: jumpers(figure8[i % 4]),
}));
GYM_SCENES['p-c6b1cc6b59'] = compose({
  aria: '조원들이 줄잡이 둘이 돌리는 긴 줄 사이로 단체 8자 뛰기를 2분 동안 하는 장면',
  stage: gym('rope', '단체 8자 뛰기'),
  ball: 'none',
  prep: { text: '한 반을 3개 조로 나눠요. 줄잡이 두 명이 줄을 돌리고, 나머지가 줄 사이로 들어가 뛰어요.', hero: figure8[0], ball: null, others: jumpers(figure8[0]) },
  tasks: [
    task('🎵', '리듬 맞추기', '태블릿의 AI 줄넘기 리듬 프로그램이 분당 박자를 세어 주고 난이도를 조절해요.', [
      screenShot({ title: 'AI 줄넘기 리듬', lines: ['분당 박자(BPM) 카운트', '난이도: 120 → 140 BPM'], badge: 'BPM 120' }, { hero: figure8[0], dur: 2200, others: jumpers(figure8[0]) }),
    ]),
    task('♾️', '단체 8자 뛰기', '줄 사이로 들어가 8자를 그리며 뛰어요. 2분 동안 실수 없이 이어 가는 횟수를 세요.', group8),
    task('🔄', '줄잡이 교대', '3회 시도하는 동안 매번 줄잡이를 바꿔요. 그중 좋은 기록 2개를 합산해요.', [
      { hero: TURN_L, ball: null, ballMode: 'held', dur: 1800, pose: 'wave', bubble: { at: TURN_L, text: '줄잡이 교대!' }, others: [mate(TURN_R, MATE, '3', { pose: 'wave', face: -1 }), mate({ x: 180, y: 372 }, PINK, '4', { pose: 'hop' }), mate({ x: 140, y: 372 }, MATE, '5', { pose: 'hop' })] },
    ]),
  ],
  record: '3회 중 좋은 기록 2개를 합산해 점수를 차등해서 줘요.',
  recordLine: (s) => `8자 뛰기 ${s.done}회 성공`,
  hud: (s) => ({ left: ['⏱ 경과 시간', `${s.timerSec.toFixed(0)}초`], right: ['✅ 8자 뛰기', `${s.done}회`] }),
  timeScale: 17,
});

/* 모션 인식 줄넘기 (초5) */
const ropeHero: Pt = { x: 180, y: 380 };
GYM_SCENES['p-e1353b60e7'] = compose({
  aria: '캐릭터가 모션 인식 기기 앞에서 줄넘기를 하고 정확한 자세로 인식된 횟수와 시간이 기록되는 장면',
  stage: gym('rope', '스마트 체육 교실 인식 구역'),
  ball: 'none',
  prep: { text: '스마트 체육 교실의 인식 구역 안에서 줄넘기를 해요. 같은 모둠 친구가 기록을 확인해요.', hero: ropeHero, ball: null, others: [mate({ x: 292, y: 410 }, MATE, '2')] },
  tasks: [
    task('🪢', '정확한 자세로 뛰기', '기기가 정확한 자세로 인식한 횟수만 성공으로 세요. 2회 중 더 좋은 기록을 써요.', hops(22, ropeHero, { dur: 300, others: [mate({ x: 292, y: 410 }, MATE, '2')] }).map((f, i) => ({ ...f, timed: true, screen: { title: '모션 인식 줄넘기', lines: ['인식 구역 안 · 바른 자세만 카운트'], badge: `${i + 1}회` } }))),
    task('⏱️', '오래 이어 가기', '정확한 자세로 줄넘기를 지속한 시간을 기기의 타이머로 재요. 횟수와 시간 중 높은 수준을 반영해요.', [
      { ...hops(1, ropeHero)[0], dur: 1600, gain: 0, timed: true, screen: { title: '기기 타이머', lines: ['지속 시간을 자동 기록'], badge: '측정 중' } },
    ]),
    task('📒', '성장 포트폴리오', '크롬북에 기록을 입력해 체력 성장 포트폴리오로 모아요.', [
      screenShot({ title: '체력 성장 포트폴리오', lines: ['성공 횟수 · 지속 시간 기록'], bars: [0.3, 0.45, 0.6, 0.8], badge: '저장' }, { hero: ropeHero, dur: 2400 }),
    ]),
  ],
  record: '성공 횟수와 지속 시간 중 더 높은 수준을 반영해요.',
  recordLine: (s) => `성공 ${s.done}회 · ${s.timerSec.toFixed(0)}초 지속`,
  hud: (s) => ({ left: ['⏱ 지속 시간', `${s.timerSec.toFixed(0)}초`], right: ['✅ 성공 횟수', `${s.done}회`] }),
  timeScale: 18,
});

/* 스포츠 스태킹 (중1) */
const STK: Pt = { x: 180, y: 392 };
const flips = (n: number, label: string, dur = 450): RawFrame[] =>
  Array.from({ length: n }, (_, i) => ({
    hero: STK,
    ball: null,
    ballMode: 'held' as const,
    dur,
    pose: 'wave' as const,
    mark: i % 2 === 0 ? 1 : 2,
    timed: true,
    bubble: i === 0 ? { at: STK, text: label } : undefined,
  }));
GYM_SCENES['p-80a184e516'] = compose({
  aria: '캐릭터가 컵을 빠르게 쌓고 내리는 스포츠 스태킹 3-3-3과 사이클 스태킹을 하고 터치패드를 누르는 장면',
  stage: gym('table'),
  ball: 'none',
  prep: { text: '컵 12개를 정해진 모양으로 쌓았다 내리는 종목이에요. 마지막에 터치패드를 눌러 기록(초)을 재요.', hero: STK, ball: null },
  tasks: [
    task('🥤', '3-3-3 스태킹 (3회)', '3-3-3 스태킹을 연속 3번 해요. 마지막 다운 스태킹 뒤 터치패드를 누른 순간이 기록이에요.', [
      ...flips(6, '3-3-3 × 3회'),
      { hero: STK, ball: null, ballMode: 'held', dur: 500, pose: 'wave', mark: 100, timed: true, gain: 1, burst: { at: { x: 308, y: 262 }, text: '터치!', ok: true } },
    ]),
    task('🔁', '사이클 스태킹', '3-6-3, 6-6, 1-10-1 순서로 하고 다시 3-6-3 모양으로 돌아와 터치패드를 눌러요.', [
      ...flips(2, '3-6-3', 500),
      ...flips(2, '6-6', 500),
      ...flips(2, '1-10-1', 500),
      { hero: STK, ball: null, ballMode: 'held', dur: 500, pose: 'wave', mark: 100, timed: true, gain: 1, burst: { at: { x: 308, y: 262 }, text: '터치!', ok: true } },
    ]),
    task('⚠️', '+1초 규칙', '컵이 무너지거나 순서·동작 오류, 한 손만 사용하면 +1초가 더해져요. 터치패드를 안 누르면 무효예요.', [
      { hero: STK, ball: null, ballMode: 'held', dur: 2000, bubble: { at: STK, text: '+1초' }, mark: 2 },
    ]),
  ],
  record: '터치패드 기록(초)으로 평가해요. 연습 기록은 앱에 누적해 그래프로 확인해요.',
  recordLine: (s) => `최종 기록 ${s.timerSec.toFixed(2)}초`,
  hud: (s) => ({ left: ['⏱ 기록', `${s.timerSec.toFixed(1)}초`], right: ['✅ 터치패드', `${s.done}번`] }),
  timeScale: 3.8,
});

/* 민첩성 놀이 + 포트폴리오 (초6) */
GYM_SCENES['p-f0dba30a28'] = compose({
  aria: '캐릭터가 앱에서 민첩성 놀이를 탐색하고 하나를 골라 연습하며 네 번 측정한 점수를 기록하는 장면',
  stage: gym('plain', '모션 인식 민첩성 놀이'),
  ball: 'none',
  prep: { text: '디벗 전면 카메라가 내 움직임을 인식해요. 건강 체력과 운동 체력(민첩성)의 뜻을 먼저 알아봐요.', hero: C, ball: null },
  tasks: [
    task('🔎', '놀이 탐색', '액티브 아케이드에서 3종목 이상을 해 보고 특징을 기록해요.', [
      screenShot({ title: '액티브 아케이드', lines: ['반응 속도 · 방향 전환 · 스텝 이동', '3종목 탐색 → 특징 기록'], badge: '탐색' }, { hero: C, dur: 2200, tries: 0 }),
    ]),
    task('🏃', '선택·연습', '나에게 맞는 놀이 1종목을 골라 꾸준히 연습해요. 방향을 바꾸며 재빠르게 움직여요.', [
      ...route([{ x: 120, y: 360 }, { x: 240, y: 360 }, { x: 120, y: 360 }, { x: 240, y: 360 }], { ballAt: () => null, mode: 'held', dur: 520, pose: 'none' }).map((f) => ({ ...f, gain: 5 })),
    ]),
    task('📈', '4회 측정', '사전·중간 2회·최종, 모두 4번 측정해 점수를 기록해요. 처음보다 얼마나 늘었는지 봐요.', [
      ...[0.35, 0.5, 0.7, 0.9].map((v, i) => screenShot({ title: `${i + 1}회차 측정`, lines: [i === 0 ? '사전 측정' : i === 3 ? '최종 측정' : '연습·중간 측정'], bars: [0.35, 0.5, 0.7, 0.9].slice(0, i + 1), badge: `${Math.round(v * 100)}점` }, { hero: C, dur: 1400, tries: 1, pose: 'hop' })),
    ]),
  ],
  record: '4회 측정 완료 여부와 처음 대비 최종 점수의 향상 정도로 평가하고, 탐색·성찰 내용은 포트폴리오로 평가해요.',
  recordLine: (s) => `측정 ${s.tries}회 · 앱 점수 ${s.done}점`,
  hud: (s) => ({ left: ['📈 측정 횟수', `${s.tries}/4회`], right: ['🎮 앱 점수', `${s.done}점`] }),
});

/* 크로스핏 WOD 미션·창작 (고1) */
GYM_SCENES['p-992a44aafe'] = compose({
  aria: '캐릭터가 앱에 안내된 WOD 미션을 수행하고, 모둠이 맞춤형 WOD를 창작해 영상으로 제출하는 장면',
  stage: gym('weights', 'WOD = 오늘의 운동 미션'),
  ball: 'none',
  prep: { text: '매 시간 PE-IS 앱에 오늘의 WOD(줄넘기·맨몸·러닝·케틀벨)가 안내돼요.', hero: C, ball: null },
  tasks: [
    task('📲', '미션 확인', '반복 횟수·시간·라운드 기준을 앱에서 확인해요.', [
      screenShot({ title: 'PE-IS · 오늘의 WOD', lines: ['줄넘기 · 맨몸운동 · 러닝 · 케틀벨', '반복·시간·라운드 기준 달성하기'], badge: '미션' }, { hero: C, dur: 2200 }),
    ]),
    task('🏋️', 'WOD 수행', '기준을 달성하면 성공으로 기록돼요. 몸 상태에 따라 대체 과제도 있어요.', moves([
      { label: '줄넘기', pose: 'hop', ok: true, line: '기준 달성', badge: '성공' },
      { label: '맨몸운동', pose: 'squat', ok: true, line: '기준 달성', badge: '성공' },
      { label: '러닝', pose: 'hop', ok: true, line: '기준 달성', badge: '성공' },
      { label: '케틀벨', pose: 'lift', ok: false, line: '라운드 미달', badge: '다음에' },
    ], { screenTitle: 'PE-IS · 수행 기록', dur: 900 })),
    task('🎬', 'WOD 창작·제출', '2~3명이 3가지 이상 운동으로 5분 이상 WOD를 만들고 직접 해 본 뒤, 영상을 편집해 패들렛에 올려요.', [
      screenShot({ title: '패들렛 · 모둠 WOD 제출', lines: ['① 3가지 이상  ② 5분 이상', '③ 직접 수행  ④ 영상 편집'], badge: '4/4' }, { hero: C, dur: 2400, others: [mate({ x: 110, y: 380 }, MATE, '2', { pose: 'squat' }), mate({ x: 250, y: 380 }, PINK, '3', { pose: 'hop' })] }),
    ]),
  ],
  record: '미션 달성률(40점)과 WOD 창작(10점)을 합산해요.',
  recordLine: (s) => `미션 ${s.tries}개 중 ${s.done}개 달성`,
  hud: (s) => ({ left: ['🏋️ 미션', `${s.tries}개`], right: ['✅ 달성', `${s.done}개`] }),
});

/* 크로스핏 WOD 시간 기록 (고3) */
const wod = (label: string, pose: Pose, dur = 1100): RawFrame => ({ ...stand({ x: 180, y: 360 }, { dur, pose, bubble: label, timed: true }), gain: 1 });
GYM_SCENES['p-77837bd202'] = compose({
  aria: '캐릭터가 AI로 설계한 WOD(푸시업, 러시안 트위스트, 스플릿 스텝)를 수행하고 완료 시간을 기록하는 장면',
  stage: gym('weights', 'Hop Wave Push-up → Russian Twist → Split Step'),
  ball: 'none',
  prep: { text: 'Claude로 체력 수준에 맞는 WOD(동작·반복 횟수)를 설계하고, 모둠이 세팅 구역에서 연습해요.', hero: C, ball: null },
  tasks: [
    task('🤖', 'AI로 WOD 설계', 'AI에게 내 체력 수준을 알려 주면 동작과 반복 횟수를 추천해 줘요.', [
      screenShot({ title: 'Claude · WOD 설계', lines: ['1. Hop Wave Push-up 5회', '2. Russian Twist(왕복) 10회 · 3. Split Step 10회'], badge: '설계' }, { hero: C, dur: 2400 }),
    ]),
    task('⏱️', 'WOD 수행', '세 동작을 이어서 2세트 해요. 과제를 끝낼 때까지 걸린 시간이 기록이에요.', [
      wod('Hop Wave Push-up ×5', 'lie'),
      wod('Russian Twist ×10', 'spin'),
      wod('Split Step ×10', 'hop'),
      wod('2세트: Push-up', 'lie', 700),
      wod('Russian Twist', 'spin', 700),
      wod('Split Step', 'hop', 700),
    ]),
    task('📊', '기록 누적', '완료 시간을 구글 스프레드시트에 입력해 누적 관리해요.', [
      screenShot({ title: '구글 스프레드시트', lines: ['회차별 완료 시간 입력'], bars: [0.9, 0.8, 0.7, 0.62], badge: '단축' }, { hero: C, dur: 2200 }),
    ]),
  ],
  record: '과제 완료 시간으로 점수를 줘요(예: 50초 미만 100점).',
  recordLine: (s) => `완료 시간 ${s.timerSec.toFixed(0)}초`,
  hud: (s) => ({ left: ['⏱ 경과 시간', `${s.timerSec.toFixed(0)}초`], right: ['✅ 완료한 동작', `${s.done}개`] }),
  timeScale: 8,
});

/* 체력 운동의 이해 및 함께 실천하기 (고1) */
GYM_SCENES['p-da27a5b4cd'] = compose({
  aria: '캐릭터가 체력 증진 원리를 이해하고 체력 운동을 실천하고 동료와 격려하며 기록하는 장면',
  stage: gym('plain', '이해 · 실천 · 함께'),
  ball: 'none',
  prep: { text: '체력 증진의 원리를 알고, 내 체력 수준에 맞는 운동을 실천하고, 친구와 함께해요.', hero: C, ball: null },
  tasks: [
    task('🧠', '이해하기', '체력 운동의 원리를 이해하고 내 체력 수준을 분석해요.', [
      screenShot({ title: '체력 수준 분석', lines: ['과학적 원리: 과부하 · 점진성 · 지속성', '내 체력 수준 확인'], bars: [0.5, 0.7, 0.4, 0.6], badge: '분석' }, { hero: C, dur: 2200, tries: 1 }),
    ]),
    task('💪', '실천하기', '원리를 적용해 나에게 맞는 체력 운동을 꾸준히 실천해요.', [0, 1, 2, 3].map((i) => ({ ...stand(C, { dur: 900, pose: 'squat', bubble: i === 0 ? '운동 실천!' : undefined }), gain: 1, tries: i === 0 ? 1 : 0 }))),
    task('🙌', '함께하기', '동료를 격려하고 함께 협동해요.', [
      { hero: C, ball: null, ballMode: 'held', dur: 1800, pose: 'wave', tries: 1, gain: 1, bubble: { at: C, text: '파이팅!' }, others: [mate({ x: 250, y: 350 }, MATE, '2', { pose: 'wave', face: -1 })] },
    ]),
    task('📱', '기록·동료평가', '웹앱에 실천 기록을 남기고 서로 평가해요.', [
      screenShot({ title: '실천 기록 · 동료평가', lines: ['오늘의 운동 · 횟수 기록', '친구에게 응원 한마디'], badge: '저장' }, { hero: C, dur: 2200 }),
    ]),
  ],
  record: '이해(10점)·실천(16점)·함께하기(8점)·기본 점수(6점)를 합산해요.',
  recordLine: (s) => `실천 ${s.done}회 · 평가 영역 ${s.tries}/3`,
  hud: (s) => ({ left: ['📝 평가 영역', `${s.tries}/3`], right: ['🏅 활동', `${s.done}회`] }),
});

/* PAPS 성장 프로젝트 (초6) */
GYM_SCENES['p-0e618735ff'] = compose({
  aria: '캐릭터가 4월 PAPS를 측정하고 목표를 세워 운동하며 수시 측정을 하고 11월에 결과를 비교하는 장면',
  stage: gym('plain', 'PAPS 1차(4월) → 수시 측정 → 2차(11월)'),
  ball: 'none',
  prep: { text: '튼튼 성장 노트(웹앱)에 PAPS 점수와 등급이 자동으로 계산되고, AI가 피드백을 줘요.', hero: C, ball: null },
  tasks: [
    task('📏', '4월 PAPS 1차', '5개 체력 요인을 측정해요.', [
      ...route([{ x: 110, y: 380 }, { x: 250, y: 380 }, { x: 110, y: 380 }], { ballAt: () => null, mode: 'held', dur: 420 }),
      screenShot({ title: 'PAPS 1차 결과', lines: ['5개 요인 총점 자동 산출'], bars: [0.4, 0.5, 0.35, 0.55, 0.5], badge: '62점' }, { hero: C, dur: 1800 }),
    ]),
    task('🎯', '목표 세우기', 'PAPS 결과를 분석해 요인별 목표를 세워요.', [
      screenShot({ title: '요인별 목표 설정', lines: ['심폐지구력 · 근력 · 유연성 · 순발력', 'AI 피드백과 운동 처방'], badge: '목표 4' }, { hero: C, dur: 2200, bubble: '해낼 거야!' }),
    ]),
    task('🔁', '수시 운동·측정', '꾸준히 운동하고 중간중간 측정해 기록해요. 목표를 점검하고 성찰 메모도 써요.', [0, 1, 2].map((i) => screenShot({ title: '수시 측정 기록', lines: ['정직 확인 후 기록 저장'], bars: [0.4, 0.5, 0.6].slice(0, i + 1), badge: `+${i + 1}회` }, { hero: C, dur: 1300, pose: i === 1 ? 'hop' : 'squat', gain: 1 }))),
    task('📈', '11월 2차 비교', '1차와 2차 총점을 비교하고 내가 세운 목표를 몇 개 이뤘는지 확인해요.', [
      screenShot({ title: '성장 그래프', lines: ['1차 62점 → 2차 76점 (+14)', '목표 달성 4개 중 4개'], bars: [0.4, 0.5, 0.6, 0.7, 0.85], badge: '+14점' }, { hero: C, dur: 2600, pts: 4, bubble: '성장했어!' }),
    ]),
  ],
  record: '총점 향상 폭과 목표 달성 개수 중 높은 수준, 수시 기록 횟수와 성찰 메모를 종합해요.',
  recordLine: (s) => `수시 기록 ${s.done}회 · 목표 ${s.pts}개 달성`,
  hud: (s) => ({ left: ['📈 수시 기록', `${s.done}회`], right: ['🎯 목표 달성', `${s.pts}/4`] }),
});

/* 건강과 체력관리 (중3) */
const cheer: Other[] = [mate({ x: 80, y: 392 }, MATE, '2', { pose: 'wave' }), mate({ x: 280, y: 392 }, PINK, '3', { pose: 'wave', face: -1 })];
GYM_SCENES['p-aa628a0160'] = compose({
  aria: '캐릭터가 건강 체력을 분석해 계획을 세우고 목표 심박수로 운동하고 하이록스 종목을 모둠과 함께 하는 장면',
  stage: gym('weights', '하이록스 4종목'),
  ball: 'none',
  prep: { text: 'PAPS 결과를 바탕으로 내게 맞는 체력 증진 계획을 세우고 꾸준히 실천해요.', hero: C, ball: null },
  tasks: [
    task('📝', '계획 세우기', '내 건강 체력을 분석하고 운동 계획을 세워요.', [
      screenShot({ title: '체력 분석 · 운동 계획', lines: ['강점: 유연성 · 약점: 근지구력', '주 3회 · 목표 심박수 60%'], badge: '계획' }, { hero: C, dur: 2200 }),
    ]),
    task('❤️', '목표 심박수 운동', '심박수 측정기를 차고 목표 심박수 60% 이상으로 꾸준히 운동해요.', [0, 1, 2].map((i) => ({ ...stand(C, { dur: 1000, pose: 'hop' }), pts: 1, screen: { title: '심박수 측정기', lines: [`심박수 ${138 + i * 4} · 목표 60% 이상`], badge: '유지' } }))),
    task('🏃', '하이록스 4종목', '모션 인식 타이머로 개인 기록과 모둠 릴레이 기록을 재요. 친구를 응원하는 태도도 평가해요.', moves([
      { label: '종목 1', pose: 'hop', ok: true, line: '개인 기록 측정' },
      { label: '종목 2', pose: 'lift', ok: true, line: '개인 기록 측정' },
      { label: '종목 3', pose: 'squat', ok: true, line: '개인 기록 측정' },
      { label: '종목 4', pose: 'hop', ok: true, line: '모둠 릴레이' },
    ], { screenTitle: '모션 인식 타이머', dur: 900, others: cheer })),
  ],
  record: '계획성·지속성(목표 심박수 유지 횟수)과 하이록스 개인·모둠 순위로 평가해요.',
  recordLine: (s) => `목표 심박 유지 ${s.pts}회 · 종목 완료 ${s.done}개`,
  hud: (s) => ({ left: ['❤️ 심박 60%↑', `${s.pts}회`], right: ['🏃 종목 완료', `${s.done}/4`] }),
});

/* AI 웹앱 게임 체력 (초5) / 체력운동 보드게임 앱 (초3) */
const boardMoves = (labels: { label: string; pose: Pose }[]): Move[] => labels.map((m) => ({ ...m, ok: true, line: '미션 수행!', badge: '완료' }));
GYM_SCENES['p-0cfb7ff18e'] = compose({
  aria: '캐릭터가 웹앱 주사위 말판 게임에서 나온 운동 미션을 수행하고 친구와 협력하는 장면',
  stage: gym('mat', '준비운동 → 미션 → 정리운동'),
  ball: 'none',
  prep: { text: '웹앱에 접속해 주사위 말판 게임을 해요. 칸마다 근력·근지구력 운동 미션이 나와요.', hero: C, ball: null, others: [mate({ x: 270, y: 380 }, MATE, '2')] },
  tasks: [
    task('🤸', '준비운동·안전', '운동 전에 준비운동을 하고 안전 수칙을 지켜요.', [stand(C, { dur: 1800, pose: 'wave', bubble: '준비운동!', others: [mate({ x: 270, y: 380 }, MATE, '2', { pose: 'wave' })] })]),
    task('🎲', '주사위 말판 게임', '주사위를 굴려 말을 옮기고, 도착한 칸의 미션을 확인해요.', [
      screenShot({ title: '체력 보드게임 웹앱', lines: ['🎲 주사위 4 → 4칸 이동', '미션: 스쿼트 10개!'], badge: '미션' }, { hero: C, dur: 2200, others: [mate({ x: 270, y: 380 }, MATE, '2')] }),
    ]),
    task('💪', '미션 수행', '스쿼트, 런지, 팔벌려 뛰기, 윗몸 말아올리기, 팔굽혀펴기를 바른 자세로 해요.', moves(boardMoves([
      { label: '스쿼트', pose: 'squat' }, { label: '런지', pose: 'squat' }, { label: '팔벌려 뛰기', pose: 'hop' }, { label: '윗몸 말아올리기', pose: 'sit' }, { label: '팔굽혀펴기', pose: 'lie' },
    ]), { screenTitle: '미션 체크', dur: 780, others: [mate({ x: 270, y: 380 }, MATE, '2', { pose: 'wave' })] })),
    task('📝', '정리운동·성찰', '정리운동을 하고 게임 활동 결과를 돌아봐요.', [
      screenShot({ title: '게임 결과 · 성찰', lines: ['오늘 해낸 미션 5개', '다음에는 자세를 더 바르게!'], badge: '성찰' }, { hero: C, dur: 2200, pose: 'wave' }),
    ]),
  ],
  record: '운동 수행·자세, 안전 수칙, 게임 참여·협력, 디지털 활용·성찰을 상·중·하로 평가해요.',
  recordLine: (s) => `미션 ${s.tries}개 중 ${s.done}개 성공`,
  hud: (s) => ({ left: ['🎲 미션', `${s.tries}개`], right: ['✅ 성공', `${s.done}개`] }),
});
GYM_SCENES['p-78c902babb'] = compose({
  aria: '캐릭터가 체력운동 보드게임 앱에서 나온 기본 체력운동을 해 보는 장면',
  stage: gym('mat', '전자칠판 + 크롬북 보드게임 앱'),
  ball: 'none',
  prep: { text: '전자칠판에 체력운동 보드게임 앱이 나와요. 기본 체력운동의 방법과 절차를 먼저 알아봐요.', hero: C, ball: null, others: [mate({ x: 270, y: 380 }, MATE, '2')] },
  tasks: [
    task('🎲', '방법·절차 알기', '앱에서 나온 운동의 방법과 순서를 확인해요.', [
      screenShot({ title: '체육볶음 · 체력운동 보드게임', lines: ['🎲 주사위를 굴려 칸 이동', '미션: 제자리 뛰기 10번'], badge: '확인' }, { hero: C, dur: 2200, gain: 1, tries: 1 }),
    ]),
    task('🏃', '수준에 맞게 해 보기', '내 수준에 맞는 기본 체력운동을 시도해요.', moves(boardMoves([
      { label: '제자리 뛰기', pose: 'hop' }, { label: '스쿼트', pose: 'squat' }, { label: '팔 벌려 뛰기', pose: 'hop' },
    ]), { screenTitle: '미션 체크', dur: 800, others: [mate({ x: 270, y: 380 }, MATE, '2', { pose: 'hop' })] })),
    task('😊', '성실·적극', '친구와 함께 즐겁게 끝까지 참여해요.', [stand(C, { dur: 1800, pose: 'wave', bubble: '최선을 다했어!', others: [mate({ x: 270, y: 380 }, MATE, '2', { pose: 'wave' })] })]),
  ],
  record: '지식·이해, 과정·기능, 가치·태도를 나누어 평가해요.',
  recordLine: (s) => `운동 ${s.done}개 수행`,
  hud: (s) => ({ left: ['🎲 미션', `${s.tries}개`], right: ['✅ 수행', `${s.done}개`] }),
});

/* 웨이트 트레이닝 (고2) */
const LIFT: Pt = { x: 180, y: 360 };
const roleMates: Other[] = [mate({ x: 90, y: 392 }, MATE, '2'), mate({ x: 270, y: 392 }, PINK, '3', { face: -1 })];
const checks = ['① 기구 세팅', '② 시작 자세', '③ 가동 범위', '④ 호흡', '⑤ 속도 제어'];
GYM_SCENES['p-136b8475ac'] = compose({
  aria: '2~3명이 수행자·관찰자·파트너 역할로 웨이트 트레이닝을 하고 체크리스트로 동작을 확인하고 앱에 기록하는 장면',
  stage: gym('weights', '수행자 · 관찰자 · 파트너'),
  ball: 'none',
  prep: { text: '2~3명이 한 조예요. 수행자는 운동하고, 관찰자는 앱의 주의사항을 보며 체크해요.', hero: LIFT, ball: null, others: roleMates },
  tasks: [
    task('👥', '역할 나누기', '수행자·관찰자·파트너 역할을 나누고, 앱에서 운동 방법과 주의사항을 확인해요.', [
      stand(LIFT, { dur: 900, bubble: '수행자', others: roleMates }),
      { hero: LIFT, ball: null, ballMode: 'held', dur: 900, bubble: { at: roleMates[0].at, text: '관찰자' }, others: roleMates },
      { hero: LIFT, ball: null, ballMode: 'held', dur: 900, bubble: { at: roleMates[1].at, text: '파트너' }, others: roleMates },
    ]),
    task('🏋️', '동작 체크리스트', '교사와 관찰자가 다섯 가지 항목에서 올바르게 한 개수를 세요.', checks.map((_, i) => ({
      hero: LIFT, ball: null, ballMode: 'held' as const, dur: 1000, pose: 'lift' as const, tool: 'barbell' as const, others: roleMates, gain: 1,
      screen: { title: '체크리스트(관찰자)', lines: checks.slice(0, i + 1).map((c) => `${c} ✓`), badge: `${i + 1}/5` },
    }))),
    task('📅', '10회 기록', '총 10회에 걸쳐 회차마다 2종목 이상을 하고, 종목·무게·횟수를 앱에 남겨요.', [0, 1, 2, 3, 4].map((i) => ({
      hero: LIFT, ball: null, ballMode: 'held' as const, dur: 700, tool: 'barbell' as const, pose: 'lift' as const, pts: 2, others: roleMates,
      screen: { title: '당곡 헬스 · 운동 기록', lines: ['종목 · 무게 · 횟수 입력'], bars: Array.from({ length: (i + 1) * 2 }, () => 0.75), badge: `${(i + 1) * 2}/10회` },
    }))),
  ],
  record: '체크리스트에서 올바르게 한 항목 수와 10회 중 성실히 참여한 횟수로 점수를 줘요.',
  recordLine: (s) => `체크 ${s.done}/5 · 참여 ${s.pts}/10회`,
  hud: (s) => ({ left: ['✅ 체크 항목', `${s.done}/5개`], right: ['📅 참여 횟수', `${s.pts}/10회`] }),
});

/* 비전보드 (초4) */
const stuHero: Pt = { x: 180, y: 380 };
const audience: Other[] = [mate({ x: 80, y: 410 }, MATE, '2'), mate({ x: 280, y: 410 }, PINK, '3', { face: -1 })];
GYM_SCENES['p-4d932d458c'] = compose({
  aria: '캐릭터가 체육 종목을 탐색하고 나만의 프라임 세포 캐릭터를 만들어 발표하고 친구들과 공유하는 장면',
  stage: gym('plain', '나만의 체육 비전보드'),
  ball: 'none',
  prep: { text: '교과서에 나온 체육 종목을 두루 살펴보고, 관심 있고 자신 있는 종목을 골라요.', hero: stuHero, ball: null },
  tasks: [
    task('🔍', '종목 탐색', '운동·스포츠·표현 영역에서 종목을 찾고 어떤 유형인지 나눠 봐요.', [
      screenShot({ title: '체육 종목 탐색', lines: ['운동 · 스포츠 · 표현', '관심 있는 종목 찾기'], badge: '3종목' }, { hero: stuHero, dur: 2200, tries: 1, gain: 1 }),
    ]),
    task('🧬', '프라임 세포 만들기', '내가 좋아하는 종목의 특징을 담은 캐릭터를 웹에서 만들어요.', [
      screenShot({ title: '나만의 체육 프라임 세포', lines: ['종목: 배드민턴', '특징: 빠른 스매시 · 규칙 지키기'], badge: '제작' }, { hero: stuHero, dur: 2400, tries: 1, gain: 1 }),
    ]),
    task('🎤', '구술 발표', '캐릭터를 보여 주며 종목의 특징과 좋아하는 이유를 말해요.', [
      { hero: stuHero, ball: null, ballMode: 'held', dur: 2000, pose: 'wave', tries: 1, gain: 1, bubble: { at: stuHero, text: '저는 배드민턴이 좋아요!' }, others: audience },
    ]),
    task('💬', '공유·소통', '친구의 캐릭터에 질문과 댓글을 남기며 서로 소통해요.', [
      screenShot({ title: '게시판 · 댓글', lines: ['👍 멋진 캐릭터야!', '💬 나도 배드민턴 해 보고 싶어'], badge: '소통' }, { hero: stuHero, dur: 2400, tries: 1, gain: 1, others: audience }),
    ]),
  ],
  record: '종목 탐색, 프라임 세포 제작·구술 발표, 공유·소통 태도를 상·중·하로 평가해요.',
  recordLine: (s) => `평가 항목 ${s.tries}개 완료`,
  hud: (s) => ({ left: ['📋 단계', `${s.tries}/4`], right: ['⭐ 완료', `${s.done}개`] }),
});

/* AI 청소년체조 (중1) */
GYM_SCENES['p-67f54e41d9'] = compose({
  aria: '캐릭터가 청소년체조 10개 동작을 영상으로 촬영해 제출하고 다섯 가지 요소로 평가받고 교사 피드백에 댓글을 다는 장면',
  stage: gym('mat'),
  ball: 'none',
  prep: { text: '교사 시범 영상을 보고 분습법으로 동작을 연습한 뒤, 그 시간에 한 동작을 영상으로 촬영해요.', hero: C, ball: null },
  tasks: [
    task('📹', '촬영·제출', '수행한 동작을 촬영해 구글 설문지에 올리면 체육과제 웹앱에 자동으로 생겨요.', [
      stand(C, { dur: 1500, pose: 'wave', bubble: '촬영 시작!' }),
      screenShot({ title: '체육과제 웹앱', lines: ['영상이 자동으로 등록돼요'], badge: '제출' }, { hero: C, dur: 1800 }),
    ]),
    task('🧮', '5가지 요소 평가', '영상 제출, 동작 순서, 정확한 자세, 음악·구령 박자, 팔·다리 협응을 각각 확인해요.', moves([
      { label: '영상 제출', pose: 'wave', ok: true, line: '제출 완료', badge: '성공' },
      { label: '10동작 순서', pose: 'wave', ok: true, line: '순서대로 수행', badge: '성공' },
      { label: '정확한 자세', pose: 'squat', ok: true, line: '자세 정확', badge: '성공' },
      { label: '음악·구령 박자', pose: 'hop', ok: true, line: '박자 일치', badge: '성공' },
      { label: '팔·다리 협응', pose: 'spin', ok: false, line: '시선 처리 보완', badge: '보완' },
    ], { screenTitle: '평가 요소', dur: 700 })),
    task('💬', '피드백 댓글', '교사의 피드백을 읽고, 구글 클래스룸에 자기피드백 댓글을 달아요.', [
      screenShot({ title: '구글 클래스룸 · 댓글', lines: ['교사: 시선을 정면으로!', '나: 다음엔 시선과 팔 동작을 맞출게요'], badge: '댓글' }, { hero: C, dur: 2400, bubble: '고칠게요!' }),
    ]),
  ],
  record: '5가지 요소 중 성공한 개수로 점수를 줘요(5개 30점, 4개 25점, 3개 이하 20점).',
  recordLine: (s) => `5개 요소 중 ${s.done}개 성공`,
  hud: (s) => ({ left: ['🎬 확인한 요소', `${s.tries}/5개`], right: ['✅ 성공', `${s.done}개`] }),
});

/* SYSROX (초6) */
const circuit: Pt[] = [{ x: 90, y: 400 }, { x: 90, y: 280 }, { x: 180, y: 232 }, { x: 270, y: 280 }, { x: 270, y: 400 }];
GYM_SCENES['p-e1b46aefeb'] = compose({
  aria: '캐릭터가 SYSROX 순환 운동 코스를 달리며 구간을 완주하고 걸린 시간을 기록하는 장면',
  stage: gym('plain', 'SYSROX 순환 운동'),
  ball: 'none',
  prep: { text: '순환식 운동 코스를 내 속도에 맞춰 수행해요. 1~2차시에는 현재 상태 기록과 체험판 연습을 해요.', hero: circuit[0], ball: null },
  tasks: [
    task('🔰', '내 상태 기록·체험', '처음에는 내 현재 수준을 기록하고, 체험판으로 연습해요. 준비운동과 충분한 휴식이 중요해요.', [
      stand(circuit[0], { dur: 1800, pose: 'wave', bubble: '준비운동!' }),
    ]),
    task('🏃', '코스 완주', '모션 인식 타이머를 켜고 구간을 차례로 돌며 운동해요.', [
      ...circuit.slice(1).map((p, i) => ({ ...stand(p, { dur: 1000, moving: true, timed: true, bubble: `구간 ${i + 1}` }), gain: 1 })),
      { ...stand(circuit[0], { dur: 900, moving: true, timed: true }), gain: 1 },
    ]),
    task('👥', '동료·자기 평가', '2인 1조로 서로 보고, 회차별로 성장한 내 모습을 확인해요.', [
      screenShot({ title: '패들렛 · 성장 기록', lines: ['1회차 → 2회차 → 3회차 시간 변화', '동료 평가 · 자기 평가'], bars: [0.95, 0.85, 0.75, 0.68], badge: '단축' }, { hero: circuit[0], dur: 2400, others: [mate({ x: 200, y: 400 }, MATE, '2')] }),
    ]),
  ],
  record: '완주에 걸린 시간으로 평가해요(예: 4분 이하 상, 4분~4분 30초 중, 4분 30초 이상 하).',
  recordLine: (s) => `완주 시간 ${s.timerSec.toFixed(0)}초`,
  hud: (s) => ({ left: ['⏱ 경과 시간', `${s.timerSec.toFixed(0)}초`], right: ['✅ 지난 구간', `${s.done}개`] }),
  timeScale: 12,
});

/* 레이저 사격 — 데이터 기반 루틴 만들기 (중3) */
const shotRound = (n: number, avg: string, bpm: number, bars: number[], extra: { gain?: number } = {}): RawFrame =>
  screenShot(
    { title: `${n}차 레이저 사격 (10발)`, lines: [`평균 ${avg}점 · 심박수 ${bpm}bpm`, '탄착군·점수·심박수를 기록해요'], bars, badge: `${n}차` },
    { hero: C, dur: 2300, tries: 1, bubble: n === 1 ? '탕!' : '루틴대로!', ...extra },
  );

GYM_SCENES['p-7600473903'] = compose({
  aria: '캐릭터가 레이저 사격을 하며 점수와 심박수를 기록하고, 생성형 AI로 맞춤 루틴을 만들어 적용한 뒤 전후 데이터를 분석하는 장면',
  stage: gym('plain', '레이저 사격 · 사대'),
  ball: 'none',
  prep: { text: '안전 수칙을 배우고 사전 검사로 처음 실력을 확인해요. 매 차시 10발씩 쏘며 점수와 심박수를 기록해요.', hero: C, ball: null, bubble: '안전 수칙 확인!' },
  tasks: [
    task('🎯', '1차 사격', '10발을 쏘고 점수·심박수·감정 상태를 기록해요. 레이저 기기가 탄착군 자료를 보여 줘요.', [
      shotRound(1, '5.2', 96, [0.5, 0.4, 0.6, 0.5, 0.4, 0.6, 0.5, 0.5, 0.4, 0.6], { gain: 1 }),
    ]),
    task('🤖', 'AI 맞춤 루틴', '내 사격 버릇과 데이터, 심박수를 생성형 AI에 넣어 나에게 맞는 호흡·자세·집중 루틴을 받아요.', [
      screenShot({ title: '생성형 AI 루틴 추천', lines: ['심박수가 높을 때 점수가 낮아요', '→ 숨을 3번 고르고 격발 전 멈춤'], badge: '루틴' }, { hero: C, dur: 2600, bubble: '내 루틴!', gain: 1 }),
    ]),
    task('🔁', '루틴 적용 사격', '만든 루틴을 적용해 2·3차 사격을 하고, 안 맞는 부분은 고쳐 가며 다시 쏴요.', [
      shotRound(2, '6.1', 88, [0.6, 0.6, 0.7, 0.5, 0.6, 0.7, 0.6, 0.6, 0.5, 0.7]),
      shotRound(3, '7.0', 82, [0.7, 0.8, 0.7, 0.7, 0.8, 0.6, 0.7, 0.8, 0.7, 0.7], { gain: 1 }),
    ]),
    task('📈', '전후 분석·성찰', '루틴 적용 전후의 점수·심박수 변화를 비교하고, 문제점과 원인을 분석해 성찰 결과물을 제출해요.', [
      screenShot({ title: '전후 데이터 비교', lines: ['평균 5.2점 → 7.0점 (향상)', '심박수 96 → 82bpm'], bars: [0.52, 0.6, 0.7], badge: '성찰', ok: true }, { hero: C, dur: 2800, gain: 1, bubble: '제출!' }),
    ]),
  ],
  record: '사격 수행력 10점(향상도 5점 포함), 자기성찰 5점, 데이터 분석력 10점으로 평가해요. 결과보다 과정과 자기조절을 봐요.',
  recordLine: (s) => `사격 ${s.tries}회 · 활동 ${s.done}개 완료`,
  hud: (s) => ({ left: ['🎯 사격 회차', `${s.tries}/3회`], right: ['✅ 완료한 활동', `${s.done}/4개`] }),
});
void RED;
