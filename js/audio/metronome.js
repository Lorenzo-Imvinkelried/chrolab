/**
 * Responsabilidad: Síntesis en Web Audio API de clics secos de metrónomo de estudio (acento de compás y pulso regular) sin latencia ni reverb.
 */
function playMetronomeClick(isDownbeat = false, startTimeOffset = 0) {
    initAudioEngine();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime + Math.max(0, startTimeOffset);

    const osc = audioCtx.createOscillator();
    const clickGain = audioCtx.createGain();
    const clickFilter = audioCtx.createBiquadFilter();

    osc.type = isDownbeat ? 'triangle' : 'sine';
    const startFreq = isDownbeat ? 1560 : 1040;
    const endFreq = isDownbeat ? 820 : 620;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.022);

    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(isDownbeat ? 1800 : 1200, now);
    clickFilter.Q.setValueAtTime(1.4, now);

    const peak = isDownbeat ? 0.34 : 0.22;
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(peak, now + 0.002);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    osc.connect(clickFilter);
    clickFilter.connect(clickGain);
    // Ruteado a su propio bus independiente del volumen de los acordes
    clickGain.connect(metronomeGain || audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.042);
}

function setMetronomeVolumeGain(normalizedVolume) {
    const safeVol = Math.max(0, Math.min(1, normalizedVolume));
    state.recorder.metronomeVolume = safeVol;
    if (metronomeGain && audioCtx) {
        metronomeGain.gain.setTargetAtTime(safeVol, audioCtx.currentTime, 0.015);
    }
}
