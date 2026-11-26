/**
 * Responsabilidad: Motor lógico del arpegiador (resolución de velocidad efectiva por acorde, expansión de octavas, patrones y planificación temporal).
 */
function getEffectiveChordArpRate(chord) {
    if (chord && chord.arpRate && chord.arpRate !== 'global') {
        return chord.arpRate;
    }
    return state.arp.enabled ? state.arp.rateId : 'off';
}

function isChordArpeggiated(chord) {
    return getEffectiveChordArpRate(chord) !== 'off';
}

function buildArpNoteCycle(midiNotes, octaves = state.arp.octaves, patternId = state.arp.patternId, seed = 1) {
    if (!midiNotes || midiNotes.length === 0) return [];
    const base = Array.from(new Set(midiNotes)).sort((a, b) => a - b);
    const expanded = [];

    for (let oct = 0; oct < Math.max(1, octaves); oct++) {
        base.forEach(m => {
            const shifted = m + oct * 12;
            if (shifted <= 96) {
                expanded.push(shifted);
            } else if (oct > 0 && expanded.length === base.length) {
                expanded.push(96);
            }
        });
    }

    const pool = Array.from(new Set(expanded)).sort((a, b) => a - b);
    if (pool.length <= 1) return pool;

    if (patternId === 'down') {
        return [...pool].reverse();
    }

    if (patternId === 'updown') {
        if (pool.length <= 2) return pool;
        return [...pool, ...pool.slice(1, -1).reverse()];
    }

    if (patternId === 'hyper_sparkle') {
        // Rebote convergente entre bajo/extensiones + destello agudo estilo Hyperpop / PC Music
        const cycle = [];
        let left = 0;
        let right = pool.length - 1;
        while (left <= right) {
            cycle.push(pool[left]);
            if (left !== right) {
                cycle.push(pool[right]);
            }
            left++;
            right--;
        }
        const highSparkle = Math.min(96, pool[pool.length - 1] + (octaves === 1 ? 12 : 0));
        if (highSparkle !== cycle[cycle.length - 1]) {
            cycle.push(highSparkle);
        }
        return cycle;
    }

    if (patternId === 'pedal_top') {
        if (pool.length <= 2) return pool;
        const top = pool[pool.length - 1];
        const lower = pool.slice(0, -1);
        const cycle = [];
        lower.forEach(n => {
            cycle.push(n, top);
        });
        return cycle;
    }

    if (patternId === 'random') {
        // Permutación musical determinística de 16 pasos sin repetir dos veces seguidas la misma nota
        const cycle = [];
        let stateSeed = (seed * 9301 + 49297) % 233280;
        let lastMidi = -1;
        const cycleLen = Math.max(pool.length * 2, 8);
        for (let i = 0; i < cycleLen; i++) {
            stateSeed = (stateSeed * 9301 + 49297) % 233280;
            let pickIdx = Math.floor((stateSeed / 233280) * pool.length);
            if (pool[pickIdx] === lastMidi && pool.length > 1) {
                pickIdx = (pickIdx + 1) % pool.length;
            }
            lastMidi = pool[pickIdx];
            cycle.push(lastMidi);
        }
        return cycle;
    }

    // 'up' por defecto
    return pool;
}

function computeArpEventsForDuration(
    midiNotes,
    totalBeats,
    bpm,
    rateId,
    patternId = state.arp.patternId,
    octaves = state.arp.octaves,
    gate = state.arp.gate,
    seed = 1
) {
    const rateSpec = ARP_RATES[rateId];
    if (!rateSpec || rateSpec.stepsPerBeat <= 0) return null;

    const cycle = buildArpNoteCycle(midiNotes, octaves, patternId, seed);
    if (cycle.length === 0) return [];

    const beatSec = 60 / bpm;
    const stepBeats = 1 / rateSpec.stepsPerBeat;
    const events = [];
    let stepIdx = 0;

    while (stepIdx * stepBeats < totalBeats - 1e-6) {
        const beatOffset = stepIdx * stepBeats;
        const availableBeats = Math.min(stepBeats, totalBeats - beatOffset);
        const gateBeats = Math.max(0.025, availableBeats * gate);
        const midi = cycle[stepIdx % cycle.length];

        const isBeatDownbeat = Math.abs(beatOffset - Math.round(beatOffset)) < 1e-4;
        const isPhraseStart = stepIdx === 0;
        const velocity = isPhraseStart
            ? Math.min(0.95, rateSpec.velAccent + 0.04)
            : isBeatDownbeat
            ? rateSpec.velAccent
            : rateSpec.velNormal;

        events.push({
            stepIdx,
            midi,
            beatOffset,
            durationBeats: gateBeats,
            startOffsetSec: beatOffset * beatSec,
            durationSec: gateBeats * beatSec,
            velocity,
            midiVelocity: Math.max(45, Math.min(122, Math.round(velocity * 116))),
            releaseScale: rateSpec.releaseScale
        });

        stepIdx++;
    }

    return events;
}

function computeChordArpEvents(chord, bpm = state.bpm, chordIndex = 0) {
    if (!chord || !chord.notes || chord.notes.length === 0) return null;
    const rateId = getEffectiveChordArpRate(chord);
    if (rateId === 'off') return null;

    return computeArpEventsForDuration(
        chord.notes,
        chord.beats || 4,
        bpm,
        rateId,
        state.arp.patternId,
        state.arp.octaves,
        state.arp.gate,
        chordIndex + 1
    );
}

function getChordBeatArpEvents(chord, beatIndex, bpm = state.bpm, chordIndex = 0) {
    const allEvents = computeChordArpEvents(chord, bpm, chordIndex);
    if (allEvents === null) return null;
    return allEvents.filter(
        ev => ev.beatOffset >= beatIndex - 1e-6 && ev.beatOffset < beatIndex + 1 - 1e-6
    );
}

function computePreviewArpEvents(midiNotes, durationSec = 1.0, arpRateOverride = null) {
    const rateId = (arpRateOverride && arpRateOverride !== 'global')
        ? arpRateOverride
        : (state.arp.enabled ? state.arp.rateId : 'off');

    if (rateId === 'off') return null;
    const rateSpec = ARP_RATES[rateId];
    if (!rateSpec || rateSpec.stepsPerBeat <= 0) return null;

    const beatSec = 60 / state.bpm;
    const minStepsToHear = Math.min(3, Math.max(2, midiNotes.length));
    const minBeatsForRate = minStepsToHear / rateSpec.stepsPerBeat;
    const previewBeats = Math.min(3.5, Math.max(1.5, durationSec / beatSec, minBeatsForRate));

    return computeArpEventsForDuration(
        midiNotes,
        previewBeats,
        state.bpm,
        rateId,
        state.arp.patternId,
        state.arp.octaves,
        state.arp.gate,
        Math.floor(Math.random() * 100) + 1
    );
}

function applyDynamicArpCurveToSequence(advanceCurve = false) {
    if (state.sequence.length === 0) return null;
    if (advanceCurve) {
        state.arp.dynamicCurveIndex = (state.arp.dynamicCurveIndex + 1) % ARP_DYNAMIC_CURVES.length;
    }
    const curve = ARP_DYNAMIC_CURVES[state.arp.dynamicCurveIndex];
    state.sequence.forEach((chord, idx) => {
        // Si es el último acorde y es un préstamo fuera de escala, prioriza un cierre rápido emocionante
        if (idx === state.sequence.length - 1 && state.sequence.length >= 3) {
            chord.arpRate = curve.rates[curve.rates.length - 1];
        } else {
            chord.arpRate = curve.rates[idx % curve.rates.length];
        }
    });
    return curve;
}
