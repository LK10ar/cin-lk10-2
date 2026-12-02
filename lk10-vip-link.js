/* Ciné LK10 — lk10-vip-link.js : bouton « VIP » dans le site (il n'y avait AUCUN lien vers vip.html jusqu'ici)
   • En-tête : bouton couronne « Devenir VIP » (compte gratuit) ou « Mon VIP » (compte VIP), visible seulement une fois connecté.
   • Menu (mobile) : même lien en bas de la liste.
   • Le lien ouvre vip.html (plans Mensuel / Annuel, paiement crypto, « Déjà une clé ? »).
   À ajouter dans index.html, TOUT EN DERNIER :  <script src="lk10-vip-link.js"></script> */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var PAGE = 'vip.html';

  var st = document.createElement('style');
  st.textContent =
    '#lk10-vip-link{display:none;align-items:center;gap:7px;background:linear-gradient(135deg,#d4af37,#b8860b);color:#1a1200;border:0;border-radius:6px;padding:8px 14px;margin-right:10px;font-weight:900;font-size:13px;letter-spacing:.3px;cursor:pointer;text-decoration:none;white-space:nowrap;transition:.2s;font-family:inherit}' +
    '#lk10-vip-link:hover{transform:scale(1.05);box-shadow:0 6px 18px rgba(212,175,55,.35)}' +
    '#lk10-vip-link.on{display:inline-flex}' +
    '#lk10-vip-link.is-vip{background:rgba(212,175,55,.14);color:#ffd75e;border:1px solid rgba(212,175,55,.55)}' +
    '#lk10-vip-nav{display:none}' +
    '@media (max-width:992px){#lk10-vip-nav.on{display:block}}' +
    '@media (max-width:600px){#lk10-vip-link span{display:none}#lk10-vip-link{padding:8px 10px;margin-right:6px}}' +
    'html.lk10-tv #lk10-vip-link span{display:none}html.lk10-tv #lk10-vip-link{padding:8px 10px;margin-right:6px}';
  document.head.appendChild(st);

  function build() {
    var host = document.querySelector('.header-right');
    if (host && !$('lk10-vip-link')) {
      var a = document.createElement('a');
      a.id = 'lk10-vip-link'; a.href = PAGE; a.title = 'Passer VIP';
      a.innerHTML = '<i class="fas fa-crown"></i><span>Devenir VIP</span>';
      var ref = $('lk10-tv-btn') || $('notif-bell-wrap') || host.firstChild;
      host.insertBefore(a, ref);
    }
    var ul = document.querySelector('#main-nav .nav-links');
    if (ul && !$('lk10-vip-nav')) {
      var li = document.createElement('li'); li.className = 'nav-item'; li.id = 'lk10-vip-nav';
      li.innerHTML = '<a class="nav-link" href="' + PAGE + '" style="color:#ffd75e"><i class="fas fa-crown"></i> VIP</a>';
      ul.appendChild(li);
    }
  }

  function refresh() {
    build();
    var logged = false, vip = false;
    try { logged = !!hasAccess; } catch (e) {}
    try { vip = !!isVipUser; } catch (e) {}
    var a = $('lk10-vip-link'), n = $('lk10-vip-nav');
    if (a) {
      a.classList.toggle('on', logged); a.classList.toggle('is-vip', vip);
      var s = a.querySelector('span'); if (s) s.textContent = vip ? 'Mon VIP' : 'Devenir VIP';
    }
    if (n) n.classList.toggle('on', logged);
  }
  refresh();
  setInterval(refresh, 800);
})();
