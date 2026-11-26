/**
 * Responsabilidad: Motor procedural infinito de arreglos armónicos de estudio (mundos musicales, rearmonizaciones, voicings expresivos, bajos melódicos y control anti-repetición).
 */
const generatorHistory = {
    recentWorlds: [],
    recentBlueprints: [],
    recentSignatures: []
};

function pushBoundedHistory(arr, value, maxLen) {
    arr.push(value);
    while (arr.length > maxLen) arr.shift();
}

function pickRandomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
}

function sanitizeVoicingNotes(midiNotes, allowDominantTension = false) {
    const sorted = Array.from(new Set(midiNotes)).sort((a, b) => a - b);
    if (sorted.length <= 1) return sorted;

    const clean = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
        let cand = sorted[i];
        const hasClash = allowDominantTension
            ? clean.some(n => Math.abs(cand - n) === 1)
            : hasHarmonicClash(cand, clean);

        if (hasClash) {
            const shiftedUp = cand + 12;
            const shiftedWhole = cand + 2;
            const upSafe = shiftedUp <= 88 && !clean.includes(shiftedUp) &&
                !(allowDominantTension ? clean.some(n => Math.abs(shiftedUp - n) === 1) : hasHarmonicClash(shiftedUp, clean));
            const wholeSafe = shiftedWhole <= 86 && !clean.includes(shiftedWhole) &&
                !(allowDominantTension ? clean.some(n => Math.abs(shiftedWhole - n) === 1) : hasHarmonicClash(shiftedWhole, clean));

            if (upSafe) {
                cand = shiftedUp;
            } else if (wholeSafe) {
                cand = shiftedWhole;
            } else {
                continue;
            }
        }
        clean.push(cand);
    }
    return Array.from(new Set(clean)).sort((a, b) => a - b);
}

function resolveRecipeFromStep(step) {
    if (VOICING_FAMILIES[step.f]) {
        const recipeKey = pickRandomItem(VOICING_FAMILIES[step.f]);
        return { recipeKey, recipe: CHORD_VOICING_RECIPES[recipeKey] };
    }
    const recipeKey = CHORD_VOICING_RECIPES[step.f] ? step.f : 'maj9';
    return { recipeKey, recipe: CHORD_VOICING_RECIPES[recipeKey] };
}

function computeStudioBassMidi(baseMidi, rootSemi, bassIntervalSemi) {
    const bassRel = ((rootSemi + bassIntervalSemi) % 12 + 12) % 12;
    const bassOffset = bassRel === 0 ? -12 : (bassRel - 12);
    return Math.max(36, Math.min(60, baseMidi + bassOffset));
}

function synthesizeChordFromStep(step, rootPc, baseOctave, prevCenterMidi, textureStyle) {
    const baseMidi = (baseOctave + 1) * 12 + rootPc;
    const { recipe } = resolveRecipeFromStep(step);
    const bassMidi = computeStudioBassMidi(baseMidi, step.r, recipe.bassSemi);

    const defaultCenter = textureStyle === 'neosoul_close'
        ? baseMidi + 6
        : textureStyle === 'hyper_bright'
        ? baseMidi + 11
        : baseMidi + 9;
    const targetCenter = prevCenterMidi !== null ? prevCenterMidi : defaultCenter;

    const minUpper = bassMidi + 5;
    const maxUpper = textureStyle === 'neosoul_close' ? baseMidi + 16 : baseMidi + 20;
    const upper = [];

    recipe.upper.forEach(interval => {
        const pitchClassOffset = ((step.r + interval) % 12 + 12) % 12;
        const candidates = [
            baseMidi + pitchClassOffset - 12,
            baseMidi + pitchClassOffset,
            baseMidi + pitchClassOffset + 12,
            baseMidi + pitchClassOffset + 24
        ].filter(m => m >= minUpper && m <= maxUpper);

        if (candidates.length === 0) return;

        // Elige la octava más fluida respecto al centro armónico anterior sin provocar choques
        candidates.sort((a, b) => Math.abs(a - targetCenter) - Math.abs(b - targetCenter));
        const chosen = candidates.find(c =>
            !upper.includes(c) &&
            !(recipe.allowTension ? [bassMidi, ...upper].some(n => Math.abs(c - n) === 1) : hasHarmonicClash(c, [bassMidi, ...upper]))
        );
        if (chosen !== undefined) {
            upper.push(chosen);
        }
    });

    // Garantiza cuerpo mínimo de 4-5 voces limpias
    if (upper.length < 3) {
        recipe.upper.forEach(interval => {
            const raw = baseMidi + step.r + interval;
            const adjusted = raw < minUpper ? raw + 12 : (raw > maxUpper ? raw - 12 : raw);
            if (adjusted >= minUpper && adjusted <= maxUpper && !upper.includes(adjusted)) {
                upper.push(adjusted);
            }
        });
    }

    const notes = sanitizeVoicingNotes([bassMidi, ...upper], Boolean(recipe.allowTension));
    const analysis = analyzeChordNotes(notes, rootPc);

    return {
        roman: step.tag || analysis.roman,
        name: analysis.name,
        qualityDesc: analysis.qualityDesc,
        notes,
        originalNotes: [...notes],
        beats: 4,
        arpRate: 'global',
        isCustom: false,
        isBorrowed: hasOutOfScaleNotes(notes),
        _rootSemi: step.r,
        _quality: recipe.quality,
        _allowTension: Boolean(recipe.allowTension)
    };
}

function mutateBlueprintSteps(blueprintSteps, allowRotation = true) {
    let steps = blueprintSteps.map(st => {
        if (st.alts && st.alts.length > 0 && Math.random() < 0.48) {
            const alt = pickRandomItem(st.alts);
            return { ...st, ...alt, alts: st.alts };
        }
        return { ...st };
    });

    // Rotación cíclica ocasional para multiplicar las aperturas emocionales de un mismo esqueleto
    if (allowRotation && steps.length === 4 && Math.random() < 0.28) {
        const shift = pickRandomItem([1, 2, 3]);
        steps = [...steps.slice(shift), ...steps.slice(0, shift)];
    }

    return steps;
}

function adaptStepsToLength(world, primaryBlueprint, length) {
    const primaryMutated = mutateBlueprintSteps(primaryBlueprint.steps, length >= 4);

    if (length === 2) {
        const pairIndices = pickRandomItem([[0, 1], [0, 3], [2, 3], [1, 3]]);
        const first = primaryMutated[pairIndices[0]];
        let second = primaryMutated[pairIndices[1]];
        if (second.r === first.r) {
            second = primaryMutated.find(s => s.r !== first.r) || pickRandomItem(world.passingPool);
        }
        return [first, second];
    }

    if (length === 4) {
        // 25% de probabilidad de inyectar un acorde de giro del pool del mundo en el paso final o penúltimo
        if (world.passingPool && world.passingPool.length > 0 && Math.random() < 0.28) {
            const targetIdx = Math.random() < 0.65 ? 3 : 2;
            const prevRoot = primaryMutated[targetIdx - 1].r;
            const validPassing = world.passingPool.filter(p => p.r !== prevRoot);
            if (validPassing.length > 0) {
                primaryMutated[targetIdx] = { ...pickRandomItem(validPassing) };
            }
        }
        return primaryMutated;
    }

    if (length === 6) {
        const pool = world.passingPool || [];
        const midBridge = pool.find(p => p.r !== primaryMutated[1].r && p.r !== primaryMutated[2].r) || primaryMutated[0];
        const preTurn = pickRandomItem(pool.filter(p => p.r !== primaryMutated[3].r) || pool) || primaryMutated[2];
        return [
            primaryMutated[0],
            primaryMutated[1],
            { ...midBridge },
            primaryMutated[2],
            { ...preTurn },
            primaryMutated[3]
        ];
    }

    // length === 8: Forma canción A (4 acordes) + A'/B (4 acordes con clímax y giro final)
    const otherBlueprints = world.blueprints.filter(b => b.id !== primaryBlueprint.id);
    const secondBp = otherBlueprints.length > 0 ? pickRandomItem(otherBlueprints) : primaryBlueprint;
    const secondMutated = mutateBlueprintSteps(secondBp.steps, false);

    const phraseB = Math.random() < 0.5
        ? [primaryMutated[0], primaryMutated[1], secondMutated[2], secondMutated[3]]
        : secondMutated;

    return [...primaryMutated, ...phraseB];
}

function applyTexturePostProcessing(chords, textureStyle, rootPc, baseOctave) {
    const baseMidi = (baseOctave + 1) * 12 + rootPc;

    if (textureStyle === 'pedal_crystal') {
        const highTonic = baseMidi + 12;
        const highFifth = baseMidi + 19;
        const pedalNotes = [highFifth, highTonic];

        chords.forEach(chord => {
            // Conserva siempre las voces esenciales del acorde (3ra, 7ma, 9na) y suma el pedal cristalino si no choca
            const enriched = [...chord.notes];
            pedalNotes.forEach(pn => {
                if (!enriched.includes(pn) && !hasHarmonicClash(pn, enriched)) {
                    enriched.push(pn);
                }
            });
            chord.notes = sanitizeVoicingNotes(enriched, chord._allowTension);
        });
    } else if (textureStyle === 'hyper_bright') {
        const highSparkleLimit = baseMidi + 22;
        chords.forEach(chord => {
            if (chord.notes.length < 3) return;
            const sorted = [...chord.notes].sort((a, b) => a - b);
            const candTop = sorted[sorted.length - 2] + 12;
            if (candTop <= highSparkleLimit && !hasHarmonicClash(candTop, sorted)) {
                sorted.push(candTop);
            }
            chord.notes = sanitizeVoicingNotes(sorted, chord._allowTension);
        });
    } else if (textureStyle === 'cinematic_slash') {
        // Optimiza saltos grandes del bajo mediante inversiones en 3ra o 5ta para crear líneas de bajo cantables
        for (let i = 1; i < chords.length; i++) {
            const prevBass = chords[i - 1].notes[0];
            const curr = chords[i];
            const currBass = curr.notes[0];
            if (Math.abs(currBass - prevBass) >= 5 && curr.notes.length >= 4) {
                const thirdSemi = curr._quality === 'minor' ? 3 : 4;
                const cand3Bass = computeStudioBassMidi(baseMidi, curr._rootSemi, thirdSemi);
                const cand5Bass = computeStudioBassMidi(baseMidi, curr._rootSemi, 7);
                const bestBass = [cand3Bass, cand5Bass]
                    .filter(b => Math.abs(b - prevBass) > 0 && Math.abs(b - prevBass) <= 4)
                    .sort((a, b) => Math.abs(a - prevBass) - Math.abs(b - prevBass))[0];

                if (bestBass !== undefined && !hasHarmonicClash(bestBass, curr.notes.slice(1))) {
                    curr.notes = sanitizeVoicingNotes([bestBass, ...curr.notes.slice(1)], curr._allowTension);
                }
            }
        }
    }

    // Recalcula nombres reales y limpia metadatos internos
    chords.forEach(chord => {
        const keptRoman = chord.roman;
        chord.originalNotes = [...chord.notes];
        refreshChordMetadata(chord);
        if (keptRoman && keptRoman.length > 0 && keptRoman.length <= 16) {
            chord.roman = keptRoman;
        }
        chord.isBorrowed = hasOutOfScaleNotes(chord.notes);
        delete chord._rootSemi;
        delete chord._quality;
        delete chord._allowTension;
    });
}

function buildPureScaleProgression(length, textureStyle, rootPc, baseOctave) {
    const scale = SCALES[state.scaleKey] || SCALES.major;
    const intervals = scale.intervals;
    const numDeg = intervals.length;
    const baseMidi = (baseOctave + 1) * 12 + rootPc;

    // Patrones de grados funcionales variados adaptados al tamaño de la escala (5, 6 o 7 notas)
    const degreeArcs = numDeg >= 7
        ? [
            [3, 4, 2, 5],
            [0, 4, 5, 3],
            [5, 3, 0, 4],
            [1, 4, 0, 5],
            [3, 0, 1, 4],
            [5, 2, 3, 0],
            [0, 2, 3, 4],
            [1, 5, 3, 4]
        ]
        : [
            [0, 3, 2, 4],
            [0, 2, 3, 1],
            [3, 4, 0, 2],
            [2, 0, 3, 4]
        ];

    const arc = pickRandomItem(degreeArcs);
    const chosenDegrees = [];
    for (let i = 0; i < length; i++) {
        let deg = arc[i % arc.length] % numDeg;
        if (i > 0 && deg === chosenDegrees[i - 1]) {
            deg = (deg + 2) % numDeg;
        }
        chosenDegrees.push(deg);
    }

    const variedExts = ['9th', 'add9', '7th', 'sus2'];
    const chords = chosenDegrees.map((deg, idx) => {
        const ext = idx === length - 1 ? pickRandomItem(['9th', 'sus2', 'add9']) : pickRandomItem(variedExts);
        const built = buildScaleChord(rootPc, state.scaleKey, deg, ext, baseOctave);
        return {
            ...built,
            arpRate: 'global',
            _rootSemi: intervals[deg],
            _quality: built.name.includes('m') && !built.name.includes('maj') ? 'minor' : 'major',
            _allowTension: false
        };
    });

    const effectiveTexture = textureStyle === 'auto_world'
        ? pickRandomItem(['pedal_crystal', 'cinematic_slash', 'lush_voice_leading'])
        : textureStyle;

    // Suaviza registro y conducción de voces
    const targetCenter = baseMidi + 9;
    for (let i = 1; i < chords.length; i++) {
        const bass = chords[i].notes[0];
        const upper = chords[i].notes.slice(1).map(m => {
            const cands = [m - 12, m, m + 12].filter(c => c >= bass + 5 && c <= baseMidi + 20);
            cands.sort((a, b) => Math.abs(a - targetCenter) - Math.abs(b - targetCenter));
            return cands[0] || m;
        });
        chords[i].notes = sanitizeVoicingNotes([bass, ...upper], false);
    }

    applyTexturePostProcessing(chords, effectiveTexture, rootPc, baseOctave);
    return {
        sequence: chords,
        worldTag: `🧭 ${scale.name.split(' (')[0]}`,
        blueprintTag: '100% Diatónica Variada'
    };
}

function applyDynamicRhythmToChords(chords, rhythmMode) {
    let mode = rhythmMode;
    if (mode === 'surprise') {
        mode = Math.random() < 0.55 ? 'passing' : 'even';
    }
    if (mode !== 'passing') {
        chords.forEach(c => { c.beats = 4; });
        return;
    }

    const patterns = RHYTHM_PATTERNS[chords.length];
    if (patterns && patterns.length > 0) {
        const chosen = pickRandomItem(patterns);
        chords.forEach((c, idx) => {
            c.beats = chosen[idx] || 4;
        });
    } else {
        chords.forEach((c, idx) => {
            c.beats = idx % 3 === 2 ? 2 : 4;
        });
    }
}

function generateSmartProgression(options = {}) {
    const worldId = options.worldId || 'random_all';
    const length = options.length || 4;
    const voicingStyle = options.voicingStyle || 'auto_world';
    const rhythmMode = options.rhythmMode || 'even';

    const rootPc = state.rootPitchClass;
    const baseOctave = state.baseOctave;

    if (worldId === 'scale_pure') {
        const pure = buildPureScaleProgression(length, voicingStyle, rootPc, baseOctave);
        applyDynamicRhythmToChords(pure.sequence, rhythmMode);
        return pure;
    }

    const allWorlds = Object.values(HARMONIC_WORLDS);
    let bestResult = null;

    for (let attempt = 0; attempt < 12; attempt++) {
        let world;
        if (worldId === 'random_all') {
            const freshWorlds = allWorlds.filter(w => !generatorHistory.recentWorlds.slice(-3).includes(w.id));
            world = pickRandomItem(freshWorlds.length > 0 ? freshWorlds : allWorlds);
        } else {
            world = HARMONIC_WORLDS[worldId] || allWorlds[0];
        }

        const freshBlueprints = world.blueprints.filter(bp => !generatorHistory.recentBlueprints.includes(bp.id));
        const blueprint = pickRandomItem(freshBlueprints.length > 0 ? freshBlueprints : world.blueprints);

        const steps = adaptStepsToLength(world, blueprint, length);

        const textureStyle = voicingStyle === 'auto_world'
            ? (Math.random() < 0.75 ? world.defaultTexture : pickRandomItem(['pedal_crystal', 'hyper_bright', 'cinematic_slash', 'lush_voice_leading']))
            : voicingStyle;

        const chords = [];
        let prevCenter = null;
        steps.forEach(step => {
            const chord = synthesizeChordFromStep(step, rootPc, baseOctave, prevCenter, textureStyle);
            if (chord.notes.length > 1) {
                const upperNotes = chord.notes.slice(1);
                prevCenter = upperNotes.reduce((a, b) => a + b, 0) / upperNotes.length;
            }
            chords.push(chord);
        });

        applyTexturePostProcessing(chords, textureStyle, rootPc, baseOctave);
        applyDynamicRhythmToChords(chords, rhythmMode);

        const signature = chords.map(c => c.name).join('->');
        bestResult = {
            sequence: chords,
            worldId: world.id,
            blueprintId: blueprint.id,
            worldTag: world.shortTag,
            blueprintTag: blueprint.tag,
            signature
        };

        if (!generatorHistory.recentSignatures.includes(signature)) {
            break;
        }
    }

    if (bestResult) {
        pushBoundedHistory(generatorHistory.recentWorlds, bestResult.worldId, 5);
        pushBoundedHistory(generatorHistory.recentBlueprints, bestResult.blueprintId, 10);
        pushBoundedHistory(generatorHistory.recentSignatures, bestResult.signature, 18);
    }

    return bestResult;
}
