/**
 * Responsabilidad: Punto de entrada e inicialización general de la aplicación al cargar el DOM.
 */
function initApp() {
    renderRootNoteButtons();

    const synthPatchSelect = document.getElementById('synthPatchSelect');
    if (synthPatchSelect) {
        synthPatchSelect.innerHTML = Object.values(SYNTH_PATCHES).map(p =>
            `<option value="${p.id}" ${p.id === state.synth.patchId ? 'selected' : ''}>${p.name}</option>`
        ).join('');
    }

    const scaleSelect = document.getElementById('scaleSelect');
    scaleSelect.innerHTML = Object.entries(SCALES).map(([key, sc]) =>
        `<option value="${key}" ${key === state.scaleKey ? 'selected' : ''}>${sc.name}</option>`
    ).join('');

    const manualSelect = document.getElementById('manualAddNoteSelect');
    let manualOptions = '';
    for (let m = 83; m >= 36; m--) {
        manualOptions += `<option value="${m}" ${m === 60 ? 'selected' : ''}>${midiToNoteName(m)} (MIDI ${m})</option>`;
    }
    manualSelect.innerHTML = manualOptions;

    document.getElementById('bpmSlider').value = state.bpm;
    const bpmInput = document.getElementById('bpmInput');
    if (bpmInput) bpmInput.value = state.bpm;

    initGeneratorUI();
    initArpUI();
    initFavoritesStore();
    regenerateScalePalette();

    if (state.favorites.length > 0) {
        loadFavoriteIntoSequence(state.favorites[0].id, false);
    } else {
        triggerSmartProgressionGenerator(false);
    }

    renderFavoritesList();
    syncFavoriteButtonsState();
    initRecorderUI();
    setupGlobalEvents();
}

window.onload = initApp;
