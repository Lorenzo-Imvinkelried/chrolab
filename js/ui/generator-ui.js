/**
 * Responsabilidad: Controlador de interfaz del Generador Infinito de Arreglos (lectura de parámetros, disparo procedural y estado visual).
 */
function initGeneratorUI() {
    const worldSelect = document.getElementById('genWorldSelect');
    if (worldSelect && typeof GENERATOR_WORLD_OPTIONS !== 'undefined') {
        worldSelect.innerHTML = GENERATOR_WORLD_OPTIONS.map(w =>
            `<option value="${w.id}" ${w.id === 'random_all' ? 'selected' : ''}>${w.label}</option>`
        ).join('');
    }
}

function triggerSmartProgressionGenerator(playPreview = true) {
    const worldSelect = document.getElementById('genWorldSelect');
    const lengthSelect = document.getElementById('genLengthSelect');
    const styleSelect = document.getElementById('genStyleSelect');
    const rhythmSelect = document.getElementById('genRhythmSelect');

    const options = {
        worldId: worldSelect ? worldSelect.value : 'random_all',
        length: lengthSelect ? parseInt(lengthSelect.value, 10) : 4,
        voicingStyle: styleSelect ? styleSelect.value : 'auto_world',
        rhythmMode: rhythmSelect ? rhythmSelect.value : 'even'
    };

    const result = generateSmartProgression(options);
    state.sequence = result.sequence.map(c => ({ ...c, arpRate: c.arpRate || 'global' }));
    if (state.arp.activePresetId === 'dynamic_contrast' && typeof applyDynamicArpCurveToSequence === 'function') {
        applyDynamicArpCurveToSequence(false);
    }

    state.selectedSeqIndex = 0;
    state.activeFavoriteId = null;
    state.chordSwapUndoStack = [];
    state.substituterCycleIndices = {};
    state.lastGeneratedVibe = result.worldTag || '✨ Arreglo';

    renderSequenceTimeline();
    renderEditor();
    updateGeneratorStatusBadge(result.worldTag, result.blueprintTag);

    if (playPreview && state.sequence[0] && !state.isPlaying) {
        playEPChord(state.sequence[0].notes, 1.05, state.sequence[0].arpRate);
    }

    if (playPreview) {
        const chordSummary = state.sequence.map(c => c.name).join(' → ');
        showToast(`${result.worldTag} (${result.blueprintTag}): ${chordSummary}`);
    }
}

function updateGeneratorStatusBadge(worldTag, blueprintTag) {
    const badge = document.getElementById('genSharedScalesBadge');
    if (!badge) return;

    const rootName = NOTE_NAMES[state.rootPitchClass];
    badge.textContent = `${rootName} · ${worldTag || 'Infinito'}${blueprintTag ? ` · ${blueprintTag}` : ''}`;
    badge.className = 'text-[10px] font-mono-code px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/40 truncate max-w-[230px]';
}
