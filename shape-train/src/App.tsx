// ============================================================================
// App — the hosted page: the File chrome and the signature around the game.
// ============================================================================

import React from 'react';
import { Closing, FileCard, Header } from '@instinct/files';
import { Game } from './Game';

export function App() {
    return (
        <FileCard lang="ar" dir="rtl">
            <Header title="قطار الأشكال" fact="٣٠ مرحلة · لعبة تركيب صور" />
            <Game />
            <Closing>
                تصميم وتطوير فكرة اللعبة: أمين سيد · رقم اللعبة: <bdi>01111201009</bdi> · العب واستمتع بقطار الأشكال.
            </Closing>
        </FileCard>
    );
}
