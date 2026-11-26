/**
 * Responsabilidad: Renderizado y controladores de interfaz del Arpegiador (modos de velocidad Lento a Hyperpop, patrones, octavas, Gate y Mix Dinámico).
 */
function initArpUI() {
    const rateSelect = document.getElementById('arpRateSelect');
    if (rateSelect) {
        rateSelect.innerHTML = Object.values(ARP_RATES).map(r =>
            `<option value="${r.id}">${r.label}</option>`
        ).join('');
    }

    const patternSelect = document.getElementById('arpPatternSelect');
    if (patternSelect) {
        patternSelect.innerHTML = Object.values(ARP_PATTERNS).map(p =>
            `<option value="${p.id}" ${p.id === state.arp.patternId ? 'selected' : ''}>${p.label}</option>`
        ).join('');
    }

    const octaveSelect = document.getElementById('arpOctaveSelect');
    if (octaveSelect) {
        octaveSelect.innerHTML = ARP_OCTAVE_OPTIONS.map(o =>
            `<option value="${o.value}" ${o.value === state.arp.octaves ? 'selected' : ''}>${o.label}</option>`
        ).join('');
    }

    syncArpUIControls();
}

function renderArpPresetButtons() {
    const container = document.getElementById('arpPresetButtons');
    if (!container) return;

    container.innerHTML = ARP_STYLE_PRESETS.map(p => {
        const isActive = state.arp.activePresetId === p.id;
        const isHyper = p.id === 'hyperpop_32' || p.id === 'glitch_64';
        const isMix = p.isDynamicCurve;

        let colorClass = 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:border-cyan-400/60 hover:text-white';
        if (isActive) {
            if (p.id === 'block') {
                colorClass = 'bg-slate-700 text-white border-slate-400 shadow-sm';
            } else if (isHyper) {
                colorClass = 'bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-slate-950 font-extrabold border-fuchsia-300 shadow-md shadow-fuchsia-500/25';
            } else if (isMix) {
                colorClass = 'bg-gradient-to-r from-amber-400 to-fuchsia-400 text-slate-950 font-extrabold border-amber-200 shadow-md shadow-amber-500/25';
            } else {
                colorClass = 'bg-cyan-500 text-slate-950 font-extrabold border-cyan-300 shadow-md shadow-cyan-500/25';
            }
        } else if (isHyper) {
            colorClass = 'bg-fuchsia-950/35 text-fuchsia-200 border-fuchsia-500/40 hover:bg-fuchsia-500/25 hover:border-fuchsia-400';
        } else if (isMix) {
            colorClass = 'bg-amber-950/30 text-amber-200 border-amber-500/40 hover:bg-amber-500/25 hover:border-amber-400';
        }

        return `
            <button onclick="applyArpStylePreset('${p.id}')" title="${p.desc}"
                class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition active:scale-95 whitespace-nowrap ${colorClass}">
                ${p.label}
            </button>
        `;
    }).join('');
}

function syncArpUIControls() {
    renderArpPresetButtons();

    const hasCustomChordOverrides = state.sequence.some(c => c.arpRate && c.arpRate !== 'global');
    const anyActiveArp = state.arp.enabled || hasCustomChordOverrides;

    const headerBtn = document.getElementById('btnHeaderArp');
    if (headerBtn) {
        if (anyActiveArp) {
            headerBtn.className = 'px-2.5 py-2 rounded-lg bg-fuchsia-500/25 text-fuchsia-200 border border-fuchsia-400/60 hover:bg-fuchsia-500/35 transition text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-fuchsia-500/20';
            const rateTag = state.arp.activePresetId === 'dynamic_contrast'
                ? 'Mix'
                : (state.arp.enabled ? (ARP_RATES[state.arp.rateId]?.shortLabel.split(' ')[0] || 'ON') : 'Por Acorde');
            headerBtn.innerHTML = `<i class="fa-solid fa-bolt text-amber-300"></i><span class="hidden sm:inline">Arp ${rateTag}</span>`;
        } else {
            headerBtn.className = 'px-2.5 py-2 rounded-lg bg-slate-800 text-slate-400 border border-slate-700 hover:text-white transition text-xs font-semibold flex items-center gap-1.5';
            headerBtn.innerHTML = `<i class="fa-solid fa-layer-group"></i><span class="hidden sm:inline">Juntos</span>`;
        }
    }

    const masterBtn = document.getElementById('btnArpMasterToggle');
    if (masterBtn) {
        if (state.arp.enabled) {
            masterBtn.className = 'px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-fuchsia-400 text-slate-950 font-extrabold text-xs shadow-md shadow-cyan-500/20 transition flex items-center gap-1.5 active:scale-95';
            masterBtn.innerHTML = `<i class="fa-solid fa-bolt"></i><span>Arpegiador: ACTIVO</span>`;
        } else {
            masterBtn.className = 'px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-semibold text-xs transition flex items-center gap-1.5 active:scale-95';
            masterBtn.innerHTML = `<i class="fa-solid fa-grip-lines"></i><span>Modo: Acordes Juntos</span>`;
        }
    }

    const rateSelect = document.getElementById('arpRateSelect');
    if (rateSelect) {
        rateSelect.value = state.arp.enabled ? state.arp.rateId : 'off';
    }

    const patternSelect = document.getElementById('arpPatternSelect');
    if (patternSelect) {
        patternSelect.value = state.arp.patternId;
    }

    const octaveSelect = document.getElementById('arpOctaveSelect');
    if (octaveSelect) {
        octaveSelect.value = String(state.arp.octaves);
    }

    const gateSlider = document.getElementById('arpGateSlider');
    const lblGate = document.getElementById('lblArpGate');
    const gatePct = Math.round(state.arp.gate * 100);
    if (gateSlider) gateSlider.value = gatePct;
    if (lblGate) lblGate.textContent = `${gatePct}%`;

    const resetBtn = document.getElementById('btnResetChordArpOverrides');
    if (resetBtn) {
        if (hasCustomChordOverrides) {
            resetBtn.classList.remove('hidden');
            resetBtn.classList.add('flex');
        } else {
            resetBtn.classList.add('hidden');
            resetBtn.classList.remove('flex');
        }
    }
}

function previewCurrentChordForArp() {
    if (state.isPlaying) return;
    const chord = state.sequence[state.selectedSeqIndex];
    if (chord) {
        playEPChord(chord.notes, 1.15, chord.arpRate);
    }
}

function toggleGlobalArp() {
    state.arp.enabled = !state.arp.enabled;
    if (!state.arp.enabled) {
        state.arp.activePresetId = 'block';
        state.sequence.forEach(c => { c.arpRate = 'global'; });
        showToast('🎹 Modo Acordes Juntos (Bloque) activado');
    } else {
        if (!state.arp.rateId || state.arp.rateId === 'off') {
            state.arp.rateId = '1_16';
        }
        state.arp.activePresetId = 'custom';
        const rateLabel = ARP_RATES[state.arp.rateId]?.shortLabel || '1/16';
        showToast(`⚡ Arpegiador activado en ${rateLabel}`);
    }
    syncArpUIControls();
    renderSequenceTimeline();
    previewCurrentChordForArp();
}

function applyArpStylePreset(presetId) {
    const preset = ARP_STYLE_PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    state.arp.enabled = preset.enabled;
    state.arp.rateId = preset.rateId;
    state.arp.patternId = preset.patternId;
    state.arp.octaves = preset.octaves;
    state.arp.gate = preset.gate / 100;
    state.arp.activePresetId = preset.id;

    if (preset.isDynamicCurve) {
        const curve = applyDynamicArpCurveToSequence(true);
        syncArpUIControls();
        renderSequenceTimeline();
        previewCurrentChordForArp();
        if (curve) {
            showToast(`🎢 Mix Dinámico aplicado: ${curve.name}`);
        }
        return;
    }

    state.sequence.forEach(c => { c.arpRate = 'global'; });
    syncArpUIControls();
    renderSequenceTimeline();
    previewCurrentChordForArp();
    showToast(`${preset.label}: ${preset.desc}`);
}

function onArpRateChange(rateVal) {
    if (rateVal === 'off') {
        state.arp.enabled = false;
        state.arp.activePresetId = 'block';
    } else {
        state.arp.enabled = true;
        state.arp.rateId = rateVal;
        state.arp.activePresetId = 'custom';
    }
    syncArpUIControls();
    renderSequenceTimeline();
    previewCurrentChordForArp();
}

function onArpPatternChange(patternId) {
    state.arp.patternId = patternId;
    if (!state.arp.enabled && !state.sequence.some(c => c.arpRate && c.arpRate !== 'global' && c.arpRate !== 'off')) {
        state.arp.enabled = true;
    }
    if (state.arp.activePresetId !== 'dynamic_contrast') {
        state.arp.activePresetId = 'custom';
    }
    syncArpUIControls();
    renderSequenceTimeline();
    previewCurrentChordForArp();
}

function onArpOctaveChange(octVal) {
    state.arp.octaves = parseInt(octVal, 10) || 1;
    if (!state.arp.enabled && !state.sequence.some(c => c.arpRate && c.arpRate !== 'global' && c.arpRate !== 'off')) {
        state.arp.enabled = true;
    }
    if (state.arp.activePresetId !== 'dynamic_contrast') {
        state.arp.activePresetId = 'custom';
    }
    syncArpUIControls();
    renderSequenceTimeline();
    previewCurrentChordForArp();
}

function onArpGateChange(gatePercent) {
    const pct = Math.max(20, Math.min(100, parseInt(gatePercent, 10) || 68));
    state.arp.gate = pct / 100;
    const lblGate = document.getElementById('lblArpGate');
    if (lblGate) lblGate.textContent = `${pct}%`;
}

function resetAllChordArpOverrides() {
    state.sequence.forEach(c => { c.arpRate = 'global'; });
    if (state.arp.activePresetId === 'dynamic_contrast') {
        state.arp.activePresetId = state.arp.enabled ? 'custom' : 'block';
    }
    syncArpUIControls();
    renderSequenceTimeline();
    showToast('Velocidades individuales unificadas al reloj Global del arpegiador');
}
