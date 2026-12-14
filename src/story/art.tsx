import type { ReactNode } from 'react';
import type { BallKind, Frame, HeroLook, Pose, Screen, Stage, Tool } from './types';

/* ───────── 캐릭터 ───────── */

export function Hero({
  look,
  moving,
  jump,
  pose = 'none',
  tool = null,
}: {
  look?: HeroLook;
  moving?: boolean;
  jump?: boolean;
  pose?: Pose;
  tool?: Tool;
}) {
  const color = look?.color ?? '#3b5bdb';
  const hair = look?.hair ?? '#4a3426';
  const num = look?.num ?? '5';
  const cls = ['hero-body', moving ? 'moving' : '', jump ? 'jump' : '', pose !== 'none' ? `pose-${pose}` : ''].filter(Boolean).join(' ');
  return (
    <g className={cls}>
      <ellipse cx="0" cy="2" rx="14" ry="4.5" fill="rgba(0,0,0,.25)" />
      <g className="body">
        <g className="leg l"><rect x="-8" y="-14" width="6" height="16" rx="3" fill="#f2c9a0" /><rect x="-9" y="-1" width="9" height="5" rx="2.5" fill="#fff" /></g>
        <g className="leg r"><rect x="2" y="-14" width="6" height="16" rx="3" fill="#f2c9a0" /><rect x="1" y="-1" width="9" height="5" rx="2.5" fill="#fff" /></g>
        <rect x="-11" y="-22" width="22" height="10" rx="3" fill="#2b3a8f" />
        <rect x="-11" y="-40" width="22" height="22" rx="6" fill={color} />
        {num && <text x="0" y="-24" fontSize="10" fontWeight="800" textAnchor="middle" fill="#fff">{num}</text>}
        <rect x="-15" y="-38" width="5" height="15" rx="2.5" fill="#f2c9a0" />
        <g className="arm-r"><rect x="10" y="-38" width="5" height="15" rx="2.5" fill="#f2c9a0" /></g>
        <circle cx="0" cy="-50" r="11" fill="#f2c9a0" />
        <path d="M-11 -52 Q-10 -63 0 -62 Q11 -63 11 -52 Q5 -57 -3 -56 Q-8 -56 -11 -52Z" fill={hair} />
        <circle cx="-4" cy="-49" r="1.4" fill="#2a2a2a" />
        <circle cx="4" cy="-49" r="1.4" fill="#2a2a2a" />
        <path d="M-3 -44 Q0 -42 3 -44" stroke="#9a5a45" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        {tool === 'racket' && (
          <g transform="translate(15 -30)"><g className="tool-in">
            <path d="M0 0L10 -16" stroke="#444" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="12" cy="-24" rx="6" ry="8" transform="rotate(25 12 -24)" fill="rgba(255,255,255,.25)" stroke="#e8e8e8" strokeWidth="1.8" />
          </g></g>
        )}
        {tool === 'bat' && (
          <g transform="translate(15 -30)"><g className="tool-in">
            <path d="M0 0L6 -30" stroke="#d9b27c" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M0 0L1 -6" stroke="#6b4a24" strokeWidth="5" strokeLinecap="round" />
          </g></g>
        )}
        {tool === 'barbell' && (
          <g transform="translate(0 -70)"><g className="tool-in">
            <path d="M-26 0H26" stroke="#555" strokeWidth="3" strokeLinecap="round" />
            <rect x="-30" y="-9" width="6" height="18" rx="2" fill="#222" />
            <rect x="24" y="-9" width="6" height="18" rx="2" fill="#222" />
            <rect x="-36" y="-6" width="5" height="12" rx="2" fill="#444" />
            <rect x="31" y="-6" width="5" height="12" rx="2" fill="#444" />
          </g></g>
        )}
      </g>
    </g>
  );
}

/* ───────── 공 ───────── */

export function Ball({ mode, kind }: { mode: Frame['ballMode']; kind: BallKind }) {
  const cls = mode === 'dribble' ? 'ball-in dribble' : 'ball-in';
  switch (kind) {
    case 'none':
      return null;
    case 'basket':
      return (
        <g className={cls}>
          <circle r="7" fill="#ec7a2c" stroke="#7a3510" strokeWidth="1" />
          <path d="M-7 0H7M0 -7V7M-5 -5Q0 0 -5 5M5 -5Q0 0 5 5" stroke="#7a3510" strokeWidth=".9" fill="none" />
        </g>
      );
    case 'volley':
    case 'handball':
      return (
        <g className={cls}>
          <circle r="8" fill="#fff8e1" stroke="#36507a" strokeWidth="1" />
          <path d="M-8 0Q0 -6 8 0M-6 -5Q-2 3 -6 6M6 -5Q2 3 6 6M0 -8V8" stroke="#3b82c4" strokeWidth="1.4" fill="none" />
          <path d="M-6 6Q0 2 6 6" stroke="#f2b705" strokeWidth="1.4" fill="none" />
        </g>
      );
    case 'shuttle':
      return (
        <g className={cls}>
          <circle r="4" fill="#fff" stroke="#9aa5b1" strokeWidth="1" />
          <path d="M-3 -2L-8 -12M3 -2L8 -12M0 -3V-13" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'tball':
      return (
        <g className={cls}>
          <circle r="6" fill="#fff" stroke="#c0392b" strokeWidth="1" />
          <path d="M-4 -3Q0 0 -4 3M4 -3Q0 0 4 3" stroke="#c0392b" strokeWidth="1" fill="none" />
        </g>
      );
    case 'soccer':
      return (
        <g className={cls}>
          <circle r="8" fill="#fff" stroke="#222" strokeWidth="1" />
          <path d="M0 -4L4 -1L2 4H-2L-4 -1Z" fill="#222" />
        </g>
      );
    case 'disc':
      return (
        <g className={cls}>
          <ellipse rx="10" ry="4" fill="#ff6b6b" stroke="#a61e1e" strokeWidth="1" />
          <ellipse rx="5" ry="1.8" fill="#ffa8a8" />
        </g>
      );
    case 'pickle':
      return (
        <g className={cls}>
          <circle r="6" fill="#f7e14a" stroke="#a08c00" strokeWidth="1" />
          <circle cx="-2" cy="-2" r="1" fill="#a08c00" /><circle cx="2" cy="-1" r="1" fill="#a08c00" /><circle cx="0" cy="3" r="1" fill="#a08c00" />
        </g>
      );
  }
}

/* ───────── 말풍선·화면 카드 ───────── */

export function Bubble({ at, text }: { at: { x: number; y: number }; text: string }) {
  const w = Math.max(40, text.length * 11 + 18);
  const x = Math.min(Math.max(at.x - w / 2, 4), 356 - w);
  return (
    <g className="bubble" transform={`translate(${x} ${at.y - 92})`}>
      <rect width={w} height="24" rx="12" fill="#fff" stroke="#1e293b" strokeWidth="1.5" />
      <text x={w / 2} y="16.5" fontSize="12" fontWeight="800" textAnchor="middle" fill="#0f172a">{text}</text>
    </g>
  );
}

export function ScreenCard({ s }: { s: Screen }) {
  const hasBars = !!s.bars?.length;
  const lines = s.lines ?? [];
  const h = 40 + lines.length * 17 + (hasBars ? 46 : 0) + (s.badge ? 6 : 0);
  return (
    <g className="screen-card" transform="translate(26 72)">
      <rect x="0" y="0" width="308" height={Math.max(h, 70)} rx="12" fill="#0b1220" stroke="#64748b" strokeWidth="2" />
      <rect x="0" y="0" width="308" height="26" rx="12" fill="#1e293b" />
      <rect x="0" y="14" width="308" height="12" fill="#1e293b" />
      <circle cx="14" cy="13" r="3.5" fill="#ff5f56" /><circle cx="26" cy="13" r="3.5" fill="#ffbd2e" /><circle cx="38" cy="13" r="3.5" fill="#27c93f" />
      <text x="54" y="17.5" fontSize="12" fontWeight="800" fill="#e2e8f0">{s.title}</text>
      {lines.map((l, i) => (
        <text key={i} x="14" y={46 + i * 17} fontSize="12" fill="#cbd5e1">{l}</text>
      ))}
      {hasBars && (
        <g transform={`translate(14 ${44 + lines.length * 17})`}>
          {s.bars!.map((b, i) => {
            const w = 268 / s.bars!.length;
            return <rect key={i} x={i * w + 3} y={34 - b * 34} width={w - 8} height={Math.max(b * 34, 2)} rx="3" fill={i === s.bars!.length - 1 ? '#2fd07c' : '#60a5fa'} />;
          })}
        </g>
      )}
      {s.badge && (
        <g transform={`translate(${308 - 14} 13)`}>
          <rect x={-(s.badge.length * 9 + 18)} y="-9" width={s.badge.length * 9 + 14} height="18" rx="9" fill={s.ok === false ? '#e03131' : '#2fd07c'} />
          <text x={-(s.badge.length * 9 + 18) + (s.badge.length * 9 + 14) / 2} y="4" fontSize="11" fontWeight="800" textAnchor="middle" fill={s.ok === false ? '#fff' : '#06331a'}>{s.badge}</text>
        </g>
      )}
    </g>
  );
}

/* ───────── 배경 ───────── */

type BD = { glow: boolean; fr: Frame };

function Cone({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="6" rx="11" ry="4" fill="rgba(0,0,0,.25)" />
      <path d="M-9 4 L-3 -16 Q0 -20 3 -16 L9 4Z" fill="#f26a1f" stroke="#a63d0b" strokeWidth="1" />
      <path d="M-6 -4H6M-4.5 -10H4.5" stroke="#fff" strokeWidth="1.8" />
      <rect x="-11" y="3" width="22" height="4" rx="1.5" fill="#d9540f" />
    </g>
  );
}

function Hoop({ x, y, r, label }: { x: number; y: number; r: number; label?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="rgba(255,255,255,.12)" stroke="#ff922b" strokeWidth="4" />
      {label && <text x={x} y={y + 4} fontSize="10" fontWeight="800" textAnchor="middle" fill="#fff">{label}</text>}
    </g>
  );
}

function BasketBackdrop({ glow, course = true }: BD & { course?: boolean }) {
  const cones = [330, 267, 204, 141];
  return (
    <>
      <rect width="360" height="460" fill="#d8a565" />
      {Array.from({ length: 9 }).map((_, i) => (
        <rect key={i} x={i * 40} y="0" width="40" height="460" fill={i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(80,40,0,.05)'} />
      ))}
      <g fill="none" stroke="#fff" strokeWidth="2.5" opacity=".92">
        <path d="M36 0V150A144 144 0 0 0 324 150V0" />
        <rect x="122" y="0" width="116" height="250" />
        <circle cx="180" cy="250" r="56" />
        <path d="M124 250A56 56 0 0 0 236 250" strokeDasharray="6 6" />
        <path d="M158 44A24 24 0 0 0 202 44" />
        <path d="M130 460A50 50 0 0 1 230 460" />
      </g>
      <rect x="146" y="6" width="68" height="7" rx="2" fill="#e8eef7" stroke="#34445f" strokeWidth="1.5" />
      <rect x="168" y="13" width="24" height="14" fill="none" stroke="#34445f" strokeWidth="1.5" />
      <circle cx="180" cy="40" r="10" fill="none" stroke="#e8602c" strokeWidth="3" />
      <path className="net" d="M172 44 L175 58 M180 45 L180 59 M188 44 L185 58 M174 52H186" stroke="#fff" strokeWidth="1.2" fill="none" />
      {course && cones.map((y) => <Cone key={y} x={180} y={y} />)}
      {course && (<g transform="translate(262 336)">
        <path d="M0 14L70 0V82L0 96Z" fill="#c9c3b6" stroke="#8c8574" strokeWidth="1.5" />
        <path d="M70 0L90 10V90L70 82Z" fill="#a8a291" stroke="#8c8574" strokeWidth="1.5" />
        <rect x="16" y="34" width="38" height="28" rx="3" fill="#fff" stroke="#222" strokeWidth="2" transform="rotate(-8 35 48)" />
        <text x="35" y="46" fontSize="8.5" fontWeight="800" textAnchor="middle" fill="#222" transform="rotate(-8 35 48)">벽 패스</text>
        <text x="35" y="57" fontSize="8.5" fontWeight="800" textAnchor="middle" fill="#222" transform="rotate(-8 35 48)">구역</text>
      </g>)}
      {course && (<g transform="translate(22 396)">
        <rect x="0" y="6" width="52" height="30" rx="4" fill="#b98c58" stroke="#6b4a24" strokeWidth="1.5" />
        <rect x="4" y="0" width="44" height="28" rx="4" fill={glow ? '#2fd07c' : '#111'} stroke="#444" strokeWidth="1.5" className={glow ? 'pad-glow' : ''} />
        <text x="26" y="17" fontSize="9" fontWeight="800" textAnchor="middle" fill={glow ? '#06331a' : '#6f7b8c'}>{glow ? '기록 저장' : '타이머'}</text>
      </g>)}
    </>
  );
}

function NetBackdrop({ stage, glow, fr }: BD & { stage: Extract<Stage, { kind: 'net' }> }) {
  const { sport } = stage;
  const fill = sport === 'volley' ? '#4f9d5a' : sport === 'badminton' ? '#2f7d8c' : '#3b82c4';
  return (
    <>
      <rect width="360" height="460" fill={sport === 'volley' ? '#cfe4c4' : '#d7e3ee'} />
      <rect x="40" y="70" width="240" height="320" fill={fill} stroke="#fff" strokeWidth="3" />
      <g stroke="#fff" strokeWidth="2.5" opacity=".9" fill="none">
        {sport === 'volley' && <path d="M40 150H280M40 310H280" />}
        {sport === 'badminton' && <path d="M62 70V390M258 70V390M40 182H280M40 278H280M160 70V182M160 278V390" strokeWidth="2" />}
        {sport === 'pickle' && <path d="M40 174H280M40 286H280M160 70V174M160 286V390" />}
      </g>
      {stage.zones && (
        <g>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const c = (n - 1) % 3;
            const r = Math.floor((n - 1) / 3);
            const x = 40 + c * 80;
            const y = 70 + r * (160 / 3);
            const on = fr.mark === n;
            return (
              <g key={n}>
                <rect x={x} y={y} width="80" height={160 / 3} fill={on ? 'rgba(255,212,59,.45)' : 'rgba(255,255,255,.04)'} stroke="rgba(255,255,255,.6)" strokeWidth="1" strokeDasharray="4 4" />
                <text x={x + 40} y={y + 30} fontSize="15" fontWeight="800" textAnchor="middle" fill="rgba(255,255,255,.75)">{n}</text>
              </g>
            );
          })}
        </g>
      )}
      {stage.hoops?.map((h, i) => <Hoop key={i} x={h.x} y={h.y} r={17} label={stage.hoopLabel ?? '수비'} />)}
      <path d="M40 392H280" stroke="#ffd43b" strokeWidth="2.5" strokeDasharray="7 5" />
      {stage.label && <text x="160" y="455" fontSize="10.5" fontWeight="800" textAnchor="middle" fill="#2b3a4f">{stage.label}</text>}
      <rect x="28" y="228" width="264" height="6" fill="#fff" stroke="#34445f" strokeWidth="1.2" />
      <path d="M28 231H292" stroke="#34445f" strokeWidth="1" strokeDasharray="3 3" />
      <rect x="22" y="214" width="8" height="30" rx="2" fill="#555" />
      <rect x="290" y="214" width="8" height="30" rx="2" fill="#555" />
      {stage.laptop && (
        <g transform="translate(300 196)">
          <rect x="0" y="22" width="52" height="8" rx="2" fill="#b98c58" stroke="#6b4a24" strokeWidth="1.5" />
          <rect x="6" y="2" width="40" height="26" rx="3" fill={glow ? '#2fd07c' : '#111'} stroke="#444" strokeWidth="1.5" className={glow ? 'pad-glow' : ''} />
          <circle cx="12" cy="9" r="2.6" fill="#ff4d4d" className="rec-dot" />
          <text x="30" y="20" fontSize="7.5" fontWeight="800" textAnchor="middle" fill={glow ? '#06331a' : '#8da0b8'}>{glow ? '기록 저장' : stage.laptop}</text>
        </g>
      )}
    </>
  );
}

function FieldBackdrop({ stage, glow }: BD & { stage: Extract<Stage, { kind: 'field' }> }) {
  const v = stage.variant;
  const wood = v === 'handball' || v === 'chuk';
  return (
    <>
      <rect width="360" height="460" fill={wood ? '#d8b27a' : '#58a85a'} />
      {!wood && Array.from({ length: 8 }).map((_, i) => <rect key={i} x="0" y={i * 60} width="360" height="30" fill="rgba(255,255,255,.05)" />)}
      {(v === 'soccer' || v === 'handball') && (
        <g fill="none" stroke="#fff" strokeWidth="2.5" opacity=".9">
          <rect x="24" y="24" width="312" height="412" />
          <path d="M24 230H336" />
          <circle cx="180" cy="230" r="42" />
          <rect x="110" y="24" width="140" height="64" />
          <rect x="110" y="372" width="140" height="64" />
          {v === 'handball' && <path d="M76 24V60A104 104 0 0 0 284 60V24M76 436V400A104 104 0 0 1 284 400V436" />}
        </g>
      )}
      {(v === 'soccer' || v === 'handball') && (
        <>
          <rect x="150" y="12" width="60" height="14" rx="2" fill="rgba(255,255,255,.35)" stroke="#fff" strokeWidth="2.5" />
          <rect x="150" y="434" width="60" height="14" rx="2" fill="rgba(255,255,255,.35)" stroke="#fff" strokeWidth="2.5" />
        </>
      )}
      {v === 'chuk' && (
        <g>
          <path d="M60 436Q180 330 300 436" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="6 6" />
          <g transform="translate(180 96)">
            <path d="M-56 24L-40 -26H40L56 24Z" fill="rgba(255,255,255,.28)" stroke="#34445f" strokeWidth="3" />
            <path d="M-40 -26L-24 24M-8 -26V24M24 -26L40 24M-48 -2H48" stroke="#34445f" strokeWidth="1" opacity=".7" />
          </g>
          <text x="180" y="418" fontSize="10.5" fontWeight="800" textAnchor="middle" fill="#6b4a24">슈팅라인</text>
        </g>
      )}
      {stage.targets?.map((t, i) => <Hoop key={i} x={t.at.x} y={t.at.y} r={t.r} label={t.label} />)}
      {stage.cones?.map((c, i) => <Cone key={i} x={c.x} y={c.y} />)}
      {stage.label && <text x="180" y="455" fontSize="10.5" fontWeight="800" textAnchor="middle" fill="#fff">{stage.label}</text>}
      {glow && <rect x="0" y="0" width="360" height="460" fill="none" />}
    </>
  );
}

function DiamondBackdrop({ stage, fr }: BD & { stage: Extract<Stage, { kind: 'diamond' }> }) {
  void fr;
  const v = stage.variant;
  return (
    <>
      <rect width="360" height="460" fill="#58a85a" />
      {Array.from({ length: 8 }).map((_, i) => <rect key={i} x="0" y={i * 60} width="360" height="30" fill="rgba(255,255,255,.05)" />)}
      <path d="M180 400L-10 214M180 400L370 214" stroke="#fff" strokeWidth="2.5" opacity=".85" />
      {/* 내야 흙 */}
      <path d="M180 410L275 322L180 232L85 322Z" fill="#c99a63" stroke="#a37845" strokeWidth="2" />
      <path d="M180 392L262 322L180 246L98 322Z" fill="#58a85a" opacity=".0" />
      {[{ x: 275, y: 322 }, { x: 180, y: 232 }, { x: 85, y: 322 }].map((b, i) => (
        <rect key={i} x={b.x - 8} y={b.y - 8} width="16" height="16" transform={`rotate(45 ${b.x} ${b.y})`} fill="#fff" stroke="#999" />
      ))}
      <path d="M170 402H190L194 410H166Z" fill="#fff" stroke="#999" />
      {v === 'tee' && (
        <>
          <path d="M40 196Q180 90 320 196" fill="none" stroke="#ffd43b" strokeWidth="3" strokeDasharray="8 6" />
          <text x="180" y="150" fontSize="11" fontWeight="800" textAnchor="middle" fill="#fff">성공선</text>
          <g transform="translate(198 384)"><path d="M0 0V-6" stroke="#222" strokeWidth="4" /><path d="M-6 0H6" stroke="#222" strokeWidth="4" strokeLinecap="round" /></g>
        </>
      )}
      {v === 'throw' && (
        <g transform="translate(180 120)">
          <rect x="-70" y="-44" width="140" height="120" fill="rgba(255,255,255,.18)" stroke="#34445f" strokeWidth="3" />
          <path d="M-70 -44L70 76M70 -44L-70 76" stroke="rgba(255,255,255,.35)" strokeWidth="1" />
          <rect x="-26" y="-6" width="52" height="52" fill="rgba(255,212,59,.35)" stroke="#ffd43b" strokeWidth="3" />
          <text x="0" y="24" fontSize="10" fontWeight="800" textAnchor="middle" fill="#fff">1m×1m</text>
        </g>
      )}
      {stage.label && <text x="180" y="455" fontSize="10.5" fontWeight="800" textAnchor="middle" fill="#fff">{stage.label}</text>}
    </>
  );
}

const PADS = [
  { x: 76, y: 210 }, { x: 180, y: 210 }, { x: 284, y: 210 },
  { x: 76, y: 290 }, { x: 180, y: 290 }, { x: 284, y: 290 },
  { x: 76, y: 370 }, { x: 180, y: 370 }, { x: 284, y: 370 },
];
export const PAD_POS = PADS;

function GymBackdrop({ stage, fr }: BD & { stage: Extract<Stage, { kind: 'gym' }> }) {
  const v = stage.variant;
  return (
    <>
      <rect width="360" height="460" fill="#d6b27c" />
      {Array.from({ length: 9 }).map((_, i) => (
        <rect key={i} x={i * 40} y="0" width="40" height="460" fill={i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(80,40,0,.05)'} />
      ))}
      <rect x="0" y="0" width="360" height="62" fill="#a98a5c" />
      <path d="M0 62H360" stroke="#7d6140" strokeWidth="3" />
      {v === 'mat' && (
        <g>
          <rect x="54" y="214" width="252" height="206" rx="14" fill="#3b6fb6" stroke="#244a7d" strokeWidth="4" />
          <rect x="70" y="230" width="220" height="174" rx="8" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="2" strokeDasharray="8 6" />
        </g>
      )}
      {v === 'pads' &&
        PADS.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <rect x="-26" y="-14" width="52" height="28" rx="8" fill={fr.lit === i ? '#ffd43b' : '#2b3446'} stroke={fr.lit === i ? '#fff' : '#111'} strokeWidth="2.5" className={fr.lit === i ? 'pad-glow' : ''} />
            <circle cx="0" cy="0" r="5" fill={fr.lit === i ? '#fff' : '#475569'} />
          </g>
        ))}
      {v === 'table' && (
        <g>
          <rect x="40" y="250" width="280" height="92" rx="8" fill="#b98c58" stroke="#6b4a24" strokeWidth="3" />
          {[100, 180, 260].map((cx, i) => {
            const built = (fr.mark ?? 0) % 2 === 1;
            return built ? (
              <g key={i} transform={`translate(${cx} 300)`}>
                {[0, 1, 2].map((r) => Array.from({ length: 3 - r }).map((_, c) => (
                  <path key={`${r}-${c}`} d={`M${-26 + r * 9 + c * 18} ${14 - r * 14}l4 -12h12l4 12z`} fill={['#e8590c', '#fcc419', '#37b24d'][(r + i) % 3]} stroke="#222" strokeWidth="0.8" />
                )))}
              </g>
            ) : (
              <g key={i} transform={`translate(${cx} 322)`}>
                {[0, 1, 2].map((k) => <path key={k} d={`M${-8} ${-k * 6}l2 -6h12l2 6z`} fill={['#e8590c', '#fcc419', '#37b24d'][(k + i) % 3]} stroke="#222" strokeWidth="0.8" />)}
              </g>
            );
          })}
          <g transform="translate(296 262)"><rect width="22" height="16" rx="3" fill="#222" /><rect x="3" y="3" width="16" height="10" rx="2" fill={(fr.mark ?? 0) >= 100 ? '#2fd07c' : '#555'} /></g>
        </g>
      )}
      {v === 'weights' && (
        <g>
          <g transform="translate(24 230)"><rect width="22" height="150" rx="4" fill="#555" /><rect x="22" y="20" width="40" height="8" fill="#777" /><rect x="22" y="60" width="40" height="8" fill="#777" /></g>
          <g transform="translate(300 250)"><rect width="40" height="14" rx="3" fill="#8d5a2b" /><rect x="6" y="14" width="4" height="40" fill="#555" /><rect x="30" y="14" width="4" height="40" fill="#555" /></g>
        </g>
      )}
      {v === 'rope' && <ellipse cx="180" cy="372" rx="120" ry="46" fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.45)" strokeWidth="2" strokeDasharray="8 6" />}
      {stage.label && <text x="180" y="455" fontSize="10.5" fontWeight="800" textAnchor="middle" fill="#6b4a24">{stage.label}</text>}
    </>
  );
}

export function renderStage(stage: Stage, bd: BD): ReactNode {
  switch (stage.kind) {
    case 'basket':
      return <BasketBackdrop {...bd} course={stage.course} />;
    case 'net':
      return <NetBackdrop stage={stage} {...bd} />;
    case 'field':
      return <FieldBackdrop stage={stage} {...bd} />;
    case 'diamond':
      return <DiamondBackdrop stage={stage} {...bd} />;
    case 'gym':
      return <GymBackdrop stage={stage} {...bd} />;
  }
}
