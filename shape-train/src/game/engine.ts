// ============================================================================
// Shape Train v3 — engine: vivid mosaic frames, real tetromino pieces,
// rotation and flipping. Colours, shapes and level cutting are all original.
// ============================================================================

export type Lang = 'ar' | 'en';
export type Cell = { r: number; c: number };
export type Power = 'star' | 'bomb' | null;
export type Orient = { rot: number; flip: boolean };

export type Piece = {
    id: number;
    color: string;
    cells: Cell[];
    w: number;
    h: number;
    home: Cell;
    power: Power;
    shape: string;
};

export type World = 'grass' | 'snow' | 'desert' | 'city' | 'yard';

export type Panel = {
    id: number;
    cols: number;
    rows: number;
    grid: string[][];
    blocked: boolean[][];
    pieces: Piece[];
    border: string;
    loco: string;
    cars: string[];
    orient: 'h' | 'v';
};

export type Level = {
    n: number;
    cityAr: string;
    cityEn: string;
    world: World;
    panels: Panel[];
    timeLimit: number;
};

export const PALETTE = [
    '#e8139a', '#e8232b', '#ff8a00', '#ffd400',
    '#12c64a', '#17d8e8', '#2f6bff', '#a34bff',
    '#ff77c8', '#f2f6fb',
];

const BORDERS = ['#22c55e', '#8b5cf6', '#f59e0b'];
const LOCOS = ['#e11d48', '#1d4ed8', '#ea580c', '#0d9488'];
const CAR_COLORS = ['#64748b', '#8d6e63', '#457b9d', '#6d597a'];

const CITIES: Array<{ ar: string; en: string }> = [
    { ar: 'القاهرة', en: 'Cairo' },
    { ar: 'الجيزة', en: 'Giza' },
    { ar: 'الإسكندرية', en: 'Alexandria' },
    { ar: 'بورسعيد', en: 'Port Said' },
    { ar: 'أسوان', en: 'Aswan' },
    { ar: 'الأقصر', en: 'Luxor' },
    { ar: 'الغردقة', en: 'Hurghada' },
    { ar: 'مرسى مطروح', en: 'Marsa Matruh' },
    { ar: 'طنطا', en: 'Tanta' },
    { ar: 'أسيوط', en: 'Asyut' },
    { ar: 'السويس', en: 'Suez' },
    { ar: 'شرم الشيخ', en: 'Sharm El Sheikh' },
];

export const WORLDS: World[] = ['grass', 'snow', 'desert', 'city', 'yard'];

export function worldName(w: World, lang: Lang): string {
    const names: Record<World, [string, string]> = {
        grass: ['حقول خضراء', 'Green fields'],
        snow: ['ثلج وجبال', 'Snow and mountains'],
        desert: ['صحراء ورمل', 'Desert sand'],
        city: ['شارع مدينة', 'City street'],
        yard: ['حوش القطارات', 'Rail yard'],
    };
    return lang === 'ar' ? names[w][0] : names[w][1];
}

export function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function shuffle<T>(items: T[], rnd: () => number): T[] {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        const t = out[i];
        out[i] = out[j];
        out[j] = t;
    }
    return out;
}

const SHAPES: Record<string, Cell[]> = {
    O: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 0 }, { r: 1, c: 1 }],
    I: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }],
    L: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 2, c: 1 }],
    J: [{ r: 0, c: 1 }, { r: 1, c: 1 }, { r: 2, c: 1 }, { r: 2, c: 0 }],
    T: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 1 }],
    S: [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 0 }, { r: 1, c: 1 }],
    Z: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 1 }, { r: 1, c: 2 }],
    I3: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }],
    L3: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 1, c: 1 }],
    D: [{ r: 0, c: 0 }, { r: 0, c: 1 }],
    S1: [{ r: 0, c: 0 }],
};

const FOUR = ['O', 'I', 'L', 'J', 'T', 'S', 'Z'];
const THREE = ['I3', 'L3'];
const TWO = ['D'];

export function orientCells(cells: Cell[], rot: number, flip: boolean): Cell[] {
    let out = cells.map((c) => ({ r: c.r, c: flip ? -c.c : c.c }));
    const turns = ((rot % 4) + 4) % 4;
    for (let i = 0; i < turns; i++) out = out.map((c) => ({ r: c.c, c: -c.r }));
    const minR = Math.min(...out.map((c) => c.r));
    const minC = Math.min(...out.map((c) => c.c));
    return out.map((c) => ({ r: c.r - minR, c: c.c - minC }));
}

export function cellsWidth(cells: Cell[]): number {
    return Math.max(...cells.map((c) => c.c)) + 1;
}

export function cellsHeight(cells: Cell[]): number {
    return Math.max(...cells.map((c) => c.r)) + 1;
}

type PanelPlan = { cols: number; rows: number; orient: 'h' | 'v' };

const LAYOUTS: PanelPlan[][] = [
    [{ cols: 12, rows: 8, orient: 'h' }],
    [{ cols: 16, rows: 8, orient: 'h' }],
    [{ cols: 8, rows: 12, orient: 'v' }],
    [{ cols: 12, rows: 12, orient: 'h' }],
    [{ cols: 8, rows: 8, orient: 'v' }, { cols: 8, rows: 8, orient: 'v' }],
    [{ cols: 16, rows: 12, orient: 'h' }],
    [{ cols: 12, rows: 8, orient: 'h' }, { cols: 12, rows: 8, orient: 'h' }],
    [{ cols: 8, rows: 12, orient: 'v' }, { cols: 8, rows: 12, orient: 'v' }],
    [{ cols: 16, rows: 8, orient: 'h' }],
    [{ cols: 12, rows: 12, orient: 'h' }],
];

export function panelPlan(n: number): PanelPlan[] {
    return LAYOUTS[(Math.max(1, n) - 1) % LAYOUTS.length];
}

export function panelShape(n: number): { cols: number; rows: number } {
    const p = panelPlan(n)[0];
    return { cols: p.cols, rows: p.rows };
}

export function panelCount(n: number): number {
    return panelPlan(n).length;
}

const RECIPES: string[][] = [
    ['O', 'L', 'J', 'T', 'S', 'Z'],
    ['O', 'L', 'J', 'T', 'S', 'Z'],
    ['L', 'J', 'T', 'S', 'Z'],
    ['L', 'J', 'T', 'S', 'Z'],
    ['O', 'O', 'L', 'J', 'T', 'S', 'Z'],
    ['T', 'S', 'Z', 'L', 'J'],
    ['I', 'L', 'J', 'T', 'S', 'Z'],
    ['I3', 'L3', 'T', 'S', 'Z', 'O'],
    ['O', 'I3', 'L3', 'L', 'J'],
];

/** Shapes we like to see on the belt, most wanted first. */
const PREF: Record<string, number> = { O: 0, L: 1, J: 1, T: 2, S: 2, Z: 2, I3: 3, L3: 3, I: 5, S1: 9 };
/** Relative odds that the cutter reaches for a shape first. */
const WEIGHT: Record<string, number> = { O: 1, L: 1, J: 1.15, T: 1.12, S: 1.3, Z: 1.3, I: 1.95, I3: 1.3, L3: 1.3, S1: 3 };

/** Cut a small group of cells (up to 16) into whole pieces. */
function cutBox(cells: Cell[], names: string[], rnd: () => number): Piece[] | null {
    for (let attempt = 0; attempt < 4; attempt++) {
        const pool = new Set(cells.map((c) => `${c.r},${c.c}`));
        const out: Piece[] = [];
        let nodes = 0;

        const rec = (): boolean => {
            if (pool.size === 0) return true;
            if (++nodes > 4000) return false;
            const keys = Array.from(pool);
            const pick = keys[Math.floor(rnd() * keys.length)];
            const [fr, fc] = pick.split(',').map(Number);
            const opts: Array<{ name: string; cells: Cell[]; r: number; c: number }> = [];
            const seen = new Set<string>();
            for (const name of names) {
                for (const rot of [0, 1, 2, 3]) {
                    const cs = orientCells(SHAPES[name], rot, false);
                    for (const anchor of cs) {
                        const ar = fr - anchor.r;
                        const ac = fc - anchor.c;
                        if (!cs.every((cl) => pool.has(`${ar + cl.r},${ac + cl.c}`))) continue;
                        const sig = `${name}:${ar}:${ac}:${rot}`;
                        if (seen.has(sig)) continue;
                        seen.add(sig);
                        opts.push({ name, cells: cs, r: ar, c: ac });
                    }
                }
            }
            if (!opts.length) return false;
            // weighted random pick: squares and L/J/T stay common, long bars rare
            const keyed = opts.map((o) => ({ o, k: (WEIGHT[o.name] ?? 1.5) * rnd() }));
            keyed.sort((a, b) => a.k - b.k);
            opts.length = 0;
            keyed.forEach((x) => opts.push(x.o));
            for (const opt of opts) {
                opt.cells.forEach((cl) => pool.delete(`${opt.r + cl.r},${opt.c + cl.c}`));
                out.push({
                    id: 0,
                    color: '#fff',
                    cells: opt.cells,
                    w: cellsWidth(opt.cells),
                    h: cellsHeight(opt.cells),
                    home: { r: opt.r, c: opt.c },
                    power: null,
                    shape: opt.name,
                });
                if (rec()) return true;
                out.pop();
                opt.cells.forEach((cl) => pool.add(`${opt.r + cl.r},${opt.c + cl.c}`));
            }
            return false;
        };

        if (rec()) return out;
    }
    return null;
}

const FOURS = ['O', 'L', 'J', 'T', 'S', 'Z', 'I'];
const THREES = ['I3', 'L3'];

/** Cover the frame with tetrominoes. Groups of four 2x2 blocks are cut so that
 *  no single square is ever left on the belt: 16 cells become four 4-cell
 *  pieces, 12 cells become three 4s or four 3s, and so on. */
function tilePanel(rows: number, cols: number, blocked: boolean[][], rnd: () => number): Piece[] {
    return tileGroups(rows, cols, blocked, rnd);
}

/** Fallback: cut the frame in 4x4-cell groups. */
function tileGroups(rows: number, cols: number, blocked: boolean[][], rnd: () => number): Piece[] {
    const br = Math.floor(rows / 2);
    const bc = Math.floor(cols / 2);
    const groups: Array<{ r: number; c: number }> = [];
    for (let r = 0; r + 1 < br; r += 2) for (let c = 0; c + 1 < bc; c += 2) groups.push({ r, c });

    const pieces: Piece[] = [];
    let id = 0;

    for (const g of shuffle(groups, rnd)) {
        const cells: Cell[] = [];
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                const rr = g.r * 2 + r;
                const cc = g.c * 2 + c;
                if (!blocked[rr][cc]) cells.push({ r: rr, c: cc });
            }
        }
        if (!cells.length) continue;
        const size = cells.length;
        let cut: Piece[] | null = null;
        if (size === 16) {
            cut = cutBox(cells, FOURS, rnd) ?? cutBox(cells, RECIPES[Math.floor(rnd() * RECIPES.length)], rnd);
        } else if (size === 12) {
            cut = rnd() < 0.45 ? cutBox(cells, THREES, rnd) : cutBox(cells, FOURS, rnd);
            if (!cut) cut = cutBox(cells, rnd() < 0.5 ? THREES : FOURS, rnd);
        } else if (size === 8) {
            cut = cutBox(cells, FOURS, rnd) ?? cutBox(cells, ['O', 'L', 'J', 'T', 'S', 'Z'], rnd);
        }
        if (!cut && size === 4) cut = cutBox(cells, FOURS, rnd);
        if (cut) {
            cut.forEach((p) => {
                pieces.push({
                    id: id++,
                    color: '#fff',
                    cells: p.cells,
                    w: cellsWidth(p.cells),
                    h: cellsHeight(p.cells),
                    home: { r: p.home.r, c: p.home.c },
                    power: null,
                    shape: p.shape,
                });
            });
        } else {
            // last resort: one square per 2x2 block, always a whole piece
            const units = new Map<string, Cell[]>();
            cells.forEach((c) => {
                const k = `${Math.floor(c.r / 2)},${Math.floor(c.c / 2)}`;
                if (!units.has(k)) units.set(k, []);
                units.get(k)!.push(c);
            });
            units.forEach((unit) => {
                const r0 = Math.min(...unit.map((c) => c.r));
                const c0 = Math.min(...unit.map((c) => c.c));
                const local = unit.map((c) => ({ r: c.r - r0, c: c.c - c0 }));
                pieces.push({
                    id: id++,
                    color: '#fff',
                    cells: local,
                    w: cellsWidth(local),
                    h: cellsHeight(local),
                    home: { r: r0, c: c0 },
                    power: null,
                    shape: local.length === 4 ? 'O' : 'S1',
                });
            });
        }
    }
    return shuffle(pieces, rnd);
}

function paintPieces(pieces: Piece[], rows: number, cols: number, colors: string[], rnd: () => number): string[][] {
    const owner: number[][] = [];
    for (let r = 0; r < rows; r++) owner.push(new Array(cols).fill(-1));
    pieces.forEach((p) => p.cells.forEach((cl) => { owner[p.home.r + cl.r][p.home.c + cl.c] = p.id; }));

    const colorOf = new Map<number, string>();
    for (const p of shuffle(pieces, rnd)) {
        const near = new Set<number>();
        p.cells.forEach((cl) => {
            const r = p.home.r + cl.r;
            const c = p.home.c + cl.c;
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
                const rr = r + dr;
                const cc = c + dc;
                if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) return;
                const q = owner[rr][cc];
                if (q !== p.id && q >= 0) near.add(q);
            });
        });
        const used = new Map<string, number>();
        colors.forEach((c) => used.set(c, 0));
        Array.from(near).forEach((q) => {
            const c = colorOf.get(q);
            if (c) used.set(c, (used.get(c) ?? 0) + 1);
        });
        const ranked = shuffle(colors.slice(), rnd)
            .map((c) => ({ c, n: used.get(c) ?? 0 }))
            .sort((a, b) => a.n - b.n);
        let color = ranked[0].c;
        // a few same-colour neighbours keep the mosaic from looking like confetti
        const taken = Array.from(near).map((q) => colorOf.get(q)).filter((x): x is string => !!x);
        if (taken.length && rnd() < 0.1) color = taken[Math.floor(rnd() * taken.length)];
        colorOf.set(p.id, color);
        p.color = color;
    }

    const grid: string[][] = [];
    for (let r = 0; r < rows; r++) grid.push(new Array(cols).fill(colors[0]));
    pieces.forEach((p) => p.cells.forEach((cl) => { grid[p.home.r + cl.r][p.home.c + cl.c] = p.color; }));
    return grid;
}

function buildPanel(level: number, index: number, plan: PanelPlan, rnd: () => number, world: World): Panel {
    const { cols, rows } = plan;
    const colors = shuffle(PALETTE, rnd).slice(0, 6);

    const blocked: boolean[][] = [];
    for (let r = 0; r < rows; r++) blocked.push(new Array(cols).fill(false));
    const blocks = Math.min(6, Math.floor(level / 2));
    let placed = 0;
    let guard = 0;
    while (placed < blocks && guard++ < 400) {
        const r = Math.floor(rnd() * (rows / 2)) * 2;
        const c = Math.floor(rnd() * (cols / 2)) * 2;
        if (blocked[r][c] || blocked[r + 1][c] || blocked[r][c + 1] || blocked[r + 1][c + 1]) continue;
        blocked[r][c] = true;
        blocked[r + 1][c] = true;
        blocked[r][c + 1] = true;
        blocked[r + 1][c + 1] = true;
        placed += 1;
    }

    const pieces = tilePanel(rows, cols, blocked, rnd);
    const grid = paintPieces(pieces, rows, cols, colors, rnd);

    if (pieces.length > 8) {
        const big = pieces.filter((p) => p.cells.length === 4);
        const pick = big.length > 2 ? big : pieces;
        pick[Math.floor(rnd() * pick.length)].power = 'star';
        const other = pick[Math.floor(rnd() * pick.length)];
        if (other.power === null) other.power = 'bomb';
    }

    return {
        id: index,
        cols,
        rows,
        grid,
        blocked,
        pieces,
        border: BORDERS[(level + index) % BORDERS.length],
        loco: LOCOS[(level + index) % LOCOS.length],
        cars: [CAR_COLORS[(level + index) % CAR_COLORS.length], CAR_COLORS[(level + index + 1) % CAR_COLORS.length]],
        orient: plan.orient,
    };
}

export function buildLevel(n: number): Level {
    const rnd = mulberry32(n * 7919 + 13);
    const world = WORLDS[(n - 1) % WORLDS.length];
    const city = CITIES[(n - 1) % CITIES.length];
    const plans = panelPlan(n);
    const panels = plans.map((plan, i) => buildPanel(n, i, plan, rnd, world));
    const cells = panels.reduce((sum, p) => sum + p.cols * p.rows, 0);
    return {
        n,
        cityAr: city.ar,
        cityEn: city.en,
        world,
        panels,
        timeLimit: Math.round(50 + cells * 1.7),
    };
}

export function buildPieces(grid: string[][], blocked: boolean[][], rnd: () => number): Piece[] {
    const rows = grid.length;
    const cols = grid[0].length;
    const pieces = tilePanel(rows, cols, blocked, rnd);
    const colors = Array.from(new Set(grid.flat()));
    paintPieces(pieces, rows, cols, colors, rnd);
    return pieces;
}

export function cellsFit(panel: Panel, filled: boolean[][], cells: Cell[], color: string, r: number, c: number): boolean {
    return cells.every((cl) => {
        const rr = r + cl.r;
        const cc = c + cl.c;
        if (rr < 0 || cc < 0 || rr >= panel.rows || cc >= panel.cols) return false;
        if (panel.blocked[rr][cc]) return false;
        if (filled[rr][cc]) return false;
        return panel.grid[rr][cc] === color;
    });
}

export function canPlace(panel: Panel, filled: boolean[][], piece: Piece, r: number, c: number, orient?: Orient): boolean {
    const cells = orient ? orientCells(piece.cells, orient.rot, orient.flip) : piece.cells;
    return cellsFit(panel, filled, cells, piece.color, r, c);
}

export function placeCells(filled: boolean[][], cells: Cell[], r: number, c: number): boolean[][] {
    const next = filled.map((row) => row.slice());
    cells.forEach((cl) => { next[r + cl.r][c + cl.c] = true; });
    return next;
}

export function placePiece(filled: boolean[][], piece: Piece, r: number, c: number, orient?: Orient): boolean[][] {
    const cells = orient ? orientCells(piece.cells, orient.rot, orient.flip) : piece.cells;
    return placeCells(filled, cells, r, c);
}

export function findHome(panel: Panel, filled: boolean[][], piece: Piece, orient?: Orient): Cell | null {
    const o = orient ?? { rot: 0, flip: false };
    return canPlace(panel, filled, piece, piece.home.r, piece.home.c, o) ? piece.home : null;
}

export function findSpot(panel: Panel, filled: boolean[][], piece: Piece): { r: number; c: number; orient: Orient } | null {
    const turns: Orient[] = [
        { rot: 0, flip: false }, { rot: 1, flip: false }, { rot: 2, flip: false }, { rot: 3, flip: false },
        { rot: 0, flip: true }, { rot: 1, flip: true }, { rot: 2, flip: true }, { rot: 3, flip: true },
    ];
    for (const orient of turns) {
        const cells = orientCells(piece.cells, orient.rot, orient.flip);
        for (let r = 0; r <= panel.rows - cellsHeight(cells); r++) {
            for (let c = 0; c <= panel.cols - cellsWidth(cells); c++) {
                if (cellsFit(panel, filled, cells, piece.color, r, c)) return { r, c, orient };
            }
        }
    }
    return null;
}

export function countFilled(filled: boolean[][]): number {
    return filled.reduce((sum, row) => sum + row.filter(Boolean).length, 0);
}

export function panelTotal(panel: Panel): number {
    let n = 0;
    panel.blocked.forEach((row) => row.forEach((b) => { if (!b) n++; }));
    return n;
}

export function panelDone(panel: Panel, filled: boolean[][]): boolean {
    return countFilled(filled) >= panelTotal(panel);
}

export function bombNeighbour(panel: Panel, filled: boolean[][], cells: Cell[], r: number, c: number): Cell | null {
    for (const cell of cells) {
        const rr = r + cell.r;
        const cc = c + cell.c;
        const around = [{ r: rr + 1, c: cc }, { r: rr - 1, c: cc }, { r: rr, c: cc + 1 }, { r: rr, c: cc - 1 }];
        for (const spot of around) {
            if (spot.r < 0 || spot.c < 0 || spot.r >= panel.rows || spot.c >= panel.cols) continue;
            if (panel.blocked[spot.r][spot.c] || filled[spot.r][spot.c]) continue;
            return spot;
        }
    }
    return null;
}

export type Result = {
    level: number;
    win: boolean;
    score: number;
    stars: number;
    pieces: number;
    mistakes: number;
    timeMs: number;
};

export function starsFor(mistakes: number, timeLeft: number, limit: number): 1 | 2 | 3 {
    const fast = timeLeft > limit * 0.4;
    if (mistakes === 0 && fast) return 3;
    if (mistakes <= 2) return 2;
    return 1;
}

export function levelScore(level: Level, mistakes: number, timeLeft: number, stars: number): number {
    const pieces = level.panels.reduce((n, p) => n + p.pieces.length, 0);
    const base = 150 + level.n * 30 + pieces * 14;
    const speed = Math.round(Math.max(0, timeLeft) * 4);
    const clean = mistakes === 0 ? 150 : 0;
    return base + speed + clean + stars * 50;
}

export type Save = {
    v: 1;
    name: string;
    lang: Lang;
    sound: boolean;
    level: number;
    score: number;
    best: number;
    coins: number;
    stars: string;
    mistakes: number;
    plays: number;
    wins: number;
    timeMs: number;
    hints: number;
    bombs: number;
};

export function emptySave(): Save {
    return {
        v: 1, name: '', lang: 'ar', sound: true,
        level: 1, score: 0, best: 0, coins: 40, stars: '',
        mistakes: 0, plays: 0, wins: 0, timeMs: 0, hints: 3, bombs: 1,
    };
}

export function normaliseSave(raw: unknown): Save {
    const base = emptySave();
    if (!raw || typeof raw !== 'object') return base;
    const s = raw as Partial<Save>;
    const merged: Save = { ...base, ...s };
    if (typeof merged.stars !== 'string') merged.stars = '';
    if (!Number.isFinite(merged.level) || merged.level < 1) merged.level = 1;
    if (!Number.isFinite(merged.bombs)) merged.bombs = 0;
    return merged;
}

export function starAt(save: Save, n: number): number {
    return Number(save.stars.charAt(n - 1)) || 0;
}

export function withStar(save: Save, n: number, stars: number): string {
    const i = n - 1;
    const padded = (save.stars + '0'.repeat(Math.max(0, n))).slice(0, Math.max(save.stars.length, n));
    const prev = Number(padded.charAt(i)) || 0;
    if (stars <= prev) return padded;
    return padded.slice(0, i) + String(stars) + padded.slice(i + 1);
}

export function makeT(lang: Lang) {
    return (ar: string, en: string) => (lang === 'ar' ? ar : en);
}

export function formatTime(ms: number): string {
    const total = Math.max(0, Math.round(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}
