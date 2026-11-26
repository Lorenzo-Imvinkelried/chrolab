/**
 * Responsabilidad: Gestión de operaciones CRUD y edición estructural sobre la secuencia de acordes (añadir, reemplazar, mover, duplicar, eliminar y configurar duración/arpegio).
 */
function addPaletteChordToSequence(idx) {
    const template = state.paletteChords[idx];
    if (!template) return;
    const newChord = {
        degreeIndex: template.degreeIndex,
        roman: template.roman,
        name: template.name,
        qualityDesc: template.qualityDesc,
        notes: [...template.notes],
        originalNotes: [...template.notes],
        beats: 4,
        arpRate: 'global',
        isCustom: false
    };
    state.sequence.push(newChord);
    state.selectedSeqIndex = state.sequence.length - 1;
    state.activeFavoriteId = null;
    playEPChord(newChord.notes, 0.9, newChord.arpRate);
    renderSequenceTimeline();
    renderEditor();
    showToast(`Acorde ${newChord.name} añadido a la secuencia`);
}

function addBorrowedChordToSequence(idx) {
    const template = state.borrowedChords[idx];
    if (!template) return;
    const newChord = {
        ...template,
        notes: [...template.notes],
        originalNotes: [...template.notes],
        beats: 4,
        arpRate: 'global'
    };
    state.sequence.push(newChord);
    state.selectedSeqIndex = state.sequence.length - 1;
    state.activeFavoriteId = null;
    playEPChord(newChord.notes, 1.0, newChord.arpRate);
    renderSequenceTimeline();
    renderEditor();
    showToast(`Acorde fuera de escala ${newChord.name} (${newChord.roman}) añadido`);
}

function replaceSelectedWithBorrowed(idx) {
    const template = state.borrowedChords[idx];
    if (!template) return;
    if (state.sequence.length === 0) {
        addBorrowedChordToSequence(idx);
        return;
    }
    const targetIdx = state.selectedSeqIndex;
    replaceSequenceChordWithCandidate(targetIdx, template, `Préstamo modal ${template.name}`);
}

function replaceSelectedWithPalette(idx) {
    const template = state.paletteChords[idx];
    if (!template) return;
    if (state.sequence.length === 0) {
        addPaletteChordToSequence(idx);
        return;
    }
    const targetIdx = state.selectedSeqIndex;
    replaceSequenceChordWithCandidate(targetIdx, template, `Acorde diatónico ${template.name}`);
}

function replaceSequenceChordWithCandidate(targetIdx, candidate, toastDetail = null) {
    if (targetIdx < 0 || targetIdx >= state.sequence.length || !candidate) return;
    const prevChord = state.sequence[targetIdx];

    // Guarda snapshot en el historial de deshacer antes de reemplazar
    state.chordSwapUndoStack.push({
        seqIndex: targetIdx,
        previousChord: {
            ...prevChord,
            notes: [...prevChord.notes],
            originalNotes: [...(prevChord.originalNotes || prevChord.notes)]
        }
    });
    if (state.chordSwapUndoStack.length > 25) {
        state.chordSwapUndoStack.shift();
    }

    const preservedBeats = prevChord.beats || 4;
    const preservedArpRate = prevChord.arpRate || 'global';

    state.sequence[targetIdx] = {
        degreeIndex: candidate.degreeIndex,
        roman: candidate.roman || candidate.name,
        name: candidate.name,
        qualityDesc: candidate.qualityDesc || '',
        notes: [...candidate.notes],
        originalNotes: [...candidate.notes],
        beats: preservedBeats,
        arpRate: preservedArpRate,
        isCustom: false,
        isBorrowed: hasOutOfScaleNotes(candidate.notes)
    };

    state.selectedSeqIndex = targetIdx;
    state.activeFavoriteId = null;

    if (!state.isPlaying) {
        playEPChord(state.sequence[targetIdx].notes, 1.0, preservedArpRate);
    }

    renderSequenceTimeline();
    renderEditor();

    const msg = toastDetail
        ? `🔄 Paso #${targetIdx + 1} cambiado a ${toastDetail}`
        : `🔄 Paso #${targetIdx + 1} cambiado por ${candidate.name}`;
    showToast(msg);
}

function undoLastChordSwap() {
    if (!state.chordSwapUndoStack || state.chordSwapUndoStack.length === 0) {
        showToast('No hay cambios de acorde para deshacer');
        return;
    }
    const entry = state.chordSwapUndoStack.pop();
    if (!entry || entry.seqIndex < 0 || entry.seqIndex >= state.sequence.length) return;

    state.sequence[entry.seqIndex] = {
        ...entry.previousChord,
        notes: [...entry.previousChord.notes],
        originalNotes: [...entry.previousChord.originalNotes]
    };
    state.selectedSeqIndex = entry.seqIndex;
    state.activeFavoriteId = null;

    if (!state.isPlaying) {
        playEPChord(state.sequence[entry.seqIndex].notes, 0.95, state.sequence[entry.seqIndex].arpRate);
    }

    renderSequenceTimeline();
    renderEditor();
    showToast(`↩ Paso #${entry.seqIndex + 1} restaurado a ${state.sequence[entry.seqIndex].name}`);
}

function selectSequenceChord(idx) {
    if (idx < 0 || idx >= state.sequence.length) return;
    state.selectedSeqIndex = idx;
    const chord = state.sequence[idx];
    if (state.recorder && (state.recorder.isRecording || state.recorder.isCountingIn) && state.recorder.padSource === 'sequence') {
        triggerRecorderPadDown(idx, `card_${idx}`);
        setTimeout(() => triggerRecorderPadUp(idx, `card_${idx}`), 220);
    } else if (!state.isPlaying) {
        playEPChord(chord.notes, 0.95, chord.arpRate);
    }
    renderSequenceTimeline();
    renderEditor();
}

function duplicateSequenceChord(idx) {
    const orig = state.sequence[idx];
    if (!orig) return;
    const copy = {
        ...orig,
        notes: [...orig.notes],
        originalNotes: [...orig.originalNotes],
        arpRate: orig.arpRate || 'global'
    };
    state.sequence.splice(idx + 1, 0, copy);
    state.selectedSeqIndex = idx + 1;
    state.activeFavoriteId = null;
    renderSequenceTimeline();
    renderEditor();
    showToast(`Acorde ${copy.name} duplicado`);
}

function removeSequenceChord(idx) {
    state.sequence.splice(idx, 1);
    if (state.selectedSeqIndex >= state.sequence.length) {
        state.selectedSeqIndex = Math.max(0, state.sequence.length - 1);
    }
    state.activeFavoriteId = null;
    renderSequenceTimeline();
    renderEditor();
}

function moveSequenceChord(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= state.sequence.length) return;
    const temp = state.sequence[idx];
    state.sequence[idx] = state.sequence[target];
    state.sequence[target] = temp;
    state.selectedSeqIndex = target;
    state.activeFavoriteId = null;
    renderSequenceTimeline();
    renderEditor();
}

function changeChordBeats(idx, val) {
    if (!state.sequence[idx]) return;
    state.sequence[idx].beats = parseInt(val, 10);
    state.activeFavoriteId = null;
    renderSequenceTimeline();
}

function changeChordArpRate(idx, rateVal) {
    const chord = state.sequence[idx];
    if (!chord) return;
    chord.arpRate = rateVal;
    state.selectedSeqIndex = idx;
    state.activeFavoriteId = null;
    renderSequenceTimeline();
    renderEditor();
    if (typeof syncArpUIControls === 'function') {
        syncArpUIControls();
    }
    if (!state.isPlaying) {
        playEPChord(chord.notes, 1.0, chord.arpRate);
    }
    const label = rateVal === 'global'
        ? 'Global'
        : (ARP_RATES[rateVal]?.shortLabel || rateVal);
    showToast(`Paso #${idx + 1} (${chord.name}): velocidad fijada en ${label}`);
}

function clearSequence() {
    stopPlayback();
    state.sequence = [];
    state.selectedSeqIndex = 0;
    state.activeFavoriteId = null;
    state.chordSwapUndoStack = [];
    state.substituterCycleIndices = {};
    renderSequenceTimeline();
    renderEditor();
    showToast('Secuencia limpiada');
}
