// ============================================================================
// Shape Train v3 — the board: frames of vivid mosaic, tetromino pieces on the
// belt, rotate and flip before you drop, hints, power-ups and the result card.
// ============================================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Backdrop, blockStyle, Loco, PieceView, Signal, Wagon } from './art';
import {
    Cell, Lang, Level, Orient, Piece, Result, Save, buildLevel, cellsFit, cellsHeight, cellsWidth,
    countFilled, levelScore, makeT, orientCells, panelDone, panelTotal, placeCells, starsFor,
} from './engine';
import { sfx } from './sound';

type BoardProps = {
    levelN: number;
    lang: Lang;
    save: Save;
    onFinish: (r: Result) => void;
    onNext: () => void;
    onRetry: () => void;
    onExit: () => void;
    onSpendHint: () => boolean;
};

type Item = { piece: Piece; panel: number; key: string };
type DragState = { key: string; x: number; y: number; ox: number; oy: number; moved: boolean };

const BELT_SLOTS = 4;

function hexA(hex: string, a: number): string {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
    const n = parseInt(full, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${a})`;
}

export function Board({ levelN, lang, save, onFinish, onNext, onRetry, onExit, onSpendHint }: BoardProps) {
    const t = makeT(lang);
    const level: Level = useMemo(() => buildLevel(levelN), [levelN]);

    const allPieces: Item[] = useMemo(
        () => level.panels.flatMap((panel, pi) => panel.pieces.map((p) => ({ piece: p, panel: pi, key: `${pi}:${p.id}` }))),
        [level],
    );
    const byKey = useMemo(() => new Map(allPieces.map((it) => [it.key, it])), [allPieces]);

    const [filleds, setFilleds] = useState<boolean[][][]>(() =>
        level.panels.map((p) => p.grid.map((row, r) => row.map((_, c) => p.blocked[r][c]))),
    );
    const [queue, setQueue] = useState<string[]>(() => allPieces.map((x) => x.key));
    const [orients, setOrients] = useState<Record<string, Orient>>({});
    const [selected, setSelected] = useState<string | null>(null);
    const [drag, setDrag] = useState<DragState | null>(null);
    const [hover, setHover] = useState<{ panel: number; r: number; c: number } | null>(null);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [mistakes, setMistakes] = useState(0);
    const [timeLeft, setTimeLeft] = useState(level.timeLimit);
    const [result, setResult] = useState<Result | null>(null);
    const [hintCells, setHintCells] = useState<Array<{ panel: number; r: number; c: number }>>([]);
    const [badCells, setBadCells] = useState<string[]>([]);
    const [flash, setFlash] = useState('');

    const doneRef = useRef(false);
    const startedRef = useRef(Date.now());
    const frameRefs = useRef<Array<HTMLDivElement | null>>([]);
    const dragRef = useRef<DragState | null>(null);

    // ---- geometry --------------------------------------------------------
    const [vp, setVp] = useState(() => ({
        w: typeof window === 'undefined' ? 390 : window.innerWidth,
        h: typeof window === 'undefined' ? 780 : window.innerHeight,
    }));
    useEffect(() => {
        const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
        window.addEventListener('resize', on);
        window.addEventListener('orientationchange', on);
        return () => {
            window.removeEventListener('resize', on);
            window.removeEventListener('orientationchange', on);
        };
    }, []);

    const panels = level.panels;
    const vertical = panels[0].orient === 'v';
    const gridCols = vertical ? panels.reduce((n, p) => n + p.cols, 0) : Math.max(...panels.map((p) => p.cols));
    const gridRows = vertical ? Math.max(...panels.map((p) => p.rows)) : panels.reduce((n, p) => n + p.rows, 0);
    const gapPx = 8;
    const availW = Math.min(vp.w, 460) - 16;
    const availH = Math.max(190, vp.h - 330);
    const cell = Math.max(
        10,
        Math.min(
            46,
            Math.floor(Math.min(
                (availW - gapPx * Math.max(0, panels.length - 1)) / gridCols,
                (availH - gapPx * Math.max(0, panels.length - 1)) / gridRows,
            )),
        ),
    );
    const beltCell = Math.max(9, Math.min(19, Math.floor(cell * 0.56)));
    const lift = Math.max(34, Math.round(cell * 1.5));

    const orientOf = (key: string): Orient => orients[key] ?? { rot: 0, flip: false };
    const cellsOf = (it: Item): Cell[] => {
        const o = orientOf(it.key);
        return orientCells(it.piece.cells, o.rot, o.flip);
    };
    const activeKey = selected ?? queue[0] ?? null;

    const cellAt = (x: number, y: number) => {
        for (let i = 0; i < panels.length; i++) {
            const el = frameRefs.current[i];
            if (!el) continue;
            const box = el.getBoundingClientRect();
            if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
            const r = Math.min(panels[i].rows - 1, Math.max(0, Math.floor((y - box.top) / cell)));
            const raw = Math.min(panels[i].cols - 1, Math.max(0, Math.floor((x - box.left) / cell)));
            // in Arabic the grid runs right to left, so column 0 sits on the right edge
            const c = lang === 'ar' ? panels[i].cols - 1 - raw : raw;
            return { panel: i, r, c };
        }
        return null;
    };

    const say = (msg: string, ms = 1600) => {
        setFlash(msg);
        window.setTimeout(() => setFlash(''), ms);
    };

    // ---- placing ---------------------------------------------------------
    function place(key: string, at: { panel: number; r: number; c: number } | null) {
        if (result || doneRef.current) return;
        const item = byKey.get(key);
        if (!item || !at) return;
        if (at.panel !== item.panel) {
            say(t('القطعة دي للإطار التاني', 'That piece belongs to the other frame'));
            return;
        }
        const pi = item.panel;
        const panel = panels[pi];
        const cells = cellsOf(item);
        const anchors = cells.map((cl) => ({ r: at.r - cl.r, c: at.c - cl.c }));
        const fits = (r: number, c: number) => cellsFit(panel, filleds[pi], cells, item.piece.color, r, c);
        let spot: { r: number; c: number } | null = null;
        for (const a of anchors) {
            if (fits(a.r, a.c)) { spot = { r: a.r, c: a.c }; break; }
        }
        // a finger is not a pixel: let a near miss fall into place
        for (let d = 1; d <= 2 && !spot; d++) {
            for (let dr = -d; dr <= d && !spot; dr++) {
                for (let dc = -d; dc <= d && !spot; dc++) {
                    if (Math.max(Math.abs(dr), Math.abs(dc)) !== d) continue;
                    for (const a of anchors) {
                        if (fits(a.r + dr, a.c + dc)) { spot = { r: a.r + dr, c: a.c + dc }; break; }
                    }
                }
            }
        }
        if (!spot) {
            setMistakes((m) => m + 1);
            setCombo(0);
            setScore((s) => Math.max(0, s - 6));
            sfx.wrong();
            const base = anchors[0] ?? { r: at.r, c: at.c };
            setBadCells(cells.map((cl) => `${pi}:${base.r + cl.r}:${base.c + cl.c}`));
            window.setTimeout(() => setBadCells([]), 460);
            return;
        }

        let next = placeCells(filleds[pi], cells, spot.r, spot.c);
        let bonus = 0;
        let msg = '';

        if (item.piece.power === 'bomb') {
            const free = next.map((row, r) => row.map((v, c) => !v && !panel.blocked[r][c]));
            let blast: Cell | null = null;
            for (const cl of cells) {
                const rr = spot.r + cl.r;
                const cc = spot.c + cl.c;
                const around = [{ r: rr + 1, c: cc }, { r: rr - 1, c: cc }, { r: rr, c: cc + 1 }, { r: rr, c: cc - 1 }];
                for (const s of around) {
                    if (s.r < 0 || s.c < 0 || s.r >= panel.rows || s.c >= panel.cols) continue;
                    if (free[s.r][s.c]) { blast = s; break; }
                }
                if (blast) break;
            }
            if (blast) {
                next = next.map((row) => row.slice());
                next[blast.r][blast.c] = true;
                msg = t('قنبلة! مربع زيادة', 'Bomb! one extra square');
            }
        }
        if (item.piece.power === 'star') {
            bonus += 60;
            msg = t('نجمة! +٦٠', 'Star! +60');
        }

        // any piece whose squares are now covered can never be placed again
        const alsoDone: string[] = [];
        allPieces.forEach((other) => {
            if (other.panel !== pi || other.key === key || alsoDone.includes(other.key)) return;
            const home = other.piece.home;
            const touched = other.piece.cells.some((cl) => next[home.r + cl.r][home.c + cl.c]);
            if (!touched) return;
            other.piece.cells.forEach((cl) => { next[home.r + cl.r][home.c + cl.c] = true; });
            alsoDone.push(other.key);
        });
        if (alsoDone.length) bonus += 25 * alsoDone.length;

        const nextFilleds = filleds.map((f, i) => (i === pi ? next : f));
        setFilleds(nextFilleds);
        setQueue((q) => q.filter((k) => k !== key && !alsoDone.includes(k)));
        setOrients((o) => {
            const copy = { ...o };
            delete copy[key];
            return copy;
        });
        setCombo((n) => n + 1);
        setScore((s) => s + 12 + Math.min(30, combo * 4) + bonus);
        setSelected(null);
        setHover(null);
        sfx.place();
        if (msg) say(msg);

        const finished = panels.every((p, i) => panelDone(p, nextFilleds[i]));
        if (finished) {
            doneRef.current = true;
            const left = Math.max(0, level.timeLimit - (Date.now() - startedRef.current) / 1000);
            const stars = starsFor(mistakes, left, level.timeLimit);
            const res: Result = {
                level: level.n,
                win: true,
                score: score + levelScore(level, mistakes, left, stars) + bonus,
                stars,
                pieces: allPieces.length,
                mistakes,
                timeMs: Date.now() - startedRef.current,
            };
            window.setTimeout(() => {
                setResult(res);
                sfx.win();
                onFinish(res);
            }, 420);
        }
    }

    // ---- drag and tap ----------------------------------------------------
    const startDrag = (e: React.PointerEvent<HTMLDivElement>, key: string) => {
        if (result || doneRef.current) return;
        e.preventDefault();
        setSelected(key);
        const el = e.currentTarget;
        const pid = e.pointerId;
        try { el.setPointerCapture(pid); } catch { /* older webviews */ }
        const d: DragState = { key, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, moved: false };
        dragRef.current = d;
        setDrag(d);

        let closed = false;
        const detach = () => {
            el.removeEventListener('pointermove', onPointerMove);
            el.removeEventListener('pointerup', onPointerUp);
            el.removeEventListener('pointercancel', onPointerCancel);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('pointercancel', onPointerCancel);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            window.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('touchend', onTouchEnd);
            window.removeEventListener('touchcancel', onTouchCancel);
        };

        const move = (x: number, y: number) => {
            const cur = dragRef.current;
            if (!cur) return;
            cur.x = x;
            cur.y = y;
            if (Math.abs(x - cur.ox) + Math.abs(y - cur.oy) > 6) cur.moved = true;
            setDrag({ ...cur });
            setHover(cur.moved ? cellAt(x, y - lift) : null);
        };

        const drop = (x: number, y: number, cancelled: boolean) => {
            if (closed) return;
            closed = true;
            try { el.releasePointerCapture(pid); } catch { /* ignore */ }
            detach();
            const cur = dragRef.current;
            dragRef.current = null;
            setDrag(null);
            setHover(null);
            if (!cur) return;
            const px = x || cur.x;
            const py = y || cur.y;
            if (Math.abs(px - cur.ox) + Math.abs(py - cur.oy) > 6) cur.moved = true;
            if (!cur.moved) {
                if (!cancelled) sfx.tap();
                return;
            }
            place(cur.key, cellAt(px, py - lift));
        };

        const onPointerMove = (ev: PointerEvent) => move(ev.clientX, ev.clientY);
        const onPointerUp = (ev: PointerEvent) => drop(ev.clientX, ev.clientY, false);
        const onPointerCancel = (ev: PointerEvent) => drop(ev.clientX, ev.clientY, true);
        const onMouseMove = (ev: MouseEvent) => move(ev.clientX, ev.clientY);
        const onMouseUp = (ev: MouseEvent) => drop(ev.clientX, ev.clientY, false);
        const touchPoint = (ev: TouchEvent) => {
            const t = ev.touches[0] ?? ev.changedTouches[0];
            return t ? { x: t.clientX, y: t.clientY } : null;
        };
        const onTouchMove = (ev: TouchEvent) => {
            const p = touchPoint(ev);
            if (p) move(p.x, p.y);
        };
        const onTouchEnd = (ev: TouchEvent) => {
            const p = touchPoint(ev);
            drop(p ? p.x : 0, p ? p.y : 0, false);
        };
        const onTouchCancel = (ev: TouchEvent) => {
            const p = touchPoint(ev);
            drop(p ? p.x : 0, p ? p.y : 0, true);
        };

        el.addEventListener('pointermove', onPointerMove);
        el.addEventListener('pointerup', onPointerUp);
        el.addEventListener('pointercancel', onPointerCancel);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerCancel);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        window.addEventListener('touchmove', onTouchMove, { passive: true });
        window.addEventListener('touchend', onTouchEnd);
        window.addEventListener('touchcancel', onTouchCancel);
    };

    const onCellTap = (pi: number, r: number, c: number) => {
        if (result || doneRef.current) return;
        if (!activeKey) return;
        place(activeKey, { panel: pi, r, c });
    };

    // ---- turning a piece -------------------------------------------------
    const turn = (dir: 1 | -1) => {
        if (!activeKey || result) return;
        setSelected(activeKey);
        setOrients((o) => {
            const cur = o[activeKey] ?? { rot: 0, flip: false };
            return { ...o, [activeKey]: { rot: ((cur.rot + dir) % 4 + 4) % 4, flip: cur.flip } };
        });
        sfx.tap();
    };
    const mirror = () => {
        if (!activeKey || result) return;
        setSelected(activeKey);
        setOrients((o) => {
            const cur = o[activeKey] ?? { rot: 0, flip: false };
            return { ...o, [activeKey]: { rot: cur.rot, flip: !cur.flip } };
        });
        sfx.tap();
    };

    const returnPiece = () => {
        if (!queue.length) return;
        sfx.tap();
        setQueue((q) => [...q.slice(1), q[0]]);
        setSelected(null);
    };

    const askHint = () => {
        if (result || doneRef.current || !activeKey) return;
        const item = byKey.get(activeKey);
        if (!item) return;
        const panel = panels[item.panel];
        const turns: Orient[] = [
            { rot: 0, flip: false }, { rot: 1, flip: false }, { rot: 2, flip: false }, { rot: 3, flip: false },
            { rot: 0, flip: true }, { rot: 1, flip: true }, { rot: 2, flip: true }, { rot: 3, flip: true },
        ];
        for (const o of turns) {
            const cells = orientCells(item.piece.cells, o.rot, o.flip);
            let found: { r: number; c: number } | null = null;
            for (let r = 0; r <= panel.rows - cellsHeight(cells) && !found; r++) {
                for (let c = 0; c <= panel.cols - cellsWidth(cells) && !found; c++) {
                    if (cellsFit(panel, filleds[item.panel], cells, item.piece.color, r, c)) found = { r, c };
                }
            }
            if (!found) continue;
            if (!onSpendHint()) {
                say(t('لا توجد تلميحات كافية', 'Not enough hints'));
                return;
            }
            sfx.tap();
            setSelected(item.key);
            setOrients((prev) => ({ ...prev, [item.key]: o }));
            setHintCells(cells.map((cl) => ({ panel: item.panel, r: found!.r + cl.r, c: found!.c + cl.c })));
            window.setTimeout(() => setHintCells([]), 3200);
            return;
        }
    };

    // ---- keyboard --------------------------------------------------------
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'ArrowUp' || e.key === 'r' || e.key === 'R') { turn(1); e.preventDefault(); }
            if (e.key === 'ArrowDown') { turn(-1); e.preventDefault(); }
            if (e.key === 'f' || e.key === 'F') { mirror(); e.preventDefault(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeKey, result]);

    // ---- clock -----------------------------------------------------------
    useEffect(() => {
        const id = window.setInterval(() => {
            if (doneRef.current) return;
            const left = level.timeLimit - (Date.now() - startedRef.current) / 1000;
            setTimeLeft(Math.max(0, left));
            if (left <= 0) {
                doneRef.current = true;
                const res: Result = {
                    level: level.n, win: false, score, stars: 0,
                    pieces: allPieces.length, mistakes, timeMs: Date.now() - startedRef.current,
                };
                setResult(res);
                sfx.lose();
                onFinish(res);
            }
        }, 200);
        return () => window.clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [level]);

    // ---- preview under the finger ---------------------------------------
    const preview = useMemo(() => {
        const set = new Set<string>();
        if (!drag || !hover) return set;
        const item = byKey.get(drag.key);
        if (!item || hover.panel !== item.panel) return set;
        const cells = cellsOf(item);
        const anchors = cells.map((cl) => ({ r: hover.r - cl.r, c: hover.c - cl.c }));
        const spot = anchors.find((a) => cellsFit(panels[item.panel], filleds[item.panel], cells, item.piece.color, a.r, a.c));
        if (!spot) return set;
        cells.forEach((cl) => set.add(`${item.panel}:${spot.r + cl.r}:${spot.c + cl.c}`));
        return set;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [drag, hover, orients, filleds]);

    const dragItem = drag ? byKey.get(drag.key) : null;
    const belt = queue.slice(0, BELT_SLOTS);
    const progress = panels.reduce((sum, p, i) => sum + (panelTotal(p) ? countFilled(filleds[i]) / panelTotal(p) : 0), 0) / panels.length;
    const timePct = Math.max(0, Math.min(1, timeLeft / level.timeLimit));
    const clock = `${Math.floor(timeLeft / 60)}:${String(Math.floor(timeLeft % 60)).padStart(2, '0')}`;

    return (
        <div className="st2-play st3-root" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <div className="st2-topbar">
                <div className="st2-city">{lang === 'ar' ? level.cityAr : level.cityEn}</div>
                <div className="st2-world">{t('لعبة تركيب صور', 'Picture puzzle')}</div>
                <div className="st2-clock">{clock}</div>
                <div className="st2-signals">
                    {panels.map((p, i) => <Signal key={p.id} done={panelDone(p, filleds[i])} />)}
                </div>
            </div>

            <div className={`st3-stage${vertical ? ' is-row' : ' is-col'}`} style={{ gap: gapPx }}>
                <Backdrop world={level.world} />
                {panels.map((panel, pi) => (
                    <div
                        key={panel.id}
                        className="st3-frame"
                        ref={(el) => { frameRefs.current[pi] = el; }}
                        style={{
                            width: panel.cols * cell,
                            height: panel.rows * cell,
                            borderColor: panel.border,
                            boxShadow: `0 0 0 2px #0006, 0 0 18px ${hexA(panel.border, 0.55)}, inset 0 0 0 2px #00000055`,
                        }}
                    >
                        <div
                            className="st3-grid"
                            style={{ gridTemplateColumns: `repeat(${panel.cols}, ${cell}px)`, gridAutoRows: `${cell}px` }}
                        >
                            {panel.grid.map((row, r) => row.map((color, c) => {
                                const isBlocked = panel.blocked[r][c];
                                const isFilled = filleds[pi][r][c];
                                const key = `${pi}:${r}:${c}`;
                                const isPreview = preview.has(key);
                                const isHint = hintCells.some((h) => h.panel === pi && h.r === r && h.c === c);
                                const isBad = badCells.includes(key);
                                const style: React.CSSProperties = isBlocked
                                    ? {
                                        background: 'linear-gradient(158deg,#3a414d 0%,#222934 55%,#0d1117 100%)',
                                        boxShadow: 'inset 0 2px 0 #ffffff26, inset 0 -2px 0 #000000aa, inset 0 0 0 1px #00000088',
                                        borderRadius: Math.max(2, Math.round(cell * 0.18)),
                                    }
                                    : isFilled
                                        ? blockStyle(color, cell, 'filled')
                                        : blockStyle(color, cell, 'hole');
                                return (
                                    <div
                                        key={key}
                                        className={[
                                            'st3-cell',
                                            isPreview ? 'is-preview' : '',
                                            isHint ? 'is-hint' : '',
                                            isBad ? 'is-bad' : '',
                                        ].join(' ')}
                                        style={style}
                                        onClick={() => onCellTap(pi, r, c)}
                                    />
                                );
                            }))}
                        </div>
                    </div>
                ))}
            </div>

            <div className="st2-rail st3-rail">
                <Loco color={panels[0].loco} progress={progress} />
                <span className="st2-sleepers" />
                <span className="st2-railbar is-top" />
                <span className="st2-railbar is-bottom" />
                <div className="st2-wagons st3-wagons">
                    {panels[0].cars.map((color, i) => <Wagon key={i} color={color} />)}
                </div>
            </div>

            <div className="st3-beltzone">
                <div className="st3-belt">
                    <span className="st3-belt-surface" />
                    {Array.from({ length: BELT_SLOTS }).map((_, i) => {
                        const key = belt[i];
                        const item = key ? byKey.get(key) : null;
                        return (
                            <div
                                key={i}
                                className={`st3-slot${selected === key ? ' is-picked' : ''}`}
                                onPointerDown={(e) => { if (key) startDrag(e, key); }}
                            >
                                {item && <PieceView piece={item.piece} cells={cellsOf(item)} cell={beltCell} gap={2} />}
                            </div>
                        );
                    })}
                </div>
                <div className="st3-tools">
                    <button className="st3-tool" onClick={() => turn(1)} title={t('تدوير', 'Rotate')} aria-label={t('تدوير', 'Rotate')}>↻</button>
                    <button className="st3-tool" onClick={mirror} title={t('قلب', 'Flip')} aria-label={t('قلب', 'Flip')}>⇄</button>
                    <button className="st3-tool" onClick={returnPiece} title={t('إرجاع القطعة', 'Return piece')} aria-label={t('إرجاع القطعة', 'Return piece')}>↩</button>
                </div>
            </div>

            <div className="st2-bottombar">
                <div className="st2-score">{score}</div>
                <div className="st2-level">{t('مرحلة', 'Level')} {level.n}</div>
                <button className="st2-btn is-small" onClick={askHint} disabled={!!result}>{t('تلميح', 'Hint')} {save.hints}</button>
                <button className="st2-btn is-small" onClick={onExit}>{t('القائمة', 'Menu')}</button>
            </div>
            <p className="st2-credit">{t('تصميم وتطوير: أمين سيد · 01111201009', 'Designed and built by Amin Sayed · 01111201009')}</p>
            <div className="st2-timerbar" aria-hidden="true"><i style={{ width: `${timePct * 100}%` }} /></div>

            {flash && <div className="st2-flash">{flash}</div>}

            {drag && dragItem && (
                <div className="st3-ghost" style={{ left: drag.x, top: drag.y - lift }}>
                    <PieceView piece={dragItem.piece} cells={cellsOf(dragItem)} cell={cell} gap={1} />
                </div>
            )}

            {result && (
                <div className="st2-over">
                    <div className="st2-over-card">
                        <h3>{result.win ? t('وصل القطار!', 'Train arrived!') : t('خلص الوقت', 'Out of time')}</h3>
                        <div className="st2-stars">
                            {[1, 2, 3].map((s) => <span key={s} className={s <= result.stars ? 'st2-star is-on' : 'st2-star'}>★</span>)}
                        </div>
                        <div className="st2-over-score">{result.score}</div>
                        <p className="st2-over-note">
                            {result.pieces} {t('قطعة', 'pieces')} · {result.mistakes} {t('خطأ', 'mistakes')}
                        </p>
                        <div className="st2-over-actions">
                            {result.win
                                ? <button className="st2-btn is-primary" onClick={onNext}>{t('المرحلة التالية', 'Next level')}</button>
                                : <button className="st2-btn is-primary" onClick={onRetry}>{t('حاول مرة أخرى', 'Try again')}</button>}
                            <button className="st2-btn" onClick={onExit}>{t('القائمة', 'Menu')}</button>
                        </div>
                    </div>
                </div>
            )}

            <div className="st2-credit-bar" aria-hidden="true" style={{ opacity: 0, height: 0 }} />
            <span style={{ display: 'none' }}>{progress.toFixed(3)}</span>
        </div>
    );
}
