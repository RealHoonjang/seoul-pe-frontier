import { MATE, RED, compose, foot, hand, rally, shots, screenShot, solo, stand, task } from './frames';
import type { Player } from './frames';
import { B0, OWN, SceneMap, serveSet, zoneCenter } from './kit';
import type { Pt, Stage, Stat } from './types';

const volley = (label?: string, more: object = {}): Stage => ({ kind: 'net', sport: 'volley', label, ...more });
const badminton = (label?: string, more: object = {}): Stage => ({ kind: 'net', sport: 'badminton', label, ...more });
const pickle = (label?: string, more: object = {}): Stage => ({ kind: 'net', sport: 'pickle', label, ...more });

const ME: Pt = { x: 180, y: 330 };
const FOE: Pt = { x: 180, y: 130 };
/** 단식 경기 두 사람 */
const duel = (tool: 'racket' | null): Player[] => [
  { at: ME, tool },
  { at: FOE, color: RED, tool, face: -1 },
];
/** 복식·2:2 네 사람 */
const four = (tool: 'racket' | null): Player[] => [
  { at: { x: 110, y: 330 }, tool },
  { at: { x: 230, y: 330 }, color: MATE, tool },
  { at: { x: 110, y: 130 }, color: RED, tool, face: -1 },
  { at: { x: 230, y: 130 }, color: RED, tool, face: -1 },
];
const WIN: Pt = { x: 150, y: 110 }; // 우리가 득점하는 자리(상대 코트)
const LOSE: Pt = { x: 210, y: 340 }; // 상대가 득점하는 자리(우리 코트)

const pct = (a: number, b: number) => `${b ? Math.round((a / b) * 100) : 0}%`;
const S = (t: string) => t;

export const NET_SCENES: SceneMap = {};

/* 빅발리볼 서브 평가 (중1) */
NET_SCENES['p-6db5f0732e'] = compose({
  aria: '캐릭터가 정해진 위치에서 빅발리볼 서브를 10회 실시하고 성공 개수를 기록하는 장면',
  stage: volley('정해진 위치(라인 밖)에서 서브', { laptop: '동작인식' }),
  ball: 'volley',
  prep: { text: '정해진 위치(라인 밖)에 서요. 옆의 노트북은 동작인식 프로그램으로 공이 넘어가는 장면을 녹화해요.', hero: B0 },
  tasks: [
    task('🏐', '서브', '언더 또는 오버 핸드로 서브를 10회 실시해요. 공이 네트를 넘어 코트 안에 떨어지면 성공이에요.', shots(B0, serveSet(10, [2, 6]))),
  ],
  record: '프로그램이 인/아웃을 판정해 성공 개수를 기록해요. 두 번 실시해 더 좋은 기록을 사용해요.',
  recordLine: (s) => `${s.tries}회 중 ${s.done}개 성공`,
  hud: (s) => ({ left: ['🎯 서브 시도', `${s.tries}/10회`], right: ['✅ 성공한 개수', `${s.done}개`] }),
});

/* 배구 기초 기능(언더핸드 패스·서브) (중3) */
NET_SCENES['p-79ed35e0da'] = compose({
  aria: '캐릭터가 원 안에서 언더핸드 패스를 연속하고, 서브 10회를 한 뒤 태블릿 영상으로 자세를 점검하는 장면',
  stage: volley('서브는 엔드라인 뒤에서'),
  ball: 'volley',
  prep: { text: '패스는 지름 3m 원 안에서, 서브는 엔드라인 뒤에서 해요. 모둠은 태블릿을 삼각대에 세워 동작을 촬영해요.', hero: OWN },
  tasks: [
    task('🙌', '연속 패스', '언더핸드 직상 패스를 원 안에서 이어 가요. 공이 머리 높이 이상 올라가야 성공이고 연속 횟수로 평가해요.', solo(OWN, 10, { height: 84 })),
    task('🏐', '서브', '언더핸드 서브 10회 중 상대 코트에 들어간 개수로 평가해요.', shots(B0, serveSet(10, [3, 7]), { count: 'pts' })),
    task('📱', '영상 점검', '슬로모션으로 찍은 내 동작을 보고 자세 점검표를 작성해 구글 클래스룸에 제출해요.', [
      screenShot({ title: '내 동작 영상(슬로모션)', lines: ['무릎·팔 각도 확인', '자세 점검표 작성 → 클래스룸 제출'], badge: '제출' }, { hero: OWN, ball: hand(OWN), dur: 2200, bubble: '자세 확인!' }),
    ]),
  ],
  record: '교사는 태블릿으로 기록을 입력하고, 연속 패스 횟수와 서브 성공 개수가 누적 관리돼요.',
  recordLine: (s) => `패스 ${s.done}회 · 서브 ${s.pts}/${s.tries}`,
  hud: (s) => ({ left: ['🙌 연속 패스', `${s.done}회`], right: ['🎯 서브 성공', `${s.pts}/${s.tries}`] }),
});

/* 배구 서브 평가(구역 점수) (중3) */
const zoneServes = [
  { z: 8, ok: true, pts: 9, tag: '+9점' },
  { z: 5, ok: true, pts: 7, tag: '+6점 +1(오버)' },
  { z: 2, ok: true, pts: 4, tag: '+4점' },
];
NET_SCENES['p-3880e04140'] = compose({
  aria: '캐릭터가 서브 3회를 해서 상대 코트를 9등분한 구역에 떨어뜨리고 점수를 합산하는 장면',
  stage: volley('엔드라인 뒤에서 서브', { zones: true }),
  ball: 'volley',
  prep: { text: '상대 코트를 우물 정(井) 자로 9등분했어요. 서브 3회 동안 언더·오버 서브를 골라서 해요.', hero: B0 },
  tasks: [
    task('🏐', '서브 3회', '낙하 구역에 따라 점수를 받아요. 오버 서브가 성공하면 1점을 더 받아요.', shots(B0, zoneServes.map((s) => ({ to: zoneCenter(s.z), ok: s.ok, tag: s.tag, pts: s.pts, zone: s.z })), { fly: 700 })),
    task('🎥', '영상 확인', '구역이 애매하면 태블릿 슬로모션 영상으로 다시 확인해요. 경계선에 떨어진 공은 높은 점수 구역으로 인정해요.', [
      screenShot({ title: '슬로모션 재확인', lines: ['경계선 낙하 → 높은 점수 구역 인정'], badge: '확인' }, { hero: B0, ball: hand(B0), dur: 2200, bubble: '다시 보기' }),
    ]),
  ],
  record: '구역 번호와 서브 종류를 구글 스프레드시트에 입력하면 점수가 자동으로 합산돼요.',
  recordLine: (s) => `구역 점수 합계 ${s.pts}점 / 30점`,
  hud: (s) => ({ left: ['🎯 서브', `${s.tries}/3회`], right: ['🏆 구역 점수', `${s.pts}점`] }),
});

/* 배구 토스·서브 (중1) */
NET_SCENES['p-cdfb02dcaa'] = compose({
  aria: '캐릭터가 토스를 연속하고 서브를 8번 시도하며 교사 노트북에 기록하는 장면',
  stage: volley('서브는 정해진 위치에서'),
  ball: 'volley',
  prep: { text: '토스와 서브를 각각 2회씩 실시하고, 그중 좋은 기록을 사용해요.', hero: OWN },
  tasks: [
    task('🙌', '토스', '언더·오버 토스를 자유롭게 써서, 머리 위 1m 이상으로 공을 떨어뜨리지 않고 이어 가요.', solo(OWN, 8, { height: 90 })),
    task('🏐', '서브', '서브 8개를 시도해 네트를 넘겨 정해진 공간에 떨어진 개수를 세요.', shots(B0, serveSet(8, [4]), { count: 'pts' })),
    task('💻', '기록 입력', '교사가 노트북 기록표에 바로 입력하면 둘 중 좋은 기록이 자동으로 점수에 반영돼요.', [
      screenShot({ title: '기록표(스프레드시트)', lines: ['토스·서브 1·2차 기록 입력', '좋은 기록 자동 반영'], badge: '저장' }, { hero: OWN, ball: hand(OWN), dur: 2200 }),
    ]),
  ],
  record: '학급별로 기록이 쌓여 결시자와 재평가 대상을 한 파일에서 확인할 수 있어요.',
  recordLine: (s) => `토스 ${s.done}회 · 서브 ${s.pts}/${s.tries}`,
  hud: (s) => ({ left: ['🙌 토스 성공', `${s.done}회`], right: ['🎯 서브 성공', `${s.pts}/${s.tries}`] }),
});

/* 배구 언더 토스(AI 웹앱) (중1) */
const underTrack = [true, true, true, false, true, true, true, true];
NET_SCENES['p-7240eeca00'] = compose({
  aria: '캐릭터가 디벗 앞에서 언더 패스를 하고 자세 인식 앱이 정확도를 계산하는 장면',
  stage: volley('측면에서 전신이 보이게 디벗 설치'),
  ball: 'volley',
  prep: { text: '디벗을 측면에 세워 전신이 나오게 해요. 웹앱이 무릎·고관절·팔꿈치를 인식해요.', hero: OWN },
  tasks: [
    task('🤖', 'AI 리시브 훈련(1분)', '공이 떨어지는 속도·크기를 중간으로 두고 1분 동안 언더 패스를 해요. 정확도로 평가해요.', solo(OWN, 8, {
      height: 80,
      track: underTrack,
      screen: (i) => ({ title: 'AI 리시브 훈련', lines: ['난이도: 중간 · 중간'], badge: `정확도 ${Math.round((100 * (i + 1 - (i >= 3 ? 1 : 0))) / (i + 1))}%` }),
    })),
    task('📐', '자세 인식(30초)', '무릎·고관절이 굽혔다 펴지고 팔꿈치가 펴져야 자세로 인정되어 화면에 숫자가 올라가요.', solo(OWN, 8, {
      height: 80,
      track: [true, true, true, true, true, false, true, true],
      screen: (i) => ({ title: '자세 인식', lines: ['무릎·고관절 굽힘 ✓', '팔꿈치 펴짐 ✓'], badge: `${i + 1}개` }),
    })),
  ],
  record: '정확도(%)와 인식된 개수가 앱에 기록돼요.',
  recordLine: (s) => `자세 인식 ${s.pts}회 / ${s.tries}회 (${pct(s.pts, s.tries)})`,
  hud: (s) => ({ left: ['🏐 패스', `${s.tries}회`], right: ['📊 정확도', pct(s.pts, s.tries)] }),
});

/* 배구 언더핸드 패스·서브(배구9) (초6) */
NET_SCENES['p-db7031678e'] = compose({
  aria: '캐릭터가 모션 인식 앱 앞에서 언더핸드 패스와 서브를 하고 자세 피드백을 받는 장면',
  stage: volley('모션 인식 AI(배구9)로 자세 측정'),
  ball: 'volley',
  prep: { text: '디벗의 모션 인식 AI가 자세를 측정하고 피드백을 줘요.', hero: OWN },
  tasks: [
    task('🙌', '언더핸드 패스', '무릎을 굽히고 상체를 기울인 준비자세 → 팔의 면으로 정확히 → 다음 동작으로 연결하는지 봐요.', solo(OWN, 7, {
      height: 80,
      screen: (i) => ({ title: '배구9 · 패스', lines: ['준비자세 ✓', i > 2 ? '공의 정확성 ✓' : '공의 정확성 …'], badge: `${i + 1}개` }),
    })),
    task('🏐', '서브', '안정된 자세와 올바른 토스·타격으로 서브를 하고, 상대 코트 안으로 넘기는지 봐요.', shots(B0, serveSet(7, [5]), { count: 'pts' })),
  ],
  record: '패스와 서브 성공 개수로 매우 잘함·잘함·보통이 정해져요.',
  recordLine: (s) => `패스 ${s.done}개 · 서브 ${s.pts}/${s.tries}`,
  hud: (s) => ({ left: ['🙌 패스 성공', `${s.done}개`], right: ['🎯 서브 성공', `${s.pts}/${s.tries}`] }),
});

/* 빅발리볼 전개 과정 (초6 모둠) */
const trio: Player[] = [
  { at: { x: 110, y: 330 } },
  { at: { x: 250, y: 330 }, color: MATE },
  { at: { x: 180, y: 285 }, color: MATE },
  { at: { x: 180, y: 130 }, color: RED, face: -1 },
];
NET_SCENES['p-a4115735be'] = compose({
  aria: '모둠이 빅발리볼을 5회 이내로 연결해 상대 코트로 넘기고 앱에 기록하는 장면',
  stage: volley('모둠원 모두 함께'),
  ball: 'volley',
  prep: { text: '모둠원이 패스로 공을 이어 5회 이내에 상대 코트로 넘겨요. 크롬북으로 전개 과정을 촬영해요.', hero: trio[0].at, others: trio.slice(1).map((p, i) => ({ at: p.at, color: p.color, num: String(i + 2), face: p.face })) },
  tasks: [
    task('🤝', '5회 이내로 넘기기', '떨어뜨리지 않고 패스로 연결해 상대 코트로 넘겨요. 마지막 터치는 네트 너머로!', rally(trio, [0, 1, 2, 0], { countAll: true, final: { to: { x: 190, y: 120 }, ok: true, tag: '넘김!', gain: 0, pts: 1, tries: 0 } })),
    task('📊', '패스 랩 기록', '앱이 볼 터치 균등도 지수를 계산해서 누가 몇 번 공을 만졌는지 보여 줘요.', [
      screenShot({ title: '빅발리볼 패스 랩', lines: ['볼 터치 균등도 지수'], bars: [0.33, 0.33, 0.34], badge: '92점' }, { hero: trio[0].at, ball: hand(trio[0].at), others: trio.slice(1).map((p, i) => ({ at: p.at, color: p.color, num: String(i + 2), face: p.face })), dur: 2400 }),
    ]),
  ],
  record: '패스 횟수와 바운드·홀딩 여부, 터치 균등도 점수로 평가해요.',
  recordLine: (s) => `패스 ${s.done}회 · 상대 코트로 ${s.pts}번 넘김`,
  hud: (s) => ({ left: ['🤝 패스 횟수', `${s.done}회`], right: ['🎯 넘기기 성공', `${s.pts}번`] }),
});

/* 빅발리볼 종합(초6) */
const duo: Player[] = [
  { at: { x: 110, y: 330 } },
  { at: { x: 230, y: 330 }, color: MATE },
  { at: { x: 110, y: 130 }, color: RED, face: -1 },
  { at: { x: 230, y: 130 }, color: RED, face: -1 },
];
NET_SCENES['p-34d00a23b6'] = compose({
  aria: '캐릭터가 서브·리시브·패스를 차례로 하고, 모둠이 60초 동안 공을 주고받는 랠리를 하는 장면',
  stage: volley('서브 3 · 리시브 3 · 패스 4'),
  ball: 'volley',
  prep: { text: '개인 과제는 서브 3회 → 리시브 3회 → 패스 4회 순서예요. 이어서 모둠 랠리를 해요.', hero: B0 },
  tasks: [
    task('🏐', '서브 3회', '언더핸드로 서브를 3번 넣어요.', shots(B0, serveSet(3, [1]), { count: 'pts' })),
    task('🛡️', '리시브 3회', '넘어오는 공을 언더핸드로 받아 올려요.', [
      stand(OWN, { dur: 350, ball: hand(OWN) }),
      ...[0, 1, 2].flatMap(() => [
        { hero: OWN, ball: { x: 180, y: 130 }, ballMode: 'held' as const, dur: 150 },
        { hero: OWN, ball: hand(OWN), ballMode: 'fly' as const, dur: 520, pose: 'squat' as const, pts: 1, tries: 1 },
        { hero: OWN, ball: { x: 190, y: 240 }, ballMode: 'fly' as const, dur: 300 },
      ]),
    ]),
    task('🙌', '패스 4회', '패스는 오버·언더 자유예요. 연속으로 4번 이어요.', solo(OWN, 4, { count: 'pts' })),
    task('🤝', '모둠 랠리(60초)', '네트를 사이에 두고 4명이 둘씩 마주 서서, 같은 사람이 연속으로 넘길 수 없어요. 공이 넘어간 횟수를 세요.', rally(duo, [0, 2, 1, 3, 0, 2, 1, 3, 0, 2, 1], { dur: 480 })),
  ],
  record: '개인이 성공한 과제 개수와 60초 동안 공이 넘어간 횟수를 각각 평가해요.',
  recordLine: (s) => `개인 과제 ${s.pts}개 · 모둠 랠리 ${s.done}회`,
  hud: (s) => ({ left: ['👤 개인 과제', `${s.pts}/10개`], right: ['🤝 모둠 랠리', `${s.done}회`] }),
});

/* 초6 배구 모둠 찬스볼 */
const hoops: Pt[] = [{ x: 110, y: 130 }, { x: 250, y: 170 }];
const trio2: Player[] = [
  { at: { x: 110, y: 330 } },
  { at: { x: 180, y: 290 }, color: MATE },
  { at: { x: 250, y: 330 }, color: MATE },
];
const trioOthers = trio2.slice(1).map((p, i) => ({ at: p.at, color: p.color, num: String(i + 2) }));
NET_SCENES['p-424678fc2a'] = compose({
  aria: '모둠이 찬스볼을 받아 모두 터치한 뒤 수비 훌라후프를 피해 상대 코트로 넘기는 장면',
  stage: volley('훌라후프 = 수비수 위치', { hoops, hoopLabel: '수비' }),
  ball: 'volley',
  prep: { text: '찬스볼이 우리 코트로 넘어오면 모든 모둠원이 공을 터치한 뒤 상대 코트로 넘겨요.', hero: trio2[0].at, others: trioOthers },
  tasks: [
    task('🎁', '찬스볼 받기', '상대가 넘겨 준 찬스볼을 우리 코트에서 받아요.', [
      { hero: trio2[0].at, others: trioOthers, ball: { x: 180, y: 140 }, ballMode: 'held', dur: 400 },
      { hero: trio2[0].at, others: trioOthers, ball: hand(trio2[0].at), ballMode: 'fly', dur: 800, tries: 1 },
    ]),
    task('🤝', '모두 터치', '원바운드 이내로 공을 이어서 모든 모둠원이 한 번씩 만져요. 언더·오버 패스는 상관없어요.', rally(trio2, [0, 1, 2], { dur: 600, countAll: true, gainHop: 'pts' })),
    task('🎯', '훌라후프 피하기', '마지막 사람은 수비수(훌라후프)가 없는 곳으로 공을 떨어뜨려요. 1차는 수비에 걸려 다시 도전해요.', [
      ...rally(trio2, [2], { final: { to: { x: 112, y: 132 }, ok: false, tag: '수비 닿음', tries: 1, gain: 0 } }).slice(1),
      { hero: trio2[2].at, others: trio2.filter((_, i) => i !== 2).map((p, i) => ({ at: p.at, color: p.color, num: String(i + 1) })), ball: hand(trio2[2].at), ballMode: 'held', dur: 500 },
      ...rally(trio2, [2], { final: { to: { x: 190, y: 96 }, ok: true, tag: '성공!', tries: 1 } }).slice(1),
    ]),
  ],
  record: '몇 번째 시도에서 성공했는지로 평가해요. 2차 이내 성공이면 잘함이에요.',
  recordLine: (s) => `${s.tries}차 시기에 성공`,
  hud: (s) => ({ left: ['🔁 시도', `${Math.max(s.tries - 1, 0)}차`], right: ['✅ 성공', `${s.done}회`] }),
});

/* 배드민턴 서브·랠리 (초6) */
NET_SCENES['p-97a5bce4ee'] = compose({
  aria: '캐릭터가 서비스 구역에서 목표 구역으로 서브를 10회 하고, 짝과 연속 랠리를 하는 장면',
  stage: badminton('목표 구역으로 서브', { hoops: [{ x: 110, y: 170 }, { x: 210, y: 170 }], hoopLabel: '목표' }),
  ball: 'shuttle',
  prep: { text: '정해진 서비스 구역에서 목표 구역으로 서브를 10번 보내고, 짝과 연속 랠리도 해요.', hero: B0, tool: 'racket' },
  tasks: [
    task('🏸', '서브 정확도 10회', '네트를 넘어 지정 구역에 닿으면 성공이에요.', shots(B0, serveSet(10, [3, 8], { pool: [{ x: 112, y: 172 }, { x: 208, y: 170 }, { x: 118, y: 168 }, { x: 204, y: 174 }, { x: 110, y: 170 }] }), { tool: 'racket', count: 'pts' })),
    task('🔁', '연속 랠리', '짝과 네트를 사이에 두고 셔틀콕을 떨어뜨리지 않고 이어요. 3회 시도 중 최고 기록을 인정해요.', rally(duel('racket'), [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], { countAll: true, dur: 440 })),
  ],
  record: '서브 성공 개수와 최고 연속 랠리 횟수로 각각 성취수준이 정해져요.',
  recordLine: (s) => `서브 ${s.pts}/${s.tries} · 연속 랠리 ${s.done}회`,
  hud: (s) => ({ left: ['🎯 서브 성공', `${s.pts}/${s.tries}`], right: ['🔁 연속 랠리', `${s.done}회`] }),
});

/* 배드민턴 기능 평가(백핸드 숏서비스 + 리그) (중3) */
const shortServe = (n: number, fails: number[]) =>
  serveSet(n, fails, { pool: [{ x: 120, y: 196 }, { x: 200, y: 190 }, { x: 160, y: 200 }, { x: 220, y: 194 }, { x: 140, y: 192 }] });
NET_SCENES['p-a27c17d180'] = compose({
  aria: '캐릭터가 백핸드 숏 서비스를 5회 하고 학급 풀리그 경기를 하며 패드로 궤적을 분석하는 장면',
  stage: badminton('백핸드 숏 서비스', { laptop: '패드' }),
  ball: 'shuttle',
  prep: { text: '갤럭시 패드로 서비스 자세와 셔틀콕 궤적을 분석해요.', hero: B0, tool: 'racket' },
  tasks: [
    task('🏸', '백핸드 숏 서비스 5회', '서비스 규칙을 어기면 실패예요. 성공한 횟수로 평가해요.', shots(B0, shortServe(5, [3]), { tool: 'racket', fly: 640 })),
    task('📱', '궤적 분석', '패드가 서비스 자세와 셔틀콕이 날아간 궤적을 분석해요.', [
      screenShot({ title: '셔틀콕 궤적 분석', lines: ['네트 위 통과 높이 ✓', '낙하 지점: 숏 서비스 라인 안'], badge: '분석' }, { hero: B0, ball: hand(B0), dur: 2200 }),
    ]),
    task('🏆', '학급 풀리그', '승패로 순위를 정하고, 동률이면 승자승으로 가려요. 결과는 교사 패드로 기록해요.', rally(duel('racket'), [0, 1, 0, 1, 0], { dur: 440, final: { to: WIN, ok: true, tag: '득점!', gain: 1, tries: 0, pts: 1 } })),
  ],
  record: '서브 성공 횟수와 풀리그 순위(상위 %)로 평가해요.',
  recordLine: (s) => `서브 ${s.tries}회 중 ${s.done}회 · 리그 득점 ${s.pts}`,
  hud: (s) => ({ left: ['🎯 서브', `${s.tries}/5회`], right: ['✅ 성공·승리', `${s.done}`] }),
});

/* 배드민턴 종합(고1) */
const pointsServes = serveSet(10, [4, 8], { okTag: '+3' }).map((s, i) => ({ ...s, pts: s.ok ? (i === 5 ? 1 : 3) : 0, tag: s.ok ? (i === 5 ? '+1' : '+3') : s.tag, ok: s.ok }));
NET_SCENES['p-7216672bf7'] = compose({
  aria: '캐릭터가 서비스 구역에 서브 10회를 하고 포인트를 모으고, 복식 경기를 하며 기록 앱에 입력하는 장면',
  stage: badminton('서비스 코트 지정 구역에 서브', { laptop: '기록앱', hoops: [{ x: 120, y: 190 }, { x: 200, y: 100 }], hoopLabel: '지정' }),
  ball: 'shuttle',
  prep: { text: '서브 10회(롱 서브 2회 이상)와 복식 경기를 해요. 경기 기록은 자체 개발 앱에 입력해요.', hero: B0, tool: 'racket' },
  tasks: [
    task('🏸', '서브 10회', '지정 구역에 넣으면 3포인트, 그 밖에는 1포인트, 실패는 0포인트예요. 롱 서브도 섞어요.', shots(B0, pointsServes, { tool: 'racket' })),
    task('🤝', '복식 경기', '파트너와 함께 복식 경기를 해요. 15점 단판으로 승패를 정해요.', rally(four('racket'), [0, 2, 1, 3, 0, 2, 1], { dur: 420, final: { to: { x: 170, y: 120 }, ok: true, tag: '득점!', gain: 1, tries: 0 } })),
    task('📺', '기록 앱', '경기 기록이 스마트 TV에 나타나고 개인별 승률·참여 횟수가 누적돼요.', [
      screenShot({ title: '복식 기록 앱 · 스마트 TV', lines: ['승률 = 이긴 경기 ÷ 전체 경기', '참여 횟수 누적'], bars: [0.5, 0.6, 0.55, 0.8], badge: '저장' }, { hero: { x: 110, y: 330 }, ball: null, others: four('racket').slice(1).map((p, i) => ({ at: p.at, color: p.color, num: String(i + 2), face: p.face, tool: p.tool })), dur: 2400, tries: 0 }),
    ]),
  ],
  record: '서브 포인트 합계, 복식 승률, 복식 참여 횟수를 합산해 평가해요.',
  recordLine: (s) => `서브 ${s.pts}포인트 · 복식 ${s.done}승`,
  hud: (s) => ({ left: ['🏸 서브 포인트', `${s.pts}점`], right: ['🏆 복식 승리', `${s.done}승`] }),
});

/* 하이클리어 + AI (중3) */
const clears = [
  { to: { x: 170, y: 78 }, ok: true, tag: '높고 깊게' },
  { to: { x: 196, y: 84 }, ok: true, tag: '높고 깊게' },
  { to: { x: 160, y: 74 }, ok: true, tag: '높고 깊게' },
];
NET_SCENES['p-fc8a06aa83'] = compose({
  aria: '캐릭터가 하이클리어를 촬영하고 AI 피드백으로 동작을 고친 뒤 다시 촬영해 비교하는 장면',
  stage: badminton('삼각대로 하이클리어 촬영', { laptop: '촬영 중' }),
  ball: 'shuttle',
  prep: { text: '삼각대로 내 하이클리어를 촬영하고, 동작 분석 AI와 생성형 AI의 도움을 받아요.', hero: B0, tool: 'racket' },
  tasks: [
    task('🎥', '1차 촬영', '준비 자세, 타점, 스윙 궤적, 임팩트를 영상으로 남겨요.', shots(B0, [{ to: { x: 190, y: 150 }, ok: false, tag: '낮음' }], { tool: 'racket', pose: 'hit' })),
    task('🤖', 'AI 피드백', '동작 분석 AI가 고칠 점을 알려 줘요. 생성형 AI에게 핵심 동작과 개선 방법도 물어봐요.', [
      screenShot({ title: '동작 분석 AI', lines: ['타점이 낮아요 → 더 높게', '스윙 궤적: 뒤 → 앞 ✓'], badge: '피드백' }, { hero: B0, ball: hand(B0), dur: 2400, bubble: '그렇구나!', tries: 0 }),
    ]),
    task('🏸', '수정 후 재촬영', '피드백대로 고쳐서 높고 깊게 보내고, 이전 영상과 비교해요.', shots(B0, clears, { tool: 'racket', pose: 'hit', fly: 760 })),
    task('📝', '자기성찰', '변화 과정을 비교하고 다음 학습 목표를 세워요.', [
      screenShot({ title: '자기성찰 · 다음 목표', lines: ['1차 vs 2차 영상 비교', '다음 목표: 비거리 안정'], badge: '완료' }, { hero: B0, ball: hand(B0), dur: 2200 }),
    ]),
  ],
  record: '동작 정확성, 타구 결과, AI 피드백 활용, 자기성찰을 기준표로 평가해요.',
  recordLine: (s) => `깊은 타구 ${s.done}회 · 영상 촬영 ${s.tries}회`,
  hud: (s) => ({ left: ['🎥 촬영', `${s.tries}회`], right: ['🏸 높고 깊은 타구', `${s.done}회`] }),
});

/* 피클볼 주고받기 (초3) */
NET_SCENES['p-e16053898a'] = compose({
  aria: '두 사람이 피클볼을 3분 동안 주고받고 동료가 평가하는 장면',
  stage: pickle('주어진 코트 안에서'),
  ball: 'pickle',
  prep: { text: '짝과 함께 주어진 코트 안에서 공을 주고받아요. 같은 모둠 친구가 평가자예요.', hero: ME, tool: 'racket' },
  tasks: [
    task('🏓', '주고받기', '짧게, 또는 길게 넘어온 공에 맞게 움직여 라켓으로 정확히 상대 코트로 보내요.', rally(duel('racket'), [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], { countAll: true, dur: 420 }).map((f) => ({ ...f, timed: true }))),
    task('📋', '동료 평가', '질문지를 보고 친구의 움직임을 평가하고, 시간을 재거나 기록을 확인해요.', [
      screenShot({ title: '동료 평가(크롬북)', lines: ['라켓에 공을 정확히 맞혔나요?', '공이 없을 때도 움직였나요?'], badge: '체크' }, { hero: ME, ball: hand(ME), others: [{ at: FOE, color: RED, tool: 'racket', face: -1 }], dur: 2400 }),
    ]),
  ],
  record: '성공 횟수와 지속 시간 모두 모둠 친구가 확인해 기록해요.',
  recordLine: (s) => `주고받기 ${s.done}회 · ${s.timerSec.toFixed(0)}초 지속`,
  hud: (s) => ({ left: ['🏓 주고받기', `${s.done}회`], right: ['⏱ 지속 시간', `${s.timerSec.toFixed(0)}초`] }),
  timeScale: 8,
});

/* 피클볼 실전 경기(고1) */
NET_SCENES['p-c13fdc1806'] = compose({
  aria: '캐릭터가 피클볼 단식 7점 경기를 하고 결과를 구글 시트에 입력하는 장면',
  stage: pickle('논발리존(키친)·더블 바운스 룰'),
  ball: 'pickle',
  prep: { text: '반코트 단식 7점 경기예요. 듀스는 없고, 친구들과 돌아가며 경기해요.', hero: ME, tool: 'racket', others: [{ at: FOE, color: RED, tool: 'racket', face: -1, num: '7' }] },
  tasks: [
    task('🏓', '단식 7점 경기', '서브, 딩크샷, 발리 등 경기 기능과 더블 바운스·키친 규칙을 지키며 경기해요.', [
      ...rally(duel('racket'), [0, 1, 0, 1, 0], { dur: 460, final: { to: WIN, ok: true, tag: '득점!', pts: 1, gain: 0 } }),
      ...rally(duel('racket'), [1, 0, 1, 0], { dur: 460, final: { to: LOSE, ok: false, tag: '실점', opp: 1, gain: 0 } }),
      ...rally(duel('racket'), [0, 1, 0, 1, 0, 1, 0], { dur: 460, final: { to: { x: 220, y: 96 }, ok: true, tag: '득점!', pts: 1, gain: 0 } }),
    ]),
    task('📊', '결과 입력', '경기가 끝나면 두 학생이 득점·실점을 함께 입력해요. 시트가 경기 수와 승률을 자동으로 계산해요.', [
      screenShot({ title: '구글 시트 · 경기 기록', lines: ['상대 번호 · 득점 · 실점', '경기 수·승률·순위 자동 계산'], bars: [0.4, 0.55, 0.5, 0.7, 0.8], badge: '저장' }, { hero: ME, ball: hand(ME), others: [{ at: FOE, color: RED, tool: 'racket', face: -1, num: '7' }], dur: 2400, pts: 0 }),
    ]),
  ],
  record: '경기 참여 횟수(10점)와 승률(10점)을 더한 점수로 평가해요.',
  recordLine: (s) => `이번 경기 ${s.pts} : ${s.opp} · 총 ${s.tries}랠리`,
  hud: (s) => ({ left: ['🏆 나 : 상대', `${s.pts} : ${s.opp}`], right: ['🏓 랠리', `${s.tries}회`] }),
});

/* 배드민턴 개인 리그(중3) */
NET_SCENES['p-5878977cbe'] = compose({
  aria: '캐릭터가 단식 15점 개인 리그전을 하고 이기면 2점, 지면 1점을 받는 장면',
  stage: badminton('개인 리그전 · 단식 15점', { laptop: '기록지' }),
  ball: 'shuttle',
  prep: { text: '변형 배드민턴 1:1 경기를 해요. 같은 친구와는 한 번만 겨루고, 다 만나면 한 번 더 할 수 있어요.', hero: ME, tool: 'racket', others: [{ at: FOE, color: RED, tool: 'racket', face: -1, num: '3' }] },
  tasks: [
    task('🏸', '단식 경기', '15점 경기를 해서 이기면 포인트 2, 지면 포인트 1을 받아요.', [
      ...rally(duel('racket'), [0, 1, 0, 1, 0], { dur: 430, final: { to: WIN, ok: true, tag: '승리! +2', pts: 2, gain: 1 } }),
      ...rally(duel('racket'), [1, 0, 1, 0], { dur: 430, final: { to: LOSE, ok: false, tag: '패배 +1', pts: 1, gain: 0 } }),
      ...rally(duel('racket'), [0, 1, 0, 1, 0, 1, 0], { dur: 430, final: { to: { x: 222, y: 96 }, ok: true, tag: '승리! +2', pts: 2, gain: 1 } }),
    ]),
    task('📱', '기록', '점수 기록지를 쓰고 구글 스프레드시트에 연동해 포인트를 쌓아요.', [
      screenShot({ title: '리그 기록(아이패드)', lines: ['승 2 · 패 1', '누적 포인트 합산'], bars: [0.3, 0.5, 0.45, 0.7], badge: '저장' }, { hero: ME, ball: hand(ME), others: [{ at: FOE, color: RED, tool: 'racket', face: -1, num: '3' }], dur: 2400, tries: 0 }),
    ]),
  ],
  record: '리그 전체 포인트 합계가 높을수록 높은 성취수준이에요.',
  recordLine: (s) => `${s.done}승 ${s.tries - s.done}패 · ${s.pts}포인트`,
  hud: (s) => ({ left: ['🏆 전적', `${s.done}승 ${Math.max(s.tries - s.done, 0)}패`], right: ['🔢 포인트', `${s.pts}점`] }),
});

/* 피클볼 기능 + 리그(중3) */
NET_SCENES['p-9fef7f2d04'] = compose({
  aria: '캐릭터가 짝과 드라이브·발리 기능 과제를 시간 안에 하고 리그전을 하며 순위를 확인하는 장면',
  stage: pickle('정해진 라인을 넘지 않고', { laptop: '대진표' }),
  ball: 'pickle',
  prep: { text: '2인 1조로 드라이브와 발리 과제를 하고, 리그전에 참여해요. 결과는 체육관 모니터에 나와요.', hero: ME, tool: 'racket', others: [{ at: FOE, color: RED, tool: 'racket', face: -1, num: '2' }] },
  tasks: [
    task('⏱️', '드라이브 30초', '정해진 라인을 넘지 않고 짝과 드라이브를 이어요. 2회 중 좋은 기록을 써요.', rally(duel('racket'), [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], { countAll: true, dur: 380 }).map((f) => ({ ...f, timed: true }))),
    task('⚡', '발리 20초', '공이 땅에 닿기 전에 바로 쳐서 더 빠르게 주고받아요.', rally(duel('racket'), [0, 1, 0, 1, 0, 1, 0, 1, 0], { countAll: true, dur: 300 }).map((f) => ({ ...f, timed: true }))),
    task('🏆', '리그전', '규칙을 지키고 심판의 판정을 존중하며 리그전 경기를 해요.', rally(duel('racket'), [0, 1, 0, 1, 0], { dur: 440, final: { to: WIN, ok: true, tag: '득점!', pts: 1, gain: 0, tries: 0 } })),
  ],
  record: '기능 과제 점수와 리그전 점수를 합산해 순위와 티어가 모니터에 공개돼요.',
  recordLine: (s) => `랠리 ${s.done}회 · 리그 득점 ${s.pts}`,
  hud: (s) => ({ left: ['🔁 주고받기', `${s.done}회`], right: ['🏆 리그 득점', `${s.pts}점`] }),
  timeScale: 3,
});

/* 배구 학급 리그(중3) */
const six: Player[] = [
  { at: { x: 110, y: 330 } },
  { at: { x: 180, y: 292 }, color: MATE },
  { at: { x: 250, y: 330 }, color: MATE },
  { at: { x: 180, y: 120 }, color: RED, face: -1 },
];
NET_SCENES['p-ff2350fed9'] = compose({
  aria: '학급 배구 리그전에서 리시브·토스·스파이크 3단 플레이로 득점하고 경기를 기록하는 장면',
  stage: volley('21점 1세트 학급 리그전', { laptop: '기록' }),
  ball: 'volley',
  prep: { text: '7~8명이 한 팀이에요. 3개 팀이 리그전을 2번 하고, 한 경기는 21점 1세트예요.', hero: six[0].at, others: six.slice(1).map((p, i) => ({ at: p.at, color: p.color, num: String(i + 2), face: p.face })) },
  tasks: [
    task('🏐', '3단 플레이', '리시브 → 토스 → 스파이크로 모든 팀원이 함께해요. 공격에 여학생이 먼저 터치하면 팀플레이 포인트를 얻어요.', [
      ...rally(six, [3, 0, 1, 2], { dur: 520, final: { to: { x: 210, y: 112 }, ok: true, tag: '득점! +1', pts: 1, gain: 1, tries: 1 } }),
      ...rally(six, [3, 0, 1], { dur: 520, final: { to: { x: 160, y: 346 }, ok: false, tag: '실점', opp: 1, gain: 0, tries: 1 } }),
      ...rally(six, [3, 0, 1, 2], { dur: 520, final: { to: { x: 120, y: 104 }, ok: true, tag: '서브 에이스!', pts: 1, gain: 1, tries: 1 } }),
    ]),
    task('📹', '기록·영상 피드백', '태블릿으로 경기 포인트를 기록하고, 촬영한 장면을 다시 보며 플레이를 확인해요.', [
      screenShot({ title: '공유 엑셀 · 경기 기록', lines: ['경기 · 팀플레이 · 스포츠맨십 포인트', '실시간으로 함께 입력'], bars: [0.35, 0.5, 0.65, 0.8], badge: '저장' }, { hero: six[0].at, ball: null, others: six.slice(1).map((p, i) => ({ at: p.at, color: p.color, num: String(i + 2), face: p.face })), dur: 2400 }),
    ]),
    task('🙇', '예절·심판', '상대·동료·심판에게 예절을 지키고, 심판 역할도 성실히 해요.', [
      stand(six[0].at, { dur: 1800, bubble: '수고했어요!', ball: null, others: six.slice(1).map((p, i) => ({ at: p.at, color: p.color, num: String(i + 2), face: p.face })) }),
    ]),
  ],
  record: '총점 = 경기 포인트 + 팀플레이 포인트 + 스포츠맨십 포인트로 계산해요.',
  recordLine: (s) => `득점 ${s.pts} : 실점 ${s.opp}`,
  hud: (s) => ({ left: ['🏆 우리 : 상대', `${s.pts} : ${s.opp}`], right: ['🤝 3단 플레이', `${s.done}번`] }),
});

void foot;
void S;
export type { Stat };
