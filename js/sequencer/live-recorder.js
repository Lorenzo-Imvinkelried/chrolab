/**
 * Responsabilidad: Motor de grabación en vivo por pads/teclado, pre-cuenta con metrónomo Web Audio, cuantización inteligente multi-grilla y reproducción de la toma grabada.
 */
let recorderClockTimer = null;
let recorderNextBeatAudioTime = 0;
let recordingOriginAudioTime = 0;
let recordingStartBpm = 118;
let activeHeldPadMap = new Map(); // keyId -> rawEventRef

let takePlaybackTimer = null;
let takeNextBeatAudioTime = 0;
let takeCurrentBeat = 0;

function getRecorderPadChords() {
    if (state.recorder.padSource === 'palette') {
        const diatonic = (state.paletteChords || []).slice(0, 7);
        const borrowed = (state.borrowedChords || []).slice(0, 3);
        return [...diatonic, ...borrowed].slice(0, 10);
    }
    if (state.sequence && state.sequence.length > 0) {
        return state.sequence.slice(0, 10);
    }
    return (state.paletteChords || []).slice(0, 10);
}

function getPadKeyLabel(idx) {
    return idx === 9 ? '0' : String(idx + 1);
}

function keyEventToPadIndex(key) {
    if (key >= '1' && key <= '9') return parseInt(key, 10) - 1;
    if (key === '0') return 9;
    return -1;
}

function stopRecorderClock() {
    if (recorderClockTimer) {
        clearTimeout(recorderClockTimer);
        recorderClockTimer = null;
    }
    state.recorder.metronomeRunning = false;
    state.recorder.isCountingIn = false;
    state.recorder.countInBeat = 0;
}

function toggleMetronomeEnabled() {
    state.recorder.metronomeEnabled = !state.recorder.metronomeEnabled;
    if (!state.recorder.metronomeEnabled && state.recorder.metronomeRunning && !state.recorder.isRecording && !state.recorder.isCountingIn) {
        stopRecorderClock();
    }
    if (typeof syncRecorderUI === 'function') syncRecorderUI();
}

function toggleStandaloneMetronome() {
    if (state.recorder.isRecording || state.recorder.isCountingIn) {
        toggleMetronomeEnabled();
        return;
    }

    if (state.recorder.metronomeRunning) {
        stopRecorderClock();
        updateBeatLEDs(-1);
        if (typeof syncRecorderUI === 'function') syncRecorderUI();
        return;
    }

    initAudioEngine();
    state.recorder.metronomeEnabled = true;
    state.recorder.metronomeRunning = true;
    state.recorder.currentRecBeat = 0;
    recorderNextBeatAudioTime = audioCtx.currentTime + 0.025;

    if (typeof syncRecorderUI === 'function') syncRecorderUI();
    runStandaloneMetronomeTick();
}

function runStandaloneMetronomeTick() {
    if (!state.recorder.metronomeRunning || state.recorder.isRecording || state.recorder.isCountingIn) return;

    const now = audioCtx.currentTime;
    if (recorderNextBeatAudioTime < now + 0.004) {
        recorderNextBeatAudioTime = now + 0.01;
    }
    const offset = Math.max(0, recorderNextBeatAudioTime - now);
    const beatInBar = state.recorder.currentRecBeat % 4;

    if (state.recorder.metronomeEnabled) {
        playMetronomeClick(beatInBar === 0, offset);
    }
    updateBeatLEDs(beatInBar);
    if (typeof updateRecorderBeatIndicators === 'function') {
        updateRecorderBeatIndicators(beatInBar, Math.floor(state.recorder.currentRecBeat / 4) + 1);
    }

    const beatSec = 60 / state.bpm;
    recorderNextBeatAudioTime += beatSec;
    state.recorder.currentRecBeat++;

    const delayMs = Math.max(12, (recorderNextBeatAudioTime - audioCtx.currentTime - 0.025) * 1000);
    recorderClockTimer = setTimeout(runStandaloneMetronomeTick, delayMs);
}

function toggleLiveRecording() {
    if (state.recorder.isRecording || state.recorder.isCountingIn) {
        stopLiveRecording();
    } else {
        startLiveRecording();
    }
}

function startLiveRecording() {
    const pads = getRecorderPadChords();
    if (pads.length === 0) {
        showToast('Agrega o genera acordes antes de grabar');
        return;
    }

    // Detiene reproducciones activas para grabar limpio sobre el metrónomo
    if (state.isPlaying) stopPlayback();
    if (state.recorder.isPlayingTake) stopRecordedTakePlayback();
    stopRecorderClock();

    initAudioEngine();
    flushPreviewVoices();

    activeHeldPadMap.clear();
    state.recorder.rawEvents = [];
    state.recorder.quantizedEvents = [];
    state.recorder.totalBeats = 0;
    state.recorder.playheadBeat = -1;
    state.recorder.currentRecBeat = 0;
    recordingStartBpm = state.bpm;

    const beatSec = 60 / recordingStartBpm;
    const firstClickTime = audioCtx.currentTime + 0.04;
    recorderNextBeatAudioTime = firstClickTime;

    if (state.recorder.countInEnabled) {
        state.recorder.isCountingIn = true;
        state.recorder.isRecording = false;
        state.recorder.countInBeat = 0;
        recordingOriginAudioTime = firstClickTime + 4 * beatSec;
    } else {
        state.recorder.isCountingIn = false;
        state.recorder.isRecording = true;
        recordingOriginAudioTime = firstClickTime;
    }

    if (typeof syncRecorderUI === 'function') syncRecorderUI();
    if (typeof renderRecordedTakeTimeline === 'function') renderRecordedTakeTimeline();

    runRecordingClockTick();
}

function runRecordingClockTick() {
    if (!state.recorder.isCountingIn && !state.recorder.isRecording) return;

    const now = audioCtx.currentTime;
    if (recorderNextBeatAudioTime < now + 0.004) {
        recorderNextBeatAudioTime = now + 0.01;
    }
    const offset = Math.max(0, recorderNextBeatAudioTime - now);
    const beatSec = 60 / recordingStartBpm;

    if (state.recorder.isCountingIn) {
        const cBeat = state.recorder.countInBeat;
        playMetronomeClick(cBeat === 0, offset);
        updateBeatLEDs(cBeat % 4);
        if (typeof updateRecorderBeatIndicators === 'function') {
            updateRecorderBeatIndicators(cBeat % 4, 0, cBeat + 1);
        }

        state.recorder.countInBeat++;
        recorderNextBeatAudioTime += beatSec;

        if (state.recorder.countInBeat >= 4) {
            // El próximo pulso ya corresponde exactamente al Compás 1, Pulso 1 (recordingOriginAudioTime)
            const msToStart = Math.max(12, (recordingOriginAudioTime - audioCtx.currentTime - 0.025) * 1000);
            recorderClockTimer = setTimeout(() => {
                if (!state.recorder.isCountingIn) return;
                state.recorder.isCountingIn = false;
                state.recorder.isRecording = true;
                state.recorder.currentRecBeat = 0;
                if (typeof syncRecorderUI === 'function') syncRecorderUI();
                runRecordingClockTick();
            }, msToStart);
            return;
        }

        const delayMs = Math.max(12, (recorderNextBeatAudioTime - audioCtx.currentTime - 0.025) * 1000);
        recorderClockTimer = setTimeout(runRecordingClockTick, delayMs);
        return;
    }

    // Grabando en vivo
    const beatIdx = state.recorder.currentRecBeat;
    const beatInBar = beatIdx % 4;
    const barNum = Math.floor(beatIdx / 4) + 1;

    if (state.recorder.metronomeEnabled) {
        playMetronomeClick(beatInBar === 0, offset);
    }
    updateBeatLEDs(beatInBar);
    if (typeof updateRecorderBeatIndicators === 'function') {
        updateRecorderBeatIndicators(beatInBar, barNum, 0);
    }

    // Actualiza previsualización cuantizada en vivo mientras toca
    if (state.recorder.rawEvents.length > 0) {
        requantizeRecordedTake(false);
    }

    state.recorder.currentRecBeat++;
    recorderNextBeatAudioTime += beatSec;
    const delayMs = Math.max(12, (recorderNextBeatAudioTime - audioCtx.currentTime - 0.025) * 1000);
    recorderClockTimer = setTimeout(runRecordingClockTick, delayMs);
}

function stopLiveRecording() {
    const wasRecording = state.recorder.isRecording;
    const nowTime = audioCtx ? audioCtx.currentTime : 0;

    // Cierra cualquier nota que siga presionada al detener
    activeHeldPadMap.forEach(ev => {
        if (ev && ev.releaseTime === null) {
            ev.releaseTime = nowTime;
        }
    });
    activeHeldPadMap.clear();

    stopRecorderClock();
    state.recorder.isRecording = false;
    state.recorder.isCountingIn = false;
    updateBeatLEDs(-1);

    if (wasRecording && state.recorder.rawEvents.length > 0) {
        requantizeRecordedTake(true);
        const bars = Math.max(1, Math.round(state.recorder.totalBeats / 4));
        showToast(`🎙️ Grabación lista: ${state.recorder.quantizedEvents.length} acordes en ${bars} ${bars === 1 ? 'compás' : 'compases'} (cuantizado)`);
    } else if (wasRecording) {
        showToast('Grabación detenida (no se registraron acordes)');
    }

    if (typeof syncRecorderUI === 'function') syncRecorderUI();
    if (typeof renderRecordedTakeTimeline === 'function') renderRecordedTakeTimeline();
}

function triggerRecorderPadDown(padIndex, sourceId = `pad_${padIndex}`) {
    const pads = getRecorderPadChords();
    const chord = pads[padIndex];
    if (!chord) return;

    initAudioEngine();
    const pressTime = audioCtx.currentTime;

    // Dispara sonido inmediato con latencia mínima
    const effectiveArp = state.recorder.padSource === 'sequence' ? (chord.arpRate || 'global') : 'global';
    playEPChord(chord.notes, 1.35, effectiveArp);

    if (typeof setRecorderPadVisualActive === 'function') {
        setRecorderPadVisualActive(padIndex, true);
    }

    // Acepta grabación durante isRecording o en la anticipación natural del último 22% de pulso de la pre-cuenta
    const beatSec = 60 / (recordingStartBpm || state.bpm);
    const earlyLeadIn = state.recorder.isCountingIn && (recordingOriginAudioTime - pressTime) <= beatSec * 0.24;

    if (state.recorder.isRecording || earlyLeadIn) {
        const rawEv = {
            id: `rec_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
            padIndex,
            name: chord.name,
            roman: chord.roman || chord.name,
            notes: [...chord.notes],
            arpRate: effectiveArp,
            pressTime,
            releaseTime: null
        };
        state.recorder.rawEvents.push(rawEv);
        activeHeldPadMap.set(sourceId, rawEv);
        requantizeRecordedTake(false);
    }
}

function triggerRecorderPadUp(padIndex, sourceId = `pad_${padIndex}`) {
    if (typeof setRecorderPadVisualActive === 'function') {
        setRecorderPadVisualActive(padIndex, false);
    }
    const held = activeHeldPadMap.get(sourceId);
    if (held) {
        held.releaseTime = audioCtx ? audioCtx.currentTime : held.pressTime + 0.35;
        activeHeldPadMap.delete(sourceId);
        if (state.recorder.isRecording) {
            requantizeRecordedTake(false);
        }
    }
}

/**
 * Cuantización Inteligente Multi-Grilla:
 * Combina jerarquía métrica (negra 1/4 > corchea 1/8 > semicorchea 1/16 y tresillo 1/8T)
 * para corregir la imprecisión natural humana sin destruir síncopas, contratiempos ni ritmos rápidos.
 */
function smartQuantizeSingleBeat(rawBeat, prevGapBeats, nextGapBeats, mode) {
    if (mode === 'free') {
        return Math.round(rawBeat * 48) / 48;
    }
    if (mode === '1_4') {
        return Math.round(rawBeat);
    }
    if (mode === '1_8') {
        return Math.round(rawBeat * 2) / 2;
    }
    if (mode === '1_8t') {
        return Math.round(rawBeat * 3) / 3;
    }
    if (mode === '1_16') {
        return Math.round(rawBeat * 4) / 4;
    }

    // Modo 'smart' (Inteligente Multi-Grilla)
    const q4 = Math.round(rawBeat);
    const q8 = Math.round(rawBeat * 2) / 2;
    const q16 = Math.round(rawBeat * 4) / 4;
    const q8t = Math.round(rawBeat * 3) / 3;

    const err4 = Math.abs(rawBeat - q4);
    const err8 = Math.abs(rawBeat - q8);
    const err16 = Math.abs(rawBeat - q16);
    const err8t = Math.abs(rawBeat - q8t);

    const minGap = Math.min(prevGapBeats, nextGapBeats);
    const isFastPassage = minGap < 0.42;
    const isTripletSpacing = (prevGapBeats >= 0.25 && prevGapBeats <= 0.41) || (nextGapBeats >= 0.25 && nextGapBeats <= 0.41);

    if (isFastPassage) {
        if (isTripletSpacing && err8t <= 0.07 && err8t < err16 * 0.78) {
            return q8t;
        }
        return q16;
    }

    // Gravedad métrica jerárquica para pasajes normales y sincopados:
    // 1. Pulso principal (1/4): absorbe desviaciones humanas de hasta ±0.14 pulsos
    if (err4 <= 0.14) return q4;
    // 2. Contratiempo / corchea (1/8) y ritmos con puntillo (3-3-2): absorbe hasta ±0.11 pulsos
    if (err8 <= 0.11) return q8;
    // 3. Tresillo intencional (1/8T)
    if (err8t <= 0.055 && err8t < err16 * 0.65) return q8t;
    // 4. Síncopa / anticipación de semicorchea (1/16)
    return q16;
}

function quantizeDurationBeats(rawDurBeats, mode) {
    if (mode === 'free') return Math.max(0.125, Math.round(rawDurBeats * 48) / 48);
    if (mode === '1_4') return Math.max(0.5, Math.round(rawDurBeats * 2) / 2);
    if (mode === '1_8') return Math.max(0.5, Math.round(rawDurBeats * 2) / 2);
    if (mode === '1_8t') return Math.max(1 / 3, Math.round(rawDurBeats * 3) / 3);
    if (mode === '1_16') return Math.max(0.25, Math.round(rawDurBeats * 4) / 4);

    // En modo smart: redondea duraciones a cuartos/corcheas si son largas, o semicorcheas si son stabs cortos
    if (rawDurBeats >= 0.85) {
        return Math.max(0.5, Math.round(rawDurBeats * 2) / 2);
    }
    return Math.max(0.25, Math.round(rawDurBeats * 4) / 4);
}

function quantizeRawPerformance(rawEvents, quantizeMode, sustainMode, bpm) {
    if (!rawEvents || rawEvents.length === 0) {
        return { events: [], totalBeats: 0 };
    }

    const beatSec = 60 / bpm;
    const rawBeatsList = rawEvents.map(ev => {
        const rawStart = (ev.pressTime - recordingOriginAudioTime) / beatSec;
        const clampedStart = rawStart < 0 && rawStart >= -0.25 ? 0 : Math.max(0, rawStart);
        const rawDur = ev.releaseTime !== null
            ? Math.max(0.08, (ev.releaseTime - ev.pressTime) / beatSec)
            : 0.75;
        return { ev, rawStart: clampedStart, rawDur };
    });

    // 1. Cuantiza el inicio de cada golpe usando el contexto de golpes vecinos
    const snapped = rawBeatsList.map((item, idx) => {
        const prevGap = idx > 0 ? Math.max(0.05, item.rawStart - rawBeatsList[idx - 1].rawStart) : 4.0;
        const nextGap = idx < rawBeatsList.length - 1 ? Math.max(0.05, rawBeatsList[idx + 1].rawStart - item.rawStart) : 4.0;
        const startBeat = Math.max(0, smartQuantizeSingleBeat(item.rawStart, prevGap, nextGap, quantizeMode));
        return {
            ...item,
            startBeat
        };
    });

    // 2. Evita colisiones si dos golpes consecutivos cayeron en el mismo punto de grilla
    const minStep = quantizeMode === '1_8t' ? (1 / 3) : (quantizeMode === '1_4' ? 0.5 : 0.25);
    for (let i = 1; i < snapped.length; i++) {
        if (snapped[i].startBeat <= snapped[i - 1].startBeat + 1e-4) {
            snapped[i].startBeat = snapped[i - 1].startBeat + minStep;
        }
    }

    // 3. Calcula la longitud total en compases completos de 4 pulsos (o 2 si es una frase mínima)
    const lastItem = snapped[snapped.length - 1];
    const lastEndEstimate = lastItem.startBeat + Math.max(0.5, quantizeDurationBeats(lastItem.rawDur, quantizeMode));
    const totalBeats = lastEndEstimate <= 2.05
        ? 2
        : Math.ceil(lastEndEstimate / 4) * 4;

    // 4. Resuelve duración final de cada acorde (Legato vs Duración Real con silencios)
    const quantizedEvents = snapped.map((item, idx) => {
        const nextBoundary = idx < snapped.length - 1 ? snapped[idx + 1].startBeat : totalBeats;
        const maxAvailable = Math.max(0.2, nextBoundary - item.startBeat);

        let durationBeats;
        if (sustainMode === 'legato') {
            durationBeats = maxAvailable;
        } else {
            const qDur = quantizeDurationBeats(item.rawDur, quantizeMode);
            durationBeats = Math.min(maxAvailable, Math.max(0.25, qDur));
        }

        return {
            id: item.ev.id,
            padIndex: item.ev.padIndex,
            name: item.ev.name,
            roman: item.ev.roman,
            notes: [...item.ev.notes],
            arpRate: item.ev.arpRate || 'global',
            startBeat: Math.round(item.startBeat * 1000) / 1000,
            durationBeats: Math.round(durationBeats * 1000) / 1000
        };
    });

    return { events: quantizedEvents, totalBeats };
}

function requantizeRecordedTake(shouldRender = true) {
    const result = quantizeRawPerformance(
        state.recorder.rawEvents,
        state.recorder.quantizeMode,
        state.recorder.sustainMode,
        recordingStartBpm || state.bpm
    );
    state.recorder.quantizedEvents = result.events;
    state.recorder.totalBeats = result.totalBeats;

    if (shouldRender && typeof renderRecordedTakeTimeline === 'function') {
        renderRecordedTakeTimeline();
    }
    if (shouldRender && typeof syncRecorderUI === 'function') {
        syncRecorderUI();
    }
}

function removeRecordedEventById(evId) {
    state.recorder.rawEvents = state.recorder.rawEvents.filter(e => e.id !== evId);
    requantizeRecordedTake(true);
    showToast('Golpe eliminado de la grabación');
}

function clearRecordedTake() {
    stopRecordedTakePlayback();
    state.recorder.rawEvents = [];
    state.recorder.quantizedEvents = [];
    state.recorder.totalBeats = 0;
    state.recorder.playheadBeat = -1;
    if (typeof renderRecordedTakeTimeline === 'function') renderRecordedTakeTimeline();
    if (typeof syncRecorderUI === 'function') syncRecorderUI();
    showToast('Toma grabada eliminada');
}

function toggleRecordedTakePlayback() {
    if (state.recorder.isPlayingTake) {
        stopRecordedTakePlayback();
    } else {
        startRecordedTakePlayback();
    }
}

function startRecordedTakePlayback() {
    if (!state.recorder.quantizedEvents || state.recorder.quantizedEvents.length === 0) {
        showToast('Graba primero una toma para escucharla');
        return;
    }

    if (state.isPlaying) stopPlayback();
    if (state.recorder.isRecording || state.recorder.isCountingIn) stopLiveRecording();
    stopRecorderClock();

    initAudioEngine();
    flushPreviewVoices();
    state.recorder.isPlayingTake = true;
    takeCurrentBeat = 0;
    state.recorder.playheadBeat = 0;
    takeNextBeatAudioTime = audioCtx.currentTime + 0.025;

    if (typeof syncRecorderUI === 'function') syncRecorderUI();
    runRecordedTakePlaybackStep();
}

function stopRecordedTakePlayback() {
    state.recorder.isPlayingTake = false;
    state.recorder.playheadBeat = -1;
    if (takePlaybackTimer) {
        clearTimeout(takePlaybackTimer);
        takePlaybackTimer = null;
    }
    flushSequencerVoices();
    updateBeatLEDs(-1);
    if (typeof syncRecorderUI === 'function') syncRecorderUI();
    if (typeof updateRecordedTakePlayhead === 'function') updateRecordedTakePlayhead(-1);
}

function runRecordedTakePlaybackStep() {
    if (!state.recorder.isPlayingTake) return;

    const totalBeats = state.recorder.totalBeats;
    if (totalBeats <= 0 || state.recorder.quantizedEvents.length === 0) {
        stopRecordedTakePlayback();
        return;
    }

    const now = audioCtx.currentTime;
    if (takeNextBeatAudioTime < now + 0.005) {
        takeNextBeatAudioTime = now + 0.01;
    }
    const baseStartOffset = Math.max(0, takeNextBeatAudioTime - now);
    const beatDurationSec = 60 / state.bpm;
    const b = takeCurrentBeat;

    // Opcionalmente marca el pulso del metrónomo mientras escuchas tu grabación
    if (state.recorder.metronomeEnabled) {
        playMetronomeClick(b % 4 === 0, baseStartOffset);
    }

    // Dispara todos los acordes grabados cuyo inicio cae dentro del pulso [b, b + 1)
    const eventsInBeat = state.recorder.quantizedEvents.filter(
        ev => ev.startBeat >= b - 1e-4 && ev.startBeat < b + 1 - 1e-4
    );

    eventsInBeat.forEach((ev, idx) => {
        const offsetInBeatSec = Math.max(0, (ev.startBeat - b) * beatDurationSec);
        const effRate = typeof getEffectiveChordArpRate === 'function' ? getEffectiveChordArpRate(ev) : 'off';

        if (effRate !== 'off' && typeof computeArpEventsForDuration === 'function') {
            const arpNotes = computeArpEventsForDuration(
                ev.notes,
                ev.durationBeats,
                state.bpm,
                effRate,
                state.arp.patternId,
                state.arp.octaves,
                state.arp.gate,
                idx + b + 1
            );
            if (arpNotes) {
                arpNotes.forEach(an => {
                    playEPNote(
                        an.midi,
                        an.durationSec,
                        baseStartOffset + offsetInBeatSec + an.startOffsetSec,
                        an.velocity,
                        { releaseScale: an.releaseScale, bus: 'sequencer' }
                    );
                });
            }
        } else {
            const durSec = Math.max(0.08, ev.durationBeats * beatDurationSec * 0.93);
            playBlockEPChord(ev.notes, durSec, baseStartOffset + offsetInBeatSec, 'sequencer');
        }
    });

    state.recorder.playheadBeat = b;
    updateBeatLEDs(b % 4);
    if (typeof updateRecordedTakePlayhead === 'function') {
        updateRecordedTakePlayhead(b);
    }

    takeNextBeatAudioTime += beatDurationSec;
    const delayMs = Math.max(12, (takeNextBeatAudioTime - audioCtx.currentTime - 0.025) * 1000);

    takePlaybackTimer = setTimeout(() => {
        if (!state.recorder.isPlayingTake) return;
        takeCurrentBeat++;
        if (takeCurrentBeat >= totalBeats) {
            if (state.isLooping) {
                takeCurrentBeat = 0;
            } else {
                stopRecordedTakePlayback();
                return;
            }
        }
        runRecordedTakePlaybackStep();
    }, delayMs);
}
