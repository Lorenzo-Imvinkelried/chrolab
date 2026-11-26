/**
 * Responsabilidad: Renderizado e interacción visual del panel de sustitutos inteligentes del acorde seleccionado y del cambio rápido por tarjeta.
 */
let activeSubCandidates = [];

function getSubstitutionBadgeStyle(category) {
    if (category === 'pull') {
        return 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/50';
    }
    if (category === 'bridge' || category === 'same_bass') {
        return 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50';
    }
    if (category === 'relative') {
        return 'bg-amber-500/20 text-amber-200 border-amber-400/50';
    }
    if (category === 'modal') {
        return 'bg-rose-500/20 text-rose-200 border-rose-400/50';
    }
    return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50';
}

function renderChordSubstitutions() {
    const panel = document.getElementById('chordSubstitutionsPanel');
    const grid = document.getElementById('chordSubstitutionsGrid');
    const titleEl = document.getElementById('chordSubTitle');
    const contextPill = document.getElementById('chordSubContextPill');
    const undoBtn = document.getElementById('btnUndoChordSwap');

    if (!panel || !grid) return;

    const seqIdx = state.selectedSeqIndex;
    const chord = state.sequence[seqIdx];

    if (!chord) {
        panel.classList.add('hidden');
        activeSubCandidates = [];
        return;
    }

    panel.classList.remove('hidden');

    const { context, candidates } = getSmartChordSubstitutions(seqIdx, state.substituterSeed, 8);
    activeSubCandidates = candidates;

    if (titleEl) {
        titleEl.textContent = `Sustitutos Inteligentes para Paso #${seqIdx + 1} (${chord.name})`;
    }

    if (contextPill && context) {
        const prevTxt = context.prevChord ? context.prevChord.name : 'Inicio';
        const nextTxt = context.nextChord ? context.nextChord.name : 'Fin';
        contextPill.textContent = `${prevTxt} → [${chord.name}] → ${nextTxt}`;
    }

    if (undoBtn) {
        const lastUndo = state.chordSwapUndoStack.length > 0
            ? state.chordSwapUndoStack[state.chordSwapUndoStack.length - 1]
            : null;
        if (lastUndo && lastUndo.previousChord) {
            undoBtn.classList.remove('hidden');
            undoBtn.classList.add('flex');
            undoBtn.innerHTML = `<i class="fa-solid fa-rotate-left text-[10px]"></i><span>Deshacer (${lastUndo.previousChord.name})</span>`;
        } else {
            undoBtn.classList.add('hidden');
            undoBtn.classList.remove('flex');
        }
    }

    if (candidates.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-xs text-slate-400 py-2 text-center">No hay sugerencias disponibles para este acorde.</div>`;
        return;
    }

    grid.innerHTML = candidates.map((cand, cIdx) => {
        const badgeStyle = getSubstitutionBadgeStyle(cand.reasonCategory);
        const notesPreview = cand.notes.map(m => midiToNoteName(m)).join(' ');
        return `
            <div onclick="applyChordSubstitutionCandidate(${cIdx})"
                class="cursor-pointer rounded-xl p-2 bg-[#141d31] hover:bg-[#1c2945] border border-slate-700/80 hover:border-cyan-400/70 transition group flex flex-col justify-between gap-1"
                title="${cand.reasonDetail} — Clic para reemplazar el Paso #${seqIdx + 1}">
                <div class="flex items-center justify-between gap-1">
                    <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded border truncate ${badgeStyle}">
                        ${cand.reasonLabel}
                    </span>
                    <button onclick="event.stopPropagation(); previewChordSubstitutionCandidate(${cIdx})"
                        class="p-1 px-1.5 rounded bg-slate-800/90 hover:bg-cyan-500/30 text-cyan-300 text-[10px] transition shrink-0"
                        title="Escuchar alternativa sin reemplazar todavía">
                        <i class="fa-solid fa-volume-high"></i>
                    </button>
                </div>
                <div class="text-sm font-extrabold text-white group-hover:text-cyan-200 truncate">
                    ${cand.name}
                </div>
                <div class="text-[9px] text-slate-400 truncate" title="${cand.reasonDetail}">
                    ${cand.reasonDetail}
                </div>
                <div class="text-[9px] font-mono-code text-slate-400/90 bg-slate-950/60 px-1.5 py-0.5 rounded border border-slate-800/80 truncate">
                    ${notesPreview}
                </div>
            </div>
        `;
    }).join('');
}

function previewChordSubstitutionCandidate(candIdx) {
    const cand = activeSubCandidates[candIdx];
    const currentChord = state.sequence[state.selectedSeqIndex];
    if (!cand) return;
    playEPChord(cand.notes, 1.0, currentChord ? currentChord.arpRate : 'global');
}

function applyChordSubstitutionCandidate(candIdx) {
    const cand = activeSubCandidates[candIdx];
    if (!cand) return;
    replaceSequenceChordWithCandidate(
        state.selectedSeqIndex,
        cand,
        `${cand.name} (${cand.reasonLabel})`
    );
}

function refreshChordSubstitutions() {
    state.substituterSeed = (state.substituterSeed || 0) + 1;
    renderChordSubstitutions();
}

function quickSwapSequenceChord(seqIdx) {
    if (seqIdx < 0 || seqIdx >= state.sequence.length) return;
    const nextSeed = (state.substituterCycleIndices[seqIdx] || 0) + 1;
    state.substituterCycleIndices[seqIdx] = nextSeed;
    state.substituterSeed = nextSeed;

    const { candidates } = getSmartChordSubstitutions(seqIdx, nextSeed, 8);
    if (!candidates || candidates.length === 0) {
        showToast('No se encontraron alternativas para este acorde');
        return;
    }

    // Elige entre las 3 mejores sugerencias de esta tanda para equilibrar coherencia y sorpresa
    const topPool = candidates.slice(0, Math.min(3, candidates.length));
    const picked = topPool[(nextSeed - 1) % topPool.length];
    replaceSequenceChordWithCandidate(
        seqIdx,
        picked,
        `${picked.name} (${picked.reasonLabel})`
    );
}
