/**
 * Responsabilidad: Renderizado e interacción visual del Grabador de Ritmo en Vivo (pads numerados 1–0, metrónomo, cuantización no destructiva y línea rítmica visual).
 */
const RECORDER_PAD_COLORS = [
    { idle: 'border-cyan-500/40 bg-cyan-950/25 hover:border-cyan-400', active: 'border-cyan-300 bg-cyan-500/35 scale-[0.97] shadow-lg shadow-cyan-500/30', block: 'from-cyan-500 to-blue-500 text-slate-950 border-cyan-300' },
    { idle: 'border-fuchsia-500/40 bg-fuchsia-950/25 hover:border-fuchsia-400', active: 'border-fuchsia-300 bg-fuchsia-500/35 scale-[0.97] shadow-lg shadow-fuchsia-500/30', block: 'from-fuchsia-500 to-pink-500 text-white border-fuchsia-300' },
    { idle: 'border-emerald-500/40 bg-emerald-950/25 hover:border-emerald-400', active: 'border-emerald-300 bg-emerald-500/35 scale-[0.97] shadow-lg shadow-emerald-500/30', block: 'from-emerald-400 to-teal-500 text-slate-950 border-emerald-200' },
    { idle: 'border-amber-500/40 bg-amber-950/25 hover:border-amber-400', active: 'border-amber-300 bg-amber-500/35 scale-[0.97] shadow-lg shadow-amber-500/30', block: 'from-amber-400 to-orange-400 text-slate-950 border-amber-200' },
    { idle: 'border-indigo-500/40 bg-indigo-950/25 hover:border-indigo-400', active: 'border-indigo-300 bg-indigo-500/35 scale-[0.97] shadow-lg shadow-indigo-500/30', block: 'from-indigo-400 to-violet-500 text-white border-indigo-300' },
    { idle: 'border-rose-500/40 bg-rose-950/25 hover:border-rose-400', active: 'border-rose-300 bg-rose-500/35 scale-[0.97] shadow-lg shadow-rose-500/30', block: 'from-rose-500 to-red-500 text-white border-rose-300' },
    { idle: 'border-sky-500/40 bg-sky-950/25 hover:border-sky-400', active: 'border-sky-300 bg-sky-500/35 scale-[0.97] shadow-lg shadow-sky-500/30', block: 'from-sky-400 to-cyan-400 text-slate-950 border-sky-200' },
    { idle: 'border-violet-500/40 bg-violet-950/25 hover:border-violet-400', active: 'border-violet-300 bg-violet-500/35 scale-[0.97] shadow-lg shadow-violet-500/30', block: 'from-violet-500 to-purple-500 text-white border-violet-300' }
];

function initRecorderUI() {
    renderRecorderPads();
    syncRecorderUI();
    renderRecordedTakeTimeline();
}

function onRecorderPadSourceChange(src) {
    state.recorder.padSource = src;
    renderRecorderPads();
    syncRecorderUI();
}

function onRecorderQuantizeChange(mode) {
    state.recorder.quantizeMode = mode;
    if (state.recorder.rawEvents.length > 0) {
        requantizeRecordedTake(true);
        showToast('🧠 Cuantización re-calculada en tiempo real sobre tu grabación');
    }
}

function onRecorderSustainChange(mode) {
    state.recorder.sustainMode = mode;
    if (state.recorder.rawEvents.length > 0) {
        requantizeRecordedTake(true);
        showToast(mode === 'legato' ? '🔗 Acordes unidos (Legato)' : '✂️ Duración real y silencios restaurados');
    }
}

function toggleRecorderCountIn() {
    state.recorder.countInEnabled = !state.recorder.countInEnabled;
    syncRecorderUI();
}

function onMetronomeVolumeChange(val) {
    const pct = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
    if (typeof setMetronomeVolumeGain === 'function') {
        setMetronomeVolumeGain(pct / 100);
    } else {
        state.recorder.metronomeVolume = pct / 100;
    }

    const lblRec = document.getElementById('lblMetroVol');
    if (lblRec) lblRec.textContent = `${pct}%`;
    const lblHeader = document.getElementById('lblHeaderMetroVol');
    if (lblHeader) lblHeader.textContent = `${pct}%`;

    const sRec = document.getElementById('sliderMetroVol');
    if (sRec && sRec.value !== String(pct)) sRec.value = pct;
    const sHeader = document.getElementById('sliderHeaderMetroVol');
    if (sHeader && sHeader.value !== String(pct)) sHeader.value = pct;
}

function renderRecorderPads() {
    const grid = document.getElementById('recorderPadsGrid');
    if (!grid) return;

    const pads = getRecorderPadChords();
    if (pads.length === 0) {
        grid.innerHTML = `<div class="col-span-full py-4 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">Agrega o genera acordes arriba para habilitar los pads de grabación (teclas 1–0).</div>`;
        return;
    }

    grid.innerHTML = pads.map((chord, idx) => {
        const keyLabel = getPadKeyLabel(idx);
        const palette = RECORDER_PAD_COLORS[idx % RECORDER_PAD_COLORS.length];
        return `
            <button id="recPad_${idx}"
                type="button"
                onmousedown="event.preventDefault(); triggerRecorderPadDown(${idx}, 'mouse_${idx}')"
                onmouseup="triggerRecorderPadUp(${idx}, 'mouse_${idx}')"
                onmouseleave="triggerRecorderPadUp(${idx}, 'mouse_${idx}')"
                ontouchstart="event.preventDefault(); triggerRecorderPadDown(${idx}, 'touch_${idx}')"
                ontouchend="event.preventDefault(); triggerRecorderPadUp(${idx}, 'touch_${idx}')"
                class="rounded-xl p-2.5 border text-left transition-all duration-75 select-none flex flex-col justify-between gap-1 ${palette.idle}">
                <div class="flex items-center justify-between gap-1 w-full">
                    <kbd class="px-1.5 py-0.5 rounded-md bg-slate-950/90 border border-slate-600/80 font-mono-code text-[11px] font-extrabold text-white shadow-inner">
                        ${keyLabel}
                    </kbd>
                    <span class="text-[10px] font-mono-code text-slate-300/85 truncate">
                        ${chord.roman || ''}
                    </span>
                </div>
                <div class="text-sm sm:text-base font-extrabold text-white truncate w-full mt-0.5">
                    ${chord.name}
                </div>
                <div class="text-[9px] text-slate-400 truncate w-full">
                    Tecla ${keyLabel} o clic
                </div>
            </button>
        `;
    }).join('');
}

function setRecorderPadVisualActive(padIndex, isActive) {
    const el = document.getElementById(`recPad_${padIndex}`);
    if (!el) return;
    const palette = RECORDER_PAD_COLORS[padIndex % RECORDER_PAD_COLORS.length];
    const baseClasses = 'rounded-xl p-2.5 border text-left transition-all duration-75 select-none flex flex-col justify-between gap-1';
    el.className = `${baseClasses} ${isActive ? palette.active : palette.idle}`;
}

function releaseAllRecorderPadsUI() {
    const pads = getRecorderPadChords();
    pads.forEach((_, idx) => {
        triggerRecorderPadUp(idx, `kbd_${idx}`);
        setRecorderPadVisualActive(idx, false);
    });
}

function updateRecorderBeatIndicators(beatInBar, barNum = 1, countInNum = 0) {
    for (let i = 0; i < 4; i++) {
        const dot = document.getElementById(`recBeatDot${i}`);
        if (!dot) continue;
        if (i === beatInBar) {
            if (countInNum > 0) {
                dot.className = 'w-3 h-3 rounded-full bg-amber-400 shadow-md shadow-amber-400/70 scale-125 transition-all';
            } else if (state.recorder.isRecording) {
                dot.className = i === 0
                    ? 'w-3 h-3 rounded-full bg-rose-500 shadow-md shadow-rose-500/80 scale-125 transition-all'
                    : 'w-3 h-3 rounded-full bg-rose-400 shadow-sm shadow-rose-400/60 scale-110 transition-all';
            } else {
                dot.className = i === 0
                    ? 'w-3 h-3 rounded-full bg-emerald-400 shadow-md shadow-emerald-400/70 scale-125 transition-all'
                    : 'w-3 h-3 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/60 scale-110 transition-all';
            }
        } else {
            dot.className = 'w-2.5 h-2.5 rounded-full bg-slate-700 transition-all';
        }
    }

    const statusBadge = document.getElementById('recStatusBadge');
    if (!statusBadge) return;
    if (countInNum > 0) {
        statusBadge.textContent = `Pre-cuenta: ${countInNum} / 4 — Prepárate...`;
        statusBadge.className = 'text-[11px] font-mono-code font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/50';
    } else if (state.recorder.isRecording) {
        statusBadge.textContent = `● GRABANDO · Compás ${barNum} · Pulso ${beatInBar + 1}`;
        statusBadge.className = 'text-[11px] font-mono-code font-bold px-2.5 py-0.5 rounded-full bg-rose-500/25 text-rose-200 border border-rose-400/60 animate-pulse';
    } else if (state.recorder.metronomeRunning) {
        statusBadge.textContent = `🔔 Metrónomo · Compás ${barNum} · Pulso ${beatInBar + 1}`;
        statusBadge.className = 'text-[11px] font-mono-code font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-200 border border-cyan-500/40';
    }
}

function syncRecorderUI() {
    const recBtn = document.getElementById('btnToggleRecord');
    if (recBtn) {
        if (state.recorder.isCountingIn) {
            recBtn.className = 'px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm transition shadow-md shadow-amber-400/25 flex items-center gap-2';
            recBtn.innerHTML = '<i class="fa-solid fa-stop"></i><span>Cancelar Pre-cuenta</span>';
        } else if (state.recorder.isRecording) {
            recBtn.className = 'px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs sm:text-sm transition shadow-lg shadow-rose-500/40 animate-pulse flex items-center gap-2';
            recBtn.innerHTML = '<i class="fa-solid fa-stop"></i><span>Detener Grabación</span>';
        } else {
            recBtn.className = 'px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs sm:text-sm transition shadow-md shadow-rose-600/30 active:scale-95 flex items-center gap-2';
            recBtn.innerHTML = '<i class="fa-solid fa-circle text-[10px]"></i><span>Grabar Ritmo</span>';
        }
    }

    const metroBtn = document.getElementById('btnToggleMetronome');
    if (metroBtn) {
        const metroActive = state.recorder.metronomeRunning || ((state.recorder.isRecording || state.recorder.isPlayingTake) && state.recorder.metronomeEnabled);
        if (metroActive) {
            metroBtn.className = 'px-3 py-2 rounded-xl bg-cyan-500/25 hover:bg-cyan-500/35 text-cyan-200 border border-cyan-400/60 font-bold text-xs transition flex items-center gap-1.5';
            metroBtn.innerHTML = '<i class="fa-solid fa-bell text-amber-300"></i><span>Metrónomo: ON</span>';
        } else {
            metroBtn.className = 'px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold text-xs transition flex items-center gap-1.5';
            metroBtn.innerHTML = `<i class="fa-regular fa-bell"></i><span>Metrónomo${state.recorder.metronomeEnabled ? '' : ' (Sil.)'}</span>`;
        }
    }

    const countInBtn = document.getElementById('btnToggleCountIn');
    if (countInBtn) {
        if (state.recorder.countInEnabled) {
            countInBtn.className = 'px-2.5 py-2 rounded-xl bg-amber-500/20 text-amber-200 border border-amber-500/40 hover:bg-amber-500/30 text-xs font-semibold transition flex items-center gap-1.5';
            countInBtn.innerHTML = '<i class="fa-solid fa-stopwatch"></i><span>Pre-cuenta 4t</span>';
        } else {
            countInBtn.className = 'px-2.5 py-2 rounded-xl bg-slate-800 text-slate-400 border border-slate-700 hover:text-white text-xs font-medium transition flex items-center gap-1.5';
            countInBtn.innerHTML = '<i class="fa-solid fa-stopwatch"></i><span>Sin Pre-cuenta</span>';
        }
    }

    const statusBadge = document.getElementById('recStatusBadge');
    if (statusBadge && !state.recorder.isRecording && !state.recorder.isCountingIn && !state.recorder.metronomeRunning) {
        if (state.recorder.isPlayingTake) {
            statusBadge.textContent = '▶ Reproduciendo toma grabada';
            statusBadge.className = 'text-[11px] font-mono-code font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/50';
        } else if (state.recorder.quantizedEvents.length > 0) {
            const bars = Math.max(1, Math.round(state.recorder.totalBeats / 4));
            statusBadge.textContent = `✓ Toma lista: ${state.recorder.quantizedEvents.length} golpes · ${bars} ${bars === 1 ? 'compás' : 'compases'}`;
            statusBadge.className = 'text-[11px] font-mono-code font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
        } else {
            statusBadge.textContent = 'Listo · Toca teclas 1–0 o haz clic en los pads';
            statusBadge.className = 'text-[11px] font-mono-code px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700';
        }
    }

    const hasTake = state.recorder.quantizedEvents.length > 0;
    const playTakeBtn = document.getElementById('btnPlayRecordedTake');
    if (playTakeBtn) {
        playTakeBtn.disabled = !hasTake;
        if (state.recorder.isPlayingTake) {
            playTakeBtn.className = 'px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition flex items-center gap-1.5';
            playTakeBtn.innerHTML = '<i class="fa-solid fa-stop"></i><span>Detener Toma</span>';
        } else {
            playTakeBtn.className = 'px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 font-bold text-xs transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed';
            playTakeBtn.innerHTML = '<i class="fa-solid fa-play"></i><span>Escuchar Toma</span>';
        }
    }

    const exportBtn = document.getElementById('btnExportRecordedMidi');
    if (exportBtn) exportBtn.disabled = !hasTake;

    const clearBtn = document.getElementById('btnClearRecordedTake');
    if (clearBtn) clearBtn.disabled = !hasTake;

    const padSrcSelect = document.getElementById('recPadSourceSelect');
    if (padSrcSelect) padSrcSelect.value = state.recorder.padSource;

    const qSelect = document.getElementById('recQuantizeSelect');
    if (qSelect) qSelect.value = state.recorder.quantizeMode;

    const sSelect = document.getElementById('recSustainSelect');
    if (sSelect) sSelect.value = state.recorder.sustainMode;

    const metroPct = Math.round((state.recorder.metronomeVolume ?? 0.75) * 100);
    const sMetro = document.getElementById('sliderMetroVol');
    if (sMetro) sMetro.value = metroPct;
    const lMetro = document.getElementById('lblMetroVol');
    if (lMetro) lMetro.textContent = `${metroPct}%`;
    const sHMetro = document.getElementById('sliderHeaderMetroVol');
    if (sHMetro) sHMetro.value = metroPct;
    const lHMetro = document.getElementById('lblHeaderMetroVol');
    if (lHMetro) lHMetro.textContent = `${metroPct}%`;

    const chordPct = Math.round((state.synth.volume ?? 0.85) * 100);
    const sRecChord = document.getElementById('sliderRecChordVol');
    if (sRecChord) sRecChord.value = chordPct;
    const lRecChord = document.getElementById('lblRecChordVol');
    if (lRecChord) lRecChord.textContent = `${chordPct}%`;
}

function formatBeatShort(val) {
    const rounded = Math.round(val * 100) / 100;
    return Number.isInteger(rounded) ? `${rounded}` : `${rounded}`;
}

function renderRecordedTakeTimeline() {
    const container = document.getElementById('recordedTakeTimeline');
    if (!container) return;

    const events = state.recorder.quantizedEvents;
    const totalBeats = state.recorder.totalBeats;

    if (!events || events.length === 0 || totalBeats <= 0) {
        container.innerHTML = `
            <div class="py-6 px-4 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl bg-[#0b101b]/70">
                <i class="fa-solid fa-wave-square text-slate-600 text-lg mb-1.5 block"></i>
                Activa el <strong class="text-cyan-300">Metrónomo</strong> si quieres practicar el pulso, luego pulsa <strong class="text-rose-400">● Grabar Ritmo</strong> y toca las teclas <kbd class="px-1 bg-slate-800 rounded text-slate-200">1</kbd> <kbd class="px-1 bg-slate-800 rounded text-slate-200">2</kbd> <kbd class="px-1 bg-slate-800 rounded text-slate-200">3</kbd> <kbd class="px-1 bg-slate-800 rounded text-slate-200">4</kbd>... con el ritmo que quieras.
            </div>
        `;
        return;
    }

    const numBars = Math.max(1, Math.ceil(totalBeats / 4));
    const minWidthPx = Math.max(520, totalBeats * 46);

    // Marcadores de compás y pulsos
    let gridLinesHtml = '';
    for (let b = 0; b < totalBeats; b++) {
        const leftPct = (b / totalBeats) * 100;
        const isBarStart = b % 4 === 0;
        const barNumber = Math.floor(b / 4) + 1;
        gridLinesHtml += `
            <div style="left: ${leftPct}%" class="absolute top-0 bottom-0 border-l ${isBarStart ? 'border-cyan-500/40' : 'border-slate-800/80'} pointer-events-none">
                <span class="absolute top-1 left-1 text-[9px] font-mono-code ${isBarStart ? 'text-cyan-300 font-bold' : 'text-slate-500'}">
                    ${isBarStart ? `C${barNumber}` : `.${(b % 4) + 1}`}
                </span>
            </div>
        `;
    }

    // Bloques rítmicos de acordes grabados
    const blocksHtml = events.map(ev => {
        const leftPct = (ev.startBeat / totalBeats) * 100;
        const widthPct = Math.max(1.8, (ev.durationBeats / totalBeats) * 100);
        const palette = RECORDER_PAD_COLORS[(ev.padIndex || 0) % RECORDER_PAD_COLORS.length];
        const barIdx = Math.floor(ev.startBeat / 4) + 1;
        const beatInBar = formatBeatShort((ev.startBeat % 4) + 1);
        const durLabel = `${formatBeatShort(ev.durationBeats)}t`;

        return `
            <div style="left: ${leftPct}%; width: calc(${widthPct}% - 3px);"
                title="${ev.name} · Compás ${barIdx}, Pulso ${beatInBar} · Duración ${durLabel}"
                onclick="playEPChord([${ev.notes.join(',')}], 0.9, '${ev.arpRate || 'global'}')"
                class="absolute top-6 bottom-2 rounded-lg border px-2 py-1 bg-gradient-to-r ${palette.block} shadow-md cursor-pointer flex flex-col justify-between overflow-hidden group transition hover:brightness-110">
                <div class="flex items-center justify-between gap-1">
                    <span class="text-xs font-extrabold truncate leading-tight">${ev.name}</span>
                    <button onclick="event.stopPropagation(); removeRecordedEventById('${ev.id}')"
                        class="opacity-0 group-hover:opacity-100 transition text-[10px] px-1 rounded bg-black/30 hover:bg-black/55 text-white shrink-0"
                        title="Quitar este golpe de la grabación">
                        ×
                    </button>
                </div>
                <span class="text-[9px] font-mono-code font-bold opacity-80 truncate">${durLabel}</span>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="overflow-x-auto pb-1">
            <div style="min-width: ${minWidthPx}px" class="relative h-24 rounded-xl bg-[#0b101b] border border-slate-800 overflow-hidden select-none">
                ${gridLinesHtml}
                ${blocksHtml}
                <div id="recordedPlayhead" class="hidden absolute top-0 bottom-0 w-0.5 bg-emerald-400 shadow-lg shadow-emerald-400 z-10 pointer-events-none"></div>
            </div>
            <div class="flex items-center justify-between text-[10px] text-slate-400 mt-1.5 px-1">
                <span>${events.length} acordes grabados · ${numBars} ${numBars === 1 ? 'compás' : 'compases'} (${totalBeats} pulsos a ${state.bpm} BPM)</span>
                <span>Puedes cambiar Cuantización o Legato arriba en vivo sin volver a grabar</span>
            </div>
        </div>
    `;

    if (state.recorder.playheadBeat >= 0) {
        updateRecordedTakePlayhead(state.recorder.playheadBeat);
    }
}

function updateRecordedTakePlayhead(beat) {
    const head = document.getElementById('recordedPlayhead');
    if (!head) return;
    if (beat < 0 || state.recorder.totalBeats <= 0) {
        head.classList.add('hidden');
        return;
    }
    const leftPct = (beat / state.recorder.totalBeats) * 100;
    head.style.left = `${leftPct}%`;
    head.classList.remove('hidden');
}
