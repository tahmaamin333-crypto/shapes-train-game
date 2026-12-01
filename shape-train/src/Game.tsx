// ============================================================================
// App — the page around the game: save data, screens, sound, signature.
// Everything runs in the browser; the game never calls a server.
// ============================================================================

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Lang, Result, Save, emptySave, makeT, starAt, withStar } from './game/engine';
import { Board } from './game/Board';
import { About, Ctx, Help, Home, Levels, Screen, Settings } from './game/screens';
import { clearSave, decodeSave, loadSave, storeSave } from './game/store';
import { sfx } from './game/sound';

const MAX_LEVEL = 30;

export function Game() {
    const initial = useMemo(() => loadSave(), []);
    const [save, setSave] = useState<Save>(initial.save);
    const [stored, setStored] = useState(initial.stored);
    const [screen, setScreen] = useState<Screen>('home');
    const [levelN, setLevelN] = useState(Math.min(MAX_LEVEL, Math.max(1, initial.save.level)));
    const [runId, setRunId] = useState(0);

    const lang: Lang = save.lang;
    const t = useMemo(() => makeT(lang), [lang]);
    const dir = lang === 'ar' ? 'rtl' : 'ltr';

    // keep the device copy and the sound flag in step with the save
    useEffect(() => {
        const ok = storeSave(save);
        setStored((prev) => (prev === ok ? prev : ok));
        sfx.setEnabled(save.sound);
    }, [save]);

    // browsers only allow sound after a real gesture
    useEffect(() => {
        const unlock = () => sfx.unlock();
        window.addEventListener('pointerdown', unlock, { once: true });
        return () => window.removeEventListener('pointerdown', unlock);
    }, []);

    const update = useCallback((patch: Partial<Save>) => {
        setSave((s) => ({ ...s, ...patch }));
    }, []);

    const startLevel = useCallback((n: number) => {
        const clamped = Math.min(MAX_LEVEL, Math.max(1, n));
        setLevelN(clamped);
        setRunId((r) => r + 1);
        setScreen('play');
    }, []);

    const finish = useCallback((res: Result) => {
        setSave((s) => {
            const stars = withStar(s, res.level, res.stars);
            const nextLevel = res.win ? Math.min(MAX_LEVEL, Math.max(s.level, res.level + 1)) : s.level;
            const totalStars = Array.from({ length: MAX_LEVEL }, (_, i) => Number(stars.charAt(i)) || 0)
                .reduce((a, b) => a + b, 0);
            // a small bonus each time the player crosses a 15-star mark
            const bonus = totalStars > 0 && totalStars % 15 === 0 ? 25 : 0;
            return {
                ...s,
                plays: s.plays + 1,
                wins: s.wins + (res.win ? 1 : 0),
                timeMs: s.timeMs + res.timeMs,
                score: s.score + res.score,
                best: Math.max(s.best, res.score),
                coins: s.coins + (res.win ? 12 + res.stars * 6 : 2) + bonus,
                hints: s.hints + (res.win ? 1 : 0),
                stars,
                level: nextLevel,
                mistakes: s.mistakes + res.mistakes,
            };
        });
    }, []);

    const spendHint = useCallback((): boolean => {
        if (save.hints > 0) {
            setSave((s) => ({ ...s, hints: Math.max(0, s.hints - 1) }));
            return true;
        }
        if (save.coins >= 15) {
            setSave((s) => ({ ...s, coins: Math.max(0, s.coins - 15) }));
            return true;
        }
        return false;
    }, [save.hints, save.coins]);

    const resetAll = useCallback(() => {
        clearSave();
        setSave(emptySave());
        setLevelN(1);
        setScreen('home');
    }, []);

    const importCode = useCallback((code: string): boolean => {
        const parsed = decodeSave(code);
        if (!parsed) return false;
        setSave(parsed);
        setLevelN(Math.min(MAX_LEVEL, Math.max(1, parsed.level)));
        return true;
    }, []);

    const ctx: Ctx = {
        save,
        lang,
        t,
        update,
        go: setScreen,
        startLevel,
        resetAll,
        stored,
        importCode,
    };

    const stars = Array.from({ length: MAX_LEVEL }, (_, i) => starAt(save, i + 1)).reduce((a, b) => a + b, 0);

    let content: React.ReactNode;
    if (screen === 'play') {
        content = (
            <Board
                key={`${levelN}-${runId}`}
                levelN={levelN}
                lang={lang}
                save={save}
                onFinish={finish}
                onNext={() => startLevel(levelN + 1)}
                onRetry={() => { setRunId((r) => r + 1); }}
                onExit={() => setScreen('home')}
                onSpendHint={spendHint}
            />
        );
    } else if (screen === 'levels') {
        content = <Levels ctx={ctx} />;
    } else if (screen === 'help') {
        content = <Help ctx={ctx} />;
    } else if (screen === 'settings') {
        content = <Settings ctx={ctx} />;
    } else if (screen === 'about') {
        content = <About ctx={ctx} />;
    } else {
        content = <Home ctx={ctx} />;
    }

    return (
        <div className="st-stage" lang={lang} dir={dir}>
            {content}
        </div>
    );
}
