/**
 * Responsabilidad: Motor armónico de sugerencias y sustitución contextual de un acorde individual dentro de una progresión (análisis de vecinos, puntuación de conducción de voces y voicings limpios).
 */
function getChordBassPc(chord) {
    if (!chord || !chord.notes || chord.notes.length === 0) return state.rootPitchClass;
    const sorted = [...chord.notes].sort((a, b) => a - b);
    return ((sorted[0] % 12) + 12) % 12;
}

function getChordRootPcEstimated(chord) {
    if (!chord || !chord.notes || chord.notes.length === 0) return state.rootPitchClass;
    const nameMatch = (chord.name || '').match(/^([A-G]#?)/);
    if (nameMatch) {
        const idx = NOTE_NAMES.indexOf(nameMatch[1]);
        if (idx !== -1) return idx;
    }
    return getChordBassPc(chord);
}

function getChordUpperCenterMidi(chord, fallbackCenter) {
    if (!chord || !chord.notes || chord.notes.length <= 1) return fallbackCenter;
    const sorted = [...chord.notes].sort((a, b) => a - b);
    const upper = sorted.slice(1);
    return upper.reduce((acc, m) => acc + m, 0) / upper.length;
}

function getChordPitchClassSet(chord) {
    if (!chord || !chord.notes) return new Set();
    return new Set(chord.notes.map(m => ((m % 12) + 12) % 12));
}

function countSharedPitchClasses(setA, setB) {
    let shared = 0;
    setA.forEach(pc => {
        if (setB.has(pc)) shared++;
    });
    return shared;
}

function circularSemitoneDistance(pcA, pcB) {
    const diff = Math.abs(((pcA - pcB) % 12 + 12) % 12);
    return Math.min(diff, 12 - diff);
}

function buildContextualCandidateChord(spec, ctx) {
    const step = {
        r: ((spec.r % 12) + 12) % 12,
        f: spec.f,
        tag: spec.tag || ''
    };
    const chord = synthesizeChordFromStep(
        step,
        ctx.rootPc,
        ctx.baseOctave,
        ctx.targetCenter,
        spec.texture || 'lush_voice_leading'
    );

    // Elimina metadatos internos temporales de synthesizeChordFromStep
    delete chord._rootSemi;
    delete chord._quality;
    delete chord._allowTension;

    const scalePcs = ctx.scalePcs;
    const candPcs = getChordPitchClassSet(chord);
    const candBassPc = getChordBassPc(chord);

    // Puntuación armónica contextual
    let score = spec.basePriority || 50;

    // 1. Notas en común con el acorde actual (mantiene la coherencia del arreglo)
    const sharedCurr = countSharedPitchClasses(candPcs, ctx.currPcs);
    score += Math.min(3, sharedCurr) * 5;

    // 2. Suavidad de conducción de voces y línea de bajo con el acorde anterior y el siguiente
    if (ctx.prevChord) {
        const sharedPrev = countSharedPitchClasses(candPcs, ctx.prevPcs);
        const bassDistPrev = circularSemitoneDistance(candBassPc, ctx.prevBassPc);
        score += Math.min(3, sharedPrev) * 4;
        if (bassDistPrev >= 1 && bassDistPrev <= 2) score += 12;
        else if (bassDistPrev >= 3 && bassDistPrev <= 5) score += 7;
        else if (bassDistPrev === 0) score -= 4;
    }

    if (ctx.nextChord) {
        const sharedNext = countSharedPitchClasses(candPcs, ctx.nextPcs);
        const bassDistNext = circularSemitoneDistance(candBassPc, ctx.nextBassPc);
        score += Math.min(3, sharedNext) * 5;
        if (bassDistNext >= 1 && bassDistNext <= 2) score += 14;
        else if (bassDistNext === 5) score += 11; // Resolución de 5ta justa (V -> I)
        else if (bassDistNext >= 3 && bassDistNext <= 4) score += 6;
    }

    // 3. Pequeño bonus si encaja limpiamente con notas de la escala (sin penalizar préstamos intencionales)
    const inScaleCount = Array.from(candPcs).filter(pc => scalePcs.has(pc)).length;
    score += (inScaleCount / Math.max(1, candPcs.size)) * 6;

    // 4. Variación controlada cuando el usuario pide "Más ideas"
    if (ctx.seed > 0) {
        const hash = ((step.r * 31 + chord.notes[0] * 17 + ctx.seed * 13 + (spec.category || '').length * 7) % 19);
        score += (hash - 9) * 1.4;
    }

    return {
        ...chord,
        reasonCategory: spec.category,
        reasonLabel: spec.reasonLabel,
        reasonDetail: spec.reasonDetail,
        score
    };
}

function getSmartChordSubstitutions(seqIndex, seed = state.substituterSeed || 0, maxResults = 8) {
    if (!state.sequence || seqIndex < 0 || seqIndex >= state.sequence.length) {
        return { context: null, candidates: [] };
    }

    const seqLen = state.sequence.length;
    const currentChord = state.sequence[seqIndex];
    const prevIdx = seqLen > 1 ? (seqIndex - 1 + seqLen) % seqLen : -1;
    const nextIdx = seqLen > 1 ? (seqIndex + 1) % seqLen : -1;
    const prevChord = prevIdx !== -1 ? state.sequence[prevIdx] : null;
    const nextChord = nextIdx !== -1 ? state.sequence[nextIdx] : null;

    const rootPc = state.rootPitchClass;
    const baseOctave = state.baseOctave;
    const baseMidi = (baseOctave + 1) * 12 + rootPc;
    const scalePcs = new Set(getScalePitchClasses(rootPc, state.scaleKey));

    const currBassPc = getChordBassPc(currentChord);
    const currRootPc = getChordRootPcEstimated(currentChord);
    const currRootSemi = ((currRootPc - rootPc) % 12 + 12) % 12;
    const currBassSemi = ((currBassPc - rootPc) % 12 + 12) % 12;
    const currIsMinor = currentChord.name.includes('m') && !currentChord.name.includes('maj');

    const prevBassPc = prevChord ? getChordBassPc(prevChord) : currBassPc;
    const nextBassPc = nextChord ? getChordBassPc(nextChord) : currBassPc;
    const nextRootPc = nextChord ? getChordRootPcEstimated(nextChord) : currRootPc;
    const prevBassSemi = ((prevBassPc - rootPc) % 12 + 12) % 12;
    const nextRootSemi = ((nextRootPc - rootPc) % 12 + 12) % 12;
    const nextBassSemi = ((nextBassPc - rootPc) % 12 + 12) % 12;

    const centers = [
        getChordUpperCenterMidi(currentChord, baseMidi + 9),
        prevChord ? getChordUpperCenterMidi(prevChord, baseMidi + 9) : null,
        nextChord ? getChordUpperCenterMidi(nextChord, baseMidi + 9) : null
    ].filter(v => v !== null);
    const targetCenter = centers.reduce((a, b) => a + b, 0) / centers.length;

    const ctx = {
        rootPc,
        baseOctave,
        scalePcs,
        targetCenter,
        currentChord,
        prevChord,
        nextChord,
        currPcs: getChordPitchClassSet(currentChord),
        prevPcs: getChordPitchClassSet(prevChord),
        nextPcs: getChordPitchClassSet(nextChord),
        currBassPc,
        prevBassPc,
        nextBassPc,
        seed
    };

    const specs = [];
    const altMajor = seed % 2 === 0 ? 'maj9' : 'maj69';
    const altMinor = seed % 2 === 0 ? 'm9' : 'm11';
    const altDom = seed % 3 === 0 ? 'dom7_b13' : (seed % 3 === 1 ? 'dom13' : 'dom9sus4');

    // 1. Tensión / Resolución directa hacia el siguiente acorde (#next)
    if (nextChord) {
        const nextLabel = nextChord.name;
        const domOfNext = (nextRootSemi + 7) % 12;
        const tritoneOfNext = (nextRootSemi + 1) % 12;
        const backdoorOfNext = (nextRootSemi + 10) % 12;
        const leadingDimOfNext = (nextRootSemi + 11) % 12;

        specs.push(
            {
                r: domOfNext,
                f: altDom,
                tag: `V/${nextChord.roman || 'sig'}`,
                category: 'pull',
                reasonLabel: '🧲 Tira al sig.',
                reasonDetail: `Dominante hacia ${nextLabel}`,
                basePriority: 64
            },
            {
                r: tritoneOfNext,
                f: 'maj7_s11',
                tag: 'Sust. Trit.',
                category: 'pull',
                reasonLabel: '🌊 Baja 1st',
                reasonDetail: `Caída cromática hacia ${nextLabel}`,
                basePriority: 57
            },
            {
                r: backdoorOfNext,
                f: seed % 2 === 0 ? 'dom9' : 'maj69',
                tag: 'Backdoor',
                category: 'pull',
                reasonLabel: '✨ Backdoor',
                reasonDetail: `Sube por tono hacia ${nextLabel}`,
                basePriority: 58
            },
            {
                r: leadingDimOfNext,
                f: 'dim7',
                tag: '°7 de paso',
                category: 'bridge',
                reasonLabel: '🎭 Paso °7',
                reasonDetail: `Tensión disminuida a ${nextLabel}`,
                basePriority: 54
            }
        );
    }

    // 2. Puente suave de bajo entre el acorde anterior y el siguiente
    if (prevChord && nextChord) {
        const stepUp = (prevBassSemi + 1) % 12;
        const stepDown = (prevBassSemi + 11) % 12;
        if ((prevBassSemi + 2) % 12 === nextBassSemi) {
            specs.push({
                r: stepUp,
                f: 'dim7',
                tag: 'Paso Crom.',
                category: 'bridge',
                reasonLabel: '🌊 Puente Bajo',
                reasonDetail: `Une ${prevChord.name} → ${nextChord.name}`,
                basePriority: 66
            });
        }
        if ((prevBassSemi + 10) % 12 === nextBassSemi) {
            specs.push({
                r: stepDown,
                f: 'maj7_s11',
                tag: 'Desc. Crom.',
                category: 'bridge',
                reasonLabel: '🌊 Bajo Baja',
                reasonDetail: `Bajada suave a ${nextChord.name}`,
                basePriority: 62
            });
        }
        // Slash chord con bajo intermedio entre prev y next
        const slashRootForStepDown = (stepDown + 8) % 12; // 3ra mayor en el bajo = stepDown
        specs.push({
            r: slashRootForStepDown,
            f: 'maj_slash3',
            tag: 'Slash /3',
            category: 'bridge',
            reasonLabel: '🌊 Bajo Slash',
            reasonDetail: `Línea de bajo fluida desde ${prevChord.name}`,
            basePriority: 56
        });
    }

    // 3. Re-armonización sobre el MISMO BAJO (mantiene el groove del bajo intacto)
    if (currIsMinor) {
        specs.push(
            {
                r: (currBassSemi + 8) % 12, // Acorde mayor cuya 3ra es el bajo actual (ej. Em -> C/E)
                f: 'maj_slash3',
                tag: 'Mismo Bajo',
                category: 'same_bass',
                reasonLabel: '🎹 Mismo Bajo',
                reasonDetail: 'Brillo Mayor sobre el mismo bajo',
                basePriority: 63
            },
            {
                r: currRootSemi,
                f: 'maj9',
                tag: 'Cambio Modal',
                category: 'same_bass',
                reasonLabel: '☀️ Mayor ↔ Menor',
                reasonDetail: 'Abre el color a Mayor brillante',
                basePriority: 58
            },
            {
                r: currRootSemi,
                f: 'dom7_s9',
                tag: 'Dom #9',
                category: 'same_bass',
                reasonLabel: '🔥 Tensión #9',
                reasonDetail: 'Convierte este paso en dominante',
                basePriority: 53
            }
        );
    } else {
        specs.push(
            {
                r: currRootSemi,
                f: altMinor,
                tag: 'Menor Nost.',
                category: 'same_bass',
                reasonLabel: '🌙 Giro Menor',
                reasonDetail: 'Intercambio modal emotivo',
                basePriority: 63
            },
            {
                r: currRootSemi,
                f: 'maj7_s11',
                tag: 'Lidio #11',
                category: 'same_bass',
                reasonLabel: '✨ Color Lidio',
                reasonDetail: 'Añade brillo soñador #11',
                basePriority: 57
            },
            {
                r: currRootSemi,
                f: 'dom9sus4',
                tag: '9sus4',
                category: 'same_bass',
                reasonLabel: '☁️ Suspendido',
                reasonDetail: 'Flote EDM / Future Bass',
                basePriority: 56
            }
        );
    }

    // 4. Relativos y sustitutos por notas en común
    const relMinorSemi = (currRootSemi + 9) % 12;
    const relMajorSemi = (currRootSemi + 3) % 12;
    const mediantSemi = (currRootSemi + 4) % 12;
    const submediantSemi = (currRootSemi + 8) % 12;

    specs.push(
        {
            r: currIsMinor ? relMajorSemi : relMinorSemi,
            f: currIsMinor ? altMajor : altMinor,
            tag: 'Relativo',
            category: 'relative',
            reasonLabel: '🔗 Relativo',
            reasonDetail: 'Comparte 3 notas con el actual',
            basePriority: 62
        },
        {
            r: mediantSemi,
            f: currIsMinor ? 'maj9' : 'm11',
            tag: 'Mediante',
            category: 'relative',
            reasonLabel: '🔗 Notas Comunes',
            reasonDetail: 'Misma atmósfera con otro bajo',
            basePriority: 56
        },
        {
            r: submediantSemi,
            f: 'maj9',
            tag: 'Crom. Med.',
            category: 'modal',
            reasonLabel: '⚡ Giro Épico',
            reasonDetail: 'Mediante cromática Hyperpop / Cine',
            basePriority: 55
        }
    );

    // 5. Préstamos modales infalibles del proyecto (Ninajirachi / Hyperpop / Neo-Soul)
    const modalSpices = [
        { r: 5,  f: 'm9',        tag: 'ivm9',       reasonLabel: '🌸 Préstamo iv',  reasonDetail: 'Nostalgia estilo Ninajirachi / Porter', basePriority: 60 },
        { r: 8,  f: 'maj9',      tag: 'bVImaj9',    reasonLabel: '⚡ Épico bVI',    reasonDetail: 'Color eólico flotante / Hyperpop',      basePriority: 58 },
        { r: 10, f: 'maj69',     tag: 'bVII6/9',    reasonLabel: '🌈 Mixolidio',    reasonDetail: 'Cadencia abierta EDM / Anime',          basePriority: 58 },
        { r: 2,  f: 'dom9',      tag: 'II9 Lidio',  reasonLabel: '✨ Lidio II9',    reasonDetail: 'Brillo inesperado en el medio',         basePriority: 54 },
        { r: 0,  f: 'maj_slash3',tag: 'Iadd9/3',    reasonLabel: '🌊 Slash I/3',    reasonDetail: 'Bajo en 3ra súper emotivo',             basePriority: 59 },
        { r: 5,  f: 'maj9',      tag: 'IVmaj9',     reasonLabel: '💎 Subdom. IV',   reasonDetail: 'Apertura luminosa / Dórica',            basePriority: 56 }
    ];
    modalSpices.forEach(ms => {
        specs.push({ ...ms, category: 'modal' });
    });

    // 6. Vecinos diatónicos de la escala actual del usuario
    const scaleIntervals = (SCALES[state.scaleKey] || SCALES.major).intervals;
    scaleIntervals.forEach((semi, degIdx) => {
        if (semi === currRootSemi) return;
        const thirdInterval = (scaleIntervals[(degIdx + 2) % scaleIntervals.length] - semi + 12) % 12;
        const isMinorDeg = thirdInterval === 3;
        const isDimDeg = ((scaleIntervals[(degIdx + 4) % scaleIntervals.length] - semi + 12) % 12) === 6;
        const recipeKey = isDimDeg ? 'm7b5' : (isMinorDeg ? altMinor : altMajor);
        specs.push({
            r: semi,
            f: recipeKey,
            tag: 'Diatónico',
            category: 'diatonic',
            reasonLabel: '🧭 En Escala',
            reasonDetail: `Grado natural de ${SCALES[state.scaleKey].name.split(' (')[0]}`,
            basePriority: 52
        });
    });

    // Construye, filtra repetidos y ordena por puntuación armónica
    const seenNames = new Set([currentChord.name]);
    if (prevChord) seenNames.add(prevChord.name);
    if (nextChord) seenNames.add(nextChord.name);

    const built = [];
    specs.forEach(spec => {
        const cand = buildContextualCandidateChord(spec, ctx);
        if (!cand || cand.notes.length < 3) return;
        if (seenNames.has(cand.name)) return;
        // Verifica ausencia de aplastamiento de semitono (1st)
        for (let i = 1; i < cand.notes.length; i++) {
            if (cand.notes[i] - cand.notes[i - 1] === 1) return;
        }
        seenNames.add(cand.name);
        built.push(cand);
    });

    built.sort((a, b) => b.score - a.score);

    // Selección balanceada por categorías para que las 8 opciones sean variadas e inspiradoras
    const selected = [];
    const categoryCaps = {
        pull: 2,
        bridge: 2,
        same_bass: 2,
        relative: 2,
        modal: 2,
        diatonic: 2
    };
    const usedPerCat = {};

    for (const cand of built) {
        if (selected.length >= maxResults) break;
        const cat = cand.reasonCategory || 'diatonic';
        const used = usedPerCat[cat] || 0;
        if (used < (categoryCaps[cat] || 2)) {
            selected.push(cand);
            usedPerCat[cat] = used + 1;
        }
    }

    // Completa si faltó algún lugar
    for (const cand of built) {
        if (selected.length >= maxResults) break;
        if (!selected.includes(cand)) {
            selected.push(cand);
        }
    }

    return {
        context: {
            seqIndex,
            currentChord,
            prevChord,
            nextChord
        },
        candidates: selected
    };
}
