/**
 * Responsabilidad: Estado reactivo centralizado de la aplicación.
 */
const state = {
    rootPitchClass: 0,
    scaleKey: 'major',
    extensionType: '9th',
    baseOctave: 4,
    bpm: 118,
    isPlaying: false,
    isLooping: true,
    selectedSeqIndex: 0,
    currentPlayIndex: -1,
    currentBeatInChord: 0,
    paletteChords: [],
    borrowedChords: [],
    sequence: [],
    favorites: [],
    activeFavoriteId: null,
    editingFavoriteId: null,
    lastGeneratedVibe: null,
    chordSwapUndoStack: [],
    substituterSeed: 0,
    substituterCycleIndices: {},
    recorder: {
        metronomeEnabled: true,
        metronomeVolume: 0.75,
        metronomeRunning: false,
        countInEnabled: true,
        isCountingIn: false,
        countInBeat: 0,
        isRecording: false,
        isPlayingTake: false,
        padSource: 'sequence', // 'sequence' | 'palette'
        quantizeMode: 'smart', // 'smart' | '1_4' | '1_8' | '1_8t' | '1_16' | 'free'
        sustainMode: 'legato', // 'legato' | 'real'
        currentRecBeat: 0,
        playheadBeat: -1,
        rawEvents: [],
        quantizedEvents: [],
        totalBeats: 0
    },
    synth: {
        patchId: 'nina_glass_pluck',
        volume: 0.85,
        bell: 0.72,
        tremolo: 0.35,
        release: 1.6,
        strumMs: 22,
        crystal: 0.75
    },
    arp: {
        enabled: false,
        rateId: '1_16',
        patternId: 'up',
        octaves: 1,
        gate: 0.68,
        activePresetId: 'block',
        dynamicCurveIndex: 0
    },
    dragState: {
        isDragging: false,
        startMidi: null,
        currentMidi: null
    }
};
