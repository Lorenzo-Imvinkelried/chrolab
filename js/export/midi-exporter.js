/**
 * Responsabilidad: Codificación binaria y descarga de archivos MIDI (.mid) estándar para DAWs (acordes en bloque y secuencias arpegiadas).
 */
function writeMidiVarLen(value) {
    const bytes = [];
    let v = Math.max(0, Math.round(value));
    bytes.push(v & 0x7f);
    while ((v >>= 7) > 0) {
        bytes.push((v & 0x7f) | 0x80);
    }
    return bytes.reverse();
}

function exportProgressionMIDI() {
    if (state.sequence.length === 0) {
        showToast('No hay acordes para exportar');
        return;
    }

    const ppq = 480;
    const trackBytes = [];

    const microsecondsPerBeat = Math.round(60000000 / state.bpm);
    trackBytes.push(
        0x00, 0xff, 0x51, 0x03,
        (microsecondsPerBeat >> 16) & 0xff,
        (microsecondsPerBeat >> 8) & 0xff,
        microsecondsPerBeat & 0xff
    );

    let pendingRestTicks = 0;

    state.sequence.forEach((chord, chordIdx) => {
        const totalStepTicks = chord.beats * ppq;
        const arpEvents = typeof computeChordArpEvents === 'function'
            ? computeChordArpEvents(chord, state.bpm, chordIdx)
            : null;

        if (!arpEvents) {
            // Modo bloque tradicional: todas las notas suenan juntas
            const gateTicks = Math.max(ppq / 4, totalStepTicks - 10);
            const restAfterChord = totalStepTicks - gateTicks;
            const notes = [...chord.notes].sort((a, b) => a - b);

            notes.forEach((midi, idx) => {
                const delta = idx === 0 ? writeMidiVarLen(pendingRestTicks) : [0x00];
                const isOuterVoice = idx === 0 || idx === notes.length - 1;
                const velocity = isOuterVoice ? 100 : 86;
                trackBytes.push(...delta, 0x90, midi & 0x7f, velocity);
            });

            notes.forEach((midi, idx) => {
                const delta = idx === 0 ? writeMidiVarLen(gateTicks) : [0x00];
                trackBytes.push(...delta, 0x80, midi & 0x7f, 0x40);
            });

            pendingRestTicks = restAfterChord;
        } else if (arpEvents.length === 0) {
            pendingRestTicks += totalStepTicks;
        } else {
            // Modo arpegiado: codifica cada nota del arpegio con su subdivisión exacta (1/4 .. 1/64)
            let cursorTicks = 0;

            arpEvents.forEach((ev, evIdx) => {
                const startTick = Math.round(ev.beatOffset * ppq);
                const rawDurTicks = Math.max(12, Math.round(ev.durationBeats * ppq));
                const nextStartTick = evIdx < arpEvents.length - 1
                    ? Math.round(arpEvents[evIdx + 1].beatOffset * ppq)
                    : totalStepTicks;
                const maxAllowedTicks = Math.max(8, nextStartTick - startTick - 2);
                const gateTicks = Math.min(rawDurTicks, maxAllowedTicks);

                const waitBeforeNoteTicks = pendingRestTicks + Math.max(0, startTick - cursorTicks);
                trackBytes.push(
                    ...writeMidiVarLen(waitBeforeNoteTicks),
                    0x90,
                    ev.midi & 0x7f,
                    ev.midiVelocity & 0x7f
                );
                trackBytes.push(
                    ...writeMidiVarLen(gateTicks),
                    0x80,
                    ev.midi & 0x7f,
                    0x40
                );

                pendingRestTicks = 0;
                cursorTicks = startTick + gateTicks;
            });

            pendingRestTicks += Math.max(0, totalStepTicks - cursorTicks);
        }
    });

    trackBytes.push(...writeMidiVarLen(pendingRestTicks), 0xff, 0x2f, 0x00);

    const header = [
        0x4d, 0x54, 0x68, 0x64,
        0x00, 0x00, 0x00, 0x06,
        0x00, 0x00,
        0x00, 0x01,
        (ppq >> 8) & 0xff, ppq & 0xff
    ];

    const len = trackBytes.length;
    const trackHeader = [
        0x4d, 0x54, 0x72, 0x6b,
        (len >> 24) & 0xff,
        (len >> 16) & 0xff,
        (len >> 8) & 0xff,
        len & 0xff
    ];

    const hasAnyArp = state.sequence.some(c => typeof isChordArpeggiated === 'function' && isChordArpeggiated(c));
    const arpSuffix = hasAnyArp ? '_Arp' : '';

    const midiFile = new Uint8Array([...header, ...trackHeader, ...trackBytes]);
    const blob = new Blob([midiFile], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ChordLab_${NOTE_NAMES[state.rootPitchClass]}_${state.scaleKey}_${state.bpm}bpm${arpSuffix}.mid`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(hasAnyArp ? 'Archivo MIDI arpegiado descargado para tu DAW' : 'Archivo MIDI descargado correctamente');
}

function exportRecordedTakeMIDI() {
    const events = state.recorder && state.recorder.quantizedEvents;
    if (!events || events.length === 0) {
        showToast('Graba primero una toma de acordes para exportar el MIDI');
        return;
    }

    const ppq = 480;
    const totalTicks = Math.max(ppq, Math.round((state.recorder.totalBeats || 4) * ppq));
    const midiEvents = [];

    events.forEach((ev, evIdx) => {
        const startTick = Math.max(0, Math.round(ev.startBeat * ppq));
        const durTicks = Math.max(24, Math.round(ev.durationBeats * ppq));
        const nextEvStartTick = evIdx < events.length - 1
            ? Math.round(events[evIdx + 1].startBeat * ppq)
            : totalTicks;

        const effRate = typeof getEffectiveChordArpRate === 'function' ? getEffectiveChordArpRate(ev) : 'off';

        if (effRate !== 'off' && typeof computeArpEventsForDuration === 'function') {
            const arpNotes = computeArpEventsForDuration(
                ev.notes,
                ev.durationBeats,
                state.bpm,
                effRate,
                state.arp.patternId,
                state.arp.octaves,
                state.arp.gate,
                evIdx + 1
            );
            if (arpNotes && arpNotes.length > 0) {
                arpNotes.forEach((an, anIdx) => {
                    const noteStart = startTick + Math.round(an.beatOffset * ppq);
                    const rawNoteDur = Math.max(12, Math.round(an.durationBeats * ppq));
                    const nextArpStart = anIdx < arpNotes.length - 1
                        ? startTick + Math.round(arpNotes[anIdx + 1].beatOffset * ppq)
                        : Math.min(startTick + durTicks, nextEvStartTick);
                    const noteEnd = Math.min(noteStart + rawNoteDur, Math.max(noteStart + 10, nextArpStart - 2));
                    const vel = an.midiVelocity & 0x7f;

                    midiEvents.push({ tick: noteStart, type: 1, midi: an.midi & 0x7f, vel });
                    midiEvents.push({ tick: noteEnd, type: 0, midi: an.midi & 0x7f, vel: 0x40 });
                });
                return;
            }
        }

        const chordEndTick = Math.min(
            startTick + Math.max(20, durTicks - 8),
            Math.max(startTick + 16, nextEvStartTick - 6)
        );
        const sortedNotes = [...ev.notes].sort((a, b) => a - b);

        sortedNotes.forEach((midi, idx) => {
            const isOuter = idx === 0 || idx === sortedNotes.length - 1;
            const vel = isOuter ? 102 : 88;
            midiEvents.push({ tick: startTick, type: 1, midi: midi & 0x7f, vel });
            midiEvents.push({ tick: chordEndTick, type: 0, midi: midi & 0x7f, vel: 0x40 });
        });
    });

    // Orden cronológico: en un mismo tick siempre va Note-Off (0) antes que Note-On (1)
    midiEvents.sort((a, b) => (a.tick - b.tick) || (a.type - b.type) || (a.midi - b.midi));

    const trackBytes = [];
    const microsecondsPerBeat = Math.round(60000000 / state.bpm);
    trackBytes.push(
        0x00, 0xff, 0x51, 0x03,
        (microsecondsPerBeat >> 16) & 0xff,
        (microsecondsPerBeat >> 8) & 0xff,
        microsecondsPerBeat & 0xff
    );

    let lastTick = 0;
    midiEvents.forEach(me => {
        const delta = Math.max(0, me.tick - lastTick);
        lastTick = Math.max(lastTick, me.tick);
        const status = me.type === 1 ? 0x90 : 0x80;
        trackBytes.push(...writeMidiVarLen(delta), status, me.midi, me.vel);
    });

    const tailTicks = Math.max(0, totalTicks - lastTick);
    trackBytes.push(...writeMidiVarLen(tailTicks), 0xff, 0x2f, 0x00);

    const header = [
        0x4d, 0x54, 0x68, 0x64,
        0x00, 0x00, 0x00, 0x06,
        0x00, 0x00,
        0x00, 0x01,
        (ppq >> 8) & 0xff, ppq & 0xff
    ];

    const len = trackBytes.length;
    const trackHeader = [
        0x4d, 0x54, 0x72, 0x6b,
        (len >> 24) & 0xff,
        (len >> 16) & 0xff,
        (len >> 8) & 0xff,
        len & 0xff
    ];

    const midiFile = new Uint8Array([...header, ...trackHeader, ...trackBytes]);
    const blob = new Blob([midiFile], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ChordLab_Grabacion_${NOTE_NAMES[state.rootPitchClass]}_${state.bpm}bpm.mid`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`📥 MIDI grabado exportado (${events.length} acordes, ${Math.round(totalTicks / ppq)} pulsos)`);
}
