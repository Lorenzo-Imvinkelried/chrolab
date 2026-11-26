/**
 * Responsabilidad: Cálculo en tiempo real de tempo (BPM) mediante Tap Tempo (ventana deslizante con reinicio automático tras pausa y feedback visual/sonoro).
 */
let tapTempoTimestamps = [];
let tapFlashTimer = null;

const TAP_RESET_GAP_MS = 2000;
const TAP_MIN_BOUNCE_MS = 140;
const TAP_WINDOW_SIZE = 8;

function flashTapTempoButton(tapCount) {
    const btn = document.getElementById('btnTapTempo');
    if (!btn) return;

    btn.className = 'px-2.5 py-1.5 rounded-lg bg-cyan-400 text-slate-950 border border-cyan-200 font-mono-code font-extrabold text-[11px] tracking-wider shadow-md shadow-cyan-400/40 scale-95 transition';
    btn.textContent = tapCount === 1 ? 'TAP ·1' : 'TAP';

    if (tapFlashTimer) clearTimeout(tapFlashTimer);
    tapFlashTimer = setTimeout(() => {
        btn.className = 'px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-500/40 font-mono-code font-extrabold text-[11px] tracking-wider transition active:scale-95';
        btn.textContent = 'TAP';
    }, 180);
}

function registerTapTempo(nowMs = null) {
    const now = nowMs !== null
        ? nowMs
        : (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

    if (tapTempoTimestamps.length > 0) {
        const lastTap = tapTempoTimestamps[tapTempoTimestamps.length - 1];
        const gap = now - lastTap;

        // Ignora rebotes mecánicos accidentales ultrarrápidos (< 140ms)
        if (gap < TAP_MIN_BOUNCE_MS) return state.bpm;

        // Si pasó más de 2 segundos desde el último tap, arranca una nueva medición limpia
        if (gap > TAP_RESET_GAP_MS) {
            tapTempoTimestamps = [];
        }
    }

    tapTempoTimestamps.push(now);
    if (tapTempoTimestamps.length > TAP_WINDOW_SIZE) {
        tapTempoTimestamps.shift();
    }

    // Feedback sonoro seco si no está corriendo el metrónomo/grabación para sentir el pulso
    if (typeof playMetronomeClick === 'function' && (!state.recorder || (!state.recorder.isRecording && !state.recorder.isCountingIn))) {
        playMetronomeClick(tapTempoTimestamps.length % 4 === 1, 0);
    }

    flashTapTempoButton(tapTempoTimestamps.length);

    if (tapTempoTimestamps.length >= 2) {
        let totalGap = 0;
        for (let i = 1; i < tapTempoTimestamps.length; i++) {
            totalGap += tapTempoTimestamps[i] - tapTempoTimestamps[i - 1];
        }
        const avgIntervalMs = totalGap / (tapTempoTimestamps.length - 1);
        const detectedBpm = Math.max(40, Math.min(240, Math.round(60000 / avgIntervalMs)));
        updateBPM(detectedBpm);
        return detectedBpm;
    }

    return state.bpm;
}
