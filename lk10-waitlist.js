/* Ciné LK10 — lk10-waitlist.js : INSCRIPTION SUR INVITATION (côté visiteur)
   • Écran d'accès : en plus du code, deux liens « Déjà membre ? Se connecter » et « Pas de code ? Demander une invitation ».
   • « Demander une invitation » : petit formulaire (pseudo souhaité, e-mail, message) -> liste d'attente. L'admin accepte ou refuse dans son panel
     et le code d'invitation (à usage unique) est envoyé par e-mail.
   • Inscription : un champ « Code d'invitation » apparaît quand il en faut un (mode « sur invitation » activé par l'admin).
   À ajouter dans index.html, TOUT EN DERNIER :  <script src="lk10-waitlist.js"></script>  */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var needInvite = false, inviteOnly = false;
  var stored = function () { try { return localStorage.getItem('lk10_gate_code') || ''; } catch (e) { return ''; } };

  var st = document.createElement('style');
  st.textContent =
    '#gate-extra{display:flex;flex-direction:column;gap:8px;margin-top:14px;text-align:center}' +
    '#gate-extra a{color:#aaa;font-size:13px;cursor:pointer;text-decoration:none}#gate-extra a b{color:var(--primary,#ffde00)}#gate-extra a:hover{color:#fff}' +
    '#wl-modal{display:none;position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.88);align-items:center;justify-content:center;padding:16px}#wl-modal.open{display:flex}' +
    '.wl-box{position:relative;width:min(440px,100%);max-height:92vh;overflow-y:auto;background:#151515;border:1px solid #333;border-top:3px solid var(--primary,#ffde00);border-radius:14px;padding:26px 22px 22px;color:#eee;font-family:inherit}' +
    '.wl-box h2{margin:0 0 6px;font-size:22px;color:var(--primary,#ffde00)}.wl-box p{margin:0 0 14px;font-size:13px;line-height:1.5;color:#aaa}' +
    '.wl-box label{display:block;font-size:12px;color:#bbb;margin:10px 0 4px}' +
    '.wl-box input,.wl-box textarea{width:100%;box-sizing:border-box;background:#1f1f1f;border:1px solid #333;color:#fff;border-radius:8px;padding:11px 12px;font-size:14px;font-family:inherit}' +
    '.wl-box textarea{min-height:70px;resize:vertical}.wl-box input:focus,.wl-box textarea:focus{outline:none;border-color:var(--primary,#ffde00)}' +
    '.wl-x{position:absolute;top:8px;right:12px;background:none;border:0;color:#888;font-size:28px;cursor:pointer;line-height:1}.wl-x:hover{color:#fff}' +
    '.wl-go{width:100%;margin-top:16px;background:var(--primary,#ffde00);color:#000;border:0;border-radius:8px;padding:13px;font-weight:bold;font-size:15px;cursor:pointer;font-family:inherit}.wl-go:disabled{opacity:.5;cursor:default}' +
    '.wl-msg{margin-top:12px;font-size:13px;text-align:center;min-height:18px}.wl-msg.err{color:#e74c3c}.wl-msg.ok{color:#2ecc71}';
  document.head.appendChild(st);

  /* ---------- 1. Écran d'accès ---------- */
  function addExtras() {
    var modal = document.querySelector('#discord-overlay .discord-modal'), form = $('auth-form');
    if (!modal || !form || $('gate-extra')) return;
    var d = document.createElement('div'); d.id = 'gate-extra';
    d.innerHTML = '<a id="gx-login">Déjà membre ? <b>Se connecter</b></a><a id="gx-wait">Pas de code ? <b>Demander une invitation</b></a>';
    form.after(d);
    $('gx-login').onclick = function () { try { isLoginMode = true; switchToAuthUI(); } catch (e) {} };
    $('gx-wait').onclick = openWait;
  }
  function gateTexts() {
    if (!inviteOnly || !$('access-code-input')) return;
    var t = $('auth-title'), p = $('auth-desc'), inp = $('access-code-input');
    if (t) t.textContent = 'Ciné LK10 est sur invitation';
    if (p) p.textContent = "Entre ton code d'invitation pour créer ton compte. Tu n'en as pas ? Demande une invitation : chaque demande est validée à la main.";
    if (inp) inp.placeholder = "Code d'invitation (LK10-XXXXX-XXXXX)";
  }
  fetch(API_URL + '/api/signup-mode').then(function (r) { return r.json(); }).then(function (d) { inviteOnly = !!(d && d.mode === 'invite'); gateTexts(); }).catch(function () {});
  addExtras();

  /* ---------- 2. Formulaire « demander une invitation » ---------- */
  function openWait() {
    var m = $('wl-modal');
    if (!m) {
      m = document.createElement('div'); m.id = 'wl-modal';
      m.innerHTML = '<div class="wl-box"><button class="wl-x" aria-label="Fermer">&times;</button><h2><i class="fas fa-ticket-alt"></i> Demander une invitation</h2>' +
        '<p>Laisse ton adresse e-mail : si ta demande est acceptée, tu recevras ton code d\'invitation personnel par e-mail (pense à regarder les spams).</p>' +
        '<label for="wl-user">Pseudo souhaité (facultatif)</label><input id="wl-user" maxlength="20" autocomplete="off" placeholder="Ton futur pseudo">' +
        '<label for="wl-mail">Adresse e-mail *</label><input id="wl-mail" type="email" maxlength="120" autocomplete="email" placeholder="exemple@email.com">' +
        '<label for="wl-msg">Un petit mot (facultatif)</label><textarea id="wl-msg" maxlength="300" placeholder="Comment as-tu connu le site ?"></textarea>' +
        '<button class="wl-go" id="wl-go"><i class="fas fa-paper-plane"></i> Envoyer ma demande</button><div class="wl-msg" id="wl-res"></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.wl-x')) m.classList.remove('open'); });
      $('wl-go').onclick = function () {
        var b = $('wl-go'), r = $('wl-res'), mail = $('wl-mail').value.trim();
        if (!/^\S+@\S+\.\S+$/.test(mail)) { r.className = 'wl-msg err'; r.textContent = 'Entre une adresse e-mail valide.'; return; }
        b.disabled = true; r.className = 'wl-msg'; r.textContent = 'Envoi…';
        fetch(API_URL + '/api/waitlist/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: mail, username: $('wl-user').value.trim(), message: $('wl-msg').value.trim() }) })
          .then(function (x) { return x.json().catch(function () { return {}; }); }).then(function (d) {
            if (d && d.success) { r.className = 'wl-msg ok'; r.textContent = d.message || 'Demande envoyée !'; b.style.display = 'none'; }
            else { r.className = 'wl-msg err'; r.textContent = (d && d.message) || 'Erreur, réessaie plus tard.'; b.disabled = false; }
          }).catch(function () { r.className = 'wl-msg err'; r.textContent = 'Serveur indisponible, réessaie plus tard.'; b.disabled = false; });
      };
    }
    $('wl-go').style.display = ''; $('wl-go').disabled = false; $('wl-res').textContent = '';
    m.classList.add('open'); setTimeout(function () { var u = $('wl-user'); if (u) u.focus(); }, 50);
  }

  /* ---------- 3. Inscription : champ « Code d'invitation » ---------- */
  function inviteRow(show) {
    var f = $('auth-form'); if (!f) return;
    var row = $('lk10-invite-row');
    if (!row && show) {
      row = document.createElement('div'); row.id = 'lk10-invite-row'; row.className = 'lk10-f';
      row.innerHTML = '<label for="invite-input">Code d\'invitation</label><div class="lk10-in"><i class="fas fa-ticket-alt"></i><input type="text" id="invite-input" placeholder="LK10-XXXXX-XXXXX" autocomplete="off" spellcheck="false"></div>' +
        '<div style="font-size:12px;margin-top:6px"><a style="color:#aaa;cursor:pointer" id="wl-ask">Pas de code ? <b style="color:var(--primary,#ffde00)">Demander une invitation</b></a></div>';
      var btn = $('auth-btn'); if (btn) btn.before(row); else f.appendChild(row);
      $('wl-ask').onclick = openWait;
    }
    if (row) row.style.display = show ? '' : 'none';
  }
  function syncInvite() {
    var signup; try { signup = !isLoginMode; } catch (e) { signup = false; }
    inviteRow(signup && (needInvite || inviteOnly || !stored()));
  }
  var oSw = window.switchToAuthUI;
  if (typeof oSw === 'function') window.switchToAuthUI = function () {
    var r = oSw.apply(this, arguments);
    try { var ge = $('gate-extra'); if (ge) ge.style.display = 'none'; syncInvite(); } catch (e) {}
    return r;
  };
  var oAp = window.lk10ApplyAuthMode;
  if (typeof oAp === 'function') window.lk10ApplyAuthMode = function () {
    var r = oAp.apply(this, arguments);
    try { syncInvite(); } catch (e) {}
    return r;
  };
  /* utilisés par handleAuth() dans index.html */
  window.lk10GateCode = function () { var i = $('invite-input'), v = i && i.value ? i.value.trim() : ''; return v || stored(); };
  window.lk10NeedInvite = function () { needInvite = true; syncInvite(); var i = $('invite-input'); if (i) i.focus(); };
})();
