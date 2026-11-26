/**
 * Responsabilidad: Persistencia en localStorage y operaciones CRUD sobre la biblioteca de secuencias favoritas.
 */
const FAVORITES_STORAGE_KEY = 'chordlab_favorites_v1';
const FAVORITES_INIT_FLAG_KEY = 'chordlab_favorites_initialized_v1';

function cloneDefaultFavorites() {
    return DEFAULT_FAVORITES.map(fav => ({
        ...fav,
        arpConfig: fav.arpConfig ? { ...fav.arpConfig } : null,
        chords: fav.chords.map(c => ({ ...c, offsets: [...c.offsets] }))
    }));
}

function saveFavoritesToStorage() {
    try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(state.favorites));
        localStorage.setItem(FAVORITES_INIT_FLAG_KEY, '1');
    } catch (_) {
        // Entornos sin localStorage disponible
    }
}

function initFavoritesStore() {
    try {
        const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
        const alreadyInit = localStorage.getItem(FAVORITES_INIT_FLAG_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                state.favorites = parsed;
                return;
            }
        }
        if (!alreadyInit) {
            state.favorites = cloneDefaultFavorites();
            saveFavoritesToStorage();
        } else {
            state.favorites = [];
        }
    } catch (_) {
        state.favorites = cloneDefaultFavorites();
    }
}

function computeCurrentSequenceOffsets() {
    const baseMidi = (state.baseOctave + 1) * 12 + state.rootPitchClass;
    return state.sequence.map(ch => ({
        offsets: [...ch.notes].sort((a, b) => a - b).map(m => m - baseMidi),
        label: ch.roman || ch.name || '',
        beats: ch.beats || 4,
        arpRate: ch.arpRate || 'global'
    }));
}

function computeChordsFingerprint(chordsWithOffsets, arpConfig = null) {
    const chordSig = chordsWithOffsets
        .map(c => `${c.offsets.join(',')}|${c.beats || 4}|${c.arpRate || 'global'}`)
        .join('::');
    const arpSig = arpConfig && arpConfig.enabled
        ? `${arpConfig.rateId}|${arpConfig.patternId}|${arpConfig.octaves}`
        : 'block';
    return `${chordSig}##${arpSig}`;
}

function findMatchingFavoriteForCurrentSequence() {
    if (!state.sequence || state.sequence.length === 0) return null;
    const currentChords = computeCurrentSequenceOffsets();
    const currentArp = buildCurrentArpSnapshot();
    const currentFp = computeChordsFingerprint(currentChords, currentArp);
    return state.favorites.find(fav => computeChordsFingerprint(fav.chords, fav.arpConfig || null) === currentFp) || null;
}

function buildFavoriteAutoName() {
    const prefix = state.lastGeneratedVibe ? state.lastGeneratedVibe : '⭐ Mi Arreglo';
    const chordSummary = state.sequence.slice(0, 4).map(c => c.name).join('–');
    const suffix = state.sequence.length > 4 ? '…' : '';
    return `${prefix} · ${chordSummary}${suffix}`;
}

function buildFavoriteDesc() {
    return state.sequence.map(c => c.roman || c.name).join(' – ');
}

function buildCurrentArpSnapshot() {
    const hasPerChordArp = state.sequence.some(c => c.arpRate && c.arpRate !== 'global' && c.arpRate !== 'off');
    if (!state.arp.enabled && !hasPerChordArp) {
        return null;
    }
    return {
        enabled: state.arp.enabled,
        rateId: state.arp.rateId,
        patternId: state.arp.patternId,
        octaves: state.arp.octaves,
        gate: state.arp.gate,
        activePresetId: state.arp.activePresetId
    };
}

function addCurrentSequenceToFavorites(customName = null) {
    if (!state.sequence || state.sequence.length === 0) {
        showToast('Agrega o genera acordes antes de guardar en Favoritos');
        return null;
    }

    const existing = findMatchingFavoriteForCurrentSequence();
    if (existing) {
        state.activeFavoriteId = existing.id;
        return existing;
    }

    const chords = computeCurrentSequenceOffsets();
    const arpConfig = buildCurrentArpSnapshot();
    const newFav = {
        id: `fav_user_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        name: (customName && customName.trim()) ? customName.trim() : buildFavoriteAutoName(),
        desc: buildFavoriteDesc(),
        vibe: state.lastGeneratedVibe || 'Personalizado',
        arpConfig,
        chords
    };

    state.favorites.unshift(newFav);
    state.activeFavoriteId = newFav.id;
    saveFavoritesToStorage();
    return newFav;
}

function removeFavoriteById(favId) {
    const idx = state.favorites.findIndex(f => f.id === favId);
    if (idx === -1) return null;
    const removed = state.favorites.splice(idx, 1)[0];
    if (state.activeFavoriteId === favId) {
        state.activeFavoriteId = null;
    }
    if (state.editingFavoriteId === favId) {
        state.editingFavoriteId = null;
    }
    saveFavoritesToStorage();
    return removed;
}

function renameFavoriteById(favId, newName) {
    const fav = state.favorites.find(f => f.id === favId);
    if (!fav) return null;
    const trimmed = (newName || '').trim();
    if (!trimmed) return null;
    fav.name = trimmed;
    saveFavoritesToStorage();
    return fav;
}

function restoreDefaultFavorites() {
    const existingIds = new Set(state.favorites.map(f => f.id));
    const defaultsToAdd = cloneDefaultFavorites().filter(d => !existingIds.has(d.id));
    state.favorites = [...state.favorites, ...defaultsToAdd];
    saveFavoritesToStorage();
    return defaultsToAdd.length;
}

function loadFavoriteIntoSequence(favId, playPreview = true) {
    const fav = state.favorites.find(f => f.id === favId);
    if (!fav || !fav.chords || fav.chords.length === 0) return null;

    const baseMidi = (state.baseOctave + 1) * 12 + state.rootPitchClass;

    state.sequence = fav.chords.map(cc => {
        const notes = cc.offsets
            .map(o => Math.max(24, Math.min(96, baseMidi + o)))
            .sort((a, b) => a - b);
        const analysis = analyzeChordNotes(notes, state.rootPitchClass);
        return {
            roman: cc.label || analysis.roman,
            name: analysis.name,
            qualityDesc: analysis.qualityDesc,
            notes: [...notes],
            originalNotes: [...notes],
            beats: cc.beats || 4,
            arpRate: cc.arpRate || 'global',
            isCustom: false,
            isBorrowed: hasOutOfScaleNotes(notes)
        };
    });

    // Si el favorito se guardó con configuración de arpegio propia, la restaura; si no, respeta el arpegiador actual
    if (fav.arpConfig) {
        state.arp.enabled = Boolean(fav.arpConfig.enabled);
        state.arp.rateId = fav.arpConfig.rateId || '1_16';
        state.arp.patternId = fav.arpConfig.patternId || 'up';
        state.arp.octaves = fav.arpConfig.octaves || 1;
        state.arp.gate = fav.arpConfig.gate || 0.68;
        state.arp.activePresetId = fav.arpConfig.activePresetId || (state.arp.enabled ? 'custom' : 'block');
        if (typeof syncArpUIControls === 'function') {
            syncArpUIControls();
        }
    } else if (state.arp.activePresetId === 'dynamic_contrast' && typeof applyDynamicArpCurveToSequence === 'function') {
        applyDynamicArpCurveToSequence(false);
    }

    state.selectedSeqIndex = 0;
    state.activeFavoriteId = fav.id;
    state.chordSwapUndoStack = [];
    state.substituterCycleIndices = {};
    state.lastGeneratedVibe = fav.vibe || fav.name;

    renderSequenceTimeline();
    renderEditor();
    if (typeof syncArpUIControls === 'function') {
        syncArpUIControls();
    }

    if (playPreview && state.sequence[0] && !state.isPlaying) {
        playEPChord(state.sequence[0].notes, 1.05, state.sequence[0].arpRate);
        showToast(`⭐ "${fav.name}" cargado en ${NOTE_NAMES[state.rootPitchClass]}`);
    }

    return fav;
}
