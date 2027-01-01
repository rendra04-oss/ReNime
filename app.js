(function () {
  'use strict';
  const CFG = window.RENIME_CONFIG || {};
  const LS = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('rn_' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('rn_' + k, JSON.stringify(v)); } catch {} }
  };

  const state = {
    page: 1,
    isSearch: false,
    query: '',
    animeList: [],
    currentAnime: null,
    currentEp: null,
    history: LS.get('history', []),
    subs: LS.get('subs', []),
    profile: LS.get('profile', { name: 'Wibu ReNime', quality: '1080p' }),
    subFilter: 'all',
    histMode: 'single',
  };

  const $ = (id) => document.getElementById(id);

  // ---------- Splash Video ----------
  window.closeSplash = function () {
    const sp = $('splash');
    if (!sp || sp.classList.contains('hide')) return;
    sp.classList.add('hide');
    setTimeout(() => { sp.style.display = 'none'; }, 380);
  };
  const sv = $('splash-vid');
  if (sv) {
    sv.addEventListener('ended', closeSplash);
    sv.addEventListener('error', closeSplash);
    setTimeout(closeSplash, 4800);
  }

  // ---------- GitStream API ----------
  async function api(action, params = {}) {
    if (!CFG.apiKey || CFG.apiKey.includes('GANTI_DENGAN')) {
      throw new Error('Isi API key GitStream kamu di file config.js dulu ya.');
    }
    const qs = new URLSearchParams({ action, ...params }).toString();
    const res = await fetch(`${CFG.baseUrl}?${qs}`, { headers: { 'x-api-key': CFG.apiKey } });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Gagal memuat API');
    return json;
  }

  function setStatus(msg) {
    const el = $('home-status');
    el.hidden = !msg;
    el.textContent = msg || '';
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, (m) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  // ---------- Tabs ----------
  window.switchTab = function (tab) {
    document.querySelectorAll('.page').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + tab));
    document.querySelectorAll('#bnav .nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    $('app').scrollTop = 0;
    if (tab === 'history') renderHistory();
    if (tab === 'subscribed') renderSubscribed();
    if (tab === 'schedule') renderSchedule();
    if (tab === 'timeline') renderTimeline();
  };

  // ---------- Modals ----------
  window.openModal = (id) => { $(id).hidden = false; if (id === 'modal-settings') loadSettingsUI(); };
  window.closeModal = (id) => { $(id).hidden = true; };

  // ---------- Minigame RaDelWish MANIA ----------
  let gameLoaded = false;
  window.openMinigame = function () {
    $('modal-game').hidden = false;
    if (!gameLoaded) {
      $('game-frame').src = CFG.minigameUrl;
      gameLoaded = true;
    }
  };
  window.reloadMinigame = function () {
    $('game-frame').src = CFG.minigameUrl + '?t=' + Date.now();
    gameLoaded = true;
  };
  window.closeMinigame = function () {
    $('modal-game').hidden = true;
  };

  // ---------- Render Posters ----------
  function posterHTML(a) {
    const img = a.coverImage || 'assets/icon-512.png';
    return `<div class="pcard" data-slug="${esc(a.slug)}">
      <div class="pthumb">
        <img src="${esc(img)}" loading="lazy" alt="${esc(a.title)}" onerror="this.src='assets/icon-512.png'" />
        <span class="tag-new">New</span>
        ${a.rating ? `<span class="tag-rate">★ ${esc(a.rating)}</span>` : ''}
        <span class="tag-ep">${esc(a.episode || a.type || 'TV')}</span>
      </div>
      <h4>${esc(a.title)}</h4>
      <small>${esc(a.status || 'Update')}</small>
    </div>`;
  }

  function bindCards(container, list) {
    container.querySelectorAll('.pcard').forEach((el) => {
      el.onclick = () => {
        const a = list.find((x) => x.slug === el.dataset.slug);
        if (a) openAnime(a);
      };
    });
  }

  function renderGrid(items, append = false) {
    const grid = $('anime-grid');
    if (!append) { state.animeList = items.slice(); grid.innerHTML = ''; }
    else state.animeList = state.animeList.concat(items);
    if (!state.animeList.length) { setStatus('Tidak ada anime ditemukan.'); return; }
    setStatus('');
    grid.insertAdjacentHTML('beforeend', items.map(posterHTML).join(''));
    bindCards(grid, state.animeList);
  }

  function renderRecent() {
    const row = $('recent-row');
    if (!state.history.length) {
      row.innerHTML = '<div class="muted" style="padding:8px 2px">Belum ada riwayat tontonan.</div>';
      return;
    }
    row.innerHTML = state.history.slice(0, 8).map((h) => `
      <div class="recent-item" data-slug="${esc(h.slug)}">
        <div class="recent-thumb">
          <img src="${esc(h.coverImage || 'assets/icon-512.png')}" alt="${esc(h.title)}" />
          <span class="recent-ep">Eps ${esc(h.epNum)}</span>
        </div>
        <b>${esc(h.title)}</b>
      </div>`).join('');
    row.querySelectorAll('.recent-item').forEach((el) => {
      el.onclick = () => {
        const h = state.history.find((x) => x.slug === el.dataset.slug);
        if (h) openAnime(h);
      };
    });
  }

  // ---------- Load Anime ----------
  async function loadLatest(page = 1, append = false) {
    state.isSearch = false; state.page = page;
    $('grid-title').textContent = 'New Update Anime';
    setStatus(append ? 'Memuat lainnya...' : 'Memuat anime terbaru...');
    try {
      const { data } = await api('latest', { page });
      renderGrid(data || [], append);
      $('load-more').hidden = (data || []).length < 8;
    } catch (e) {
      setStatus(e.message);
      $('load-more').hidden = true;
    }
  }

  window.doSearch = async function () {
    const q = $('search-input').value.trim();
    if (!q) { loadLatest(1, false); return; }
    state.isSearch = true; state.query = q; state.page = 1;
    $('grid-title').textContent = 'Hasil: ' + q;
    setStatus(`Mencari "${q}"...`);
    try {
      const { data } = await api('search', { q, page: 1 });
      renderGrid(data || [], false);
      $('load-more').hidden = (data || []).length < 8;
    } catch (e) {
      setStatus(e.message);
    }
  };

  window.loadMore = async function () {
    const next = state.page + 1;
    if (state.isSearch) {
      try {
        const { data } = await api('search', { q: state.query, page: next });
        state.page = next;
        renderGrid(data || [], true);
        $('load-more').hidden = (data || []).length < 8;
      } catch (e) { setStatus(e.message); }
    } else loadLatest(next, true);
  };

  $('search-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });

  // ---------- Player ----------
  async function openAnime(anime) {
    state.currentAnime = anime;
    $('modal-player').hidden = false;
    $('player-title').textContent = anime.title;
    $('player-box').innerHTML = '<div class="muted">Memuat daftar episode...</div>';
    $('ep-list').innerHTML = '';
    updateSubBtn();
    try {
      const { data: eps } = await api('episodes', { slug: anime.slug });
      const list = Array.isArray(eps) ? eps : [];
      $('ep-count').textContent = list.length + ' eps';
      const el = $('ep-list');
      [...list].reverse().forEach((ep) => {
        const b = document.createElement('button');
        b.className = 'ep-btn';
        b.textContent = 'Ep ' + ep.number;
        b.onclick = () => playEp(ep, b);
        el.appendChild(b);
      });
      if (list.length) playEp(list[0], el.lastElementChild);
      else $('player-box').innerHTML = '<div class="muted">Belum ada episode.</div>';
    } catch (e) {
      $('player-box').innerHTML = `<div class="muted">${esc(e.message)}</div>`;
    }
  }

  async function playEp(ep, btn) {
    document.querySelectorAll('.ep-btn').forEach((x) => x.classList.remove('active'));
    if (btn) btn.classList.add('active');
    state.currentEp = ep;
    $('player-box').innerHTML = '<div class="muted">⏳ Memuat video...</div>';
    try {
      const { data: video } = await api('video', { episodeUrl: ep.url });
      if (video.iframeUrl) {
        $('player-box').innerHTML = `<iframe src="${esc(video.iframeUrl)}" allowfullscreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
      } else if (video.videoUrl) {
        $('player-box').innerHTML = `<video src="${esc(video.videoUrl)}" controls autoplay></video>`;
      } else {
        $('player-box').innerHTML = '<div class="muted">Video tidak tersedia.</div>';
      }
      saveHistory(state.currentAnime, ep);
    } catch (e) {
      $('player-box').innerHTML = `<div class="muted">${esc(e.message)}</div>`;
    }
  }

  window.closePlayer = function () {
    $('player-box').innerHTML = '';
    $('modal-player').hidden = true;
    renderRecent();
  };

  function saveHistory(anime, ep) {
    if (!anime) return;
    state.history = state.history.filter((x) => x.slug !== anime.slug);
    state.history.unshift({
      slug: anime.slug, title: anime.title, coverImage: anime.coverImage,
      type: anime.type, status: anime.status, epNum: ep.number, at: Date.now()
    });
    if (state.history.length > 40) state.history.length = 40;
    LS.set('history', state.history);
  }

  // ---------- Subscribe ----------
  function updateSubBtn() {
    const a = state.currentAnime;
    const on = a && state.subs.some((x) => x.slug === a.slug);
    const b = $('btn-sub');
    b.classList.toggle('on', !!on);
    b.textContent = on ? '✓ Subscribed' : '+ Sub';
  }
  window.toggleSubscribe = function () {
    const a = state.currentAnime;
    if (!a) return;
    const i = state.subs.findIndex((x) => x.slug === a.slug);
    if (i >= 0) state.subs.splice(i, 1);
    else state.subs.unshift({ slug: a.slug, title: a.title, coverImage: a.coverImage, type: a.type, status: a.status });
    LS.set('subs', state.subs);
    updateSubBtn();
  };

  // ---------- Sub-pages ----------
  window.setSchedFilter = (f, b) => {
    document.querySelectorAll('#sched-seg button').forEach((x) => x.classList.toggle('on', x === b));
    renderSchedule(f);
  };
  function renderSchedule(filter = 'all') {
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const now = new Date();
    $('day-strip').innerHTML = days.map((d, i) => {
      const dt = new Date(now.getTime() + (i - now.getDay()) * 86400000);
      return `<div class="day-btn ${i === now.getDay() ? 'on' : ''}">${d}<b>${dt.getDate()}</b></div>`;
    }).join('');
    $('sched-day-title').textContent = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][now.getDay()];
    const src = filter === 'sub' ? state.subs : state.animeList.slice(0, 8);
    const list = $('schedule-list');
    if (!src.length) { list.innerHTML = '<div class="status-msg">Belum ada jadwal untuk filter ini.</div>'; return; }
    const hh = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    list.innerHTML = src.map((a, idx) => {
      const line = idx === 2 ? `<div class="now-line">${hh} <span class="now-pill">SEKARANG</span></div>` : '';
      return line + `<div class="tl-row" data-slug="${esc(a.slug)}">
        <div class="tl-time">${String((idx * 2 + 1) % 24).padStart(2,'0')}:00</div>
        <img src="${esc(a.coverImage || 'assets/icon-512.png')}" alt="" />
        <div><b style="font-size:13px">${esc(a.title)}</b><div class="muted">${esc(a.status || 'Update terbaru')}</div></div>
      </div>`;
    }).join('');
    list.querySelectorAll('.tl-row').forEach((el) => {
      el.onclick = () => { const a = src.find((x) => x.slug === el.dataset.slug); if (a) openAnime(a); };
    });
  }

  window.setHistMode = (m, b) => {
    state.histMode = m;
    document.querySelectorAll('#hist-seg button').forEach((x) => x.classList.toggle('on', x === b));
    renderHistory();
  };
  function renderHistory() {
    const hero = $('hist-hero'), list = $('history-list');
    if (!state.history.length) {
      hero.innerHTML = '';
      list.innerHTML = '<div class="status-msg">Belum ada riwayat tontonan.</div>';
      return;
    }
    const top = state.history[0];
    hero.innerHTML = state.histMode === 'single' ? `<div class="hist-hero" onclick="document.querySelector('#history-list .hist-item').click()">
      <img src="${esc(top.coverImage || 'assets/icon-512.png')}" alt="" />
      <div class="hist-hero-ov">
        <small>LANJUTKAN</small>
        <b>${esc(top.title)}</b>
        <small>Episode ${esc(top.epNum)}</small>
        <div class="hist-bar"><i style="width:65%"></i></div>
      </div>
    </div>` : '';
    list.innerHTML = state.history.map((h) => `
      <div class="hist-item" data-slug="${esc(h.slug)}">
        <img src="${esc(h.coverImage || 'assets/icon-512.png')}" alt="" />
        <div class="hist-info">
          <b>${esc(h.title)}</b>
          <span class="muted">Episode ${esc(h.epNum)}</span>
          <div class="hist-bar"><i style="width:45%"></i></div>
        </div>
      </div>`).join('');
    list.querySelectorAll('.hist-item').forEach((el) => {
      el.onclick = () => { const h = state.history.find((x) => x.slug === el.dataset.slug); if (h) openAnime(h); };
    });
  }

  window.setSubFilter = (f, b) => {
    state.subFilter = f;
    document.querySelectorAll('.chip-row .chip').forEach((x) => x.classList.toggle('on', x === b));
    renderSubscribed();
  };
  function renderSubscribed() {
    let items = state.subs.slice();
    if (state.subFilter !== 'all') items = items.filter((x) => (x.status || '').toLowerCase().includes(state.subFilter));
    $('sub-meta').textContent = state.subs.length + ' anime';
    const g = $('sub-grid');
    if (!items.length) { g.innerHTML = '<div class="status-msg" style="grid-column:1/-1">Belum ada anime yang di-subscribe.</div>'; return; }
    g.innerHTML = items.map(posterHTML).join('');
    bindCards(g, items);
  }

  function renderTimeline() {
    $('timeline-feed').innerHTML = `
      <div class="feed-card">
        <b>ReNime Official ✓</b>
        <p>Integrasi RaDelWish MANIA aktif! Pencet tombol <b>Minigame</b> di beranda buat langsung mancing.</p>
        <div class="feed-foot"><span>Siap disambung Firebase</span><span>♥ 128</span></div>
      </div>
      <div class="feed-card">
        <b>Info Update</b>
        <p>Tonton anime favoritmu, bookmark ke tab Subscribed, dan pantau rilis di tab Jadwal.</p>
        <div class="feed-foot"><span>1.0.0</span><span>♥ 64</span></div>
      </div>`;
  }

  // ---------- Settings ----------
  function loadSettingsUI() {
    $('set-name').value = state.profile.name || 'Wibu ReNime';
    $('set-q').value = state.profile.quality || '1080p';
  }
  window.saveSettings = function () {
    state.profile.name = ($('set-name').value || 'Wibu ReNime').trim().slice(0, 20);
    state.profile.quality = $('set-q').value;
    LS.set('profile', state.profile);
    $('pf-name').textContent = state.profile.name;
    $('tl-name').textContent = state.profile.name;
    closeModal('modal-settings');
  };

  // Init
  $('pf-name').textContent = state.profile.name;
  $('tl-name').textContent = state.profile.name;
  renderRecent();
  loadLatest(1, false);
})();
