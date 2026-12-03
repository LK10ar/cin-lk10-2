/* Ciné LK10 — lk10-vip-admin.js (v2) : panneau admin « VIP & clés » façon page de réglages
   Menu à gauche (Générer · Toutes · Disponibles · Utilisées · Paiements crypto), cartes de stats, formulaire avec libellés,
   recherche, copie en 1 clic. Mêmes routes serveur qu'avant (rien à changer côté back).
   À ajouter dans index.html, TOUT EN DERNIER :  <script src="lk10-vip-admin.js"></script> */
(function () {
  'use strict';
  var TOKEN_KEY = 'monBadgeCineLK10';
  var $ = function (id) { return document.getElementById(id); };
  var modal = null, state = { view: 'gen', page: 1, q: '' }, lastStats = null;

  var st = document.createElement('style');
  st.textContent =
    '.vipk-btn-header{display:none;background:#b8860b;color:#fff;border:0;padding:8px 15px;border-radius:4px;font-weight:bold;cursor:pointer;align-items:center;gap:5px;transition:.3s}' +
    'body.admin-active .vipk-btn-header{display:flex}.vipk-btn-header:hover{background:#d4a017;transform:scale(1.05)}' +
    '#vipk-modal{display:none;position:fixed;inset:0;z-index:15030;background:rgba(0,0,0,.85);align-items:center;justify-content:center;padding:14px}#vipk-modal.open{display:flex}' +
    '.vipk-box{position:relative;display:grid;grid-template-columns:210px 1fr;width:min(980px,100%);height:min(720px,94vh);background:#111;border:1px solid #2c2c2c;border-radius:16px;overflow:hidden;color:#eee;font-family:inherit;box-shadow:0 30px 80px rgba(0,0,0,.7)}' +
    '.vipk-side{background:#0b0b0b;border-right:1px solid #222;padding:18px 12px;display:flex;flex-direction:column;gap:4px;overflow-y:auto}' +
    '.vipk-brand{display:flex;align-items:center;gap:10px;font-weight:900;color:#d4af37;font-size:17px;padding:2px 8px 16px}.vipk-brand i{font-size:20px}' +
    '.vipk-lab{font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#666;padding:12px 10px 4px;font-weight:800}' +
    '.vipk-nav{display:flex;align-items:center;gap:10px;background:none;border:0;color:#aaa;padding:11px 12px;border-radius:10px;font:600 14px inherit;font-family:inherit;cursor:pointer;text-align:left;min-height:44px}' +
    '.vipk-nav i{width:18px;text-align:center}.vipk-nav:hover{background:#1a1a1a;color:#fff}.vipk-nav.on{background:rgba(212,175,55,.14);color:#ffd75e}' +
    '.vipk-main{display:flex;flex-direction:column;min-width:0;min-height:0}' +
    '.vipk-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 22px 12px;border-bottom:1px solid #222}.vipk-head h2{margin:0;font-size:20px;color:#fff}.vipk-head p{margin:2px 0 0;font-size:12.5px;color:#888}' +
    '.vipk-x{background:none;border:0;color:#888;font-size:30px;cursor:pointer;line-height:1;width:44px;height:44px}.vipk-x:hover{color:#fff}' +
    '.vipk-body{flex:1;overflow-y:auto;padding:18px 22px 22px}' +
    '.vipk-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px}.vipk-stat{background:#181818;border:1px solid #262626;border-radius:12px;padding:12px 14px}.vipk-stat b{display:block;font-size:24px;color:#ffd75e}.vipk-stat span{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#888}' +
    '.vipk-card{background:#171717;border:1px solid #262626;border-radius:12px;padding:16px;margin-bottom:14px}.vipk-card h3{margin:0 0 12px;font-size:15px;color:#fff}' +
    '.vipk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}' +
    '.vipk-f label{display:block;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#8a8a8a;margin:0 0 6px}' +
    '.vipk-f select,.vipk-f input,.vipk-search{width:100%;box-sizing:border-box;background:#0f0f0f;color:#fff;border:1px solid #333;border-radius:10px;padding:0 12px;height:46px;font-size:14px;font-family:inherit}' +
    '.vipk-f select:focus,.vipk-f input:focus,.vipk-search:focus{outline:none;border-color:#d4af37}' +
    '.vipk-go{background:linear-gradient(135deg,#d4af37,#b8860b);color:#1a1200;border:0;border-radius:10px;padding:0 20px;height:46px;font-weight:900;cursor:pointer;font-family:inherit;font-size:14px}.vipk-go:disabled{opacity:.5}' +
    '.vipk-new{display:none;background:rgba(212,175,55,.08);border:1px dashed #d4af37;border-radius:12px;padding:14px;margin-top:14px}.vipk-new.on{display:block}' +
    '.vipk-code{font:700 22px "Courier New",monospace;letter-spacing:1px;color:#ffd75e;word-break:break-all;margin:6px 0}' +
    '.vipk-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}' +
    '.vipk-mini{background:#222;color:#ddd;border:1px solid #444;border-radius:8px;padding:8px 12px;font-size:12.5px;cursor:pointer;font-family:inherit;min-height:36px}.vipk-mini:hover{border-color:#d4af37;color:#fff}.vipk-mini:disabled{opacity:.4}.vipk-mini.red:hover{border-color:#e74c3c;color:#ff8c7d}' +
    '.vipk-list{display:flex;flex-direction:column;gap:8px;margin-top:12px}.vipk-item{display:grid;grid-template-columns:1fr auto;gap:6px 12px;align-items:center;background:#181818;border:1px solid #262626;border-radius:12px;padding:12px 14px;font-size:13px}' +
    '.vipk-item code{font-family:"Courier New",monospace;color:#ffd75e;font-size:14px}.vipk-item small{color:#888;display:block;margin-top:3px}' +
    '.vipk-tag{font-size:11px;padding:2px 9px;border-radius:999px;font-weight:800;margin-left:6px}.vipk-tag.a{background:rgba(46,204,113,.15);color:#2ecc71}.vipk-tag.u{background:rgba(231,76,60,.15);color:#e74c3c}.vipk-tag.d{background:rgba(212,175,55,.18);color:#ffd75e}' +
    '.vipk-msg{min-height:18px;font-size:13px;margin-top:10px;color:#aaa}.vipk-msg.err{color:#e74c3c}' +
    '.vipk-pager{display:flex;justify-content:center;align-items:center;gap:10px;margin-top:14px;font-size:12px;color:#888}' +
    '@media(max-width:760px){.vipk-box{grid-template-columns:1fr;grid-template-rows:auto 1fr;height:96vh}.vipk-side{flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid #222;padding:8px}.vipk-brand,.vipk-lab{display:none}.vipk-nav{white-space:nowrap;padding:8px 12px}.vipk-stats{grid-template-columns:repeat(3,1fr)}.vipk-body{padding:14px}}';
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
  function field(label, node) { var f = el('div', 'vipk-f'); f.appendChild(el('label', '', label)); f.appendChild(node); return f; }
  function sel(id, opts) { var s = el('select'); s.id = id; opts.forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; s.appendChild(op); }); return s; }

  var VIEWS = [
    ['gen', 'fa-wand-magic-sparkles', 'Générer une clé', 'Carte cadeau reçue et vérifiée ? Crée la clé en 1 clic puis envoie-la au membre.'],
    ['', 'fa-key', 'Toutes les clés', 'Toutes les clés créées, de la plus récente à la plus ancienne.'],
    ['available', 'fa-circle-check', 'Disponibles', 'Clés prêtes à être activées.'],
    ['used', 'fa-user-check', 'Utilisées', 'Clés déjà activées, avec le membre concerné.'],
    ['pay', 'fa-coins', 'Paiements crypto', 'Factures NOWPayments et leur statut.']
  ];

  function build() {
    modal = el('div'); modal.id = 'vipk-modal';
    var box = el('div', 'vipk-box'); modal.appendChild(box);
    var side = el('div', 'vipk-side'); box.appendChild(side);
    var br = el('div', 'vipk-brand'); br.innerHTML = '<i class="fas fa-crown"></i> VIP &amp; clés'; side.appendChild(br);
    side.appendChild(el('div', 'vipk-lab', 'Gestion'));
    VIEWS.forEach(function (v) {
      var b = el('button', 'vipk-nav' + (v[0] === state.view ? ' on' : '')); b.dataset.v = v[0]; b.innerHTML = '<i class="fas ' + v[1] + '"></i> ' + v[2]; side.appendChild(b);
    });
    var main = el('div', 'vipk-main'); box.appendChild(main);
    var head = el('div', 'vipk-head'), hl = el('div'); hl.appendChild(el('h2', '', '')); hl.appendChild(el('p', '', '')); head.appendChild(hl);
    var x = el('button', 'vipk-x', '×'); x.setAttribute('aria-label', 'Fermer'); head.appendChild(x); main.appendChild(head);
    var body = el('div', 'vipk-body'); body.id = 'vipk-body'; main.appendChild(body);
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('.vipk-x')) modal.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.classList.remove('open'); });
    side.addEventListener('click', function (e) {
      var b = e.target.closest('.vipk-nav'); if (!b) return;
      state.view = b.dataset.v; state.page = 1; state.q = '';
      side.querySelectorAll('.vipk-nav').forEach(function (t) { t.classList.toggle('on', t === b); }); render();
    });
  }

  function statsBar(s) {
    var w = el('div', 'vipk-stats');
    [['Disponibles', s.available], ['Utilisées', s.used], ['Total', (s.available || 0) + (s.used || 0)]].forEach(function (a) {
      var c = el('div', 'vipk-stat'); c.appendChild(el('b', '', a[1] == null ? '–' : a[1])); c.appendChild(el('span', '', a[0])); w.appendChild(c);
    }); return w;
  }

  function render() {
    var v = VIEWS.filter(function (x) { return x[0] === state.view; })[0] || VIEWS[0];
    var h = modal.querySelector('.vipk-head h2'), p = modal.querySelector('.vipk-head p');
    h.textContent = v[2]; p.textContent = v[3];
    var body = $('vipk-body'); body.textContent = '';
    if (state.view === 'gen') return renderGen(body);
    if (state.view === 'pay') { body.appendChild(el('div', 'vipk-msg')).id = 'vipk-msg'; var l = el('div', 'vipk-list'); l.id = 'vipk-list'; body.appendChild(l); return loadPay(); }
    var s = el('input', 'vipk-search'); s.id = 'vipk-q'; s.placeholder = 'Rechercher (code, note, pseudo…)'; s.value = state.q; body.appendChild(s);
    s.oninput = function () { state.q = s.value.trim().toLowerCase(); filterList(); };
    var m = el('div', 'vipk-msg'); m.id = 'vipk-msg'; body.appendChild(m);
    var l2 = el('div', 'vipk-list'); l2.id = 'vipk-list'; body.appendChild(l2);
    var pg = el('div', 'vipk-pager'); var pr = el('button', 'vipk-mini', '← Précédent'), nx = el('button', 'vipk-mini', 'Suivant →'), t = el('span'); t.id = 'vipk-pg';
    pr.id = 'vipk-prev'; nx.id = 'vipk-next'; [pr, t, nx].forEach(function (n) { pg.appendChild(n); }); body.appendChild(pg);
    pr.onclick = function () { if (state.page > 1) { state.page--; loadKeys(); } };
    nx.onclick = function () { state.page++; loadKeys(); };
    loadKeys();
  }

  function renderGen(body) {
    var sw = el('div'); sw.id = 'vipk-statwrap'; body.appendChild(sw);
    if (lastStats) sw.appendChild(statsBar(lastStats));
    api('/api/admin/keys?limit=1').then(function (d) { if (d.success) { lastStats = d.stats; sw.textContent = ''; sw.appendChild(statsBar(d.stats)); } });
    var card = el('div', 'vipk-card'); card.appendChild(el('h3', '', 'Nouvelle clé'));
    var g = el('div', 'vipk-grid');
    var dur = sel('vipk-dur', [['30', '30 jours (Mensuel)'], ['365', '365 jours (Annuel)']]);
    var prof = sel('vipk-prof', [['1', 'Solo · 1 profil'], ['2', 'Duo · 2 profils']]);
    var src = sel('vipk-src', [['giftcard', 'Carte cadeau'], ['admin', 'Offert (admin)'], ['crypto', 'Crypto (manuel)']]);
    var note = el('input'); note.id = 'vipk-note'; note.maxLength = 120; note.placeholder = 'Pseudo du membre, n° de commande…';
    g.appendChild(field('Durée', dur)); g.appendChild(field('Formule', prof)); g.appendChild(field('Origine', src)); g.appendChild(field('Note', note));
    card.appendChild(g);
    var r = el('div', 'vipk-row'); r.style.marginTop = '14px';
    var go = el('button', 'vipk-go', '⚡ Générer la clé'); go.id = 'vipk-go'; r.appendChild(go); card.appendChild(r);
    var nw = el('div', 'vipk-new'); nw.id = 'vipk-new'; card.appendChild(nw);
    var m = el('div', 'vipk-msg'); m.id = 'vipk-msg'; card.appendChild(m); body.appendChild(card);
    go.onclick = function () {
      go.disabled = true; msg('Génération…');
      api('/api/admin/keys/generate', { method: 'POST', body: { durationDays: Number(dur.value), profiles: Number(prof.value), source: src.value, note: note.value.trim(), count: 1 } }).then(function (d) {
        go.disabled = false;
        if (!d.success) return msg(d.message || 'Erreur (es-tu connecté en admin ?)', true);
        var k = d.keys[0]; nw.textContent = ''; nw.classList.add('on');
        nw.appendChild(el('div', '', 'Clé de ' + k.durationDays + ' jours' + (k.profiles === 2 ? ' · DUO (2 profils)' : '') + ' — à envoyer au membre :'));
        nw.appendChild(el('div', 'vipk-code', k.code));
        var r2 = el('div', 'vipk-row'), c1 = el('button', 'vipk-mini', 'Copier la clé'), c2 = el('button', 'vipk-mini', 'Copier un message prêt à envoyer');
        c1.onclick = function () { copy(k.code, c1); };
        c2.onclick = function () { copy('Merci pour ton soutien ! Voici ta clé VIP' + (k.profiles === 2 ? ' Duo' : '') + ' Ciné LK10 (' + k.durationDays + ' jours) : ' + k.code + '\nActive-la dans Paramètres > VIP & clés (ou à la connexion). Elle est à usage unique.', c2); };
        r2.appendChild(c1); r2.appendChild(c2); nw.appendChild(r2); msg(''); note.value = '';
        api('/api/admin/keys?limit=1').then(function (s) { if (s.success) { lastStats = s.stats; sw.textContent = ''; sw.appendChild(statsBar(s.stats)); } });
      }).catch(function () { go.disabled = false; msg('Serveur injoignable.', true); });
    };
  }

  function filterList() {
    var q = state.q;
    document.querySelectorAll('#vipk-list .vipk-item').forEach(function (it) { it.style.display = !q || it.textContent.toLowerCase().indexOf(q) > -1 ? '' : 'none'; });
  }

  var PAY = { completed: ['a', 'Payé · activé'], pending: ['u', 'En attente'], processing: ['u', 'En cours'], failed: ['u', 'Échoué'], expired: ['u', 'Expiré'], refunded: ['u', 'Remboursé'] };
  function loadPay() {
    var list = $('vipk-list'); if (!list) return;
    api('/api/admin/vip/payments').then(function (d) {
      list.textContent = '';
      if (!d.success) return msg(d.message || 'Erreur', true);
      var ok = d.payments.filter(function (p) { return p.status === 'completed'; }).length;
      msg(d.payments.length + ' paiement(s) · ' + ok + ' confirmé(s)');
      if (!d.payments.length) list.appendChild(el('div', 'vipk-msg', 'Aucun paiement crypto pour le moment.'));
      d.payments.forEach(function (p) {
        var it = el('div', 'vipk-item'), left = el('div'), top = el('div'), s = PAY[p.status] || ['u', p.status];
        top.appendChild(el('b', '', p.user ? p.user.username : '(compte supprimé)'));
        top.appendChild(el('span', 'vipk-tag ' + s[0], s[1])); left.appendChild(top);
        left.appendChild(el('small', '', (p.gift ? '🎁 CADEAU · ' : '') + p.plan + ' · ' + p.amount + ' ' + String(p.currency).toUpperCase() + ' · ' + p.days + ' j · ' + fmt(p.createdAt) + (p.providerStatus ? ' · NOWPayments : ' + p.providerStatus : '') + (p.user && p.user.email ? ' · ' + p.user.email : '')));
        it.appendChild(left); list.appendChild(it);
      });
    }).catch(function () { msg('Serveur injoignable.', true); });
  }

  function loadKeys() {
    var list = $('vipk-list'); if (!list) return;
    api('/api/admin/keys?limit=20&page=' + state.page + (state.view ? '&status=' + state.view : '')).then(function (d) {
      list.textContent = '';
      if (!d.success) return msg(d.message || 'Erreur', true);
      lastStats = d.stats; msg(d.stats.available + ' disponible(s) · ' + d.stats.used + ' utilisée(s)');
      if (!d.keys.length) list.appendChild(el('div', 'vipk-msg', 'Aucune clé.'));
      d.keys.forEach(function (k) {
        var it = el('div', 'vipk-item'), left = el('div'), top = el('div');
        top.appendChild(el('code', '', k.code));
        top.appendChild(el('span', 'vipk-tag ' + (k.isUsed ? 'u' : 'a'), k.isUsed ? 'Utilisée' : 'Disponible'));
        if (k.profiles === 2) top.appendChild(el('span', 'vipk-tag d', 'DUO'));
        left.appendChild(top);
        left.appendChild(el('small', '', k.durationDays + ' j · ' + k.source + ' · créée ' + fmt(k.createdAt) + (k.note ? ' · ' + k.note : '')));
        if (k.usedBy) left.appendChild(el('small', '', '→ activée par ' + k.usedBy.username + ' le ' + fmt(k.usedAt)));
        var right = el('div', 'vipk-row');
        if (!k.isUsed) {
          var c = el('button', 'vipk-mini', 'Copier'); c.onclick = function () { copy(k.code, c); };
          var del = el('button', 'vipk-mini red', 'Annuler');
          del.onclick = function () { if (!confirm('Supprimer cette clé non utilisée ?')) return; api('/api/admin/keys/' + k.id, { method: 'DELETE' }).then(function () { loadKeys(); }); };
          right.appendChild(c); right.appendChild(del);
        }
        it.appendChild(left); it.appendChild(right); list.appendChild(it);
      });
      $('vipk-pg').textContent = 'Page ' + d.page + ' / ' + d.pages;
      $('vipk-prev').disabled = d.page <= 1; $('vipk-next').disabled = d.page >= d.pages; filterList();
    }).catch(function () { msg('Serveur injoignable.', true); });
  }

  function addButton() {
    if ($('vipk-btn-header')) return;
    var host = document.querySelector('.header-right'); if (!host) return;
    var b = el('button', 'vipk-btn-header admin-btn'); b.id = 'vipk-btn-header'; b.title = 'VIP & clés'; b.innerHTML = '<i class="fas fa-crown"></i>';
    b.onclick = function (e) { if (e) e.stopPropagation(); if (!modal) build(); modal.classList.add('open'); render(); };
    var ref = host.querySelector('#deco-btn-header') || host.querySelector('.analytics-btn-header') || host.querySelector('.add-btn-header');
    if (ref) host.insertBefore(b, ref); else host.appendChild(b);
  }
  addButton();
  if (!$('vipk-btn-header')) document.addEventListener('DOMContentLoaded', addButton);
})();
