/**
 * Responsabilidad: Registro de listeners globales de teclado (atajos de reproducción, pads de grabación 1–0 con presión/soltado) y ratón.
 */
function setupGlobalEvents() {
    window.addEventListener('mouseup', handlePianoRollMouseUp);

    window.addEventListener('keydown', (e) => {
        if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

        if (e.code === 'Space') {
            e.preventDefault();
            if (state.recorder && (state.recorder.isRecording || state.recorder.isCountingIn)) {
                stopLiveRecording();
            } else if (state.recorder && state.recorder.isPlayingTake) {
                stopRecordedTakePlayback();
            } else {
                togglePlay();
            }
            return;
        }

        if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !e.altKey) {
            if (e.repeat) return;
            e.preventDefault();
            if (typeof registerTapTempo === 'function') {
                registerTapTempo();
            }
            return;
        }

        const padIdx = typeof keyEventToPadIndex === 'function' ? keyEventToPadIndex(e.key) : -1;
        if (padIdx !== -1) {
            if (e.repeat) return;
            e.preventDefault();
            if (typeof triggerRecorderPadDown === 'function') {
                triggerRecorderPadDown(padIdx, `kbd_${padIdx}`);
            } else if (state.paletteChords[padIdx]) {
                previewPaletteChord(padIdx);
            }
        }
    });

    window.addEventListener('keyup', (e) => {
        const padIdx = typeof keyEventToPadIndex === 'function' ? keyEventToPadIndex(e.key) : -1;
        if (padIdx !== -1 && typeof triggerRecorderPadUp === 'function') {
            triggerRecorderPadUp(padIdx, `kbd_${padIdx}`);
        }
    });

    window.addEventListener('blur', () => {
        if (typeof releaseAllRecorderPadsUI === 'function') {
            releaseAllRecorderPadsUI();
        }
    });

    setTimeout(() => {
        const container = document.getElementById('pianoRollScrollContainer');
        if (container) {
            container.scrollTop = 360;
        }
    }, 100);
}
