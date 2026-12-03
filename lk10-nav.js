/* Ciné LK10 — lk10-nav.js : BOUTON RETOUR du navigateur / du téléphone / de la télécommande
   Avant : le site n'ajoutait rien à l'historique du navigateur, donc « Retour » = on quittait le site.
   Maintenant, « Retour » fait ce qu'on attend, dans cet ordre :
     1) ferme la fenêtre ouverte par-dessus (lecteur, bande-annonce, notifications, paramètres, fiche acteur, demandes, panels admin,
        « Demander une invitation », menu mobile...)
     2) puis ramène à l'accueil depuis une autre page (catalogue, profil, wishboard, sagas, fiche saga)
     3) puis, tout en haut sur l'accueil : un message « Appuie encore une fois sur Retour pour quitter » (2e appui = on quitte vraiment)
   Le mode cinéma (lk10-cinema.js) garde sa propre gestion : Retour quitte d'abord le plein écran, puis ferme le lecteur.
   À ajouter dans index.html, TOUT EN DERNIER (après lk10-vip-admin.js) :  <script src="lk10-nav.js"></script> */
(function () {
  'use strict';
  if (!window.history || !history.pushState) return;
  var de = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var vis = function (id) { var e = $(id); return !!e && getComputedStyle(e).display !== 'none'; };
  var hasCls = function (id, c) { var e = $(id); return !!e && e.classList.contains(c); };
  var call = function (name) { try { if (typeof window[name] === 'function') { window[name](); return true; } } catch (e) { console.warn('lk10-nav', name, e); } return false; };
  var hide = function (id) { var e = $(id); if (e) e.style.display = 'none'; };

  /* ---------- Les « couches » qu'on peut fermer, de la plus haute à la plus basse ---------- */
  var LAYERS = [
    { open: function () { return hasCls('wl-modal', 'open'); }, close: function () { $('wl-modal').classList.remove('open'); } },
    { open: function () { return hasCls('vipk-modal', 'open'); }, close: function () { $('vipk-modal').classList.remove('open'); } },
    { open: function () { return !!$('pf-edit'); }, close: function () { var e = $('pf-edit'); if (e) e.remove(); } },
    { open: function () { return hasCls('pf-manage', 'open'); }, close: function () { $('pf-manage').classList.remove('open'); } },
    { open: function () { return hasCls('dc-modal', 'open'); }, close: function () { $('dc-modal').classList.remove('open'); } },
    { open: function () { return vis('trailer-overlay'); }, close: function () { call('closeTrailer') || hide('trailer-overlay'); } },
    { open: function () { return vis('notifications-overlay'); }, close: function () { call('closeNotifications') || hide('notifications-overlay'); } },
    { open: function () { return vis('settings-overlay'); }, close: function () { hide('settings-overlay'); } },
    { open: function () { return vis('wb-request-modal') || vis('wb-details-modal'); }, close: function () { call('closeWbModals'); } },
    { open: function () { return vis('report-overlay'); }, close: function () { call('closeReportModal') || hide('report-overlay'); } },
    { open: function () { return vis('admin-overlay'); }, close: function () { call('closeAdmin') || hide('admin-overlay'); } },
    { open: function () { return vis('analytics-overlay'); }, close: function () { call('closeAnalytics') || hide('analytics-overlay'); } },
    { open: function () { return vis('actor-overlay'); }, close: function () { call('closeActor') || hide('actor-overlay'); } },
    { open: function () { return vis('player-overlay'); }, close: function () { call('closeP') || hide('player-overlay'); } },
    { open: function () { var n = $('main-nav'); return !!n && n.classList.contains('active') && window.innerWidth <= 992; }, close: function () { call('closeMobileMenu'); } }
  ];

  /* Page affichée : 'home' = accueil (la base), tout le reste compte comme « une page à quitter » */
  function pageKey() {
    if (vis('profile-page')) return 'profile';
    if (vis('wishboard-page')) return 'wish';
    if (vis('saga-details-page')) return 'saga';
    if (vis('sagas-page')) return 'sagas';
    if (vis('home-page')) return 'home';
    return 'catalogue';
  }
  var seenHome = false;
  function access() { try { return !!hasAccess; } catch (e) { return false; } }
  var PAGE = {
    close: function () {
      if (pageKey() === 'saga' && call('closeSaga')) { if (pageKey() !== 'saga') return; }
      call('closeProfilePage'); call('showHome');
    }
  };
  function openLayers() {
    var r = [];
    LAYERS.forEach(function (l) { try { if (l.open()) r.push(l); } catch (e) {} });
    if (access()) {
      var k = pageKey();
      if (k === 'home') seenHome = true;
      else if (seenHome) r.push(PAGE);          // on ne compte une « page » qu'après avoir vu l'accueil une fois (évite le chargement initial)
    }
    return r;
  }

  /* ---------- Suivi de l'historique du navigateur ---------- */
  var uid = 0, ents = [], fwd = [], quiet = false, quietTimer = 0, armed = false, armTimer = 0, asOwn = false, asGuard = false;
  var origPush = history.pushState;
  history.pushState = function (st, t, u) {        // intercepte AUSSI les entrées ajoutées par lk10-cinema.js
    var id = ++uid;
    ents.push({ id: id, own: asOwn, guard: asGuard });
    fwd = [];
    var s = {}; if (st && typeof st === 'object') for (var k in st) s[k] = st[k];
    s.lk10id = id;
    return origPush.call(history, s, t, u);
  };
  function pushOwn(guard) { asOwn = true; asGuard = !!guard; try { history.pushState({ lk10nav: guard ? 'guard' : 'layer' }, ''); } catch (e) {} asOwn = false; asGuard = false; }
  var ownLayerCount = function () { return ents.filter(function (e) { return e.own && !e.guard; }).length; };
  var cinemaOn = function () { return de.classList.contains('lk10-cinema'); };

  function toast(msg) {
    try { if (typeof window.showToast === 'function') return window.showToast(msg, 'fa-door-open', '#ffde00'); } catch (e) {}
    var d = $('lk10-nav-toast');
    if (!d) {
      d = document.createElement('div'); d.id = 'lk10-nav-toast';
      d.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483000;background:#111;color:#fff;border:1px solid #ffde00;border-radius:999px;padding:12px 22px;font:700 14px system-ui,Arial,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.7);pointer-events:none;transition:opacity .3s';
      document.body.appendChild(d);
    }
    d.textContent = msg; d.style.opacity = '1';
    clearTimeout(d._t); d._t = setTimeout(function () { d.style.opacity = '0'; }, 2300);
  }

  /* Met l'historique en phase avec ce qui est ouvert à l'écran */
  function sync() {
    if (quiet || cinemaOn()) return;
    var n = openLayers().length, own = ownLayerCount();
    if (n > own) { for (var i = own; i < n; i++) pushOwn(false); }
    else if (n < own) {                                  // fermé avec la croix / un bouton : on enlève l'entrée d'historique en trop, sans rien déclencher
      var k = own - n, tail = ents.slice(-k);
      if (tail.length === k && tail.every(function (e) { return e.own && !e.guard; })) {
        quiet = true; clearTimeout(quietTimer); quietTimer = setTimeout(function () { quiet = false; }, 600);
        try { history.go(-k); } catch (e) { quiet = false; }
      }
    }
  }
  function closeTop() {
    var l = openLayers()[0];
    if (l) { try { l.close(); } catch (e) { console.warn('lk10-nav close', e); } }
  }

  window.addEventListener('popstate', function () {
    var id = (history.state && history.state.lk10id) || 0;
    var idx = id === 0 ? -1 : ents.findIndex(function (e) { return e.id === id; });
    if (id !== 0 && idx < 0) {                           // « Avancer » : on restaure puis on laisse sync() remettre d'aplomb
      var fi = fwd.findIndex(function (e) { return e.id === id; });
      if (fi >= 0) ents = ents.concat(fwd.splice(0, fi + 1));
      setTimeout(sync, 0); return;
    }
    var removed = ents.splice(idx + 1);
    if (!removed.length) return;
    fwd = removed.concat(fwd).slice(0, 30);
    if (quiet) { quiet = false; clearTimeout(quietTimer); setTimeout(sync, 60); return; }      // nettoyage interne, pas un vrai « Retour »
    var layers = removed.filter(function (e) { return e.own && !e.guard; }).length;            // les entrées du cinéma ne sont pas les nôtres : il les gère
    for (var i = 0; i < layers; i++) closeTop();
    if (removed.some(function (e) { return e.guard; })) {
      if (!layers && armed) { armed = false; clearTimeout(armTimer); try { history.back(); } catch (e) {} return; }   // 2e appui : on quitte vraiment
      if (!layers) { armed = true; toast('Appuie encore une fois sur Retour pour quitter'); clearTimeout(armTimer); armTimer = setTimeout(function () { armed = false; }, 2500); }
      pushOwn(true);
    }
    setTimeout(sync, 60);
  });

  /* ---------- Démarrage ---------- */
  try { history.replaceState({ lk10id: 0 }, ''); } catch (e) {}
  pushOwn(true);                                         // « garde » : le premier Retour ne quitte pas le site
  setInterval(sync, 350);
  ['click', 'keyup', 'touchend'].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(sync, 60); setTimeout(sync, 400); }, true); });
})();
