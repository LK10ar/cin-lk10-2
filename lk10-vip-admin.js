/* Ciné LK10 — lk10-vip-admin.js : bouton admin « Clés VIP » (couronne dans le header) : génération en 1 clic + liste des clés
   À ajouter dans index.html, TOUT EN DERNIER :  <script src="lk10-vip-admin.js"></script>
   (visible seulement en mode admin : la classe body.admin-active est posée par ton index.html ; le serveur re-vérifie de toute façon) */
(function () {
  'use strict';
  var TOKEN_KEY = 'monBadgeCineLK10';
  var $ = function (id) { return document.getElementById(id); };
  var modal = null, state = { status: '', page: 1 };

  var st = document.createElement('style');
  st.textContent =
    '.vipk-btn-header{display:none;background:#b8860b;color:#fff;border:0;padding:8px 15px;border-radius:4px;font-weight:bold;cursor:pointer;align-items:center;gap:5px;transition:.3s}' +
    'body.admin-active .vipk-btn-header{display:flex}.vipk-btn-header:hover{background:#d4a017;transform:scale(1.05)}' +
    '#vipk-modal{display:none;position:fixed;inset:0;z-index:15030;background:rgba(0,0,0,.82);align-items:center;justify-content:center;padding:16px}#vipk-modal.open{display:flex}' +
    '.vipk-box{position:relative;width:min(760px,100%);max-height:92vh;overflow-y:auto;background:#151515;border:1px solid #333;border-top:3px solid #d4af37;border-radius:12px;padding:24px 20px;color:#eee;font-family:inherit}' +
    '.vipk-box h2{margin:0 0 4px;font-size:22px;color:#d4af37}.vipk-box p{margin:0 0 14px;font-size:13px;color:#aaa}' +
    '.vipk-x{position:absolute;top:8px;right:12px;background:none;border:0;color:#888;font-size:28px;cursor:pointer;line-height:1}.vipk-x:hover{color:#fff}' +
    '.vipk-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}' +
    '.vipk-row select,.vipk-row input{background:#1f1f1f;color:#fff;border:1px solid #333;border-radius:8px;padding:10px;font-size:14px;font-family:inherit;min-width:0}.vipk-row input{flex:1 1 150px}' +
    '.vipk-go{background:#d4af37;color:#000;border:0;border-radius:8px;padding:11px 16px;font-weight:bold;cursor:pointer;font-family:inherit}.vipk-go:disabled{opacity:.5}' +
    '.vipk-new{display:none;background:rgba(212,175,55,.1);border:1px dashed #d4af37;border-radius:10px;padding:12px;margin-bottom:14px}.vipk-new.on{display:block}' +
    '.vipk-code{font:700 20px "Courier New",monospace;letter-spacing:1px;color:#ffd75e;word-break:break-all}' +
    '.vipk-mini{background:#222;color:#ddd;border:1px solid #444;border-radius:6px;padding:5px 10px;font-size:12px;cursor:pointer;font-family:inherit}.vipk-mini:hover{border-color:#d4af37;color:#fff}' +
    '.vipk-tabs{display:flex;gap:6px;margin-bottom:10px}.vipk-tabs button{flex:1;background:#1f1f1f;color:#bbb;border:1px solid #333;border-radius:8px;padding:8px;cursor:pointer;font-family:inherit}.vipk-tabs button.on{border-color:#d4af37;color:#fff}' +
    '.vipk-list{display:flex;flex-direction:column;gap:6px}.vipk-item{display:grid;grid-template-columns:1fr auto;gap:6px 10px;background:#1b1b1b;border:1px solid #2a2a2a;border-radius:8px;padding:10px;font-size:13px}' +
    '.vipk-item code{font-family:"Courier New",monospace;color:#ffd75e}.vipk-item small{color:#888}.vipk-tag{font-size:11px;padding:2px 8px;border-radius:999px;font-weight:bold}.vipk-tag.a{background:rgba(46,204,113,.15);color:#2ecc71}.vipk-tag.u{background:rgba(231,76,60,.15);color:#e74c3c}' +
    '.vipk-msg{min-height:18px;font-size:13px;margin-top:8px;color:#aaa}.vipk-msg.err{color:#e74c3c}';
  document.head.appendChild(st);

  function token() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function api(path, opts) {
    opts = opts || {};
    var h = { authorization: token() }; if (opts.body) h['Content-Type'] = 'application/json';
    return fetch(API_URL + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }); });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fmt(d) { try { return new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return ''; } }
  function copy(text, btn) {
    var done = function () { if (btn) { var o = btn.textContent; btn.textContent = 'Copié ✔'; setTimeout(function () { btn.textContent = o; }, 1200); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
    else { var t = el('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
  }
  function msg(t, err) { var m = $('vipk-msg'); if (m) { m.textContent = t || ''; m.className = 'vipk-msg' + (err ? ' err' : ''); } }

  function build() {
    modal = el('div'); modal.id = 'vipk-modal';
    var box = el('div', 'vipk-box'); modal.appendChild(box);
    var x = el('button', 'vipk-x', '×'); x.setAttribute('aria-label', 'Fermer'); box.appendChild(x);
    box.appendChild(el('h2', '', '👑 Clés VIP'));
    box.appendChild(el('p', '', 'Carte cadeau reçue et vérifiée à la main ? Génère la clé en 1 clic puis envoie-la au membre.'));

    var row = el('div', 'vipk-row');
    var dur = el('select'); dur.id = 'vipk-dur';
    [['30', '30 jours (Mensuel)'], ['365', '365 jours (Annuel)']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; dur.appendChild(op); });
    var prof = el('select'); prof.id = 'vipk-prof';
    [['1', 'Solo (1 profil)'], ['2', 'Duo (2 profils)']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; prof.appendChild(op); });
    var src = el('select'); src.id = 'vipk-src';
    [['giftcard', 'Carte cadeau'], ['admin', 'Offert (admin)'], ['crypto', 'Crypto (manuel)']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; src.appendChild(op); });
    var note = el('input'); note.id = 'vipk-note'; note.maxLength = 120; note.placeholder = 'Note (pseudo du membre, n° de commande…)';
    var go = el('button', 'vipk-go', '⚡ Générer la clé'); go.id = 'vipk-go';
    [dur, prof, src, note, go].forEach(function (n) { row.appendChild(n); }); box.appendChild(row);

    var nw = el('div', 'vipk-new'); nw.id = 'vipk-new'; box.appendChild(nw);

    var tabs = el('div', 'vipk-tabs');
    [['', 'Toutes'], ['available', 'Disponibles'], ['used', 'Utilisées'], ['pay', 'Paiements crypto']].forEach(function (o) {
      var b = el('button', o[0] === state.status ? 'on' : '', o[1]); b.dataset.s = o[0]; tabs.appendChild(b);
    });
    box.appendChild(tabs);
    var list = el('div', 'vipk-list'); list.id = 'vipk-list'; box.appendChild(list);
    var more = el('div', 'vipk-row'); more.style.justifyContent = 'center'; more.style.marginTop = '12px';
    var prev = el('button', 'vipk-mini', '← Précédent'), next = el('button', 'vipk-mini', 'Suivant →'), pg = el('span', '', ''); pg.id = 'vipk-pg'; pg.style.fontSize = '12px'; pg.style.color = '#888';
    prev.id = 'vipk-prev'; next.id = 'vipk-next'; [prev, pg, next].forEach(function (n) { more.appendChild(n); }); box.appendChild(more);
    var m = el('div', 'vipk-msg'); m.id = 'vipk-msg'; box.appendChild(m);
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('.vipk-x')) modal.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.classList.remove('open'); });
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      state.status = b.dataset.s; state.page = 1;
      tabs.querySelectorAll('button').forEach(function (t) { t.classList.toggle('on', t === b); }); load();
    });
    prev.onclick = function () { if (state.page > 1) { state.page--; load(); } };
    next.onclick = function () { state.page++; load(); };
    go.onclick = function () {
      go.disabled = true; msg('Génération…');
      api('/api/admin/keys/generate', { method: 'POST', body: { durationDays: Number(dur.value), profiles: Number(prof.value), source: src.value, note: note.value.trim(), count: 1 } }).then(function (d) {
        go.disabled = false;
        if (!d.success) return msg(d.message || 'Erreur (es-tu connecté en admin ?)', true);
        var k = d.keys[0]; nw.textContent = ''; nw.classList.add('on');
        nw.appendChild(el('div', '', 'Clé de ' + k.durationDays + ' jours' + (k.profiles === 2 ? ' · DUO (2 profils)' : '') + ' — à envoyer au membre :'));
        nw.appendChild(el('div', 'vipk-code', k.code));
        var r2 = el('div', 'vipk-row'); r2.style.marginTop = '8px';
        var c1 = el('button', 'vipk-mini', 'Copier la clé'), c2 = el('button', 'vipk-mini', 'Copier un message prêt à envoyer');
        c1.onclick = function () { copy(k.code, c1); };
        c2.onclick = function () { copy('Merci pour ton soutien ! Voici ta clé VIP' + (k.profiles === 2 ? ' Duo' : '') + ' Ciné LK10 (' + k.durationDays + ' jours) : ' + k.code + '\nActive-la sur la page VIP > « Déjà une clé ? ». Elle est à usage unique.', c2); };
        r2.appendChild(c1); r2.appendChild(c2); nw.appendChild(r2); msg(''); note.value = ''; state.page = 1; load();
      }).catch(function () { go.disabled = false; msg('Serveur injoignable.', true); });
    };
  }

  var PAY = { completed: ['a', 'Payé · activé'], pending: ['u', 'En attente'], processing: ['u', 'En cours'], failed: ['u', 'Échoué'], expired: ['u', 'Expiré'], refunded: ['u', 'Remboursé'] };
  function loadPay() {
    var list = $('vipk-list'); if (!list) return;
    api('/api/admin/vip/payments').then(function (d) {
      list.textContent = ''; $('vipk-pg').textContent = ''; $('vipk-prev').disabled = $('vipk-next').disabled = true;
      if (!d.success) return msg(d.message || 'Erreur', true);
      var ok = d.payments.filter(function (p) { return p.status === 'completed'; }).length;
      msg(d.payments.length + ' paiement(s) · ' + ok + ' confirmé(s)');
      if (!d.payments.length) list.appendChild(el('div', '', 'Aucun paiement crypto pour le moment.')).style.color = '#888';
      d.payments.forEach(function (p) {
        var it = el('div', 'vipk-item'), left = el('div'), top = el('div'), st = PAY[p.status] || ['u', p.status];
        top.appendChild(el('b', '', p.user ? p.user.username : '(compte supprimé)')); top.appendChild(document.createTextNode(' '));
        top.appendChild(el('span', 'vipk-tag ' + st[0], st[1])); left.appendChild(top);
        left.appendChild(el('small', '', (p.gift ? '🎁 CADEAU · ' : '') + p.plan + ' · ' + p.amount + ' ' + String(p.currency).toUpperCase() + ' · ' + p.days + ' j · ' + fmt(p.createdAt) + (p.providerStatus ? ' · NOWPayments : ' + p.providerStatus : '') + (p.user && p.user.email ? ' · ' + p.user.email : '')));
        it.appendChild(left); list.appendChild(it);
      });
    }).catch(function () { msg('Serveur injoignable.', true); });
  }

  function load() {
    var list = $('vipk-list'); if (!list) return;
    if (state.status === 'pay') return loadPay();
    api('/api/admin/keys?limit=20&page=' + state.page + (state.status ? '&status=' + state.status : '')).then(function (d) {
      list.textContent = '';
      if (!d.success) return msg(d.message || 'Erreur', true);
      msg(d.stats.available + ' disponible(s) · ' + d.stats.used + ' utilisée(s)');
      if (!d.keys.length) list.appendChild(el('div', '', 'Aucune clé.')).style.color = '#888';
      d.keys.forEach(function (k) {
        var it = el('div', 'vipk-item'), left = el('div');
        var top = el('div'); top.appendChild(el('code', '', k.code)); top.appendChild(document.createTextNode(' '));
        top.appendChild(el('span', 'vipk-tag ' + (k.isUsed ? 'u' : 'a'), k.isUsed ? 'Utilisée' : 'Disponible')); left.appendChild(top);
        left.appendChild(el('small', '', k.durationDays + ' j · ' + (k.profiles === 2 ? 'DUO · ' : '') + k.source + ' · créée ' + fmt(k.createdAt) + (k.note ? ' · ' + k.note : '')));
        if (k.usedBy) left.appendChild(el('div', '', '→ activée par ' + k.usedBy.username + ' le ' + fmt(k.usedAt)));
        var right = el('div');
        if (!k.isUsed) {
          var c = el('button', 'vipk-mini', 'Copier'); c.onclick = function () { copy(k.code, c); };
          var del = el('button', 'vipk-mini', 'Annuler'); del.style.marginLeft = '4px';
          del.onclick = function () { if (!confirm('Supprimer cette clé non utilisée ?')) return; api('/api/admin/keys/' + k.id, { method: 'DELETE' }).then(function () { load(); }); };
          right.appendChild(c); right.appendChild(del);
        }
        it.appendChild(left); it.appendChild(right); list.appendChild(it);
      });
      $('vipk-pg').textContent = 'Page ' + d.page + ' / ' + d.pages;
      $('vipk-prev').disabled = d.page <= 1; $('vipk-next').disabled = d.page >= d.pages;
    }).catch(function () { msg('Serveur injoignable.', true); });
  }

  function addButton() {
    if ($('vipk-btn-header')) return;
    var host = document.querySelector('.header-right'); if (!host) return;
    var b = el('button', 'vipk-btn-header admin-btn'); b.id = 'vipk-btn-header'; b.title = 'Clés VIP'; b.innerHTML = '<i class="fas fa-crown"></i>';
    b.onclick = function (e) { if (e) e.stopPropagation(); if (!modal) build(); modal.classList.add('open'); load(); };
    var ref = host.querySelector('#deco-btn-header') || host.querySelector('.analytics-btn-header') || host.querySelector('.add-btn-header');
    if (ref) host.insertBefore(b, ref); else host.appendChild(b);
  }
  addButton();
  if (!$('vipk-btn-header')) document.addEventListener('DOMContentLoaded', addButton);
})();
