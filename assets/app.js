{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const store = {
    get(k, d) { try { const v = localStorage.getItem('hgk.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('hgk.' + k, JSON.stringify(v)); } catch {} }
  };

  let data = { config: {}, songs: [] };
  let cat = '';
  let mode = store.get('mode', 'letra');
  let fs = store.get('fs', 19);
  let shift = 0;
  let current = null;

  const spotifyId = (url) => {
    const m = String(url || '').match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(playlist|track|album)\/([A-Za-z0-9]+)/);
    return m ? { type: m[1], id: m[2] } : null;
  };
  const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : '');

  function applyConfig() {
    const c = data.config || {};
    if (c.evento) { $('evName').textContent = c.evento; document.title = c.evento; }
    if (c.subtitulo) $('evSub').textContent = c.subtitulo;
    if (c.titulo) document.querySelector('.hero h1').textContent = c.titulo;
    if (c.intro) document.querySelector('.hero p').textContent = c.intro;
    $('foot').textContent = c.rodape || c.evento || 'Hinário';
    const sp = spotifyId(c.spotifyPlaylist);
    if (sp && safeUrl(c.spotifyPlaylist)) {
      $('spotBtn').href = c.spotifyPlaylist;
      $('spotBtn').hidden = false;
      $('embed').innerHTML = `<iframe title="Playlist no Spotify" src="https://open.spotify.com/embed/${sp.type}/${sp.id}?utm_source=generator" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
      $('playlist').hidden = false;
    }
  }

  function renderCats() {
    const cats = [...new Set(data.songs.map((s) => s.categoria).filter(Boolean))];
    if (cats.length < 2) { $('cats').innerHTML = ''; return; }
    $('cats').innerHTML = ['', ...cats].map((c) => `<button type="button" data-c="${esc(c)}" aria-pressed="${c === cat}">${esc(c || 'Todas')}</button>`).join('');
  }

  function mark(text, q) {
    if (!q) return esc(text);
    const n = norm(text), i = n.indexOf(q);
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }

  function renderList() {
    const q = norm($('q').value.trim());
    const rows = data.songs.filter((s) => {
      if (cat && s.categoria !== cat) return false;
      if (!q) return true;
      return norm(s.titulo).includes(q) || String(s.numero) === q || norm(s.autor).includes(q) || norm(Cifra.lyricsOnly(s.texto)).includes(q);
    });
    $('status').textContent = !data.songs.length ? 'Nenhuma música cadastrada ainda.' : rows.length ? '' : 'Nenhuma música encontrada para essa busca.';
    $('status').hidden = !$('status').textContent;
    $('list').innerHTML = rows.map((s) => {
      const hasC = Cifra.hasChords(s.texto);
      const key = hasC ? (s.tom || Cifra.firstChord(s.texto)) : '';
      return `<li><a href="#m-${encodeURIComponent(s.id)}"><span class="n">${esc(s.numero)}</span><span><span class="t">${mark(s.titulo, q)}</span><span class="a">${esc([s.autor, s.categoria].filter(Boolean).join(' · '))}</span></span>${key ? `<span class="c" title="Tem cifra">${esc(key)}</span>` : '<span></span>'}</a></li>`;
    }).join('');
  }

  function renderSong() {
    const s = current;
    if (!s) return;
    const hasC = Cifra.hasChords(s.texto);
    const cifra = mode === 'cifra' && hasC;
    $('mLetra').setAttribute('aria-pressed', mode === 'letra');
    $('mCifra').setAttribute('aria-pressed', mode === 'cifra');
    $('noChords').hidden = !(mode === 'cifra' && !hasC);
    $('keyTools').hidden = !cifra;
    const body = $('sBody');
    body.className = 'body' + (cifra ? ' cifra' : '');
    if (cifra) {
      const flats = /b/.test((s.tom || Cifra.firstChord(s.texto)).slice(1, 2));
      const t = Cifra.transpose(s.texto, shift, flats);
      body.innerHTML = t.split('\n').map((l) => (Cifra.isChordLine(l) ? `<span class="ch">${esc(l.replace(/\t/g, '    '))}</span>` : esc(l))).join('\n');
      const k = s.tom || Cifra.firstChord(s.texto);
      $('tVal').textContent = k ? Cifra.transposeChord(k, shift, flats) : (shift > 0 ? '+' : '') + shift;
    } else {
      body.textContent = Cifra.lyricsOnly(s.texto);
    }
    document.documentElement.style.setProperty('--fs', fs + 'px');
  }

  function openSong(id) {
    const i = data.songs.findIndex((s) => String(s.id) === id);
    if (i < 0) { showHome(); return; }
    current = data.songs[i];
    shift = 0;
    $('sNum').textContent = current.numero ? 'Nº ' + current.numero : '';
    $('sTitle').textContent = current.titulo;
    $('sAuthor').textContent = current.autor || '';
    $('sAuthor').hidden = !current.autor;
    const tr = safeUrl(current.spotify);
    $('sSpot').hidden = !tr;
    if (tr) $('sSpot').href = tr;
    const p = data.songs[i - 1], n = data.songs[i + 1];
    $('prev').href = p ? '#m-' + encodeURIComponent(p.id) : '#';
    $('prev').setAttribute('aria-disabled', !p);
    $('next').href = n ? '#m-' + encodeURIComponent(n.id) : '#';
    $('next').setAttribute('aria-disabled', !n);
    document.title = current.titulo + ' · ' + ((data.config && data.config.evento) || 'Hinário');
    $('home').hidden = true;
    $('song').hidden = false;
    renderSong();
    window.scrollTo(0, 0);
  }

  let homeScroll = 0;
  function showHome() {
    $('song').hidden = true;
    $('home').hidden = false;
    document.title = (data.config && data.config.evento) || 'Hinário GK 2026';
    window.scrollTo(0, homeScroll);
  }

  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('m-')) { if (!$('home').hidden) homeScroll = window.scrollY; openSong(h.slice(2)); }
    else showHome();
  }

  $('q').addEventListener('input', renderList);
  $('cats').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    cat = b.dataset.c;
    renderCats();
    renderList();
  });
  $('mLetra').addEventListener('click', () => { mode = 'letra'; store.set('mode', mode); renderSong(); });
  $('mCifra').addEventListener('click', () => { mode = 'cifra'; store.set('mode', mode); renderSong(); });
  $('tUp').addEventListener('click', () => { shift = (shift + 1) % 12; renderSong(); });
  $('tDown').addEventListener('click', () => { shift = (shift - 1) % 12; renderSong(); });
  $('fUp').addEventListener('click', () => { fs = Math.min(34, fs + 2); store.set('fs', fs); renderSong(); });
  $('fDown').addEventListener('click', () => { fs = Math.max(13, fs - 2); store.set('fs', fs); renderSong(); });
  document.addEventListener('keydown', (e) => {
    if ($('song').hidden || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft' && $('prev').getAttribute('aria-disabled') !== 'true') location.hash = $('prev').getAttribute('href');
    if (e.key === 'ArrowRight' && $('next').getAttribute('aria-disabled') !== 'true') location.hash = $('next').getAttribute('href');
  });
  window.addEventListener('hashchange', route);

  const sc = document.createElement('script');
  sc.src = 'data/songs.js?v=' + Date.now();
  sc.onload = () => {
    const d = window.HINARIO || {};
    data = { config: d.config || {}, songs: (d.songs || []).slice().sort((a, b) => (+a.numero || 9999) - (+b.numero || 9999)) };
    applyConfig();
    renderCats();
    renderList();
    route();
  };
  sc.onerror = () => { $('status').textContent = 'Não foi possível carregar as músicas. Verifique a conexão e recarregue a página.'; };
  document.body.appendChild(sc);
}
