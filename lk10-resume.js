/* Ciné LK10 — lk10-resume.js : plus de retour à l'écran de chargement après une pub (application installée sur l'écran d'accueil)
   Problème : quand une pub s'ouvre (lecteur Vidzy / Uqload, popunder...), l'application installée est mise en veille ; au retour,
   le système la RECHARGE → écran de chargement, et on perd le film.
   Maintenant :
     • le site note en permanence le titre ouvert (film / épisode / langue / lecteur) ;
     • si la page est rechargée dans les 30 minutes alors qu'un titre était ouvert, l'écran de chargement et « Qui regarde ? » sont sautés
       et le titre est rouvert tout seul ;
     • si l'étape pub (2/2) était déjà faite, elle n'est pas redemandée.
     • fermer le lecteur à la main efface cette mémoire : la fois suivante, le site démarre normalement.
   À ajouter dans index.html, JUSTE APRÈS le petit <script> « retour depuis vip.html » et AVANT lk10-profiles.js :
       <script src="lk10-resume.js"></script>                                                                          */
(function () {
  'use strict';
  var KEY = 'lk10_resume', MAX = 30 * 60000, TOKEN = 'monBadgeCineLK10', gp = false;
  var $ = function (id) { return document.getElementById(id); };
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function read() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o && o.id && o.t && Date.now() - o.t < MAX && localStorage.getItem(TOKEN)) return o;
    } catch (e) {}
    return null;
  }
  var st = read();
  if (!st) clear();

  /* ---------- 1) Démarrage après rechargement : on saute l'écran de chargement et « Qui regarde ? » ---------- */
  if (st) {
    try { sessionStorage.setItem('lk10_pf_ok', '1'); } catch (e) {}
    try {
      var c = $('cover-page');
      if (c) {
        var v = $('cover-video');
        if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} v.remove(); }
        c.style.transition = 'none'; c.classList.add('is-loading');
        setTimeout(function () { try { finishCover(); } catch (e) { c.style.display = 'none'; } }, 0);
      }
    } catch (e) {}
  }

  /* ---------- 2) On note le titre ouvert ---------- */
  function snap() {
    try {
      var o = $('player-overlay');
      if (!o || getComputedStyle(o).display === 'none' || !currentMovie) return;
      localStorage.setItem(KEY, JSON.stringify({ id: currentMovie.id, ep: currentEpisodeIndex, lang: currentLanguage, server: currentServer, gp: gp, t: Date.now() }));
    } catch (e) {}
  }
  setInterval(snap, 2000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) snap(); });
  window.addEventListener('pagehide', snap);

  function hook() {
    if (typeof window.openP !== 'function' || typeof window.closeP !== 'function') return setTimeout(hook, 250);
    var oOpen = window.openP, oClose = window.closeP;
    window.openP = function () { gp = !!window.__lk10ResumeFree; return oOpen.apply(this, arguments); };
    window.closeP = function () { gp = false; clear(); return oClose.apply(this, arguments); };
    setTimeout(snap, 500);
  }
  hook();

  /* l'étape pub vient d'être faite (appelé par lk10-adgate.js) : on s'en souvient pour ne pas la redemander */
  window.LK10Resume = { passed: function () { gp = true; snap(); }, clear: clear };

  /* ---------- 3) Réouverture automatique du titre ---------- */
  if (!st) return;
  var tries = 0, iv = setInterval(function () {
    if (++tries > 80) { clearInterval(iv); return; }
    try {
      if (typeof hasAccess === 'undefined' || !hasAccess) return;
      if (!moviesDB || !moviesDB.length || typeof window.openP !== 'function') return;
      var pf = $('pf-gate'); if (pf && pf.classList.contains('open')) return;
      var cv = $('cover-page'); if (cv && getComputedStyle(cv).display !== 'none') return;
      clearInterval(iv);
      if (!moviesDB.some(function (m) { return m.id === st.id; })) { clear(); return; }
      window.__lk10ResumeFree = !!st.gp;                     // lu (puis remis à zéro) par lk10-adgate.js
      window.openP(st.id, typeof st.ep === 'number' ? st.ep : null);
      window.__lk10ResumeFree = false;
      setTimeout(function () {
        try {
          var sel = $('language-select');
          if (st.lang && sel && sel.value !== st.lang && Array.prototype.some.call(sel.options, function (o) { return o.value === st.lang; })) { sel.value = st.lang; changeLanguage(); }
          if (st.server && st.server !== 'premium' && st.server !== currentServer) changeServer(st.server);
        } catch (e) {}
      }, 300);
    } catch (e) {}
  }, 400);
})();
