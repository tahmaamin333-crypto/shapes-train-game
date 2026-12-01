// ============================================================================
// screens — home, level map, how to play, settings, about
// ============================================================================

import React, { useState } from 'react';
import { Lang, Save, buildLevel, starAt, formatTime } from './engine';
import { Loco } from './art';
import { encodeSave } from './store';

export type Screen = 'home' | 'play' | 'levels' | 'help' | 'settings' | 'about';

export type Ctx = {
    save: Save;
    lang: Lang;
    t: (ar: string, en: string) => string;
    update: (patch: Partial<Save>) => void;
    go: (s: Screen) => void;
    startLevel: (n: number) => void;
    resetAll: () => void;
    stored: boolean;
    importCode: (code: string) => boolean;
};

const MAX_LEVEL = 30;

export function Signature({ t, short }: { t: Ctx['t']; short?: boolean }) {
    return (
        <p className="st-sign">
            {short
                ? t('أمين سيد · 01111201009', 'Amin Sayed · 01111201009')
                : t('تصميم وتطوير فكرة اللعبة: أمين سيد · رقم اللعبة: 01111201009', 'Game concept, design and development: Amin Sayed · Game number: 01111201009')}
        </p>
    );
}

function Stat({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="st-stat">
            <b>{value}</b>
            <span>{label}</span>
        </div>
    );
}

export function Home({ ctx }: { ctx: Ctx }) {
    const { save, t, go, startLevel } = ctx;
    const stars = Array.from({ length: MAX_LEVEL }, (_, i) => starAt(save, i + 1)).reduce((a, b) => a + b, 0);
    return (
        <div className="st-home">
            <div className="st-hero">
                <div className="st-hero-train">
                    <Loco color="#d62828" progress={0.42} />
                    <div className="st-rails" aria-hidden="true">
                        <span className="st-rail is-top" />
                        <span className="st-sleepers" />
                        <span className="st-rail is-bottom" />
                    </div>
                </div>
                <h1>{t('قطار الأشكال', 'Shape Train')}</h1>
                <p className="st-hero-sub">{t('ركّب الصورة قطعة قطعة حتى يصل القطار', 'Build the picture piece by piece until the train arrives')}</p>
            </div>

            <div className="st-stats">
                <Stat label={t('أفضل نتيجة', 'Best')} value={save.best} />
                <Stat label={t('نجوم', 'Stars')} value={stars} />
                <Stat label={t('عملات', 'Coins')} value={save.coins} />
                <Stat label={t('تلميحات', 'Hints')} value={save.hints} />
            </div>

            <div className="st-menu">
                <button className="st-btn is-primary is-big" onClick={() => startLevel(save.level)}>
                    {t(`العب — مرحلة ${save.level}`, `Play — level ${save.level}`)}
                </button>
                <button className="st-btn" onClick={() => go('levels')}>{t('المراحل', 'Levels')}</button>
                <button className="st-btn" onClick={() => go('help')}>{t('كيف تلعب', 'How to play')}</button>
                <button className="st-btn" onClick={() => go('settings')}>{t('الإعدادات', 'Settings')}</button>
                <button className="st-btn" onClick={() => go('about')}>{t('عن اللعبة', 'About')}</button>
            </div>
            <Signature t={t} short />
        </div>
    );
}

export function Levels({ ctx }: { ctx: Ctx }) {
    const { save, t, startLevel, go } = ctx;
    return (
        <div className="st-page">
            <div className="st-page-head">
                <h2>{t('المراحل', 'Levels')}</h2>
                <button className="st-btn is-small" onClick={() => go('home')}>{t('رجوع', 'Back')}</button>
            </div>
            <div className="st-levels">
                {Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).map((n) => {
                    const locked = n > save.level;
                    const stars = starAt(save, n);
                    return (
                        <button
                            key={n}
                            className={`st-level${locked ? ' is-locked' : ''}${n === save.level ? ' is-next' : ''}`}
                            disabled={locked}
                            onClick={() => startLevel(n)}
                        >
                            <b>{locked ? '🔒' : n}</b>
                            <span>{locked ? '' : '★'.repeat(stars) + '☆'.repeat(3 - stars)}</span>
                        </button>
                    );
                })}
            </div>
            <Signature t={t} short />
        </div>
    );
}

export function Help({ ctx }: { ctx: Ctx }) {
    const { t, go } = ctx;
    const steps = [
        {
            ar: 'اسحب قطعة من عربة القطع في الأسفل وأفلتها على مكانها في الصورة.',
            en: 'Drag a piece from the tray at the bottom and drop it where it belongs in the picture.',
        },
        {
            ar: 'أو اضغط على القطعة ثم اضغط على المربع الذي تريدها فيه.',
            en: 'Or tap the piece, then tap the square you want it in.',
        },
        {
            ar: 'القطعة تدخل مكانها فقط إذا كان شكلها ولونها مطابقين. الخطأ ينقص النقاط.',
            en: 'A piece only fits when its shape and colour match. A miss costs points.',
        },
        {
            ar: 'كل قطعة تدخل مكانها يدفع القطار خطوة للأمام. أكمل الصورة قبل انتهاء الوقت.',
            en: 'Every piece you place pushes the train one step forward. Finish the picture before time runs out.',
        },
        {
            ar: 'التلميح يضيء مكان القطعة الأولى في العربة. التلميحات والعملات تأتي من النجوم.',
            en: 'A hint lights up where the first tray piece goes. Hints and coins come from stars.',
        },
    ];
    return (
        <div className="st-page">
            <div className="st-page-head">
                <h2>{t('كيف تلعب', 'How to play')}</h2>
                <button className="st-btn is-small" onClick={() => go('home')}>{t('رجوع', 'Back')}</button>
            </div>
            <ol className="st-steps">
                {steps.map((s, i) => (
                    <li key={i}><span>{i + 1}</span><p>{t(s.ar, s.en)}</p></li>
                ))}
            </ol>
            <p className="st-note">
                {t('اللعبة تعمل باللمس على الهاتف وبالفأرة على الكمبيوتر. لا تحتاج إنترنت بعد فتحها.', 'It works by touch on a phone and with a mouse on a computer. No internet needed once it is open.')}
            </p>
            <Signature t={t} short />
        </div>
    );
}

export function Settings({ ctx }: { ctx: Ctx }) {
    const { save, lang, t, update, resetAll, go, stored, importCode } = ctx;
    const [code, setCode] = useState('');
    const [msg, setMsg] = useState('');
    const [confirming, setConfirming] = useState(false);

    const say = (text: string) => {
        setMsg(text);
        window.setTimeout(() => setMsg(''), 2500);
    };

    const copy = async () => {
        const text = encodeSave(save);
        try {
            await navigator.clipboard.writeText(text);
            say(t('تم نسخ كود الحفظ', 'Save code copied'));
        } catch {
            setCode(text);
            say(t('انسخ الكود من الصندوق', 'Copy the code from the box'));
        }
    };

    return (
        <div className="st-page">
            <div className="st-page-head">
                <h2>{t('الإعدادات', 'Settings')}</h2>
                <button className="st-btn is-small" onClick={() => go('home')}>{t('رجوع', 'Back')}</button>
            </div>

            <label className="st-field">
                <span>{t('الاسم', 'Name')}</span>
                <input
                    value={save.name}
                    maxLength={24}
                    placeholder={t('اكتب اسمك', 'Your name')}
                    onChange={(e) => update({ name: e.target.value })}
                />
            </label>

            <div className="st-field">
                <span>{t('اللغة', 'Language')}</span>
                <div className="st-seg">
                    <button className={lang === 'ar' ? 'is-on' : ''} onClick={() => update({ lang: 'ar' })}>العربية</button>
                    <button className={lang === 'en' ? 'is-on' : ''} onClick={() => update({ lang: 'en' })}>English</button>
                </div>
            </div>

            <div className="st-field">
                <span>{t('الصوت', 'Sound')}</span>
                <div className="st-seg">
                    <button className={save.sound ? 'is-on' : ''} onClick={() => update({ sound: true })}>{t('مفتوح', 'On')}</button>
                    <button className={!save.sound ? 'is-on' : ''} onClick={() => update({ sound: false })}>{t('مقفول', 'Off')}</button>
                </div>
            </div>

            <div className="st-field">
                <span>{t('الحفظ على الجهاز', 'Saved on this device')}</span>
                <p className="st-note">
                    {stored
                        ? t('التقدم يُحفظ في هذا المتصفح.', 'Progress is saved in this browser.')
                        : t('هذا المتصفح يمنع الحفظ التلقائي. استخدم كود الحفظ بالأسفل.', 'This browser blocks automatic saving. Use the save code below.')}
                </p>
            </div>

            <div className="st-field">
                <span>{t('كود الحفظ', 'Save code')}</span>
                <p className="st-note">
                    {t('انسخ الكود واحتفظ به، أو الصقه في جهاز آخر لاستكمال نفس التقدم.', 'Copy the code and keep it, or paste it on another device to continue the same progress.')}
                </p>
                <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={3} dir="ltr" placeholder="ST1-..." />
                <div className="st-row">
                    <button className="st-btn is-small" onClick={copy}>{t('نسخ كودي', 'Copy my code')}</button>
                    <button
                        className="st-btn is-small"
                        onClick={() => {
                            if (!code.trim()) return;
                            say(importCode(code) ? t('تم استرجاع التقدم', 'Progress restored') : t('الكود غير صحيح', 'That code is not valid'));
                        }}
                    >
                        {t('استرجاع', 'Restore')}
                    </button>
                </div>
            </div>

            <div className="st-field">
                <span>{t('إعادة الضبط', 'Reset')}</span>
                {confirming ? (
                    <div className="st-row">
                        <button className="st-btn is-small is-danger" onClick={() => { resetAll(); setConfirming(false); say(t('تمت إعادة الضبط', 'Progress reset')); }}>
                            {t('نعم، امسح التقدم', 'Yes, clear progress')}
                        </button>
                        <button className="st-btn is-small" onClick={() => setConfirming(false)}>{t('إلغاء', 'Cancel')}</button>
                    </div>
                ) : (
                    <button className="st-btn is-small" onClick={() => setConfirming(true)}>{t('امسح التقدم', 'Clear progress')}</button>
                )}
            </div>

            {msg && <div className="st-flash">{msg}</div>}
            <p className="st-note">
                {t('أفضل نتيجة', 'Best score')}: {save.best} · {t('مرات الفوز', 'Wins')}: {save.wins} · {t('وقت اللعب', 'Play time')}: {formatTime(save.timeMs)}
            </p>
            <Signature t={t} short />
        </div>
    );
}

export function About({ ctx }: { ctx: Ctx }) {
    const { t, go } = ctx;
    return (
        <div className="st-page">
            <div className="st-page-head">
                <h2>{t('عن اللعبة', 'About')}</h2>
                <button className="st-btn is-small" onClick={() => go('home')}>{t('رجوع', 'Back')}</button>
            </div>
            <p className="st-note">
                {t(
                    'قطار الأشكال لعبة تركيب صور: ستة مناظر مرسومة، كل واحدة تُقطّع إلى قطع ملوّنة، وعليك إعادتها إلى مكانها قبل وصول القطار إلى آخر الطريق. المراحل تتسع تدريجياً والقطع تكبر.',
                    'Shape Train is a picture-building game: six drawn scenes, each cut into coloured pieces that you put back before the train reaches the end of the track. Levels grow wider and the pieces get bigger as you go.',
                )}
            </p>
            <p className="st-note">
                {t(
                    'كل الرسومات في اللعبة مرسومة برمجياً خصيصاً لها، بلا صور أو أسماء من أي لعبة أخرى. اللعبة لا تجمع أي بيانات ولا ترسل شيئاً إلى أي مكان.',
                    'Every picture here is drawn in code for this game, with no images or names taken from any other game. The game collects no data and sends nothing anywhere.',
                )}
            </p>
            <div className="st-about-card">
                <Signature t={t} />
                <p className="st-note">{t('الإصدار 1.0 · لعبة عربية', 'Version 1.0 · Arabic game')}</p>
            </div>
        </div>
    );
}
