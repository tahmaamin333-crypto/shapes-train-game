// ============================================================================
// store — save data on the device, plus a shareable save code.
// Every storage call is guarded: a page can refuse storage (the hosted preview
// does), and the game must keep playing when it does.
// ============================================================================

import { Save, emptySave, normaliseSave } from './engine';

const KEY = 'shape-train.save.v1';

export function loadSave(): { save: Save; stored: boolean } {
    try {
        const raw = window.localStorage.getItem(KEY);
        if (!raw) return { save: emptySave(), stored: true };
        return { save: normaliseSave(JSON.parse(raw)), stored: true };
    } catch {
        return { save: emptySave(), stored: false };
    }
}

export function storeSave(save: Save): boolean {
    try {
        window.localStorage.setItem(KEY, JSON.stringify(save));
        return true;
    } catch {
        return false;
    }
}

export function clearSave(): boolean {
    try {
        window.localStorage.removeItem(KEY);
        return true;
    } catch {
        return false;
    }
}

function toBase64(text: string): string {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return window.btoa(bin);
}

function fromBase64(b64: string): string {
    const bin = window.atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
}

/** A short string the player can keep or move to another device. */
export function encodeSave(save: Save): string {
    try {
        return `ST1-${toBase64(JSON.stringify(save))}`;
    } catch {
        return '';
    }
}

export function decodeSave(code: string): Save | null {
    const trimmed = code.trim().replace(/\s+/g, '');
    if (!trimmed.startsWith('ST1-')) return null;
    try {
        return normaliseSave(JSON.parse(fromBase64(trimmed.slice(4))));
    } catch {
        return null;
    }
}
