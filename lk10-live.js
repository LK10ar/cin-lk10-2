/* Ciné LK10 — lk10-live.js : SUIVI EN DIRECT
   • Côté membres (invisible) :
       - chaque ouverture de fiche = 1 « clic » sur le titre (POST /api/track/click) ;
       - tant qu'une vidéo tourne dans le lecteur, un signal est envoyé toutes les minutes (POST /api/track/watching)
         avec le titre, le type (film / série / animé) et l'épisode ; il s'arrête quand on ferme le lecteur.
   • Côté admin : le Tableau de bord reçoit 2 cartes (dans « Vue d'ensemble »)
       - « En ce moment » : qui regarde quoi, avec le type, l'épisode et depuis combien de temps (se rafraîchit toutes les 15 s) ;
       - « Les plus cliqués » : classement des fiches les plus ouvertes (filtrable Films / Séries / Animés).
   Nécessite le server.js mis à jour (routes /api/track/click, /api/track/watching, /api/admin/live).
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
})();
