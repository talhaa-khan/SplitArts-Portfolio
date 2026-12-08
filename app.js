// ============================================================================
// PORTFOLIO VAULT — Minimalist shadcn/ui Controller & Motion Engine
// ============================================================================

(function () {
  'use strict';

  const STORAGE_KEYS = {
    FAVS: 'pv_favorites_v1',
    PITCH: 'pv_pitch_shortlist_v1',
    EDITS: 'pv_item_edits_v1',
    THEME: 'pv_theme_v1',
    PIN_LOCAL: 'pv_pin_remember_v1',
    PIN_SESSION: 'pv_pin_session_v1'
  };

  const QUICK_PROMPTS = [
    'stickman explaining money',
    'vertical reels under $50',
    '3d gym floor plan',
    'dragon ball fight 4k'
  ];

  // Crisp Lucide inline SVG icons (zero emoji)
  const ICONS = {
    film: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/></svg>`,
    file: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>`,
    copy: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
    plus: `<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
    check: `<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    bookmark: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
    bookmarkFill: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
    arrowUpRight: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>`,
    x: `<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`
  };

  // Hydrated asynchronously after AES-256 PIN unlock
  let rawData = null;
  const userEdits = JSON.parse(localStorage.getItem(STORAGE_KEYS.EDITS) || '{}');
  let allItems = [];
  let searchIndex = [];
  let appInitialized = false;

  const state = {
    query: '',
    mediaTab: 'all', // all | video | image | pdf | favorites
    viewMode: 'grid', // grid | table | albums
    albumId: 'all',
    industryGroup: 'all',
    orientation: 'all',
    budget: 'all',
    sortBy: 'relevance',
    filtersOpen: false,
    pageSize: 48,
    favorites: new Set(JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVS) || '[]')),
    pitch: JSON.parse(localStorage.getItem(STORAGE_KEYS.PITCH) || '[]'),
    activeModalUid: null
  };

  const $ = (id) => document.getElementById(id);

  function saveState() {
    localStorage.setItem(STORAGE_KEYS.FAVS, JSON.stringify(Array.from(state.favorites)));
    localStorage.setItem(STORAGE_KEYS.PITCH, JSON.stringify(state.pitch));
    localStorage.setItem(STORAGE_KEYS.EDITS, JSON.stringify(userEdits));
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2100);
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatUnitLabel(item) {
    return item.unit ? `${item.rate} ${item.unit}` : item.rate || '';
  }

  function getThumbSrc(item) {
    return item.thumbLocal || item.thumbRemote || '';
  }

  function isInPitch(uid) {
    return state.pitch.some((p) => p.uid === uid);
  }

  // Smooth sliding shadcn tab indicator
  function updateTabIndicator() {
    const container = $('mediaTabs');
    const indicator = $('mediaTabIndicator');
    const activeBtn = container.querySelector('.ui-tab.active');
    if (!activeBtn || !indicator) return;
    indicator.style.width = `${activeBtn.offsetWidth}px`;
    indicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
  }

  function initControls() {
    const vids = allItems.filter((i) => i.mediaType === 'video').length;
    const imgs = allItems.filter((i) => i.mediaType === 'image').length;
    const pdfs = allItems.filter((i) => i.mediaType === 'pdf').length;

    $('totalCountBadge').textContent = allItems.length;
    $('tabCountAll').textContent = allItems.length;
    $('tabCountVideo').textContent = vids;
    $('tabCountImage').textContent = imgs;
    $('tabCountPdf').textContent = pdfs;
    updateCounters();

    $('albumSelect').innerHTML =
      `<option value="all">All 39 albums</option>` +
      rawData.albums
        .map((a) => `<option value="${a.id}">${esc(a.category)} (${a.itemCount})</option>`)
        .join('');

    const indCounts = {};
    allItems.forEach((i) => {
      indCounts[i.industryGroup] = (indCounts[i.industryGroup] || 0) + 1;
    });
    const indList = Object.keys(indCounts).sort((a, b) => indCounts[b] - indCounts[a]);
    $('industrySelect').innerHTML =
      `<option value="all">All industries</option>` +
      indList.map((ind) => `<option value="${esc(ind)}">${esc(ind)} (${indCounts[ind]})</option>`).join('');

    requestAnimationFrame(updateTabIndicator);
  }

  function updateCounters(animatePitch = false) {
    $('tabCountFav').textContent = state.favorites.size;
    const badge = $('pitchBadge');
    badge.textContent = state.pitch.length;
    if (animatePitch) {
      badge.classList.remove('bump');
      void badge.offsetWidth;
      badge.classList.add('bump');
      setTimeout(() => badge.classList.remove('bump'), 240);
    }
    requestAnimationFrame(updateTabIndicator);
  }

  function renderIntentBar(intentChips = []) {
    const row = $('intentRow');
    if (state.query.trim()) {
      if (intentChips.length > 0) {
        row.innerHTML = intentChips
          .map((c) => `<span class="intent-chip"><span class="intent-dot"></span>${esc(c)}</span>`)
          .join('');
      } else {
        row.innerHTML = '';
      }
    } else {
      row.innerHTML = QUICK_PROMPTS.map(
        (q) => `<button class="prompt-chip" data-q="${esc(q)}">${esc(q)}</button>`
      ).join('');
    }
  }

  function getActiveFilterCount() {
    let n = 0;
    if (state.albumId !== 'all') n++;
    if (state.industryGroup !== 'all') n++;
    if (state.orientation !== 'all') n++;
    if (state.budget !== 'all') n++;
    if (state.sortBy !== 'relevance') n++;
    return n;
  }

  function getFilteredResults() {
    const { intent, results } = window.VaultSearchEngine.searchVault(searchIndex, state.query);

    let list = results.filter(({ item }) => {
      if (state.mediaTab === 'favorites') {
        if (!state.favorites.has(item.uid)) return false;
      } else if (state.mediaTab !== 'all' && item.mediaType !== state.mediaTab) {
        return false;
      }
      if (state.albumId !== 'all' && String(item.albumId) !== String(state.albumId)) return false;
      if (state.industryGroup !== 'all' && item.industryGroup !== state.industryGroup) return false;
      if (state.orientation !== 'all' && item.orientation !== state.orientation) return false;

      if (state.budget === 'under100' && item.rateNum > 100) return false;
      if (state.budget === '100to300' && (item.rateNum < 100 || item.rateNum > 300)) return false;
      if (state.budget === '301to1000' && (item.rateNum <= 300 || item.rateNum > 1000)) return false;
      if (state.budget === 'over1000' && item.rateNum <= 1000) return false;

      return true;
    });

    if (state.sortBy === 'rateAsc') {
      list = [...list].sort((a, b) => a.item.rateNum - b.item.rateNum);
    } else if (state.sortBy === 'rateDesc') {
      list = [...list].sort((a, b) => b.item.rateNum - a.item.rateNum);
    } else if (state.sortBy === 'durationDesc') {
      list = [...list].sort((a, b) => (b.item.durationSec || -1) - (a.item.durationSec || -1));
    } else if (state.sortBy === 'album') {
      list = [...list].sort((a, b) => a.item.albumId - b.item.albumId || a.item.uid.localeCompare(b.item.uid));
    } else if (!state.query.trim()) {
      list = [...list].sort((a, b) => {
        const rank = { video: 0, image: 1, pdf: 2 };
        return rank[a.item.mediaType] - rank[b.item.mediaType] || a.item.albumId - b.item.albumId;
      });
    }

    return { intent, list };
  }

  function renderMediaSurface(item) {
    const src = getThumbSrc(item);
    const showSlate = item.mediaType === 'pdf' || item.isBlankThumb || !src;

    let mediaHtml = '';
    if (showSlate) {
      const isPdf = item.mediaType === 'pdf';
      mediaHtml = `
        <div class="slate-poster">
          <div class="slate-top">
            <div class="slate-icon">${isPdf ? ICONS.file : ICONS.film}</div>
            <span class="slate-kind">${isPdf ? 'Storyboard PDF' : 'Video'}</span>
          </div>
          <div>
            <div class="slate-title">${esc(item.title)}</div>
            <div class="slate-sub">${esc(item.filename || item.industryGroup)}</div>
          </div>
        </div>`;
    } else {
      mediaHtml = `<img class="card-img" src="${esc(src)}" alt="${esc(item.title)}" loading="lazy" data-remote="${esc(item.thumbRemote || '')}" onerror="this.onerror=null;if(this.dataset.remote&&this.src!==this.dataset.remote){this.src=this.dataset.remote;}else{this.style.display='none';}">`;
    }

    let pillHtml = '';
    if (item.duration || item.is4K) {
      pillHtml = `<div class="media-pill-br">${item.is4K ? '<span class="pill-4k">4K</span>' : ''}${item.duration ? `<span>${esc(item.duration)}</span>` : ''}</div>`;
    }

    const favActive = state.favorites.has(item.uid);
    const pitchActive = isInPitch(item.uid);
    const hasActive = favActive || pitchActive;

    return `
      <div class="card-media" data-open="${esc(item.uid)}">
        ${mediaHtml}
        ${pillHtml}
        <div class="card-float-actions ${hasActive ? 'has-active' : ''}">
          <button class="float-btn" data-copy="${esc(item.directUrl)}" title="Copy link" aria-label="Copy link">${ICONS.copy}</button>
          <button class="float-btn ${pitchActive ? 'is-active' : ''}" data-pitch="${esc(item.uid)}" title="${pitchActive ? 'In pitch shortlist' : 'Add to pitch'}" aria-label="Toggle pitch">${pitchActive ? ICONS.check : ICONS.plus}</button>
          <button class="float-btn ${favActive ? 'is-active' : ''}" data-fav="${esc(item.uid)}" title="${favActive ? 'Saved' : 'Save'}" aria-label="Toggle save">${favActive ? ICONS.bookmarkFill : ICONS.bookmark}</button>
        </div>
      </div>`;
  }

  function renderGridView(list) {
    const visible = list.slice(0, state.pageSize);
    const hasQuery = state.query.trim().length > 0;

    const cards = visible
      .map(({ item, reasons }, idx) => {
        const stagger = Math.min(idx, 14);
        const matchLine =
          hasQuery && reasons && reasons.length > 0
            ? `<div class="card-match-hint">${esc(reasons.slice(0, 2).join(' · '))}</div>`
            : '';

        return `
          <article class="card" style="--i:${stagger}">
            ${renderMediaSurface(item)}
            <div class="card-body" data-open="${esc(item.uid)}">
              <span class="card-cat" title="${esc(item.uniqueCategory)}">${esc(item.uniqueCategory)}</span>
              <h3 class="card-title">${esc(item.title)}</h3>
              ${matchLine}
              <div class="card-footer">
                <span class="card-album" title="${esc(item.albumName)}">${esc(item.albumName)}</span>
                <span class="card-rate">${esc(item.rate)}</span>
              </div>
            </div>
          </article>`;
      })
      .join('');

    const loadMore =
      list.length > state.pageSize
        ? `<div class="load-more-wrap"><button class="ui-btn ui-btn-outline" id="loadMoreBtn">Load more (${list.length - state.pageSize})</button></div>`
        : '';

    return `<div class="vault-grid">${cards}</div>${loadMore}`;
  }

  function renderTableView(list) {
    const visible = list.slice(0, Math.max(state.pageSize, 80));
    const rows = visible
      .map(({ item }) => {
        const src = getThumbSrc(item);
        const thumb =
          !item.isBlankThumb && src && item.mediaType !== 'pdf'
            ? `<img class="tbl-thumb" src="${esc(src)}" alt="" data-open="${esc(item.uid)}" loading="lazy">`
            : `<div class="tbl-thumb" data-open="${esc(item.uid)}">${item.mediaType === 'pdf' ? ICONS.file : ICONS.film}</div>`;
        const pitchActive = isInPitch(item.uid);

        return `
          <tr>
            <td>${thumb}</td>
            <td>
              <div class="tbl-title" data-open="${esc(item.uid)}">${esc(item.title)}</div>
              <div class="tbl-sub">${esc(item.filename || item.albumName)}</div>
            </td>
            <td><span class="ui-badge ui-badge-secondary">${esc(item.uniqueCategory)}</span></td>
            <td style="color:var(--muted-foreground)">${esc(item.industryGroup)}</td>
            <td style="font-family:var(--font-mono);font-size:12px;color:var(--muted-foreground)">${esc(item.duration || '—')}</td>
            <td style="font-family:var(--font-mono);font-weight:500">${esc(item.rate)}</td>
            <td>
              <div style="display:flex;gap:4px;justify-content:flex-end">
                <button class="ui-btn ui-btn-ghost ui-btn-icon" data-copy="${esc(item.directUrl)}" title="Copy link">${ICONS.copy}</button>
                <button class="ui-btn ${pitchActive ? 'ui-btn-primary' : 'ui-btn-outline'} ui-btn-sm" data-pitch="${esc(item.uid)}">${pitchActive ? 'Added' : '+ Pitch'}</button>
              </div>
            </td>
          </tr>`;
      })
      .join('');

    const loadMore =
      list.length > visible.length
        ? `<div class="load-more-wrap"><button class="ui-btn ui-btn-outline" id="loadMoreBtn">Show more (${list.length - visible.length})</button></div>`
        : '';

    return `
      <div class="ui-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th style="width:68px"></th>
              <th>Asset</th>
              <th>Unique Category</th>
              <th>Industry</th>
              <th>Length</th>
              <th>Rate</th>
              <th style="text-align:right">Actions</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>${loadMore}`;
  }

  function renderAlbumsView() {
    const cards = rawData.albums
      .map((alb, idx) => {
        const count = allItems.filter((i) => i.albumId === alb.id).length;
        return `
          <div class="album-card" style="--i:${Math.min(idx, 14)}" data-jump-album="${alb.id}">
            <div class="album-top">
              <div>
                <div class="album-title">${esc(alb.category)}</div>
                <div class="album-sub">${esc(alb.discipline)}</div>
              </div>
              <span class="card-rate">${esc(alb.rate)}</span>
            </div>
            <div class="album-foot">
              <span>${count} items${alb.unit ? ` · ${esc(alb.unit)}` : ''}</span>
              <a class="ui-btn ui-btn-ghost ui-btn-sm" href="${esc(alb.shortUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="height:26px;padding:0 8px">
                Album ${ICONS.arrowUpRight}
              </a>
            </div>
          </div>`;
      })
      .join('');
    return `<div class="albums-grid">${cards}</div>`;
  }

  function renderMain() {
    const { intent, list } = getFilteredResults();
    renderIntentBar(intent.chips || []);

    const filterCount = getActiveFilterCount();
    const fBadge = $('filterCountBadge');
    fBadge.textContent = filterCount;
    fBadge.classList.toggle('visible', filterCount > 0);

    const hasAnyFilter = state.query.trim().length > 0 || filterCount > 0 || state.mediaTab !== 'all';
    $('resetFiltersBtn').style.display = hasAnyFilter ? 'inline-flex' : 'none';

    if (state.viewMode === 'albums') {
      $('resultsSummary').innerHTML = `<strong>${rawData.albums.length}</strong> source albums`;
    } else if (state.query.trim()) {
      $('resultsSummary').innerHTML = `<strong>${list.length}</strong> results for "${esc(state.query.trim())}"`;
    } else {
      $('resultsSummary').innerHTML = `<strong>${list.length}</strong> of ${allItems.length} assets`;
    }

    const container = $('vaultContent');
    if (state.viewMode === 'albums') {
      container.innerHTML = renderAlbumsView();
      return;
    }

    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No matching assets</h3>
          <p>Try a broader description or clear your active filters.</p>
          <button class="ui-btn ui-btn-outline ui-btn-sm" id="emptyResetBtn">Reset filters</button>
        </div>`;
      return;
    }

    container.innerHTML = state.viewMode === 'table' ? renderTableView(list) : renderGridView(list);
  }

  // ShadCN Dialog: Asset Inspector
  function openModal(uid) {
    const item = allItems.find((i) => i.uid === uid);
    if (!item) return;
    state.activeModalUid = uid;

    const src = getThumbSrc(item);
    const showSlate = item.mediaType === 'pdf' || item.isBlankThumb || !src;

    $('modalUniqueCat').textContent = item.uniqueCategory;
    $('modalTitle').textContent = item.title;
    $('modalSummary').textContent = item.visualSummary;

    $('modalMediaBox').innerHTML = showSlate
      ? `<div class="slate-poster" style="padding:24px">
           <div class="slate-top">
             <div class="slate-icon">${item.mediaType === 'pdf' ? ICONS.file : ICONS.film}</div>
             <span class="slate-kind">${item.mediaType === 'pdf' ? 'Storyboard PDF' : 'Video Slate'}</span>
           </div>
           <div>
             <div class="slate-title" style="font-size:15px">${esc(item.title)}</div>
             <div class="slate-sub">${esc(item.filename || item.albumName)}</div>
           </div>
         </div>`
      : `<img src="${esc(src)}" alt="${esc(item.title)}" data-remote="${esc(item.thumbRemote || '')}" onerror="if(this.dataset.remote&&this.src!==this.dataset.remote)this.src=this.dataset.remote">`;

    $('modalWatchBtn').href = item.directUrl;
    $('modalWatchBtn').querySelector('span').textContent =
      item.mediaType === 'video' ? 'Watch video' : item.mediaType === 'pdf' ? 'Open storyboard' : 'Open original';

    const specs = [
      ['Album', item.albumName, false],
      ['Industry', item.industry, false],
      ['Style', item.style, false],
      item.duration ? ['Duration', item.duration, true] : null,
      item.orientation ? ['Format', item.orientation, false] : null,
      item.dimensions ? ['Resolution', item.dimensions, true] : null,
      item.filename ? ['Filename', item.filename, true] : null
    ].filter(Boolean);

    $('modalSpecs').innerHTML = specs
      .map(([k, v, isMono]) => `<dt>${esc(k)}</dt><dd class="${isMono ? 'mono' : ''}">${esc(v)}</dd>`)
      .join('');

    $('modalRateDisplay').textContent = formatUnitLabel(item);
    const defaultQty = item.durationSec ? Math.max(0.5, Math.round((item.durationSec / 60) * 2) / 2) : 1;
    $('quoteQty').value = defaultQty;
    updateModalQuote(item);

    $('editUniqueCat').value = item.uniqueCategory || '';
    $('editKeywords').value = item.vagueSearchTerms || '';
    $('editNotes').value = item.userNotes || '';
    $('editDisclosure').open = false;

    syncModalActionButtons(uid);

    const similars = window.VaultSearchEngine.findSimilar(searchIndex, uid, 6);
    $('similarGrid').innerHTML = similars
      .map((s) => {
        const sSrc = getThumbSrc(s);
        const media =
          !s.isBlankThumb && sSrc && s.mediaType !== 'pdf'
            ? `<img src="${esc(sSrc)}" alt="${esc(s.title)}" loading="lazy">`
            : `<div class="sim-placeholder">${s.mediaType === 'pdf' ? ICONS.file : ICONS.film}</div>`;
        return `
          <div class="sim-card" data-open="${esc(s.uid)}">
            ${media}
            <div class="sim-title">${esc(s.title)}</div>
          </div>`;
      })
      .join('');

    const overlay = $('inspectorModal');
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function syncModalActionButtons(uid) {
    const isFav = state.favorites.has(uid);
    const favBtn = $('modalFavBtn');
    favBtn.innerHTML = isFav ? ICONS.bookmarkFill : ICONS.bookmark;
    favBtn.className = `ui-btn ${isFav ? 'ui-btn-primary' : 'ui-btn-outline'} ui-btn-icon`;

    const pitched = isInPitch(uid);
    const pitchBtn = $('modalPitchBtn');
    pitchBtn.textContent = pitched ? 'Added to pitch' : '+ Pitch';
    pitchBtn.className = `ui-btn ${pitched ? 'ui-btn-secondary' : 'ui-btn-outline'}`;
  }

  function updateModalQuote(item) {
    const qty = parseFloat($('quoteQty').value) || 0;
    const total = Math.round(qty * (item.rateNum || 0));
    $('quoteTotal').textContent = `$${total.toLocaleString()}`;
  }

  function closeModal() {
    const overlay = $('inspectorModal');
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    state.activeModalUid = null;
    if (!$('pitchDrawer').classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  // ShadCN Sheet: Pitch Shortlist
  function openPitchSheet() {
    renderPitchDrawer();
    $('pitchOverlay').classList.add('open');
    $('pitchDrawer').classList.add('open');
    $('pitchDrawer').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closePitchSheet() {
    $('pitchOverlay').classList.remove('open');
    $('pitchDrawer').classList.remove('open');
    $('pitchDrawer').setAttribute('aria-hidden', 'true');
    if (!$('inspectorModal').classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  function computePitchTotal() {
    let total = 0;
    for (const entry of state.pitch) {
      const item = allItems.find((i) => i.uid === entry.uid);
      if (item) total += Math.round((entry.qty || 0) * (item.rateNum || 0));
    }
    $('pitchTotalEst').textContent = `$${total.toLocaleString()}`;
  }

  function renderPitchDrawer() {
    const body = $('pitchDrawerBody');
    if (state.pitch.length === 0) {
      body.innerHTML = `
        <div class="empty-state" style="padding:40px 16px;margin-top:12px">
          <h3>No samples selected</h3>
          <p>Hover any card and click + to add samples to a client pitch.</p>
        </div>`;
      $('pitchTotalEst').textContent = '$0';
      return;
    }

    body.innerHTML = state.pitch
      .map((entry) => {
        const item = allItems.find((i) => i.uid === entry.uid);
        if (!item) return '';
        const src = getThumbSrc(item);
        const thumb =
          !item.isBlankThumb && src && item.mediaType !== 'pdf'
            ? `<img class="pitch-thumb" src="${esc(src)}" alt="">`
            : `<div class="pitch-thumb">${item.mediaType === 'pdf' ? ICONS.file : ICONS.film}</div>`;

        return `
          <div class="pitch-item">
            ${thumb}
            <div class="pitch-info">
              <div class="pitch-title">${esc(item.title)}</div>
              <div class="pitch-sub">${esc(item.uniqueCategory)} · ${esc(item.rate)}</div>
            </div>
            <input type="number" class="ui-input pitch-qty" min="0.5" step="0.5" value="${entry.qty || 1}" data-pitch-qty="${esc(item.uid)}" aria-label="Units or minutes">
            <button class="ui-btn ui-btn-ghost ui-btn-icon" data-remove-pitch="${esc(item.uid)}" aria-label="Remove" style="width:28px;height:28px">${ICONS.x}</button>
          </div>`;
      })
      .join('');

    computePitchTotal();
  }

  function buildPitchMessage(includeRates) {
    const lines = ['Hi! Here are the curated portfolio samples for your project:', ''];
    state.pitch.forEach((entry, idx) => {
      const item = allItems.find((i) => i.uid === entry.uid);
      if (!item) return;
      const dur = item.duration ? ` (${item.duration})` : '';
      const rate = includeRates ? ` — ${formatUnitLabel(item)}` : '';
      lines.push(`${idx + 1}. ${item.title}${dur} · ${item.uniqueCategory}${rate}`);
      lines.push(`   ${item.directUrl}`);
      lines.push('');
    });
    if (includeRates) {
      lines.push(`Estimated Total: ${$('pitchTotalEst').textContent}`);
    }
    return lines.join('\n');
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(successMsg);
  }

  function togglePitch(uid) {
    const idx = state.pitch.findIndex((p) => p.uid === uid);
    if (idx >= 0) {
      state.pitch.splice(idx, 1);
      showToast('Removed from pitch');
    } else {
      state.pitch.push({ uid, qty: 1 });
      showToast('Added to pitch');
    }
    saveState();
    updateCounters(idx < 0);
    if ($('pitchDrawer').classList.contains('open')) renderPitchDrawer();
    renderMain();
    if (state.activeModalUid === uid) syncModalActionButtons(uid);
  }

  function toggleFav(uid) {
    if (state.favorites.has(uid)) {
      state.favorites.delete(uid);
      showToast('Removed from saved');
    } else {
      state.favorites.add(uid);
      showToast('Saved');
    }
    saveState();
    updateCounters();
    renderMain();
    if (state.activeModalUid === uid) syncModalActionButtons(uid);
  }

  function bindEvents() {
    const searchInput = $('searchInput');
    const clearBtn = $('clearSearchBtn');
    const searchKbd = $('searchKbd');

    let debounceTimer = null;
    searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      const hasVal = state.query.length > 0;
      clearBtn.classList.toggle('visible', hasVal);
      searchKbd.style.display = hasVal ? 'none' : 'inline-flex';
      state.pageSize = 48;
      if (state.viewMode === 'albums' && state.query.trim()) {
        state.viewMode = 'grid';
        syncViewTabs();
      }
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(renderMain, 75);
    });

    clearBtn.addEventListener('click', () => {
      state.query = '';
      searchInput.value = '';
      clearBtn.classList.remove('visible');
      searchKbd.style.display = 'inline-flex';
      renderMain();
      searchInput.focus();
    });

    // Global keyboard shortcuts: '/' or Cmd/Ctrl+K focuses search, Esc closes dialogs
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape') {
        if ($('inspectorModal').classList.contains('open')) closeModal();
        else if ($('pitchDrawer').classList.contains('open')) closePitchSheet();
      }
    });

    $('themeToggleBtn').addEventListener('click', toggleTheme);
    $('brandHome').addEventListener('click', resetAllFilters);

    // Quick suggestion chips
    $('intentRow').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-q]');
      if (!btn) return;
      state.query = btn.dataset.q;
      searchInput.value = state.query;
      clearBtn.classList.add('visible');
      searchKbd.style.display = 'none';
      if (state.viewMode === 'albums') {
        state.viewMode = 'grid';
        syncViewTabs();
      }
      renderMain();
    });

    // Animated media tabs
    $('mediaTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-media]');
      if (!btn) return;
      state.mediaTab = btn.dataset.media;
      state.pageSize = 48;
      document.querySelectorAll('#mediaTabs .ui-tab').forEach((b) => b.classList.toggle('active', b === btn));
      updateTabIndicator();
      if (state.viewMode === 'albums') {
        state.viewMode = 'grid';
        syncViewTabs();
      }
      renderMain();
    });
    window.addEventListener('resize', updateTabIndicator);

    // View mode tabs
    function syncViewTabs() {
      document.querySelectorAll('#viewTabs .ui-tab').forEach((b) => b.classList.toggle('active', b.dataset.view === state.viewMode));
    }
    $('viewTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      state.viewMode = btn.dataset.view;
      syncViewTabs();
      renderMain();
    });

    // Smooth collapsible filter drawer
    $('filterToggleBtn').addEventListener('click', () => {
      state.filtersOpen = !state.filtersOpen;
      $('filterPanel').classList.toggle('open', state.filtersOpen);
      $('filterPanel').setAttribute('aria-hidden', String(!state.filtersOpen));
      $('filterToggleBtn').setAttribute('aria-expanded', String(state.filtersOpen));
    });

    $('albumSelect').addEventListener('change', (e) => {
      state.albumId = e.target.value;
      state.pageSize = 48;
      if (state.viewMode === 'albums' && state.albumId !== 'all') {
        state.viewMode = 'grid';
        syncViewTabs();
      }
      renderMain();
    });
    $('industrySelect').addEventListener('change', (e) => {
      state.industryGroup = e.target.value;
      state.pageSize = 48;
      renderMain();
    });
    $('orientationSelect').addEventListener('change', (e) => {
      state.orientation = e.target.value;
      state.pageSize = 48;
      renderMain();
    });
    $('budgetSelect').addEventListener('change', (e) => {
      state.budget = e.target.value;
      state.pageSize = 48;
      renderMain();
    });
    $('sortSelect').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderMain();
    });

    function resetAllFilters() {
      state.query = '';
      state.mediaTab = 'all';
      state.viewMode = 'grid';
      state.albumId = 'all';
      state.industryGroup = 'all';
      state.orientation = 'all';
      state.budget = 'all';
      state.sortBy = 'relevance';
      state.pageSize = 48;

      searchInput.value = '';
      clearBtn.classList.remove('visible');
      searchKbd.style.display = 'inline-flex';
      $('albumSelect').value = 'all';
      $('industrySelect').value = 'all';
      $('orientationSelect').value = 'all';
      $('budgetSelect').value = 'all';
      $('sortSelect').value = 'relevance';

      document.querySelectorAll('#mediaTabs .ui-tab').forEach((b) => b.classList.toggle('active', b.dataset.media === 'all'));
      syncViewTabs();
      updateTabIndicator();
      renderMain();
    }

    $('resetFiltersBtn').addEventListener('click', resetAllFilters);

    // Main content delegated clicks
    $('vaultContent').addEventListener('click', (e) => {
      if (e.target.id === 'loadMoreBtn') {
        state.pageSize += 48;
        renderMain();
        return;
      }
      if (e.target.id === 'emptyResetBtn') {
        resetAllFilters();
        return;
      }
      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        e.stopPropagation();
        copyText(copyBtn.dataset.copy, 'Link copied');
        return;
      }
      const pitchBtn = e.target.closest('[data-pitch]');
      if (pitchBtn) {
        e.stopPropagation();
        togglePitch(pitchBtn.dataset.pitch);
        return;
      }
      const favBtn = e.target.closest('[data-fav]');
      if (favBtn) {
        e.stopPropagation();
        toggleFav(favBtn.dataset.fav);
        return;
      }
      const jumpAlb = e.target.closest('[data-jump-album]');
      if (jumpAlb) {
        state.albumId = jumpAlb.dataset.jumpAlbum;
        $('albumSelect').value = state.albumId;
        state.viewMode = 'grid';
        syncViewTabs();
        renderMain();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const opener = e.target.closest('[data-open]');
      if (opener) {
        openModal(opener.dataset.open);
      }
    });

    // Inspector Dialog events
    $('closeModalBtn').addEventListener('click', closeModal);
    $('inspectorModal').addEventListener('click', (e) => {
      if (e.target.id === 'inspectorModal') closeModal();
      const sim = e.target.closest('[data-open]');
      if (sim && e.target.closest('#similarGrid')) openModal(sim.dataset.open);
    });
    $('modalCopyBtn').addEventListener('click', () => {
      const item = allItems.find((i) => i.uid === state.activeModalUid);
      if (item) copyText(item.directUrl, 'Link copied');
    });
    $('modalFavBtn').addEventListener('click', () => {
      if (state.activeModalUid) toggleFav(state.activeModalUid);
    });
    $('modalPitchBtn').addEventListener('click', () => {
      if (state.activeModalUid) togglePitch(state.activeModalUid);
    });
    $('quoteQty').addEventListener('input', () => {
      const item = allItems.find((i) => i.uid === state.activeModalUid);
      if (item) updateModalQuote(item);
    });
    $('saveEditsBtn').addEventListener('click', () => {
      const uid = state.activeModalUid;
      if (!uid) return;
      const item = allItems.find((i) => i.uid === uid);
      if (!item) return;
      const newCat = $('editUniqueCat').value.trim() || item.uniqueCategory;
      const newKw = $('editKeywords').value.trim();
      const newNotes = $('editNotes').value.trim();
      item.uniqueCategory = newCat;
      item.vagueSearchTerms = newKw;
      item.userNotes = newNotes;
      userEdits[uid] = { uniqueCategory: newCat, vagueSearchTerms: newKw, userNotes: newNotes };
      saveState();
      searchIndex = window.VaultSearchEngine.buildSearchIndex(allItems);
      $('modalUniqueCat').textContent = newCat;
      showToast('Changes saved');
      renderMain();
    });

    // Pitch Sheet events
    $('lockVaultBtn').addEventListener('click', lockVault);
    $('openPitchBtn').addEventListener('click', openPitchSheet);
    $('closePitchBtn').addEventListener('click', closePitchSheet);
    $('pitchOverlay').addEventListener('click', closePitchSheet);
    $('pitchDrawerBody').addEventListener('click', (e) => {
      const rem = e.target.closest('[data-remove-pitch]');
      if (rem) togglePitch(rem.dataset.removePitch);
    });
    $('pitchDrawerBody').addEventListener('input', (e) => {
      const inp = e.target.closest('[data-pitch-qty]');
      if (!inp) return;
      const p = state.pitch.find((x) => x.uid === inp.dataset.pitchQty);
      if (p) {
        const val = parseFloat(inp.value);
        p.qty = Number.isFinite(val) && val > 0 ? val : 0;
        saveState();
        computePitchTotal();
      }
    });
    $('copyPitchLinksBtn').addEventListener('click', () => {
      if (!state.pitch.length) return showToast('Shortlist is empty');
      copyText(buildPitchMessage(false), 'Pitch links copied');
    });
    $('copyPitchQuoteBtn').addEventListener('click', () => {
      if (!state.pitch.length) return showToast('Shortlist is empty');
      copyText(buildPitchMessage(true), 'Pitch with rates copied');
    });
    $('clearPitchBtn').addEventListener('click', () => {
      state.pitch = [];
      saveState();
      updateCounters();
      renderPitchDrawer();
      renderMain();
      showToast('Shortlist cleared');
    });
  }

  // ============================================================================
  // AES-256-CBC + HMAC-SHA256 + GZIP Web Crypto Vault Unlock & InputOTP Gate
  // ============================================================================

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function decryptVaultPayload(pin, enc) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Secure context required (HTTPS or localhost)');
    }
    const salt = b64ToBytes(enc.salt);
    const iv = b64ToBytes(enc.iv);
    const mac = b64ToBytes(enc.mac);
    const ct = b64ToBytes(enc.ct);

    const encPin = new TextEncoder().encode(pin);
    const baseKey = await crypto.subtle.importKey('raw', encPin, 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: enc.iter || 120000 },
      baseKey,
      512
    );
    const keyBytes = new Uint8Array(bits);
    const encKeyRaw = keyBytes.slice(0, 32);
    const macKeyRaw = keyBytes.slice(32, 64);

    // Encrypt-then-MAC verification over (salt || iv || ct)
    const macInput = new Uint8Array(salt.length + iv.length + ct.length);
    macInput.set(salt, 0);
    macInput.set(iv, salt.length);
    macInput.set(ct, salt.length + iv.length);

    const hmacKey = await crypto.subtle.importKey(
      'raw',
      macKeyRaw,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const valid = await crypto.subtle.verify('HMAC', hmacKey, mac, macInput);
    if (!valid) throw new Error('Incorrect PIN');

    const aesKey = await crypto.subtle.importKey('raw', encKeyRaw, { name: 'AES-CBC' }, false, ['decrypt']);
    const decryptedBuf = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, aesKey, ct);

    const gunzipStream = new Blob([decryptedBuf]).stream().pipeThrough(new DecompressionStream('gzip'));
    const jsonText = await new Response(gunzipStream).text();
    return JSON.parse(jsonText);
  }

  function hydrateAndLaunch(data) {
    rawData = data;
    allItems = rawData.items.map((it) => {
      const patch = userEdits[it.uid];
      return patch ? { ...it, ...patch } : it;
    });
    searchIndex = window.VaultSearchEngine.buildSearchIndex(allItems);

    $('appShell').classList.remove('locked');
    $('lockGate').classList.add('unlocked');

    if (!appInitialized) {
      initControls();
      bindEvents();
      appInitialized = true;
    } else {
      initControls();
    }
    renderMain();
    requestAnimationFrame(updateTabIndicator);
  }

  function lockVault() {
    localStorage.removeItem(STORAGE_KEYS.PIN_LOCAL);
    sessionStorage.removeItem(STORAGE_KEYS.PIN_SESSION);
    closeModal();
    closePitchSheet();

    // Clear decrypted data from memory
    rawData = null;
    allItems = [];
    searchIndex = [];
    $('vaultContent').innerHTML = '';
    $('appShell').classList.add('locked');

    const gate = $('lockGate');
    gate.classList.remove('unlocked');
    resetOtpInputs(true);
    setLockFeedback('');
  }

  function setLockFeedback(msg, isError = false) {
    const el = $('lockFeedback');
    el.textContent = msg;
    el.classList.toggle('is-error', isError);
  }

  function resetOtpInputs(focusFirst = false) {
    const slots = document.querySelectorAll('#otpGroup .otp-slot');
    slots.forEach((s) => {
      s.value = '';
      s.classList.remove('filled', 'error');
    });
    const pass = $('passcodeInput');
    if (pass) pass.value = '';
    if (focusFirst) {
      if (slots.length) slots[0].focus();
      else if (pass) pass.focus();
    }
  }

  function triggerLockError(message) {
    const card = $('lockCard');
    const slots = document.querySelectorAll('#otpGroup .otp-slot');
    slots.forEach((s) => s.classList.add('error'));
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
    setLockFeedback(message || 'Incorrect PIN', true);
    setTimeout(() => {
      resetOtpInputs(true);
    }, 420);
  }

  async function initLockGate() {
    const enc = window.PORTFOLIO_VAULT_ENCRYPTED;
    if (!enc) {
      if (window.PORTFOLIO_VAULT_DATA) hydrateAndLaunch(window.PORTFOLIO_VAULT_DATA);
      return;
    }

    const pinLen = enc.pinLength || 0;
    const otpGroup = $('otpGroup');
    const passWrap = $('passcodeWrap');
    let busy = false;

    async function attemptUnlock(pin, persistPreference = true) {
      if (busy || !pin) return;
      busy = true;
      setLockFeedback('Unlocking...', false);
      try {
        const data = await decryptVaultPayload(pin, enc);
        if (persistPreference) {
          if ($('rememberDevice').checked) {
            localStorage.setItem(STORAGE_KEYS.PIN_LOCAL, pin);
            sessionStorage.removeItem(STORAGE_KEYS.PIN_SESSION);
          } else {
            sessionStorage.setItem(STORAGE_KEYS.PIN_SESSION, pin);
            localStorage.removeItem(STORAGE_KEYS.PIN_LOCAL);
          }
        }
        setLockFeedback('');
        hydrateAndLaunch(data);
      } catch (err) {
        triggerLockError(err && err.message === 'Incorrect PIN' ? 'Incorrect PIN' : 'Could not unlock vault');
      } finally {
        busy = false;
      }
    }

    if (pinLen >= 4 && pinLen <= 8) {
      $('lockDesc').textContent = `Enter ${pinLen}-digit team PIN to unlock`;
      otpGroup.innerHTML = Array.from({ length: pinLen }, (_, i) =>
        `<input class="otp-slot" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" autocomplete="one-time-code" aria-label="PIN digit ${i + 1}" data-otp-idx="${i}">`
      ).join('');
      const slots = Array.from(otpGroup.querySelectorAll('.otp-slot'));

      const readOtp = () => slots.map((s) => s.value).join('');

      slots.forEach((slot, idx) => {
        slot.addEventListener('input', (e) => {
          const digits = (e.target.value || '').replace(/\D/g, '');
          if (!digits) {
            slot.value = '';
            slot.classList.remove('filled');
            return;
          }
          // Handle multi-digit paste or fast autofill
          if (digits.length > 1) {
            for (let k = 0; k < digits.length && idx + k < slots.length; k++) {
              slots[idx + k].value = digits[k];
              slots[idx + k].classList.add('filled');
              slots[idx + k].classList.remove('error');
            }
            const nextIdx = Math.min(idx + digits.length, slots.length - 1);
            slots[nextIdx].focus();
          } else {
            slot.value = digits[0];
            slot.classList.add('filled');
            slot.classList.remove('error');
            if (idx < slots.length - 1) slots[idx + 1].focus();
          }
          const code = readOtp();
          if (code.length === pinLen) attemptUnlock(code, true);
        });

        slot.addEventListener('keydown', (e) => {
          if (e.key === 'Backspace') {
            if (slot.value) {
              slot.value = '';
              slot.classList.remove('filled', 'error');
            } else if (idx > 0) {
              slots[idx - 1].value = '';
              slots[idx - 1].classList.remove('filled', 'error');
              slots[idx - 1].focus();
            }
            setLockFeedback('');
            e.preventDefault();
          } else if (e.key === 'ArrowLeft' && idx > 0) {
            slots[idx - 1].focus();
            e.preventDefault();
          } else if (e.key === 'ArrowRight' && idx < slots.length - 1) {
            slots[idx + 1].focus();
            e.preventDefault();
          }
        });

        slot.addEventListener('paste', (e) => {
          e.preventDefault();
          const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, pinLen);
          if (!pasted) return;
          for (let k = 0; k < pasted.length; k++) {
            slots[k].value = pasted[k];
            slots[k].classList.add('filled');
            slots[k].classList.remove('error');
          }
          slots[Math.min(pasted.length, pinLen - 1)].focus();
          if (pasted.length === pinLen) attemptUnlock(pasted, true);
        });
      });

      // Auto-unlock if previously remembered on this device/tab
      const savedPin = localStorage.getItem(STORAGE_KEYS.PIN_LOCAL) || sessionStorage.getItem(STORAGE_KEYS.PIN_SESSION);
      if (savedPin) {
        try {
          const data = await decryptVaultPayload(savedPin, enc);
          hydrateAndLaunch(data);
          return;
        } catch {
          localStorage.removeItem(STORAGE_KEYS.PIN_LOCAL);
          sessionStorage.removeItem(STORAGE_KEYS.PIN_SESSION);
        }
      }
      slots[0].focus();
    } else {
      otpGroup.style.display = 'none';
      passWrap.style.display = 'flex';
      $('lockDesc').textContent = 'Enter team passcode to unlock';
      $('lockForm').addEventListener('submit', (e) => {
        e.preventDefault();
        attemptUnlock($('passcodeInput').value, true);
      });
      const savedPin = localStorage.getItem(STORAGE_KEYS.PIN_LOCAL) || sessionStorage.getItem(STORAGE_KEYS.PIN_SESSION);
      if (savedPin) {
        try {
          const data = await decryptVaultPayload(savedPin, enc);
          hydrateAndLaunch(data);
          return;
        } catch {
          localStorage.removeItem(STORAGE_KEYS.PIN_LOCAL);
          sessionStorage.removeItem(STORAGE_KEYS.PIN_SESSION);
        }
      }
      $('passcodeInput').focus();
    }
  }

  initTheme();
  initLockGate();
})();
