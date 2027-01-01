(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const baca = (k, d) => { try { return JSON.parse(localStorage.getItem('rn_' + k)) ?? d; } catch { return d; } };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  document.head.insertAdjacentHTML('beforeend', `<style>
  .nav-btn .ni svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .tgl{margin:16px 2px 8px;font-size:13px;font-weight:900;border-left:4px solid #4fe3d6;padding-left:9px}
  .eps{display:flex;flex-wrap:wrap;gap:6px}.eps span{padding:4px 10px;border-radius:999px;background:var(--card2);font-size:11px}
  .muse{width:100%;padding:13px;margin-bottom:12px;border-radius:999px;border:1px solid var(--line);background:var(--card2);font-weight:900}
  #modal-muse iframe{width:100%;aspect-ratio:16/9;border:0}</style>`);

  // Ikon menu garis
  const ikon = { home: 'M3 11l9-8 9 8M5 10v10h14V10', schedule: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', history: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2', subscribed: 'M4 8h16v12H4zM7 5h10M10 11l5 3-5 3z' };
  Object.entries(ikon).forEach(([t, d]) => {
    const el = document.querySelector(`#bnav [data-tab="${t}"] .ni`);
    if (el) el.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  });

  // Catat semua episode yang diputar
  new MutationObserver(() => {
    const ep = document.querySelector('.ep-btn.active');
    if (!ep || $('modal-player').hidden || !$('player-box').querySelector('iframe,video')) return;
    const log = baca('eplog', {}), judul = $('player-title').textContent;
    log[judul] = [...new Set([ep.textContent, ...(log[judul] || [])])].slice(0, 30);
    try { localStorage.setItem('rn_eplog', JSON.stringify(log)); } catch {}
  }).observe($('player-box'), { childList: true });

  // Riwayat per tanggal, mode Single dan Multi
  let mode = 'single';
  function hias() {
    const data = baca('history', []), log = baca('eplog', {});
    let lalu = '';
    $('history-list').querySelectorAll('.tgl').forEach((x) => x.remove());
    $('history-list').querySelectorAll('.hist-item').forEach((el) => {
      const h = data.find((x) => x.slug === el.dataset.slug);
      if (!h) return;
      const t = new Date(h.at);
      const tgl = t.toDateString() === new Date().toDateString() ? 'Hari ini' : t.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      if (tgl !== lalu) el.insertAdjacentHTML('beforebegin', `<div class="tgl">${tgl}</div>`);
      lalu = tgl;
      if (mode === 'multi') el.querySelector('.hist-info').insertAdjacentHTML('beforeend', `<div class="eps">${(log[h.title] || ['Ep ' + h.epNum]).map((e) => `<span>${esc(e)}</span>`).join('')}</div>`);
    });
  }
  const modeAsli = window.setHistMode;
  window.setHistMode = (m, b) => { mode = m; modeAsli(m, b); hias(); };

  // Jadwal asli dari AniList (jam tayang Jepang, dalam waktu HP)
  let hari = new Date().getDay(), filter = 'all', urut = 0;
  async function jadwal() {
    const n = ++urut, now = new Date();
    const awal = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + hari);
    const akhir = new Date(awal.getFullYear(), awal.getMonth(), awal.getDate() + 1);
    const nama = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    $('day-strip').innerHTML = nama.map((d, i) => `<button class="day-btn ${i === hari ? 'on' : ''}" data-i="${i}">${d}<b>${new Date(awal.getFullYear(), awal.getMonth(), awal.getDate() - hari + i).getDate()}</b></button>`).join('');
    $('day-strip').querySelectorAll('button').forEach((b) => { b.onclick = () => { hari = +b.dataset.i; jadwal(); }; });
    $('sched-day-title').textContent = awal.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });
    $('sched-count').textContent = 'Jam tayang Jepang, sumber AniList';
    const list = $('schedule-list');
    list.innerHTML = '<div class="status-msg">Memuat jadwal...</div>';
    try {
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: 'query($a:Int,$b:Int){Page(perPage:50){airingSchedules(airingAt_greater:$a,airingAt_lesser:$b,sort:TIME){airingAt episode media{isAdult title{romaji english}coverImage{medium}}}}}', variables: { a: awal / 1000 - 1, b: akhir / 1000 } })
      });
      if (!res.ok) throw new Error();
      let items = (await res.json()).data.Page.airingSchedules.filter((x) => !x.media.isAdult);
      if (n !== urut) return;
      if (filter === 'sub') {
        const subs = baca('subs', []).map((s) => norm(s.title));
        items = items.filter((x) => [x.media.title.romaji, x.media.title.english].some((t) => t && subs.includes(norm(t))));
      }
      let sudah = false;
      list.innerHTML = items.map((x) => {
        const t = new Date(x.airingAt * 1000);
        let garis = '';
        if (!sudah && t > now && now >= awal) { sudah = true; garis = '<div class="now-line"><span class="now-pill">SEKARANG</span></div>'; }
        return garis + `<div class="tl-row"><div class="tl-time">${t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</div><img src="${esc(x.media.coverImage.medium)}" alt=""><div><b style="font-size:13px">${esc(x.media.title.romaji)}</b><div class="muted">Episode ${esc(x.episode)}</div></div></div>`;
      }).join('') || '<div class="status-msg">Tidak ada jadwal.</div>';
    } catch {
      if (n === urut) list.innerHTML = '<div class="status-msg">Jadwal gagal dimuat. Ketuk hari untuk mencoba lagi.</div>';
    }
  }
  window.setSchedFilter = (f, b) => {
    filter = f;
    document.querySelectorAll('#sched-seg button').forEach((x) => x.classList.toggle('on', x === b));
    jadwal();
  };
  const tabAsli = window.switchTab;
  window.switchTab = (tab) => { tabAsli(tab); if (tab === 'history') hias(); if (tab === 'schedule') jadwal(); };

  // Muse Indonesia lewat pemutar resmi YouTube
  document.querySelector('.search-row').insertAdjacentHTML('afterend', '<button class="muse" type="button">📺 Muse Indonesia (Resmi)</button>');
  document.body.insertAdjacentHTML('beforeend', '<div id="modal-muse" class="modal" hidden><div class="modal-head"><button class="back-btn">←</button><b>Muse Indonesia</b></div><iframe allowfullscreen allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="status-msg">Video terbaru dari channel resmi. Ketuk ikon daftar di pemutar untuk memilih.</p></div>');
  const muse = $('modal-muse'), bingkai = muse.querySelector('iframe');
  document.querySelector('.muse').onclick = () => { muse.hidden = false; bingkai.src = 'https://www.youtube.com/embed/videoseries?list=UUxxnxya_32jcKj4yN1_kD7A'; };
  muse.querySelector('.back-btn').onclick = () => { muse.hidden = true; bingkai.removeAttribute('src'); };
})();
