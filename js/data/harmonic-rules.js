/**
 * Responsabilidad: Catálogo estático de recetas de voicings de estudio, mundos armónicos, esqueletos cadenciales, rearmonizaciones y patrones rítmicos.
 */

/**
 * Recetas de voicings profesionales relativas a la raíz de CADA acorde (0 = raíz del acorde).
 * El bajo se ubica separadamente según el contorno de bajos; estas voces construyen el cuerpo + color sin choques sucios.
 */
const CHORD_VOICING_RECIPES = {
    // Familia Mayor
    maj9:        { upper: [4, 7, 11, 14],       bassSemi: 0,  labelSuffix: 'maj9',      quality: 'major' },
    maj9_open:   { upper: [7, 11, 14, 16],      bassSemi: 0,  labelSuffix: 'maj9',      quality: 'major' },
    maj69:       { upper: [4, 7, 9, 14],        bassSemi: 0,  labelSuffix: '6/9',       quality: 'major' },
    maj_add9:    { upper: [4, 7, 12, 14],       bassSemi: 0,  labelSuffix: 'add9',      quality: 'major' },
    maj_slash3:  { upper: [0, 4, 7, 14],        bassSemi: 4,  labelSuffix: 'add9/3',    quality: 'major', isSlash: true },
    maj_slash5:  { upper: [0, 4, 11, 14],       bassSemi: 7,  labelSuffix: 'maj9/5',    quality: 'major', isSlash: true },
    maj7_s11:    { upper: [4, 6, 11, 14],       bassSemi: 0,  labelSuffix: 'maj7#11',   quality: 'major' },
    maj_sus2:    { upper: [2, 7, 12, 14],       bassSemi: 0,  labelSuffix: 'sus2',      quality: 'sus' },

    // Familia Menor
    m9:          { upper: [3, 7, 10, 14],       bassSemi: 0,  labelSuffix: 'm9',        quality: 'minor' },
    m11:         { upper: [3, 5, 10, 14],       bassSemi: 0,  labelSuffix: 'm11',       quality: 'minor' },
    m11_open:    { upper: [3, 10, 14, 17],      bassSemi: 0,  labelSuffix: 'm11',       quality: 'minor' },
    m_add9:      { upper: [3, 7, 12, 14],       bassSemi: 0,  labelSuffix: 'm(add9)',   quality: 'minor' },
    m69:         { upper: [3, 9, 12, 14],       bassSemi: 0,  labelSuffix: 'm6/9',      quality: 'minor' },
    m_slash3:    { upper: [0, 3, 7, 10, 14],    bassSemi: 3,  labelSuffix: 'm9/b3',     quality: 'minor', isSlash: true },
    m_maj7:      { upper: [3, 7, 11, 14],       bassSemi: 0,  labelSuffix: 'm(maj9)',   quality: 'minor' },

    // Familia Dominante & Suspendida
    dom9sus4:    { upper: [5, 7, 10, 14],       bassSemi: 0,  labelSuffix: '9sus4',     quality: 'sus' },
    dom7sus4:    { upper: [5, 7, 10, 12],       bassSemi: 0,  labelSuffix: '7sus4',     quality: 'sus' },
    dom13:       { upper: [4, 9, 10, 14],       bassSemi: 0,  labelSuffix: '13',        quality: 'dom' },
    dom9:        { upper: [4, 7, 10, 14],       bassSemi: 0,  labelSuffix: '9',         quality: 'dom' },
    dom7_s9:     { upper: [4, 10, 15, 19],      bassSemi: 0,  labelSuffix: '7#9',       quality: 'dom', allowTension: true },
    dom7_b13:    { upper: [4, 8, 10, 14],       bassSemi: 0,  labelSuffix: '7b13',      quality: 'dom', allowTension: true },
    dom_slash7:  { upper: [4, 7, 12, 14],       bassSemi: 4,  labelSuffix: '/3',        quality: 'major', isSlash: true },

    // Familia Disminuida / Semidisminuida
    dim7:        { upper: [3, 6, 9, 15],        bassSemi: 0,  labelSuffix: '°7',        quality: 'dim', allowTension: true },
    m7b5:        { upper: [3, 6, 10, 14],       bassSemi: 0,  labelSuffix: 'm7b5',      quality: 'dim' }
};

/**
 * Grupos de color intercambiables para dar variedad infinita al voicing sin destruir la función armónica.
 */
const VOICING_FAMILIES = {
    major_lush:   ['maj9', 'maj9_open', 'maj69', 'maj_add9', 'maj_sus2'],
    major_bright: ['maj9', 'maj69', 'maj7_s11', 'maj_add9'],
    major_slash:  ['maj_slash3', 'maj_add9', 'maj9', 'maj69'],
    minor_lush:   ['m9', 'm11', 'm11_open', 'm_add9'],
    minor_warm:   ['m9', 'm11', 'm69', 'm_add9'],
    minor_dark:   ['m_add9', 'm9', 'm_maj7', 'm11'],
    dom_euphoric: ['dom9sus4', 'dom7sus4', 'maj69', 'dom9'],
    dom_soul:     ['dom13', 'dom9', 'dom9sus4', 'dom7_s9'],
    dom_pull:     ['dom7_b13', 'dom7_s9', 'dom9', 'dom13'],
    dim_pass:     ['dim7', 'm7b5']
};

/**
 * Mundos Armónicos de Estudio: cada mundo combina esqueletos cadenciales reales,
 * sustituciones probabilísticas (rearmonizaciones) y texturas propias.
 * Cada paso define:
 *   r: semitono relativo a la Tónica del proyecto (0..11)
 *   f: familia de voicing o receta exacta
 *   tag: función / color armónico
 *   alts: posibles sustituciones musicales para mutar infinitamente el arreglo
 */
const HARMONIC_WORLDS = {
    ninajirachi_glassy: {
        id: 'ninajirachi_glassy',
        name: '✨ Ninajirachi / Porter Glassy',
        shortTag: '✨ Ninajirachi',
        defaultTexture: 'pedal_crystal',
        blueprints: [
            {
                id: 'nina_nostalgia_pedal',
                tag: 'Pedal + ivm9',
                steps: [
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 5, f: 'maj7_s11', tag: 'IV Lidio' }] },
                    { r: 7, f: 'dom_euphoric', tag: 'V', alts: [{ r: 7, f: 'maj69', tag: 'V6/9' }, { r: 2, f: 'dom9', tag: 'II9 Lidio' }] },
                    { r: 4, f: 'minor_lush', tag: 'iii', alts: [{ r: 0, f: 'maj_slash3', tag: 'I/3ra' }, { r: 9, f: 'minor_lush', tag: 'vi' }] },
                    { r: 5, f: 'minor_lush', tag: 'iv (Préstamo)', alts: [{ r: 10, f: 'major_lush', tag: 'bVII (Fuera)' }, { r: 8, f: 'major_bright', tag: 'bVI (Eólico)' }] }
                ]
            },
            {
                id: 'nina_euphoria_slash',
                tag: 'Slash + bVII',
                steps: [
                    { r: 0, f: 'maj_slash3', tag: 'I/3ra', alts: [{ r: 0, f: 'major_lush', tag: 'I' }] },
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 2, f: 'minor_lush', tag: 'ii' }] },
                    { r: 9, f: 'minor_lush', tag: 'vi', alts: [{ r: 4, f: 'minor_lush', tag: 'iii' }] },
                    { r: 10, f: 'major_lush', tag: 'bVII (Mixol.)', alts: [{ r: 7, f: 'dom9sus4', tag: 'V9sus4' }, { r: 5, f: 'm9', tag: 'iv (Nostalgia)' }] }
                ]
            },
            {
                id: 'porter_lydian_float',
                tag: 'Flote Lidio #11',
                steps: [
                    { r: 5, f: 'maj7_s11', tag: 'IV#11', alts: [{ r: 5, f: 'maj9', tag: 'IVmaj9' }] },
                    { r: 2, f: 'major_lush', tag: 'II (Lidio)', alts: [{ r: 7, f: 'maj_slash3', tag: 'V/7' }] },
                    { r: 4, f: 'minor_lush', tag: 'iii', alts: [{ r: 9, f: 'm11', tag: 'vim11' }] },
                    { r: 0, f: 'maj_add9', tag: 'Iadd9', alts: [{ r: 5, f: 'm9', tag: 'ivm9' }, { r: 8, f: 'maj9', tag: 'bVImaj9' }] }
                ]
            },
            {
                id: 'glassy_descending_heart',
                tag: 'Descenso Cristal',
                steps: [
                    { r: 9, f: 'minor_lush', tag: 'vi', alts: [{ r: 0, f: 'maj9', tag: 'I' }] },
                    { r: 7, f: 'maj_slash3', tag: 'V/7', alts: [{ r: 4, f: 'm11', tag: 'iii' }] },
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 2, f: 'm9', tag: 'ii' }] },
                    { r: 0, f: 'maj_slash3', tag: 'I/3ra', alts: [{ r: 5, f: 'm9', tag: 'iv (Menor)' }, { r: 10, f: 'maj69', tag: 'bVII6/9' }] }
                ]
            },
            {
                id: 'nina_plagal_turn',
                tag: 'Cadencia Plagal',
                steps: [
                    { r: 0, f: 'major_lush', tag: 'I', alts: [{ r: 0, f: 'maj69', tag: 'I6/9' }] },
                    { r: 4, f: 'minor_lush', tag: 'iii', alts: [{ r: 4, f: 'dom7_b13', tag: 'III7 (V/vi)' }] },
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 9, f: 'm9', tag: 'vi' }] },
                    { r: 5, f: 'm9', tag: 'iv (Eólico)', alts: [{ r: 10, f: 'dom9', tag: 'bVII9 (Backdoor)' }] }
                ]
            },
            {
                id: 'crystal_sparkle_walk',
                tag: 'Caminata Brillante',
                steps: [
                    { r: 2, f: 'minor_lush', tag: 'ii', alts: [{ r: 5, f: 'maj9', tag: 'IV' }] },
                    { r: 0, f: 'maj_slash3', tag: 'I/3ra', alts: [{ r: 4, f: 'm9', tag: 'iii' }] },
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 6, f: 'dim7', tag: '#iv°7 (Paso)' }] },
                    { r: 7, f: 'dom_euphoric', tag: 'V9sus4', alts: [{ r: 8, f: 'maj9', tag: 'bVImaj9' }] }
                ]
            }
        ],
        passingPool: [
            { r: 6, f: 'dim7', tag: '#iv°7 (Paso)' },
            { r: 0, f: 'dom9sus4', tag: 'I9sus4 (Puente)' },
            { r: 4, f: 'dom7_b13', tag: 'III7 (V/vi)' },
            { r: 10, f: 'maj69', tag: 'bVII6/9' },
            { r: 5, f: 'm9', tag: 'ivm9' }
        ]
    },

    hyperpop_kawaii: {
        id: 'hyperpop_kawaii',
        name: '⚡ Hyperpop / Future Bass / Kawaii',
        shortTag: '⚡ Hyperpop',
        defaultTexture: 'hyper_bright',
        blueprints: [
            {
                id: 'hyper_mario_picardy',
                tag: 'bVI–bVII Picarda',
                steps: [
                    { r: 8, f: 'major_bright', tag: 'bVI', alts: [{ r: 8, f: 'maj7_s11', tag: 'bVI#11' }] },
                    { r: 10, f: 'major_lush', tag: 'bVII', alts: [{ r: 10, f: 'dom9sus4', tag: 'bVII9sus4' }] },
                    { r: 7, f: 'minor_lush', tag: 'vm11', alts: [{ r: 9, f: 'm9', tag: 'vi' }, { r: 5, f: 'm11', tag: 'ivm11' }] },
                    { r: 0, f: 'major_lush', tag: 'I (Picarda)', alts: [{ r: 0, f: 'maj69', tag: 'I6/9' }, { r: 4, f: 'dom7_b13', tag: 'III7' }] }
                ]
            },
            {
                id: 'kawaii_royal_road',
                tag: 'Royal Road + III7',
                steps: [
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 5, f: 'maj69', tag: 'IV6/9' }] },
                    { r: 7, f: 'dom_euphoric', tag: 'V9sus4', alts: [{ r: 6, f: 'dim7', tag: '#iv°7' }] },
                    { r: 4, f: 'dom_pull', tag: 'III7 (V/vi)', alts: [{ r: 4, f: 'm9', tag: 'iii' }] },
                    { r: 9, f: 'minor_lush', tag: 'vi', alts: [{ r: 8, f: 'maj9', tag: 'bVI (Sorpresa)' }] }
                ]
            },
            {
                id: 'pc_music_mediant',
                tag: 'Mediante Cromática',
                steps: [
                    { r: 0, f: 'major_bright', tag: 'I', alts: [{ r: 0, f: 'maj_add9', tag: 'Iadd9' }] },
                    { r: 8, f: 'major_bright', tag: 'bVI (Salto)', alts: [{ r: 3, f: 'maj9', tag: 'bIII (Crom.)' }] },
                    { r: 5, f: 'major_lush', tag: 'IV', alts: [{ r: 5, f: 'm9', tag: 'ivm9' }] },
                    { r: 10, f: 'dom_euphoric', tag: 'bVII (Lift)', alts: [{ r: 7, f: 'dom9sus4', tag: 'V9sus4' }] }
                ]
            },
            {
                id: 'glitch_chromatic_climb',
                tag: 'Subida Cromática',
                steps: [
                    { r: 5, f: 'major_lush', tag: 'IV', alts: [{ r: 2, f: 'm9', tag: 'ii' }] },
                    { r: 6, f: 'dim7', tag: '#iv°7 (Crom.)', alts: [{ r: 4, f: 'dom7_b13', tag: 'III7' }] },
                    { r: 7, f: 'dom_euphoric', tag: 'V9sus4', alts: [{ r: 8, f: 'maj9', tag: 'bVI' }] },
                    { r: 9, f: 'minor_lush', tag: 'vi', alts: [{ r: 10, f: 'maj69', tag: 'bVII6/9' }] }
                ]
            },
            {
                id: 'anime_euphoria_lift',
                tag: 'Euforia Anime',
                steps: [
                    { r: 2, f: 'minor_lush', tag: 'ii', alts: [{ r: 9, f: 'm11', tag: 'vi' }] },
                    { r: 4, f: 'dom_pull', tag: 'III7', alts: [{ r: 5, f: 'maj9', tag: 'IV' }] },
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 8, f: 'maj9', tag: 'bVI' }] },
                    { r: 10, f: 'major_lush', tag: 'bVII → I', alts: [{ r: 7, f: 'dom13', tag: 'V13' }] }
                ]
            },
            {
                id: 'hyper_deceptive_drop',
                tag: 'Giro Engañoso',
                steps: [
                    { r: 9, f: 'minor_lush', tag: 'vi', alts: [{ r: 0, f: 'maj9', tag: 'I' }] },
                    { r: 8, f: 'major_bright', tag: 'bVI (Slide)', alts: [{ r: 5, f: 'm9', tag: 'iv' }] },
                    { r: 10, f: 'major_lush', tag: 'bVII', alts: [{ r: 3, f: 'maj9', tag: 'bIII' }] },
                    { r: 0, f: 'maj_add9', tag: 'I (Explosión)', alts: [{ r: 7, f: 'dom9sus4', tag: 'V9sus4' }] }
                ]
            }
        ],
        passingPool: [
            { r: 6, f: 'dim7', tag: '#iv°7' },
            { r: 3, f: 'maj9', tag: 'bIIImaj9' },
            { r: 8, f: 'maj69', tag: 'bVI6/9' },
            { r: 4, f: 'dom7_b13', tag: 'III7' },
            { r: 10, f: 'dom9sus4', tag: 'bVII9sus4' }
        ]
    },

    ukg_melodic: {
        id: 'ukg_melodic',
        name: '🎧 UK Garage / Melodic Bass / Fred again..',
        shortTag: '🎧 UK Garage',
        defaultTexture: 'club_deep',
        blueprints: [
            {
                id: 'ukg_classic_club',
                tag: 'Club m11 + V7#9',
                steps: [
                    { r: 0, f: 'minor_lush', tag: 'i', alts: [{ r: 0, f: 'm11', tag: 'im11' }] },
                    { r: 8, f: 'major_lush', tag: 'bVI', alts: [{ r: 3, f: 'maj9', tag: 'bIII' }] },
                    { r: 5, f: 'minor_lush', tag: 'iv', alts: [{ r: 2, f: 'm7b5', tag: 'iiø7' }] },
                    { r: 7, f: 'dom_pull', tag: 'V7#9', alts: [{ r: 10, f: 'dom9sus4', tag: 'bVII9sus4' }, { r: 7, f: 'm9', tag: 'vm9' }] }
                ]
            },
            {
                id: 'fred_dorian_uplift',
                tag: 'Dórico Emotivo',
                steps: [
                    { r: 0, f: 'minor_warm', tag: 'im9', alts: [{ r: 0, f: 'm11', tag: 'im11' }] },
                    { r: 5, f: 'major_bright', tag: 'IV (Dórico)', alts: [{ r: 5, f: 'maj69', tag: 'IV6/9' }] },
                    { r: 8, f: 'major_lush', tag: 'bVI', alts: [{ r: 3, f: 'maj9', tag: 'bIII' }] },
                    { r: 10, f: 'dom_euphoric', tag: 'bVII', alts: [{ r: 7, f: 'm9', tag: 'vm9' }] }
                ]
            },
            {
                id: 'melodic_bass_epic',
                tag: 'Melodic Bass Épico',
                steps: [
                    { r: 8, f: 'major_bright', tag: 'bVI', alts: [{ r: 8, f: 'maj7_s11', tag: 'bVI#11' }] },
                    { r: 10, f: 'major_lush', tag: 'bVII', alts: [{ r: 5, f: 'm11', tag: 'ivm11' }] },
                    { r: 0, f: 'minor_lush', tag: 'im9', alts: [{ r: 3, f: 'maj_slash3', tag: 'bIII/5' }] },
                    { r: 3, f: 'major_lush', tag: 'bIII', alts: [{ r: 7, f: 'dom7_s9', tag: 'V7#9' }, { r: 5, f: 'maj9', tag: 'IV Dórico' }] }
                ]
            },
            {
                id: 'ukg_2step_bounce',
                tag: '2-Step Groove',
                steps: [
                    { r: 5, f: 'minor_lush', tag: 'iv', alts: [{ r: 2, f: 'm7b5', tag: 'iiø7' }] },
                    { r: 10, f: 'dom_soul', tag: 'bVII13', alts: [{ r: 7, f: 'dom7_b13', tag: 'V7b13' }] },
                    { r: 0, f: 'minor_warm', tag: 'im9', alts: [{ r: 0, f: 'm69', tag: 'im6/9' }] },
                    { r: 5, f: 'major_lush', tag: 'IV (Dórico)', alts: [{ r: 8, f: 'maj9', tag: 'bVImaj9' }] }
                ]
            },
            {
                id: 'deep_house_descent',
                tag: 'Descenso Club',
                steps: [
                    { r: 0, f: 'm11', tag: 'im11', alts: [{ r: 0, f: 'm9', tag: 'im9' }] },
                    { r: 10, f: 'major_lush', tag: 'bVII', alts: [{ r: 7, f: 'm_slash3', tag: 'v/b3' }] },
                    { r: 8, f: 'major_bright', tag: 'bVI', alts: [{ r: 5, f: 'm11', tag: 'ivm11' }] },
                    { r: 7, f: 'dom_pull', tag: 'V7b13', alts: [{ r: 1, f: 'maj7_s11', tag: 'bII#11 (Trit.)' }] }
                ]
            }
        ],
        passingPool: [
            { r: 2, f: 'm7b5', tag: 'iiø7' },
            { r: 3, f: 'maj9', tag: 'bIIImaj9' },
            { r: 5, f: 'maj9', tag: 'IV Dórico' },
            { r: 7, f: 'dom7_s9', tag: 'V7#9' },
            { r: 10, f: 'dom9sus4', tag: 'bVII9sus4' }
        ]
    },

    neosoul_jazz: {
        id: 'neosoul_jazz',
        name: '🎹 Neo-Soul / Rhodes / Jazz Moderno',
        shortTag: '🎹 Neo-Soul',
        defaultTexture: 'neosoul_close',
        blueprints: [
            {
                id: 'neosoul_2516',
                tag: 'ii–V13–I–VI7#9',
                steps: [
                    { r: 2, f: 'minor_warm', tag: 'iim9', alts: [{ r: 2, f: 'm11', tag: 'iim11' }] },
                    { r: 7, f: 'dom_soul', tag: 'V13', alts: [{ r: 1, f: 'maj7_s11', tag: 'bII (Sust. Trit.)' }] },
                    { r: 0, f: 'major_lush', tag: 'Imaj9', alts: [{ r: 0, f: 'maj69', tag: 'I6/9' }] },
                    { r: 9, f: 'dom_pull', tag: 'VI7#9', alts: [{ r: 9, f: 'm9', tag: 'vim9' }, { r: 8, f: 'maj9', tag: 'bVImaj9' }] }
                ]
            },
            {
                id: 'neosoul_backdoor_velvet',
                tag: 'Backdoor Velvet',
                steps: [
                    { r: 5, f: 'major_bright', tag: 'IVmaj9', alts: [{ r: 2, f: 'm9', tag: 'iim9' }] },
                    { r: 5, f: 'minor_warm', tag: 'ivm9', alts: [{ r: 10, f: 'dom13', tag: 'bVII13' }] },
                    { r: 4, f: 'minor_warm', tag: 'iiim9', alts: [{ r: 0, f: 'maj69', tag: 'I6/9' }] },
                    { r: 9, f: 'dom_pull', tag: 'VI7b13', alts: [{ r: 10, f: 'dom9', tag: 'bVII9' }] }
                ]
            },
            {
                id: 'glasper_tritone_walk',
                tag: 'Sustitución Tritonal',
                steps: [
                    { r: 4, f: 'minor_warm', tag: 'iiim9', alts: [{ r: 9, f: 'm11', tag: 'vim11' }] },
                    { r: 3, f: 'dom_soul', tag: 'bIII13 (Crom.)', alts: [{ r: 9, f: 'dom7_s9', tag: 'VI7#9' }] },
                    { r: 2, f: 'minor_warm', tag: 'iim11', alts: [{ r: 2, f: 'm9', tag: 'iim9' }] },
                    { r: 1, f: 'maj7_s11', tag: 'bII#11 (Trit.)', alts: [{ r: 7, f: 'dom13', tag: 'V13' }] }
                ]
            },
            {
                id: 'gospel_soul_climb',
                tag: 'Gospel / Soul',
                steps: [
                    { r: 5, f: 'major_lush', tag: 'IVmaj9', alts: [{ r: 5, f: 'maj69', tag: 'IV6/9' }] },
                    { r: 4, f: 'dom_pull', tag: 'III7#9', alts: [{ r: 6, f: 'm7b5', tag: '#ivø7' }] },
                    { r: 9, f: 'minor_warm', tag: 'vim11', alts: [{ r: 9, f: 'm9', tag: 'vim9' }] },
                    { r: 10, f: 'dom_soul', tag: 'bVII13', alts: [{ r: 0, f: 'dom9sus4', tag: 'I9sus4' }] }
                ]
            },
            {
                id: 'lofi_rainy_loop',
                tag: 'Lo-Fi Jazz',
                steps: [
                    { r: 2, f: 'm9', tag: 'iim9', alts: [{ r: 5, f: 'maj9', tag: 'IVmaj9' }] },
                    { r: 10, f: 'dom9', tag: 'bVII9 (Backdoor)', alts: [{ r: 7, f: 'dom13', tag: 'V13' }] },
                    { r: 0, f: 'maj69', tag: 'I6/9', alts: [{ r: 4, f: 'm11', tag: 'iiim11' }] },
                    { r: 8, f: 'maj7_s11', tag: 'bVI#11', alts: [{ r: 9, f: 'dom7_s9', tag: 'VI7#9' }] }
                ]
            }
        ],
        passingPool: [
            { r: 1, f: 'maj7_s11', tag: 'bII#11 (Trit.)' },
            { r: 6, f: 'm7b5', tag: '#ivø7' },
            { r: 3, f: 'dom13', tag: 'bIII13' },
            { r: 9, f: 'dom7_s9', tag: 'VI7#9' },
            { r: 10, f: 'dom13', tag: 'bVII13' }
        ]
    },

    dark_cinematic: {
        id: 'dark_cinematic',
        name: '🌑 Oscuro / Phonk / Cinemático',
        shortTag: '🌑 Oscuro / Phonk',
        defaultTexture: 'cinematic_dark',
        blueprints: [
            {
                id: 'phrygian_trap_menace',
                tag: 'Frigio bII#11',
                steps: [
                    { r: 0, f: 'minor_dark', tag: 'im(add9)', alts: [{ r: 0, f: 'm9', tag: 'im9' }] },
                    { r: 1, f: 'maj7_s11', tag: 'bII#11 (Frigio)', alts: [{ r: 1, f: 'maj9', tag: 'bIImaj9' }] },
                    { r: 0, f: 'm9', tag: 'im9', alts: [{ r: 8, f: 'maj7_s11', tag: 'bVI#11' }] },
                    { r: 11, f: 'dim7', tag: 'vii°7', alts: [{ r: 7, f: 'dom7_b13', tag: 'V7b13' }] }
                ]
            },
            {
                id: 'noir_chromatic_line',
                tag: 'Noir Cromático',
                steps: [
                    { r: 0, f: 'm_add9', tag: 'im(add9)', alts: [{ r: 0, f: 'm9', tag: 'im9' }] },
                    { r: 0, f: 'm_maj7', tag: 'im(maj9)', alts: [{ r: 11, f: 'dim7', tag: 'vii°7' }] },
                    { r: 8, f: 'major_bright', tag: 'bVImaj9', alts: [{ r: 5, f: 'm11', tag: 'ivm11' }] },
                    { r: 7, f: 'dom_pull', tag: 'V7#9', alts: [{ r: 1, f: 'maj7_s11', tag: 'bII#11' }] }
                ]
            },
            {
                id: 'andalusian_dark_drop',
                tag: 'Cadencia Andaluza',
                steps: [
                    { r: 0, f: 'minor_dark', tag: 'i', alts: [{ r: 0, f: 'm_add9', tag: 'im(add9)' }] },
                    { r: 10, f: 'major_lush', tag: 'bVII', alts: [{ r: 10, f: 'm9', tag: 'bvii (Oscuro)' }] },
                    { r: 8, f: 'maj7_s11', tag: 'bVI#11', alts: [{ r: 8, f: 'maj9', tag: 'bVI' }] },
                    { r: 7, f: 'dom7_b13', tag: 'V7b13', alts: [{ r: 1, f: 'maj7_s11', tag: 'bII Frigio' }] }
                ]
            },
            {
                id: 'boss_cinematic_epic',
                tag: 'Épico Cinemático',
                steps: [
                    { r: 0, f: 'm_add9', tag: 'im(add9)', alts: [{ r: 0, f: 'm11', tag: 'im11' }] },
                    { r: 8, f: 'maj9', tag: 'bVI', alts: [{ r: 4, f: 'maj7_s11', tag: 'III (Crom.)' }] },
                    { r: 3, f: 'maj7_s11', tag: 'bIII#11', alts: [{ r: 5, f: 'm9', tag: 'iv' }] },
                    { r: 11, f: 'dim7', tag: 'vii°7', alts: [{ r: 6, f: 'maj7_s11', tag: 'bV#11 (Trit.)' }] }
                ]
            },
            {
                id: 'phonk_hypnotic_pulse',
                tag: 'Phonk Hipnótico',
                steps: [
                    { r: 0, f: 'm9', tag: 'im9', alts: [{ r: 0, f: 'm_add9', tag: 'im(add9)' }] },
                    { r: 5, f: 'minor_dark', tag: 'ivm9', alts: [{ r: 1, f: 'maj7_s11', tag: 'bII#11' }] },
                    { r: 8, f: 'maj7_s11', tag: 'bVI#11', alts: [{ r: 11, f: 'dim7', tag: 'vii°7' }] },
                    { r: 1, f: 'maj7_s11', tag: 'bII → i', alts: [{ r: 7, f: 'dom7_s9', tag: 'V7#9' }] }
                ]
            }
        ],
        passingPool: [
            { r: 1, f: 'maj7_s11', tag: 'bII#11' },
            { r: 11, f: 'dim7', tag: 'vii°7' },
            { r: 6, f: 'dim7', tag: '#iv°7' },
            { r: 7, f: 'dom7_b13', tag: 'V7b13' },
            { r: 0, f: 'm_maj7', tag: 'im(maj9)' }
        ]
    },

    anthem_slash: {
        id: 'anthem_slash',
        name: '🔥 EDM Festival / Bajos Melódicos',
        shortTag: '🔥 Festival Slash',
        defaultTexture: 'cinematic_slash',
        blueprints: [
            {
                id: 'festival_bass_walk',
                tag: 'Bajo Descendente',
                steps: [
                    { r: 9, f: 'minor_lush', tag: 'vi', alts: [{ r: 9, f: 'm11', tag: 'vim11' }] },
                    { r: 5, f: 'major_lush', tag: 'IV', alts: [{ r: 5, f: 'maj_add9', tag: 'IVadd9' }] },
                    { r: 0, f: 'maj_slash3', tag: 'I/3ra', alts: [{ r: 0, f: 'maj_slash5', tag: 'I/5ta' }] },
                    { r: 7, f: 'dom_euphoric', tag: 'V7sus4', alts: [{ r: 7, f: 'dom9sus4', tag: 'V9sus4' }, { r: 7, f: 'maj69', tag: 'V6/9' }] }
                ]
            },
            {
                id: 'progressive_canon_walk',
                tag: 'Caminata de Bajo',
                steps: [
                    { r: 0, f: 'major_lush', tag: 'I', alts: [{ r: 0, f: 'maj_add9', tag: 'Iadd9' }] },
                    { r: 7, f: 'dom_slash7', tag: 'V/7 (Bajo Baja)', alts: [{ r: 4, f: 'm9', tag: 'iii' }] },
                    { r: 9, f: 'minor_lush', tag: 'vi', alts: [{ r: 9, f: 'm11', tag: 'vim11' }] },
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 5, f: 'm9', tag: 'iv (Giro)' }] }
                ]
            },
            {
                id: 'anthem_climb_lift',
                tag: 'Subida Épica',
                steps: [
                    { r: 0, f: 'maj_add9', tag: 'I', alts: [{ r: 9, f: 'm9', tag: 'vi' }] },
                    { r: 0, f: 'maj_slash3', tag: 'I/3ra', alts: [{ r: 2, f: 'm9', tag: 'ii' }] },
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 5, f: 'maj7_s11', tag: 'IV#11' }] },
                    { r: 7, f: 'dom_euphoric', tag: 'V9sus4', alts: [{ r: 10, f: 'maj69', tag: 'bVII6/9' }] }
                ]
            },
            {
                id: 'avicii_emotional_turn',
                tag: 'Anthem Emotivo',
                steps: [
                    { r: 5, f: 'major_lush', tag: 'IV', alts: [{ r: 5, f: 'maj_add9', tag: 'IVadd9' }] },
                    { r: 0, f: 'maj_slash3', tag: 'I/3ra', alts: [{ r: 7, f: 'dom_slash7', tag: 'V/7' }] },
                    { r: 2, f: 'minor_lush', tag: 'ii', alts: [{ r: 9, f: 'm9', tag: 'vi' }] },
                    { r: 10, f: 'major_lush', tag: 'bVII (Épico)', alts: [{ r: 7, f: 'dom9sus4', tag: 'V9sus4' }] }
                ]
            },
            {
                id: 'prog_house_horizon',
                tag: 'Progressive House',
                steps: [
                    { r: 9, f: 'minor_lush', tag: 'vi', alts: [{ r: 9, f: 'm_add9', tag: 'vi(add9)' }] },
                    { r: 4, f: 'minor_lush', tag: 'iii', alts: [{ r: 7, f: 'dom_slash7', tag: 'V/7' }] },
                    { r: 5, f: 'major_bright', tag: 'IV', alts: [{ r: 2, f: 'm11', tag: 'iim11' }] },
                    { r: 0, f: 'maj_slash3', tag: 'I/3ra', alts: [{ r: 7, f: 'dom7sus4', tag: 'V7sus4' }] }
                ]
            }
        ],
        passingPool: [
            { r: 0, f: 'maj_slash3', tag: 'I/3ra' },
            { r: 7, f: 'dom_slash7', tag: 'V/7' },
            { r: 6, f: 'dim7', tag: '#iv°7' },
            { r: 5, f: 'm9', tag: 'ivm9' },
            { r: 10, f: 'maj_add9', tag: 'bVIIadd9' }
        ]
    }
};

const GENERATOR_WORLD_OPTIONS = [
    { id: 'random_all', label: '🎲 Infinito (Todos los Estilos)' },
    { id: 'ninajirachi_glassy', label: '✨ Ninajirachi / Porter Glassy' },
    { id: 'hyperpop_kawaii', label: '⚡ Hyperpop / Future Bass / Kawaii' },
    { id: 'ukg_melodic', label: '🎧 UK Garage / Fred again..' },
    { id: 'neosoul_jazz', label: '🎹 Neo-Soul / Rhodes / Jazz' },
    { id: 'dark_cinematic', label: '🌑 Oscuro / Phonk / Cinemático' },
    { id: 'anthem_slash', label: '🔥 EDM Festival / Bajos Melódicos' },
    { id: 'scale_pure', label: '🧭 100% Escala Actual (Diatónico)' }
];

const RHYTHM_PATTERNS = {
    2: [
        [4, 4],
        [4, 4],
        [8, 4]
    ],
    4: [
        [4, 4, 2, 2],
        [2, 2, 4, 4],
        [4, 2, 2, 4],
        [4, 4, 4, 2]
    ],
    6: [
        [4, 2, 2, 4, 2, 2],
        [4, 4, 2, 2, 2, 2],
        [2, 2, 4, 2, 2, 4]
    ],
    8: [
        [4, 4, 4, 4, 4, 4, 2, 2],
        [4, 2, 2, 4, 4, 2, 2, 4],
        [2, 2, 4, 4, 2, 2, 4, 4]
    ]
};
