/**
 * Responsabilidad: Catálogo estático de favoritos iniciales de ejemplo para poblar la biblioteca en el primer arranque.
 * Todos los voicings están diseñados sin choques de semitono (b9 / 2da menor) para sonar limpios en cualquier VST.
 */
const DEFAULT_FAVORITES = [
    {
        id: 'fav_nina_glassy',
        name: '✨ Ninajirachi Glassy',
        desc: 'IVmaj9 – V6/9 – iiim7 – ivm9 (Pedal + Préstamo)',
        vibe: 'EDM / Pedal',
        arpConfig: null,
        chords: [
            { offsets: [-7, 5, 9, 12, 16, 19], label: 'IVmaj9 (Pedal)', beats: 4, arpRate: 'global' },
            { offsets: [-5, 4, 7, 11, 14, 19], label: 'V6/9 (Pedal)', beats: 4, arpRate: 'global' },
            { offsets: [-8, 4, 7, 11, 14, 19], label: 'iiim7 (Pedal)', beats: 4, arpRate: 'global' },
            { offsets: [-7, 5, 8, 12, 15, 19], label: 'ivm9 (Préstamo)', beats: 4, arpRate: 'global' }
        ]
    },
    {
        id: 'fav_nina_euphoria',
        name: '🌸 Ninajirachi Euphoria',
        desc: 'Iadd9/3 – IVmaj9 – vim9 – bVIImaj9',
        vibe: 'Slash + Fuera',
        arpConfig: null,
        chords: [
            { offsets: [-8, 0, 4, 7, 14, 19], label: 'Iadd9/3ra', beats: 4, arpRate: 'global' },
            { offsets: [-7, 5, 9, 12, 16, 19], label: 'IVmaj9', beats: 4, arpRate: 'global' },
            { offsets: [-3, 0, 4, 7, 11, 19], label: 'vim9', beats: 4, arpRate: 'global' },
            { offsets: [-2, 5, 9, 12, 14, 19], label: 'bVIImaj9 (Fuera)', beats: 4, arpRate: 'global' }
        ]
    },
    {
        id: 'fav_future_bass',
        name: '🌈 Future Bass / Kawaii',
        desc: 'IVmaj9 – V9sus4 – III7 – vim9',
        vibe: 'Porter / Anime',
        arpConfig: null,
        chords: [
            { offsets: [-7, 5, 9, 12, 16, 19], label: 'IVmaj9', beats: 4, arpRate: 'global' },
            { offsets: [-5, 5, 9, 12, 14, 19], label: 'V9sus4', beats: 4, arpRate: 'global' },
            { offsets: [-8, 4, 8, 11, 14, 16], label: 'III7 (Dom. Sec.)', beats: 4, arpRate: 'global' },
            { offsets: [-3, 0, 4, 7, 11, 16], label: 'vim9', beats: 4, arpRate: 'global' }
        ]
    },
    {
        id: 'fav_hyperpop',
        name: '⚡ Hyperpop / PC Music',
        desc: 'bVImaj9 – bVII6/9 – vm11 – Imaj9 (Picarda)',
        vibe: 'Rompe-Escala',
        arpConfig: null,
        chords: [
            { offsets: [-4, 3, 7, 10, 12, 19], label: 'bVImaj9', beats: 4, arpRate: 'global' },
            { offsets: [-2, 2, 5, 7, 12, 17], label: 'bVII6/9', beats: 4, arpRate: 'global' },
            { offsets: [-5, 2, 5, 10, 12, 17], label: 'vm11', beats: 4, arpRate: 'global' },
            { offsets: [-12, 0, 4, 7, 11, 14], label: 'Imaj9 (Picarda)', beats: 4, arpRate: 'global' }
        ]
    },
    {
        id: 'fav_edm_festival',
        name: '🔥 EDM Prog / Festival',
        desc: 'vim9 – IVadd9 – Iadd9/3 – V7sus4',
        vibe: 'Anthem',
        arpConfig: null,
        chords: [
            { offsets: [-3, 0, 4, 7, 11, 19], label: 'vim9', beats: 4, arpRate: 'global' },
            { offsets: [-7, 0, 5, 9, 12, 19], label: 'IVadd9', beats: 4, arpRate: 'global' },
            { offsets: [-8, 0, 4, 7, 14, 19], label: 'Iadd9/3ra', beats: 4, arpRate: 'global' },
            { offsets: [-5, 2, 5, 7, 12, 19], label: 'V7sus4', beats: 4, arpRate: 'global' }
        ]
    },
    {
        id: 'fav_uk_garage',
        name: '🎧 UK Garage / Melodic Bass',
        desc: 'im9 – bVImaj9 – ivm11 – V7#9',
        vibe: 'Club / Lush',
        arpConfig: null,
        chords: [
            { offsets: [-12, 0, 3, 7, 10, 14], label: 'im9', beats: 4, arpRate: 'global' },
            { offsets: [-4, 3, 7, 10, 12, 15], label: 'bVImaj9', beats: 4, arpRate: 'global' },
            { offsets: [-7, 0, 5, 8, 10, 15], label: 'ivm11', beats: 4, arpRate: 'global' },
            { offsets: [-5, -1, 5, 10, 15, 19], label: 'V7#9', beats: 4, arpRate: 'global' }
        ]
    },
    {
        id: 'fav_neosoul',
        name: '🎹 Neo-Soul / Rhodes',
        desc: 'iim9 – V13 – Imaj9 – VI7#9',
        vibe: 'Groove',
        arpConfig: null,
        chords: [
            { offsets: [-10, 2, 5, 9, 12, 16], label: 'iim9', beats: 4, arpRate: 'global' },
            { offsets: [-5, 5, 9, 11, 14, 16], label: 'V13', beats: 4, arpRate: 'global' },
            { offsets: [-12, 0, 4, 7, 11, 14], label: 'Imaj9', beats: 4, arpRate: 'global' },
            { offsets: [-3, 1, 7, 12, 16], label: 'VI7#9 (Fuera)', beats: 4, arpRate: 'global' }
        ]
    },
    {
        id: 'fav_dark_trap',
        name: '🌑 Trap Oscuro / Phonk',
        desc: 'im(add9) – bIImaj7#11 – im9 – vii°7',
        vibe: 'Tensión',
        arpConfig: null,
        chords: [
            { offsets: [-12, 0, 3, 7, 14, 19], label: 'im(add9)', beats: 4, arpRate: 'global' },
            { offsets: [-11, 1, 5, 8, 12, 19], label: 'bIImaj7#11', beats: 4, arpRate: 'global' },
            { offsets: [-12, 0, 3, 7, 10, 14], label: 'im9', beats: 4, arpRate: 'global' },
            { offsets: [-1, 2, 5, 8, 11, 14], label: 'vii°7', beats: 4, arpRate: 'global' }
        ]
    }
];
