{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('hgkadm.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('hgkadm.' + k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem('hgkadm.' + k); } catch {} }
  };
  const PATH = 'data/songs.js';
  const parseData = (t) => JSON.parse(t.replace(/^\s*window\.HINARIO\s*=\s*/, '').replace(/;\s*$/, ''));
  const dumpData = (d) => 'window.HINARIO = ' + JSON.stringify(d, null, 1).replace(/</g, '\\u003c') + ';\n';
  const show = (el, cls, text) => { el.innerHTML = text ? `<div class="msg ${cls}">${esc(text)}</div>` : ''; };

  // repositório padrão: deduzido do endereço do GitHub Pages
  const guess = () => {
    const h = location.hostname.match(/^([^.]+)\.github\.io$/);
    const seg = location.pathname.split('/').filter(Boolean)[0];
    return { owner: h ? h[1] : '', repo: h ? (seg && !/\.html$/.test(seg) ? seg : h[1] + '.github.io') : '' };
  };
  let auth = ls.get('auth', null);
  let data = null, sha = null, dirty = false, editing = null, pMode = 'letra';

  const api = async (path, opt = {}) => {
    const r = await fetch(`https://api.github.com/repos/${auth.owner}/${auth.repo}/${path}`, {
      ...opt,
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + auth.token, 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) },
      cache: 'no-store'
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.message || 'Erro ' + r.status); e.status = r.status; throw e; }
    return j;
  };
  const b64dec = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, '')), (c) => c.charCodeAt(0)));
  const b64enc = (s) => { const u = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(bin); };

  async function load() {
    const j = await api('contents/' + PATH + '?ref=main&t=' + Date.now());
    sha = j.sha;
    // arquivos grandes (>1 MB) vêm sem conteúdo: buscar pelo blob
    const txt = j.content ? b64dec(j.content) : b64dec((await api('git/blobs/' + j.sha)).content);
    data = parseData(txt);
    data.config = data.config || {};
    data.songs = data.songs || [];
    const draft = ls.get('draft', null);
    if (draft && draft.baseSha === sha) { data = draft.data; setDirty(true); }
    else if (draft) ls.del('draft');
  }

  function setDirty(v) {
    dirty = v;
    $('dirty').hidden = !v;
    if (v) ls.set('draft', { baseSha: sha, data }); else ls.del('draft');
  }

  function sortSongs() { data.songs.sort((a, b) => (+a.numero || 9999) - (+b.numero || 9999)); }

  function renderList() {
    sortSongs();
    const q = norm($('aq').value.trim());
    const rows = data.songs.filter((s) => !q || norm(s.titulo).includes(q) || String(s.numero) === q);
    $('alist').innerHTML = rows.map((s) => `<li><span class="n">${esc(s.numero)}</span><span><span class="t">${esc(s.titulo)}</span><br><span class="a">${esc([s.autor, s.categoria, Cifra.hasChords(s.texto) ? 'com cifra' : 'só letra'].filter(Boolean).join(' · '))}</span></span><span class="b"><button type="button" data-up="${esc(s.id)}" aria-label="Subir">↑</button><button type="button" data-down="${esc(s.id)}" aria-label="Descer">↓</button><button type="button" data-ed="${esc(s.id)}">Editar</button></span></li>`).join('') || '<li><span></span><span class="muted">Nenhuma música.</span><span></span></li>';
    $('catlist').innerHTML = [...new Set(data.songs.map((s) => s.categoria).filter(Boolean))].map((c) => `<option value="${esc(c)}">`).join('');
    $('who').textContent = `${data.songs.length} músicas · repositório ${auth.owner}/${auth.repo}`;
  }

  function move(id, d) {
    sortSongs();
    const i = data.songs.findIndex((s) => s.id === id), j = i + d;
    if (i < 0 || j < 0 || j >= data.songs.length) return;
    [data.songs[i], data.songs[j]] = [data.songs[j], data.songs[i]];
    data.songs.forEach((s, k) => { s.numero = k + 1; });
    setDirty(true);
    renderList();
  }

  function view(v) {
    $('login').hidden = v !== 'login';
    $('panel').hidden = v !== 'panel';
    $('editor').hidden = v !== 'editor';
    window.scrollTo(0, 0);
  }

  function preview() {
    const t = $('eTxt').value, has = Cifra.hasChords(t);
    $('eHas').innerHTML = has ? '<span class="pill">cifra detectada</span>' : '<span class="muted">sem cifra</span>';
    $('pL').setAttribute('aria-pressed', pMode === 'letra');
    $('pC').setAttribute('aria-pressed', pMode === 'cifra');
    const p = $('ePrev');
    if (pMode === 'cifra') {
      p.className = 'body cifra';
      p.innerHTML = t.split('\n').map((l) => (Cifra.isChordLine(l) ? `<span class="ch">${esc(l.replace(/\t/g, '    '))}</span>` : esc(l))).join('\n');
    } else { p.className = 'body'; p.textContent = Cifra.lyricsOnly(t); }
    p.style.fontSize = '15px';
  }

  function openEditor(id) {
    editing = id ? data.songs.find((s) => s.id === id) : null;
    const s = editing || { numero: (Math.max(0, ...data.songs.map((x) => +x.numero || 0)) + 1) };
    $('eHead').textContent = editing ? 'Editar música' : 'Nova música';
    $('eNum').value = s.numero || '';
    $('eTit').value = s.titulo || '';
    $('eAut').value = s.autor || '';
    $('eCat').value = s.categoria || '';
    $('eTom').value = s.tom || '';
    $('eSpot').value = s.spotify || '';
    $('eTxt').value = s.texto || '';
    $('eDel').hidden = !editing;
    $('eConfirm').hidden = true;
    show($('emsg'));
    preview();
    view('editor');
  }

  const slug = (t) => norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'musica';

  function saveSong() {
    const tit = $('eTit').value.trim();
    if (!tit) { show($('emsg'), 'err', 'Preencha o título.'); return; }
    const num = parseInt($('eNum').value, 10) || data.songs.length + 1;
    const s = editing || {};
    if (!editing) {
      let id = slug(tit), k = 2;
      while (data.songs.some((x) => x.id === id)) id = slug(tit) + '-' + k++;
      s.id = id;
    }
    // número já usado: empurra as seguintes
    if (data.songs.some((x) => x !== s && +x.numero === num)) data.songs.forEach((x) => { if (x !== s && +x.numero >= num) x.numero = +x.numero + 1; });
    Object.assign(s, { numero: num, titulo: tit, autor: $('eAut').value.trim(), categoria: $('eCat').value.trim(), tom: $('eTom').value.trim(), spotify: $('eSpot').value.trim(), texto: $('eTxt').value.replace(/\s+$/, '') });
    if (!editing) data.songs.push(s);
    sortSongs();
    data.songs.forEach((x, i) => { x.numero = i + 1; });
    setDirty(true);
    renderList();
    view('panel');
    show($('pmsg'), 'ok', `"${tit}" guardada. Clique em "Publicar no site" quando terminar as alterações.`);
  }

  async function publish() {
    $('publish').disabled = true;
    show($('pmsg'), 'info', 'Publicando…');
    try {
      sortSongs();
      const body = dumpData(data);
      const r = await api('contents/' + PATH, { method: 'PUT', body: JSON.stringify({ message: 'Atualiza músicas pelo admin', content: b64enc(body), sha, branch: 'main' }) });
      sha = r.content.sha;
      setDirty(false);
      show($('pmsg'), 'ok', 'Publicado! O site atualiza em 1 a 2 minutos.');
    } catch (e) {
      if (e.status === 409 || e.status === 422) show($('pmsg'), 'err', 'O arquivo mudou em outro lugar desde que você abriu o admin. Recarregue a página: suas alterações continuam guardadas como rascunho só se nada mudou; anote-as antes.');
      else show($('pmsg'), 'err', 'Não foi possível publicar: ' + e.message);
    }
    $('publish').disabled = false;
  }

  function fillCfg() {
    const c = data.config;
    $('cEvento').value = c.evento || ''; $('cSub').value = c.subtitulo || ''; $('cTitulo').value = c.titulo || '';
    $('cIntro').value = c.intro || ''; $('cSpot').value = c.spotifyPlaylist || ''; $('cRodape').value = c.rodape || '';
  }

  async function start() {
    view('panel');
    show($('pmsg'), 'info', 'Carregando…');
    try {
      await load();
      show($('pmsg'));
      renderList();
      fillCfg();
    } catch (e) {
      view('login');
      show($('lmsg'), 'err', e.status === 401 ? 'Chave inválida ou vencida.' : e.status === 404 ? 'Repositório ou arquivo não encontrado (ou a chave não tem acesso a ele).' : 'Erro: ' + e.message);
    }
  }

  // eventos
  $('enter').addEventListener('click', () => {
    const token = $('tok').value.trim(), owner = $('own').value.trim(), repo = $('rep').value.trim();
    if (!token || !owner || !repo) { show($('lmsg'), 'err', 'Preencha os três campos.'); return; }
    auth = { token, owner, repo };
    ls.set('auth', auth);
    start();
  });
  $('logout').addEventListener('click', () => { ls.del('auth'); auth = null; location.reload(); });
  $('add').addEventListener('click', () => openEditor(null));
  $('aq').addEventListener('input', renderList);
  $('alist').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ed) openEditor(b.dataset.ed);
    if (b.dataset.up) move(b.dataset.up, -1);
    if (b.dataset.down) move(b.dataset.down, 1);
  });
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('tab-songs').hidden = b.dataset.tab !== 'songs';
    $('tab-cfg').hidden = b.dataset.tab !== 'cfg';
  }));
  $('cSave').addEventListener('click', () => {
    const sp = $('cSpot').value.trim();
    if (sp && !/^https:\/\/open\.spotify\.com\//.test(sp)) { show($('pmsg'), 'err', 'O link do Spotify deve começar com https://open.spotify.com/'); return; }
    Object.assign(data.config, { evento: $('cEvento').value.trim(), subtitulo: $('cSub').value.trim(), titulo: $('cTitulo').value.trim(), intro: $('cIntro').value.trim(), spotifyPlaylist: sp, rodape: $('cRodape').value.trim() });
    setDirty(true);
    show($('pmsg'), 'ok', 'Configurações guardadas. Clique em "Publicar no site".');
  });
  $('publish').addEventListener('click', publish);
  $('discard').addEventListener('click', () => { ls.del('draft'); location.reload(); });
  $('eBack').addEventListener('click', () => view('panel'));
  $('eSave').addEventListener('click', saveSong);
  $('eTxt').addEventListener('input', preview);
  $('pL').addEventListener('click', () => { pMode = 'letra'; preview(); });
  $('pC').addEventListener('click', () => { pMode = 'cifra'; preview(); });
  $('eDel').addEventListener('click', () => { $('eConfirm').hidden = false; });
  $('eDelNo').addEventListener('click', () => { $('eConfirm').hidden = true; });
  $('eDelYes').addEventListener('click', () => {
    data.songs = data.songs.filter((s) => s !== editing);
    data.songs.forEach((x, i) => { x.numero = i + 1; });
    setDirty(true);
    renderList();
    view('panel');
    show($('pmsg'), 'ok', 'Música excluída. Clique em "Publicar no site" para confirmar.');
  });
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  const g = guess();
  $('own').value = (auth && auth.owner) || g.owner;
  $('rep').value = (auth && auth.repo) || g.repo;
  if (auth && auth.token) start(); else view('login');
}
