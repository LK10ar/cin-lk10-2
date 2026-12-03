/* Ciné LK10 — lk10-waitlist.js (v2) : ACCÈS LIBRE + CODE VIP FACULTATIF + « DEMANDER UNE INVITATION » refait
   • Plus d'écran « code d'accès » : le site s'ouvre directement sur Connexion / Inscription.
   • Inscription gratuite : il n'y a PLUS besoin de code d'invitation.
   • En bas du formulaire (connexion ET inscription) : case « Code VIP (facultatif) ».
       - vide                      -> forfait gratuit
       - clé VIP  VIP-XXXX-XXXX-XXXX -> VIP activé (à l'inscription, ou juste après la connexion pour un compte existant)
       - invitation LK10-XXXXX-XXXXX -> acceptée aussi (VIP offert si l'invitation le prévoit)
   • « Demander une invitation » : nouvelle fenêtre (étapes, champs avec icônes, compteur, écran de succès). Les demandes arrivent toujours
     dans le panel admin (liste d'attente) et le code est envoyé par e-mail.
   À ajouter dans index.html, TOUT EN DERNIER (déjà en place : même nom de fichier, tu remplaces juste le fichier). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var TOKEN_KEY = 'monBadgeCineLK10';
  var loginMode = function () { try { return !!isLoginMode; } catch (e) { return true; } };

  /* ====================== CSS ====================== */
  var st = document.createElement('style');
  st.textContent =
    /* case Code VIP */
    '#lk10-vip-row{margin-top:2px}' +
    '#lk10-vip-row label{display:flex;align-items:center;gap:8px}' +
    '#lk10-vip-row label em{font-style:normal;font-weight:normal;letter-spacing:0;text-transform:none;color:#666;font-size:11px}' +
    '#lk10-vip-row .lk10-in>i:first-child{color:#c9a227}' +
    '#vip-input{letter-spacing:1.5px;font-family:system-ui,Arial,sans-serif;font-weight:800;font-size:16px}' +
    '#vip-input.ok{border-color:rgba(46,204,113,.7)!important}#vip-input.bad{border-color:rgba(231,76,60,.8)!important}' +
    '.lk10-vip-hint{font-size:12px;line-height:1.5;color:#8d8d8d;margin:2px 2px 0}' +
    '.lk10-vip-hint b{color:#ddd}.lk10-vip-hint a{color:var(--primary,#ffde00);cursor:pointer;text-decoration:none;font-weight:bold;white-space:nowrap}.lk10-vip-hint a:hover{text-decoration:underline}' +
    /* fenêtre « demander une invitation » */
    '#wl-modal{display:none;position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.86);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:16px;overflow-y:auto}' +
    '#wl-modal.open{display:flex;animation:wlFade .2s ease}@keyframes wlFade{from{opacity:0}to{opacity:1}}' +
    '.wl-box{position:relative;margin:auto;width:min(480px,100%);background:linear-gradient(180deg,#191919,#111);border:1px solid #2c2c2c;border-radius:18px;color:#eee;font-family:inherit;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.7);animation:wlUp .28s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes wlUp{from{transform:translateY(18px) scale(.97);opacity:0}to{transform:none;opacity:1}}' +
    '.wl-head{position:relative;padding:28px 26px 20px;text-align:center;background:radial-gradient(120% 90% at 50% 0%,rgba(255,222,0,.16),transparent 70%)}' +
    '.wl-ico{width:62px;height:62px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:26px;color:#000;background:var(--primary,#ffde00);box-shadow:0 0 0 7px rgba(255,222,0,.12),0 10px 30px rgba(255,222,0,.25)}' +
    '.wl-head h2{margin:0 0 6px;font-size:23px;font-weight:900;color:#fff;letter-spacing:-.2px}' +
    '.wl-head p{margin:0;font-size:13px;line-height:1.5;color:#a5a5a5}' +
    '.wl-x{position:absolute;top:10px;right:12px;width:34px;height:34px;background:rgba(255,255,255,.06);border:0;border-radius:50%;color:#aaa;font-size:22px;line-height:1;cursor:pointer;transition:.2s}.wl-x:hover{background:rgba(255,255,255,.14);color:#fff}' +
    '.wl-steps{display:flex;justify-content:center;gap:6px;padding:0 20px 4px;font-size:11px;color:#777}' +
    '.wl-steps span{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.04);border:1px solid #2a2a2a;border-radius:999px;padding:5px 10px;white-space:nowrap}' +
    '.wl-steps b{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:50%;background:var(--primary,#ffde00);color:#000;font-size:10px}' +
    '.wl-body{padding:16px 26px 26px}' +
    '.wl-f{margin-top:14px;text-align:left}' +
    '.wl-f label{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:bold;letter-spacing:1.4px;text-transform:uppercase;color:#8d8d8d;margin:0 2px 6px}' +
    '.wl-f label em{font-style:normal;font-weight:normal;letter-spacing:0;text-transform:none;color:#666}' +
    '.wl-in{position:relative}.wl-in>i{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#555;font-size:14px;pointer-events:none}' +
    '.wl-in.ta>i{top:16px;transform:none}' +
    '.wl-box input,.wl-box textarea{width:100%;box-sizing:border-box;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);color:#fff;border-radius:10px;padding:0 14px 0 42px;height:48px;font-size:14px;font-family:inherit;transition:.2s}' +
    '.wl-box textarea{height:auto;min-height:84px;padding:13px 14px 13px 42px;resize:vertical;line-height:1.45}' +
    '.wl-box input::placeholder,.wl-box textarea::placeholder{color:#666}' +
    '.wl-box input:focus,.wl-box textarea:focus{outline:none;border-color:rgba(255,222,0,.65);background:rgba(255,255,255,.08);box-shadow:0 0 0 3px rgba(255,222,0,.09)}' +
    '.wl-box input.err{border-color:#e74c3c;box-shadow:0 0 0 3px rgba(231,76,60,.12)}' +
    '.wl-go{width:100%;margin-top:20px;height:50px;background:var(--primary,#ffde00);color:#000;border:0;border-radius:10px;font-weight:900;font-size:15px;letter-spacing:.4px;cursor:pointer;font-family:inherit;transition:.2s;display:flex;align-items:center;justify-content:center;gap:9px}' +
    '.wl-go:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 10px 26px rgba(255,222,0,.25)}.wl-go:disabled{opacity:.55;cursor:default}' +
    '.wl-msg{margin-top:12px;font-size:13px;text-align:center;min-height:18px;line-height:1.45}.wl-msg.err{color:#ff6b5b}' +
    '.wl-note{margin-top:14px;font-size:11.5px;color:#6f6f6f;text-align:center;line-height:1.5}.wl-note i{color:#888;margin-right:4px}' +
    '.wl-done{display:none;padding:34px 26px 30px;text-align:center}' +
    '.wl-box.sent .wl-form{display:none}.wl-box.sent .wl-done{display:block}' +
    '.wl-ok{width:74px;height:74px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;color:#000;background:#2ecc71;box-shadow:0 0 0 8px rgba(46,204,113,.14);animation:wlPop .5s cubic-bezier(.2,1.4,.3,1)}' +
    '@keyframes wlPop{from{transform:scale(.3);opacity:0}to{transform:none;opacity:1}}' +
    '.wl-done h3{margin:0 0 8px;font-size:21px;color:#fff}.wl-done p{margin:0 0 6px;font-size:13.5px;line-height:1.55;color:#aaa}.wl-done .wl-mailto{color:var(--primary,#ffde00);font-weight:bold;word-break:break-all}' +
    '.wl-done .wl-go{margin-top:22px;background:#222;color:#ddd;border:1px solid #3a3a3a}' +
    '@media (max-width:480px){.wl-head{padding:24px 18px 16px}.wl-body{padding:14px 18px 22px}.wl-steps span:nth-child(3){display:none}}';
  document.head.appendChild(st);

  /* ====================== 1. PLUS D'ÉCRAN « CODE D'ACCÈS » ====================== */
  /* On ouvre directement sur « Connexion » (avec le lien « S'inscrire gratuitement »). */
  function skipGate() {
    try {
      if ($('access-code-input')) { isLoginMode = true; switchToAuthUI(); }
      var d = $('gate-extra'); if (d) d.remove();
    } catch (e) { console.warn('lk10-waitlist/skipGate', e); }
  }

  /* ====================== 2. CASE « CODE VIP » ====================== */
  function hintHtml() {
    return loginMode()
      ? 'Tu as une <b>clé VIP</b> ? Entre-la ici, elle sera activée dès ta connexion. Sinon laisse vide. ' +
        '<a data-wl="offers">Voir les offres VIP</a>'
      : 'Ciné LK10 est <b>sur invitation : sans code, pas de compte</b>. Entre ta clé d\'invitation ou ta clé VIP. ' +
        '<a data-wl="ask">Demander une invitation</a> · <a data-wl="offers">Voir les offres VIP</a>';
  }
  function addVipRow() {
    var f = $('auth-form'); if (!f) return;
    var row = $('lk10-vip-row');
    if (!row) {
      row = document.createElement('div'); row.id = 'lk10-vip-row'; row.className = 'lk10-f';
      row.innerHTML = '<label for="vip-input">Code VIP <em>(facultatif)</em></label>' +
        '<div class="lk10-in"><i class="fas fa-crown"></i><input type="text" id="vip-input" placeholder="VIP-XXXX-XXXX-XXXX" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>' +
        '<div class="lk10-vip-hint" id="lk10-vip-hint"></div>';
      var btn = $('auth-btn'); if (btn) btn.before(row); else f.appendChild(row);
      row.addEventListener('click', function (e) {
        var a = e.target.closest('[data-wl]'); if (!a) return;
        if (a.dataset.wl === 'ask') openWait(); else window.open('vip.html', '_blank');
      });
      /* majuscules RÉELLES (on voit ce qui est tapé) ; l'ancien code VIPLK10 reste tel quel ; les clés VIP se mettent en forme VIP-XXXX-XXXX-XXXX */
      $('vip-input').addEventListener('input', function () {
        this.classList.remove('ok', 'bad');
        var u = this.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''), a = u.replace(/-/g, '');
        if (/^LK10/.test(a) || 'VIPLK10'.indexOf(a) === 0) { this.value = /^LK10/.test(a) ? u : a; return; }
        if (/^VIP/.test(a)) { var s = a.replace(/^VIP/, '').slice(0, 12), parts = s.match(/.{1,4}/g) || []; this.value = 'VIP-' + parts.join('-'); return; }
        this.value = u;
      });
    }
    var h = $('lk10-vip-hint'); if (h) h.innerHTML = hintHtml();
    applyKnown(row);
    var lb = row.querySelector('label'), inp = $('vip-input');
    if (lb) lb.innerHTML = loginMode() ? 'Code VIP <em>(facultatif)</em>' : 'Clé d\'invitation / clé VIP <em>(obligatoire)</em>';
    if (inp) inp.placeholder = loginMode() ? 'VIP-XXXX-XXXX-XXXX' : 'LK10-XXXXX-XXXXX ou VIP-XXXX-XXXX-XXXX';
  }
  /* Compte déjà VIP sur cet appareil : plus besoin de clé à la connexion (le VIP est lié au compte, pas à l'appareil) */
  var vipKnown = function () { try { return localStorage.getItem('lk10_vip_known') === '1'; } catch (e) { return false; } };
  var revealed = false;
  function applyKnown(row) {
    var hide = loginMode() && vipKnown() && !revealed;
    row.style.display = hide ? 'none' : '';
    var lk = $('lk10-vip-reveal');
    if (!lk) {
      lk = document.createElement('div'); lk.id = 'lk10-vip-reveal'; lk.className = 'lk10-vip-hint';
      lk.innerHTML = '<i class="fas fa-crown" style="color:#c9a227"></i> Ton VIP est lié à ton compte : rien à saisir. <a>J\'ai une nouvelle clé</a>';
      lk.querySelector('a').onclick = function () { revealed = true; applyKnown(row); var i = $('vip-input'); if (i) i.focus(); };
      row.before(lk);
    }
    lk.style.display = hide ? '' : 'none';
  }
  function vipCode() { var i = $('vip-input'); return i && i.value ? i.value.trim() : ''; }

  var oSw = window.switchToAuthUI;
  if (typeof oSw === 'function') window.switchToAuthUI = function () {
    var r = oSw.apply(this, arguments);
    try { addVipRow(); } catch (e) {}
    return r;
  };
  var oAp = window.lk10ApplyAuthMode;
  if (typeof oAp === 'function') window.lk10ApplyAuthMode = function () {
    var r = oAp.apply(this, arguments);
    try { addVipRow(); } catch (e) {}
    return r;
  };

  /* Utilisés par handleAuth() dans index.html : le code VIP / invitation tapé est envoyé à l'inscription (champ vide = gratuit) */
  window.lk10GateCode = function () { return vipCode(); };
  window.lk10NeedInvite = function () { var i = $('vip-input'); if (i) { i.classList.add('bad'); i.focus(); } };

  /* ---------- Compte existant : le code VIP tapé à la CONNEXION est activé juste après ---------- */
  var oFin = window.finalizeAccess;
  if (typeof oFin === 'function') window.finalizeAccess = function () {
    var self = this, args = arguments, code = loginMode() ? vipCode() : '', token = '';
    try { localStorage.setItem('lk10_vip_known', (currentUser && currentUser.isVip) ? '1' : ''); } catch (e) {}
    try { token = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) {}
    if (!code || !token) return oFin.apply(self, args);
    var go = function () { try { oFin.apply(self, args); } catch (e) { console.error(e); } };
    fetch(API_URL + '/api/vip/redeem', { method: 'POST', headers: { 'Content-Type': 'application/json', authorization: token }, body: JSON.stringify({ code: code }) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) {
        if (d && d.success && d.already) { go(); try { localStorage.setItem('lk10_vip_known', '1'); } catch (e) {} try { if (window.showToast) window.showToast('Ton VIP illimité (Duo compris) est déjà actif, ta clé n\'a pas été utilisée.', 'fa-crown', '#ffd75e'); } catch (e) {} return; }
        if (d && d.success) {
          try { localStorage.setItem('lk10_vip_known', '1'); } catch (e) {}
          try { isVipUser = true; if (currentUser) { currentUser.isVip = true; if (d.vipExpiresAt) currentUser.vipExpiresAt = d.vipExpiresAt; } } catch (e) {}
          go(); alert('👑 ' + (d.message || 'VIP activé !'));
        } else { go(); alert('⚠️ Connexion réussie, mais le code VIP n\'a pas été activé : ' + ((d && d.message) || 'code invalide') + '\nTu peux réessayer depuis la page VIP.'); }
      })
      .catch(function () { go(); });
  };

  /* ====================== 3. « DEMANDER UNE INVITATION » (refait) ====================== */
  function openWait() {
    var m = $('wl-modal');
    if (!m) {
      m = document.createElement('div'); m.id = 'wl-modal';
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'wl-title');
      m.innerHTML =
        '<div class="wl-box" id="wl-box">' +
          '<button class="wl-x" type="button" aria-label="Fermer">&times;</button>' +
          '<div class="wl-form">' +
            '<div class="wl-head"><div class="wl-ico"><i class="fas fa-ticket-alt"></i></div>' +
              '<h2 id="wl-title">Demander une invitation</h2>' +
              '<p>Chaque demande est lue à la main. Si elle est acceptée, tu reçois ton code d\'invitation personnel par e-mail.</p></div>' +
            '<div class="wl-steps"><span><b>1</b> Tu remplis</span><span><b>2</b> On valide</span><span><b>3</b> Tu reçois ton code</span></div>' +
            '<div class="wl-body">' +
              '<div class="wl-f"><label for="wl-mail">Adresse e-mail <em>obligatoire</em></label><div class="wl-in"><i class="far fa-envelope"></i><input id="wl-mail" type="email" maxlength="120" autocomplete="email" placeholder="exemple@email.com"></div></div>' +
              '<div class="wl-f"><label for="wl-user">Pseudo souhaité <em>facultatif</em></label><div class="wl-in"><i class="far fa-user"></i><input id="wl-user" maxlength="20" autocomplete="off" placeholder="Ton futur pseudo"></div></div>' +
              '<div class="wl-f"><label for="wl-msg">Un petit mot <em id="wl-count">0 / 300</em></label><div class="wl-in ta"><i class="far fa-comment-dots"></i><textarea id="wl-msg" maxlength="300" placeholder="Comment as-tu connu le site ? Que regardes-tu en ce moment ?"></textarea></div></div>' +
              '<button class="wl-go" type="button" id="wl-go"><i class="fas fa-paper-plane"></i> Envoyer ma demande</button>' +
              '<div class="wl-msg" id="wl-res" role="status" aria-live="polite"></div>' +
              '<div class="wl-note"><i class="fas fa-lock"></i>Ton e-mail sert uniquement à t\'envoyer ton code. Pense à regarder tes spams.</div>' +
            '</div>' +
          '</div>' +
          '<div class="wl-done"><div class="wl-ok"><i class="fas fa-check"></i></div><h3>Demande envoyée !</h3>' +
            '<p id="wl-done-txt">On revient vers toi par e-mail.</p>' +
            '<p>Pas de panique si tu ne vois rien tout de suite : regarde aussi dans les <b>spams</b>.</p>' +
            '<button class="wl-go" type="button" id="wl-close2">Fermer</button></div>' +
        '</div>';
      document.body.appendChild(m);
      var close = function () { m.classList.remove('open'); };
      m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.wl-x') || e.target.id === 'wl-close2') close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('open')) close(); });
      $('wl-msg').addEventListener('input', function () { $('wl-count').textContent = this.value.length + ' / 300'; });
      ['wl-mail', 'wl-user'].forEach(function (id) {
        $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('wl-go').click(); } });
        $(id).addEventListener('input', function () { this.classList.remove('err'); });
      });
      $('wl-go').onclick = send;
    }
    /* on récupère ce que la personne a déjà tapé dans le formulaire d'inscription */
    try {
      var em = $('email-input'), us = $('username-input');
      if (em && em.value && !$('wl-mail').value) $('wl-mail').value = em.value.trim();
      if (us && us.value && !loginMode() && !$('wl-user').value) $('wl-user').value = us.value.trim().slice(0, 20);
    } catch (e) {}
    $('wl-box').classList.remove('sent');
    var b = $('wl-go'); b.disabled = false; b.innerHTML = '<i class="fas fa-paper-plane"></i> Envoyer ma demande';
    $('wl-res').textContent = ''; $('wl-res').className = 'wl-msg';
    m.classList.add('open');
    setTimeout(function () { var i = $('wl-mail'); if (i) i.focus(); }, 60);
  }

  function send() {
    var b = $('wl-go'), r = $('wl-res'), mailEl = $('wl-mail'), mail = mailEl.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(mail)) { mailEl.classList.add('err'); mailEl.focus(); r.className = 'wl-msg err'; r.textContent = 'Entre une adresse e-mail valide.'; return; }
    b.disabled = true; b.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Envoi…'; r.className = 'wl-msg'; r.textContent = '';
    fetch(API_URL + '/api/waitlist/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: mail, username: $('wl-user').value.trim(), message: $('wl-msg').value.trim() }) })
      .then(function (x) { return x.json().catch(function () { return {}; }); })
      .then(function (d) {
        if (d && d.success) {
          var t = $('wl-done-txt'); t.innerHTML = 'Si elle est acceptée, ton code d\'invitation arrivera à <span class="wl-mailto"></span>.';
          t.querySelector('.wl-mailto').textContent = mail;
          $('wl-box').classList.add('sent');
        } else {
          r.className = 'wl-msg err'; r.textContent = (d && d.message) || 'Erreur, réessaie plus tard.';
          b.disabled = false; b.innerHTML = '<i class="fas fa-paper-plane"></i> Envoyer ma demande';
        }
      })
      .catch(function () {
        r.className = 'wl-msg err'; r.textContent = 'Serveur indisponible, réessaie dans un instant.';
        b.disabled = false; b.innerHTML = '<i class="fas fa-paper-plane"></i> Envoyer ma demande';
      });
  }
  window.lk10OpenInvite = openWait;

  /* Inscription -> Connexion : on vide la case (la clé vient d'être utilisée à l'inscription, inutile de la rejouer à la connexion) */
  var oTg = window.toggleAuthMode;
  if (typeof oTg === 'function') window.toggleAuthMode = function () {
    var wasSignup = !loginMode();
    var r = oTg.apply(this, arguments);
    if (wasSignup) { var i = $('vip-input'); if (i) { i.value = ''; i.classList.remove('ok', 'bad'); } }
    return r;
  };

  /* ---------- Inscription : sans clé, on le dit tout de suite (le serveur re-vérifie de toute façon) ---------- */
  var oAuth = window.handleAuth;
  if (typeof oAuth === 'function') window.handleAuth = function () {
    if (!loginMode() && !vipCode()) {
      try { if (window.__lk10Mode !== 'open') { alert('❌ Clé manquante : Ciné LK10 est sur invitation, sans code pas de compte. Entre ta clé d\'invitation ou ta clé VIP.'); window.lk10NeedInvite(); return; } } catch (e) {}
    }
    return oAuth.apply(this, arguments);
  };
  try { fetch(API_URL + '/api/signup-mode').then(function (r) { return r.json(); }).then(function (d) { if (d && d.mode) window.__lk10Mode = d.mode; }).catch(function () {}); } catch (e) {}

  /* ====================== DÉMARRAGE ====================== */
  skipGate();
  /* sécurité : si un autre script a recréé l'écran « code d'accès », on repasse sur la connexion */
  window.addEventListener('load', function () { setTimeout(skipGate, 0); });
})();
