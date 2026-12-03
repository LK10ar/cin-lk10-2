/* Ciné LK10 — lk10-settings.js : VRAIE PAGE PARAMÈTRES + badge VIP avec jours restants
   • Paramètres rangés en sections (menu à gauche sur PC, onglets en haut sur mobile) :
     Vue d'ensemble · Profils · Personnalisation · VIP & clés · Sécurité · Télé · Notifications
   • On ne recrée rien : les blocs existants (photo, bannière, email, mot de passe, profils, télé...) sont simplement RANGÉS dans les sections,
     donc tous les boutons continuent de fonctionner (même ceux ajoutés par les autres scripts).
   • VIP & clés : compte VIP = statut + date d'expiration (rien à saisir) · compte gratuit = champ pour activer une clé cadeau.
   • Profil : le badge « VIP » devient un badge doré « VIP · 23 j restants » ou « VIP illimité · Duo ».
   À ajouter dans index.html, TOUT EN DERNIER (après lk10-vip-link.js) :  <script src="lk10-settings.js"></script> */
(function () {
  'use strict';
  var TOKEN_KEY = 'monBadgeCineLK10', DAY = 86400000;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var cu = function () { try { return currentUser; } catch (e) { return null; } };
  var tok = function () { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } };
  function api(path, opts) {
    opts = opts || {};
    var h = { authorization: tok() }; if (opts.body) h['Content-Type'] = 'application/json';
    return fetch(API_URL + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }); });
  }
  var fmtDate = function (d) { try { return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };

  /* ====================== STATUT VIP (serveur = source de vérité) ====================== */
  var VIPST = null, vipAt = 0;
  function fromUser() {
    var u = cu() || {}, vip = false;
    try { vip = !!u.isVip || !!isVipUser; } catch (e) { vip = !!u.isVip; }
    var exp = u.vipExpiresAt || null, life = vip && !exp;
    return { isVip: vip, lifetime: life, vipExpiresAt: exp, daysLeft: exp ? Math.max(0, Math.ceil((new Date(exp).getTime() - Date.now()) / DAY)) : null, duo: life || Number(u.profilesMax) === 2 };
  }
  function status(force) {
    if (!force && VIPST && Date.now() - vipAt < 30000) return Promise.resolve(VIPST);
    if (!tok()) return Promise.resolve(fromUser());
    return api('/api/vip/status').then(function (d) {
      if (d && d.success) { VIPST = { isVip: !!d.isVip, lifetime: !!d.lifetime, vipExpiresAt: d.vipExpiresAt || null, daysLeft: d.daysLeft, duo: !!(d.duo || d.profilesMax === 2) }; vipAt = Date.now(); return VIPST; }
      return fromUser();
    }).catch(function () { return fromUser(); });
  }
  function label(s) {
    if (!s.isVip) return '';
    if (s.lifetime) return 'VIP illimité' + (s.duo ? ' · Duo' : '');
    return 'VIP' + (s.duo ? ' Duo' : '') + ' · ' + (s.daysLeft <= 0 ? 'expire aujourd\'hui' : s.daysLeft + (s.daysLeft > 1 ? ' jours restants' : ' jour restant'));
  }

  /* ====================== BADGE VIP SUR LE PROFIL + BOUTON « MON VIP » ====================== */
  var busyBadge = false;
  function enhanceBadge() {
    var box = $('fx-badges'); if (!box || busyBadge) return;
    var vipEl = null;
    box.querySelectorAll('.fx-badge').forEach(function (b) { if (/^\s*VIP/i.test(b.textContent) || b.querySelector('.fa-gem')) vipEl = b; });
    status(false).then(function (s) {
      busyBadge = true;
      try {
        var cur = box.querySelector('.fx-badge.lk-vip');
        if (!s.isVip) { if (cur) cur.remove(); return; }
        if (vipEl && !vipEl.classList.contains('lk-vip')) vipEl.remove();
        if (!cur) { cur = document.createElement('span'); cur.className = 'fx-badge lk-vip'; box.insertBefore(cur, box.firstChild); }
        var html = '<i class="fas fa-crown"></i> ' + esc(label(s));
        if (cur.innerHTML !== html) cur.innerHTML = html;
        cur.title = s.lifetime ? 'Accès VIP sans limite de durée' : 'Expire le ' + fmtDate(s.vipExpiresAt);
      } finally { setTimeout(function () { busyBadge = false; }, 50); }
    });
  }
  function headerBtn() {
    var a = $('lk10-vip-link'); if (!a) return;
    status(false).then(function (s) { a.title = s.isVip ? (label(s) + (s.vipExpiresAt ? ' — jusqu\'au ' + fmtDate(s.vipExpiresAt) : '')) : 'Passer VIP'; });
  }

  /* ====================== CSS ====================== */
  var st = document.createElement('style');
  st.textContent =
    '.fx-badge.lk-vip{background:linear-gradient(135deg,#f5d76e,#c9a227)!important;color:#1a1200!important;border:1px solid #ffe58a!important;font-weight:900;box-shadow:0 0 14px rgba(212,175,55,.35)}.fx-badge.lk-vip i{color:#1a1200!important}' +
    '#settings-overlay .settings-modal.lk-st{width:min(1000px,96vw);max-width:96vw;height:min(760px,92vh);max-height:92vh;padding:0;overflow:hidden;display:flex;flex-direction:column;text-align:left}' +
    '#settings-overlay .lk-st>h2{margin:0;padding:18px 24px 14px;font-size:22px;border-bottom:1px solid #262626;text-align:left}' +
    '#settings-overlay .lk-st .settings-close-btn{z-index:5}' +
    '.lk-lay{flex:1;display:grid;grid-template-columns:230px 1fr;min-height:0}' +
    '.lk-nav{background:#0d0d0d;border-right:1px solid #262626;padding:14px 10px;display:flex;flex-direction:column;gap:4px;overflow-y:auto}' +
    '.lk-nav .lk-lab{font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#666;font-weight:800;padding:8px 10px 4px}' +
    '.lk-nb{display:flex;align-items:center;gap:11px;background:none;border:0;color:#aaa;padding:11px 12px;border-radius:10px;font:600 14px inherit;font-family:inherit;cursor:pointer;text-align:left;min-height:44px;width:100%}' +
    '.lk-nb i{width:18px;text-align:center}.lk-nb:hover{background:#1a1a1a;color:#fff}.lk-nb.on{background:rgba(255,222,0,.12);color:var(--primary,#ffde00)}.lk-nb.vip.on{background:rgba(212,175,55,.16);color:#ffd75e}' +
    '.lk-panes{overflow-y:auto;padding:22px 26px 28px;min-width:0}' +
    '.lk-pane{display:none}.lk-pane.on{display:block;animation:lkIn .18s ease}@keyframes lkIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '.lk-pane>h3{margin:0 0 4px;font-size:20px;color:#fff}.lk-pane>.lk-sub{margin:0 0 18px;font-size:13px;color:#8d8d8d;line-height:1.5}' +
    '.lk-pane .pf-set,.lk-pane .lk10-set-tv,.lk-pane .fx-set,.lk-pane>div[style]{margin-bottom:16px}' +
    '#settings-overlay .lk-pane label{font-size:13px}#settings-overlay .lk-pane input{font-size:15px;padding:12px 14px}' +
    '.lk-card{background:#151515;border:1px solid #2a2a2a;border-radius:14px;padding:18px;margin-bottom:16px}' +
    '.lk-me{display:flex;align-items:center;gap:16px;flex-wrap:wrap}.lk-me img{width:72px;height:72px;border-radius:16px;object-fit:cover;border:3px solid var(--primary,#ffde00);background:#1a1a1a}' +
    '.lk-me b{display:block;font-size:20px;color:#fff}.lk-me span{font-size:13px;color:#8d8d8d}' +
    '.lk-quick{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:6px}' +
    '.lk-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:#1d1d1d;color:#ddd;border:1px solid #333;border-radius:10px;padding:12px 16px;font:700 14px inherit;font-family:inherit;cursor:pointer;min-height:46px;text-decoration:none;transition:.2s}' +
    '.lk-btn:hover{border-color:var(--primary,#ffde00);color:#fff}.lk-btn.gold{background:linear-gradient(135deg,#f5d76e,#c9a227);color:#1a1200;border-color:#e8c44d}.lk-btn.red{color:#ff7b6b}.lk-btn.red:hover{border-color:#e74c3c;background:rgba(231,76,60,.12)}.lk-btn:disabled{opacity:.5}' +
    '.lk-vipcard{border-color:rgba(212,175,55,.5);background:radial-gradient(120% 120% at 0% 0%,rgba(212,175,55,.16),#151515 60%)}' +
    '.lk-vipbig{display:flex;align-items:center;gap:14px}.lk-vipbig .ic{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;font-size:26px;color:#1a1200;background:linear-gradient(135deg,#f5d76e,#c9a227);box-shadow:0 0 0 6px rgba(212,175,55,.14)}.lk-vipbig .ic.off{background:#262626;color:#888;box-shadow:none}' +
    '.lk-vipbig b{font-size:19px;color:#fff;display:block}.lk-vipbig span{font-size:13px;color:#aaa}' +
    '.lk-bar{height:8px;border-radius:8px;background:#262626;overflow:hidden;margin:14px 0 4px}.lk-bar i{display:block;height:100%;background:linear-gradient(90deg,#c9a227,#ffe58a)}' +
    '.lk-keyrow{display:flex;gap:10px;margin-top:10px}.lk-keyrow input{flex:1;min-width:0;margin:0!important;font-family:"Courier New",monospace;letter-spacing:1.5px;font-weight:800;text-transform:uppercase}.lk-keyrow .lk-btn{flex:0 0 auto}' +
    '.lk-note{font-size:12.5px;color:#8d8d8d;line-height:1.5;margin-top:8px}.lk-msg{margin-top:10px;font-size:13.5px;min-height:18px}.lk-msg.ok{color:#2ecc71}.lk-msg.err{color:#ff6b5b}' +
    '@media(max-width:720px){#settings-overlay .settings-modal.lk-st{height:96vh;max-height:96vh;width:100vw;max-width:100vw;border-radius:0}.lk-lay{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);width:100%;min-width:0}.lk-nav{flex-direction:row;overflow-x:auto;min-width:0;border-right:0;border-bottom:1px solid #262626;padding:8px;-webkit-overflow-scrolling:touch}.lk-nb{flex:0 0 auto}.lk-panes{overflow-x:hidden}.lk-pane .fx-row{flex-wrap:wrap}.lk-pane img,.lk-pane input,.lk-pane .lk-card{max-width:100%}.lk-nav .lk-lab{display:none}.lk-nb{white-space:nowrap;width:auto;padding:9px 12px}.lk-panes{padding:16px 14px 24px}.lk-keyrow{flex-direction:column}}' +
    '@supports(height:100dvh){@media(max-width:720px){#settings-overlay .settings-modal.lk-st{height:100dvh;max-height:100dvh}}}' +
    'html.lk10-tv .lk-nb{font-size:18px;min-height:56px}html.lk10-tv .lk-nb:focus{outline:4px solid var(--primary,#ffde00)}';
  document.head.appendChild(st);

  /* ====================== PAGE PARAMÈTRES ====================== */
  var SECTIONS = [
    ['overview', 'fa-th-large', 'Vue d\'ensemble', 'Ton compte en un coup d\'œil.'],
    ['profils', 'fa-user-friends', 'Profils', 'Gère tes profils (formule Duo : 2 profils, chacun avec ses favoris et son historique).'],
    ['perso', 'fa-palette', 'Personnalisation', 'Photo de profil, GIF et bannière.'],
    ['vip', 'fa-crown', 'VIP & clés', 'Ton statut VIP et activation d\'une clé.'],
    ['securite', 'fa-shield-alt', 'Sécurité', 'Adresse e-mail et mot de passe.'],
    ['tele', 'fa-tv', 'Télé', 'Lier ta télé à ton compte avec un code.'],
    ['notif', 'fa-bell', 'Notifications', 'Tes alertes et demandes.']
  ];
  var built = false, current = 'overview';

  function catOf(node) {
    var q = function (s) { return node.matches && node.matches(s) || (node.querySelector && node.querySelector(s)); };
    var set = {};
    if (q('.pf-set')) set.profils = 1;
    if (q('#input-old-pass') || q('#fx-in-mail')) set.securite = 1;
    if (q('.lk10-set-tv')) set.tele = 1;
    if (q('#input-new-pic') || q('#fx-in-banner')) set.perso = 1;
    return Object.keys(set);
  }
  function place(node) {
    var c = catOf(node);
    if (c.length > 1 && node.children && node.children.length) { Array.prototype.slice.call(node.children).forEach(place); if (!node.children.length) node.remove(); return; }
    var key = c[0] || 'perso', pane = $('lk-pane-' + key); if (pane) pane.appendChild(node);
  }
  function build(modal) {
    modal.classList.add('lk-st');
    var lay = document.createElement('div'); lay.className = 'lk-lay'; lay.id = 'lk-lay';
    var nav = document.createElement('div'); nav.className = 'lk-nav';
    nav.innerHTML = '<div class="lk-lab">Mon compte</div>' + SECTIONS.map(function (s) { return '<button type="button" class="lk-nb' + (s[0] === 'vip' ? ' vip' : '') + '" data-s="' + s[0] + '"><i class="fas ' + s[1] + '"></i> ' + s[2] + '</button>'; }).join('');
    var panes = document.createElement('div'); panes.className = 'lk-panes';
    SECTIONS.forEach(function (s) {
      var p = document.createElement('div'); p.className = 'lk-pane'; p.id = 'lk-pane-' + s[0];
      p.innerHTML = '<h3>' + s[2] + '</h3><div class="lk-sub">' + s[3] + '</div>'; panes.appendChild(p);
    });
    lay.appendChild(nav); lay.appendChild(panes); modal.appendChild(lay);
    nav.addEventListener('click', function (e) { var b = e.target.closest('.lk-nb'); if (b) go(b.dataset.s); });
    built = true;
  }
  function go(key) {
    current = key;
    document.querySelectorAll('#lk-lay .lk-nb').forEach(function (b) { b.classList.toggle('on', b.dataset.s === key); });
    document.querySelectorAll('#lk-lay .lk-pane').forEach(function (p) { p.classList.toggle('on', p.id === 'lk-pane-' + key); });
    var ps = document.querySelector('#lk-lay .lk-panes'); if (ps) ps.scrollTop = 0;
    if (key === 'overview') renderOverview(); if (key === 'vip') renderVip(); if (key === 'notif') renderNotif();
  }
  function organize() {
    var modal = document.querySelector('#settings-overlay .settings-modal'); if (!modal) return;
    if (!built) build(modal);
    var keep = function (n) { return n.id === 'lk-lay' || n.tagName === 'H2' || n.classList.contains('settings-close-btn'); };
    Array.prototype.slice.call(modal.children).forEach(function (n) { if (!keep(n)) place(n); });
    var h = modal.querySelector('h2'); if (h) h.textContent = 'Paramètres';
    go(current);
  }

  /* ---------- Vue d'ensemble ---------- */
  function sub(id) { return $('lk-pane-' + id); }
  function clearDyn(p) { var d = p.querySelector('.lk-dyn'); if (d) d.remove(); d = document.createElement('div'); d.className = 'lk-dyn'; p.appendChild(d); return d; }
  function renderOverview() {
    var p = sub('overview'); if (!p) return; var d = clearDyn(p), u = cu() || {};
    d.innerHTML = '<div class="lk-card"><div class="lk-me"><img src="' + esc(u.profilePic || '') + '" alt=""><div><b>' + esc(u.profileName || u.username || 'Membre') + '</b><span>' + esc(u.email || 'Aucun e-mail enregistré') + '</span></div></div></div>' +
      '<div id="lk-ov-vip"></div>' +
      '<div class="lk-quick">' +
      '<button class="lk-btn" data-g="perso"><i class="fas fa-palette"></i> Photo &amp; bannière</button>' +
      '<button class="lk-btn" data-g="profils"><i class="fas fa-user-friends"></i> Profils</button>' +
      '<button class="lk-btn" data-g="securite"><i class="fas fa-shield-alt"></i> Sécurité</button>' +
      '<button class="lk-btn red" data-g="logout"><i class="fas fa-sign-out-alt"></i> Déconnexion</button></div>';
    d.onclick = function (e) {
      var b = e.target.closest('[data-g]'); if (!b) return;
      if (b.dataset.g === 'logout') { try { $('settings-overlay').style.display = 'none'; logoutUser(); } catch (er) {} return; }
      if (b.dataset.g === 'vip') return go('vip'); go(b.dataset.g);
    };
    status(true).then(function (s) {
      var box = $('lk-ov-vip'); if (!box) return;
      box.innerHTML = '<div class="lk-card' + (s.isVip ? ' lk-vipcard' : '') + '"><div class="lk-vipbig"><div class="ic' + (s.isVip ? '' : ' off') + '"><i class="fas fa-crown"></i></div><div><b>' + (s.isVip ? esc(label(s)) : 'Compte gratuit') + '</b><span>' + (s.isVip ? (s.lifetime ? 'Sans pub, sans date de fin.' : 'Sans pub jusqu\'au ' + esc(fmtDate(s.vipExpiresAt)) + '.') : 'Passe VIP pour supprimer les pubs et débloquer le Duo.') + '</span></div></div>' +
        '<div style="margin-top:12px"><button class="lk-btn ' + (s.isVip ? '' : 'gold') + '" data-g="vip"><i class="fas fa-crown"></i> ' + (s.isVip ? 'Détails VIP' : 'Activer ou acheter un VIP') + '</button></div></div>';
    });
  }

  /* ---------- VIP & clés ---------- */
  function renderVip() {
    var p = sub('vip'); if (!p) return; var d = clearDyn(p);
    d.innerHTML = '<div class="lk-card"><div class="lk-note">Chargement…</div></div>';
    status(true).then(function (s) {
      var h = '';
      if (s.isVip) {
        h += '<div class="lk-card lk-vipcard"><div class="lk-vipbig"><div class="ic"><i class="fas fa-crown"></i></div><div><b>' + esc(label(s)) + '</b><span>' +
          (s.lifetime ? 'Ton accès est illimité et la formule Duo (2 profils) est comprise.' : 'Actif jusqu\'au ' + esc(fmtDate(s.vipExpiresAt)) + '.') + '</span></div></div>';
        if (!s.lifetime) {
          var tot = s.daysLeft > 40 ? 365 : 30, pc = Math.max(4, Math.min(100, Math.round(s.daysLeft / tot * 100)));
          h += '<div class="lk-bar"><i style="width:' + pc + '%"></i></div><div class="lk-note">' + s.daysLeft + ' jour' + (s.daysLeft > 1 ? 's' : '') + ' restant' + (s.daysLeft > 1 ? 's' : '') + '. À la fin, le compte repasse en gratuit tout seul (rien n\'est supprimé).</div>';
        }
        h += '<div class="lk-note" style="margin-top:12px"><i class="fas fa-check-circle" style="color:#2ecc71"></i> Déjà activé : pas besoin de saisir de clé.</div></div>';
        if (!s.lifetime) h += '<div class="lk-card"><b style="color:#fff">Prolonger avec une clé</b><div class="lk-note">Tu as reçu une clé cadeau ? Elle s\'ajoute à la fin de ton VIP actuel.</div><div id="lk-keyform"></div></div>';
      } else {
        h += '<div class="lk-card"><div class="lk-vipbig"><div class="ic off"><i class="fas fa-crown"></i></div><div><b>Compte gratuit</b><span>Tu as reçu une clé cadeau ou acheté un VIP ? Active-la ici.</span></div></div><div id="lk-keyform" style="margin-top:6px"></div></div>';
      }
      h += '<div class="lk-card"><b style="color:#fff">Pas encore de clé ?</b><div class="lk-note">Mensuel, annuel et formule Duo (2 profils), paiement crypto ou carte cadeau.</div><div style="margin-top:12px"><a class="lk-btn gold" href="vip.html" target="_blank" rel="noopener"><i class="fas fa-crown"></i> Voir les offres VIP</a></div></div>';
      var A = window.LK10Adblock;
      if (A && A.available()) h = abCard(A) + h;
      d.innerHTML = h; keyForm(); abBind();
    });
  }
  /* ---------- Bloqueur de pub (VIP) : même interrupteur que dans « Sources » et sous la vidéo ---------- */
  function abCard(A) {
    var on = A.isOn();
    return '<div class="lk-card"><div class="lk-vipbig"><div class="ic' + (on ? '' : ' off') + '" id="lk-ab-ic"><i class="fas fa-shield-alt"></i></div><div><b>Bloqueur de pub</b><span>Empêche les lecteurs d\'ouvrir des pubs ou de rediriger la page.</span></div></div>' +
      '<div style="margin-top:12px"><button type="button" class="lk-btn' + (on ? ' gold' : '') + '" id="lk-ab"><i class="fas fa-power-off"></i> <span>' + (on ? 'Activé — cliquer pour désactiver' : 'Désactivé — cliquer pour activer') + '</span></button></div>' +
      '<div class="lk-note">Si un lecteur refuse de démarrer, désactive-le puis change de lecteur.</div></div>';
  }
  function abBind() {
    var b = $('lk-ab'); if (!b) return;
    b.onclick = function () { window.LK10Adblock.toggle(); var p = sub('vip'); if (p && p.classList.contains('on')) renderVip(); };
  }
  function keyForm() {
    var f = $('lk-keyform'); if (!f) return;
    f.innerHTML = '<div class="lk-keyrow"><input type="text" id="lk-key" placeholder="VIP-XXXX-XXXX-XXXX" maxlength="19" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="button" class="lk-btn gold" id="lk-key-go"><i class="fas fa-key"></i> Activer</button></div><div class="lk-msg" id="lk-key-msg"></div>';
    var inp = $('lk-key'), msg = $('lk-key-msg'), btn = $('lk-key-go');
    inp.addEventListener('input', function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); });   /* le serveur remet la clé en forme (VIP-XXXX-XXXX-XXXX) ; VIPLK10 accepté aussi */
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') btn.click(); });
    btn.onclick = function () {
      var code = inp.value.trim(); if (!code) { msg.className = 'lk-msg err'; msg.textContent = 'Entre ta clé.'; return; }
      btn.disabled = true; msg.className = 'lk-msg'; msg.textContent = 'Vérification…';
      api('/api/vip/redeem', { method: 'POST', body: { code: code } }).then(function (d) {
        btn.disabled = false;
        if (d && d.success) {
          msg.className = 'lk-msg ok'; msg.textContent = '👑 ' + (d.message || 'VIP activé !');
          try { isVipUser = true; var u = cu(); if (u) { u.isVip = true; if (d.vipExpiresAt !== undefined) u.vipExpiresAt = d.vipExpiresAt; if (d.profilesMax) u.profilesMax = d.profilesMax; } } catch (e) {}
          try { localStorage.setItem('lk10_vip_known', '1'); } catch (e) {}
          VIPST = null; setTimeout(function () { renderVip(); enhanceBadge(); headerBtn(); }, 900);
        } else { msg.className = 'lk-msg err'; msg.textContent = (d && d.message) || 'Clé invalide.'; }
      }).catch(function () { btn.disabled = false; msg.className = 'lk-msg err'; msg.textContent = 'Serveur injoignable.'; });
    };
  }

  /* ---------- Notifications ---------- */
  function renderNotif() {
    var p = sub('notif'); if (!p) return; var d = clearDyn(p);
    d.innerHTML = '<div class="lk-quick"><button class="lk-btn" id="lk-n1"><i class="fas fa-bell"></i> Ouvrir mes notifications</button><button class="lk-btn" id="lk-n2"><i class="fas fa-hourglass-half"></i> Mes demandes en cours</button></div>';
    $('lk-n1').onclick = function () { try { $('settings-overlay').style.display = 'none'; if (typeof openNotifications === 'function') openNotifications(); else { var b = $('notif-bell-wrap'); if (b) b.click(); } } catch (e) {} };
    $('lk-n2').onclick = function () { try { $('settings-overlay').style.display = 'none'; var t = $('tab-wip'); if (t) t.click(); } catch (e) {} };
  }

  /* ====================== DÉCLENCHEURS ====================== */
  var ov = $('settings-overlay');
  if (ov) new MutationObserver(function () { if (getComputedStyle(ov).display !== 'none') organize(); }).observe(ov, { attributes: true, attributeFilter: ['style', 'class'] });

  var pageBadge = $('profile-page');
  if (pageBadge) new MutationObserver(enhanceBadge).observe(pageBadge, { childList: true, subtree: true });
  setInterval(function () { enhanceBadge(); headerBtn(); }, 2500);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { VIPST = null; enhanceBadge(); } });
  window.LK10Settings = { refresh: function () { VIPST = null; enhanceBadge(); headerBtn(); } };
})();
