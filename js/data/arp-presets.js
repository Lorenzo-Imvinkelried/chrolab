/**
 * Responsabilidad: Catálogo estático de velocidades, patrones de dirección, octavas, presets rápidos y curvas dinámicas del arpegiador.
 */
const ARP_RATES = {
    off: {
        id: 'off',
        label: '🎹 Acorde Junto (Bloque)',
        shortLabel: 'Bloque',
        cardBadge: '🎹 Junto',
        stepsPerBeat: 0,
        releaseScale: 1.0,
        velAccent: 0.90,
        velNormal: 0.78
    },
    '1_2': {
        id: '1_2',
        label: '1/2 · Muy Lento (Ambiental)',
        shortLabel: '1/2 Lento',
        cardBadge: '🐢 1/2',
        stepsPerBeat: 0.5,
        releaseScale: 1.0,
        velAccent: 0.88,
        velNormal: 0.76
    },
    '1_4': {
        id: '1_4',
        label: '1/4 · Lento (Pulso Negra)',
        shortLabel: '1/4 Pulso',
        cardBadge: '🌊 1/4',
        stepsPerBeat: 1,
        releaseScale: 0.90,
        velAccent: 0.88,
        velNormal: 0.76
    },
    '1_8': {
        id: '1_8',
        label: '1/8 · Suave (Corchea Dreamy)',
        shortLabel: '1/8 Suave',
        cardBadge: '🌙 1/8',
        stepsPerBeat: 2,
        releaseScale: 0.70,
        velAccent: 0.88,
        velNormal: 0.75
    },
    '1_8t': {
        id: '1_8t',
        label: '1/8T · Tresillo (Groove Emotivo)',
        shortLabel: '1/8T Tres.',
        cardBadge: '✨ 1/8T',
        stepsPerBeat: 3,
        releaseScale: 0.56,
        velAccent: 0.86,
        velNormal: 0.73
    },
    '1_16': {
        id: '1_16',
        label: '1/16 · Club / EDM (Ninajirachi)',
        shortLabel: '1/16 EDM',
        cardBadge: '💎 1/16',
        stepsPerBeat: 4,
        releaseScale: 0.42,
        velAccent: 0.85,
        velNormal: 0.71
    },
    '1_16t': {
        id: '1_16t',
        label: '1/16T · Seisillo (Euforia Rush)',
        shortLabel: '1/16T Rush',
        cardBadge: '🔥 1/16T',
        stepsPerBeat: 6,
        releaseScale: 0.30,
        velAccent: 0.82,
        velNormal: 0.68
    },
    '1_32': {
        id: '1_32',
        label: '1/32 · ⚡ Hyperpop / Cristal',
        shortLabel: '1/32 ⚡ Hyper',
        cardBadge: '⚡ 1/32 Hyper',
        stepsPerBeat: 8,
        releaseScale: 0.20,
        velAccent: 0.80,
        velNormal: 0.66
    },
    '1_64': {
        id: '1_64',
        label: '1/64 · 💥 Glitchcore / Chiptune',
        shortLabel: '1/64 💥 Glitch',
        cardBadge: '💥 1/64 Glitch',
        stepsPerBeat: 16,
        releaseScale: 0.13,
        velAccent: 0.74,
        velNormal: 0.60
    }
};

const ARP_PATTERNS = {
    up: {
        id: 'up',
        label: '↑ Subida (Grave → Agudo)'
    },
    down: {
        id: 'down',
        label: '↓ Bajada (Agudo → Grave)'
    },
    updown: {
        id: 'updown',
        label: '⇅ Ping-Pong (Sube y Baja)'
    },
    hyper_sparkle: {
        id: 'hyper_sparkle',
        label: '⚡ Hyperpop Bounce (Salto Cristal)'
    },
    pedal_top: {
        id: 'pedal_top',
        label: '📌 Pedal Brillante (Alterna Tope)'
    },
    random: {
        id: 'random',
        label: '🎲 Cristal Aleatorio'
    }
};

const ARP_OCTAVE_OPTIONS = [
    { value: 1, label: '1 Oct (Original)' },
    { value: 2, label: '2 Oct (+1 Aguda)' },
    { value: 3, label: '3 Oct (+2 Cascada Hyper)' }
];

const ARP_STYLE_PRESETS = [
    {
        id: 'block',
        label: '🎹 Juntos (Bloque)',
        enabled: false,
        rateId: '1_16',
        patternId: 'up',
        octaves: 1,
        gate: 68,
        desc: 'Acordes tradicionales tocados juntos'
    },
    {
        id: 'slow_pulse',
        label: '🌊 Lento 1/4',
        enabled: true,
        rateId: '1_4',
        patternId: 'up',
        octaves: 1,
        gate: 88,
        desc: 'Arpegio pausado y emotivo a negras'
    },
    {
        id: 'dreamy_8th',
        label: '🌙 Suave 1/8',
        enabled: true,
        rateId: '1_8',
        patternId: 'updown',
        octaves: 1,
        gate: 82,
        desc: 'Movimiento suave tipo Synthpop / Indie'
    },
    {
        id: 'triplet_flow',
        label: '✨ Tresillo 1/8T',
        enabled: true,
        rateId: '1_8t',
        patternId: 'updown',
        octaves: 2,
        gate: 72,
        desc: 'Groove fluido en tresillos estilo Future Bass'
    },
    {
        id: 'edm_16th',
        label: '💎 EDM 1/16',
        enabled: true,
        rateId: '1_16',
        patternId: 'pedal_top',
        octaves: 2,
        gate: 64,
        desc: 'Pluck cristalino estilo Ninajirachi / Porter'
    },
    {
        id: 'hyperpop_32',
        label: '⚡ Hyperpop 1/32',
        enabled: true,
        rateId: '1_32',
        patternId: 'hyper_sparkle',
        octaves: 2,
        gate: 52,
        desc: 'Cascada rápida brillante estilo Hyperpop / PC Music'
    },
    {
        id: 'glitch_64',
        label: '💥 Glitch 1/64',
        enabled: true,
        rateId: '1_64',
        patternId: 'up',
        octaves: 3,
        gate: 44,
        desc: 'Ráfaga extrema estilo Chiptune / Glitchcore'
    },
    {
        id: 'dynamic_contrast',
        label: '🎢 Mix Lento + Hyper',
        isDynamicCurve: true,
        enabled: true,
        rateId: '1_8',
        patternId: 'hyper_sparkle',
        octaves: 2,
        gate: 62,
        desc: 'Combina acordes lentos o en bloque con ráfagas Hyperpop'
    }
];

const ARP_DYNAMIC_CURVES = [
    {
        name: 'Suave → EDM → Ráfaga Hyperpop',
        rates: ['1_8', '1_16', '1_8', '1_32']
    },
    {
        name: 'Bloque Dramático → Suave → Seisillo → Hyperpop',
        rates: ['off', '1_8', '1_16t', '1_32']
    },
    {
        name: 'Pulso Lento → Tresillo → Hyperpop → Glitch 64th',
        rates: ['1_4', '1_8t', '1_32', '1_64']
    },
    {
        name: 'Entrada Hyperpop → Respira 1/8 → Bloque → Hyperpop',
        rates: ['1_32', '1_8', 'off', '1_32']
    }
];
