// ============================================================================
// art v2 — backdrops, the train, the belt and the signal lamps.
// Every shape is drawn here in code; no images are used.
// ============================================================================

import React from 'react';
import { PALETTE } from './engine';
import type { Cell, Piece, World } from './engine';

/** The scenery behind the track, one per world. */
export function Backdrop({ world }: { world: World }) {
    return (
        <svg className="st2-backdrop" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
                <linearGradient id="skyGrass" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7ec8f2" />
                    <stop offset="100%" stopColor="#cdeafb" />
                </linearGradient>
                <linearGradient id="skySnow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8fb6d9" />
                    <stop offset="100%" stopColor="#e8f1f8" />
                </linearGradient>
                <linearGradient id="skyDesert" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffe8a3" />
                    <stop offset="100%" stopColor="#f6d68a" />
                </linearGradient>
                <linearGradient id="skyCity" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1b2740" />
                    <stop offset="100%" stopColor="#3b4d69" />
                </linearGradient>
                <linearGradient id="skyYard" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#aeb8c2" />
                    <stop offset="100%" stopColor="#dfe5ea" />
                </linearGradient>
            </defs>

            {world === 'grass' && (
                <>
                    <rect width="400" height="320" fill="url(#skyGrass)" />
                    <circle cx="330" cy="52" r="26" fill="#ffd23f" />
                    <ellipse cx="90" cy="250" rx="170" ry="80" fill="#6fbf73" />
                    <ellipse cx="320" cy="262" rx="150" ry="72" fill="#57a95f" />
                    <rect x="0" y="272" width="400" height="48" fill="#3f7d5a" />
                    <path d="M60 236 l14 -44 l14 44 z" fill="#2f8f4e" />
                    <path d="M140 240 l10 -30 l10 30 z" fill="#2f8f4e" />
                </>
            )}
            {world === 'snow' && (
                <>
                    <rect width="400" height="320" fill="url(#skySnow)" />
                    <path d="M0 210 L90 96 L180 210 Z" fill="#f7fbff" />
                    <path d="M150 210 L250 84 L350 210 Z" fill="#e2eef8" />
                    <path d="M-20 220 L60 140 L140 220 Z" fill="#ffffff" />
                    <rect x="0" y="206" width="400" height="114" fill="#ffffff" />
                    <path d="M300 214 l12 -54 l12 54 z" fill="#2f6b4f" />
                    <path d="M330 218 l10 -40 l10 40 z" fill="#2f6b4f" />
                    <rect x="0" y="250" width="400" height="10" fill="#dbe7f1" />
                </>
            )}
            {world === 'desert' && (
                <>
                    <rect width="400" height="320" fill="url(#skyDesert)" />
                    <circle cx="70" cy="58" r="24" fill="#ffb703" />
                    <path d="M210 210 L300 90 L390 210 Z" fill="#e0a94a" />
                    <path d="M230 210 L300 110 L370 210 Z" fill="#f0c46a" />
                    <path d="M0 214 q100 -46 200 0 t200 0 v106 h-400 z" fill="#e9b44c" />
                    <path d="M0 250 q120 -34 240 6 t160 -6 v70 h-400 z" fill="#f6d68a" />
                </>
            )}
            {world === 'city' && (
                <>
                    <rect width="400" height="320" fill="url(#skyCity)" />
                    {[10, 62, 118, 176, 236, 300, 352].map((x, i) => {
                        const h = 90 + ((i * 37) % 90);
                        return (
                            <g key={x}>
                                <rect x={x} y={220 - h} width={44} height={h} fill={i % 2 ? '#2c3a55' : '#22304a'} />
                                {Array.from({ length: Math.floor(h / 26) }).map((_, row) => (
                                    <rect key={row} x={x + 8} y={220 - h + 10 + row * 26} width={8} height={10} fill={(row + i) % 3 === 0 ? '#ffd23f' : '#3d4f6d'} />
                                ))}
                            </g>
                        );
                    })}
                    <rect x="0" y="220" width="400" height="34" fill="#9aa5b1" />
                    <rect x="0" y="254" width="400" height="66" fill="#6b7280" />
                    {Array.from({ length: 8 }).map((_, i) => (
                        <rect key={i} x={i * 52 + 10} y="286" width="30" height="6" fill="#e8edf2" />
                    ))}
                </>
            )}
            {world === 'yard' && (
                <>
                    <rect width="400" height="320" fill="url(#skyYard)" />
                    <rect x="0" y="200" width="400" height="120" fill="#8d99a3" />
                    <rect x="0" y="200" width="400" height="14" fill="#7d8791" />
                    {Array.from({ length: 10 }).map((_, i) => (
                        <rect key={i} x={i * 42} y="230" width="26" height="8" rx="2" fill="#6b7580" />
                    ))}
                    <rect x="290" y="110" width="16" height="96" fill="#d9a521" />
                    <rect x="250" y="96" width="120" height="18" fill="#d9a521" />
                    <rect x="250" y="96" width="120" height="6" fill="#f0c46a" />
                    <rect x="40" y="150" width="70" height="52" rx="6" fill="#5b666e" />
                    <rect x="52" y="162" width="46" height="12" rx="3" fill="#9aa5b1" />
                </>
            )}
        </svg>
    );
}

/** Locomotive, side on, in the colour of its track. */
export function Loco({ color, progress }: { color: string; progress: number }) {
    const p = Math.max(0, Math.min(1, progress));
    return (
        <div className="st2-loco" style={{ left: `calc(${p.toFixed(3)} * (100% - 74px))` }}>
            <svg viewBox="0 0 96 64" width="74" height="49">
                <defs>
                    <linearGradient id={`locoBody-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                        <stop offset="35%" stopColor={color} />
                        <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
                    </linearGradient>
                </defs>
                <rect x="16" y="4" width="12" height="14" rx="2" fill="#4a555f" />
                <rect x="13" y="1" width="18" height="5" rx="2.5" fill="#333b42" />
                <rect x="8" y="17" width="52" height="22" rx="6" fill={`url(#locoBody-${color.replace('#', '')})`} />
                <rect x="58" y="8" width="30" height="31" rx="5" fill={color} />
                <rect x="64" y="14" width="18" height="15" rx="2" fill="#bfe9ff" stroke="#5b666e" strokeWidth="1.5" />
                <path d="M8 39 L0 52 L24 52 Z" fill="#7a8791" />
                <circle cx="22" cy="52" r="9" fill="#2b3238" />
                <circle cx="22" cy="52" r="3.5" fill="#8d99a3" />
                <circle cx="46" cy="52" r="7" fill="#2b3238" />
                <circle cx="46" cy="52" r="3" fill="#8d99a3" />
                <circle cx="74" cy="52" r="10" fill="#2b3238" />
                <circle cx="74" cy="52" r="4" fill="#8d99a3" />
                <circle cx="12" cy="21" r="3" fill="#ffe066" />
            </svg>
        </div>
    );
}

/** A cargo car that trails the locomotive. */
export function Wagon({ color }: { color: string }) {
    return (
        <svg viewBox="0 0 62 46" width="46" height="34" aria-hidden="true">
            <rect x="3" y="8" width="56" height="26" rx="4" fill={color} />
            <rect x="3" y="8" width="56" height="7" rx="3" fill="#ffffff" opacity="0.25" />
            <rect x="10" y="16" width="42" height="10" rx="2" fill="#000000" opacity="0.18" />
            <circle cx="16" cy="37" r="6" fill="#2b3238" />
            <circle cx="46" cy="37" r="6" fill="#2b3238" />
            <circle cx="16" cy="37" r="2.4" fill="#8d99a3" />
            <circle cx="46" cy="37" r="2.4" fill="#8d99a3" />
        </svg>
    );
}

/** One chunky piece cell. */
/** A glossy tile, the same look for the belt, the frame and the drag ghost. */
// ---------------------------------------------------------------------------
// 3D blocks: every square is shaded like a solid cube, and each colour also
// carries its own faint pattern so colour-blind players can tell them apart.
// ---------------------------------------------------------------------------

function parseHex(color: string): [number, number, number] {
    const h = color.replace('#', '');
    const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Lighten (positive) or darken (negative) a colour. */
export function shade(color: string, amount: number): string {
    const [r, g, b] = parseHex(color);
    const f = (v: number) => Math.max(0, Math.min(255, Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount))));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export function hexA(color: string, a: number): string {
    const [r, g, b] = parseHex(color);
    return `rgba(${r},${g},${b},${a})`;
}

const W = (a: number) => `rgba(255,255,255,${a})`;
const B = (a: number) => `rgba(0,0,0,${a})`;

/** One texture per palette colour, in the same order as PALETTE. */
const PATTERNS: Array<{ img: string; size: string }> = [
    { img: `repeating-linear-gradient(45deg, ${W(0.17)} 0 2px, transparent 2px 8px)`, size: 'auto' },
    { img: `radial-gradient(circle at 50% 50%, ${W(0.14)} 0 1.6px, transparent 2px)`, size: '7px 7px' },
    { img: `repeating-linear-gradient(45deg, ${W(0.14)} 0 1.5px, transparent 1.5px 7px), repeating-linear-gradient(-45deg, ${W(0.14)} 0 1.5px, transparent 1.5px 7px)`, size: 'auto, auto' },
    { img: `repeating-linear-gradient(90deg, ${W(0.18)} 0 2px, transparent 2px 7px)`, size: 'auto' },
    { img: `radial-gradient(circle at 50% 50%, transparent 0 2.2px, ${W(0.18)} 2.2px 3.2px, transparent 3.4px)`, size: '8px 8px' },
    { img: `repeating-linear-gradient(0deg, ${W(0.17)} 0 2px, transparent 2px 7px)`, size: 'auto' },
    { img: `repeating-linear-gradient(135deg, ${W(0.15)} 0 2px, transparent 2px 9px)`, size: 'auto' },
    { img: `repeating-linear-gradient(0deg, ${W(0.14)} 0 1px, transparent 1px 7px), repeating-linear-gradient(90deg, ${W(0.14)} 0 1px, transparent 1px 7px)`, size: 'auto, auto' },
    { img: `radial-gradient(circle at 30% 30%, ${W(0.22)} 0 1.4px, transparent 1.8px), radial-gradient(circle at 80% 80%, ${W(0.22)} 0 1.4px, transparent 1.8px)`, size: '9px 9px, 9px 9px' },
    { img: `repeating-linear-gradient(45deg, ${B(0.1)} 0 2px, transparent 2px 8px)`, size: 'auto' },
];

export function patternOf(color: string): { img: string; size: string } {
    const i = PALETTE.findIndex((c) => c.toLowerCase() === color.toLowerCase());
    return PATTERNS[(i < 0 ? 0 : i) % PATTERNS.length];
}

export type BlockMode = 'hole' | 'filled' | 'piece';

/** A square as a shaded 3D block (filled, piece) or a sunken socket (hole). */
export function blockStyle(color: string, cell: number, mode: BlockMode): React.CSSProperties {
    const pat = patternOf(color);
    const b = Math.max(1, Math.round(cell * 0.11));
    const radius = Math.max(2, Math.round(cell * 0.16));

    if (mode === 'hole') {
        // the picture, laid flat and slightly recessed so a placed block pops out
        return {
            backgroundImage: `${pat.img}, linear-gradient(180deg, ${shade(color, -0.06)} 0%, ${color} 42%, ${shade(color, -0.22)} 100%)`,
            backgroundSize: `${pat.size}, auto`,
            boxShadow: `inset 0 0 0 1px ${B(0.3)}, inset 0 ${Math.round(b * 1.4)}px ${b * 2}px ${B(0.4)}`,
            borderRadius: radius,
        };
    }

    const body = `linear-gradient(158deg, ${shade(color, 0.62)} 0%, ${shade(color, 0.3)} 24%, ${shade(color, 0.04)} 52%, ${shade(color, -0.26)} 100%)`;
    const lip = `inset 0 ${b}px 0 ${W(0.6)}, inset ${b}px 0 0 ${W(0.32)}, inset 0 -${Math.round(b * 1.6)}px 0 ${shade(color, -0.5)}, inset -${b}px 0 0 ${shade(color, -0.34)}`;

    if (mode === 'piece') {
        return {
            backgroundImage: `${pat.img}, ${body}`,
            backgroundSize: `${pat.size}, auto`,
            boxShadow: `${lip}, 0 ${b * 2}px 0 ${shade(color, -0.58)}, 0 ${b * 3}px ${b * 3}px ${B(0.55)}`,
            borderRadius: radius,
        };
    }

    return {
        backgroundImage: `${pat.img}, ${body}`,
        backgroundSize: `${pat.size}, auto`,
        boxShadow: `${lip}, 0 1px 2px ${B(0.6)}`,
        borderRadius: radius,
    };
}

export function tileBg(color: string): string {
    return `linear-gradient(158deg, ${shade(color, 0.5)} 0%, ${shade(color, 0.12)} 30%, ${color} 52%, ${shade(color, -0.22)} 100%)`;
}

export function PieceView({ piece, cells, cell, gap = 2 }: { piece: Piece; cells?: Cell[]; cell: number; gap?: number }) {
    const cs = cells ?? piece.cells;
    const w = Math.max(...cs.map((c) => c.c)) + 1;
    const h = Math.max(...cs.map((c) => c.r)) + 1;
    return (
        <div className="st3-piece" style={{ width: w * cell + (w - 1) * gap, height: h * cell + (h - 1) * gap }}>
            {cs.map((c, i) => (
                <span
                    key={`${c.r}:${c.c}`}
                    className="st3-tile"
                    style={{
                        left: c.c * (cell + gap),
                        top: c.r * (cell + gap),
                        width: cell,
                        height: cell,
                        ...blockStyle(piece.color, cell, 'piece'),
                    }}
                >
                    {i === 0 && piece.power === 'star' && <i className="st3-power">★</i>}
                    {i === 0 && piece.power === 'bomb' && <i className="st3-power">💣</i>}
                </span>
            ))}
        </div>
    );
}

export function Signal({ done }: { done: boolean }) {
    return (
        <span className={`st2-signal${done ? ' is-done' : ''}`} aria-hidden="true">
            <i className="is-red" />
            <i className="is-green" />
        </span>
    );
}
