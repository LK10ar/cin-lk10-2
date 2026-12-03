/* Ciné LK10 — lk10-live.js : SUIVI EN DIRECT
   • Côté membres (invisible) :
       - chaque ouverture de fiche = 1 « clic » sur le titre (POST /api/track/click) ;
       - tant qu'une vidéo tourne dans le lecteur, un signal est envoyé toutes les minutes (POST /api/track/watching)
         avec le titre, le type (film / série / animé) et l'épisode ; il s'arrête quand on ferme le lecteur.
   • Côté admin : le Tableau de bord reçoit 2 cartes (dans « Vue d'ensemble »)
       - « En ce moment » : qui regarde quoi, avec le type, l'épisode et depuis combien de temps (se rafraîchit toutes les 15 s) ;
       - « Les plus cliqués » : classement des fiches les plus ouvertes (filtrable Films / Séries / Animés).
   • « Les plus cliqués » : un clic sur un titre ouvre la liste des membres qui l'ont regardé / cliqué.
   • Carte « Inscriptions & invitations » (Outils admin) : liste d'attente, codes d'invitation à usage unique, mode « sur invitation uniquement ».
   • Carte « Grand carrousel de l'accueil » (Outils admin) : ajouter des titres au carrousel et choisir leur place (rien = défaut).
   • Statistiques avancées : les cases « Listes créées », « Favoris par membre » et « Profils publics » deviennent cliquables (détail complet).
   Nécessite le server.js mis à jour (routes /api/track/click, /api/track/watching, /api/admin/live, /api/admin/stats-detail, /api/admin/title-viewers, /api/hero-picks, /api/admin/waitlist...).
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
    '#lk10-live{display:flex;gap:20px;flex-wrap:wrap;margin-bottom:25px}#lk10-live>.l10x-card{flex:1;min-width:300px}' +
    '.l10x-card{background:linear-gradient(160deg,#171822,#12131b);border:1px solid #2a2b36;border-radius:16px;padding:15px;box-shadow:0 4px 10px rgba(0,0,0,.2);box-sizing:border-box}' +
    '.l10x-card>h3{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:18px;color:#ddd}' +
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
      '<div class="l10x-card fxd-card" id="l10l-now"><h3 class="fxd-h"><i class="fas fa-circle l10l-dot"></i> En ce moment<span class="l10l-count" id="l10l-now-n"></span><i class="fas fa-chevron-down fxd-chev"></i></h3>' +
      '<div class="l10l-tabs" data-w="now">' + tabs('now') + '</div><div class="l10l-sum" id="l10l-now-sum"></div><div class="users-list-box" id="l10l-now-list"><div class="l10l-empty">Chargement…</div></div></div>' +
      '<div class="l10x-card fxd-card" id="l10l-top"><h3 class="fxd-h"><i class="fas fa-fire" style="color:#e67e22"></i> Les plus cliqués<span class="l10l-count" id="l10l-top-n"></span><i class="fas fa-chevron-down fxd-chev"></i></h3>' +
      '<div class="l10l-tabs" data-w="top">' + tabs('top') + '</div><div class="users-list-box" id="l10l-top-list"><div class="l10l-empty">Chargement…</div></div></div>';
    var after = $('fxd-adv') || m.querySelector('.stat-cards');
    if (after) after.after(w); else { var g = m.querySelector('.charts-grid'); if (g) g.before(w); else m.appendChild(w); }
    w.addEventListener('click', function (e) {
      var b = e.target.closest('.l10l-tabs button');
      if (b) { var wh = b.parentNode.dataset.w; S[wh] = b.dataset.k; b.parentNode.innerHTML = tabs(wh); render(); return; }
      var hh = e.target.closest('.l10x-card > h3'); if (hh) { hh.parentNode.classList.toggle('fxd-closed'); return; }
      var it = e.target.closest('.l10l-it[data-id]');
      if (!it || !it.dataset.id) return;
      if (it.closest('#l10l-top')) openViewers(it.dataset.id, (it.querySelector('.l10l-ti') || {}).firstChild ? it.querySelector('.l10l-ti').firstChild.textContent : '');   // plus cliqués : qui l'a vu
      else openTitle(it.dataset.id);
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
    try { build(); buildHero(); buildWait(); setTimeout(function () { build(); buildHero(); buildWait(); refresh(); }, 300); } catch (e) { console.warn('lk10-live', e); }
    return r;
  };
  setInterval(refresh, 15000);

  /* ============================== 5. GRAND CARROUSEL DE L'ACCUEIL ==============================
     Par défaut le site choisit seul (nouveautés + 1 film + 1 série au hasard). L'admin peut AJOUTER des titres en plus et choisir leur place
     (place 1 = première slide). Si une sélection existe déjà dans le carrousel par défaut, elle est simplement déplacée à la place choisie.
     Liste vide = comportement par défaut. */

  /* ============================== 6. INSCRIPTIONS & INVITATIONS (liste d'attente) ==============================
     Mode « Ouvertes » : inscription avec le code Discord (comme avant). Mode « Sur invitation » : il faut un code d'invitation à usage unique.
     Les visiteurs demandent une invitation (lk10-waitlist.js) ; ici tu acceptes (code créé + envoyé par e-mail) ou tu refuses. */
  var W = { mode: 'open', requests: [], invites: [] }, wLoaded = false;
  var wst = document.createElement('style');
  wst.textContent =
    '#lk10-wl-card{margin-bottom:20px}.l10w-sec{margin:14px 0 8px;color:var(--primary,#ffde00);font-weight:bold;font-size:13px}' +
    '.l10w-mode{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px;font-size:13px;color:#bbb}' +
    '.l10w-mode button{background:#1f1f1f;color:#bbb;border:1px solid #333;border-radius:999px;padding:7px 14px;cursor:pointer;font-family:inherit;font-size:13px}' +
    '.l10w-mode button.on{background:var(--primary,#ffde00);color:#000;border-color:var(--primary,#ffde00);font-weight:bold}' +
    '.l10w-gen{display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:13px;color:#ccc}.l10w-gen label{display:flex;align-items:center;gap:6px;cursor:pointer}' +
    '.l10w-gen select{background:#1f1f1f;color:#fff;border:1px solid #333;border-radius:6px;padding:6px;font-family:inherit}' +
    '.l10w-btn{border:0;border-radius:999px;padding:8px 15px;font-weight:bold;cursor:pointer;font-family:inherit;font-size:13px;background:var(--primary,#ffde00);color:#000}' +
    '.l10w-btn.gr{background:#222;color:#ddd;border:1px solid #444}.l10w-btn.ok{background:#2ecc71}.l10w-btn.no{background:#e74c3c;color:#fff}.l10w-btn:disabled{opacity:.5;cursor:default}' +
    '.l10w-req{padding:10px;border-radius:8px;background:rgba(255,255,255,.04);margin-bottom:6px}.l10w-req .h{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:14px;color:#eee}' +
    '.l10w-req .h small{color:#888}.l10w-req .m{font-size:12px;color:#aaa;font-style:italic;margin:5px 0 0}.l10w-req .b{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}' +
    '.l10w-code{margin:10px 0;padding:12px;border:1px dashed var(--primary,#ffde00);border-radius:10px;background:rgba(255,222,0,.06);font-size:13px;color:#ddd}' +
    '.l10w-code code{display:inline-block;font-size:20px;letter-spacing:2px;color:var(--primary,#ffde00);font-weight:bold;margin:0 8px 4px 0}' +
    '.l10w-code .n{font-size:12px;color:#aaa;margin-top:4px}.l10w-card details{margin-top:10px}.l10w-card summary{cursor:pointer;color:#bbb;font-size:13px}' +
    '.l10w-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:7px 8px;border-radius:6px;background:rgba(255,255,255,.03);margin-top:5px;font-size:12px;color:#ccc}' +
    '.l10w-row .s{margin-left:auto;color:#999}.l10w-row .vip{color:#f1c40f;font-weight:bold}';
  document.head.appendChild(wst);

  var wApi = function (path, method, body) {
    var o = { method: method || 'GET', headers: { authorization: tok() } };
    if (body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    return fetch(API_URL + path, o).then(function (r) { return r.json().catch(function () { return {}; }); });
  };
  var fdate = function (d) { try { return d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : ''; } catch (e) { return ''; } };
  function wStatus(msg, cls) { var e = $('l10w-st'); if (e) { e.textContent = msg || ''; e.className = 'l10h-st ' + (cls || ''); } }
  function wOpts() { var pr = (($('l10w-prof') || {}).value === '2') ? 2 : 1; return { profiles: pr, vip: pr === 2 || !!($('l10w-vip') || {}).checked, days: parseInt(($('l10w-days') || {}).value, 10), sendEmail: !!($('l10w-mail') || {}).checked }; }
  function wShowCode(code, note) {
    var b = $('l10w-codebox'); if (!b) return;
    b.innerHTML = '<div class="l10w-code"><code>' + esc(code) + '</code><button type="button" class="l10w-btn gr" data-copy="' + esc(code) + '"><i class="fas fa-copy"></i> Copier</button>' +
      '<div class="n">' + esc(note || '') + ' Note-le maintenant : le code ne sera plus jamais affiché en entier.</div></div>';
  }
  function wRender() {
    if (!$('l10w-pend')) return;
    var pend = W.requests.filter(function (r) { return r.status === 'pending'; }), done = W.requests.filter(function (r) { return r.status !== 'pending'; });
    $('l10w-n').textContent = pend.length ? '· ' + pend.length + ' en attente' : '· aucune demande';
    document.querySelectorAll('#lk10-wl-card .l10w-mode button').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === W.mode); });
    $('l10w-modehelp').textContent = W.mode === 'invite'
      ? "Mode actuel : sur invitation. Sans clé (invitation LK10-…, clé VIP ou ancien code VIPLK10), pas de compte. Les membres existants se connectent normalement."
      : "Mode actuel : ouvert. Le code est facultatif : sans code, on crée un compte gratuit.";
    $('l10w-pend').innerHTML = pend.length ? pend.map(function (r) {
      return '<div class="l10w-req" data-id="' + esc(r.id) + '"><div class="h"><b>' + esc(r.username || 'Pseudo non précisé') + '</b><span>' + esc(r.email) + '</span><small>' + fdate(r.createdAt) + '</small></div>' +
        (r.message ? '<div class="m">« ' + esc(r.message) + ' »</div>' : '') +
        '<div class="b"><button type="button" class="l10w-btn ok" data-act="approve"><i class="fas fa-check"></i> Accepter</button><button type="button" class="l10w-btn no" data-act="refuse"><i class="fas fa-times"></i> Refuser</button></div></div>';
    }).join('') : '<div class="l10l-empty">Aucune demande en attente.</div>';
    $('l10w-done').innerHTML = done.length ? done.map(function (r) {
      return '<div class="l10w-row" data-id="' + esc(r.id) + '"><span style="color:' + (r.status === 'approved' ? '#2ecc71' : '#e74c3c') + '">' + (r.status === 'approved' ? '✔ Acceptée' : '✖ Refusée') + '</span><b>' + esc(r.username || '—') + '</b><span>' + esc(r.email) + '</span>' +
        '<span class="s">' + fdate(r.decidedAt || r.createdAt) + '</span>' + (r.status === 'approved' ? '<button type="button" class="l10w-btn gr" data-act="approve" title="Créer un nouveau code (l\'ancien est annulé)">Nouveau code</button>' : '') + '<button type="button" class="l10w-btn gr" data-act="del" title="Supprimer">🗑</button></div>';
    }).join('') : '<div class="l10l-empty">Rien pour le moment.</div>';
    var now = Date.now();
    $('l10w-codes').innerHTML = W.invites.length ? W.invites.map(function (i) {
      var exp = i.expiresAt ? new Date(i.expiresAt).getTime() : 0, state = i.used ? '<span style="color:#2ecc71">Utilisé par ' + esc(i.usedBy) + ' (' + fdate(i.usedAt) + ')</span>' : (exp && exp < now ? '<span style="color:#888">Expiré / annulé</span>' : '<span style="color:var(--primary,#ffde00)">Valable' + (exp ? " jusqu'au " + fdate(exp) : ' sans limite') + '</span>');
      return '<div class="l10w-row"><b>…' + esc(i.hint) + '</b>' + (i.vip ? '<span class="vip">VIP' + (i.profiles === 2 ? ' DUO' : '') + '</span>' : '') + '<span>' + esc(i.label || i.email || '') + '</span><span class="s">' + state + '</span>' +
        (!i.used && !(exp && exp < now) ? '<button type="button" class="l10w-btn gr" data-revoke="' + esc(i.id) + '">Annuler</button>' : '') + '</div>';
    }).join('') : '<div class="l10l-empty">Aucun code créé pour le moment.</div>';
  }
  function wLoad() {
    wApi('/api/admin/waitlist').then(function (d) {
      if (!d || !d.success) throw new Error((d && d.message) || 'Le serveur doit être mis à jour (server.js).');
      W = { mode: d.mode, requests: d.requests || [], invites: d.invites || [] }; wLoaded = true; wStatus(''); wRender();
    }).catch(function (e) { wStatus(e.message || 'Erreur de chargement.', 'err'); });
  }
  function buildWait() {
    var ex = $('lk10-wl-card'); if (ex && document.contains(ex)) return;
    var m = document.querySelector('#analytics-overlay .analytics-modal'); if (!m) return;
    var card = document.createElement('div'); card.id = 'lk10-wl-card'; card.className = 'l10x-card fxd-card l10w-card';
    card.innerHTML = '<h3 class="fxd-h"><i class="fas fa-ticket-alt" style="color:var(--primary,#ffde00)"></i> Inscriptions &amp; invitations<span class="l10l-count" id="l10w-n"></span><i class="fas fa-chevron-down fxd-chev"></i></h3>' +
      '<div class="l10w-mode"><span>Inscriptions :</span><button type="button" data-mode="open">Ouvertes (code facultatif)</button><button type="button" data-mode="invite">Sur invitation uniquement</button></div>' +
      '<p class="l10h-help" id="l10w-modehelp"></p>' +
      '<div class="l10w-sec">Options des codes</div>' +
      '<div class="l10w-gen"><label><input type="checkbox" id="l10w-vip"> Compte VIP</label><select id="l10w-prof"><option value="1">Solo (1 profil)</option><option value="2">Duo (2 profils)</option></select><select id="l10w-days"><option value="7">Valable 7 jours</option><option value="30">Valable 30 jours</option><option value="0">Sans limite</option></select>' +
      '<label><input type="checkbox" id="l10w-mail" checked> Envoyer par e-mail (si accepté)</label><button type="button" class="l10w-btn" id="l10w-gen"><i class="fas fa-plus"></i> Créer un code libre</button></div>' +
      '<div id="l10w-codebox"></div><div class="l10h-st" id="l10w-st"></div>' +
      '<div class="l10w-sec">Demandes en attente</div><div id="l10w-pend"><div class="l10l-empty">Chargement…</div></div>' +
      '<details><summary>Historique des demandes</summary><div id="l10w-done"></div></details>' +
      '<details><summary>Codes créés</summary><div id="l10w-codes"></div></details>';
    var tools = $('fxd-tools'); if (tools) tools.after(card); else m.appendChild(card);
    card.addEventListener('click', function (e) {
      var hh = e.target.closest('h3'); if (hh) { card.classList.toggle('fxd-closed'); return; }
      var cp = e.target.closest('[data-copy]');
      if (cp) { try { navigator.clipboard.writeText(cp.dataset.copy); cp.innerHTML = '<i class="fas fa-check"></i> Copié'; } catch (er) { prompt('Copie le code :', cp.dataset.copy); } return; }
      var md = e.target.closest('[data-mode]');
      if (md) { wStatus('Enregistrement…'); wApi('/api/admin/signup-mode', 'POST', { mode: md.dataset.mode }).then(function (d) { if (d && d.success) { W.mode = d.mode; wRender(); wStatus('Mode enregistré ✔', 'ok'); } else wStatus('Erreur', 'err'); }); return; }
      var rv = e.target.closest('[data-revoke]');
      if (rv) { wApi('/api/admin/invites/' + rv.dataset.revoke + '/revoke', 'POST', {}).then(wLoad); return; }
      if (e.target.closest('#l10w-gen')) {
        var o = wOpts(); wStatus('Création…');
        wApi('/api/admin/invites', 'POST', { count: 1, vip: o.vip, profiles: o.profiles, days: o.days, label: 'Code libre' }).then(function (d) {
          if (!d || !d.success) return wStatus('Erreur (le serveur est-il à jour ?)', 'err');
          wShowCode(d.codes[0], o.vip ? 'Code VIP à usage unique.' : 'Code à usage unique.'); wStatus(''); wLoad();
        }); return;
      }
      var act = e.target.closest('[data-act]'); if (!act) return;
      var row = act.closest('[data-id]'); if (!row) return;
      var id = row.dataset.id, a = act.dataset.act;
      if (a === 'approve') {
        var o2 = wOpts(); act.disabled = true; wStatus('Création du code…');
        wApi('/api/admin/waitlist/' + id + '/approve', 'POST', { vip: o2.vip, profiles: o2.profiles, days: o2.days || 7, sendEmail: o2.sendEmail }).then(function (d) {
          if (!d || !d.success) { act.disabled = false; return wStatus((d && d.message) || 'Erreur', 'err'); }
          wShowCode(d.code, d.emailed ? 'E-mail envoyé ✔ — ' : (o2.sendEmail ? "L'e-mail n'a pas pu partir : envoie-lui le code toi-même. " : 'Aucun e-mail envoyé (case décochée). '));
          wStatus('Demande acceptée ✔', 'ok'); wLoad();
        });
      } else if (a === 'refuse') {
        if (!confirm('Refuser cette demande ?')) return;
        wApi('/api/admin/waitlist/' + id + '/refuse', 'POST', { notify: false }).then(function () { wLoad(); });
      } else if (a === 'del') {
        if (!confirm('Supprimer cette demande de la liste ?')) return;
        wApi('/api/admin/waitlist/' + id, 'DELETE').then(function () { wLoad(); });
      }
    });
    wLoad();
  }

  var HP = [];                // sélection enregistrée : [{ id, pos }]
  var HD = null;              // brouillon en cours d'édition (admin)
  var HPmax = 8;
  function moviesList() { try { return moviesDB || []; } catch (e) { return []; } }
  function findMovie(id) { return moviesList().find(function (x) { return x && x.id === id; }); }
  function applyPicks() {
    if (!HP.length) return false;
    var list; try { list = heroMovies.slice(); } catch (e) { return false; }
    var before = list.map(function (m) { return m.id; }).join('|');
    HP.slice().sort(function (a, b) { return a.pos - b.pos; }).forEach(function (p) {
      var m = findMovie(p.id); if (!m) return;
      list = list.filter(function (x) { return x.id !== m.id; });
      list.splice(Math.max(0, Math.min(list.length, p.pos - 1)), 0, m);
    });
    try { heroMovies = list; } catch (e) { return false; }
    return before !== list.map(function (m) { return m.id; }).join('|');
  }
  var oHeroR = window.renderHeroCarousel;
  if (typeof oHeroR === 'function') window.renderHeroCarousel = function () {
    try { applyPicks(); } catch (e) { console.warn('lk10-live hero', e); }
    return oHeroR.apply(this, arguments);
  };
  function rerenderHero() { try { if (document.getElementById('hero-slides-container') && applyPicks()) window.renderHeroCarousel(); } catch (e) {} }
  function loadPicks(cb) {
    fetch(API_URL + '/api/hero-picks').then(function (r) { return r.json(); }).then(function (d) {
      HP = d && d.success && Array.isArray(d.picks) ? d.picks : []; if (cb) cb(); else rerenderHero();
    }).catch(function () { if (cb) cb(); });
  }
  loadPicks();

  var hst = document.createElement('style');
  hst.textContent =
    '#lk10-hero-card{margin-bottom:20px}.l10h-help{font-size:12px;color:#999;line-height:1.45;margin:0 0 10px}' +
    '.l10h-row{display:flex;align-items:center;gap:10px;padding:8px;border-radius:8px;background:rgba(255,255,255,.04);margin-bottom:6px}' +
    '.l10h-row select{background:#1f1f1f;color:#fff;border:1px solid #333;border-radius:6px;padding:6px;font-family:inherit}' +
    '.l10h-row .t{flex:1;min-width:0;color:#eee;font-weight:bold;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.l10h-row .t small{color:#888;font-weight:normal}' +
    '.l10h-row button,.l10h-res button{background:transparent;color:#e74c3c;border:1px solid #444;border-radius:6px;padding:5px 9px;cursor:pointer;font-family:inherit}' +
    '.l10h-res button{color:var(--primary,#ffde00);width:100%;text-align:left;margin-bottom:4px;padding:8px 10px;color:#ddd}.l10h-res button:hover{border-color:var(--primary,#ffde00);color:#fff}' +
    '#l10h-q{width:100%;box-sizing:border-box;background:#1f1f1f;border:1px solid #333;color:#fff;border-radius:8px;padding:10px 12px;font-size:14px;margin:8px 0}' +
    '.l10h-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.l10h-act button{border:0;border-radius:999px;padding:9px 16px;font-weight:bold;cursor:pointer;font-family:inherit}' +
    '#l10h-save{background:var(--primary,#ffde00);color:#000}#l10h-reset{background:#222;color:#ddd;border:1px solid #444}.l10h-st{font-size:12px;margin-top:8px;color:#aaa}.l10h-st.err{color:#e74c3c}.l10h-st.ok{color:#2ecc71}';
  document.head.appendChild(hst);

  function hStatus(msg, cls) { var e = $('l10h-st'); if (e) { e.textContent = msg || ''; e.className = 'l10h-st ' + (cls || ''); } }
  function hRender() {
    var l = $('l10h-list'); if (!l || !HD) return;
    var n = $('l10h-n'); if (n) n.textContent = HD.length ? '· ' + HD.length + ' ajouté' + (HD.length > 1 ? 's' : '') : '· par défaut';
    l.innerHTML = HD.length ? HD.map(function (p, i) {
      var m = findMovie(p.id), opts = '';
      for (var k = 1; k <= HPmax; k++) opts += '<option value="' + k + '"' + (k === p.pos ? ' selected' : '') + '>Place ' + k + '</option>';
      return '<div class="l10h-row"><select data-i="' + i + '">' + opts + '</select><div class="t">' + esc(m ? m.title : p.id) + ' <small>' + (m ? esc((m.year || '') + ' · ' + (m.type === 'serie' ? 'Série' : 'Film')) : 'introuvable') + '</small></div><button type="button" data-rm="' + i + '" title="Retirer">✕</button></div>';
    }).join('') : '<div class="l10l-empty">Aucun titre ajouté : le carrousel est celui par défaut.</div>';
  }
  function hSearch() {
    var q = ($('l10h-q').value || '').toLowerCase().trim(), r = $('l10h-res'); if (!r) return;
    if (q.length < 2) { r.innerHTML = ''; return; }
    var have = {}; (HD || []).forEach(function (p) { have[p.id] = 1; });
    var res = moviesList().filter(function (m) { return m && m.id && m.type !== 'saga' && !have[m.id] && String(m.title || '').toLowerCase().indexOf(q) > -1; }).slice(0, 8);
    r.innerHTML = res.length ? res.map(function (m) { return '<button type="button" data-add="' + esc(m.id) + '"><i class="fas fa-plus"></i> ' + esc(m.title) + ' <small style="color:#888">' + esc((m.year || '') + ' · ' + (m.type === 'serie' ? 'Série' : 'Film')) + '</small></button>'; }).join('') : '<div class="l10l-empty">Aucun résultat.</div>';
  }
  function hSave(list, okMsg) {
    hStatus('Enregistrement…');
    fetch(API_URL + '/api/admin/hero-picks', { method: 'POST', headers: { 'Content-Type': 'application/json', authorization: tok() }, body: JSON.stringify({ picks: list }) })
      .then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
        if (!d || !d.success) throw new Error((d && d.message) || 'Erreur (le serveur est-il à jour ?)');
        HP = d.picks || []; HD = HP.map(function (p) { return { id: p.id, pos: p.pos }; }); hRender();
        hStatus(okMsg + ' Va sur l\'accueil pour le voir.', 'ok');
        try { if (!HP.length) { /* retour au défaut : le prochain chargement de l'accueil retrouve le tirage normal */ } else rerenderHero(); } catch (e) {}
      }).catch(function (e) { hStatus(e.message || 'Erreur de connexion.', 'err'); });
  }
  function buildHero() {
    var ex = $('lk10-hero-card'); if (ex && document.contains(ex)) return;
    var m = document.querySelector('#analytics-overlay .analytics-modal'); if (!m) return;
    var card = document.createElement('div'); card.id = 'lk10-hero-card'; card.className = 'l10x-card fxd-card';
    card.innerHTML = '<h3 class="fxd-h"><i class="fas fa-images" style="color:var(--primary,#ffde00)"></i> Grand carrousel de l\'accueil<span class="l10l-count" id="l10h-n"></span><i class="fas fa-chevron-down fxd-chev"></i></h3>' +
      '<p class="l10h-help">Par défaut le carrousel se compose tout seul (les nouveautés + un film et une série au hasard). Ici tu peux <b>ajouter</b> des films / séries en plus et choisir leur <b>place</b> (place 1 = première image). Si tu n\'ajoutes rien, rien ne change.</p>' +
      '<div id="l10h-list"><div class="l10l-empty">Chargement…</div></div>' +
      '<input type="text" id="l10h-q" placeholder="Chercher un film ou une série à ajouter…" autocomplete="off"><div class="l10h-res" id="l10h-res"></div>' +
      '<div class="l10h-act"><button type="button" id="l10h-save"><i class="fas fa-save"></i> Enregistrer</button><button type="button" id="l10h-reset"><i class="fas fa-undo"></i> Revenir au défaut</button></div><div class="l10h-st" id="l10h-st"></div>';
    var tools = $('fxd-tools'); if (tools) tools.after(card); else m.appendChild(card);
    card.addEventListener('click', function (e) {
      var hh = e.target.closest('h3'); if (hh && !e.target.closest('button,input,select')) { card.classList.toggle('fxd-closed'); return; }
      var rm = e.target.closest('[data-rm]'); if (rm) { HD.splice(+rm.dataset.rm, 1); hRender(); hStatus('Modifié — pense à enregistrer.'); return; }
      var ad = e.target.closest('[data-add]');
      if (ad) { if (HD.length >= HPmax) return hStatus('Maximum ' + HPmax + ' titres.', 'err'); var used = {}; HD.forEach(function (p) { used[p.pos] = 1; }); var pos = 1; while (used[pos] && pos < HPmax) pos++; HD.push({ id: ad.dataset.add, pos: pos }); $('l10h-q').value = ''; $('l10h-res').innerHTML = ''; hRender(); hStatus('Ajouté — choisis sa place puis enregistre.'); return; }
      if (e.target.closest('#l10h-save')) return hSave(HD, 'Carrousel enregistré ✔');
      if (e.target.closest('#l10h-reset')) { HD = []; hRender(); return hSave([], 'Carrousel remis par défaut ✔'); }
    });
    card.addEventListener('change', function (e) { var s = e.target.closest('select[data-i]'); if (s && HD[+s.dataset.i]) { HD[+s.dataset.i].pos = +s.value; hStatus('Modifié — pense à enregistrer.'); } });
    card.addEventListener('input', function (e) { if (e.target.id === 'l10h-q') hSearch(); });
    loadPicks(function () { HD = HP.map(function (p) { return { id: p.id, pos: p.pos }; }); hRender(); });
  }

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
  var VW = null;   // { id, title, data }
  function ago(d) { if (!d) return ''; var m = Math.round((Date.now() - new Date(d).getTime()) / 60000); return m < 1 ? "à l'instant" : m < 60 ? 'il y a ' + m + ' min' : m < 1440 ? 'il y a ' + Math.floor(m / 60) + ' h' : 'il y a ' + Math.floor(m / 1440) + ' j'; }
  function renderViewers() {
    var L = $('l10d-l'); if (!VW || !VW.data) return;
    var q = ($('l10d-q').value || '').toLowerCase().trim(), d = VW.data, hit = function (u) { return !q || String(u.username).toLowerCase().indexOf(q) > -1; };
    var w = d.watchers.filter(hit), cl = d.clickers.filter(hit);
    var row = function (u, right) { return '<div class="l10d-row"><img class="l10l-av" style="width:30px;height:30px" src="' + esc(pic(u.pic)) + '" alt=""><b>' + esc(u.username) + '</b><span class="l10d-n">' + right + '</span></div>'; };
    var pl = function (n, w) { return n + ' ' + w + (n > 1 ? 's' : ''); };
    var wRight = function (u) {
      if (u.legacy) return pl(u.n, 'lecture') + ' <small style="opacity:.6">(ancien, sans date)</small>';
      return pl(u.n, 'lecture') + (u.episodes > 1 ? ' · ' + pl(u.episodes, 'épisode') : '') + ' · ' + ago(u.last);
    };
    var unn = d.unnamed || 0;
    $('l10d-s').textContent = d.watchers.length + ' membre' + (d.watchers.length > 1 ? 's' : '') + ' ont lancé la lecture · ' + (d.total || 0) + ' clic' + ((d.total || 0) > 1 ? 's' : '') + ' sur la fiche' + (d.clickers.length ? ' (' + d.clickers.length + ' membre' + (d.clickers.length > 1 ? 's' : '') + ')' : '');
    L.innerHTML =
      '<div style="margin:2px 0 8px;color:var(--primary,#ffde00);font-weight:bold;font-size:13px"><i class="fas fa-play-circle"></i> Ont lancé la lecture</div>' +
      (w.length ? w.map(function (u) { return row(u, wRight(u)); }).join('') : '<div class="l10d-empty">Personne n\'a lancé la lecture pour le moment.</div>') +
      '<div style="margin:14px 0 8px;color:var(--primary,#ffde00);font-weight:bold;font-size:13px"><i class="fas fa-hand-pointer"></i> Ont cliqué sur la fiche</div>' +
      (cl.length ? cl.map(function (u) { return row({ username: u.username, pic: '' }, pl(u.n, 'clic') + (u.legacy ? ' <small style="opacity:.6">(ancien)</small>' : '') + ' · ' + ago(u.last)); }).join('') : '<div class="l10d-empty">Aucun clic nominatif pour le moment.</div>') +
      (unn ? '<div class="l10d-empty" style="margin-top:8px">+ ' + pl(unn, 'clic') + ' ancien' + (unn > 1 ? 's' : '') + ' dont le nom n\'a pas été gardé (avant la mise à jour).</div>' : '') +
      '<div style="text-align:center;margin-top:14px"><button type="button" class="l10l-open" style="background:var(--primary,#ffde00);color:#000;border:0;border-radius:999px;padding:9px 18px;font-weight:bold;cursor:pointer;font-family:inherit"><i class="fas fa-external-link-alt"></i> Ouvrir la fiche</button></div>';
    var ob = L.querySelector('.l10l-open'); if (ob) ob.onclick = function () { $('l10d-modal').classList.remove('open'); openTitle(VW.id); };
  }
  function openViewers(id, title) {
    detView = 'viewers'; var m = modal();
    var TM = titleMap(); VW = { id: id, title: TM[id] || title || id, data: null };
    $('l10d-h').innerHTML = '<i class="fas fa-fire" style="color:#e67e22"></i> ' + esc(VW.title);
    $('l10d-q').value = ''; $('l10d-s').textContent = ''; $('l10d-l').innerHTML = '<div class="l10d-empty">Chargement…</div>';
    m.classList.add('open');
    fetch(API_URL + '/api/admin/title-viewers/' + encodeURIComponent(id), { headers: { authorization: tok() } }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
      if (!d || !d.success) throw new Error((d && d.message) || 'Le serveur doit être mis à jour (server.js).');
      if (VW && VW.id === id) { VW.data = d; renderViewers(); }
    }).catch(function (e) { $('l10d-l').innerHTML = '<div class="l10d-empty">' + esc(e.message || 'Erreur de chargement.') + '</div>'; });
  }
  function renderDetail() {
    if (detView === 'viewers') return renderViewers();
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
      var by = {}; d.lists.forEach(function (l) { var o = l.owner || 'inconnu'; (by[o] = by[o] || []).push(l); });
      var owners = Object.keys(by).sort(function (x, y) { return by[y].length - by[x].length || x.localeCompare(y); });
      var pubN = d.lists.filter(function (l) { return l.isPublic; }).length;
      sub = owners.length + ' membre' + (owners.length > 1 ? 's' : '') + ' · ' + d.lists.length + ' liste' + (d.lists.length > 1 ? 's' : '') + ' (' + pubN + ' publique' + (pubN > 1 ? 's' : '') + ', ' + (d.lists.length - pubN) + ' privée' + (d.lists.length - pubN > 1 ? 's' : '') + ') — en tant qu\'admin tu vois aussi les listes privées';
      h = owners.map(function (o) {
        var all = by[o], ownerHit = has(o), ls = ownerHit ? all : all.filter(function (l) { return has(l.name) || has(titles(l.items)); });
        if (!ls.length) return '';
        var nt = all.reduce(function (s, l) { return s + l.items.length; }, 0);
        return '<details class="l10d-d"' + (q ? ' open' : '') + '><summary><i class="fas fa-user" style="color:var(--primary,#ffde00)"></i><b>' + esc(o) + '</b><span class="l10d-n">' + all.length + ' liste' + (all.length > 1 ? 's' : '') + ' · ' + nt + ' titre' + (nt > 1 ? 's' : '') + '</span></summary>' +
          '<div style="padding:6px 10px 8px">' + ls.map(function (l) {
            return '<details class="l10d-d" style="background:rgba(255,255,255,.03)"' + (q ? ' open' : '') + '><summary><i class="fas fa-list" style="color:#888"></i><b>' + esc(l.name) + '</b>' +
              '<span class="l10d-bd" style="color:' + (l.isPublic ? '#2ecc71' : '#888') + '">' + (l.isPublic ? 'Publique' : 'Privée') + '</span><span class="l10d-n">' + l.items.length + ' titre' + (l.items.length > 1 ? 's' : '') + '</span></summary>' + itemsHtml(l.items) + '</details>';
          }).join('') + '</div></details>';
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
