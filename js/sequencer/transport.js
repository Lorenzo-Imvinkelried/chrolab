/**
 * Responsabilidad: Motor de reloj BPM sincronizado con Web Audio API y control del transporte (reproducir, pausar, detener y bucle).
 */
let playbackTimer = null;
let nextBeatAudioTime = 0;

function updateBPM(val) {
    const parsed = parseInt(val, 10);
    if (isNaN(parsed)) return;
    const clamped = Math.max(40, Math.min(240, parsed));
    state.bpm = clamped;

    const slider = document.getElementById('bpmSlider');
    if (slider && slider.value !== String(clamped)) slider.value = clamped;
    const input = document.getElementById('bpmInput');
    if (input && input.value !== String(clamped)) input.value = clamped;

    if (typeof renderRecordedTakeTimeline === 'function' && state.recorder && state.recorder.quantizedEvents.length > 0) {
        renderRecordedTakeTimeline();
    }
}

function onBPMInputTyping(val) {
    const parsed = parseInt(val, 10);
    if (isNaN(parsed)) return;
    if (parsed >= 40 && parsed <= 240) {
        state.bpm = parsed;
        const slider = document.getElementById('bpmSlider');
        if (slider) slider.value = parsed;
        if (typeof renderRecordedTakeTimeline === 'function' && state.recorder && state.recorder.quantizedEvents.length > 0) {
            renderRecordedTakeTimeline();
        }
    }
}

function commitBPMInput(val) {
    const parsed = parseInt(val, 10);
    const finalBpm = isNaN(parsed) ? state.bpm : Math.max(40, Math.min(240, parsed));
    updateBPM(finalBpm);
}

function toggleLoop() {
    state.isLooping = !state.isLooping;
    updateLoopButtonUI();
}

function togglePlay() {
    if (state.isPlaying) {
        pausePlayback();
    } else {
        startPlayback();
    }
}

function startPlayback() {
    if (state.sequence.length === 0) {
        showToast('Agrega acordes a la secuencia primero');
        return;
    }
    if (typeof stopRecorderClock === 'function' && state.recorder && state.recorder.metronomeRunning) {
        stopRecorderClock();
    }
    if (typeof stopRecordedTakePlayback === 'function' && state.recorder && state.recorder.isPlayingTake) {
        stopRecordedTakePlayback();
    }
    if (typeof stopLiveRecording === 'function' && state.recorder && (state.recorder.isRecording || state.recorder.isCountingIn)) {
        stopLiveRecording();
    }
    initAudioEngine();
    flushPreviewVoices();
    state.isPlaying = true;
    if (state.currentPlayIndex < 0 || state.currentPlayIndex >= state.sequence.length) {
        state.currentPlayIndex = 0;
        state.currentBeatInChord = 0;
    }

    nextBeatAudioTime = audioCtx.currentTime + 0.02;
    updatePlayButtonUI();
    runSequencerStep();
}

function pausePlayback() {
    state.isPlaying = false;
    if (playbackTimer) clearTimeout(playbackTimer);
    flushSequencerVoices();
    updatePlayButtonUI();
    renderSequenceTimeline();
}

function stopPlayback() {
    state.isPlaying = false;
    if (playbackTimer) clearTimeout(playbackTimer);
    flushSequencerVoices();
    state.currentPlayIndex = -1;
    state.currentBeatInChord = 0;
    updatePlayButtonUI();
    updateBeatLEDs(-1);
    renderSequenceTimeline();
}

function runSequencerStep() {
    if (!state.isPlaying) return;

    const currentChord = state.sequence[state.currentPlayIndex];
    if (!currentChord) {
        stopPlayback();
        return;
    }

    const now = audioCtx.currentTime;
    if (nextBeatAudioTime < now + 0.005) {
        nextBeatAudioTime = now + 0.01;
    }
    const baseStartOffset = Math.max(0, nextBeatAudioTime - now);
    const beatDurationSec = 60 / state.bpm;

    const beatArpEvents = getChordBeatArpEvents(
        currentChord,
        state.currentBeatInChord,
        state.bpm,
        state.currentPlayIndex
    );

    if (beatArpEvents !== null) {
        beatArpEvents.forEach(ev => {
            const offsetInBeatSec = (ev.beatOffset - state.currentBeatInChord) * beatDurationSec;
            playEPNote(
                ev.midi,
                ev.durationSec,
                baseStartOffset + Math.max(0, offsetInBeatSec),
                ev.velocity,
                { releaseScale: ev.releaseScale, bus: 'sequencer' }
            );
        });
    } else if (state.currentBeatInChord === 0) {
        const totalChordSec = beatDurationSec * currentChord.beats * 0.92;
        playBlockEPChord(currentChord.notes, totalChordSec, baseStartOffset, 'sequencer');
    }

    if (state.currentBeatInChord === 0) {
        state.selectedSeqIndex = state.currentPlayIndex;
        renderEditor();
    }

    updateBeatLEDs(state.currentBeatInChord % 4);
    renderSequenceTimeline();

    nextBeatAudioTime += beatDurationSec;
    const delayMs = Math.max(12, (nextBeatAudioTime - audioCtx.currentTime - 0.025) * 1000);

    playbackTimer = setTimeout(() => {
        if (!state.isPlaying) return;
        state.currentBeatInChord++;
        if (state.currentBeatInChord >= currentChord.beats) {
            state.currentBeatInChord = 0;
            state.currentPlayIndex++;
            if (state.currentPlayIndex >= state.sequence.length) {
                if (state.isLooping) {
                    state.currentPlayIndex = 0;
                } else {
                    stopPlayback();
                    return;
                }
            }
        }
        runSequencerStep();
    }, delayMs);
}
