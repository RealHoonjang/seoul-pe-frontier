import { MATE, RED, batting, compose, foot, hand, route, screenShot, shots, stand, task } from './frames';
import type { Other, Pose, Pt, RawFrame, Scene, Stage } from './types';
import type { Serve } from './frames';
import { SceneMap } from './kit';

export const FIELD_SCENES: SceneMap = {};

const others = (pts: Pt[], color: string, from = 2, face?: 1 | -1): Other[] => pts.map((at, i) => ({ at, color, num: String(i + from), face }));

/** 공격 한 번: 패스를 주고받으며 올라가서 골문으로 슛 */
function attack(o: {
  start: Pt;
  mates: Pt[];
  foes: Pt[];
  goal: Pt;
  shotFrom: Pt;
  ok: boolean;
  tag: string;
  pts?: number;
  opp?: number;
  pose?: Pose;
  ball?: 'foot' | 'hand';
  tries?: number;
}): RawFrame[] {
  const ot: Other[] = [...others(o.mates, MATE, 2), ...others(o.foes, RED, 6, -1)];
  const at = (p: Pt) => (o.ball === 'hand' ? hand(p) : foot(p));
  return [
    { hero: o.start, ball: at(o.start), ballMode: 'held', dur: 400, others: ot },
    { hero: o.start, ball: at(o.mates[0]), ballMode: 'fly', dur: 520, others: ot },
    { hero: o.shotFrom, ball: at(o.shotFrom), ballMode: 'dribble', moving: true, dur: 760, others: ot },
    { hero: o.shotFrom, ball: o.goal, ballMode: 'fly', dur: 560, others: ot, pose: o.pose ?? 'kick', gain: o.ok ? 1 : 0, pts: o.pts, opp: o.opp, tries: o.tries ?? 1 },
    { hero: o.shotFrom, ball: o.goal, ballMode: 'drop', dur: 420, others: ot, burst: { at: o.goal, text: o.tag, ok: o.ok } },
    { hero: o.shotFrom, ball: at(o.shotFrom), ballMode: 'held', dur: 160, others: ot },
  ];
}

/** 우리 골대로 들어오는 실점 장면 */
function concede(foes: Pt[], mates: Pt[], hero: Pt, goal: Pt): RawFrame[] {
  const ot: Other[] = [...others(mates, MATE, 2), ...others(foes, RED, 6, -1)];
  return [
    { hero, ball: foot(foes[0], -1), ballMode: 'held', dur: 300, others: ot },
    { hero, ball: goal, ballMode: 'fly', dur: 700, others: ot, opp: 1, tries: 1 },
    { hero, ball: goal, ballMode: 'drop', dur: 420, others: ot, burst: { at: goal, text: '실점', ok: false } },
    { hero, ball: foot(hero), ballMode: 'held', dur: 160, others: ot },
  ];
}

const SOCCER_ME: Pt = { x: 180, y: 360 };
const SOC_MATES: Pt[] = [{ x: 110, y: 310 }, { x: 250, y: 300 }];
const SOC_FOES: Pt[] = [{ x: 150, y: 150 }, { x: 220, y: 170 }, { x: 180, y: 70 }];

/* 풋살(고1) */
const zig: Pt[] = [{ x: 180, y: 390 }, { x: 180, y: 335 }, { x: 180, y: 280 }, { x: 180, y: 225 }, { x: 180, y: 170 }];
const zigRoute: Pt[] = [{ x: 215, y: 362 }, { x: 145, y: 308 }, { x: 215, y: 252 }, { x: 145, y: 198 }, { x: 215, y: 150 }, { x: 145, y: 198 }, { x: 215, y: 252 }, { x: 145, y: 308 }, { x: 215, y: 362 }];
FIELD_SCENES['p-2917b5e9b9'] = compose({
  aria: '캐릭터가 풋살 리그전에서 득점하고, 콘 5개 사이를 지그재그로 드리블해 시간을 재고, 개인 득점을 기록하는 장면',
  stage: { kind: 'field', variant: 'soccer', label: '2m 간격 콘 5개 지그재그', cones: zig },
  ball: 'soccer',
  prep: { text: '4개 조로 나눠 리그전을 하고, 지그재그 드리블 기록과 개인 득점 기여도를 함께 평가해요.', hero: SOCCER_ME, ball: foot(SOCCER_ME), others: [...others(SOC_MATES, MATE), ...others(SOC_FOES, RED, 6, -1)] },
  tasks: [
    task('⚽', '조별 리그전', '4개 조가 리그전을 두 번 해서 순위에 따라 점수를 받아요. 우리 팀이 득점하고, 상대에게 한 골을 내줘요.', [
      ...attack({ start: SOCCER_ME, mates: SOC_MATES, foes: SOC_FOES, goal: { x: 180, y: 30 }, shotFrom: { x: 190, y: 220 }, ok: true, tag: '골!', pts: 1 }),
      ...concede(SOC_FOES, SOC_MATES, SOCCER_ME, { x: 180, y: 440 }),
    ]),
    task('🌀', '지그재그 드리블', '콘 5개 사이를 지그재그로 왕복하고 걸린 시간을 재요. 3번 중 가장 좋은 기록을 써요.', route(zigRoute, { dur: 520, timed: true })),
    task('🥅', '개인 기여도', '리그 경기 중 득점한 개수가 개인 기여도에 더해져요. 골키퍼는 1·2차전에서 바꿀 수 없어요.', [
      screenShot({ title: '구글 시트 · 팀 순위·득점', lines: ['경기 결과·득점자 입력', '필드 5점 · 골키퍼 7점 + 골마다 1점'], bars: [0.5, 0.65, 0.8], badge: '+1' }, { hero: SOCCER_ME, ball: foot(SOCCER_ME), dur: 2400, others: others(SOC_MATES, MATE) }),
    ]),
  ],
  record: '리그 순위, 드리블 기록, 개인 득점을 시트에 모아 점수로 계산해요.',
  recordLine: (s) => `우리 ${s.pts} : ${s.opp} · 드리블 ${s.timerSec.toFixed(1)}초`,
  hud: (s) => ({ left: ['⚽ 우리 : 상대', `${s.pts} : ${s.opp}`], right: ['⏱ 드리블 기록', `${s.timerSec.toFixed(1)}초`] }),
  timeScale: 3.2,
});

/* 핸드볼(중2) */
const HB_ME: Pt = { x: 180, y: 360 };
const HB_MATES: Pt[] = [{ x: 100, y: 300 }, { x: 260, y: 300 }];
const HB_FOES: Pt[] = [{ x: 140, y: 120 }, { x: 220, y: 120 }, { x: 180, y: 56 }];
FIELD_SCENES['p-a8e3b92124'] = compose({
  aria: '혼성 팀이 8분 동안 핸드볼 경기를 하고 평균 득점으로 공격력을 평가하는 장면',
  stage: { kind: 'field', variant: 'handball', label: '경기당 8분 · 평균 득점으로 평가' },
  ball: 'handball',
  prep: { text: '9~10명 혼성팀 3팀이 경기해요. 팀마다 선수 6명과 골키퍼 1명이 나가고, 모든 선수가 한 번 이상 뛰어요.', hero: HB_ME, ball: hand(HB_ME), others: [...others(HB_MATES, MATE), ...others(HB_FOES, RED, 6, -1)] },
  tasks: [
    task('🤾', '공격', '패스로 수비를 흔들고 슛을 던져요. 공격력은 경기당 득점으로 계산해요.', [
      ...attack({ start: HB_ME, mates: HB_MATES, foes: HB_FOES, goal: { x: 180, y: 28 }, shotFrom: { x: 180, y: 200 }, ok: true, tag: '골!', pts: 1, pose: 'throw', ball: 'hand' }).map((f) => ({ ...f, timed: true })),
      ...attack({ start: HB_ME, mates: HB_MATES, foes: HB_FOES, goal: { x: 190, y: 28 }, shotFrom: { x: 140, y: 210 }, ok: true, tag: '골!', pts: 1, pose: 'throw', ball: 'hand' }).map((f) => ({ ...f, timed: true })),
      ...attack({ start: HB_ME, mates: HB_MATES, foes: HB_FOES, goal: { x: 160, y: 28 }, shotFrom: { x: 220, y: 210 }, ok: true, tag: '골!', pts: 1, pose: 'throw', ball: 'hand' }).map((f) => ({ ...f, timed: true })),
    ]),
    task('📊', '평균 득점', '각 경기의 득점을 모아 평균 득점을 구해 배점을 정해요.', [
      screenShot({ title: '경기별 득점 기록', lines: ['1경기 · 2경기 · 3경기 득점 합산'], bars: [0.4, 0.7, 0.55], badge: '평균' }, { hero: HB_ME, ball: hand(HB_ME), others: others(HB_MATES, MATE), dur: 2400 }),
    ]),
  ],
  record: '평균 득점이 높을수록 공격력 배점이 높아져요.',
  recordLine: (s) => `이번 경기 득점 ${s.pts}골`,
  hud: (s) => ({ left: ['🤾 득점', `${s.pts}골`], right: ['⏱ 경기 시간', `${s.timerSec.toFixed(0)}초`] }),
  timeScale: 8,
});

/* 츄크볼(중3) */
const CK: Pt = { x: 180, y: 330 };
const FRAME: Pt = { x: 180, y: 110 };
const chukCatch: RawFrame[] = [];
for (let i = 0; i < 5; i++) {
  chukCatch.push({ hero: CK, ball: FRAME, ballMode: 'fly', dur: 460, pose: 'throw', tries: 1 });
  chukCatch.push({ hero: CK, ball: hand(CK), ballMode: 'fly', dur: 460, gain: 1 });
}
const shootAt = (p: Pt, ok: boolean, tag: string): RawFrame[] => [
  { hero: p, ball: hand(p), ballMode: 'held', dur: 300 },
  { hero: p, ball: FRAME, ballMode: 'fly', dur: 620, jump: true, pose: 'throw', gain: ok ? 1 : 0, tries: 1 },
  { hero: p, ball: FRAME, ballMode: 'drop', dur: 320, burst: { at: FRAME, text: tag, ok } },
];
FIELD_SCENES['p-d2411a82e0'] = compose({
  aria: '캐릭터가 츄크볼 골대에 패스하고 캐치하는 5연속, 세 구역 점프슛, 슛 파워, 리그전을 하는 장면',
  stage: { kind: 'field', variant: 'chuk' },
  ball: 'handball',
  prep: { text: '츄크볼 골대에 공을 던지면 튀어나와요. 패스·캐치, 점프슛, 파워, 리그전을 차례로 해요.', hero: CK },
  tasks: [
    task('🤲', '패스·캐치 5연속', '골대에 패스하고 튀어나온 공을 바운드 없이 캐치해요. 5번 연속이 목표예요.', chukCatch),
    task('🎯', '점프슛 정확도', '슈팅라인 밖에서 쓰리 스텝으로 점프슛! 왼쪽·가운데·오른쪽 구역에서 각각 해요.', [
      ...shootAt({ x: 100, y: 380 }, true, 'A구역 성공'),
      ...shootAt({ x: 180, y: 356 }, true, 'B구역 성공'),
      ...shootAt({ x: 260, y: 380 }, false, 'C구역 실패'),
    ]),
    task('💪', '점프슛 파워', '튀어나온 공이 얼마나 멀리 나가는지로 파워를 평가해요.', [
      { hero: CK, ball: hand(CK), ballMode: 'held', dur: 300 },
      { hero: CK, ball: FRAME, ballMode: 'fly', dur: 560, jump: true, pose: 'throw' },
      { hero: CK, ball: { x: 190, y: 400 }, ballMode: 'fly', dur: 900, pts: 5, burst: { at: { x: 190, y: 400 }, text: '5m!', ok: true } },
    ]),
    task('🏆', '리그전·역할', '3팀이 리그전을 하고 승점을 얻어요. 맡은 역할과 팀워크는 역할 기여도로 환산해요.', [
      screenShot({ title: '리그 승점 · 역할 기여도', lines: ['팀당 4경기 · 승점 합산', '웹앱에 기록 입력'], bars: [0.5, 0.8, 0.65], badge: '승점' }, { hero: CK, ball: hand(CK), dur: 2400 }),
    ]),
  ],
  record: '패스·캐치 20점, 정확도 10점, 파워 10점, 승점 10점, 역할 10점을 합산해요.',
  recordLine: (s) => `성공 ${s.done}회 · 파워 ${s.pts}m`,
  hud: (s) => ({ left: ['🤲 성공한 과제', `${s.done}개`], right: ['💪 슛 파워', s.pts ? `${s.pts}m` : '-'] }),
});

/* 플라잉디스크(초6) */
const DISC_ME: Pt = { x: 180, y: 392 };
const discStage: Stage = { kind: 'field', variant: 'disc', targets: [{ at: { x: 180, y: 120 }, r: 24, label: '목표' }], label: '목표 지점에 던지기' };
const discThrows: Serve[] = [
  { to: { x: 176, y: 124 }, ok: true, tag: '성공' },
  { to: { x: 186, y: 118 }, ok: true, tag: '성공' },
  { to: { x: 240, y: 150 }, ok: false, tag: '빗나감' },
  { to: { x: 182, y: 126 }, ok: true, tag: '성공' },
  { to: { x: 172, y: 114 }, ok: true, tag: '성공' },
  { to: { x: 178, y: 122 }, ok: true, tag: '성공' },
];
FIELD_SCENES['p-c08dc5c9bd'] = compose({
  aria: '캐릭터가 백핸드·포핸드 그립으로 목표 지점에 플라잉디스크를 던지고 AI와 동료 피드백을 받는 장면',
  stage: discStage,
  ball: 'disc',
  prep: { text: '백핸드와 포핸드 그립의 차이를 알고, 모둠 친구와 함께 서로의 자세를 봐 줘요.', hero: DISC_ME, ball: hand(DISC_ME), others: [{ at: { x: 250, y: 392 }, color: MATE, num: '2' }] },
  tasks: [
    task('🤚', '그립·자세', '백핸드는 손등이 앞, 포핸드는 손바닥이 앞! 그립과 상·하체 자세를 갖춰요.', [
      stand(DISC_ME, { dur: 900, bubble: '백핸드 그립', ball: hand(DISC_ME) }),
      stand(DISC_ME, { dur: 900, bubble: '포핸드 그립', ball: hand(DISC_ME) }),
    ]),
    task('🥏', '목표 지점 던지기', '정확한 그립과 자세로 목표 지점에 디스크를 보내요. 체크리스트 성공률로 평가해요.', shots(DISC_ME, discThrows, { fly: 820, pose: 'throw' })),
    task('🤖', 'AI·동료 피드백', '모션 인식 앱과 친구의 한마디로 자세를 고쳐요.', [
      screenShot({ title: '모션 인식 앱 · 동료 피드백', lines: ['손목 스냅 ✓ · 팔로스루 ✓', '친구: "릴리스를 조금 더 낮게!"'], badge: '교정' }, { hero: DISC_ME, ball: hand(DISC_ME), others: [{ at: { x: 250, y: 392 }, color: MATE, num: '2' }], dur: 2400 }),
    ]),
  ],
  record: '체크리스트 성공률과 AI 도구·동료 피드백 활용 정도로 평가해요.',
  recordLine: (s) => `${s.tries}번 중 ${s.done}번 성공 (${s.tries ? Math.round((100 * s.done) / s.tries) : 0}%)`,
  hud: (s) => ({ left: ['🥏 던진 횟수', `${s.tries}/6회`], right: ['✅ 성공', `${s.done}회`] }),
});

/* 던지기(초3) */
const TH_ME: Pt = { x: 180, y: 400 };
const throwStage: Stage = {
  kind: 'field',
  variant: 'ground',
  targets: [{ at: { x: 180, y: 280 }, r: 22, label: '가까이' }, { at: { x: 180, y: 120 }, r: 22, label: '멀리' }],
  label: '가까운 표적과 먼 표적',
};
FIELD_SCENES['p-7dfd7ba1cb'] = compose({
  aria: '캐릭터가 반대쪽 발을 내딛으며 아래에서 공을 던져 가까운 표적과 먼 표적을 맞히고 영상을 보며 고치는 장면',
  stage: throwStage,
  ball: 'tball',
  prep: { text: '태블릿으로 던지기 움직임 영상을 보고, 목표를 보며 던지는 손 반대쪽 발을 내디디는 방법을 익혀요.', hero: TH_ME, ball: hand(TH_ME) },
  tasks: [
    task('👀', '목표 보고 던지기', '목표를 바라보고 반대쪽 발을 내디디며 아래에서 공을 던져요. 먼저 가까운 표적!', shots(TH_ME, [{ to: { x: 182, y: 284 }, ok: true, tag: '명중' }, { to: { x: 176, y: 276 }, ok: true, tag: '명중' }], { pose: 'throw', fly: 520 })),
    task('💪', '거리에 맞는 힘', '먼 표적은 더 힘을 주고, 가까운 표적은 살살 던져요.', shots(TH_ME, [{ to: { x: 184, y: 126 }, ok: true, tag: '명중' }, { to: { x: 220, y: 150 }, ok: false, tag: '아쉬워' }], { pose: 'throw', fly: 900 })),
    task('🔁', '고쳐서 다시', '바꿀 점을 말하거나 가리키고, 다음 시도에 적용해요.', [
      screenShot({ title: '내 던지기 영상', lines: ['바꿀 점: 반대 발 먼저!', '다음 시도에 적용'], badge: '다시' }, { hero: TH_ME, ball: hand(TH_ME), dur: 2000, bubble: '이렇게!' }),
      ...shots(TH_ME, [{ to: { x: 178, y: 122 }, ok: true, tag: '명중' }], { pose: 'throw', fly: 900 }),
    ]),
  ],
  record: '던지기 동작, 거리에 따른 힘 조절, 동작 점검·적용을 관찰해 평가해요.',
  recordLine: (s) => `${s.tries}번 던져 ${s.done}번 명중`,
  hud: (s) => ({ left: ['🎯 던진 횟수', `${s.tries}회`], right: ['✅ 명중', `${s.done}회`] }),
});

/* 던지기·잡기(초3) */
const CATCH_A: Pt = { x: 180, y: 392 };
const CATCH_B: Pt = { x: 180, y: 150 };
FIELD_SCENES['p-bcef9d7a9d'] = compose({
  aria: '캐릭터가 짝과 공을 던지고 잡는 활동을 하고 영상 촬영·퀴즈로 평가받는 장면',
  stage: { kind: 'field', variant: 'ground', label: '짝과 마주 서서 던지고 잡기' },
  ball: 'tball',
  prep: { text: '띵커벨 퀴즈로 방법을 먼저 알아봐요. 그다음 짝과 던지기·잡기를 해요.', hero: CATCH_A, ball: hand(CATCH_A), others: [{ at: CATCH_B, color: MATE, num: '2', face: -1 }] },
  tasks: [
    task('❓', '방법 알아보기', '띵커벨 퀴즈로 던지기·잡기 동작 수행 방법을 확인해요.', [
      screenShot({ title: '띵커벨 퀴즈', lines: ['공을 잡을 때 눈은 어디를 볼까요?', '① 공  ② 땅  ③ 친구 발'], badge: '정답 ①' }, { hero: CATCH_A, ball: hand(CATCH_A), others: [{ at: CATCH_B, color: MATE, num: '2', face: -1 }], dur: 2200, gain: 1 }),
    ]),
    task('🤲', '던지고 잡기', '공에서 눈을 떼지 않고 몸쪽으로 당겨 잡아요. 날아오는 공의 길을 따라 움직여요.', [
      { hero: CATCH_A, ball: hand(CATCH_A), ballMode: 'held', dur: 300, others: [{ at: CATCH_B, color: MATE, num: '2', face: -1 }] },
      ...[0, 1, 2, 3].flatMap((i) => [
        { hero: CATCH_A, ball: hand(CATCH_B), ballMode: 'fly' as const, dur: 760, pose: 'throw' as const, pts: 1, others: [{ at: CATCH_B, color: MATE, num: '2', face: -1 as const }], bubble: i === 0 ? { at: CATCH_B, text: '공을 끝까지 봐요!' } : undefined },
        { hero: CATCH_A, ball: hand(CATCH_A), ballMode: 'fly' as const, dur: 760, others: [{ at: CATCH_B, color: MATE, num: '2', pose: 'throw' as const, face: -1 as const }] },
      ]),
    ]),
    task('🎬', '영상 올리기', '활동 장면을 촬영해 패들렛에 올리고 서로 살펴봐요.', [
      screenShot({ title: '패들렛 · 내 영상', lines: ['던지기·잡기 과정 영상 업로드'], badge: '업로드' }, { hero: CATCH_A, ball: hand(CATCH_A), others: [{ at: CATCH_B, color: MATE, num: '2', face: -1 }], dur: 2200, gain: 1 }),
    ]),
  ],
  record: '지식·이해(퀴즈), 과정·기능(동작 시도), 가치·태도(적극성)를 나누어 평가해요.',
  recordLine: (s) => `주고받기 ${s.pts}회 · 확인 ${s.done}건`,
  hud: (s) => ({ left: ['🤲 주고받기', `${s.pts}회`], right: ['✅ 확인한 것', `${s.done}건`] }),
});

/* 얼티미트(초3) */
const UL_ME: Pt = { x: 150, y: 330 };
const UL_MATE: Pt = { x: 250, y: 250 };
const UL_FOES: Pt[] = [{ x: 190, y: 250 }, { x: 120, y: 200 }];
FIELD_SCENES['p-dab7be4857'] = compose({
  aria: '캐릭터가 경기 영상으로 내 역할을 찾고 AI 추천과 비교한 뒤 빈 곳으로 움직여 공을 받고 던지는 장면',
  stage: { kind: 'field', variant: 'ground', label: '빈 곳으로 이동해 받고 던지기' },
  ball: 'handball',
  prep: { text: '경기 영상에서 내가 팀을 도운 장면을 찾고, AI가 추천한 역할과 비교해요.', hero: UL_ME, ball: null, others: [{ at: UL_MATE, color: MATE, num: '2' }, ...others(UL_FOES, RED, 6, -1)] },
  tasks: [
    task('🎞️', '경기 영상 보기', '영상에서 내가 한 행동을 한 가지 이상 찾고, 그 행동이 팀에 어떤 도움이 됐는지 말해요.', [
      screenShot({ title: '경기 영상 · 내 행동 찾기', lines: ['내 행동: 빈 곳으로 이동해 받기', '팀에 도움: 공격 연결'], badge: '기록' }, { hero: UL_ME, ball: null, dur: 2200, gain: 2, tries: 2 }),
    ]),
    task('🤖', '내 역할 정하기', '생성형 AI의 추천과 내 생각을 비교해요. 다르게 골라도 근거가 있으면 괜찮아요.', [
      screenShot({ title: 'AI 추천 역할 vs 내 선택', lines: ['AI: 받는 사람', '나: 받는 사람 (같음) — 근거: 빈 곳 이동'], badge: '비교' }, { hero: UL_ME, ball: null, dur: 2200, gain: 2, tries: 2, bubble: '내 역할은…' }),
    ]),
    task('🏃', '역할대로 움직이기', '동료와 수비 위치를 보고 빈 곳으로 이동해서 받고, 이어서 던져요.', [
      { hero: UL_ME, ball: null, ballMode: 'held', dur: 400, others: [{ at: UL_MATE, color: MATE, num: '2' }, ...others(UL_FOES, RED, 6, -1)] },
      { hero: { x: 110, y: 270 }, ball: null, ballMode: 'held', dur: 700, moving: true, others: [{ at: UL_MATE, color: MATE, num: '2' }, ...others(UL_FOES, RED, 6, -1)], bubble: { at: { x: 110, y: 270 }, text: '빈 곳으로!' } },
      { hero: { x: 110, y: 270 }, ball: hand(UL_MATE), ballMode: 'held', dur: 200, others: [{ at: UL_MATE, color: MATE, num: '2' }, ...others(UL_FOES, RED, 6, -1)] },
      { hero: { x: 110, y: 270 }, ball: hand({ x: 110, y: 270 }), ballMode: 'fly', dur: 600, others: [{ at: UL_MATE, color: MATE, num: '2' }, ...others(UL_FOES, RED, 6, -1)], gain: 1, tries: 1 },
      { hero: { x: 110, y: 270 }, ball: { x: 120, y: 110 }, ballMode: 'fly', dur: 760, pose: 'throw', others: [{ at: UL_MATE, color: MATE, num: '2' }, ...others(UL_FOES, RED, 6, -1)], gain: 1, tries: 1, burst: { at: { x: 120, y: 110 }, text: '연결!', ok: true } },
    ]),
  ],
  record: '개인 활동지·구두 설명과 경기 속 움직임을 항목마다 충족했는지 확인해요.',
  recordLine: (s) => `충족한 항목 ${s.done}개`,
  hud: (s) => ({ left: ['📋 확인 항목', `${s.tries}개`], right: ['✅ 충족', `${s.done}개`] }),
});

/* ───────── 야구·티볼·킥런볼 ───────── */

const HOME: Pt = { x: 180, y: 398 };
const TEE: Pt = { x: 198, y: 380 };
const hitsList = (fails: Record<number, { to: Pt; tag: string }>, n: number) => {
  const good: Pt[] = [{ x: 150, y: 120 }, { x: 220, y: 110 }, { x: 180, y: 90 }, { x: 110, y: 140 }, { x: 260, y: 150 }, { x: 200, y: 130 }, { x: 140, y: 100 }, { x: 240, y: 120 }, { x: 170, y: 140 }, { x: 210, y: 100 }];
  return Array.from({ length: n }, (_, i) => (fails[i] ? { to: fails[i].to, ok: false, tag: fails[i].tag } : { to: good[i % good.length], ok: true, tag: '성공' }));
};

/* 티볼 타격 (중3) */
FIELD_SCENES['p-efb440e6a4'] = compose({
  aria: '캐릭터가 배팅 티 위의 공을 10번 치고, AI 야구 코치가 타격 자세를 분석하는 장면',
  stage: { kind: 'diamond', variant: 'tee', label: '성공선(남 20m · 여 15m)을 넘기면 성공' },
  ball: 'tball',
  prep: { text: '배팅 티 위의 공을 정확히 쳐서 성공선을 넘겨요. 태블릿으로 타격 동작을 촬영해요.', hero: HOME, ball: TEE, tool: 'bat' },
  tasks: [
    task('⚾', '타격 10회', '성공선을 넘긴 페어 타구만 성공이에요. 파울이나 짧은 타구는 실패예요.', batting(HOME, TEE, hitsList({ 3: { to: { x: 180, y: 262 }, tag: '짧음' }, 7: { to: { x: 28, y: 300 }, tag: '파울' } }, 10))),
    task('🤖', 'AI 자세 분석', '준비 자세, 체중 이동, 몸통 회전, 팔로스루 네 가지를 AI 야구 코치가 봐 줘요.', [
      screenShot({ title: 'AI 야구 코치', lines: ['준비 자세 ✓  체중 이동 ✓', '몸통 회전 ✓  팔로스루 ✕'], badge: '3/4' }, { hero: HOME, ball: TEE, dur: 2400, bubble: '팔로스루!' }),
    ]),
  ],
  record: '성공한 타구 개수와 바르게 수행한 동작 개수로 각각 평가해요.',
  recordLine: (s) => `타격 ${s.tries}회 중 ${s.done}회 성공`,
  hud: (s) => ({ left: ['⚾ 타격', `${s.tries}/10회`], right: ['✅ 성공', `${s.done}개`] }),
});

/* 티볼 타격 (초5) */
FIELD_SCENES['p-8fcb70508c'] = compose({
  aria: '캐릭터가 배트를 바르게 잡고 준비 자세와 스윙을 익힌 뒤 5번 쳐서 목표 구역으로 보내는 장면',
  stage: { kind: 'diamond', variant: 'tee', label: '목표 구역으로 정확히 치기' },
  ball: 'tball',
  prep: { text: '타격 준비 자세, 타격 동작, 타격 정확도 세 가지를 살펴봐요.', hero: HOME, ball: TEE, tool: 'bat' },
  tasks: [
    task('🧍', '준비 자세', '배트를 올바르게 잡고 안정적인 자세로 서요.', [stand(HOME, { dur: 1600, bubble: '배트 잡기 · 발 벌리기', ball: TEE, tool: 'bat' })]),
    task('🔄', '타격 동작', '몸을 돌리고 체중을 옮기며 부드럽게 스윙해요.', [
      stand(HOME, { dur: 700, bubble: '체중 이동', ball: TEE, tool: 'bat' }),
      { hero: HOME, ball: TEE, ballMode: 'held', dur: 500, tool: 'bat', pose: 'swing', bubble: { at: HOME, text: '몸통 회전!' } },
    ]),
    task('🎯', '타격 정확도 5회', '5번 중 몇 번을 목표 구역으로 보냈는지 세요.', batting(HOME, TEE, hitsList({ 2: { to: { x: 180, y: 262 }, tag: '짧음' } }, 5))),
  ],
  record: '5회 중 4회 이상이면 잘함, 2~3회면 보통이에요.',
  recordLine: (s) => `5회 중 ${s.done}회 목표 구역`,
  hud: (s) => ({ left: ['⚾ 타격', `${s.tries}/5회`], right: ['✅ 목표 구역', `${s.done}회`] }),
});

/* 플레이트 야구 송구 (중3) */
const NET_ZONE_OK: Pt[] = [{ x: 176, y: 138 }, { x: 188, y: 146 }, { x: 170, y: 150 }, { x: 184, y: 132 }, { x: 178, y: 142 }];
FIELD_SCENES['p-001f4110bf'] = compose({
  aria: '캐릭터가 그물 망의 1m×1m 구역을 향해 공을 10번 던지고 카메라가 통과 여부를 판독하는 장면',
  stage: { kind: 'diamond', variant: 'throw', label: '남 10m · 여 8m 거리에서 송구' },
  ball: 'tball',
  prep: { text: '그물 망에 정해진 구역(가로 1m × 세로 1m)을 만들고, 카메라가 공이 구역을 지나는지 판독해요.', hero: HOME, ball: hand(HOME) },
  tasks: [
    task('⚾', '송구 10회', '티볼 공을 구역 안으로 던져요. 10번 중 구역 안에 들어간 공만 성공이에요.', shots(HOME, [
      ...NET_ZONE_OK.slice(0, 3).map((to) => ({ to, ok: true, tag: '성공' })),
      { to: { x: 120, y: 90 }, ok: false, tag: '구역 밖' },
      ...NET_ZONE_OK.slice(3).map((to) => ({ to, ok: true, tag: '성공' })),
      { to: { x: 236, y: 184 }, ok: false, tag: '구역 밖' },
      ...NET_ZONE_OK.slice(0, 3).map((to) => ({ to, ok: true, tag: '성공' })),
    ], { pose: 'throw', fly: 640 })),
    task('📷', '카메라 판독', '모션 인식 카메라가 공의 구역 통과를 판독하고, 교사 패드로 무선 전송해 기록해요.', [
      screenShot({ title: '모션 인식 카메라 · 판독', lines: ['구역 통과 여부 자동 판독', '교사 패드로 기록 전송'], badge: '기록' }, { hero: HOME, ball: hand(HOME), dur: 2200 }),
    ]),
  ],
  record: '10번 중 구역 안에 들어간 공의 개수로 평가해요.',
  recordLine: (s) => `10회 중 ${s.done}개 성공`,
  hud: (s) => ({ left: ['⚾ 송구', `${s.tries}/10회`], right: ['✅ 성공', `${s.done}개`] }),
});

/* 티볼 종합 (중2) */
const BASES: Pt[] = [{ x: 275, y: 322 }, { x: 180, y: 232 }, { x: 85, y: 322 }, { x: 180, y: 398 }];
const FIELDERS: Other[] = [{ at: { x: 120, y: 200 }, color: RED, num: '6', face: -1 }, { at: { x: 240, y: 210 }, color: RED, num: '7', face: -1 }, { at: { x: 180, y: 120 }, color: RED, num: '8', face: -1 }];
FIELD_SCENES['p-fe727f316d'] = compose({
  aria: '캐릭터가 티볼 경기에서 안타를 치고 베이스를 돌아 득점하고, 수비도 하며 기록지에 적는 장면',
  stage: { kind: 'diamond', variant: 'tee', label: '경기마다 안타·타점·득점·수비·실책 기록' },
  ball: 'tball',
  prep: { text: '티볼 경기를 하며 안타, 타점, 득점, 수비, 실책 횟수를 기록지에 적어 개인 점수를 받아요.', hero: HOME, ball: TEE, tool: 'bat', others: FIELDERS },
  tasks: [
    task('⚾', '타격(안타)', '공을 쳐서 수비수 사이로 보내면 안타예요.', batting(HOME, TEE, [{ to: { x: 150, y: 150 }, ok: true, tag: '안타!' }]).map((f) => ({ ...f, others: FIELDERS }))),
    task('🏃', '주루(득점)', '1루 → 2루 → 3루 → 홈으로 달려 득점해요.', route(BASES, { ballAt: () => null, mode: 'held', dur: 650, others: FIELDERS }).map((f, i) => ({ ...f, ballMode: 'fly' as const, pts: i === 3 ? 1 : 0, burst: i === 3 ? { at: { x: 180, y: 370 }, text: '득점!', ok: true } : undefined }))),
    task('🧤', '수비', '공을 잡아 베이스로 던져 아웃을 만들면 수비 기록이 늘어요.', [
      { hero: BASES[0], ball: { x: 220, y: 200 }, ballMode: 'held', dur: 300, others: FIELDERS },
      { hero: BASES[0], ball: hand(BASES[0]), ballMode: 'fly', dur: 700, others: FIELDERS, pose: 'squat' },
      { hero: BASES[0], ball: { x: 180, y: 232 }, ballMode: 'fly', dur: 650, others: FIELDERS, pose: 'throw', gain: 1, burst: { at: { x: 180, y: 232 }, text: '아웃!', ok: true } },
    ]),
    task('📱', '기록·동작 분석', '경기가 끝나면 기록지로 개인 점수를 계산하고, 4경기 합산 순위로 성취수준이 정해져요. 동작 분석 앱으로 타격도 점검해요.', [
      screenShot({ title: '개인 점수 기록지', lines: ['안타 · 타점 · 득점 · 수비 · 실책', '4경기 합산 → 남·여 순위'], bars: [0.4, 0.6, 0.5, 0.85], badge: '저장' }, { hero: HOME, ball: TEE, tool: 'bat', dur: 2400, others: FIELDERS }),
    ]),
  ],
  record: '4경기 개인 점수 합산 순위(남·여 따로)로 평가해요.',
  recordLine: (s) => `안타 ${s.tries} · 득점 ${s.pts} · 수비 ${s.done}`,
  hud: (s) => ({ left: ['⚾ 안타·타격', `${s.tries}번`], right: ['🏃 득점 · 🧤 수비', `${s.pts} · ${s.done}`] }),
});

/* 킥런볼 (초6) */
const KICK: Pt = { x: 180, y: 398 };
FIELD_SCENES['p-3771c75d82'] = compose({
  aria: '모둠이 킥런볼 앱으로 공격·수비 전략을 세우고 공을 차서 베이스를 돌아 득점하고 수비하는 장면',
  stage: { kind: 'diamond', variant: 'kick', label: '전략대로 움직이기' },
  ball: 'soccer',
  prep: { text: '갤럭시 패드의 킥런볼 앱으로 공격과 수비 전략을 먼저 세워요.', hero: KICK, ball: foot(KICK), others: [{ at: { x: 100, y: 372 }, color: MATE, num: '2' }, { at: { x: 260, y: 372 }, color: MATE, num: '3' }] },
  tasks: [
    task('📋', '전략 세우기', '공을 어디로 찰지, 수비는 어디에 설지 모둠이 앱에서 함께 정해요.', [
      screenShot({ title: '킥런볼 앱 · 전략판', lines: ['공격: 빈 곳으로 멀리 차기', '수비: 베이스를 나눠 지키기'], badge: '전략' }, { hero: KICK, ball: foot(KICK), others: [{ at: { x: 100, y: 372 }, color: MATE, num: '2' }, { at: { x: 260, y: 372 }, color: MATE, num: '3' }], dur: 2400, bubble: '이렇게 하자!', gain: 1 }),
    ]),
    task('🦵', '공격(차고 달리기)', '전략대로 빈 곳으로 공을 차고, 수비가 잡기 전에 베이스를 돌아요.', [
      { hero: KICK, ball: foot(KICK), ballMode: 'held', dur: 400, others: FIELDERS },
      { hero: KICK, ball: { x: 130, y: 170 }, ballMode: 'fly', dur: 800, pose: 'kick', others: FIELDERS },
      ...route([BASES[0], BASES[1], BASES[2], BASES[3]], { ballAt: () => ({ x: 130, y: 170 }), mode: 'held', dur: 620, others: FIELDERS }).map((f, i) => ({ ...f, gain: i === 3 ? 1 : 0, pts: i === 3 ? 1 : 0 })),
    ]),
    task('🧤', '수비', '공을 잡아 던지고 베이스를 지켜요. 서로 도우며 협력해요.', [
      { hero: BASES[0], ball: { x: 220, y: 210 }, ballMode: 'held', dur: 300, others: FIELDERS },
      { hero: BASES[0], ball: hand(BASES[0]), ballMode: 'fly', dur: 700, others: FIELDERS, pose: 'squat' },
      { hero: BASES[0], ball: { x: 180, y: 232 }, ballMode: 'fly', dur: 650, others: FIELDERS, pose: 'throw', burst: { at: { x: 180, y: 232 }, text: '아웃!', ok: true }, gain: 1 },
    ]),
  ],
  record: '전략을 세우고 수행하는지, 모둠원과 협력하는지를 관찰해 A·B·C로 평가해요.',
  recordLine: (s) => `전략 수행 ${s.done}회 · 득점 ${s.pts}`,
  hud: (s) => ({ left: ['🏃 득점', `${s.pts}점`], right: ['🤝 전략 수행', `${s.done}회`] }),
});

export type { Scene };
