import { useEffect, useMemo, useRef, useState } from 'react';
import type { EvalPlan } from '../types';
import { Ball, Bubble, Hero, ScreenCard, renderStage } from '../story/art';
import { SCENE_OF } from '../story/scenes';

/**
 * 활동 한눈에 보기 (시안)
 * 평가계획서의 활동을 캐릭터가 수행하는 짧은 장면으로 보여 준다.
 * 장면은 src/story/scenes.ts 에 계획서 id 별로 등록한다. 등록되지 않은 계획서에서는 아무것도 그리지 않는다.
 */

const DEFAULT_TIME_SCALE = 3.4; // 시연 속도를 실제 기록처럼 보이게 하는 배율

export default function ActivityStory({ plan }: { plan: EvalPlan }) {
  const scene = SCENE_OF[plan.id];
  const frames = useMemo(() => scene?.frames ?? [], [scene]);
  const starts = useMemo(() => {
    let t = 0;
    return frames.map((f) => ((t += f.dur), t - f.dur));
  }, [frames]);
  const total = frames.length ? starts[frames.length - 1] + frames[frames.length - 1].dur : 1;
  const timedFrom = frames.findIndex((f) => f.timed);
  const timedTo = frames.map((f) => !!f.timed).lastIndexOf(true);
  const tStart = starts[timedFrom] ?? 0;
  const tEnd = (starts[timedTo] ?? 0) + (frames[timedTo]?.dur ?? 0);

  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [playing, setPlaying] = useState(!reduce);
  const [ms, setMs] = useState(0);
  const last = useRef<number | null>(null);

  // 다른 계획서로 이동하면 처음부터
  useEffect(() => {
    setMs(0);
    last.current = null;
  }, [plan.id]);

  useEffect(() => {
    if (!playing || !scene) {
      last.current = null;
      return;
    }
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = last.current == null ? 0 : Math.min(now - last.current, 250);
      last.current = now;
      setMs((m) => (m + dt) % total);
    }, 60);
    return () => window.clearInterval(id);
  }, [playing, scene, total]);

  if (!scene || !frames.length) return null;

  let k = 0;
  while (k < frames.length - 1 && ms >= starts[k] + frames[k].dur) k++;
  const fr = frames[k];
  const before = frames.slice(0, k);
  const done = before.reduce((n, f) => n + (f.gain ?? 0), 0);
  const tries = before.reduce((n, f) => n + (f.tries ?? 0), 0);
  const pts = before.reduce((n, f) => n + (f.pts ?? 0), 0);
  const opp = before.reduce((n, f) => n + (f.opp ?? 0), 0);
  const timerSec = timedFrom < 0 ? 0 : (Math.min(Math.max(ms - tStart, 0), tEnd - tStart) / 1000) * (scene.timeScale ?? DEFAULT_TIME_SCALE);
  const stat = { timerSec, done, tries, pts, opp };
  const hud = scene.hud(stat);
  const steps = scene.steps(plan);
  const glow = fr.overlay === 'record' || fr.overlay === 'level';

  // 성취수준 표시용 단계 이름(중복 제거)
  const raw = (plan.scoring[0]?.rows ?? []).map((r) => r.level).filter(Boolean);
  const uniq = raw.filter((v, i) => raw.indexOf(v) === i).slice(0, 6);
  const levelList = uniq.length >= 2 ? uniq : ['A', 'B', 'C', 'D', 'E'];
  const pillW = (t: string) => Math.max(40, t.length * 12 + 18);
  const gap = 8;
  const pillsTotal = levelList.reduce((n, t) => n + pillW(t), 0) + gap * (levelList.length - 1);

  const jump = (step: number) => {
    const i = frames.findIndex((f) => f.step === step);
    if (i >= 0) {
      setMs(starts[i]);
      last.current = null;
    }
  };
  const tr = `${fr.dur}ms`;
  const still = fr.ballMode === 'held';
  const heroTr = still && !fr.moving ? '0ms' : tr;
  const ballTr = still ? '0ms' : tr;
  const moving = fr.moving ?? fr.ballMode === 'dribble';
  const hit = scene.hit ?? 0;

  return (
    <section className="story no-print" aria-label="활동 한눈에 보기">
      <header className="story-head">
        <h2>활동 한눈에 보기 <span className="story-tag">참고용</span></h2>
        <div className="story-ctl">
          <button className="btn" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>{playing ? '⏸ 멈춤' : '▶ 재생'}</button>
          <button className="btn" onClick={() => { setMs(0); last.current = null; setPlaying(true); }}>↺ 처음부터</button>
        </div>
      </header>
      <p className="story-caution" role="note">
        <strong>⚠️ 주의</strong> 계획서의 글만 보고 만든 참고용 장면이에요. 실제와 다를 수 있으니 학교 현장 상황에 맞게 참고해 주세요.
      </p>
      <div className="story-body">
        <div className="stage-wrap">
          <svg className="stage" viewBox="0 0 360 460" role="img" aria-label={scene.aria}>
            {renderStage(scene.stage, { glow, fr })}

            {fr.screen && <ScreenCard key={`s${k}`} s={fr.screen} />}

            {/* 함께하는 사람들 */}
            {fr.others?.map((o, i) => (
              <g key={i} className="other" style={{ transform: `translate(${o.at.x}px, ${o.at.y}px)`, transition: `transform ${heroTr} linear` }}>
                <g style={{ transform: `scaleX(${o.face ?? 1})` }}>
                  <Hero look={{ color: o.color ?? '#e03131', num: o.num, hair: '#2b2b2b' }} moving={o.moving} pose={o.pose} tool={o.tool} />
                </g>
              </g>
            ))}

            {/* 캐릭터 */}
            <g className="hero" style={{ transform: `translate(${fr.hero.x}px, ${fr.hero.y - (fr.jump ? 16 : 0)}px)`, transition: `transform ${heroTr} linear` }}>
              <g style={{ transform: `scaleX(${fr.face ?? 1})`, transition: 'transform 150ms' }}>
                <Hero moving={moving} jump={fr.jump} pose={fr.pose} tool={fr.tool} />
              </g>
              {fr.rope && <ellipse className="rope-ring" cx="0" cy="-26" rx="26" ry="34" fill="none" stroke="#fff" strokeWidth="2.5" />}
            </g>

            {/* 공 */}
            {fr.ball && scene.ball !== 'none' && (
              <g className="ball" style={{ transform: `translate(${fr.ball.x}px, ${fr.ball.y}px)`, transition: `transform ${ballTr} ${fr.ballMode === 'fly' ? 'ease-in-out' : fr.ballMode === 'drop' ? 'ease-in' : 'linear'}` }}>
                <Ball mode={fr.ballMode} kind={scene.ball} />
              </g>
            )}

            {fr.bubble && <Bubble key={`b${k}`} at={fr.bubble.at} text={fr.bubble.text} />}

            {/* 상단 표시(시간·개수) */}
            <g transform="translate(12 12)">
              <rect width="112" height="46" rx="9" fill="rgba(15,23,42,.84)" />
              <text x="10" y="19" fontSize="11" fill="#cbd5e1">{hud.left[0]}</text>
              <text x="10" y="39" fontSize="17" fontWeight="800" fill="#fff">{hud.left[1]}</text>
            </g>
            <g transform="translate(236 12)">
              <rect width="112" height="46" rx="9" fill="rgba(15,23,42,.84)" />
              <text x="10" y="19" fontSize="11" fill="#cbd5e1">{hud.right[0]}</text>
              <text x="10" y="39" fontSize="17" fontWeight="800" fill="#fff">{hud.right[1]}</text>
            </g>

            {fr.burst && (
              <g key={`x${k}`} transform={`translate(${fr.burst.at.x} ${fr.burst.at.y})`}><g className="burst">
                <circle r="16" fill="none" stroke={fr.burst.ok ? '#ffd43b' : '#ff6b6b'} strokeWidth="3" />
                <text y="-24" fontSize="15" fontWeight="900" textAnchor="middle" fill="#fff" stroke={fr.burst.ok ? '#e8602c' : '#c92a2a'} strokeWidth="0.8">{fr.burst.text}</text>
              </g></g>
            )}

            {fr.overlay === 'record' && (
              <g className="overlay">
                <rect x="30" y="170" width="300" height="110" rx="14" fill="rgba(15,23,42,.92)" />
                <text x="180" y="200" fontSize="13" textAnchor="middle" fill="#cbd5e1">자동으로 기록</text>
                <text x="180" y="232" fontSize="20" fontWeight="800" textAnchor="middle" fill="#fff">{scene.recordLine(stat)}</text>
                <text x="180" y="262" fontSize="11" textAnchor="middle" fill="#94a3b8">※ 움직임 예시 (수치는 예시)</text>
              </g>
            )}
            {fr.overlay === 'level' && (
              <g className="overlay">
                <rect x="20" y="170" width="320" height="110" rx="14" fill="rgba(15,23,42,.92)" />
                <text x="180" y="198" fontSize="13" textAnchor="middle" fill="#cbd5e1">기준표와 비교해 성취수준 결정</text>
                {(() => {
                  let x = 180 - pillsTotal / 2;
                  return levelList.map((lv, i) => {
                    const w = pillW(lv);
                    const g = (
                      <g key={lv} transform={`translate(${x} 212)`}>
                        <rect width={w} height="40" rx="9" fill={i === hit ? '#2fd07c' : 'rgba(255,255,255,.12)'} />
                        <text x={w / 2} y="26" fontSize={lv.length > 3 ? 13 : 19} fontWeight="800" textAnchor="middle" fill={i === hit ? '#06331a' : '#cbd5e1'}>{lv}</text>
                      </g>
                    );
                    x += w + gap;
                    return g;
                  });
                })()}
                <text x="180" y="270" fontSize="11" textAnchor="middle" fill="#94a3b8">※ 움직임 예시 (수치는 예시)</text>
              </g>
            )}
          </svg>
        </div>

        <ol className="story-steps">
          {steps.map((s, i) => (
            <li key={`${i}-${s.title}`} className={i === fr.step ? 'on' : i < fr.step ? 'past' : ''}>
              <button type="button" onClick={() => jump(i)} aria-current={i === fr.step ? 'step' : undefined}>
                <span className="ic" aria-hidden="true">{s.icon}</span>
                <span className="tx"><b>{i + 1}. {s.title}</b><span>{s.text}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
