/**
 * Responsabilidad: Renderizado e interacción visual del apartado Mis Favoritos (cargar, guardar arreglos aleatorios/manuales, renombrar inline, eliminar y restaurar).
 */
function escapeFavoriteHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getFavoriteArpBadge(fav) {
    if (!fav.arpConfig) return '';
    if (fav.arpConfig.activePresetId === 'dynamic_contrast') {
        return '<span class="text-[9px] font-mono-code px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">🎢 Mix</span>';
    }
    if (fav.arpConfig.enabled && ARP_RATES[fav.arpConfig.rateId]) {
        return `<span class="text-[9px] font-mono-code px-1.5 py-0.2 rounded bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/40 shrink-0">${ARP_RATES[fav.arpConfig.rateId].cardBadge}</span>`;
    }
    const customChord = (fav.chords || []).find(c => c.arpRate && c.arpRate !== 'global' && c.arpRate !== 'off');
    if (customChord && ARP_RATES[customChord.arpRate]) {
        return `<span class="text-[9px] font-mono-code px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 shrink-0">${ARP_RATES[customChord.arpRate].cardBadge}</span>`;
    }
    return '';
}

function renderFavoritesList() {
    const container = document.getElementById('favoritesContainer');
    const countBadge = document.getElementById('favoritesCountBadge');
    if (countBadge) {
        countBadge.textContent = `${state.favorites.length} ${state.favorites.length === 1 ? 'guardado' : 'guardados'}`;
    }
    if (!container) return;

    if (state.favorites.length === 0) {
        container.innerHTML = `
            <div class="col-span-full py-4 px-3 rounded-xl border border-dashed border-slate-700/90 bg-[#141c2e]/70 text-center flex flex-col items-center gap-2">
                <p class="text-xs text-slate-400">Todavía no tienes arreglos en Favoritos.</p>
                <div class="flex flex-wrap items-center justify-center gap-2">
                    <button onclick="toggleFavoriteCurrentSequence()" class="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-[11px] font-semibold transition">
                        <i class="fa-solid fa-star mr-1"></i> Guardar secuencia actual
                    </button>
                    <button onclick="onRestoreDefaultFavorites()" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-medium transition">
                        <i class="fa-solid fa-rotate-left mr-1"></i> Restaurar ejemplos
                    </button>
                </div>
            </div>
        `;
        return;
    }

    const matchedFav = findMatchingFavoriteForCurrentSequence();
    const matchedId = matchedFav ? matchedFav.id : state.activeFavoriteId;

    container.innerHTML = state.favorites.map(fav => {
        const isCurrent = fav.id === matchedId;
        const isEditing = state.editingFavoriteId === fav.id;
        const safeName = escapeFavoriteHtml(fav.name);
        const safeDesc = escapeFavoriteHtml(fav.desc);
        const arpBadge = getFavoriteArpBadge(fav);

        if (isEditing) {
            return `
                <div class="col-span-2 sm:col-span-3 px-2.5 py-2 rounded-xl bg-[#1e2942] border border-amber-400/70 flex items-center gap-1.5" onclick="event.stopPropagation()">
                    <input id="renameFavoriteInput_${fav.id}" type="text" value="${safeName}"
                        onkeydown="if(event.key==='Enter'){onConfirmRenameFavorite('${fav.id}')}else if(event.key==='Escape'){onCancelRenameFavorite()}"
                        class="flex-1 min-w-0 bg-[#0d1322] border border-amber-400/60 rounded-lg px-2 py-1 text-xs text-white outline-none">
                    <button onclick="onConfirmRenameFavorite('${fav.id}')" class="px-2 py-1 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-300 text-xs font-bold transition" title="Guardar nombre">
                        <i class="fa-solid fa-check"></i>
                    </button>
                    <button onclick="onCancelRenameFavorite()" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition" title="Cancelar">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            `;
        }

        return `
            <div onclick="onSelectFavorite('${fav.id}')"
                class="cursor-pointer px-2.5 py-2 rounded-xl border text-left transition group flex flex-col justify-between gap-1 ${
                    isCurrent
                        ? 'bg-amber-500/15 border-amber-400/75 shadow-sm shadow-amber-500/15'
                        : 'bg-[#1a2438] hover:bg-amber-500/10 border-slate-700/80 hover:border-amber-400/50'
                }">
                <div class="flex items-start justify-between gap-1">
                    <span class="text-xs font-bold ${isCurrent ? 'text-amber-200' : 'text-slate-100 group-hover:text-amber-200'} truncate" title="${safeName}">
                        ${safeName}
                    </span>
                    <div class="flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100" onclick="event.stopPropagation()">
                        <button onclick="onStartRenameFavorite('${fav.id}')" class="p-0.5 px-1 rounded text-slate-400 hover:text-cyan-300 text-[10px] transition" title="Renombrar favorito">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button onclick="onDeleteFavorite('${fav.id}')" class="p-0.5 px-1 rounded text-slate-400 hover:text-rose-400 text-[10px] transition" title="Quitar de Favoritos">
                            <i class="fa-regular fa-trash-can"></i>
                        </button>
                    </div>
                </div>
                <div class="flex items-center justify-between gap-1">
                    <span class="text-[10px] font-mono-code text-slate-400 group-hover:text-slate-300 truncate" title="${safeDesc}">
                        ${safeDesc}
                    </span>
                    ${arpBadge}
                </div>
            </div>
        `;
    }).join('');

    if (state.editingFavoriteId) {
        const input = document.getElementById(`renameFavoriteInput_${state.editingFavoriteId}`);
        if (input) {
            input.focus();
            input.select();
        }
    }
}

function syncFavoriteButtonsState() {
    const matched = findMatchingFavoriteForCurrentSequence();
    const isSaved = Boolean(matched);

    const genBtn = document.getElementById('btnFavFromGenerator');
    if (genBtn) {
        if (isSaved) {
            genBtn.className = 'px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md shadow-amber-400/25 active:scale-95 transition flex items-center justify-center gap-1.5 shrink-0';
            genBtn.innerHTML = '<i class="fa-solid fa-star"></i><span class="hidden sm:inline">Guardado</span>';
            genBtn.title = 'Este arreglo ya está en Favoritos (clic para quitarlo)';
        } else {
            genBtn.className = 'px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/50 font-bold text-xs sm:text-sm active:scale-95 transition flex items-center justify-center gap-1.5 shrink-0';
            genBtn.innerHTML = '<i class="fa-regular fa-star"></i><span class="hidden sm:inline">Favorito</span>';
            genBtn.title = 'Guardar el arreglo actual en Mis Favoritos';
        }
    }

    const timelineBtn = document.getElementById('btnFavFromTimeline');
    if (timelineBtn) {
        if (isSaved) {
            timelineBtn.className = 'px-3 py-1.5 rounded-xl bg-amber-400/25 hover:bg-amber-400/35 text-amber-200 border border-amber-400/60 text-xs font-bold transition flex items-center gap-1.5';
            timelineBtn.innerHTML = '<i class="fa-solid fa-star text-amber-300"></i> En Favoritos';
            timelineBtn.title = 'Ya guardado en Mis Favoritos (clic para quitar)';
        } else {
            timelineBtn.className = 'px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/40 text-xs font-bold transition flex items-center gap-1.5';
            timelineBtn.innerHTML = '<i class="fa-regular fa-star text-amber-300"></i> Guardar Favorito';
            timelineBtn.title = 'Guardar esta secuencia en Mis Favoritos';
        }
    }

    if (!state.editingFavoriteId) {
        renderFavoritesList();
    }
}

function toggleFavoriteCurrentSequence() {
    if (!state.sequence || state.sequence.length === 0) {
        showToast('Genera o añade acordes primero para guardar en Favoritos');
        return;
    }

    const existing = findMatchingFavoriteForCurrentSequence();
    if (existing) {
        removeFavoriteById(existing.id);
        renderFavoritesList();
        syncFavoriteButtonsState();
        showToast(`☆ "${existing.name}" quitado de Favoritos`);
        return;
    }

    const added = addCurrentSequenceToFavorites();
    if (added) {
        renderFavoritesList();
        syncFavoriteButtonsState();
        showToast(`⭐ Guardado en Favoritos: "${added.name}"`);
    }
}

function onSelectFavorite(favId) {
    loadFavoriteIntoSequence(favId, true);
    renderFavoritesList();
    syncFavoriteButtonsState();
}

function onStartRenameFavorite(favId) {
    state.editingFavoriteId = favId;
    renderFavoritesList();
}

function onConfirmRenameFavorite(favId) {
    const input = document.getElementById(`renameFavoriteInput_${favId}`);
    const newName = input ? input.value : '';
    state.editingFavoriteId = null;
    const updated = renameFavoriteById(favId, newName);
    renderFavoritesList();
    if (updated) {
        showToast(`✏️ Favorito renombrado a "${updated.name}"`);
    }
}

function onCancelRenameFavorite() {
    state.editingFavoriteId = null;
    renderFavoritesList();
}

function onDeleteFavorite(favId) {
    const removed = removeFavoriteById(favId);
    renderFavoritesList();
    syncFavoriteButtonsState();
    if (removed) {
        showToast(`🗑️ "${removed.name}" eliminado de Favoritos`);
    }
}

function onRestoreDefaultFavorites() {
    const addedCount = restoreDefaultFavorites();
    renderFavoritesList();
    syncFavoriteButtonsState();
    showToast(addedCount > 0 ? `⭐ ${addedCount} favoritos iniciales restaurados` : 'Los favoritos iniciales ya están en tu lista');
}
