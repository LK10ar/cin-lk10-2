/* Ciné LK10 — lk10-live.js : SUIVI EN DIRECT
   • Côté membres (invisible) :
       - chaque ouverture de fiche = 1 « clic » sur le titre (POST /api/track/click) ;
       - tant qu'une vidéo tourne dans le lecteur, un signal est envoyé toutes les minutes (POST /api/track/watching)
         avec le titre, le type (film / série / animé) et l'épisode ; il s'arrête quand on ferme le lecteur.
   • Côté admin : le Tableau de bord reçoit 2 cartes (dans « Vue d'ensemble »)
       - « En ce moment » : qui regarde quoi, avec le type, l'épisode et depuis combien de temps (se rafraîchit toutes les 15 s) ;
       - « Les plus cliqués » : classement des fiches les plus ouvertes (filtrable Films / Séries / Animés).
   • Statistiques avancées : les cases « Listes créées », « Favoris par membre » et « Profils publics » deviennent cliquables (détail complet).
   Nécessite le server.js mis à jour (routes /api/track/click, /api/track/watching, /api/admin/live, /api/admin/stats-detail).
   À ajouter dans index.html, TOUT EN DERNIER :  <script src="lk10-live.js"></script> */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var tok = function () { try { return localStorage.getItem('monBadgeCineLK10') || ''; } catch (e) { return ''; } };
  var user = function () { try { return currentUser; } catch (e) { return null; } };
  var isAdmin = function () { try { return !!isAdminUnlocked; } catch (e) { return false; } };
  var kindOf = function (m) {
    try { if (typeof isAnimeMovie === 'function' && isAnimeMovie(m)) return 'anime'; } catch (e) {}
    return m && m.type === 'serie' ? 'serie' : 'film';
  };
  function post(path, body, keep) {
    if (!tok()) return;
    try {
      fetch(API_URL + path, { method: 'POST', keepalive: !!keep, headers: { 'Content-Type': 'application/json', authorization: tok() }, body: JSON.stringify(body) }).catch(function () {});
    } catch (e) {}
  }

  /* ============================== 1. CLICS SUR LES FICHES ============================== */
  var lastClick = {};
  var oOpenP = window.openP;
  if (typeof oOpenP === 'function') window.openP = function (id) {
    var r = oOpenP.apply(this, arguments);
    try {
      if (user() && !isAdmin()) {                                   // les clics de l'admin ne faussent pas le classement
        var m = (typeof moviesDB !== 'undefined' ? moviesDB : []).find(function (x) { return x.id === id; });
        var n = Date.now();
        if (m && (!lastClick[id] || n - lastClick[id] > 30000)) {
          lastClick[id] = n;
          post('/api/track/click', { id: m.id, title: m.title, kind: kindOf(m) });
        }
      }
    } catch (e) {}
    return r;
  };

  /* ============================== 2. « EN COURS » : battement de coeur du lecteur ============================== */
  var cur = null;   // { id, ep } du titre qu'on est en train de lire
  function snapshot() {
    var box = $('video-container'), ov = $('player-overlay');
    if (!box || !ov || getComputedStyle(ov).display === 'none') return null;
    var f = box.querySelector('iframe');
    if (!f || f.classList.contains('fx-yt')) return null;           // bande-annonce YouTube de la fiche = pas encore en train de regarder
    var m = null; try { m = currentMovie; } catch (e) {}
    if (!m || !m.id) return null;
    var idx = null;
    if (m.type === 'serie') { try { idx = currentEpisodeIndex; } catch (e) {} if (typeof idx !== 'number') idx = null; }
    var ep = idx != null && m.episodes && m.episodes[idx] ? m.episodes[idx] : null;
    return { id: m.id, title: m.title, kind: kindOf(m), ep: idx, epTitle: ep && ep.title ? ep.title : '' };
  }
  function check() {
    var s = user() ? snapshot() : null;
    if (!s) { if (cur) { cur = null; post('/api/track/watching', { stop: true }); } return; }
    if (!cur || cur.id !== s.id || cur.ep !== s.ep) { cur = { id: s.id, ep: s.ep }; post('/api/track/watching', s); }
  }
  setInterval(check, 4000);
  setInterval(function () { var s = cur && user() ? snapshot() : null; if (s) post('/api/track/watching', s); }, 60000);
  window.addEventListener('pagehide', function () { if (cur) { cur = null; post('/api/track/watching', { stop: true }, true); } });

  /* ============================== 3. TABLEAU DE BORD ADMIN ============================== */
  var KIND = { film: ['Film', 'fa-film', '#3498db'], serie: ['Série', 'fa-tv', '#e74c3c'], anime: ['Animé', 'fa-dragon', '#9b59b6'] };
  var S = { now: 'all', top: 'all' }, D = { watching: [], topClicks: [] }, loaded = false, failed = '';

  var st = document.createElement('style');
  st.textContent =
    '#lk10-live{display:flex;gap:20px;flex-wrap:wrap;margin-bottom:25px}#lk10-live>.users-list-container{flex:1;min-width:300px;margin-bottom:0}' +
    '.l10l-dot{color:#2ecc71;font-size:10px;margin-right:6px;animation:l10lp 1.4s ease-in-out infinite}@keyframes l10lp{50%{opacity:.25}}' +
    '.l10l-count{font-size:12px;font-weight:normal;color:#aaa;margin-left:6px}' +
    '.l10l-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}' +
    '.l10l-tabs button{background:#1f1f1f;color:#bbb;border:1px solid #333;border-radius:999px;padding:5px 12px;font-size:12px;cursor:pointer;font-family:inherit}' +
    '.l10l-tabs button.on{background:var(--primary,#ffde00);color:#000;border-color:var(--primary,#ffde00);font-weight:bold}' +
    '.l10l-sum{font-size:12px;color:#aaa;margin:0 0 8px}' +
    '.l10l-it{display:flex;align-items:center;gap:10px;padding:8px;border-radius:8px;background:rgba(255,255,255,.04);margin-bottom:6px;cursor:pointer;transition:.2s}' +
    '.l10l-it:hover{background:rgba(255,255,255,.09)}' +
    '.l10l-av{width:38px;height:38px;border-radius:50%;object-fit:cover;flex:0 0 auto;background:#222}' +
    '.l10l-tx{min-width:0;flex:1}.l10l-tx b{color:#fff;font-size:13px}' +
    '.l10l-ti{color:#eee;font-size:14px;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.l10l-su{color:#999;font-size:11px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.l10l-bd{display:inline-block;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:.5px;border:1px solid currentColor;border-radius:4px;padding:1px 5px;margin-left:6px;vertical-align:middle}' +
    '.l10l-rk{flex:0 0 26px;text-align:center;color:var(--primary,#ffde00);font-weight:bold}' +
    '.l10l-bar{height:5px;border-radius:3px;background:#2a2b36;margin-top:5px;overflow:hidden}.l10l-bar i{display:block;height:100%;border-radius:3px}' +
    '.l10l-n{flex:0 0 auto;color:#fff;font-weight:bold;font-size:15px;padding-left:6px}' +
    '.l10l-empty{color:#888;text-align:center;padding:16px 6px;font-size:13px}';
  document.head.appendChild(st);

  function tabs(which) {
    return ['all', 'film', 'serie', 'anime'].map(function (k) {
      return '<button type="button" data-k="' + k + '" class="' + (S[which] === k ? 'on' : '') + '">' + (k === 'all' ? 'Tout' : KIND[k][0] + 's') + '</button>';
    }).join('');
  }
  function build() {
    var ex = $('lk10-live'); if (ex && document.contains(ex)) return ex;
    var m = document.querySelector('#analytics-overlay .analytics-modal'); if (!m) return null;
    var w = document.createElement('div'); w.id = 'lk10-live';
    w.innerHTML =
      '<div class="users-list-container" id="l10l-now"><h3><i class="fas fa-circle l10l-dot"></i> En ce moment<span class="l10l-count" id="l10l-now-n"></span></h3>' +
      '<div class="l10l-tabs" data-w="now">' + tabs('now') + '</div><div class="l10l-sum" id="l10l-now-sum"></div><div class="users-list-box" id="l10l-now-list"><div class="l10l-empty">Chargement…</div></div></div>' +
      '<div class="users-list-container" id="l10l-top"><h3><i class="fas fa-fire" style="color:#e67e22"></i> Les plus cliqués<span class="l10l-count" id="l10l-top-n"></span></h3>' +
      '<div class="l10l-tabs" data-w="top">' + tabs('top') + '</div><div class="users-list-box" id="l10l-top-list"><div class="l10l-empty">Chargement…</div></div></div>';
    var after = $('fxd-adv') || m.querySelector('.stat-cards');
    if (after) after.after(w); else { var g = m.querySelector('.charts-grid'); if (g) g.before(w); else m.appendChild(w); }
    w.addEventListener('click', function (e) {
      var b = e.target.closest('.l10l-tabs button');
      if (b) { var wh = b.parentNode.dataset.w; S[wh] = b.dataset.k; b.parentNode.innerHTML = tabs(wh); render(); return; }
      var it = e.target.closest('.l10l-it[data-id]');
      if (it && it.dataset.id) openTitle(it.dataset.id);
    });
    render();
    return w;
  }
  function openTitle(id) {
    try {
      if (!(moviesDB || []).some(function (x) { return x.id === id; })) return;
      closeAnalytics(); openP(id);
    } catch (e) {}
  }
  var pick = function (arr, k) { return k === 'all' ? arr : arr.filter(function (x) { return x.kind === k; }); };
  var pic = function (u) { return /^https?:\/\//i.test(u || '') ? u : 'https://i.imgur.com/6VBx3io.png'; };
  var badge = function (k) { var K = KIND[k] || KIND.film; return '<span class="l10l-bd" style="color:' + K[2] + '"><i class="fas ' + K[1] + '"></i> ' + K[0] + '</span>'; };
  var dur = function (mn) { return mn < 1 ? "à l'instant" : (mn < 60 ? mn + ' min' : Math.floor(mn / 60) + ' h ' + String(mn % 60).padStart(2, '0')); };

  function render() {
    var nl = $('l10l-now-list'), tl = $('l10l-top-list'); if (!nl || !tl) return;
    if (failed) { nl.innerHTML = tl.innerHTML = '<div class="l10l-empty">' + esc(failed) + '</div>'; return; }
    if (!loaded) return;
    /* --- en ce moment --- */
    var all = D.watching.slice().sort(function (a, b) { return String(a.title).localeCompare(String(b.title)) || a.mins - b.mins; });
    $('l10l-now-n').textContent = all.length ? '· ' + all.length + ' en ligne' : '';
    var c = { film: 0, serie: 0, anime: 0 }; all.forEach(function (w) { if (c[w.kind] != null) c[w.kind]++; });
    $('l10l-now-sum').textContent = all.length ? c.film + ' film' + (c.film > 1 ? 's' : '') + ' · ' + c.serie + ' série' + (c.serie > 1 ? 's' : '') + ' · ' + c.anime + ' animé' + (c.anime > 1 ? 's' : '') : '';
    var w = pick(all, S.now);
    nl.innerHTML = w.length ? w.map(function (x) {
      var ep = x.ep != null ? 'Ép. ' + (x.ep + 1) + (x.epTitle ? ' — ' + x.epTitle : '') + ' · ' : '';
      return '<div class="l10l-it" data-id="' + esc(x.id) + '" title="Ouvrir la fiche"><img class="l10l-av" src="' + esc(pic(x.pic)) + '" alt="" loading="lazy">' +
        '<div class="l10l-tx"><b>' + esc(x.username) + '</b>' + badge(x.kind) + '<div class="l10l-ti">' + esc(x.title) + '</div><div class="l10l-su">' + esc(ep) + 'depuis ' + dur(x.mins) + '</div></div></div>';
    }).join('') : '<div class="l10l-empty">' + (all.length ? 'Personne ne regarde ce type de titre.' : 'Personne ne regarde en ce moment.') + '</div>';
    /* --- plus cliqués --- */
    var t = pick(D.topClicks, S.top).slice(0, 30), mx = Math.max.apply(null, t.map(function (x) { return x.count; }).concat([1]));
    $('l10l-top-n').textContent = D.topClicks.length ? '· ' + D.topClicks.reduce(function (s, x) { return s + x.count; }, 0) + ' clics' : '';
    tl.innerHTML = t.length ? t.map(function (x, i) {
      var K = KIND[x.kind] || KIND.film;
      return '<div class="l10l-it" data-id="' + esc(x.id) + '" title="Ouvrir la fiche"><div class="l10l-rk">' + (i + 1) + '</div>' +
        '<div class="l10l-tx"><div class="l10l-ti">' + esc(x.title || x.id) + badge(x.kind) + '</div><div class="l10l-bar"><i style="width:' + Math.max(4, Math.round(x.count / mx * 100)) + '%;background:' + K[2] + '"></i></div></div>' +
        '<div class="l10l-n">' + x.count + '</div></div>';
    }).join('') : '<div class="l10l-empty">Pas encore de clics enregistrés' + (S.top === 'all' ? ' (ils s\'accumulent à partir de maintenant).' : ' pour ce type.') + '</div>';
  }

  function refresh() {
    var ov = $('analytics-overlay');
    if (!ov || getComputedStyle(ov).display === 'none' || document.hidden) return;
    if (!build()) return;
    fetch(API_URL + '/api/admin/live', { headers: { authorization: tok() } }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
      if (!d || !d.success) throw new Error((d && d.message) || 'Le serveur doit être mis à jour (server.js) pour afficher ces stats.');
      D = { watching: d.watching || [], topClicks: d.topClicks || [] }; loaded = true; failed = ''; render();
    }).catch(function (e) { failed = e.message || 'Erreur de chargement.'; render(); });
  }
  var oA = window.openAnalytics;
  if (typeof oA === 'function') window.openAnalytics = function () {
    var r = oA.apply(this, arguments);
    try { build(); setTimeout(function () { build(); refresh(); }, 300); } catch (e) { console.warn('lk10-live', e); }
    return r;
  };
  setInterval(refresh, 15000);

  /* ============================== 4. STATISTIQUES AVANCÉES : cases cliquables ==============================
     « Listes créées », « Favoris par membre », « Profils publics » ouvrent le détail (qui, quoi, quels titres). */
  var DET = { data: null, at: 0 }, detView = '';
  var detSt = document.createElement('style');
  detSt.textContent =
    '#fxd-adv .fxd-k.l10d{cursor:pointer;transition:.2s}#fxd-adv .fxd-k.l10d:hover{border-color:var(--primary,#ffde00);transform:translateY(-2px)}' +
    '#fxd-adv .fxd-k.l10d::after{content:"Voir le détail ›";display:block;font-size:10px;color:var(--primary,#ffde00);margin-top:4px}' +
    '#l10d-modal{display:none;position:fixed;inset:0;z-index:20050;background:rgba(0,0,0,.82);align-items:center;justify-content:center;padding:14px}#l10d-modal.open{display:flex}' +
    '.l10d-box{position:relative;width:min(760px,100%);max-height:90vh;display:flex;flex-direction:column;background:#151515;border:1px solid #333;border-top:3px solid var(--primary,#ffde00);border-radius:12px;padding:22px 20px 16px;color:#eee}' +
    '.l10d-box h2{margin:0 0 4px;font-size:20px;color:var(--primary,#ffde00)}.l10d-sub{font-size:12px;color:#999;margin:0 0 12px}' +
    '.l10d-x{position:absolute;top:8px;right:12px;background:none;border:0;color:#888;font-size:28px;cursor:pointer;line-height:1}.l10d-x:hover{color:#fff}' +
    '.l10d-box input{width:100%;box-sizing:border-box;background:#1f1f1f;border:1px solid #333;color:#fff;border-radius:8px;padding:10px 12px;font-size:14px;margin-bottom:10px}' +
    '.l10d-list{overflow-y:auto;flex:1;padding-right:4px}' +
    '.l10d-d{background:rgba(255,255,255,.04);border-radius:8px;margin-bottom:6px}.l10d-d>summary{display:flex;align-items:center;gap:10px;padding:10px;cursor:pointer;list-style:none;font-size:14px}' +
    '.l10d-d>summary::-webkit-details-marker{display:none}.l10d-d[open]>summary{border-bottom:1px solid #2a2a2a}' +
    '.l10d-d ul{margin:0;padding:8px 14px 10px 30px;font-size:13px;color:#ccc}.l10d-d li{margin:3px 0}.l10d-d li.miss{color:#777;font-style:italic}' +
    '.l10d-n{margin-left:auto;color:var(--primary,#ffde00);font-weight:bold;font-size:12px;white-space:nowrap}' +
    '.l10d-bd{font-size:9px;font-weight:bold;text-transform:uppercase;border:1px solid currentColor;border-radius:4px;padding:1px 5px}' +
    '.l10d-row{display:flex;align-items:center;gap:10px;padding:10px;background:rgba(255,255,255,.04);border-radius:8px;margin-bottom:6px;font-size:14px}' +
    '.l10d-empty{color:#888;text-align:center;padding:24px 8px;font-size:13px}';
  document.head.appendChild(detSt);

  function tagTiles() {
    document.querySelectorAll('#fxd-adv .fxd-k').forEach(function (k) {
      var t = (k.querySelector('span') || {}).textContent || '';
      var v = /Listes créées/i.test(t) ? 'lists' : /Favoris par membre/i.test(t) ? 'favs' : /Profils publics/i.test(t) ? 'pub' : '';
      if (v) { k.classList.add('l10d'); k.dataset.l10d = v; } else if (k.classList.contains('l10d')) { k.classList.remove('l10d'); delete k.dataset.l10d; }
    });
  }
  var tagT = 0;
  var ovA = $('analytics-overlay');
  if (ovA) new MutationObserver(function () { clearTimeout(tagT); tagT = setTimeout(tagTiles, 150); }).observe(ovA, { childList: true, subtree: true });

  function titleMap() {
    var mp = {}; try { moviesDB.forEach(function (m) { if (m && m.id) mp[m.id] = m.title; }); } catch (e) {} return mp;
  }
  function modal() {
    var m = $('l10d-modal'); if (m) return m;
    m = document.createElement('div'); m.id = 'l10d-modal';
    m.innerHTML = '<div class="l10d-box"><button class="l10d-x" aria-label="Fermer">&times;</button><h2 id="l10d-h"></h2><div class="l10d-sub" id="l10d-s"></div>' +
      '<input type="text" id="l10d-q" placeholder="Rechercher (membre, liste, titre)…"><div class="l10d-list" id="l10d-l"></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.l10d-x')) m.classList.remove('open'); });
    $('l10d-q').addEventListener('input', renderDetail);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') m.classList.remove('open'); });
    return m;
  }
  function renderDetail() {
    var d = DET.data, L = $('l10d-l'); if (!d || !L) return;
    var q = ($('l10d-q').value || '').toLowerCase().trim(), TM = titleMap(), has = function (s) { return !q || String(s || '').toLowerCase().indexOf(q) > -1; };
    var itemsHtml = function (ids) {
      return '<ul>' + (ids.length ? ids.map(function (it) {
        var id = typeof it === 'string' ? it : it.id, t = TM[id] || (it && it.title) || '';
        return t ? '<li>' + esc(t) + '</li>' : '<li class="miss">Titre introuvable (' + esc(id) + ')</li>';
      }).join('') : '<li class="miss">Vide</li>') + '</ul>';
    };
    var titles = function (ids) { return ids.map(function (it) { var id = typeof it === 'string' ? it : it.id; return TM[id] || (it && it.title) || ''; }).join(' '); };
    var h = '', sub = '', n = 0;
    if (detView === 'lists') {
      var ls = d.lists.filter(function (l) { return has(l.name) || has(l.owner) || has(titles(l.items)); }); n = ls.length;
      sub = d.lists.length + ' liste' + (d.lists.length > 1 ? 's' : '') + ' au total · ' + d.lists.filter(function (l) { return l.isPublic; }).length + ' publique(s)';
      h = ls.map(function (l) {
        return '<details class="l10d-d"><summary><b>' + esc(l.name) + '</b><span style="color:#999">par ' + esc(l.owner || 'inconnu') + '</span>' +
          '<span class="l10d-bd" style="color:' + (l.isPublic ? '#2ecc71' : '#888') + '">' + (l.isPublic ? 'Publique' : 'Privée') + '</span><span class="l10d-n">' + l.items.length + ' titre' + (l.items.length > 1 ? 's' : '') + '</span></summary>' + itemsHtml(l.items) + '</details>';
      }).join('');
    } else if (detView === 'favs') {
      var fs = d.favorites.filter(function (u) { return has(u.username) || has(titles(u.items)); }); n = fs.length;
      var tot = d.favorites.reduce(function (s, u) { return s + u.count; }, 0);
      sub = tot + ' favoris chez ' + d.favorites.length + ' membre' + (d.favorites.length > 1 ? 's' : '') + ' (du plus au moins de favoris)';
      h = fs.map(function (u) {
        return '<details class="l10d-d"><summary><img class="l10l-av" style="width:30px;height:30px" src="' + esc(pic(u.pic)) + '" alt=""><b>' + esc(u.username) + '</b><span class="l10d-n">' + u.count + ' favori' + (u.count > 1 ? 's' : '') + '</span></summary>' + itemsHtml(u.items) + '</details>';
      }).join('');
    } else {
      var ps = d.publicProfiles.filter(function (u) { return has(u.username); }); n = ps.length;
      sub = d.publicProfiles.length + ' profil' + (d.publicProfiles.length > 1 ? 's' : '') + ' public' + (d.publicProfiles.length > 1 ? 's' : '');
      h = ps.map(function (u) {
        return '<div class="l10d-row"><img class="l10l-av" style="width:34px;height:34px" src="' + esc(pic(u.pic)) + '" alt=""><b>' + esc(u.username) + '</b>' +
          '<span class="l10d-n">' + u.followers + ' abonné' + (u.followers > 1 ? 's' : '') + ' · ' + u.following + ' abonnement' + (u.following > 1 ? 's' : '') + ' · ' + u.lists + ' liste' + (u.lists > 1 ? 's' : '') + ' publique' + (u.lists > 1 ? 's' : '') + '</span></div>';
      }).join('');
    }
    $('l10d-s').textContent = sub;
    L.innerHTML = h || '<div class="l10d-empty">Aucun résultat.</div>';
  }
  function openDetail(view) {
    detView = view; var m = modal();
    $('l10d-h').innerHTML = view === 'lists' ? '<i class="fas fa-list"></i> Listes créées par les membres' : view === 'favs' ? '<i class="fas fa-heart"></i> Favoris par membre' : '<i class="fas fa-globe"></i> Profils publics';
    $('l10d-q').value = ''; $('l10d-s').textContent = ''; $('l10d-l').innerHTML = '<div class="l10d-empty">Chargement…</div>';
    m.classList.add('open');
    if (DET.data && Date.now() - DET.at < 30000) return renderDetail();
    fetch(API_URL + '/api/admin/stats-detail', { headers: { authorization: tok() } }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
      if (!d || !d.success) throw new Error((d && d.message) || 'Le serveur doit être mis à jour (server.js).');
      DET = { data: d, at: Date.now() }; renderDetail();
    }).catch(function (e) { $('l10d-l').innerHTML = '<div class="l10d-empty">' + esc(e.message || 'Erreur de chargement.') + '</div>'; });
  }
  document.addEventListener('click', function (e) {
    var k = e.target.closest && e.target.closest('#fxd-adv .fxd-k.l10d');
    if (k) openDetail(k.dataset.l10d);
  });
})();
