import type { EvalPlan } from '../types';

export type Pt = { x: number; y: number };

export type Pose =
  | 'none'
  | 'roll' // 구르기
  | 'spin' // 제자리 돌기
  | 'balance' // 한 발 균형(T 발란스)
  | 'squat' // 앉았다 일어나기
  | 'swing' // 배트 스윙
  | 'hit' // 라켓 스윙
  | 'throw' // 던지기
  | 'kick' // 차기
  | 'lift' // 들어 올리기
  | 'sit'
  | 'lie'
  | 'wave' // 팔 흔들기(체조)
  | 'hop'; // 제자리 뛰기(줄넘기)

export type Tool = 'racket' | 'bat' | 'barbell' | null;
export type BallKind = 'basket' | 'volley' | 'shuttle' | 'tball' | 'soccer' | 'disc' | 'pickle' | 'handball' | 'none';

export type Other = {
  at: Pt;
  color?: string;
  num?: string;
  face?: 1 | -1;
  moving?: boolean;
  pose?: Pose;
  tool?: Tool;
};

/** 태블릿·노트북 화면 카드 */
export type Screen = {
  title: string;
  lines?: string[];
  bars?: number[]; // 0~1
  badge?: string;
  ok?: boolean;
};

export type Frame = {
  step: number;
  dur: number;
  hero: Pt;
  ball: Pt | null;
  ballMode: 'held' | 'fly' | 'dribble' | 'drop';
  face?: 1 | -1;
  jump?: boolean;
  pose?: Pose;
  tool?: Tool;
  moving?: boolean;
  timed?: boolean;
  gain?: number; // 끝날 때 성공 개수에 더해지는 값
  tries?: number; // 끝날 때 시도 횟수에 더해지는 값
  pts?: number; // 끝날 때 점수에 더해지는 값(우리 편)
  opp?: number; // 끝날 때 상대 점수에 더해지는 값
  burst?: { at: Pt; text: string; ok: boolean };
  bubble?: { at: Pt; text: string };
  overlay?: 'record' | 'level';
  screen?: Screen;
  others?: Other[];
  lit?: number; // 불 켜진 모션 패드 번호
  mark?: number; // 강조할 구역·단계 번호
  rope?: boolean; // 줄넘기 줄 그리기
};

export type RawFrame = Omit<Frame, 'step'>;

export type Step = { icon: string; title: string; text: string };

export type Stat = { timerSec: number; done: number; tries: number; pts: number; opp: number };

export type Stage =
  | { kind: 'basket'; course?: boolean }
  | {
      kind: 'net';
      sport: 'volley' | 'badminton' | 'pickle';
      zones?: boolean;
      hoops?: Pt[];
      hoopLabel?: string;
      label?: string;
      laptop?: string;
    }
  | {
      kind: 'field';
      variant: 'soccer' | 'handball' | 'disc' | 'chuk' | 'ground';
      cones?: Pt[];
      targets?: { at: Pt; r: number; label?: string }[];
      label?: string;
    }
  | { kind: 'diamond'; variant: 'tee' | 'throw' | 'kick'; label?: string }
  | { kind: 'gym'; variant: 'mat' | 'pads' | 'table' | 'weights' | 'rope' | 'plain'; label?: string };

export type HeroLook = { color?: string; num?: string; hair?: string };

export type Scene = {
  aria: string;
  stage: Stage;
  ball: BallKind;
  frames: Frame[];
  /** 타이머 배율(시연 속도 → 실제 기록처럼) */
  timeScale?: number;
  hud: (s: Stat) => { left: [string, string]; right: [string, string] };
  recordLine: (s: Stat) => string;
  hit?: number;
  steps: (plan: EvalPlan) => Step[];
};

export type Task = {
  icon: string;
  title: string;
  text: string;
  frames: RawFrame[];
};
