// 더미 평가계획 데이터를 만들어 public/data/plans.json 에 쓴다.
// 실행: npm run dummy
// 실제 제출본을 넣을 때는 tools/import_plan.py 를 사용한다 (더미는 dummy: true 로 표시되어 한 번에 지울 수 있음).
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import type { EvalPlan, ScoringTable, SchoolLevel } from '../src/types';

const OUT = 'public/data/plans.json';
const OFFICES = ['동부', '서부', '남부', '북부', '중부', '강동송파', '강서양천', '강남서초', '동작관악', '성동광진', '성북강북'];

const LV5 = ['A', 'B', 'C', 'D', 'E'];
const LV3 = ['A', 'B', 'C'];

/** 클수록 좋은 기준 (횟수·거리). cut: A~(마지막-1) 단계 하한값 */
function higher(cut: number[], unit: string, nLevels: number) {
  const lv = nLevels === 3 ? LV3 : LV5;
  return lv.map((level, i) =>
    i < lv.length - 1
      ? { level, text: `${cut[i]}${unit} 이상`, v: cut[i] }
      : { level, text: `${cut[i - 1]}${unit} 미만`, v: undefined },
  );
}
/** 작을수록 좋은 기준 (시간 기록). cut: A~(마지막-1) 단계 상한값 */
function lower(cut: number[], unit: string, nLevels: number) {
  const lv = nLevels === 3 ? LV3 : LV5;
  return lv.map((level, i) => {
    if (i === 0) return { level, text: `${cut[0]}${unit} 이내`, v: cut[0] };
    if (i < lv.length - 1) return { level, text: `${(cut[i - 1] + 0.1).toFixed(1)}~${cut[i]}${unit}`, v: cut[i] };
    return { level, text: `${cut[i - 1]}${unit} 초과`, v: undefined };
  });
}

function numTable(o: {
  title: string;
  elements: string[];
  measure: 'count' | 'time' | 'distance' | 'score';
  unit: string;
  levels: number;
  male: number[];
  female?: number[];
}): ScoringTable {
  const better = o.measure === 'time' ? 'lower' : 'higher';
  const f = better === 'lower' ? lower : higher;
  const m = f(o.male, o.unit, o.levels);
  const w = o.female ? f(o.female, o.unit, o.levels) : null;
  return {
    title: o.title,
    elements: o.elements,
    measure: o.measure,
    unit: o.unit,
    better,
    genderSplit: !!w,
    rows: m.map((r, i) => ({
      level: r.level,
      male: r.text,
      female: w?.[i].text,
      m: r.v,
      f: w?.[i].v,
    })),
  };
}

function rubric(title: string, elements: string[], criteria: string[]): ScoringTable {
  const lv = criteria.length === 3 ? LV3 : LV5;
  return {
    title,
    elements,
    measure: 'rubric',
    genderSplit: false,
    rows: criteria.map((c, i) => ({ level: lv[i], male: c })),
  };
}

/** 성취수준 서술 (더미용 문장 틀) */
function ach(skill: string, context: string, levels: number) {
  const five = [
    `${skill}의 원리를 정확히 이해하고, ${context}에서 정확하고 안정적으로 수행하며 스스로 개선점을 찾아 보완한다.`,
    `${skill}의 원리를 이해하고, ${context}에서 대체로 정확하게 수행하며 개선 방법을 탐색한다.`,
    `${skill}의 원리를 부분적으로 이해하고, ${context}에서 기본적인 동작을 수행한다.`,
    `${skill}의 원리를 이해하는 데 도움이 필요하며, ${context}에서 동작 수행이 다소 불안정하다.`,
    `${skill}의 원리에 대한 이해가 부족하고, ${context}에서 기본 동작을 수행하는 데 어려움이 있다.`,
  ];
  const pick = levels === 3 ? [five[0], five[2], five[4]] : five;
  return pick.map((text, i) => ({ level: (levels === 3 ? LV3 : LV5)[i], text }));
}

let seq = 0;
function plan(p: {
  id: string;
  title: string;
  level: SchoolLevel;
  grade: number;
  course?: string;
  sport: string;
  standards: string[];
  intent: string;
  devices?: string[];
  apps?: string[];
  digital?: string;
  types: string[];
  typeEtc?: string;
  evaluators: string[];
  modes: string[];
  contents: string[];
  scoring: ScoringTable[];
  skill: string;
  context: string;
  /** 성취수준 서술을 직접 쓸 때 (초·고 3단계, 중 5단계). 없으면 문장 틀로 만든다 */
  achieve?: string[];
  explanation?: string;
}): EvalPlan {
  seq++;
  const levels = p.level === '중학교' ? 5 : 3;
  const short = { 초등학교: '초등학교', 중학교: '중학교', 고등학교: '고등학교' }[p.level];
  const day = String(1 + ((seq * 7) % 28)).padStart(2, '0');
  return {
    id: p.id,
    title: p.title,
    schoolLevel: p.level,
    grade: p.grade,
    course: p.course,
    sport: p.sport,
    standards: p.standards,
    intent: p.intent,
    digital: { devices: p.devices ?? [], apps: p.apps ?? [], content: p.digital ?? '' },
    methods: { types: p.types, typeEtc: p.typeEtc, evaluators: p.evaluators, modes: p.modes },
    contents: p.contents,
    scoring: p.scoring,
    achievement: p.achieve
      ? p.achieve.map((text, i) => ({ level: (levels === 3 ? LV3 : LV5)[i], text }))
      : ach(p.skill, p.context, levels),
    explanation: { text: p.explanation },
    author: {
      office: OFFICES[seq % OFFICES.length],
      school: `샘플${short} ${String.fromCharCode(64 + ((seq % 26) || 26))}`,
      name: `더미 교사 ${String(seq).padStart(2, '0')}`,
    },
    dummy: true,
    updated: `2026-${seq % 2 ? '09' : '10'}-${day}`,
  };
}

// ---------------- 실제 예시 (연구회 평가계획서 예시) ----------------
const sample: EvalPlan = {
  id: 'sample-basketball',
  title: '농구 종합 평가',
  docTitle: '프론티어 교사단 평가계획서',
  schoolLevel: '중학교',
  grade: 2,
  sport: '농구',
  standards: ['9체02-11', '9체02-12'],
  intent: '농구 경기를 위한 기초 기능(패스, 드리블, 슛)을 상황에 맞게 종합적으로 활용할 수 있다.',
  digital: {
    devices: ['갤럭시 탭 S6'],
    apps: ['훈코치'],
    content: '교사 패드와 무선 연결, 모션 인식 타이머 활용하여 기록 측정 및 누적 관리',
  },
  methods: { types: ['실기평가'], evaluators: ['교사평가'], modes: ['개인별 수행'] },
  contents: [
    '농구의 기초 기능 패스, 드리블, 슛을 활용하여 정확하게 과제를 수행한다.',
    '농구의 기초 기능 패스, 드리블, 슛을 정해진 시간 내에 수행한다.',
  ],
  scoring: [
    {
      title: '성공한 과제 개수',
      elements: [
        '농구 종합 평가를 실시한다.',
        '성공한 과제 개수에 대해 평가한다.',
        '정해진 구역 내에서 종합 평가를 실기한다.',
        '패스-드리블-슛 순으로 평가한다.',
        '패스는 체스트, 바운드 패스, 슛은 골밑슛으로 한다.',
      ],
      measure: 'count',
      unit: '개',
      better: 'higher',
      genderSplit: true,
      rows: [
        { level: 'A', male: '7개 이상 성공', female: '6개 이상 성공', m: 7, f: 6 },
        { level: 'B', male: '6개 성공', female: '5개 성공', m: 6, f: 5 },
        { level: 'C', male: '5개 성공', female: '4개 성공', m: 5, f: 4 },
        { level: 'D', male: '4개 성공', female: '3개 성공', m: 4, f: 3 },
        { level: 'E', male: '3개 이하 성공', female: '2개 이하 성공' },
      ],
    },
    {
      title: '과제 소요 시간',
      elements: [
        '농구 종합 평가를 실시한다.',
        '성공한 과제 소요 시간에 대해 평가한다.',
        '정해진 구역 내에서 종합 평가를 실기한다.',
        '패스-드리블-슛 순으로 평가한다.',
        '패스는 체스트, 바운드 패스, 슛은 골밑슛으로 한다.',
      ],
      measure: 'time',
      unit: '초',
      better: 'lower',
      genderSplit: true,
      rows: [
        { level: 'A', male: '25초 이내', female: '35초 이내', m: 25, f: 35 },
        { level: 'B', male: '25.1~30초', female: '35.1~40초', m: 30, f: 40 },
        { level: 'C', male: '30.1~35초', female: '40.1~45초', m: 35, f: 45 },
        { level: 'D', male: '35.1~40초', female: '45.1~50초', m: 40, f: 50 },
        { level: 'E', male: '40.1~45초', female: '50.1~55초', m: 45, f: 55 },
      ],
    },
  ],
  achievement: [
    { level: 'A', text: '농구 기본기능인 드리블, 패스, 슛의 과학적 원리를 정확하게 파악하고 있으며 골밑슛을 구사할 때 공의 궤적을 이해하여 정확히 성공시키고 체스트, 바운드 패스를 완벽하게 수행하여 정확도가 높다. 공을 손끝으로 자유롭게 컨트롤해서 드리블을 원하는 곳으로 시간 내에 이동할 수 있는 능력이 있다.' },
    { level: 'B', text: '농구 기본기능인 드리블, 패스, 슛의 과학적 원리를 정확하게 파악하고 있으며 골밑슛을 구사할 때 공의 궤적을 이해하여 성공시키고 체스트, 바운드 패스를 정확하게 수행한다. 공을 손끝으로 자유롭게 컨트롤해서 드리블을 원하는 곳으로 시간 내에 이동할 수 있는 능력이 있다.' },
    { level: 'C', text: '농구 기본기능인 드리블, 패스, 슛의 과학적 원리를 정확하게 파악하고 있으며 골밑슛을 구사할 때 공의 궤적을 이해하여 성공시키고 체스트, 바운드 패스를 완벽하게 수행하려 노력한다. 공을 손끝으로 자유롭게 컨트롤해서 드리블을 원하는 곳으로 이동할 수 있는 능력이 있다.' },
    { level: 'D', text: '농구 기본기능인 드리블, 패스, 슛의 과학적 원리를 정확하게 파악하고 있으나 골밑슛을 구사할 때 정확도가 미흡하다. 체스트, 바운드 패스를 수행할 줄 알며 공을 손끝으로 컨트롤해서 드리블을 원하는 곳으로 이동하다 놓치는 경우가 있다.' },
    { level: 'E', text: '농구 기본기능인 드리블, 패스, 슛의 과학적 원리에 대한 이해가 부족하고 골밑슛 구사와 체스트, 바운드 패스 수행이 미흡하다. 공을 손끝으로 컨트롤해서 드리블을 원하는 곳으로 이동하는 것이 어렵다.' },
  ],
  explanation: { image: 'files/example-basketball-explain.jpg' },
  author: { office: '서울', school: '프론티어 교사단', name: '평가계획서 예시' },
  files: { hwp: 'files/example-basketball.hwp', pdf: 'files/example-basketball.pdf' },
  sample: true,
  updated: '2026-11-04',
};

const T = ['실기평가'];
const P = ['교사평가'];
const I = ['개인별 수행'];

const dummies: EvalPlan[] = [
  plan({
    id: 'd-e3-jumprope', title: '30초 양발 모아 뛰기', level: '초등학교', grade: 3, sport: '줄넘기',
    standards: ['4체01-02', '4체01-05'],
    intent: '자신의 체력 수준을 알고 줄넘기 기본 동작을 꾸준히 연습하여 기록을 높일 수 있다.',
    devices: ['크롬북'], apps: ['훈코치'], digital: '모션 인식 카운터로 30초 동안 뛴 횟수를 자동으로 세고 학급 기록표에 누적',
    types: T, evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['30초 동안 양발 모아 뛰기를 실시하여 성공 횟수를 측정한다.', '연습 전후 기록을 비교하여 자신의 변화를 확인한다.'],
    scoring: [numTable({ title: '30초 양발 모아 뛰기 횟수', elements: ['줄에 걸린 경우 다시 이어서 뛴다.', '2회 측정하여 좋은 기록을 반영한다.'], measure: 'count', unit: '회', levels: 3, male: [55, 35] })],
    skill: '줄넘기 양발 모아 뛰기', context: '정해진 시간 동안의 연속 동작',
    explanation: '교실 앞 공간에 2m 간격으로 4명씩 서서 측정한다. 모션 인식 카운터 화면을 전자칠판에 띄워 학생이 자신의 횟수를 바로 확인한다.',
  }),
  plan({
    id: 'd-e4-throwcatch', title: '피구형 게임 던지고 받기', level: '초등학교', grade: 4, sport: '피구',
    standards: ['4체02-06', '4체02-09'],
    intent: '전략형 스포츠에 필요한 던지기와 받기 동작을 익혀 게임 활동에 적용할 수 있다.',
    devices: ['태블릿'], apps: ['패들렛'], digital: '모둠별 던지기 동작 영상을 촬영하여 패들렛에 올리고 친구 피드백 남기기',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['목표물을 향해 정확하게 던지고 날아오는 공을 안정적으로 받는다.', '게임 규칙을 지키며 모둠원과 협력한다.'],
    scoring: [rubric('던지기·받기 동작', ['던지기: 체중 이동과 팔 휘두르기', '받기: 공의 방향을 보고 손 모으기', '게임 중 규칙 지키기'], [
      '던지기와 받기 동작을 바르게 연결하여 게임에서 안정적으로 수행한다.',
      '던지기와 받기 동작을 대체로 바르게 수행하나 게임 중 실수가 있다.',
      '도움을 받아 던지기와 받기 동작을 시도한다.',
    ])],
    skill: '던지기와 받기', context: '피구형 게임 상황',
  }),
  plan({
    id: 'd-e4-rhythm', title: '도구 활용 리듬 표현', level: '초등학교', grade: 4, sport: '리듬 체조',
    standards: ['4체03-05', '4체03-06'],
    intent: '공, 리본 등 도구를 활용하여 음악의 리듬에 맞게 움직임을 표현할 수 있다.',
    devices: ['태블릿', '블루투스 스피커'], apps: ['캔바'], digital: '모둠 작품 영상을 촬영하여 캔바로 짧은 발표 영상 만들기',
    types: ['실기평가', '프로젝트'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행'],
    contents: ['음악의 박자와 빠르기에 맞추어 도구를 활용한 동작을 구성한다.', '모둠 작품을 발표하고 친구 작품을 감상한다.'],
    scoring: [rubric('리듬 표현 작품', ['박자 맞추기', '도구 활용의 다양성', '모둠원과 동작 맞추기'], [
      '리듬에 맞추어 도구를 다양하게 활용하며 모둠원과 조화롭게 표현한다.',
      '리듬에 맞추어 도구를 활용하나 동작의 다양성이 부족하다.',
      '리듬에 맞추어 표현하는 데 도움이 필요하다.',
    ])],
    skill: '리듬에 맞춘 도구 표현', context: '모둠 작품 발표',
  }),
  plan({
    id: 'd-e5-longjump', title: '멀리뛰기 기록 향상', level: '초등학교', grade: 5, sport: '육상(멀리뛰기)',
    standards: ['6체02-02', '6체02-10'],
    intent: '도움닫기와 발구르기를 연결하여 멀리뛰기 기록을 높일 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['Kinovea'], digital: '발구르기 순간을 느린 화면으로 분석하여 자세 교정',
    types: T, evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['도움닫기-발구르기-공중 동작-착지를 연결하여 멀리뛰기를 수행한다.', '영상 분석으로 자신의 발구르기 자세를 점검한다.'],
    scoring: [numTable({ title: '멀리뛰기 기록', elements: ['3회 시기 중 최고 기록을 반영한다.', '발구름판을 밟으면 실패로 처리한다.'], measure: 'distance', unit: 'm', levels: 3, male: [3.2, 2.6], female: [2.8, 2.2] })],
    skill: '멀리뛰기의 도움닫기와 발구르기', context: '기록 측정 상황',
  }),
  plan({
    id: 'd-e5-paps', title: '왕복오래달리기 체력 관리', level: '초등학교', grade: 5, sport: '체력 운동',
    standards: ['6체01-02', '6체01-05'],
    intent: '자신의 심폐지구력을 측정하고 체력 수준에 맞는 운동을 꾸준히 실천할 수 있다.',
    devices: ['스마트워치(심박계)', '크롬북'], apps: ['구글 시트'], digital: '심박수와 왕복 횟수를 구글 시트에 기록하여 4주간 변화 그래프 확인',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['20m 왕복오래달리기 횟수를 측정한다.', '4주 운동 계획과 실천 기록을 작성한다.'],
    scoring: [
      numTable({ title: '20m 왕복오래달리기', elements: ['신호음에 맞추어 20m를 왕복한다.', '신호음보다 2회 늦으면 측정을 마친다.'], measure: 'count', unit: '회', levels: 3, male: [45, 28], female: [35, 22] }),
      rubric('운동 실천 기록장', ['4주 운동 계획의 적절성', '실천 기록의 꾸준함'], [
        '자신의 체력 수준에 맞는 계획을 세우고 4주 동안 꾸준히 실천하였다.',
        '계획을 세우고 실천하였으나 기록이 일부 빠져 있다.',
        '계획과 실천 기록이 부족하다.',
      ]),
    ],
    skill: '심폐지구력 운동', context: '자신의 체력 수준에 맞는 운동 실천',
  }),
  plan({
    id: 'd-e6-teeball', title: '티볼 타격과 수비 전략', level: '초등학교', grade: 6, sport: '티볼',
    standards: ['6체02-05', '6체02-06'],
    intent: '티볼의 타격·수비 기능을 익히고 상황에 맞는 기본 전략을 게임에서 수행할 수 있다.',
    devices: ['크롬북'], apps: ['티처블머신', 'PoseNet'], digital: '타격 자세를 PoseNet으로 분석하고, 티처블머신으로 바른 자세 판별 모델을 만들어 자가 점검',
    types: ['실기평가', '토의·토론'], evaluators: ['교사평가', '동료평가', '자기평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['배팅티의 공을 정확하게 타격하여 페어 지역으로 보낸다.', '주자 상황에 맞는 수비 위치와 송구 방향을 정하여 게임에서 수행한다.'],
    scoring: [
      numTable({ title: '타격 성공 횟수', elements: ['10회 타격 중 페어 지역으로 보낸 횟수', '파울 라인 밖은 실패로 처리'], measure: 'count', unit: '회', levels: 3, male: [8, 5] }),
      rubric('상황별 수비 전략', ['주자 상황에 맞는 위치 선정', '정확한 송구 방향 선택', '모둠 전술 토의 참여'], [
        '주자 상황을 정확히 판단하여 알맞은 위치와 송구 방향을 선택한다.',
        '대체로 알맞은 위치를 선정하나 송구 판단에 도움이 필요하다.',
        '수비 위치와 송구 방향을 정하는 데 어려움이 있다.',
      ]),
    ],
    skill: '티볼의 타격과 수비', context: '간이 게임',
    explanation: '타격 스테이션(배팅티 3개), 수비 분석 스테이션(크롬북 2대), 전술 스테이션(작전판)을 순환한다.',
  }),
  plan({
    id: 'd-e6-folkdance', title: '강강술래 모둠 작품', level: '초등학교', grade: 6, sport: '민속무용',
    standards: ['6체03-04', '6체03-05'],
    intent: '강강술래의 기본 동작을 익히고 모둠별로 구성하여 발표할 수 있다.',
    devices: ['태블릿', '전자칠판'], apps: ['클래스보드'], digital: '모둠 발표 영상을 클래스보드에 올리고 감상평 나누기',
    types: ['실기평가', '프로젝트'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행'],
    contents: ['강강술래의 기본 동작(손잡고 돌기, 대문놀이 등)을 익힌다.', '기본 동작을 엮어 모둠 작품을 구성하고 발표한다.'],
    scoring: [rubric('모둠 작품 구성과 발표', ['기본 동작의 정확성', '작품 구성의 창의성', '감상 태도'], [
      '기본 동작을 정확히 수행하고 창의적으로 구성하여 발표한다.',
      '기본 동작을 수행하고 구성하여 발표하나 연결이 부자연스럽다.',
      '기본 동작 수행과 구성에 도움이 필요하다.',
    ])],
    skill: '강강술래 기본 동작', context: '모둠 작품 발표',
  }),
  plan({
    id: 'd-e6-orienteering', title: '학교 오리엔티어링', level: '초등학교', grade: 6, sport: '오리엔티어링',
    standards: ['6체02-08', '6체02-09', '6체02-12'],
    intent: '지도를 읽고 길을 찾는 기능을 익혀 모둠원과 함께 안전하게 코스를 완주할 수 있다.',
    devices: ['태블릿', 'QR 코드'], apps: ['구글 설문지'], digital: '각 지점의 QR 코드를 찍어 통과 시간을 자동 기록',
    types: T, evaluators: ['교사평가', '자기평가'], modes: ['모둠별 수행'],
    contents: ['학교 지도를 보고 8개 지점을 차례로 찾아 완주한다.', '모둠원과 역할을 나누고 안전 수칙을 지킨다.'],
    scoring: [numTable({ title: '코스 완주 시간', elements: ['8개 지점을 모두 통과해야 완주로 인정', '지점 누락 시 1분 추가'], measure: 'time', unit: '분', levels: 3, male: [15, 22] })],
    skill: '지도 읽기와 길 찾기', context: '학교 안 코스',
  }),
  plan({
    id: 'd-m1-volley', title: '배구 언더핸드 패스', level: '중학교', grade: 1, sport: '배구',
    standards: ['9체02-17', '9체02-18'],
    intent: '언더핸드 패스의 수행 원리를 이해하고 연속 패스를 안정적으로 수행할 수 있다.',
    devices: ['갤럭시 탭'], apps: ['훈코치'], digital: '모션 인식으로 연속 패스 횟수를 세고 개인 기록 그래프 확인',
    types: T, evaluators: P, modes: I,
    contents: ['지정된 원 안에서 언더핸드 패스를 연속으로 수행한다.', '공의 높이(머리 위 1m 이상)를 유지한다.'],
    scoring: [numTable({ title: '언더핸드 연속 패스', elements: ['지름 3m 원 안에서 실시', '2회 측정 중 좋은 기록 반영', '공 높이가 낮으면 횟수에서 제외'], measure: 'count', unit: '회', levels: 5, male: [30, 22, 15, 8], female: [25, 18, 12, 6] })],
    skill: '배구 언더핸드 패스', context: '연속 패스 과제',
  }),
  plan({
    id: 'd-m1-sprint', title: '50m 달리기 기록', level: '중학교', grade: 1, sport: '육상(단거리)',
    standards: ['9체02-05', '9체02-06'],
    intent: '출발, 가속, 중간 질주의 수행 원리를 적용하여 단거리 달리기 기록을 향상할 수 있다.',
    devices: ['광센서 타이머', '태블릿'], apps: ['구글 시트'], digital: '광센서로 기록을 측정하여 구글 시트에 자동 입력하고 1차·2차 기록 비교',
    types: T, evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['스탠딩 스타트로 50m를 전력 질주한다.', '1차 측정 후 영상 피드백을 받고 2차 측정한다.'],
    scoring: [numTable({ title: '50m 달리기', elements: ['스탠딩 스타트', '2회 측정 중 좋은 기록 반영'], measure: 'time', unit: '초', levels: 5, male: [7.5, 8.2, 8.9, 9.6], female: [8.6, 9.3, 10.0, 10.7] })],
    skill: '단거리 달리기의 출발과 가속', context: '50m 기록 측정',
  }),
  plan({
    id: 'd-m2-mat', title: '매트 운동 연결 동작', level: '중학교', grade: 2, sport: '기계체조(매트)',
    standards: ['9체02-02', '9체02-03'],
    intent: '매트 운동의 기본 기술을 연결하여 안전하고 아름답게 수행할 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['Kinovea'], digital: '연결 동작을 촬영하여 각도·자세를 분석하고 자기 평가지 작성',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['앞구르기-뒤구르기-옆돌기를 포함한 연결 동작을 구성하여 수행한다.', '영상 분석 결과를 바탕으로 개선 계획을 작성한다.'],
    scoring: [rubric('연결 동작 수행', ['동작의 정확성', '연결의 부드러움', '착지와 마무리 자세'], [
      '모든 동작을 정확하게 수행하며 연결이 매우 부드럽고 마무리가 안정적이다.',
      '대부분의 동작을 정확하게 수행하며 연결이 부드럽다.',
      '기본 동작을 수행하나 연결 과정에서 멈춤이 있다.',
      '일부 동작을 보조를 받아 수행한다.',
      '기본 동작 수행이 어렵다.',
    ])],
    skill: '매트 운동 기본 기술', context: '연결 동작 발표',
  }),
  plan({
    id: 'd-m2-taekwondo', title: '태권도 품새 수행', level: '중학교', grade: 2, sport: '태권도',
    standards: ['9체02-08', '9체02-09'],
    intent: '태권도 품새의 동작 원리를 이해하고 정확한 자세와 절도 있는 동작으로 수행할 수 있다.',
    devices: ['태블릿'], apps: ['티처블머신'], digital: '티처블머신으로 기본 서기 자세를 판별하는 모델을 만들어 연습 중 자가 점검',
    types: T, evaluators: ['교사평가', '동료평가'], modes: I,
    contents: ['태극 1장을 정확한 서기와 막기·지르기 동작으로 수행한다.', '동료 평가지를 활용하여 서로의 동작을 점검한다.'],
    scoring: [rubric('태극 1장 품새', ['서기 자세', '막기·지르기의 정확성', '동작의 절도와 시선'], [
      '서기와 기술 동작이 정확하고 절도 있으며 시선과 기합이 바르다.',
      '서기와 기술 동작이 대체로 정확하며 절도 있다.',
      '동작 순서를 알고 수행하나 자세가 일부 부정확하다.',
      '동작 순서를 일부 잊거나 자세가 부정확하다.',
      '도움 없이 품새를 수행하기 어렵다.',
    ])],
    skill: '태권도 품새 동작', context: '품새 발표',
  }),
  plan({
    id: 'd-m3-softball', title: '소프트볼 수비와 송구', level: '중학교', grade: 3, sport: '소프트볼',
    standards: ['9체02-14', '9체02-15'],
    intent: '땅볼 포구와 송구의 수행 원리를 적용하고 경기 상황에 맞는 수비 전략을 활용할 수 있다.',
    devices: ['태블릿'], apps: ['패들렛'], digital: '경기 장면을 촬영하여 수비 위치 판단을 모둠별로 분석',
    types: ['실기평가', '토의·토론'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['굴러오는 땅볼을 포구하여 1루로 정확하게 송구한다.', '주자 상황별 수비 전략을 토의하고 경기에 적용한다.'],
    scoring: [
      numTable({ title: '땅볼 포구 후 1루 송구', elements: ['10회 시도', '포구와 송구가 모두 성공해야 인정'], measure: 'count', unit: '회', levels: 5, male: [9, 7, 5, 3], female: [8, 6, 4, 2] }),
      rubric('경기 중 수비 전략', ['주자 상황 판단', '포지션별 역할 수행'], [
        '주자 상황을 정확히 판단하여 팀의 수비 전략을 주도적으로 수행한다.',
        '주자 상황에 맞게 대체로 알맞은 수비를 수행한다.',
        '자신의 포지션 역할을 알고 수행한다.',
        '도움을 받아 포지션 역할을 수행한다.',
        '수비 상황 판단이 어렵다.',
      ]),
    ],
    skill: '소프트볼 포구와 송구', context: '경기 상황',
  }),
  plan({
    id: 'd-m3-floorball', title: '플로어볼 드리블 슛', level: '중학교', grade: 3, sport: '플로어볼',
    standards: ['9체02-11', '9체02-12'],
    intent: '스틱 드리블과 슛의 수행 원리를 적용하여 경기 기능을 향상할 수 있다.',
    devices: ['갤럭시 탭'], apps: ['훈코치'], digital: '모션 인식 타이머로 드리블 코스 통과 시간을 자동 측정',
    types: T, evaluators: P, modes: I,
    contents: ['콘 사이를 지그재그로 드리블하여 통과한 뒤 슛을 한다.', '코스 통과 시간과 슛 성공 여부를 함께 평가한다.'],
    scoring: [numTable({ title: '지그재그 드리블 후 슛', elements: ['콘 6개 지그재그 통과', '콘을 건드리면 1초 추가', '슛 실패 시 2초 추가'], measure: 'time', unit: '초', levels: 5, male: [12, 14, 16, 18], female: [14, 16, 18, 20] })],
    skill: '플로어볼 스틱 드리블과 슛', context: '드리블 코스',
  }),
  plan({
    id: 'd-m1-circuit', title: '맞춤형 서킷 트레이닝', level: '중학교', grade: 1, sport: '체력 운동',
    standards: ['9체01-02', '9체01-06', '9체01-13'],
    intent: '자신의 체력을 진단하고 수준에 맞는 서킷 트레이닝을 계획하여 실천할 수 있다.',
    devices: ['스마트워치(심박계)', '크롬북'], apps: ['구글 시트'], digital: '운동 중 심박수 구간을 확인하고 구글 시트 운동 일지에 기록',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['체력 진단 결과에 따라 6개 동작으로 서킷을 구성한다.', '4주 동안 운동 일지를 작성하고 변화를 분석한다.'],
    scoring: [
      numTable({ title: '1분 버피 테스트', elements: ['1분 동안 바른 자세로 수행한 횟수'], measure: 'count', unit: '회', levels: 5, male: [30, 25, 20, 15], female: [25, 20, 16, 12] }),
      rubric('운동 일지', ['운동 계획의 적절성', '실천의 꾸준함', '변화 분석'], [
        '체력 진단에 근거한 계획을 세우고 꾸준히 실천하며 변화를 구체적으로 분석한다.',
        '적절한 계획을 세우고 실천하며 변화를 분석한다.',
        '계획을 세우고 실천하나 분석이 부족하다.',
        '계획 또는 실천 기록이 부족하다.',
        '운동 일지를 거의 작성하지 않았다.',
      ]),
    ],
    skill: '체력 증진 운동', context: '자신의 체력 수준에 맞는 서킷 트레이닝',
  }),
  plan({
    id: 'd-m2-health', title: '나의 건강 활동 프로젝트', level: '중학교', grade: 2, sport: '건강 활동',
    standards: ['9체01-07', '9체01-08', '9체01-14'],
    intent: '신체 건강 활동의 종류와 특성을 분석하고 자신에게 맞는 활동을 계획·실천할 수 있다.',
    devices: ['크롬북'], apps: ['캔바', '구글 시트'], digital: '건강 활동 실천 기록을 구글 시트로 관리하고 캔바로 결과 포스터 제작',
    types: ['프로젝트', '서술'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: I,
    contents: ['나에게 맞는 신체 건강 활동을 선정하고 3주간 실천한다.', '실천 결과를 포스터로 정리하여 발표한다.'],
    scoring: [rubric('건강 활동 프로젝트', ['활동 선정의 근거', '실천 과정 기록', '결과 정리와 발표'], [
      '자신의 건강 상태를 근거로 활동을 선정하고 꾸준히 실천하며 결과를 설득력 있게 발표한다.',
      '적절한 활동을 선정하여 실천하고 결과를 정리하여 발표한다.',
      '활동을 선정하고 실천하나 기록이 일부 부족하다.',
      '활동 선정 근거와 실천 기록이 부족하다.',
      '프로젝트 수행이 미흡하다.',
    ])],
    skill: '신체 건강 활동', context: '일상생활 속 실천',
  }),
  plan({
    id: 'd-m3-linedance', title: '라인댄스 모둠 창작', level: '중학교', grade: 3, sport: '라인댄스',
    standards: ['9체03-08', '9체03-09'],
    intent: '라인댄스의 표현 원리를 적용하여 모둠 작품을 창작하고 감상할 수 있다.',
    devices: ['태블릿', '블루투스 스피커'], apps: ['키네마스터', '패들렛'], digital: '모둠 작품을 촬영·편집하여 패들렛에 올리고 상호 감상평 작성',
    types: ['실기평가', '프로젝트'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행'],
    contents: ['기본 스텝을 활용하여 32카운트 이상의 모둠 작품을 창작한다.', '다른 모둠의 작품을 표현 요소를 고려하여 감상한다.'],
    scoring: [rubric('모둠 창작 작품', ['기본 스텝의 정확성', '대형 변화와 창의성', '음악과의 조화'], [
      '스텝이 정확하고 대형 변화가 창의적이며 음악과 완벽하게 어울린다.',
      '스텝이 정확하고 대형 변화가 있으며 음악과 잘 어울린다.',
      '기본 스텝을 수행하나 대형 변화가 단조롭다.',
      '스텝이 일부 부정확하고 음악과 맞지 않는 부분이 있다.',
      '작품 구성과 수행이 미흡하다.',
    ])],
    skill: '라인댄스 스텝과 대형', context: '모둠 작품 발표',
  }),
  plan({
    id: 'd-m1-musicrope', title: '음악 줄넘기 작품', level: '중학교', grade: 1, sport: '음악 줄넘기',
    standards: ['9체03-02', '9체03-03'],
    intent: '줄넘기 기술을 음악에 맞추어 심미적으로 표현하는 작품을 구성할 수 있다.',
    devices: ['태블릿'], apps: ['클래스보드'], digital: '연습 영상을 올려 모둠원과 동작 타이밍 비교',
    types: ['실기평가'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['줄넘기 기술 6가지 이상을 음악에 맞추어 연결한다.', '모둠 작품의 시작과 끝 동작을 구성한다.'],
    scoring: [rubric('음악 줄넘기 표현', ['기술의 다양성', '음악 박자와의 일치', '동작의 아름다움'], [
      '다양한 기술을 음악에 정확히 맞추어 아름답게 표현한다.',
      '여러 기술을 음악에 맞추어 표현한다.',
      '기본 기술을 음악에 맞추어 수행한다.',
      '음악과 맞지 않는 부분이 많다.',
      '기술 연결이 어렵다.',
    ])],
    skill: '줄넘기 기술의 심미적 표현', context: '음악 줄넘기 작품',
  }),
  plan({
    id: 'd-m2-orienteering', title: '공원 오리엔티어링', level: '중학교', grade: 2, sport: '오리엔티어링',
    standards: ['9체02-23', '9체02-24', '9체02-27'],
    intent: '지도와 나침반을 활용하여 자연환경에서 안전하게 코스를 완주할 수 있다.',
    devices: ['스마트폰', '나침반'], apps: ['구글 지도'], digital: '스마트폰 위치 기록으로 이동 경로를 확인하고 경로 선택을 되돌아보기',
    types: ['실기평가', '토의·토론'], evaluators: ['교사평가', '자기평가'], modes: ['모둠별 수행'],
    contents: ['지도와 나침반으로 10개 지점을 찾아 완주한다.', '경로 선택 과정을 모둠별로 되돌아보고 발표한다.'],
    scoring: [numTable({ title: '코스 완주 시간', elements: ['10개 지점 통과 확인', '지점 누락 시 3분 추가'], measure: 'time', unit: '분', levels: 5, male: [25, 30, 35, 40] })],
    skill: '지도 읽기와 나침반 사용', context: '공원 코스',
  }),
  plan({
    id: 'd-m3-badminton', title: '배드민턴 하이 클리어', level: '중학교', grade: 3, sport: '배드민턴',
    standards: ['9체02-17', '9체02-18'],
    intent: '하이 클리어의 수행 원리를 이해하고 목표 지역으로 정확하게 보낼 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['Kinovea'], digital: '스윙 동작을 슬로 모션으로 촬영하여 타점 위치 확인',
    types: T, evaluators: P, modes: I,
    contents: ['토스된 셔틀콕을 하이 클리어로 상대 코트 뒤쪽 목표 지역에 보낸다.'],
    scoring: [numTable({ title: '하이 클리어 목표 지역 성공', elements: ['10회 시도', '엔드라인 앞 1.5m 지역에 떨어지면 성공'], measure: 'count', unit: '회', levels: 5, male: [8, 6, 4, 2], female: [7, 5, 3, 2] })],
    skill: '배드민턴 하이 클리어', context: '목표 지역 과제',
  }),
  plan({
    id: 'd-h1-soccer', title: '축구 패스와 경기 전략', level: '고등학교', grade: 1, course: '체육1', sport: '축구',
    standards: ['12체육1-02-02', '12체육1-02-03'],
    intent: '패스의 과학적 원리를 분석하여 기능을 개선하고, 경기 상황에 맞게 전략을 응용할 수 있다.',
    devices: ['태블릿', 'GPS 조끼'], apps: ['구글 시트'], digital: 'GPS 조끼로 경기 중 이동 거리와 위치를 기록하여 전략 수행 분석',
    types: ['실기평가', '서술'], evaluators: ['교사평가', '자기평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['10m 거리 인사이드 패스를 목표 게이트로 정확하게 보낸다.', '경기 분석 보고서를 작성한다.'],
    scoring: [
      numTable({ title: '인사이드 패스 정확도', elements: ['10회 중 게이트(폭 1m) 통과 횟수'], measure: 'count', unit: '회', levels: 3, male: [8, 5], female: [7, 4] }),
      rubric('경기 분석 보고서', ['이동 데이터 해석', '전략 개선 방안'], [
        '데이터를 근거로 팀 전략의 문제를 분석하고 구체적인 개선 방안을 제시한다.',
        '데이터를 활용해 전략을 분석하나 개선 방안이 일반적이다.',
        '분석과 개선 방안이 부족하다.',
      ]),
    ],
    skill: '축구 패스', context: '경기 상황',
  }),
  plan({
    id: 'd-h2-highjump', title: '높이뛰기 배면뛰기', level: '고등학교', grade: 2, course: '체육2', sport: '육상(높이뛰기)',
    standards: ['12체육2-02-02', '12체육2-02-03'],
    intent: '배면뛰기의 과학적 원리를 분석하여 자신의 기록을 향상할 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['Kinovea'], digital: '도움닫기 곡선과 발구르기 각도를 영상 분석',
    types: ['실기평가', '서술'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['배면뛰기로 높이뛰기 기록을 측정한다.', '영상 분석 결과를 근거로 자신의 동작을 서술한다.'],
    scoring: [numTable({ title: '높이뛰기 기록', elements: ['높이별 3회 시기', '최고 성공 높이 반영'], measure: 'distance', unit: 'cm', levels: 3, male: [140, 120], female: [115, 100] })],
    skill: '배면뛰기의 도움닫기와 발구르기', context: '기록 측정 상황',
  }),
  plan({
    id: 'd-h2-training', title: '트레이닝 프로그램 설계', level: '고등학교', grade: 2, course: '운동과 건강', sport: '크로스핏',
    standards: ['12운건02-01'],
    intent: '운동 처방 원리에 따라 트레이닝 프로그램을 계획하고 실천할 수 있다.',
    devices: ['크롬북', '스마트워치(심박계)'], apps: ['구글 시트'], digital: '운동 강도(심박수)와 실천 기록을 시트로 관리',
    types: ['프로젝트', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['FITT 원리에 따라 6주 트레이닝 프로그램을 설계한다.', '실천 기록과 체력 변화를 분석하여 보고서를 작성한다.'],
    scoring: [rubric('트레이닝 프로그램 보고서', ['FITT 원리 적용', '실천의 꾸준함', '변화 분석과 수정'], [
      'FITT 원리를 정확히 적용하고 꾸준히 실천하며 결과에 따라 프로그램을 수정한다.',
      '원리를 적용하여 실천하나 분석과 수정이 부분적이다.',
      '프로그램 설계와 실천이 미흡하다.',
    ])],
    skill: '트레이닝 원리', context: '자기 주도적 체력 관리',
  }),
  plan({
    id: 'd-h3-pickleball', title: '피클볼 서브와 랠리', level: '고등학교', grade: 3, course: '스포츠 생활2', sport: '피클볼',
    standards: ['12스생2-01-02', '12스생2-01-03'],
    intent: '피클볼 기능을 과학적으로 분석하여 발전시키고 창의적인 경기 전략을 발휘할 수 있다.',
    devices: ['태블릿'], apps: ['패들렛'], digital: '복식 경기 영상을 올리고 전략 장면에 댓글로 분석 남기기',
    types: ['실기평가', '토의·토론'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['대각선 서브를 목표 지역에 넣는다.', '딩크 랠리를 연속으로 이어간다.'],
    scoring: [
      numTable({ title: '서브 성공', elements: ['10회 중 대각선 서비스 코트 성공 횟수'], measure: 'count', unit: '회', levels: 3, male: [8, 5] }),
      numTable({ title: '딩크 연속 랠리', elements: ['2인 1조, 키친 라인 안쪽', '연속 성공 횟수'], measure: 'count', unit: '회', levels: 3, male: [20, 10] }),
    ],
    skill: '피클볼 서브와 딩크', context: '복식 경기',
  }),
  plan({
    id: 'd-h1-climbing', title: '스포츠클라이밍 볼더링', level: '고등학교', grade: 1, course: '스포츠 생활1', sport: '스포츠클라이밍',
    standards: ['12스생1-02-02', '12스생1-02-03'],
    intent: '볼더링 기술을 분석하여 발전시키고 루트에 맞는 전략을 세워 완등할 수 있다.',
    devices: ['태블릿'], apps: ['Kinovea'], digital: '등반 영상을 분석하여 무게 중심 이동 경로 확인',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['난이도별 루트 중 선택하여 완등을 시도한다.', '루트 분석과 등반 전략을 기록한다.'],
    scoring: [numTable({ title: '완등 루트 점수', elements: ['루트 난이도별 점수(1~5점) 합산', '3회 시도'], measure: 'score', unit: '점', levels: 3, male: [10, 6], female: [9, 5] })],
    skill: '볼더링 홀드 잡기와 무게 중심 이동', context: '루트 등반',
  }),
  plan({
    id: 'd-h2-dance', title: '창작 댄스 작품 비평', level: '고등학교', grade: 2, course: '체육2', sport: '창작 댄스',
    standards: ['12체육2-03-02', '12체육2-03-03'],
    intent: '표현 활동의 미적 원리를 적용하여 주제가 있는 작품을 창작하고 감상·비평할 수 있다.',
    devices: ['태블릿', '빔프로젝터'], apps: ['키네마스터', '구글 클래스룸'], digital: '작품 영상을 편집해 제출하고 상호 비평문을 클래스룸에 작성',
    types: ['실기평가', '논술'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['주제를 정하여 모둠 창작 댄스를 발표한다.', '다른 모둠 작품에 대한 비평문을 작성한다.'],
    scoring: [
      rubric('창작 작품 발표', ['주제 표현', '동작의 미적 구성', '모둠 협력'], [
        '주제가 동작으로 분명히 드러나며 구성이 독창적이고 완성도가 높다.',
        '주제를 표현하나 구성의 독창성이 부족하다.',
        '주제 표현과 구성이 미흡하다.',
      ]),
      rubric('작품 비평문', ['표현 요소에 근거한 감상', '비평의 구체성'], [
        '표현 요소를 근거로 작품을 구체적이고 균형 있게 비평한다.',
        '표현 요소를 언급하나 비평이 일반적이다.',
        '감상 위주로 서술한다.',
      ]),
    ],
    skill: '표현 활동의 미적 원리', context: '창작 작품 발표',
  }),

  // ---------- 대표 종목 추가분 (인터넷에 공개된 평가 사례의 방식·수치를 참고해 새로 작성) ----------
  plan({
    id: 'd-m2-soccer-lifting', title: '축구 리프팅과 종합 기술', level: '중학교', grade: 2, sport: '축구',
    standards: ['9체02-11', '9체02-12'],
    intent: '공 다루기의 수행 원리를 이해하고 패스·드리블·슛을 연결하여 정해진 시간 안에 수행할 수 있다.',
    devices: ['갤럭시 탭'], apps: ['훈코치'], digital: '모션 인식 타이머로 종합 기술 코스 통과 시간을 측정하고 개인 기록을 누적',
    types: T, evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['정해진 구역 안에서 원바운드 리프팅을 연속으로 수행한다.', '패스-드리블-슛을 연결한 코스를 빠르고 정확하게 통과한다.', '발등을 이용한 바른 자세로 기능을 수행한다.'],
    scoring: [
      numTable({ title: '원바운드 리프팅', elements: ['지름 3m 원 안에서 실시', '원 밖으로 나가면 그 동안의 횟수는 세지 않음', '2회 측정 중 좋은 기록 반영'], measure: 'count', unit: '개', levels: 5, male: [20, 17, 14, 11], female: [10, 8, 6, 4] }),
      numTable({ title: '패스·드리블·슛 종합 기술', elements: ['벽 패스 → 콘 지그재그 드리블 → 슛 순서로 수행', '콘을 쓰러뜨리면 1초씩 더함', '슛이 골대 밖으로 나가면 다시 슛'], measure: 'time', unit: '초', levels: 5, male: [19, 21, 23, 25], female: [25, 27, 29, 31] }),
      rubric('기능 수행 자세', ['발등으로 공을 다루는가', '패스·드리블·슛의 기본 자세'], [
        '발등으로 공을 안정적으로 다루며 모든 기능을 바른 자세로 연결한다.',
        '발등으로 공을 다루고 대부분의 기능을 바른 자세로 수행한다.',
        '기본 자세로 기능을 수행하나 공 다루기가 불안정하다.',
        '일부 기능에서 자세가 무너져 도움이 필요하다.',
        '기본 자세로 공을 다루기 어렵다.',
      ]),
    ],
    skill: '축구 리프팅과 패스·드리블·슛', context: '종합 기술 코스',
    explanation: '코스: 출발선 → 5m 앞 벽에 패스 2회 → 콘 5개 지그재그 드리블 → 페널티 지역 밖에서 슛. 골이 들어가는 순간 타이머를 멈춘다.',
  }),
  plan({
    id: 'd-h1-soccer-selfcheck', title: '축구 경기 기능 진단과 연습 계획', level: '고등학교', grade: 1, course: '체육1', sport: '축구',
    standards: ['12체육1-02-02', '12체육1-02-03'],
    intent: '경기 중 자신의 기능 수준을 진단하고, 약점을 보완하는 연습 계획을 세워 실천할 수 있다.',
    devices: ['태블릿'], apps: ['구글 설문지', '구글 시트'], digital: '경기 후 자기·동료 체크리스트를 구글 설문지로 입력하고 시트로 패스·드리블 성공률 확인',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['경기 영상과 체크리스트로 위치 선정·트래핑·패스·드리블 수준을 진단한다.', '운동 강도·빈도·시간·기간을 고려한 보완 연습 계획을 세우고 발표한다.'],
    scoring: [
      rubric('경기 기능 (자기·동료 평가)', ['위치 선정: 포지션에 맞는 이동', '트래핑: 받은 공을 발 가까이 멈추기', '패스·드리블: 경기 중 성공률'], [
        '포지션에 맞게 능숙하게 움직이며 패스·드리블 성공률이 80% 이상이다.',
        '필요한 위치로 이동하며 패스·드리블 성공률이 50~80%이다.',
        '공이 없을 때의 움직임이 부족하고 성공률이 50% 이하이다.',
      ]),
      rubric('보완 연습 계획', ['진단 결과와 계획의 연결', '강도·빈도·시간·기간의 구체성', '발표와 피드백 반영'], [
        '진단 결과에 근거해 구체적인 계획을 세우고 피드백을 반영해 수정한다.',
        '진단 결과에 맞는 계획을 세우나 일부 요소가 구체적이지 않다.',
        '계획이 진단 결과와 연결되지 않거나 요소가 빠져 있다.',
      ]),
    ],
    skill: '축구 경기 기능', context: '실제 경기 상황',
  }),
  plan({
    id: 'd-h1-volley-record', title: '배구 기본 기능 기록과 활동 일지', level: '고등학교', grade: 1, course: '체육1', sport: '배구',
    standards: ['12체육1-02-01', '12체육1-02-02'],
    intent: '배구 기본 기능에 담긴 과학적 원리를 이해하고, 기록을 바탕으로 자신의 기능을 점검·개선할 수 있다.',
    devices: ['태블릿'], apps: ['구글 클래스룸'], digital: '개인 기록지와 활동 일지를 클래스룸에 제출하고 교사 피드백 받기',
    types: ['실기평가', '서술', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['언더핸드 서브, 언더핸드 패스, 오버핸드 패스를 각각 10회 시도해 정확하게 간 횟수를 기록한다.', '언더핸드 패스에 적용되는 반사의 원리를 설명한다.', '기록을 보고 활동 일지를 작성한다.'],
    scoring: [
      numTable({ title: '언더핸드 서브', elements: ['어택 라인에서 시작, 성공하면 엔드 라인으로 이동', '10회 중 상대 코트 안에 들어간 횟수'], measure: 'count', unit: '회', levels: 3, male: [8, 5], female: [7, 4] }),
      numTable({ title: '언더핸드·오버핸드 패스', elements: ['2인 1조, 던져 준 공을 짝에게 패스', '두 패스 각 10회 중 짝에게 정확히 간 횟수의 합'], measure: 'count', unit: '회', levels: 3, male: [15, 9] }),
      rubric('과학적 원리 서술과 활동 일지', ['입사각·반사각과 팔 각도의 관계 설명', '기록에 근거한 성찰'], [
        '팔 각도와 공의 방향 관계를 정확히 설명하고 기록에 근거해 구체적으로 성찰한다.',
        '원리를 대체로 설명하고 기록을 보며 성찰한다.',
        '원리 설명과 성찰이 부족하다.',
      ]),
    ],
    skill: '배구 서브와 패스', context: '기록 과제',
    explanation: '기능이 익숙하지 않은 학생은 배드민턴 코트와 소프트 발리볼로 연습 공간과 공을 바꾸어 성공 경험을 먼저 갖게 한다.',
  }),
  plan({
    id: 'd-m2-volley-overhand', title: '배구 오버핸드 패스와 서브', level: '중학교', grade: 2, sport: '배구',
    standards: ['9체02-17', '9체02-18'],
    intent: '오버핸드 패스와 언더핸드 서브의 수행 원리를 적용하여 경기 기능을 향상할 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['패들렛'], digital: '패스 동작을 촬영해 패들렛에 올리고 친구와 관절 반동 사용을 비교',
    types: T, evaluators: ['교사평가', '동료평가'], modes: ['개인별 수행'],
    contents: ['2인 1조로 마주 보고 오버핸드 패스를 연속으로 주고받는다.', '언더핸드 서브를 상대 코트 안에 넣는다.'],
    scoring: [
      numTable({ title: '오버핸드 연속 패스(2인 1조)', elements: ['3m 거리에서 마주 보고 실시', '머리 위에서 손가락으로 밀어낸 패스만 인정'], measure: 'count', unit: '회', levels: 5, male: [20, 15, 10, 6], female: [16, 12, 8, 5] }),
      numTable({ title: '언더핸드 서브', elements: ['엔드 라인 뒤에서 10회', '상대 코트 안에 떨어진 횟수'], measure: 'count', unit: '회', levels: 5, male: [8, 6, 4, 2], female: [7, 5, 3, 2] }),
    ],
    skill: '배구 오버핸드 패스와 서브', context: '연속 패스와 서브 과제',
  }),
  plan({
    id: 'd-m1-baseball', title: '야구 캐치볼과 티 배팅', level: '중학교', grade: 1, sport: '야구',
    standards: ['9체02-14', '9체02-15'],
    intent: '던지기·받기와 타격의 수행 원리를 이해하고 필드형 경기에서 활용할 수 있다.',
    devices: ['태블릿'], apps: ['Kinovea'], digital: '타격 동작을 느린 화면으로 촬영해 체중 이동과 배트 궤적을 분석',
    types: ['실기평가'], evaluators: ['교사평가', '동료평가'], modes: ['개인별 수행', '모둠별 수행'],
    contents: ['2인 1조로 일정 거리에서 캐치볼을 주고받는다.', '배팅 티에 놓인 공을 4회 타격해 가장 멀리 간 거리를 잰다.', '경기 중 동료를 배려하고 규칙을 지킨다.'],
    scoring: [
      numTable({ title: '캐치볼 (15m)', elements: ['10회 던지기 중 짝이 제자리에서 잡은 횟수', '글러브 착용, 소프트볼 사용'], measure: 'count', unit: '회', levels: 5, male: [9, 7, 5, 3], female: [8, 6, 4, 2] }),
      numTable({ title: '티 배팅 비거리', elements: ['4회 타격 중 최고 기록', '파울 지역은 기록하지 않음'], measure: 'distance', unit: 'm', levels: 5, male: [35, 28, 21, 14], female: [25, 20, 15, 10] }),
      rubric('경기 태도(배려)', ['동료 격려와 배려', '규칙 준수'], [
        '동료를 적극적으로 격려·배려하고 규칙을 스스로 지키며 모범을 보인다.',
        '동료를 배려하고 규칙을 지킨다.',
        '대체로 규칙을 지키나 동료 배려가 부족할 때가 있다.',
        '규칙을 지키는 데 교사의 지도가 필요하다.',
        '경기 태도가 미흡하다.',
      ]),
    ],
    skill: '야구 던지기·받기와 타격', context: '캐치볼과 티 배팅',
  }),
  plan({
    id: 'd-e5-kickball', title: '발야구 킥과 주루 판단', level: '초등학교', grade: 5, sport: '발야구',
    standards: ['6체02-05', '6체02-06'],
    intent: '필드형 게임에서 공을 정확하게 차고, 상황에 맞게 진루를 판단할 수 있다.',
    devices: ['태블릿'], apps: ['띵커벨'], digital: '주자 상황 퀴즈로 진루 판단을 미리 연습하고 게임에 적용',
    types: ['실기평가', '구술'], evaluators: ['교사평가', '자기평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['굴러오는 공을 차서 페어 지역 안으로 보낸다.', '주자 상황을 보고 진루 여부를 판단한다.'],
    scoring: [
      numTable({ title: '킥 성공', elements: ['5회 중 페어 지역 안으로 보낸 횟수'], measure: 'count', unit: '회', levels: 3, male: [4, 2] }),
      rubric('주루 판단', ['타구 방향을 보고 진루 결정', '판단 이유 말하기'], [
        '타구와 수비 위치를 보고 진루를 알맞게 판단하고 이유를 설명한다.',
        '대체로 알맞게 판단하나 이유 설명이 부족하다.',
        '진루 판단에 도움이 필요하다.',
      ]),
    ],
    skill: '발야구 킥과 주루', context: '간이 게임',
  }),
  plan({
    id: 'd-e6-soccer-pass', title: '축구형 게임 패스와 공간 이동', level: '초등학교', grade: 6, sport: '축구',
    standards: ['6체02-05', '6체02-06', '6체02-11'],
    intent: '인사이드 패스를 정확하게 하고, 빈 공간으로 움직여 패스를 받을 수 있다.',
    devices: ['크롬북'], apps: ['패들렛'], digital: '모둠 게임 장면을 촬영해 빈 공간으로 움직인 장면을 찾아 패들렛에 공유',
    types: ['실기평가'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: ['5m 떨어진 콘 게이트 사이로 인사이드 패스를 보낸다.', '3:2 게임에서 빈 공간으로 이동해 패스를 받는다.'],
    scoring: [
      numTable({ title: '게이트 패스', elements: ['폭 1m 게이트, 10회 시도', '게이트를 통과한 횟수'], measure: 'count', unit: '회', levels: 3, male: [7, 4] }),
      rubric('공간 이동', ['공이 없을 때 빈 공간 찾기', '팀원과 협력'], [
        '빈 공간을 스스로 찾아 움직이며 팀원과 패스를 주고받는다.',
        '안내를 받아 빈 공간으로 움직인다.',
        '공을 따라다니며 공간 이동이 어렵다.',
      ]),
    ],
    skill: '인사이드 패스와 공간 이동', context: '3:2 게임',
  }),
  plan({
    id: 'd-m3-layup', title: '농구 왕복 레이업슛', level: '중학교', grade: 3, sport: '농구',
    standards: ['9체02-11', '9체02-12'],
    intent: '드리블에서 레이업슛으로 이어지는 동작의 원리를 적용해 빠르고 정확하게 득점할 수 있다.',
    devices: ['갤럭시 탭'], apps: ['훈코치'], digital: '모션 인식 카운터로 1분 동안 성공한 레이업슛 수를 세고 기록 그래프 확인',
    types: T, evaluators: P, modes: I,
    contents: ['1분 동안 양쪽 골대를 오가며 레이업슛을 한다.', '스텝(하나-둘)과 백보드 활용을 바르게 수행한다.'],
    scoring: [
      numTable({ title: '1분 왕복 레이업슛', elements: ['하프 코트 왕복, 성공한 슛만 셈', '트래블링은 성공으로 치지 않음'], measure: 'count', unit: '개', levels: 5, male: [12, 10, 8, 6], female: [10, 8, 6, 4] }),
      rubric('레이업 동작', ['두 걸음 스텝', '반대발 도약과 백보드 조준'], [
        '스텝과 도약이 자연스럽고 백보드를 정확히 활용한다.',
        '스텝과 도약을 바르게 하나 조준이 가끔 흔들린다.',
        '스텝은 맞으나 도약 발이 자주 바뀐다.',
        '스텝 순서를 자주 놓친다.',
        '레이업 동작 연결이 어렵다.',
      ]),
    ],
    skill: '농구 드리블과 레이업슛', context: '1분 왕복 과제',
  }),
  plan({
    id: 'd-m2-handball', title: '핸드볼 스텝 슛', level: '중학교', grade: 2, sport: '핸드볼',
    standards: ['9체02-11', '9체02-12'],
    intent: '3스텝 후 점프 슛의 수행 원리를 적용하여 목표 구역에 정확하게 슛할 수 있다.',
    devices: ['태블릿'], apps: ['Kinovea'], digital: '점프 슛 동작을 촬영해 팔 휘두르기 각도 확인',
    types: T, evaluators: ['교사평가', '자기평가'], modes: I,
    contents: ['9m 라인에서 3스텝 후 점프 슛을 한다.', '골대 네 모서리 표적 구역을 노린다.'],
    scoring: [numTable({ title: '표적 구역 슛', elements: ['10회 시도', '골대 모서리 표적(60×60cm)에 들어간 횟수'], measure: 'count', unit: '회', levels: 5, male: [7, 5, 4, 2], female: [6, 4, 3, 1] })],
    skill: '핸드볼 스텝 슛', context: '표적 구역 슛',
  }),
  plan({
    id: 'd-h2-baseball-analysis', title: '야구 경기 기록 분석 프로젝트', level: '고등학교', grade: 2, course: '스포츠 생활2', sport: '야구',
    standards: ['12스생2-02-02', '12스생2-02-03'],
    intent: '필드형 경기 기록을 분석해 타격·수비 기능을 개선하고, 경기 전략을 창의적으로 세울 수 있다.',
    devices: ['크롬북', '태블릿'], apps: ['구글 시트', '캔바'], digital: '학급 리그 기록(타율, 출루율, 실책)을 시트로 정리해 그래프를 만들고 전략 보고서 발표',
    types: ['프로젝트', '실기평가'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행'],
    contents: ['학급 리그 경기 기록을 모둠별로 정리하고 분석한다.', '분석 결과에 근거한 타순·수비 전략을 세워 다음 경기에 적용한다.'],
    scoring: [rubric('기록 분석과 전략 보고서', ['기록 정리의 정확성', '분석에 근거한 전략', '경기 적용과 되돌아보기'], [
      '기록을 정확히 정리하고 근거 있는 전략을 세워 경기에 적용한 결과까지 분석한다.',
      '기록을 정리하고 전략을 세우나 근거나 적용 분석이 부분적이다.',
      '기록 정리나 전략 수립이 미흡하다.',
    ])],
    skill: '필드형 경기 기록 분석', context: '학급 리그 경기',
  }),

  // ---------- 더미 2배 확대분 ----------
  // 초등학교
  plan({
    id: 'd-e3-health-habit', title: '나의 건강 습관 실천 일지', level: '초등학교', grade: 3, sport: '건강 활동',
    standards: ['4체01-03', '4체01-04', '4체01-06'],
    intent: '운동과 건강의 관계를 이해하고, 자신에게 알맞은 건강 습관을 정하여 2주 동안 스스로 실천할 수 있다.',
    devices: ['태블릿'], apps: ['클래스보드'], digital: '실천하는 모습을 사진으로 찍어 클래스보드에 올리고, 친구의 실천에 응원 댓글 남기기',
    types: ['포트폴리오', '구술'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '손 씻기, 바른 자세로 앉기, 채소 골고루 먹기, 매일 줄넘기 100번 중 한 가지를 골라 2주 동안 실천한다.',
      '실천한 날에는 일지에 스티커를 붙이고, 느낀 점을 한두 문장으로 쓰거나 말한다.',
    ],
    scoring: [
      numTable({ title: '2주 동안 실천한 날 수', elements: ['실천 일지의 스티커 수로 확인한다.', '가족이나 선생님의 확인 서명이 있는 날만 인정한다.'], measure: 'count', unit: '일', levels: 3, male: [12, 8] }),
      rubric('건강 습관 실천 일지', ['자신에게 알맞은 건강 습관 정하기', '실천 과정에서 느낀 점 표현하기'], [
        '자신의 생활을 살펴 알맞은 건강 습관을 정하고, 실천하며 달라진 점을 자신의 말로 표현한다.',
        '건강 습관을 정하여 실천하고, 느낀 점을 간단히 표현한다.',
        '건강 습관을 정하여 실천하려고 하나 느낀 점을 표현하는 데 도움이 필요하다.',
      ]),
    ],
    skill: '건강한 생활 습관', context: '일상생활 속 실천',
    achieve: [
      '운동과 건강의 관계를 이해하고, 자신의 생활을 돌아보며 알맞은 건강 습관을 스스로 정하여 꾸준히 실천하고 달라진 점을 말할 수 있다.',
      '운동과 건강의 관계를 알고, 정한 건강 습관을 대부분의 날 실천하며 느낀 점을 간단히 말할 수 있다.',
      '건강 습관을 정하여 실천하려고 노력하나 꾸준한 실천과 느낀 점 표현에 선생님이나 가족의 도움이 필요하다.',
    ],
    explanation: '가정과 연계하는 과제이므로 습관은 한 가지만 고르게 한다. 실천 일지는 2주 분량 달력 형태로 나누어 주고, 매주 금요일 체육 시간 첫 5분에 짝과 실천 내용을 이야기한다.',
  }),
  plan({
    id: 'd-e3-survival-swim', title: '생존 수영 기본 기능', level: '초등학교', grade: 3, sport: '생존 수영',
    standards: ['4체02-07', '4체02-10'],
    intent: '물에서 몸을 뜨게 하고 안전하게 이동하는 방법을 익혀, 물놀이 위험 상황에서 침착하게 대처할 수 있다.',
    devices: ['태블릿'], apps: ['클래스보드'], digital: '수영장에서 찍은 활동 영상을 교실에서 함께 보며 뜨는 자세에서 잘한 점과 고칠 점 말하기',
    types: ['실기평가', '구술'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '물속에서 음~파 호흡을 5회 연속으로 하고, 엎드려 뜨기와 누워 뜨기를 3초 이상 유지한다.',
      '구명조끼를 입고 누운 자세로 발차기를 하며 앞으로 이동한다.',
      '물에 빠진 친구를 보았을 때 해야 할 일(소리치기, 도움 요청, 던져 주기)을 말한다.',
    ],
    scoring: [
      numTable({ title: '구명조끼 착용 후 이동 거리', elements: ['25m 레인에서 실시한다.', '누운 자세로 발차기만 사용하여 이동한 거리를 잰다.', '강사와 담임교사가 함께 안전을 확인한다.'], measure: 'distance', unit: 'm', levels: 3, male: [10, 5] }),
      rubric('물속 호흡과 뜨기', ['음~파 호흡 5회 연속', '엎드려 뜨기·누워 뜨기 3초 유지'], [
        '호흡을 5회 연속 규칙적으로 하며 엎드려 뜨기와 누워 뜨기를 몸이 가라앉지 않게 3초 이상 유지한다.',
        '호흡을 3회 이상 연속으로 하고 누워 뜨기 또는 엎드려 뜨기를 3초 정도 유지한다.',
        '호흡을 하거나 뜨는 동작을 강사나 교사의 도움을 받아 시도한다.',
      ]),
    ],
    skill: '물에 뜨기와 이동', context: '수영장 활동',
    achieve: [
      '물속에서 호흡하며 뜨기와 이동을 안정적으로 수행하고, 위험 상황에서 해야 할 행동을 순서대로 설명할 수 있다.',
      '물속에서 호흡하고 뜨기와 이동을 수행하며, 위험 상황에서 해야 할 행동을 말할 수 있다.',
      '물에 대한 두려움이 있어 뜨기와 이동에 도움이 필요하나 안전 수칙을 지키며 활동에 참여한다.',
    ],
    explanation: '수영장 이용 시간(40분)에 맞추어 3개 모둠이 순환하며 평가한다. 물을 무서워하는 학생은 얕은 레인에서 먼저 시도하게 하고, 평가 점수보다 안전한 참여를 우선 안내한다.',
  }),
  plan({
    id: 'd-e3-mat-roll', title: '매트 구르기 연결 동작', level: '초등학교', grade: 3, sport: '기계체조(매트)',
    standards: ['4체02-05', '4체02-08'],
    intent: '앞구르기와 옆으로 구르기 등 기본 구르기를 안전하게 익혀 두 가지 이상 연결하여 수행할 수 있다.',
    devices: ['태블릿'], apps: ['클래스보드'], digital: '구르기 연결 동작을 촬영하여 친구의 영상과 비교하고, 등이 둥근지 확인하기',
    types: ['실기평가'], evaluators: ['교사평가', '동료평가'], modes: I,
    contents: [
      '매트 위에서 앞구르기, 옆으로 구르기, 둥글게 앉았다 일어나기를 수행한다.',
      '두 가지 이상의 구르기를 멈추지 않고 이어서 수행한다.',
      '친구가 구를 때 매트 옆 안전선 밖에서 기다리며 순서를 지킨다.',
    ],
    scoring: [rubric('구르기 연결 동작', ['턱을 당기고 등을 둥글게 하여 구르기', '두 동작을 끊김 없이 연결하기', '일어나서 두 팔을 들고 마무리하기'], [
      '턱을 당기고 등을 둥글게 하여 구르며, 두 동작 이상을 멈춤 없이 연결하고 마무리 자세까지 안정적으로 취한다.',
      '대부분 등을 둥글게 하여 구르며, 두 동작을 연결하나 중간에 한 번 멈추거나 마무리가 흔들린다.',
      '선생님이나 친구의 도움을 받아 한 가지 구르기를 시도한다.',
    ])],
    skill: '기본 구르기', context: '매트 활동',
    achieve: [
      '기본 구르기의 방법을 정확히 알고 두 가지 이상의 구르기를 안정적으로 연결하며, 친구의 동작에서 잘한 점을 찾아 말할 수 있다.',
      '기본 구르기의 방법을 알고 두 가지 구르기를 연결하여 수행할 수 있다.',
      '기본 구르기를 도움을 받아 시도하며 안전 수칙을 지키며 활동에 참여한다.',
    ],
    explanation: '매트 8장을 두 줄로 깔아 한 번에 8명씩 움직인다. 머리를 짚는 학생은 경사 매트에서 먼저 연습하게 하고, 목을 다치지 않도록 한 번에 한 명씩만 출발시킨다.',
  }),
  plan({
    id: 'd-e4-relay', title: '이어달리기 바통 전달', level: '초등학교', grade: 4, sport: '육상(이어달리기)',
    standards: ['4체02-05', '4체02-09'],
    intent: '바통을 떨어뜨리지 않고 전달하는 방법을 익혀 모둠원과 협력하여 이어달리기를 할 수 있다.',
    devices: ['태블릿'], apps: ['훈코치'], digital: '모둠별 기록을 측정하여 1차와 2차 기록의 차이를 비교하고, 바통 전달 구간을 느린 화면으로 확인',
    types: ['실기평가'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '4명이 한 모둠이 되어 한 사람이 25m씩 달리는 이어달리기를 한다.',
      '바통을 받는 사람은 앞을 보고 달리기 시작하고, 전달하는 사람은 바통을 손에 넘겨준다.',
      '1차 기록을 보고 달리는 순서를 바꾸어 2차 기록을 측정한다.',
    ],
    scoring: [
      numTable({ title: '4×25m 이어달리기 모둠 기록', elements: ['출발선에서 마지막 주자가 결승선을 통과할 때까지 잰다.', '바통을 떨어뜨리면 3초를 더한다.', '1차와 2차 기록 중 좋은 기록을 반영한다.'], measure: 'time', unit: '초', levels: 3, male: [30, 36] }),
      rubric('바통 전달 방법', ['받을 사람이 앞을 보고 먼저 달리기 시작하기', '정해진 구역 안에서 바통 넘겨주기'], [
        '받는 사람이 알맞은 때에 출발하고, 정해진 구역 안에서 속도를 줄이지 않고 바통을 전달한다.',
        '대체로 알맞은 때에 출발하며 바통을 전달하나 속도가 줄어들거나 구역을 벗어난다.',
        '바통 전달 방법을 알고 있으나 친구의 도움을 받아 천천히 전달한다.',
      ]),
    ],
    skill: '이어달리기와 바통 전달', context: '모둠 기록 측정',
    achieve: [
      '바통 전달의 방법을 정확히 알고 모둠원과 협력하여 기록을 줄이며, 기록이 달라진 까닭을 설명할 수 있다.',
      '바통 전달의 방법을 알고 모둠원과 협력하여 이어달리기를 수행할 수 있다.',
      '바통 전달에 도움이 필요하나 모둠원과 함께 이어달리기에 참여한다.',
    ],
  }),
  plan({
    id: 'd-e4-balloon-volley', title: '풍선 배구 게임', level: '초등학교', grade: 4, sport: '풍선 배구',
    standards: ['4체02-06', '4체02-09'],
    intent: '풍선을 손으로 쳐서 상대편 코트로 보내는 방법을 익히고, 규칙을 지키며 게임에 참여할 수 있다.',
    devices: ['태블릿'], apps: ['띵커벨'], digital: '게임 규칙을 띵커벨 퀴즈로 확인하고, 게임이 끝난 뒤 자기 평가를 입력',
    types: ['실기평가', '구술'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '풍선을 한 손 또는 두 손으로 위로 쳐 올려 짝과 번갈아 주고받는다.',
      '배드민턴 네트(높이 1.5m)를 사이에 두고 4:4 게임을 하며, 한 팀이 3번 안에 풍선을 넘긴다.',
      '게임을 마친 뒤 모둠에서 잘한 점과 다음에 바꿀 점을 이야기한다.',
    ],
    scoring: [
      numTable({ title: '풍선 연속 주고받기(2인 1조)', elements: ['짝과 번갈아 풍선을 치는 횟수', '풍선이 바닥에 닿으면 처음부터 다시 센다.', '2회 시도 중 좋은 기록을 반영한다.'], measure: 'count', unit: '회', levels: 3, male: [15, 8] }),
      rubric('게임 참여와 규칙 지키기', ['규칙을 알고 지키며 게임하기', '친구와 번갈아 치며 협력하기'], [
        '규칙을 정확히 알고 스스로 지키며, 친구에게 풍선을 쳐 주고 격려하며 게임한다.',
        '규칙을 대부분 지키며 모둠원과 함께 게임한다.',
        '규칙을 지키려고 노력하나 선생님의 안내가 필요하다.',
      ]),
    ],
    skill: '풍선 배구의 치기와 규칙', context: '4:4 게임',
    achieve: [
      '풍선을 알맞은 방향과 세기로 쳐서 상대 코트로 보내며, 규칙을 지키고 친구와 협력하여 게임에 적극적으로 참여한다.',
      '풍선을 쳐서 상대 코트로 보내며 규칙을 지키고 게임에 참여한다.',
      '풍선을 치는 데 도움이 필요하나 규칙을 지키려고 노력하며 게임에 참여한다.',
    ],
    explanation: '풍선은 예비용을 넉넉히 준비하여 터져도 바로 바꿔 주고, 경쟁 부담을 줄이기 위해 협력 중심으로 평가한다. 팀의 승패는 점수에 반영하지 않는다.',
  }),
  plan({
    id: 'd-e4-animal-expression', title: '동물 친구들의 움직임 표현', level: '초등학교', grade: 4, sport: '모방 표현',
    standards: ['4체03-02', '4체03-03'],
    intent: '동물의 움직임에서 특징을 찾아 몸의 크기와 빠르기, 힘을 다르게 하여 표현할 수 있다.',
    devices: ['태블릿', '블루투스 스피커'], apps: ['클래스보드'], digital: '동물 영상을 보고 움직임의 특징을 찾아 적고, 표현 장면을 촬영하여 모둠 게시판에 공유',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '동료평가'], modes: ['개인별 수행', '모둠별 수행'],
    contents: [
      '관찰한 동물 한 가지를 정하여 움직임의 특징(빠르기, 힘, 몸의 크기)을 몸으로 표현한다.',
      '모둠 친구들의 동물을 이어 짧은 이야기(숲속의 하루)로 꾸며 발표한다.',
      '친구의 표현에서 인상 깊었던 부분을 이야기한다.',
    ],
    scoring: [rubric('동물의 움직임 표현', ['동물의 특징을 몸으로 나타내기', '빠르기·힘·크기를 다르게 표현하기', '모둠 장면 연결하기와 감상하기'], [
      '동물의 특징을 살려 빠르기와 힘, 몸의 크기를 다양하게 표현하고, 모둠 이야기에 자연스럽게 연결하며 친구의 표현을 구체적으로 칭찬한다.',
      '동물의 특징을 표현하고 모둠 이야기에 연결하며 친구의 표현을 감상한다.',
      '동물의 움직임을 따라 하려고 하나 특징을 표현하는 데 도움이 필요하다.',
    ])],
    skill: '모방 표현의 기본 움직임', context: '모둠 이야기 표현',
    achieve: [
      '동물의 움직임 특징을 정확히 관찰하여 몸의 크기와 빠르기, 힘을 다양하게 표현하고, 친구의 표현을 구체적으로 감상할 수 있다.',
      '동물의 움직임 특징을 찾아 몸으로 표현하고 모둠 작품에 참여하며 친구의 표현을 감상할 수 있다.',
      '동물의 움직임을 따라 하려고 노력하나 특징을 표현하는 데 도움이 필요하다.',
    ],
  }),
  plan({
    id: 'd-e5-badminton', title: '배드민턴 서브와 클리어', level: '초등학교', grade: 5, sport: '배드민턴',
    standards: ['6체02-05', '6체02-06'],
    intent: '네트형 게임에 필요한 서브와 클리어 동작을 익혀 짝과 랠리를 이어갈 수 있다.',
    devices: ['태블릿'], apps: ['Kinovea'], digital: '스윙 동작을 촬영하여 라켓 면의 방향과 셔틀콕을 맞히는 위치를 확인',
    types: ['실기평가'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '네트를 넘어 상대 서비스 구역 안으로 하이 서브를 넣는다.',
      '2인 1조로 클리어(높이 멀리 보내기)로 셔틀콕을 연속하여 주고받는다.',
      '안전 거리를 유지하고 라켓을 휘두르기 전에 주변을 살핀다.',
    ],
    scoring: [
      numTable({ title: '하이 서브 성공 횟수', elements: ['10회 중 상대 서비스 구역 안에 떨어진 횟수', '네트에 걸리거나 구역 밖에 떨어지면 실패'], measure: 'count', unit: '회', levels: 3, male: [6, 3] }),
      numTable({ title: '2인 1조 연속 클리어', elements: ['네트를 사이에 두고 클리어로 연속 랠리', '2회 시도 중 좋은 기록을 반영한다.'], measure: 'count', unit: '회', levels: 3, male: [10, 5] }),
    ],
    skill: '배드민턴 서브와 클리어', context: '짝 랠리 과제',
    achieve: [
      '서브와 클리어의 동작 원리를 이해하고 목표 구역으로 정확하게 보내며, 짝과 안정적으로 랠리를 이어갈 수 있다.',
      '서브와 클리어 동작을 수행하여 대체로 목표 구역으로 보내며 짝과 랠리를 이어갈 수 있다.',
      '서브와 클리어 동작을 도움을 받아 시도하며 안전하게 활동한다.',
    ],
    explanation: '운동장 대신 체육관에서 코트 4면을 쓰며, 바람의 영향이 적도록 실내에서 평가한다. 라켓 길이를 고려하여 초등용 짧은 라켓을 사용한다.',
  }),
  plan({
    id: 'd-e5-flying-disc', title: '플라잉 디스크 던지기와 얼티밋 게임', level: '초등학교', grade: 5, sport: '플라잉 디스크',
    standards: ['6체02-05', '6체02-06', '6체02-11'],
    intent: '백핸드 던지기와 받기를 익혀 모둠원과 협력하며 얼티밋 게임을 할 수 있다.',
    devices: ['태블릿'], apps: ['패들렛'], digital: '던지기 연습 영상을 올려 디스크의 수평과 손목 움직임을 친구와 함께 확인',
    types: ['실기평가'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: [
      '10m 거리의 짝에게 백핸드로 디스크를 던져 전달한다.',
      '4:4 얼티밋 게임에서 디스크를 든 채 움직이지 않고 패스로 엔드존까지 이동한다.',
      '심판 없이 스스로 규칙을 지키며 친구와 의견이 다를 때 대화로 해결한다.',
    ],
    scoring: [
      numTable({ title: '10m 백핸드 던지기', elements: ['10회 중 짝이 제자리에서 받은 횟수', '디스크가 바닥에 닿으면 실패'], measure: 'count', unit: '회', levels: 3, male: [7, 4] }),
      rubric('게임 참여와 스피릿', ['빈 공간으로 움직여 디스크 받기', '규칙을 스스로 지키고 정직하게 게임하기'], [
        '빈 공간을 찾아 움직이며 디스크를 받고, 규칙을 스스로 지키고 친구와 합의하여 게임을 이끈다.',
        '대체로 빈 공간으로 움직이며 규칙을 지키고 모둠원과 협력한다.',
        '게임에 참여하나 움직임이나 규칙을 지키는 데 도움이 필요하다.',
      ]),
    ],
    skill: '플라잉 디스크 던지기와 얼티밋', context: '4:4 게임',
    achieve: [
      '디스크를 정확하게 던지고 받으며 빈 공간을 활용하여 게임하고, 스스로 규칙을 지키며 친구와 협력하는 태도가 뛰어나다.',
      '디스크를 던지고 받으며 게임에서 규칙을 지키고 모둠원과 협력한다.',
      '디스크 던지기와 받기에 도움이 필요하나 규칙을 지키며 게임에 참여한다.',
    ],
  }),
  plan({
    id: 'd-e6-aerobics', title: '에어로빅 모둠 작품 발표', level: '초등학교', grade: 6, sport: '에어로빅',
    standards: ['6체03-02', '6체03-03'],
    intent: '에어로빅 기본 동작을 응용하여 8카운트 동작을 구성하고 모둠 작품으로 발표하고 감상할 수 있다.',
    devices: ['태블릿', '블루투스 스피커'], apps: ['클래스보드'], digital: '모둠 작품 영상을 올리고 평가 기준표에 따라 서로 감상평을 남기기',
    types: ['실기평가', '프로젝트'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '마칭, 스텝터치, 니업, 점핑잭 등 기본 동작을 박자에 맞게 익힌다.',
      '4가지 이상의 동작을 8카운트씩 이어 32카운트 작품을 구성한다.',
      '다른 모둠의 작품을 감상하고 잘한 점과 배울 점을 말한다.',
    ],
    scoring: [rubric('모둠 작품 구성과 발표', ['기본 동작의 정확성', '박자 맞추기와 8카운트 구성', '대형 변화와 협력', '감상 태도'], [
      '기본 동작을 정확하게 수행하고 박자에 맞게 구성하며, 대형 변화가 자연스럽고 감상 의견이 구체적이다.',
      '기본 동작을 수행하며 박자에 맞게 작품을 구성하고 다른 모둠의 작품을 감상한다.',
      '기본 동작을 따라 하나 박자와 구성에 도움이 필요하다.',
    ])],
    skill: '에어로빅 기본 동작', context: '모둠 작품 발표',
    achieve: [
      '에어로빅 기본 동작을 박자에 맞게 정확히 수행하고, 대형 변화를 넣어 작품을 창의적으로 구성하며 작품을 구체적으로 감상한다.',
      '에어로빅 기본 동작을 박자에 맞게 수행하여 작품을 구성하고 발표하며 다른 모둠의 작품을 감상한다.',
      '에어로빅 기본 동작을 따라 하며 모둠 작품에 참여하나 박자 맞추기와 구성에 도움이 필요하다.',
    ],
    explanation: '모둠은 5~6명이 알맞고, 앞줄과 뒷줄의 동작이 겹치지 않도록 서는 위치를 정해 연습한다. 여러 모둠이 동시에 연습할 때는 스피커 대신 모둠별 이어폰으로 박자를 듣게 하여 소리가 섞이지 않게 한다.',
  }),
  plan({
    id: 'd-e6-flashmob', title: '학급 플래시몹 안무 만들기', level: '초등학교', grade: 6, sport: '댄스',
    standards: ['6체03-06', '6체03-07'],
    intent: '현대 표현의 기본 동작을 응용하여 학급 플래시몹 안무를 구성하고 서로의 작품을 감상할 수 있다.',
    devices: ['태블릿', '빔프로젝터'], apps: ['키네마스터'], digital: '모둠별 안무를 촬영하고 편집하여 학급 공연 영상으로 만들기',
    types: ['실기평가', '프로젝트'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '학급 모두가 함께 추는 포인트 안무 16카운트를 익힌다.',
      '모둠별로 창작 안무 16카운트를 구성하여 발표한다.',
      '리듬, 대형, 표정의 기준으로 서로의 작품을 감상한다.',
    ],
    scoring: [rubric('플래시몹 안무 구성과 발표', ['기본 동작의 응용', '음악의 리듬에 맞추기', '표정과 대형 변화', '감상하며 서로 존중하기'], [
      '기본 동작을 응용하여 독창적으로 안무를 구성하고, 리듬과 표정, 대형 변화가 어울리며 서로의 작품을 존중하며 감상한다.',
      '기본 동작을 응용하여 안무를 구성하고 리듬에 맞추어 발표하며 감상한다.',
      '안무를 구성하는 데 도움이 필요하며 발표에 소극적으로 참여한다.',
    ])],
    skill: '현대 표현의 기본 동작', context: '학급 플래시몹',
    achieve: [
      '현대 표현의 기본 동작을 독창적으로 응용하여 안무를 구성하고, 리듬과 표정을 살려 발표하며 서로의 작품을 구체적으로 감상한다.',
      '현대 표현의 기본 동작을 응용하여 안무를 구성하고 발표하며 작품을 감상한다.',
      '현대 표현의 기본 동작을 따라 하며 모둠 활동에 참여하나 안무 구성에 도움이 필요하다.',
    ],
  }),
  // 중학교
  plan({
    id: 'd-m1-longjump', title: '멀리뛰기 도움닫기와 발구르기', level: '중학교', grade: 1, sport: '육상(멀리뛰기)',
    standards: ['9체02-05', '9체02-06'],
    intent: '도움닫기의 속도를 발구르기로 연결하는 원리를 이해하고 멀리뛰기 기록을 향상할 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['Kinovea'], digital: '발구르기 순간과 공중 자세를 촬영하여 몸의 기울기를 분석하고 1차·2차 기록을 비교',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '10~12걸음 도움닫기 후 발구름판을 밟고 멀리뛰기를 한다.',
      '1차 시기 후 영상을 보고 도움닫기 거리와 발구르기 위치를 조정하여 2차 시기를 한다.',
      '자신의 1차·2차 기록과 달라진 동작을 학습지에 정리한다.',
    ],
    scoring: [
      numTable({ title: '멀리뛰기 기록', elements: ['2회 시기 중 최고 기록을 반영한다.', '발구름판을 밟거나 넘으면 무효로 한다.', '착지 지점은 가장 뒤쪽 발자국 기준으로 잰다.'], measure: 'distance', unit: 'm', levels: 5, male: [4.2, 3.7, 3.2, 2.7], female: [3.4, 2.9, 2.4, 1.9] }),
      rubric('발구르기 자세와 자기 분석', ['발구름판 앞에서 속도를 유지하며 구르기', '공중 자세와 착지', '영상 분석 학습지'], [
        '속도를 유지한 채 정확히 발을 구르고 공중에서 몸을 펴 착지하며, 영상 분석으로 고칠 점을 구체적으로 찾아 2차 기록을 높인다.',
        '대체로 속도를 유지하며 발을 구르고 안전하게 착지하며, 고칠 점을 찾아 2차 기록이 향상된다.',
        '도움닫기와 발구르기를 연결하나 속도가 줄거나 구름판 위치가 맞지 않는다.',
        '발구르기 위치가 자주 틀리고 착지가 불안정하여 교사의 안내가 필요하다.',
        '도움닫기와 발구르기의 연결이 어렵고 영상 분석이 부족하다.',
      ]),
    ],
    skill: '멀리뛰기의 도움닫기와 발구르기', context: '기록 측정 상황',
    achieve: [
      '멀리뛰기에서 도움닫기 속도와 발구르기 각도의 관계를 정확히 이해하고, 영상 분석을 바탕으로 동작을 고쳐 기록을 뚜렷하게 향상한다.',
      '멀리뛰기의 도움닫기와 발구르기 원리를 이해하고, 동작을 안정적으로 수행하며 기록을 향상한다.',
      '멀리뛰기의 원리를 부분적으로 이해하고 도움닫기와 발구르기를 연결하여 기록을 측정한다.',
      '멀리뛰기의 원리를 이해하는 데 도움이 필요하며 발구르기 위치가 자주 맞지 않는다.',
      '멀리뛰기의 원리 이해가 부족하여 도움닫기와 발구르기를 연결하기 어렵다.',
    ],
    explanation: '모래판이 2개이면 2열로 나누어 측정하고, 대기하는 학생은 영상 분석 학습지를 작성한다. 발구름판 위치에 흰색 테이프로 보조선을 붙여 위치 조정을 쉽게 한다.',
  }),
  plan({
    id: 'd-m1-tabletennis', title: '탁구 포핸드 롱 랠리', level: '중학교', grade: 1, sport: '탁구',
    standards: ['9체02-17', '9체02-18'],
    intent: '포핸드 롱의 수행 원리를 이해하고 짝과 안정적으로 랠리를 이어가며 서브를 넣을 수 있다.',
    devices: ['태블릿'], apps: ['훈코치'], digital: '모션 인식으로 연속 랠리 횟수를 자동으로 세고 개인 기록을 누적 관리',
    types: T, evaluators: ['교사평가', '동료평가'], modes: I,
    contents: [
      '2인 1조로 포핸드 롱으로 연속하여 랠리를 한다.',
      '서브를 상대 코트 대각선 구역에 넣는다.',
      '짝의 랠리 횟수를 세어 주고 동작을 점검하는 동료 평가를 한다.',
    ],
    scoring: [
      numTable({ title: '포핸드 롱 연속 랠리', elements: ['2인 1조로 한 번에 이어진 최대 횟수', '2회 시도 중 좋은 기록을 반영한다.', '공이 두 번 튀면 처음부터 다시 센다.'], measure: 'count', unit: '회', levels: 5, male: [25, 18, 12, 6], female: [20, 14, 9, 4] }),
      numTable({ title: '서브 성공', elements: ['10회 중 상대 코트 대각선 구역에 들어간 횟수', '네트에 닿고 넘어가면 다시 시도한다.'], measure: 'count', unit: '회', levels: 5, male: [8, 6, 4, 2], female: [7, 5, 3, 1] }),
    ],
    skill: '탁구 포핸드 롱과 서브', context: '랠리와 서브 과제',
    achieve: [
      '탁구 포핸드 롱의 수행 원리를 정확히 이해하고, 공의 방향과 세기를 조절하여 짝과 안정적으로 랠리를 이어가며 서브를 정확하게 넣는다.',
      '포핸드 롱의 수행 원리를 이해하고 짝과 랠리를 이어가며 서브를 대체로 정확하게 넣는다.',
      '포핸드 롱의 원리를 부분적으로 이해하고 기본 동작으로 랠리와 서브를 수행한다.',
      '포핸드 롱의 원리를 이해하는 데 도움이 필요하며 랠리가 자주 끊긴다.',
      '포핸드 롱의 원리에 대한 이해가 부족하고 랠리와 서브 수행이 어렵다.',
    ],
    explanation: '탁구대는 학급 인원에 맞추어 6대를 사용하고, 대기 학생은 훈코치 모션 인식으로 랠리 횟수를 세어 준다. 라켓은 펜홀더와 셰이크핸드 중 편한 것을 쓰게 한다.',
  }),
  plan({
    id: 'd-m1-yoga', title: '요가로 키우는 마음 건강', level: '중학교', grade: 1, sport: '요가',
    standards: ['9체01-09', '9체01-10', '9체01-14'],
    intent: '스트레스의 의미와 정신 건강 활동의 종류를 알고, 요가와 호흡으로 스트레스를 관리하는 방법을 실천할 수 있다.',
    devices: ['태블릿', '블루투스 스피커'], apps: ['구글 설문지'], digital: '활동 전후의 스트레스 정도(1~10점)를 구글 설문지로 입력하여 변화를 확인',
    types: ['실기평가', '서술'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '태양 경배, 나무 자세, 전사 자세 등 기본 동작을 호흡과 함께 수행한다.',
      '4주 동안 주 2회 이상 활동하고 활동 전후의 마음 상태를 기록한다.',
      '스트레스를 느낄 때 사용할 나만의 호흡·이완 방법을 정리한다.',
    ],
    scoring: [
      rubric('요가 동작과 호흡', ['동작에 맞는 호흡하기', '균형 유지와 정확한 자세', '무리하지 않고 자신의 몸에 맞게 수행하기'], [
        '동작마다 호흡을 알맞게 맞추며 자세가 정확하고 균형을 안정적으로 유지하며 자신의 몸에 맞게 조절한다.',
        '대부분의 동작에서 호흡을 맞추고 자세를 정확히 유지하며 몸에 맞게 조절한다.',
        '기본 동작을 수행하나 호흡과 동작의 연결이 부분적이다.',
        '동작 중 호흡을 놓치거나 무리하게 따라 하여 교사의 안내가 필요하다.',
        '동작 수행과 호흡이 어렵다.',
      ]),
      rubric('마음 건강 활동 기록', ['활동 전후 마음 상태 기록', '나만의 이완 방법 정리'], [
        '활동 전후의 마음 상태를 꾸준히 기록하고 변화의 까닭을 분석하며 일상에서 쓸 이완 방법을 구체적으로 정리한다.',
        '활동 전후 마음 상태를 기록하고 변화를 설명하며 이완 방법을 정리한다.',
        '활동 기록은 있으나 변화 분석이 부족하다.',
        '기록이 일부 빠져 있고 이완 방법 정리가 단순하다.',
        '활동 기록과 정리가 거의 없다.',
      ]),
    ],
    skill: '요가와 호흡을 통한 정신 건강 관리', context: '일상생활 속 스트레스 관리',
    achieve: [
      '정신 건강 활동의 종류와 특성을 정확히 분석하고, 요가와 호흡으로 스트레스를 관리하는 방법을 스스로 찾아 꾸준히 실천하며 일상에 적용한다.',
      '정신 건강 활동의 종류와 특성을 이해하고, 요가와 호흡으로 스트레스를 관리하는 방법을 꾸준히 실천한다.',
      '정신 건강 활동의 종류를 부분적으로 이해하고, 요가 동작과 호흡으로 스트레스 관리를 시도한다.',
      '정신 건강 활동의 특성을 이해하는 데 도움이 필요하며 실천이 꾸준하지 않다.',
      '정신 건강 활동의 의미 이해가 부족하여 실천에 어려움이 있다.',
    ],
    explanation: '평가는 신체 동작 수행 점수보다 마음 상태를 돌아보는 기록에 비중을 둔다. 학생의 심리 상태를 점수화하여 비교하지 않도록 설문 내용은 개인 확인용으로만 사용한다.',
  }),
  plan({
    id: 'd-m1-ultimate', title: '얼티밋 게임 전략과 스피릿', level: '중학교', grade: 1, sport: '얼티밋',
    standards: ['9체02-11', '9체02-12', '9체02-26'],
    intent: '디스크 던지기와 받기 기능을 익히고, 공간을 활용하는 전략과 정정당당한 경기 태도를 실천할 수 있다.',
    devices: ['태블릿'], apps: ['패들렛'], digital: '경기 영상에서 득점 장면의 패스 경로를 그려 보며 공간 활용 전략을 분석',
    types: ['실기평가', '토의·토론'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '포핸드와 백핸드로 15m 거리의 짝에게 디스크를 정확하게 던진다.',
      '5:5 경기에서 디스크를 든 채 걷지 않고 엔드존까지 패스로 이동하는 전략을 세워 적용한다.',
      '심판 없이 스스로 판정하고, 의견이 다르면 상대와 대화로 합의한다.',
    ],
    scoring: [
      numTable({ title: '15m 디스크 던지기 정확도', elements: ['10회 중 짝이 제자리에서 받은 횟수', '포핸드와 백핸드 중 편한 방법을 사용한다.'], measure: 'count', unit: '회', levels: 5, male: [8, 6, 4, 2], female: [7, 5, 3, 1] }),
      rubric('경기 전략과 스피릿', ['빈 공간으로 움직이고 패스하기', '팀 전략을 세우고 적용하기', '스스로 판정하고 합의하기'], [
        '빈 공간을 읽어 패스와 움직임을 주도하고, 모둠 전략을 세워 적용하며 판정과 합의 과정에서 상대를 존중한다.',
        '빈 공간으로 움직이며 모둠 전략에 따라 경기하고 규칙을 스스로 지킨다.',
        '기본 패스와 움직임으로 경기에 참여하나 전략 활용이 부족하다.',
        '경기 규칙을 놓치거나 판정에서 교사의 도움이 필요하다.',
        '경기 참여가 소극적이고 규칙 지키기가 어렵다.',
      ]),
    ],
    skill: '디스크 던지기·받기와 경기 전략', context: '5:5 경기',
    achieve: [
      '영역형 스포츠의 수행 원리를 이해하고 디스크를 정확하게 던지고 받으며, 공간 활용 전략을 경기에 적용하고 스피릿 오브 더 게임을 모범적으로 실천한다.',
      '영역형 스포츠의 수행 원리를 이해하고 디스크 던지기와 받기를 수행하며, 모둠 전략에 따라 경기하고 규칙을 지킨다.',
      '영역형 스포츠의 원리를 부분적으로 이해하고 기본 던지기와 받기로 경기에 참여한다.',
      '영역형 스포츠의 원리 이해에 도움이 필요하며 경기 중 전략 활용이 어렵다.',
      '영역형 스포츠의 원리 이해가 부족하고 경기 참여와 규칙 지키기가 어렵다.',
    ],
  }),
  plan({
    id: 'd-m1-vault', title: '뜀틀 개각 도약', level: '중학교', grade: 1, sport: '기계체조(뜀틀)',
    standards: ['9체02-02', '9체02-03'],
    intent: '도움닫기, 발구르기, 손 짚기, 착지를 연결하는 수행 원리를 이해하고 안전하게 뜀틀을 넘을 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['Kinovea'], digital: '손 짚는 위치와 공중 자세를 촬영하여 팔로 밀어내는 순간 확인',
    types: T, evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '가로 뜀틀을 개각 도약으로 넘는다. 높이는 학생의 수준에 맞게 단계별로 선택한다.',
      '보조 교사와 동료의 보조 위치와 안전 수칙을 지키며 연습한다.',
    ],
    scoring: [
      numTable({ title: '넘은 뜀틀 높이', elements: ['선택한 높이에서 2회 시도하여 성공한 최고 높이', '손으로 뜀틀을 밀며 착지까지 안정적으로 마쳐야 인정', '보조 없이 수행한 경우만 기록한다.'], measure: 'distance', unit: 'cm', levels: 5, male: [120, 110, 100, 90], female: [110, 100, 90, 80] }),
      rubric('개각 도약 자세', ['도움닫기와 구름판 밟기', '손 짚기와 팔로 밀어내기', '공중 자세와 착지'], [
        '속도를 유지하여 구름판을 정확히 밟고 팔로 힘차게 밀어내며 다리를 벌려 넘은 뒤 안정적으로 착지한다.',
        '구름판을 밟고 손을 짚어 넘으며 착지를 안정적으로 마친다.',
        '손 짚기와 도약을 연결하여 넘으나 착지 때 자세가 흔들린다.',
        '도약 후 뜀틀 위에 걸터앉거나 보조의 도움이 필요하다.',
        '도움닫기와 손 짚기를 연결하기 어렵다.',
      ]),
    ],
    skill: '뜀틀 도약', context: '단계별 높이 과제',
    achieve: [
      '동작형 스포츠의 수행 원리를 이해하고 뜀틀 도약의 각 단계를 정확하게 연결하며, 안전 수칙을 지키면서 높은 단계에 도전하여 성공한다.',
      '동작형 스포츠의 수행 원리를 이해하고 뜀틀 도약을 안정적으로 수행하며 안전 수칙을 지킨다.',
      '동작형 스포츠의 원리를 부분적으로 이해하고 기본 동작으로 뜀틀을 넘는다.',
      '동작형 스포츠의 원리 이해에 도움이 필요하며 뜀틀 수행이 불안정하다.',
      '동작형 스포츠의 원리 이해가 부족하여 안전하게 수행하기 어렵다.',
    ],
    explanation: '높이가 다른 뜀틀 3종(90, 100, 110cm)을 두고 학생이 선택하게 한다. 구름판과 착지 매트 사이 간격을 학생 키에 맞추어 조정하고, 보조 교사 2명을 배치한다.',
  }),
  plan({
    id: 'd-m2-relay', title: '4×50m 이어달리기 바통 터치', level: '중학교', grade: 2, sport: '육상(이어달리기)',
    standards: ['9체02-05', '9체02-06'],
    intent: '바통 터치의 수행 원리를 적용하여 모둠 기록을 단축하고, 주자 순서를 정하는 전략을 세울 수 있다.',
    devices: ['광센서 타이머', '태블릿'], apps: ['구글 시트'], digital: '모둠의 구간별 기록을 구글 시트에 입력하여 주자 순서에 따른 기록 변화를 비교',
    types: T, evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '4명이 한 모둠이 되어 50m씩 달리고, 20m 바통 터치 구역 안에서 바통을 전달한다.',
      '1차 기록을 보고 주자 순서와 출발 위치(마크 위치)를 바꾸어 2차 기록을 측정한다.',
      '바통 터치 구역에서의 전달 방식(오버핸드·언더핸드)을 모둠에서 정하여 적용한다.',
    ],
    scoring: [
      numTable({ title: '4×50m 이어달리기 모둠 기록', elements: ['모둠원 4명이 모두 같은 성별일 때 해당 기준을 적용한다.', '바통 터치 구역을 벗어나면 3초를 더한다.', '1차와 2차 기록 중 좋은 기록을 반영한다.'], measure: 'time', unit: '초', levels: 5, male: [29, 32, 35, 38], female: [34, 37, 40, 43] }),
      rubric('바통 터치와 전략', ['받는 주자의 출발 시점', '터치 구역 안에서 속도를 유지하며 전달', '주자 순서에 대한 전략'], [
        '받는 주자가 알맞은 시점에 출발하여 구역 안에서 속도를 유지하며 전달하고, 기록 분석을 근거로 순서를 합리적으로 정한다.',
        '대체로 알맞은 시점에 출발하며 구역 안에서 바통을 전달하고 순서를 정하는 데 참여한다.',
        '바통 터치를 수행하나 속도가 줄거나 순서 선택의 근거가 부족하다.',
        '터치 구역을 벗어나거나 바통을 떨어뜨리는 경우가 잦다.',
        '바통 터치 수행이 어렵고 모둠 활동에 소극적이다.',
      ]),
    ],
    skill: '이어달리기 바통 터치', context: '모둠 기록 측정',
    achieve: [
      '기록형 스포츠의 수행 원리를 이해하고 바통 터치를 속도 저하 없이 수행하며, 기록 분석을 바탕으로 주자 순서 전략을 세워 모둠 기록을 크게 단축한다.',
      '기록형 스포츠의 수행 원리를 이해하고 바통 터치를 안정적으로 수행하며 주자 순서 전략에 참여한다.',
      '기록형 스포츠의 원리를 부분적으로 이해하고 바통 터치를 수행하며 모둠 활동에 참여한다.',
      '기록형 스포츠의 원리 이해에 도움이 필요하며 바통 터치가 자주 불안정하다.',
      '기록형 스포츠의 원리 이해가 부족하여 바통 터치와 모둠 활동에 어려움이 있다.',
    ],
    explanation: '트랙 8레인 중 4레인을 사용하며, 레인마다 한 모둠씩 달린다. 바통은 모둠당 1개이고 오염 방지를 위해 달리기 전후 손 소독을 안내한다.',
  }),
  plan({
    id: 'd-m2-footvolley', title: '족구 서브와 연결 기술', level: '중학교', grade: 2, sport: '족구',
    standards: ['9체02-17', '9체02-18', '9체02-26'],
    intent: '인사이드 킥과 헤딩 등 연결 기술을 익혀 3인 1조로 랠리를 이어가며 게임에 참여할 수 있다.',
    devices: ['태블릿'], apps: ['훈코치'], digital: '모션 인식으로 연결 랠리 횟수를 자동으로 세고 모둠 기록을 비교',
    types: T, evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: [
      '낮게 토스한 공을 인사이드 킥으로 상대 코트에 서브한다.',
      '3인 1조로 세 번 안에 상대 코트로 넘기는 연결 랠리를 한다.',
      '심판의 판정을 존중하고 득점 후 상대 팀에 인사한다.',
    ],
    scoring: [
      numTable({ title: '인사이드 킥 서브', elements: ['10회 중 상대 코트 안에 떨어진 횟수', '서브 라인 뒤에서 실시한다.'], measure: 'count', unit: '개', levels: 5, male: [8, 6, 4, 2], female: [7, 5, 3, 1] }),
      numTable({ title: '3인 1조 연결 랠리', elements: ['3인 1조로 공을 땅에 떨어뜨리지 않고 연속하여 연결한 횟수', '손으로 공을 건드리면 처음부터 다시 센다.', '2회 시도 중 좋은 기록을 반영한다.'], measure: 'count', unit: '회', levels: 5, male: [15, 11, 7, 3] }),
    ],
    skill: '족구 서브와 연결 기술', context: '3인 1조 랠리',
    achieve: [
      '네트형 스포츠의 수행 원리를 이해하고 서브와 연결 기술을 정확하게 수행하며, 팀원과 호흡을 맞추어 안정적으로 랠리를 이어간다.',
      '네트형 스포츠의 수행 원리를 이해하고 서브와 연결 기술을 수행하며 팀원과 랠리를 이어간다.',
      '네트형 스포츠의 원리를 부분적으로 이해하고 기본 킥으로 서브와 연결을 수행한다.',
      '네트형 스포츠의 원리 이해에 도움이 필요하며 연결 랠리가 자주 끊긴다.',
      '네트형 스포츠의 원리 이해가 부족하여 서브와 연결 수행이 어렵다.',
    ],
    explanation: '공은 족구공 대신 부드러운 연습용 공을 사용하여 다리 부상을 줄인다. 배드민턴 코트에 네트를 낮게(1.0m) 설치하여 실시한다.',
  }),
  plan({
    id: 'd-m2-judo', title: '유도 낙법과 굳히기 기초', level: '중학교', grade: 2, sport: '유도',
    standards: ['9체02-08', '9체02-09', '9체02-26'],
    intent: '안전한 낙법을 익히고 기본 굳히기 기술을 규칙에 맞게 수행하며 상대를 존중하는 태도를 실천할 수 있다.',
    devices: ['태블릿'], apps: ['Kinovea'], digital: '낙법 영상을 촬영하여 턱을 당기는 동작과 팔로 매트를 치는 시점을 확인',
    types: T, evaluators: ['교사평가', '동료평가'], modes: I,
    contents: [
      '후방, 측방, 전방 낙법을 순서대로 수행한다.',
      '곁누르기 기술의 방법을 알고 약속된 상황에서 수행한다.',
      '경기 시작과 끝의 인사 예절을 지키고 상대를 배려하며 안전하게 활동한다.',
    ],
    scoring: [
      rubric('낙법 수행', ['턱을 당기고 팔로 매트 치기', '몸을 둥글게 말아 자연스럽게 구르기', '머리와 목 보호하기'], [
        '턱을 당기고 팔로 매트를 정확하게 치며 몸을 둥글게 말아 세 가지 낙법을 안전하게 수행한다.',
        '두세 가지 낙법을 대체로 정확하게 수행하며 머리와 목을 보호한다.',
        '기본 낙법을 수행하나 매트를 치는 시점이 늦거나 자세가 흐트러진다.',
        '낙법 수행에 교사의 시범과 보조가 필요하다.',
        '낙법 수행이 어렵고 안전에 유의해야 한다.',
      ]),
      rubric('투기 예절과 안전', ['인사 예절 지키기', '상대를 배려하며 약속된 범위에서 수행하기'], [
        '인사 예절을 정확히 지키고 상대의 몸 상태를 살피며 약속된 범위에서 안전하게 수행한다.',
        '인사 예절을 지키고 약속된 범위에서 수행한다.',
        '인사 예절은 지키나 약속된 범위를 넘을 때가 있다.',
        '인사 예절과 약속을 지키는 데 교사의 지도가 필요하다.',
        '예절과 안전 수칙을 지키지 않아 지도가 필요하다.',
      ]),
    ],
    skill: '유도 낙법과 굳히기', context: '약속 대련',
    achieve: [
      '투기형 스포츠의 수행 원리를 이해하고 안전한 낙법과 굳히기 기술을 정확하게 수행하며, 경기 예절과 상대 존중의 태도를 모범적으로 실천한다.',
      '투기형 스포츠의 수행 원리를 이해하고 낙법과 굳히기 기술을 수행하며 경기 예절을 지킨다.',
      '투기형 스포츠의 원리를 부분적으로 이해하고 기본 낙법과 굳히기를 수행한다.',
      '투기형 스포츠의 원리 이해에 도움이 필요하며 낙법 수행이 불안정하다.',
      '투기형 스포츠의 원리 이해가 부족하여 안전한 수행에 어려움이 있다.',
    ],
    explanation: '반드시 체육관 유도 매트 위에서만 실시하고 안전 교육을 먼저 한다. 목이나 어깨에 통증이 있는 학생은 관찰 평가로 대체한다.',
  }),
  plan({
    id: 'd-m2-inline', title: '인라인스케이트 기본 주행과 정지', level: '중학교', grade: 2, sport: '인라인스케이트',
    standards: ['9체02-20', '9체02-21'],
    intent: '보호 장구를 바르게 착용하고 기본 자세를 익혀 안전하게 출발, 주행, 정지를 수행할 수 있다.',
    devices: ['태블릿'], apps: ['훈코치'], digital: '코스 통과 시간을 모션 인식으로 측정하고 1차·2차 기록을 비교',
    types: T, evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '헬멧, 손목·무릎·팔꿈치 보호대를 올바르게 착용하고 기본 자세(무릎 굽히기)를 유지한다.',
      '콘 6개를 지그재그로 주행한 뒤 T자 정지를 수행한다.',
      '주행 중 앞사람과 안전 거리를 유지하고 신호를 지킨다.',
    ],
    scoring: [
      numTable({ title: '지그재그 코스 통과 시간', elements: ['콘 6개를 간격 2m로 설치한다.', '콘을 쓰러뜨리면 1초를 더한다.', '2회 시도 중 좋은 기록을 반영한다.'], measure: 'time', unit: '초', levels: 5, male: [18, 22, 26, 30], female: [20, 24, 28, 32] }),
      rubric('보호 장구 착용과 정지 기술', ['보호 장구를 바르게 착용', 'T자 정지로 안전하게 멈추기', '안전 거리 유지'], [
        '보호 장구를 스스로 바르게 착용하고 T자 정지로 원하는 곳에서 안전하게 멈추며 안전 거리를 유지한다.',
        '보호 장구를 바르게 착용하고 T자 정지로 멈추며 안전 거리를 지킨다.',
        '보호 장구를 착용하고 정지하나 정지 위치가 흔들린다.',
        '장구 착용이나 정지에 교사의 점검이 필요하다.',
        '정지 기술이 부족하여 보조가 필요하다.',
      ]),
    ],
    skill: '인라인스케이트 주행과 정지', context: '체육관 코스',
    achieve: [
      '생활환경형 스포츠의 수행 원리를 이해하고 안정적인 자세로 주행과 정지를 수행하며, 안전 수칙을 스스로 지킨다.',
      '생활환경형 스포츠의 수행 원리를 이해하고 주행과 정지를 수행하며 안전 수칙을 지킨다.',
      '생활환경형 스포츠의 원리를 부분적으로 이해하고 기본 자세로 주행과 정지를 수행한다.',
      '생활환경형 스포츠의 원리 이해에 도움이 필요하며 주행과 정지가 불안정하다.',
      '생활환경형 스포츠의 원리 이해가 부족하고 안전한 활동에 어려움이 있다.',
    ],
    explanation: '학교에 장비가 부족하면 사이즈를 미리 조사하여 대여한다. 평가는 체육관 마룻바닥에서 하고, 평가 전 2차시는 연습과 안전 교육에 충분히 쓴다.',
  }),
  plan({
    id: 'd-m2-cheer', title: '치어리딩 응원 작품 발표', level: '중학교', grade: 2, sport: '치어리딩',
    standards: ['9체03-02', '9체03-03'],
    intent: '치어리딩의 기본 동작과 대형 변화를 활용하여 응원 작품을 창작하고 표현 요소를 고려하여 감상할 수 있다.',
    devices: ['태블릿', '블루투스 스피커'], apps: ['키네마스터', '패들렛'], digital: '작품 영상을 편집하여 패들렛에 올리고 평가 기준표에 따라 서로 감상평을 남기기',
    types: ['실기평가', '프로젝트'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '하이브이, 터치다운, 리버스 등 기본 모션과 점프 동작을 정확하게 익힌다.',
      '32카운트 이상의 응원 동작과 구호를 구성하여 학급 체육대회 응원전 형태로 발표한다.',
      '다른 모둠의 작품을 힘, 정확성, 표정의 기준으로 감상한다.',
    ],
    scoring: [rubric('응원 작품 구성과 발표', ['기본 모션의 정확성', '대형 변화와 구호 구성', '표정과 팀워크', '감상 태도'], [
      '기본 모션을 정확하고 힘 있게 수행하며 대형 변화와 구호가 창의적이고 표정과 팀워크가 뛰어나며 감상 의견이 구체적이다.',
      '기본 모션을 정확하게 수행하고 대형 변화와 구호를 갖추어 발표하며 감상한다.',
      '기본 모션을 수행하나 대형 변화나 구호 구성이 단조롭다.',
      '모션의 정확성이 부족하고 팀워크에 도움이 필요하다.',
      '작품 구성과 발표에 소극적이며 참여가 부족하다.',
    ])],
    skill: '치어리딩의 기본 모션과 대형', context: '응원 작품 발표',
    achieve: [
      '스포츠 표현의 원리를 이해하고 기본 모션과 대형 변화를 정확하고 창의적으로 구성하여 발표하며, 표현 요소를 고려하여 작품을 구체적으로 감상한다.',
      '스포츠 표현의 원리를 이해하고 기본 모션과 대형 변화를 구성하여 발표하며 작품을 감상한다.',
      '스포츠 표현의 원리를 부분적으로 이해하고 기본 모션으로 작품 구성에 참여한다.',
      '스포츠 표현의 원리 이해에 도움이 필요하며 작품 구성과 발표가 미흡하다.',
      '스포츠 표현의 원리 이해가 부족하여 작품 구성과 발표에 어려움이 있다.',
    ],
  }),
  plan({
    id: 'd-m2-paps-analysis', title: '나의 체력 진단 결과 분석과 관리', level: '중학교', grade: 2, sport: '체력 운동',
    standards: ['9체01-03', '9체01-04', '9체01-13'],
    intent: '건강 체력 측정 결과를 분석하여 자신의 약한 부분을 찾고, 알맞은 체력 관리 방법을 실천할 수 있다.',
    devices: ['태블릿', '크롬북'], apps: ['구글 시트'], digital: '측정 결과를 구글 시트에 입력하고 학년 평균과 비교하는 그래프를 만들어 체력 관리 계획에 활용',
    types: ['실기평가', '서술', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '윗몸말아올리기와 앉아윗몸앞으로굽히기를 측정한다.',
      '체력 요소별 측정 결과를 분석하고 가장 약한 요소를 찾는다.',
      '약한 요소를 보완하는 운동을 선택하여 4주 동안 실천한 뒤 변화를 기록한다.',
    ],
    scoring: [
      numTable({ title: '윗몸말아올리기', elements: ['정해진 박자에 맞추어 올라갔다 내려오는 횟수', '박자를 놓치면 측정을 마친다.'], measure: 'count', unit: '회', levels: 5, male: [50, 38, 26, 14], female: [40, 30, 20, 10] }),
      numTable({ title: '앉아윗몸앞으로굽히기', elements: ['2회 측정 중 좋은 기록', '무릎을 펴고 손끝이 닿은 거리를 잰다.'], measure: 'distance', unit: 'cm', levels: 5, male: [12, 8, 4, 1], female: [17, 12, 7, 2] }),
      rubric('체력 관리 계획서', ['측정 결과의 분석', '보완 운동의 선택과 계획', '4주 실천 기록'], [
        '측정 결과를 정확히 분석하여 약한 요소를 찾고, 알맞은 보완 운동 계획을 세워 4주 동안 꾸준히 실천하며 변화를 분석한다.',
        '측정 결과를 분석하여 보완 운동 계획을 세우고 4주 동안 실천하며 변화를 기록한다.',
        '결과를 분석하여 계획을 세우나 실천 기록이 일부 부족하다.',
        '분석이나 계획이 부족하고 실천이 꾸준하지 않다.',
        '계획서 작성과 실천이 거의 이루어지지 않았다.',
      ]),
    ],
    skill: '체력 진단과 관리', context: '자기 주도적 체력 관리',
    achieve: [
      '체력 관리의 의미와 원리를 정확히 이해하고, 자신의 체력을 과학적으로 진단하여 알맞은 방법을 계획하고 꾸준히 실천하며 변화를 분석한다.',
      '체력 관리의 의미와 원리를 이해하고, 자신의 체력을 진단하여 알맞은 방법을 계획하고 실천한다.',
      '체력 관리의 의미를 부분적으로 이해하고, 진단 결과에 따라 기본적인 체력 관리를 실천한다.',
      '체력 관리의 원리 이해에 도움이 필요하며 계획과 실천이 꾸준하지 않다.',
      '체력 관리의 의미 이해가 부족하여 진단과 실천에 어려움이 있다.',
    ],
    explanation: '측정 결과를 다른 학생과 비교하지 않고 자신의 변화를 중심으로 평가한다. 체격이나 건강 상태가 민감한 학생은 측정 결과를 공개하지 않도록 교사만 확인한다.',
  }),
  plan({
    id: 'd-m3-tagrugby', title: '태그 럭비 경기 전략', level: '중학교', grade: 3, sport: '태그 럭비',
    standards: ['9체02-11', '9체02-12', '9체02-26'],
    intent: '뒤로 패스와 공간 침투의 원리를 적용하여 득점 기회를 만들고, 경기 예절을 지키며 정정당당하게 경기할 수 있다.',
    devices: ['태블릿'], apps: ['패들렛'], digital: '경기 영상에서 공격 라인의 간격과 패스 방향을 확인하고 개선할 점을 모둠별로 분석',
    types: ['실기평가', '토의·토론'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '달리면서 옆이나 뒤로 패스를 정확하게 연결한다.',
      '태그 규칙(태그를 당하면 3초 안에 패스)을 지키며 5:5 경기를 한다.',
      '경기 영상과 기록으로 공격 라인의 간격을 분석하고 다음 경기 전략을 세운다.',
    ],
    scoring: [
      numTable({ title: '달리며 뒤로 패스(3인 1조)', elements: ['15m를 달리며 패스를 주고받아 앞으로 나아가는 과제', '10회 중 받는 사람이 제자리에서 받은 횟수'], measure: 'count', unit: '회', levels: 5, male: [8, 6, 4, 2], female: [7, 5, 3, 1] }),
      rubric('경기 전략 수행과 예절', ['패스와 침투로 공간 만들기', '태그 규칙과 정정당당한 경기 태도', '경기 분석과 전략 수정'], [
        '패스와 침투로 공간을 만들어 득점 기회를 이끌고, 규칙을 철저히 지키며 경기 분석을 근거로 전략을 수정한다.',
        '패스와 침투로 득점 기회를 만들며 규칙을 지키고 전략을 수정하는 데 참여한다.',
        '기본 패스와 이동으로 경기에 참여하나 전략 수정이 부족하다.',
        '규칙을 지키는 데 교사의 도움이 필요하며 전략 활용이 어렵다.',
        '경기 참여와 규칙 지키기가 소극적이다.',
      ]),
    ],
    skill: '태그 럭비 패스와 침투', context: '5:5 경기',
    achieve: [
      '영역형 스포츠의 수행 원리를 이해하고 패스와 침투를 정확하게 수행하며, 경기 분석을 바탕으로 전략을 창의적으로 활용하여 정정당당하게 경기한다.',
      '영역형 스포츠의 수행 원리를 이해하고 패스와 침투를 수행하며 전략을 경기에 활용한다.',
      '영역형 스포츠의 원리를 부분적으로 이해하고 기본 패스와 이동으로 경기에 참여한다.',
      '영역형 스포츠의 원리 이해에 도움이 필요하며 경기 중 전략 활용이 어렵다.',
      '영역형 스포츠의 원리 이해가 부족하여 경기 참여와 규칙 지키기가 어렵다.',
    ],
    explanation: '태그 벨트를 학생 수만큼 준비하고 신체 접촉을 줄이기 위해 벨트의 태그만 뽑는 방식으로 진행한다. 운동장 전체를 2개 경기장으로 나누어 쓰고, 경기 후 학생들이 스스로 판정한 사례를 모아 토의한다.',
  }),
  plan({
    id: 'd-m3-basketball-3x3', title: '3대3 농구 경기 수행', level: '중학교', grade: 3, sport: '농구',
    standards: ['9체02-11', '9체02-12', '9체02-26'],
    intent: '공이 없을 때의 움직임과 2대2 공격 전술을 경기에 적용하고, 팀 목표를 위해 협력하며 경기할 수 있다.',
    devices: ['태블릿'], apps: ['구글 시트'], digital: '경기 수행 기록지(패스, 슛, 스크린, 수비)를 구글 시트에 입력하여 개인 참여도를 분석',
    types: T, evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: [
      '하프코트 3대3 경기(7분)를 한다.',
      '스크린 플레이와 컷인 등 공이 없을 때의 움직임을 시도한다.',
      '경기가 끝난 뒤 개인 수행 기록지를 작성하고 다음 경기 계획을 세운다.',
    ],
    scoring: [
      rubric('경기 수행 능력', ['패스·슛·드리블 선택(의사결정)', '패스와 슛의 정확성(기능 수행)', '공이 없을 때의 움직임'], [
        '상황에 맞게 패스·슛·드리블을 선택하며 정확하게 수행하고, 스크린과 컷인으로 득점 기회를 만든다.',
        '대체로 알맞게 선택하며 기능이 안정적이고 공이 없을 때에도 위치를 찾아 움직인다.',
        '기본 기능으로 경기에 참여하나 의사결정이나 움직임이 단순하다.',
        '공이 있을 때 판단이 늦고 공이 없을 때 움직임이 적다.',
        '경기 중 기능 수행과 움직임이 소극적이다.',
      ]),
      numTable({ title: '자유투 성공', elements: ['10회 시도, 연속하여 던진다.', '라인을 밟으면 무효로 한다.'], measure: 'count', unit: '개', levels: 5, male: [6, 5, 3, 2], female: [5, 4, 3, 1] }),
    ],
    skill: '농구 3대3 경기 수행', context: '3대3 경기',
    achieve: [
      '영역형 스포츠의 수행 원리를 이해하고 상황에 맞는 기능을 선택하여 정확하게 수행하며, 공이 없을 때에도 전술적 움직임으로 팀 득점에 기여한다.',
      '영역형 스포츠의 수행 원리를 이해하고 상황에 알맞은 기능을 수행하며 팀 전술에 참여한다.',
      '영역형 스포츠의 원리를 부분적으로 이해하고 기본 기능으로 경기에 참여한다.',
      '영역형 스포츠의 원리 이해에 도움이 필요하며 경기 중 판단이 늦다.',
      '영역형 스포츠의 원리 이해가 부족하여 경기 참여가 어렵다.',
    ],
    explanation: '체육관 농구 골대 6개를 활용해 6팀이 동시에 경기하고, 심판은 대기 팀이 맡는다. 교사는 경기 영상을 한 팀씩 돌아가며 촬영하고, 기록지는 경기 종료 후 5분 안에 작성한다.',
  }),
  plan({
    id: 'd-m3-talchum', title: '탈춤 기본 춤사위 표현', level: '중학교', grade: 3, sport: '탈춤',
    standards: ['9체03-05', '9체03-06'],
    intent: '탈춤의 기본 춤사위와 장단을 익히고 모둠별로 한 마당을 구성하여 표현할 수 있다.',
    devices: ['태블릿', '블루투스 스피커'], apps: ['구글 클래스룸'], digital: '모둠 연습 영상을 올리고 장단과 춤사위의 어울림에 대한 의견을 서로 남기기',
    types: ['실기평가', '프로젝트'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '덩덕쿵 장단에 맞추어 어깨춤, 팔 뿌림, 앉았다 일어서기 등 기본 춤사위를 수행한다.',
      '탈춤 한 마당(양반과 말뚝이 등)의 인물과 장면을 구성하여 발표한다.',
      '전통 표현의 특징(해학, 풍자)을 고려하여 다른 모둠의 작품을 감상한다.',
    ],
    scoring: [rubric('탈춤 춤사위와 장면 표현', ['장단에 맞는 기본 춤사위', '인물의 특징과 해학 표현', '모둠 장면 구성과 감상'], [
      '장단에 맞추어 기본 춤사위를 정확하게 수행하며 인물의 특징과 해학을 살려 표현하고, 전통 표현의 특징을 근거로 감상한다.',
      '장단에 맞추어 춤사위를 수행하며 인물의 특징을 표현하고 모둠 작품을 구성한다.',
      '기본 춤사위를 수행하나 장단이나 인물 표현이 부분적이다.',
      '장단과 춤사위를 맞추는 데 교사의 도움이 필요하다.',
      '춤사위와 장면 표현에 소극적으로 참여한다.',
    ])],
    skill: '탈춤의 기본 춤사위와 장단', context: '모둠 한 마당 발표',
    achieve: [
      '전통 표현의 원리를 이해하고 장단에 맞는 춤사위로 인물의 특징과 해학을 살려 표현하며, 전통 표현의 특징을 근거로 작품을 감상한다.',
      '전통 표현의 원리를 이해하고 장단에 맞게 춤사위를 수행하며 모둠 작품을 구성하고 감상한다.',
      '전통 표현의 원리를 부분적으로 이해하고 기본 춤사위로 작품에 참여한다.',
      '전통 표현의 원리 이해에 도움이 필요하며 장단과 춤사위를 맞추기 어렵다.',
      '전통 표현의 원리 이해가 부족하여 작품 구성에 어려움이 있다.',
    ],
    explanation: '탈은 학교에서 보유한 종이탈이나 직접 만든 가면을 사용한다. 국악 장단은 음원으로 제공하고, 지역 문화원이나 국악 강사와 연계하면 더 풍부하게 수업할 수 있다.',
  }),
  plan({
    id: 'd-m3-prescription', title: '나의 운동 처방전 만들기', level: '중학교', grade: 3, sport: '체력 운동',
    standards: ['9체01-04', '9체01-05', '9체01-06', '9체01-13'],
    intent: '체력 진단 결과에 맞는 운동 처방(FITT)을 세우고, 4주 동안 안전하게 실천하여 변화를 분석할 수 있다.',
    devices: ['스마트워치(심박계)', '크롬북'], apps: ['구글 시트', '캔바'], digital: '운동 중 심박수를 확인하여 강도를 조절하고, 운동 처방전을 캔바로 정리하여 발표',
    types: ['프로젝트', '포트폴리오'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: I,
    contents: [
      '체력 진단 결과를 바탕으로 빈도, 강도, 시간, 종류(FITT)를 정하여 4주 운동 처방전을 작성한다.',
      '운동 처방을 실천하며 운동 전후의 심박수와 느낌을 기록한다.',
      '처방 전후의 체력 변화를 비교하고, 수정할 점을 정리하여 발표한다.',
    ],
    scoring: [
      rubric('운동 처방전', ['체력 진단 결과와 처방의 연결', 'FITT 원리의 적용', '안전 수칙 고려'], [
        '진단 결과에 근거하여 FITT 원리를 정확히 적용하고, 안전 수칙을 포함한 구체적인 처방전을 작성한다.',
        '진단 결과에 맞게 FITT 원리를 적용하여 처방전을 작성하며 안전 수칙을 고려한다.',
        '처방전을 작성하나 진단 결과와의 연결이나 일부 요소가 부족하다.',
        'FITT 요소가 빠져 있고 안전 수칙 고려가 부족하다.',
        '처방전 작성이 미흡하다.',
      ]),
      numTable({ title: '4주 동안 운동 실천 횟수', elements: ['처방전에 정한 운동을 실천하고 일지에 기록한 횟수', '기록이 없는 날은 인정하지 않는다.'], measure: 'count', unit: '회', levels: 5, male: [12, 10, 8, 6] }),
    ],
    skill: '운동 처방 수립과 실천', context: '자기 주도적 운동 실천',
    achieve: [
      '운동 처방의 원리를 정확히 이해하고 자신의 신체 조건에 맞는 처방전을 수립하여 안전하게 꾸준히 실천하며, 결과를 분석하여 처방을 개선한다.',
      '운동 처방의 원리를 이해하고 자신의 신체 조건에 맞는 처방전을 수립하여 안전하게 실천한다.',
      '운동 처방의 원리를 부분적으로 이해하고 처방전을 수립하여 부분적으로 실천한다.',
      '운동 처방의 원리 이해에 도움이 필요하며 처방전 수립과 실천이 미흡하다.',
      '운동 처방의 원리 이해가 부족하여 처방전 수립과 실천에 어려움이 있다.',
    ],
    explanation: '심박계는 학교 보유 수량이 한정되어 있으므로 모둠별로 돌려 사용하며, 심박계가 없는 학생은 목 맥박을 직접 재어 기록한다. 학교 밖 운동은 보호자 확인 서명으로 대체한다.',
  }),
  plan({
    id: 'd-m3-social-health', title: '함께하는 사회적 건강 활동', level: '중학교', grade: 3, sport: '건강 활동',
    standards: ['9체01-11', '9체01-12', '9체01-14'],
    intent: '사회적 건강의 의미를 이해하고, 배려와 협력을 바탕으로 학급 건강 활동을 기획하고 실천할 수 있다.',
    devices: ['태블릿'], apps: ['구글 설문지', '패들렛'], digital: '활동 후 참여 소감을 구글 설문지로 모으고, 결과를 패들렛에 정리하여 발표',
    types: ['프로젝트', '토의·토론'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '학급 친구들이 함께할 수 있는 건강 활동(협동 게임, 점심시간 걷기, 응원 릴레이 등)을 모둠별로 기획한다.',
      '1주일 동안 학급에서 활동을 실천하고 참여 소감을 설문으로 모은다.',
      '결과를 바탕으로 사회적 건강에 도움이 된 점과 개선할 점을 발표한다.',
    ],
    scoring: [
      rubric('활동 기획과 실천', ['사회적 건강 활동의 목적 설정', '모두가 참여할 수 있는 활동 구성', '실천 과정과 결과 분석'], [
        '사회적 건강의 목적을 분명히 세우고 모두가 참여할 수 있는 활동을 기획하여 실천하며, 설문 결과를 분석하여 개선안을 제시한다.',
        '활동의 목적을 세우고 참여 가능한 활동을 기획·실천하며 결과를 분석한다.',
        '활동을 기획하여 실천하나 결과 분석이 부족하다.',
        '활동의 목적이나 참여 방법이 구체적이지 않다.',
        '활동 기획과 실천이 미흡하다.',
      ]),
      rubric('협력과 배려', ['모둠원의 의견 존중', '역할을 나누어 책임 다하기'], [
        '모둠원의 의견을 경청하고 역할을 책임감 있게 수행하며 소외된 친구를 배려한다.',
        '모둠원의 의견을 존중하며 맡은 역할을 수행한다.',
        '맡은 역할은 수행하나 협력 과정에서 소극적일 때가 있다.',
        '모둠 활동에 참여하는 데 교사의 지도가 필요하다.',
        '모둠 활동에 참여하지 않거나 협력이 어렵다.',
      ]),
    ],
    skill: '사회적 건강 활동', context: '학급 활동 기획과 실천',
    achieve: [
      '사회적 건강의 의미와 활동의 특성을 정확히 분석하고, 모두가 참여하는 건강 활동을 주도적으로 기획·실천하며 배려와 협력의 가치를 구체적으로 설명한다.',
      '사회적 건강의 의미와 활동의 특성을 이해하고, 건강 활동을 기획하여 실천하며 협력한다.',
      '사회적 건강의 의미를 부분적으로 이해하고, 모둠 활동에 참여하여 건강 활동을 실천한다.',
      '사회적 건강의 의미 이해에 도움이 필요하며 활동 기획과 실천이 미흡하다.',
      '사회적 건강의 의미 이해가 부족하여 활동 기획과 실천에 어려움이 있다.',
    ],
    explanation: '활동 선택에서 신체 능력의 차이가 큰 학생이 소외되지 않도록 규칙을 함께 정한다. 소감 설문은 이름을 쓰지 않고 입력하게 하여 솔직한 의견을 모은다.',
  }),
  plan({
    id: 'd-m3-ssireum', title: '씨름 기본 기술과 경기 예절', level: '중학교', grade: 3, sport: '씨름',
    standards: ['9체02-08', '9체02-09', '9체02-26'],
    intent: '샅바 잡기와 기본 기술(안다리, 배지기)의 원리를 이해하고 안전하게 경기하며 상대를 존중하는 태도를 실천할 수 있다.',
    devices: ['태블릿'], apps: ['Kinovea'], digital: '기술 영상을 촬영하여 중심을 낮추는 동작과 상대의 균형을 무너뜨리는 순간 확인',
    types: T, evaluators: ['교사평가', '동료평가'], modes: I,
    contents: [
      '샅바를 잡고 중심을 낮추는 기본 자세를 유지한다.',
      '안다리 걸기를 약속 대련으로 수행한다.',
      '3판 2선승제 학급 대회에서 규칙과 경기 예절을 지키며 경기한다.',
    ],
    scoring: [
      rubric('씨름 기본 기술 수행', ['샅바 잡기와 중심 낮추기', '안다리 걸기의 정확성', '안전한 쓰러뜨리기와 일어나기'], [
        '샅바를 바르게 잡고 중심을 낮춰 안다리 걸기를 정확하게 수행하며 상대가 안전하게 넘어지도록 조절한다.',
        '샅바를 바르게 잡고 안다리 걸기를 수행하며 안전하게 경기한다.',
        '기본 자세와 기술을 수행하나 중심이 높거나 힘 조절이 부족하다.',
        '기술 수행에 교사의 시범과 보조가 필요하다.',
        '기본 자세와 기술 수행이 어렵다.',
      ]),
      rubric('경기 예절과 안전', ['시작과 끝 인사 예절', '판정에 승복하기', '상대의 안전 배려'], [
        '인사와 판정 승복 등 경기 예절을 모범적으로 지키며 상대의 안전을 적극적으로 살핀다.',
        '경기 예절을 지키고 상대의 안전을 배려한다.',
        '경기 예절은 지키나 힘 조절에서 상대를 배려하지 못할 때가 있다.',
        '경기 예절과 안전 수칙을 지키는 데 교사의 지도가 필요하다.',
        '경기 예절과 안전 수칙을 지키지 않아 지도가 필요하다.',
      ]),
    ],
    skill: '씨름 기본 기술과 예절', context: '학급 씨름 대회',
    achieve: [
      '투기형 스포츠의 수행 원리를 이해하고 씨름 기본 기술을 정확하게 수행하며, 안전과 경기 예절을 모범적으로 실천한다.',
      '투기형 스포츠의 수행 원리를 이해하고 씨름 기본 기술을 수행하며 안전과 경기 예절을 지킨다.',
      '투기형 스포츠의 원리를 부분적으로 이해하고 기본 기술을 수행하며 경기에 참여한다.',
      '투기형 스포츠의 원리 이해에 도움이 필요하며 기술 수행이 불안정하다.',
      '투기형 스포츠의 원리 이해가 부족하여 안전한 경기에 어려움이 있다.',
    ],
    explanation: '체육관 씨름 매트 또는 유도 매트에서만 실시하고, 체격 차이가 큰 학생은 체급을 맞추어 짝을 정한다. 샅바는 개인 위생을 위해 학생별로 지급하거나 사용 후 소독한다.',
  }),
  // 고등학교
  plan({
    id: 'd-h1-health-lifecycle', title: '생애주기별 건강 관리 계획', level: '고등학교', grade: 1, course: '체육1', sport: '건강 관리',
    standards: ['12체육1-01-01', '12체육1-01-02'],
    intent: '신체활동이 건강에 미치는 영향을 이해하고, 생애주기별 건강 관리 방법에 따라 자신의 건강 관리 계획을 세워 실천할 수 있다.',
    devices: ['크롬북'], apps: ['구글 슬라이드', '구글 시트'], digital: '신체활동 관련 자료를 조사하여 슬라이드로 정리하고, 2주 동안의 신체활동량을 구글 시트에 기록',
    types: ['프로젝트', '서술'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '신체활동이 심폐 기능, 근골격계, 정신 건강에 미치는 효과를 신뢰할 수 있는 자료로 조사하여 정리한다.',
      '청소년기와 성인기의 건강 관리 방법을 비교하여 자신의 생애주기별 건강 관리 계획을 세운다.',
      '2주 동안 계획의 일부를 실천하고 자기 성찰 보고서를 작성하여 발표한다.',
    ],
    scoring: [
      rubric('건강 관리 계획서와 발표', ['자료 조사의 정확성과 출처 표기', '생애주기별 건강 관리 방법의 이해', '실천 가능한 계획 수립'], [
        '신뢰할 수 있는 자료를 근거로 신체활동의 효과를 정확히 설명하고, 생애주기별 특징을 반영하여 실천 가능한 계획을 구체적으로 세운다.',
        '자료를 활용하여 신체활동의 효과를 설명하고 생애주기별 건강 관리 계획을 세운다.',
        '신체활동의 효과와 생애주기별 특징을 부분적으로 설명하며 계획이 일반적이다.',
      ]),
      rubric('실천 성찰', ['2주 실천 기록', '실천 과정의 성찰과 개선'], [
        '2주 동안 꾸준히 실천하고 기록하며, 실천 결과를 분석하여 구체적인 개선 방안을 제시한다.',
        '실천 기록이 있고 성찰 내용이 있으나 개선 방안이 일반적이다.',
        '실천 기록이나 성찰이 부족하다.',
      ]),
    ],
    skill: '신체활동과 건강 관리', context: '생애주기별 건강 관리 계획',
    achieve: [
      '신체활동이 건강에 영향을 미치는 기전과 효과를 정확히 이해하고, 생애주기별 특성을 반영한 건강 관리 계획을 체계적으로 세워 실천하며 성찰한다.',
      '신체활동이 건강에 영향을 미치는 효과를 이해하고, 생애주기별 건강 관리 계획을 세워 실천한다.',
      '신체활동의 효과를 부분적으로 이해하고, 건강 관리 계획 수립과 실천에 도움이 필요하다.',
    ],
    explanation: '스마트폰 건강 앱의 걸음 수와 운동 시간 기록을 캡처하여 증빙으로 제출할 수 있다. 개인 건강 정보는 점수화하지 않으며, 신체 활동이 어려운 학생은 대체 활동으로 평가한다.',
  }),
  plan({
    id: 'd-h1-orienteering', title: '오리엔티어링 코스 설계와 경기', level: '고등학교', grade: 1, course: '체육1', sport: '오리엔티어링',
    standards: ['12체육1-03-01', '12체육1-03-02', '12체육1-03-03'],
    intent: '지도와 나침반을 활용하는 원리를 분석하고, 환경에 알맞은 코스 전략을 세워 안전하게 경기에 참여할 수 있다.',
    devices: ['스마트폰', '나침반'], apps: ['구글 지도'], digital: '이동 경로 기록을 지도 위에 겹쳐 경로 선택의 효율을 분석',
    types: ['실기평가', '서술'], evaluators: ['교사평가', '자기평가'], modes: ['모둠별 수행'],
    contents: [
      '학교와 주변 지도를 보고 8개 지점을 포함하는 오리엔티어링 코스를 모둠별로 설계한다.',
      '다른 모둠이 설계한 코스를 완주하고, 경로 선택 전략과 소요 시간을 분석한다.',
      '자연환경을 해치지 않고 안전 수칙을 지키며 활동한다.',
    ],
    scoring: [
      numTable({ title: '코스 완주 시간', elements: ['8개 지점의 통과 확인 기록을 모두 확인한다.', '지점 누락 시 3분을 더한다.', '모둠 모두가 함께 완주해야 기록으로 인정한다.'], measure: 'time', unit: '분', levels: 3, male: [30, 40] }),
      rubric('코스 설계와 경로 분석', ['지도 기호와 등고선을 읽고 코스 설계', '경로 선택의 근거', '안전과 환경 배려'], [
        '지도 기호와 거리를 정확히 활용하여 안전하고 흥미로운 코스를 설계하고, 경로 선택의 근거를 분석 자료로 설명한다.',
        '지도를 활용하여 알맞은 코스를 설계하고 경로 선택의 이유를 설명한다.',
        '코스를 설계하나 지도 활용이나 경로 분석이 부분적이다.',
      ]),
    ],
    skill: '오리엔티어링의 지도 활용과 코스 전략', context: '학교 주변 코스',
    achieve: [
      '생태형 스포츠의 문화와 경기 방법을 이해하고, 지도를 활용하여 코스를 정확히 설계하며 경기 상황에 맞게 전략을 응용하여 안전하게 완주한다.',
      '생태형 스포츠의 경기 방법을 이해하고 지도를 활용하여 코스를 설계하고 안전하게 완주한다.',
      '생태형 스포츠의 경기 방법을 부분적으로 이해하고, 지도 활용과 코스 설계에 도움이 필요하다.',
    ],
    explanation: '평가 구역은 학교 담장 안과 인접 공원으로 한정하고, 모둠마다 교사나 보조 인력이 비상 연락 체계를 유지한다. 우천 시에는 코스를 실내(체육관 평면도)로 바꾸어 설계 평가만 진행한다.',
  }),
  plan({
    id: 'd-h2-fitness-plan', title: '종합 체력 분석과 증진 계획', level: '고등학교', grade: 2, course: '체육2', sport: '체력 운동',
    standards: ['12체육2-01-01', '12체육2-01-02', '12체육2-01-03'],
    intent: '체력 요소를 과학적으로 분석하고, 안전을 고려한 체력 증진 운동을 계획하여 실천할 수 있다.',
    devices: ['스마트워치(심박계)', '크롬북'], apps: ['구글 시트'], digital: '운동 중 심박수 구간을 확인하여 강도를 조절하고, 체력 요소별 측정 결과를 시트로 비교',
    types: ['실기평가', '포트폴리오'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '근력, 근지구력, 심폐지구력, 유연성, 순발력을 측정하고 결과를 분석한다.',
      '준비운동, 보조자, 운동 강도 조절 등 안전 점검을 포함하여 6주 체력 증진 계획을 세운다.',
      '계획 실천 전후의 체력 변화를 비교하여 보고서를 작성한다.',
    ],
    scoring: [
      numTable({ title: '1분 팔굽혀펴기', elements: ['바른 자세(몸을 일직선으로 유지)로 수행한 횟수', '자세가 흐트러지면 해당 횟수는 세지 않는다.', '여학생은 무릎 대고 하는 방식을 선택할 수 있다.'], measure: 'count', unit: '회', levels: 3, male: [40, 25], female: [30, 18] }),
      rubric('체력 증진 계획서와 안전 관리', ['체력 요소 분석의 정확성', '안전 점검이 포함된 계획', '6주 실천과 변화 분석'], [
        '체력 요소를 과학적으로 분석하여 알맞은 증진 계획을 세우고, 안전 점검을 포함하며 6주 실천 결과를 분석하여 계획을 수정한다.',
        '체력 요소를 분석하여 증진 계획을 세우고 안전 점검을 고려하며 6주 동안 실천한다.',
        '체력 분석과 계획이 부분적이며 안전 점검이나 실천 기록이 부족하다.',
      ]),
    ],
    skill: '체력 요소 분석과 증진 운동', context: '자기 주도적 체력 증진',
    achieve: [
      '체력 증진의 과학적 원리를 정확히 이해하고 체력을 분석하여 안전을 고려한 계획을 수립하며, 꾸준히 실천하고 결과에 따라 계획을 개선한다.',
      '체력 증진의 원리를 이해하고 체력을 분석하여 안전을 고려한 계획을 수립하고 실천한다.',
      '체력 증진의 원리를 부분적으로 이해하고, 계획 수립과 실천에 도움이 필요하다.',
    ],
  }),
  plan({
    id: 'd-h2-sprint-start', title: '단거리 크라우칭 스타트 분석', level: '고등학교', grade: 2, course: '체육2', sport: '육상(단거리)',
    standards: ['12체육2-02-02', '12체육2-02-03'],
    intent: '크라우칭 스타트의 과학적 원리를 분석하고, 기록 향상을 위한 전략을 경기에 응용할 수 있다.',
    devices: ['태블릿', '광센서 타이머'], apps: ['Kinovea'], digital: '출발 신호 후 몸이 일어나는 각도와 반응 시간을 영상으로 분석',
    types: ['실기평가', '서술'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '스타팅 블록의 앞뒤 간격과 무릎 각도를 점검한 뒤 30m 스타트 기록을 측정한다.',
      '출발 반응 시간과 가속 구간의 몸의 각도를 영상으로 분석하여 고칠 점을 서술한다.',
      '고친 점을 적용하여 2차 측정을 하고 기록 변화를 설명한다.',
    ],
    scoring: [
      numTable({ title: '30m 스타트 기록', elements: ['출발 신호부터 30m 통과까지의 시간', '2회 시도 중 좋은 기록을 반영한다.', '부정 출발은 1회 경고, 2회 시 무효로 한다.'], measure: 'time', unit: '초', levels: 3, male: [4.6, 5.2], female: [5.4, 6.0] }),
      rubric('스타트 동작 분석 보고서', ['영상에서 분석한 결과', '과학적 원리에 근거한 개선 방안', '개선 후 결과 설명'], [
        '영상 분석 결과를 정확히 제시하고, 역학적 원리를 근거로 개선 방안을 세워 적용하며 개선 효과를 구체적으로 설명한다.',
        '영상 분석 결과를 바탕으로 개선 방안을 세워 적용하고 결과를 설명한다.',
        '분석과 개선 방안이 일반적이며 근거나 결과 설명이 부족하다.',
      ]),
    ],
    skill: '단거리 스타트의 과학적 원리', context: '기록 측정 상황',
    achieve: [
      '기술형 스포츠의 경기 기능을 과학적 원리에 따라 정확하게 분석하고, 개선 방안을 경기 상황에 응용하여 기록을 뚜렷하게 향상한다.',
      '기술형 스포츠의 경기 기능을 과학적 원리에 따라 분석하고 개선 방안을 응용하여 기록을 향상한다.',
      '기술형 스포츠의 경기 기능을 부분적으로 분석하고, 개선 방안 수립에 도움이 필요하다.',
    ],
    explanation: '트랙 옆 10m 지점에 삼각대를 설치하여 측면에서 촬영한다. 학생이 직접 영상을 보면서 몸의 각도를 확인하도록 기준 각도(앞무릎 90°, 뒷무릎 120° 안팎)를 안내한다.',
  }),
  plan({
    id: 'd-h2-futsal', title: '풋살 경기 전략과 역할 수행', level: '고등학교', grade: 2, course: '스포츠 생활1', sport: '풋살',
    standards: ['12스생1-01-02', '12스생1-01-03'],
    intent: '경기 기능을 과학적으로 분석하여 발전시키고, 포지션별 역할과 세트 플레이 전략을 창의적으로 구성하여 경기에 적용할 수 있다.',
    devices: ['태블릿'], apps: ['구글 시트', '패들렛'], digital: '경기 기록(패스 성공률, 슈팅 수)을 구글 시트에 정리하고, 세트 플레이 영상을 패들렛에 올려 피드백',
    types: ['실기평가', '프로젝트'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '4:4 풋살 리그전에서 포지션별 역할(골키퍼, 수비, 공격)을 수행한다.',
      '킥인과 코너킥 상황의 세트 플레이를 설계하고 경기에서 적용한다.',
      '리그전 기록을 분석하여 팀의 강점과 약점을 정리하고 다음 경기 전략을 수정한다.',
    ],
    scoring: [
      numTable({ title: '인사이드 패스 정확도', elements: ['5m 거리, 폭 1m 게이트에 10회 시도', '게이트를 통과한 횟수'], measure: 'count', unit: '회', levels: 3, male: [8, 5], female: [7, 4] }),
      rubric('세트 플레이 설계와 경기 적용', ['포지션별 역할 수행', '세트 플레이의 창의성', '기록 분석과 전략 수정'], [
        '포지션별 역할을 주도적으로 수행하고 창의적인 세트 플레이를 설계하여 적용하며, 기록 분석으로 전략을 수정하여 성과를 높인다.',
        '포지션별 역할을 수행하며 세트 플레이를 경기에 적용하고 전략 수정에 참여한다.',
        '역할 수행과 세트 플레이 적용이 부분적이며 분석에 도움이 필요하다.',
      ]),
    ],
    skill: '풋살 경기 기능과 전략', context: '4:4 리그전',
    achieve: [
      '영역형 스포츠에 필요한 체력과 경기 기능을 과학적으로 분석하여 발전시키고, 경기 전략을 창의적으로 구성하여 팀의 경기력을 높인다.',
      '영역형 스포츠의 경기 기능을 분석하여 발전시키고 경기 전략을 구성하여 경기에 적용한다.',
      '영역형 스포츠의 경기 기능을 부분적으로 분석하고, 경기 전략 구성에 도움이 필요하다.',
    ],
    explanation: '체육관 또는 강당 바닥에서 실시하고 풋살 전용 공(사이즈 4)을 사용한다. 학급 20명이면 팀 5개를 구성하여 4팀이 경기하는 동안 1팀은 기록과 심판을 맡는다.',
  }),
  plan({
    id: 'd-h2-badminton-doubles', title: '배드민턴 복식 전술', level: '고등학교', grade: 2, course: '스포츠 생활2', sport: '배드민턴',
    standards: ['12스생2-01-02', '12스생2-01-03'],
    intent: '복식 경기의 기능을 분석하여 보완하고, 전위·후위 로테이션 전술을 상황에 맞게 구사할 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['Kinovea', '구글 시트'], digital: '스매시와 드라이브 동작을 영상으로 분석하고, 복식 경기의 득실점 원인을 시트로 정리',
    types: ['실기평가', '토의·토론'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: [
      '숏 서브와 드라이브, 스매시를 연결하는 기능 과제를 수행한다.',
      '복식 리그전(15점 1게임)에서 전위와 후위의 로테이션 전술을 적용한다.',
      '득실점 기록을 분석하여 파트너와 전술 토의를 하고 다음 경기에 반영한다.',
    ],
    scoring: [
      numTable({ title: '스매시 목표 구역 성공', elements: ['토스된 셔틀콕을 스매시로 상대 코트 앞쪽 목표 구역에 보낸다.', '10회 중 목표 구역에 떨어진 횟수'], measure: 'count', unit: '회', levels: 3, male: [7, 4], female: [6, 3] }),
      rubric('복식 전술 수행과 분석', ['전위·후위 로테이션', '파트너와의 소통', '득실점 원인 분석'], [
        '공격과 수비 상황에 맞게 로테이션하고 파트너와 적극적으로 소통하며, 득실점 원인을 정확히 분석하여 전술을 개선한다.',
        '로테이션을 대체로 알맞게 수행하며 파트너와 소통하고 득실점을 분석한다.',
        '복식 규칙과 로테이션을 이해하나 수행이 불안정하고 분석이 부족하다.',
      ]),
    ],
    skill: '배드민턴 복식 기능과 전술', context: '복식 리그전',
    achieve: [
      '네트형 스포츠에 필요한 체력을 강화하고 경기 기능을 과학적으로 분석하여 발전시키며, 복식 전술을 창의적으로 발전시켜 경기에서 활용한다.',
      '네트형 스포츠의 경기 기능을 분석하여 발전시키고 복식 전술을 경기에서 활용한다.',
      '네트형 스포츠의 경기 기능을 부분적으로 분석하고, 복식 전술 활용에 도움이 필요하다.',
    ],
  }),
  plan({
    id: 'd-h3-sports-day', title: '학급 스포츠 리그 기획과 운영', level: '고등학교', grade: 3, course: '스포츠 문화', sport: '스포츠 대회 운영',
    standards: ['12스문02-01', '12스문02-02'],
    intent: '스포츠 경기 문화의 구성 체계에 따라 학급 스포츠 리그를 기획하고 운영하며, 다양한 역할에 참여할 수 있다.',
    devices: ['크롬북'], apps: ['구글 시트', '캔바'], digital: '대회 일정표와 대진표를 구글 시트로 만들고, 홍보 포스터를 캔바로 제작',
    types: ['프로젝트', '포트폴리오'], evaluators: ['교사평가', '자기평가', '동료평가'], modes: ['모둠별 수행'],
    contents: [
      '대회 종목, 규칙, 일정, 심판과 기록 담당 등 역할을 정하여 학급 스포츠 리그 요강을 작성한다.',
      '대진표를 만들고 대회를 운영하며 심판, 기록, 진행, 홍보 중 한 가지 역할을 맡는다.',
      '대회가 끝난 뒤 평가회를 열어 잘된 점과 개선할 점을 정리한다.',
    ],
    scoring: [
      rubric('대회 기획서와 운영', ['대회 요강과 규칙의 구체성', '일정과 대진표의 합리성', '운영 과정의 문제 해결'], [
        '대회 요강과 규칙을 구체적이고 공정하게 작성하고 합리적인 일정을 세워, 운영 중 발생한 문제를 창의적으로 해결한다.',
        '대회 요강과 일정, 대진표를 작성하여 운영하고 문제 상황에 대처한다.',
        '대회 요강과 일정이 부분적이며 운영 과정에서 도움이 필요하다.',
      ]),
      rubric('역할 수행과 협력', ['맡은 역할의 책임 수행', '다른 역할 담당자와의 협력', '평가회 참여'], [
        '맡은 역할을 책임감 있게 수행하며 다른 역할 담당자와 적극적으로 협력하고 평가회에서 개선 의견을 제시한다.',
        '맡은 역할을 수행하며 협력하고 평가회에 참여한다.',
        '역할 수행이 부분적이며 협력이나 평가회 참여에 도움이 필요하다.',
      ]),
    ],
    skill: '스포츠 경기 문화 기획과 운영', context: '학급 스포츠 리그',
    achieve: [
      '스포츠 경기 문화의 구성 체계와 방법을 정확히 이해하고, 대회를 공정하게 기획·운영하며 다양한 역할에서 책임감 있게 협력하고 진로와 연계하여 성찰한다.',
      '스포츠 경기 문화의 구성 체계를 이해하고, 대회를 기획·운영하며 맡은 역할을 수행한다.',
      '스포츠 경기 문화의 구성 체계를 부분적으로 이해하고, 대회 기획과 운영에 도움이 필요하다.',
    ],
    explanation: '점심시간과 방과 후를 활용하여 2주에 걸쳐 리그를 운영한다. 학교 체육관 사용 계획은 체육부와 사전에 협의하며, 모든 학생이 경기 선수뿐만 아니라 운영 역할도 맡도록 한다.',
  }),
  plan({
    id: 'd-h3-freethrow-biomech', title: '농구 자유투의 역학적 분석', level: '고등학교', grade: 3, course: '스포츠 과학', sport: '농구',
    standards: ['12스과02-01', '12스과02-02'],
    intent: '투사 운동의 역학 원리(투사 각도, 투사 속도, 회전)를 자유투에 적용하여 슈팅 동작을 분석하고 개선할 수 있다.',
    devices: ['태블릿', '삼각대'], apps: ['Kinovea', '구글 시트'], digital: '자유투 동작을 촬영하여 공이 손을 떠나는 각도와 궤적을 분석하고, 개선 전후 성공률을 시트로 비교',
    types: ['프로젝트', '실기평가'], evaluators: ['교사평가', '자기평가'], modes: I,
    contents: [
      '자유투 동작을 촬영하여 릴리스 각도와 공의 궤적을 분석한다.',
      '투사 각도와 속도를 조절하여 동작을 개선하고, 개선 전후 10회씩 자유투 성공률을 비교한다.',
      '역학적 원리를 근거로 한 분석 보고서를 작성한다.',
    ],
    scoring: [
      numTable({ title: '개선 후 자유투 성공', elements: ['개선한 동작으로 10회 시도', '라인을 밟으면 무효로 한다.'], measure: 'count', unit: '개', levels: 3, male: [7, 4], female: [6, 3] }),
      rubric('역학 분석 보고서', ['영상 자료의 분석', '투사 운동 원리의 적용', '개선 전후 비교와 해석'], [
        '영상 자료로 릴리스 각도와 궤적을 정확히 분석하고, 투사 운동 원리를 근거로 개선 방안을 세워 개선 전후의 결과를 논리적으로 해석한다.',
        '영상 분석과 투사 운동 원리를 적용하여 개선하고 전후 결과를 비교한다.',
        '분석과 원리 적용이 부분적이며 결과 해석이 부족하다.',
      ]),
    ],
    skill: '투사 운동의 역학적 원리', context: '자유투 동작 분석',
    achieve: [
      '스포츠와 자연과학의 관계를 이해하고, 역학 이론을 자유투에 정확히 적용하여 동작을 분석·개선하며 과학적 안목으로 결과를 해석한다.',
      '역학 이론을 자유투에 적용하여 동작을 분석하고 개선하며 결과를 설명한다.',
      '역학 이론을 부분적으로 적용하며, 동작 분석과 개선에 도움이 필요하다.',
    ],
    explanation: '스마트폰 촬영 영상으로도 분석할 수 있으며, 슬로모션 기능으로 공이 손을 떠나는 순간을 찾는다. 이론 학습 2차시, 측정과 분석 2차시, 보고서 발표 1차시로 운영한다.',
  }),
  plan({
    id: 'd-h3-injury-care', title: '운동 손상 예방과 응급처치', level: '고등학교', grade: 3, course: '운동과 건강', sport: '운동 손상 관리',
    standards: ['12운건02-02'],
    intent: '운동 손상의 원인과 기전을 이해하고, 상황에 맞는 응급처치와 재활 운동을 수행할 수 있다.',
    devices: ['태블릿'], apps: ['구글 설문지'], digital: '응급처치 단계별 체크리스트를 설문지로 입력하여 동료 평가에 활용',
    types: ['실기평가', '서술'], evaluators: ['교사평가', '동료평가'], modes: ['모둠별 수행', '개인별 수행'],
    contents: [
      '발목 염좌 상황에서 RICE(휴식, 냉찜질, 압박, 거상) 응급처치를 순서대로 수행한다.',
      '압박붕대로 발목을 감고, 테이핑을 적용한다.',
      '자신이 선택한 운동 손상 한 가지에 대해 원인, 예방법, 재활 운동 계획을 정리하여 발표한다.',
    ],
    scoring: [
      rubric('응급처치 수행', ['상황 파악과 안전 확보', 'RICE 단계별 수행의 정확성', '압박붕대·테이핑의 적용'], [
        '손상 상황을 정확히 파악하여 안전을 확보하고, RICE 처치를 순서에 맞게 정확하게 수행하며 붕대와 테이핑을 알맞게 적용한다.',
        '손상 상황을 파악하여 RICE 처치를 수행하고 붕대와 테이핑을 적용한다.',
        'RICE 처치의 일부 단계를 놓치거나 붕대와 테이핑 적용이 부정확하다.',
      ]),
      rubric('손상 예방과 재활 운동 계획', ['손상의 원인과 기전 설명', '예방법의 구체성', '재활 운동 계획'], [
        '손상의 원인과 기전을 정확히 설명하고 구체적인 예방법과 단계별 재활 운동 계획을 제시한다.',
        '손상의 원인을 설명하고 예방법과 재활 운동 계획을 제시한다.',
        '원인 설명과 예방법, 재활 계획이 부분적이다.',
      ]),
    ],
    skill: '운동 손상 관리와 응급처치', context: '운동 손상 상황',
    achieve: [
      '운동 손상의 원인과 기전을 정확히 이해하고, 상황에 맞는 응급처치와 재활 운동을 정확하게 수행하며 안전한 운동 문화를 실천한다.',
      '운동 손상의 원인을 이해하고 응급처치와 재활 운동을 수행한다.',
      '운동 손상의 원인을 부분적으로 이해하고, 응급처치와 재활 운동 수행에 도움이 필요하다.',
    ],
    explanation: '실습 모형과 압박붕대, 테이핑을 충분히 준비하고 짝끼리 번갈아 환자와 응급처치자 역할을 한다. 심폐소생술은 별도의 안전 교육 시간에 이수한 학생에게 같은 시간 수행 평가를 연결한다.',
  }),
];

const all = [sample, ...dummies];

// 이미 실제 제출본(dummy/sample 이 아닌 것)이 들어 있으면 지우지 않고 유지한다
let real: EvalPlan[] = [];
if (existsSync(OUT)) {
  try {
    real = (JSON.parse(readFileSync(OUT, 'utf-8')) as EvalPlan[]).filter((p) => !p.dummy && !p.sample);
  } catch {
    real = [];
  }
}
writeFileSync(OUT, JSON.stringify([...real, ...all], null, 1), 'utf-8');
console.log(`plans.json: 실제 ${real.length}건 + 예시 1건 + 더미 ${dummies.length}건`);
