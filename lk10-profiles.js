/* Ciné LK10 — lk10-profiles.js : PROFILS façon Netflix
   • Formule Duo (VIP à 8 € / 38 €) = 2 profils SÉPARÉS : favoris, « à voir plus tard », top, historique et reprise propres à chaque profil.
   • Écran « Qui regarde ? » à l'ouverture (comptes Duo), création du profil à l'inscription, « Gérer les profils », bloc dans Paramètres.
   • Clic sur la photo de profil (en haut à droite) = menu pour changer de profil (comme Netflix).
   • Le profil actif est envoyé au serveur dans l'en-tête  x-profile  (ajouté tout seul à chaque requête vers l'API).
   À ajouter dans index.html JUSTE APRÈS le bloc <div id="cover-page"> (avec lk10-cover-tv.js) :  <script src="lk10-profiles.js"></script>
   et dans <head> :  <link rel="stylesheet" href="lk10-profiles.css"> */
(function () {
  'use strict';
  var TOKEN_KEY = 'monBadgeCineLK10', PKEY = 'lk10_profile', OKKEY = 'lk10_pf_ok';
  var de = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var store = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var sset = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var API = function () { try { return API_URL; } catch (e) { return 'https://backend-cin-lk10.onrender.com'; } };
  var cu = function () { try { return currentUser; } catch (e) { return null; } };
  var access = function () { try { return !!hasAccess; } catch (e) { return false; } };
  function curP() { return store(PKEY) || 'main'; }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function icon(cls) { var i = document.createElement('i'); i.className = cls; return i; }

  /* Pas connecté : on oublie tout profil mémorisé (déconnexion) */
  if (!store(TOKEN_KEY)) { try { localStorage.removeItem(PKEY); sessionStorage.removeItem(OKKEY); } catch (e) {} }

  /* ====================== 1. Le profil actif accompagne chaque requête vers l'API ====================== */
  var oFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '', p = curP();
      if (p !== 'main' && url.indexOf(API()) === 0) {
        init = init || {};
        var hd = new Headers(init.headers || (typeof input !== 'string' && input && input.headers) || {});
        if (!hd.has('x-profile')) hd.set('x-profile', p);
        init.headers = hd;
      }
    } catch (e) {}
    return oFetch.call(this, input, init);
  };
  function api(path, method, body) {
    return fetch(API() + path, { method: method || 'GET', headers: { 'Content-Type': 'application/json', authorization: store(TOKEN_KEY) || '' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._http = r.status; return d; }); });
  }

  /* ====================== 2. Avatars : préréglages dessinés, import de fichier, lien ====================== */
  var EMO = ['🦊', '🐼', '🐯', '🦁', '🐸', '🐙', '🦄', '🐲', '🤖', '👽', '🎃', '🧙'];
  var COL = [['#ff9a3c', '#ff5f6d'], ['#36d1dc', '#5b86e5'], ['#f7971e', '#ffd200'], ['#11998e', '#38ef7d'], ['#8e2de2', '#4a00e0'], ['#ee0979', '#ff6a00'], ['#00c6ff', '#0072ff'], ['#f953c6', '#b91d73'], ['#3a3a3a', '#101010'], ['#1d976c', '#93f9b9'], ['#fc4a1a', '#f7b733'], ['#4776e6', '#8e54e9']];
  var presetCache = {};
  function preset(i) {
    if (presetCache[i]) return presetCache[i];
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, COL[i][0]); g.addColorStop(1, COL[i][1]); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.font = '140px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(EMO[i], 128, 138);
    return (presetCache[i] = c.toDataURL('image/png'));
  }
  function initialAvatar(name) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
    x.fillStyle = '#ffde00'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#000'; x.font = '900 130px system-ui,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText((String(name || '?').trim()[0] || '?').toUpperCase(), 128, 138); return c.toDataURL('image/png');
  }
  function readFile(f) { return new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = ko; r.readAsDataURL(f); }); }
  function fromFile(file) {
    if (!file || !/^image\//.test(file.type)) return Promise.reject(new Error("Ce fichier n'est pas une image."));
    return readFile(file).then(function (d) {
      if (file.type === 'image/gif') { if (file.size > 150 * 1024) throw new Error('GIF trop lourd (max 150 Ko). Utilise un lien.'); return d; }
      return new Promise(function (ok, ko) {
        var im = new Image();
        im.onload = function () { var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), s = Math.max(256 / im.width, 256 / im.height), w = im.width * s, hh = im.height * s; x.drawImage(im, (256 - w) / 2, (256 - hh) / 2, w, hh); ok(c.toDataURL('image/jpeg', .85)); };
        im.onerror = ko; im.src = d;
      });
    });
  }
  /* Sélecteur d'avatar : renvoie { el, get() } */
  function picker(initial, name) {
    var pic = initial || '', root = h('div');
    var big = h('div', 'pf-big'), img = document.createElement('img'); img.alt = ''; big.appendChild(img); root.appendChild(big);
    function show() { img.src = pic || initialAvatar(name && name()); }
    show();
    root.appendChild(h('span', 'pf-lab', 'Choisis une image'));
    var grid = h('div', 'pf-presets');
    for (var i = 0; i < EMO.length; i++) (function (k) {
      var b = h('button'); b.type = 'button'; b.setAttribute('aria-label', 'Avatar ' + (k + 1));
      var im = document.createElement('img'); im.alt = ''; im.src = preset(k); b.appendChild(im);
      b.onclick = function () { pic = preset(k); show(); mark(b); };
      grid.appendChild(b);
    })(i);
    function mark(btn) { grid.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === btn); }); }
    root.appendChild(grid);
    var row = h('div', 'pf-btnrow'), file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.style.display = 'none';
    var up = h('button', 'pf-btn', '📁 Importer une image'); up.type = 'button'; up.onclick = function () { file.click(); };
    file.onchange = function () { if (!file.files[0]) return; fromFile(file.files[0]).then(function (d) { pic = d; show(); mark(null); }).catch(function (e) { alert(e.message || 'Image impossible à lire.'); }); file.value = ''; };
    row.appendChild(up); row.appendChild(file); root.appendChild(row);
    root.appendChild(h('span', 'pf-lab', 'ou colle un lien (GIF accepté)'));
    var url = document.createElement('input'); url.type = 'url'; url.placeholder = 'https://…'; url.setAttribute('autocomplete', 'off');
    url.addEventListener('change', function () { var v = url.value.trim(); if (/^https?:\/\//i.test(v)) { pic = v; show(); mark(null); } });
    root.appendChild(url);
    return { el: root, get: function () { return pic; }, set: function (v) { pic = v; show(); } };
  }

  /* ====================== 3. Liste des profils ====================== */
  var L = null;
  function fetchList() {
    return api('/api/profiles').then(function (d) { if (d && d.success) { L = d; renderSettings(); return d; } return L; }).catch(function () { return L; });
  }
  var activeId = function () { var u = cu(); return (u && u.profileId) || 'main'; };
  function ageDays() { var u = cu(), t = u && u._id ? parseInt(String(u._id).slice(0, 8), 16) * 1000 : 0; return t ? (Date.now() - t) / 86400000 : 9999; }
  function av(p) { return p.pic || initialAvatar(p.name); }

  /* ====================== 4. Changer de profil (rechargement propre, sans l'écran de chargement) ====================== */
  function loadingScreen() {
    var l = $('pf-load'); if (!l) { l = h('div'); l.id = 'pf-load'; l.appendChild(icon('fas fa-circle-notch')); l.appendChild(h('div', '', 'Chargement du profil…')); document.body.appendChild(l); }
    l.classList.add('open');
  }
  function switchTo(id) {
    sset(PKEY, id); try { sessionStorage.setItem(OKKEY, '1'); sessionStorage.setItem('lk10_skipcover', '1'); } catch (e) {}
    if (id === activeId()) { closeGate(); closeMenu(); return; }
    loadingScreen(); setTimeout(function () { location.reload(); }, 60);
  }
  function markOk() { try { sessionStorage.setItem(OKKEY, '1'); } catch (e) {} }

  /* ====================== 5. Création / modification d'un profil ====================== */
  function openEdit(opts) {   // opts : { mode:'create'|'edit', p:{id,name,pic,main}, done:fn }
    var m = $('pf-edit'); if (m) m.remove();
    m = h('div'); m.id = 'pf-edit'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    var box = h('div', 'pf-box'), p = opts.p || { name: '', pic: '' };
    var x = h('button', 'pf-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fermer'); x.onclick = close; box.appendChild(x);
    box.appendChild(h('h2', '', opts.mode === 'create' ? 'Nouveau profil' : 'Modifier le profil'));
    var nameIn = document.createElement('input'); nameIn.type = 'text'; nameIn.maxLength = 20; nameIn.placeholder = 'Ex : Marie'; nameIn.value = p.name || ''; nameIn.setAttribute('autocomplete', 'off');
    var pk = picker(p.pic || '', function () { return nameIn.value; });
    box.appendChild(pk.el);
    box.appendChild(h('span', 'pf-lab', 'Nom du profil')); box.appendChild(nameIn);
    var msg = h('div', 'pf-msg'); box.appendChild(msg);
    var foot = h('div', 'pf-foot');
    var save = h('button', 'pf-btn gold', opts.mode === 'create' ? 'Créer' : 'Enregistrer'); save.type = 'button';
    var cancel = h('button', 'pf-btn', 'Annuler'); cancel.type = 'button'; cancel.onclick = close;
    foot.appendChild(cancel); foot.appendChild(save);
    if (opts.mode === 'edit' && !p.main) {
      var del = h('button', 'pf-btn red', '🗑 Supprimer'); del.type = 'button';
      del.onclick = function () {
        if (!confirm('Supprimer le profil « ' + p.name + ' » ? Ses favoris et son historique seront définitivement perdus.')) return;
        api('/api/profiles/' + encodeURIComponent(p.id), 'DELETE').then(function (d) {
          if (!d.success) { msg.className = 'pf-msg err'; msg.textContent = d.message || 'Erreur.'; return; }
          L = d; close(); if (curP() === p.id) { sset(PKEY, 'main'); switchTo('main'); return; } if (opts.done) opts.done(d);
        });
      };
      foot.appendChild(del);
    }
    box.appendChild(foot); m.appendChild(box); document.body.appendChild(m); m.classList.add('open');
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    nameIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save.click(); } });
    setTimeout(function () { nameIn.focus(); }, 60);
    function close() { m.remove(); }
    save.onclick = function () {
      var name = nameIn.value.trim(); if (!name) { msg.className = 'pf-msg err'; msg.textContent = 'Donne un nom à ce profil.'; nameIn.focus(); return; }
      var pic = pk.get() || initialAvatar(name);
      save.disabled = true; msg.className = 'pf-msg'; msg.textContent = 'Enregistrement…';
      var req = opts.mode === 'create' ? api('/api/profiles', 'POST', { name: name, pic: pic }) : api('/api/profiles/' + encodeURIComponent(p.id) + '/update', 'POST', { name: name, pic: pic });
      req.then(function (d) {
        save.disabled = false;
        if (!d.success) {
          msg.className = 'pf-msg err'; msg.textContent = d.message || 'Erreur.';
          if (d.needDuo) { var up = h('div', 'pf-up'); up.appendChild(document.createTextNode('Ta formule inclut 1 seul profil. ')); var a = h('a', '', 'Découvrir la formule Duo (2 profils) →'); a.href = 'vip.html'; up.appendChild(a); box.appendChild(up); }
          return;
        }
        L = d; renderSettings();
        var u = cu(), edited = opts.mode === 'edit' && (p.id === activeId());
        if (edited && u) { u.profileName = name; u.profilePic = pic; var na = $('nav-avatar'); if (na) na.src = pic; }
        close(); if (opts.done) opts.done(d);
      }).catch(function () { save.disabled = false; msg.className = 'pf-msg err'; msg.textContent = 'Serveur injoignable.'; });
    };
  }

  /* ====================== 6. « Qui regarde ? » + création du premier profil ====================== */
  function gate() {
    var g = $('pf-gate'); if (!g) { g = h('div'); g.id = 'pf-gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); document.body.appendChild(g); }
    return g;
  }
  function closeGate() { var g = $('pf-gate'); if (g) g.classList.remove('open'); }
  function head(g, title, sub) {
    g.textContent = ''; var inn = h('div', 'pf-in');
    var lg = document.createElement('img'); lg.className = 'pf-logo'; lg.src = 'asset/logolk10.png'; lg.alt = 'Ciné LK10'; lg.onerror = function () { lg.remove(); }; inn.appendChild(lg);
    inn.appendChild(h('h1', '', title)); inn.appendChild(h('p', 'pf-sub', sub)); g.appendChild(inn); return inn;
  }
  function showSetup(d) {
    var g = gate(), inn = head(g, 'Crée ton profil', "C'est ton profil principal. Tu pourras le modifier quand tu veux (Paramètres → Gérer les profils).");
    var u = cu() || {}, box = h('div', 'pf-box'); box.style.margin = '0 auto';
    var nameIn = document.createElement('input'); nameIn.type = 'text'; nameIn.maxLength = 20; nameIn.value = (u.profileName && d.setup ? u.profileName : (u.username || '')).slice(0, 20); nameIn.setAttribute('autocomplete', 'off');
    var pk = picker(u.profilePic && !/6VBx3io/.test(u.profilePic) ? u.profilePic : '', function () { return nameIn.value; });
    box.appendChild(pk.el); box.appendChild(h('span', 'pf-lab', 'Nom du profil')); box.appendChild(nameIn);
    var msg = h('div', 'pf-msg'); box.appendChild(msg);
    var go = h('button', 'pf-btn gold', 'Continuer'); go.type = 'button'; go.style.width = '100%'; go.style.marginTop = '14px'; box.appendChild(go);
    var skip = h('button', 'pf-btn', 'Passer pour le moment'); skip.type = 'button'; skip.style.width = '100%'; skip.style.marginTop = '8px'; box.appendChild(skip);
    skip.onclick = function () { if (d.max >= 2 && !sessionStorage.getItem(OKKEY)) showPick(d); else { markOk(); closeGate(); } };
    inn.appendChild(box); g.classList.add('open');
    go.onclick = function () {
      var name = nameIn.value.trim(); if (!name) { msg.className = 'pf-msg err'; msg.textContent = 'Donne un nom à ton profil.'; return; }
      go.disabled = true; msg.className = 'pf-msg'; msg.textContent = 'Enregistrement…';
      var body = { name: name }, pic = pk.get(); if (pic) body.pic = pic;
      api('/api/profiles/main/update', 'POST', body).then(function (r) {
        go.disabled = false;
        if (!r.success) { msg.className = 'pf-msg err'; msg.textContent = (r.message || 'Erreur') + ' — tu peux cliquer sur « Passer pour le moment ».'; return; }
        L = r; if (cu()) { cu().profileName = name; if (pic) { cu().profilePic = pic; var na = $('nav-avatar'); if (na) na.src = pic; } }
        if (r.max >= 2 && !sessionStorage.getItem(OKKEY)) showPick(r); else { markOk(); closeGate(); }
      });
    };
    setTimeout(function () { nameIn.focus(); }, 80);
  }
  function card(p, extra) {
    var b = h('button', 'pf-card' + (p.locked ? ' lock' : '') + (p.id === activeId() ? ' cur' : '') + (extra ? ' ' + extra : '')); b.type = 'button';
    var a = h('div', 'pf-av'), im = document.createElement('img'); im.alt = ''; im.src = av(p); a.appendChild(im); b.appendChild(a); b.appendChild(h('div', 'pf-nm', p.name)); return b;
  }
  function addCard(onclick, label) {
    var b = h('button', 'pf-card add'); b.type = 'button'; b.appendChild(h('div', 'pf-av', '+')); b.appendChild(h('div', 'pf-nm', label || 'Ajouter')); b.onclick = onclick; return b;
  }
  function showPick(d) {
    var g = gate(), inn = head(g, 'Qui regarde ?', 'Choisis ton profil pour continuer.'), row = h('div', 'pf-row');
    d.profiles.forEach(function (p) {
      var c = card(p);
      c.onclick = function () { if (p.locked) { if (confirm('Ce profil est verrouillé (la formule Duo est terminée). Voir les offres VIP ?')) location.href = 'vip.html'; return; } switchTo(p.id); };
      row.appendChild(c);
    });
    if (d.profiles.length < d.max) row.appendChild(addCard(function () { openEdit({ mode: 'create', done: function (nd) { showPick(nd); } }); }, 'Ajouter'));
    inn.appendChild(row);
    var act = h('div', 'pf-actions');
    var mg = h('button', 'pf-btn'); mg.type = 'button'; mg.appendChild(icon('fas fa-cog')); mg.appendChild(document.createTextNode(' Gérer les profils')); mg.onclick = function () { openManage(function () { fetchList().then(function (nd) { if (nd) showPick(nd); }); }); };
    var lo = h('button', 'pf-btn'); lo.type = 'button'; lo.appendChild(icon('fas fa-sign-out-alt')); lo.appendChild(document.createTextNode(' Déconnexion'));
    lo.onclick = function () { try { if (typeof logoutUser === 'function') logoutUser(); } catch (e) {} };
    act.appendChild(mg); act.appendChild(lo); inn.appendChild(act);
    g.classList.add('open');
    var first = row.querySelector('.pf-card.cur') || row.querySelector('.pf-card'); if (first) setTimeout(function () { first.focus(); }, 80);
  }
  var started = false;
  function runGate() {
    started = true;
    fetchList().then(function (d) {
      if (!d) return;
      var cur = curP();
      if (cur !== 'main' && !d.profiles.some(function (p) { return p.id === cur && !p.locked; })) { sset(PKEY, 'main'); if (activeId() !== 'main') { loadingScreen(); location.reload(); return; } }
      var needSetup = !d.setup && ageDays() < 1;   // seulement les comptes tout neufs : les anciens ont déjà leur profil (pseudo + photo)
      var needPick = d.max >= 2 && !sessionStorage.getItem(OKKEY);
      if (needSetup) showSetup(d); else if (needPick) showPick(d); else markOk();
    });
  }
  /* on démarre dès que l'accès est ouvert (connexion faite, VIP éventuel déjà activé) */
  var poll = setInterval(function () { if (!started && access() && store(TOKEN_KEY)) { clearInterval(poll); runGate(); } }, 300);

  /* ====================== 7. Page « Gérer les profils » ====================== */
  function openManage(onClose) {
    var pg = $('pf-manage'); if (!pg) { pg = h('div'); pg.id = 'pf-manage'; pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-modal', 'true'); document.body.appendChild(pg); }
    function paint(d) {
      pg.textContent = ''; var inn = h('div', 'pf-in'); inn.style.maxWidth = '860px';
      inn.appendChild(h('h1', '', 'Gérer les profils'));
      var cnt = h('span', 'pf-count', d.profiles.filter(function (p) { return !p.locked; }).length + '/' + d.max + ' profil' + (d.max > 1 ? 's' : '') + ' actif' + (d.max > 1 ? 's' : '')); inn.appendChild(cnt);
      inn.appendChild(h('p', 'pf-sub', 'Chaque profil garde ses propres favoris, son historique et sa reprise de lecture.')); inn.lastChild.style.margin = '12px 0 30px';
      var row = h('div', 'pf-row');
      d.profiles.forEach(function (p) {
        var c = card(p); c.classList.remove('cur');
        if (!p.locked) c.querySelector('.pf-av').appendChild(h('span', 'pf-pen')).appendChild(icon('fas fa-pen'));
        c.onclick = function () { if (p.locked) { location.href = 'vip.html'; return; } openEdit({ mode: 'edit', p: p, done: function (nd) { paint(nd); } }); };
        row.appendChild(c);
      });
      if (d.profiles.length < d.max) row.appendChild(addCard(function () { openEdit({ mode: 'create', done: function (nd) { paint(nd); } }); }, 'Nouveau profil'));
      else if (d.max < 2) {
        var up = h('a', 'pf-card add'); up.href = 'vip.html'; up.appendChild(h('div', 'pf-av', '🔒')); up.appendChild(h('div', 'pf-nm', 'Formule Duo : 2 profils')); row.appendChild(up);
      }
      inn.appendChild(row);
      if (d.max < 2) { var note = h('div', 'pf-up'); note.style.maxWidth = '520px'; note.style.margin = '30px auto 0'; note.appendChild(document.createTextNode('Ton compte inclut 1 profil. Avec le VIP Duo (8 € / mois ou 38 € / an), tu ajoutes un 2e profil avec ses propres favoris et son historique. ')); var a = h('a', '', 'Voir les offres →'); a.href = 'vip.html'; note.appendChild(a); inn.appendChild(note); }
      var act = h('div', 'pf-actions'), ok = h('button', 'pf-btn gold', 'Terminé'); ok.type = 'button'; ok.onclick = function () { pg.classList.remove('open'); if (onClose) onClose(); }; act.appendChild(ok); inn.appendChild(act);
      pg.appendChild(inn);
    }
    pg.classList.add('open'); closeMenu();
    if (L) paint(L);
    fetchList().then(function (d) { if (d) paint(d); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var pg = $('pf-manage'); if (pg && pg.classList.contains('open') && !$('pf-edit')) pg.classList.remove('open'); } });

  /* ====================== 8. Menu de la photo de profil (comme Netflix) ====================== */
  function closeMenu() { var m = $('pf-menu'); if (m) m.classList.remove('open'); }
  function openMenu(anchor) {
    var m = $('pf-menu'); if (!m) { m = h('div'); m.id = 'pf-menu'; m.setAttribute('role', 'menu'); document.body.appendChild(m); }
    function paint(d) {
      m.textContent = '';
      d.profiles.forEach(function (p) {
        var b = h('button', 'pf-mi' + (p.id === activeId() ? ' cur' : '') + (p.locked ? ' lk' : '')); b.type = 'button'; b.setAttribute('role', 'menuitem');
        var im = document.createElement('img'); im.alt = ''; im.src = av(p); b.appendChild(im); b.appendChild(document.createTextNode(p.name + (p.locked ? ' 🔒' : '')));
        b.onclick = function () { if (p.locked) { location.href = 'vip.html'; return; } if (p.id === activeId()) { closeMenu(); return; } switchTo(p.id); };
        m.appendChild(b);
      });
      function item(ic, label, fn, cls) { var b = h('button', 'pf-mi' + (cls ? ' ' + cls : '')); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.appendChild(icon(ic)); b.appendChild(document.createTextNode(label)); b.onclick = function () { closeMenu(); fn(); }; m.appendChild(b); }
      if (d.profiles.length < d.max) item('fas fa-plus', 'Ajouter un profil', function () { openEdit({ mode: 'create', done: function () { fetchList(); } }); });
      item('fas fa-pen', 'Gérer les profils', function () { openManage(); });
      m.appendChild(h('div', 'pf-sep'));
      item('far fa-user', 'Mon profil', function () { try { openProfilePage(); } catch (e) {} });
      item('fas fa-cog', 'Paramètres', function () { var s = $('settings-overlay'); if (s) s.style.display = 'flex'; });
      if (d.max < 2) item('fas fa-users', 'Passer à la formule Duo', function () { location.href = 'vip.html'; }, 'vipi');
      else item('fas fa-crown', 'Mon VIP', function () { location.href = 'vip.html'; }, 'vipi');
      m.appendChild(h('div', 'pf-sep'));
      item('fas fa-sign-out-alt', 'Se déconnecter', function () { try { logoutUser(); } catch (e) {} });
    }
    paint(L || { max: 1, profiles: [{ id: 'main', name: (cu() && (cu().profileName || cu().username)) || 'Moi', pic: (cu() && cu().profilePic) || '', main: true, locked: false }] });
    var r = anchor.getBoundingClientRect(); m.classList.add('open');
    /* le menu reste TOUJOURS entièrement dans l'écran (sur petit téléphone l'avatar n'est pas au bord droit : avant, la moitié du menu sortait à gauche) */
    function place() {
      var a = anchor.getBoundingClientRect(), mw = m.offsetWidth, top = Math.round(a.bottom + 10);
      var right = Math.max(10, Math.round(innerWidth - a.right - 6));
      if (innerWidth - right - mw < 10) right = Math.max(10, innerWidth - mw - 10);
      m.style.top = top + 'px'; m.style.right = right + 'px'; m.style.left = 'auto';
      m.style.maxHeight = Math.max(160, innerHeight - top - 10) + 'px'; m.style.overflowY = 'auto';
    }
    place();
    var f = m.querySelector('.pf-mi.cur') || m.querySelector('.pf-mi'); if (f) f.focus();
    fetchList().then(function (d) { if (d && m.classList.contains('open')) { paint(d); place(); } });
  }
  document.addEventListener('click', function (e) {
    var nav = e.target.closest && e.target.closest('#user-profile-nav');
    if (nav) {
      if (!access()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var m = $('pf-menu'); if (m && m.classList.contains('open')) closeMenu(); else openMenu(nav);
      return;
    }
    if (!e.target.closest('#pf-menu')) closeMenu();
  }, true);
  document.addEventListener('keydown', function (e) {
    var m = $('pf-menu'); if (!m || !m.classList.contains('open')) return;
    if (e.key === 'Escape') { closeMenu(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      var items = Array.prototype.slice.call(m.querySelectorAll('.pf-mi')), i = items.indexOf(document.activeElement);
      e.preventDefault(); (items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length] || items[0]).focus();
    }
  });
  window.addEventListener('resize', closeMenu);

  /* ====================== 9. Bloc « Gestion des profils » dans Paramètres ====================== */
  function renderSettings() {
    var m = document.querySelector('#settings-overlay .settings-modal'); if (!m) return;
    var box = $('pf-set');
    if (!box) {
      box = h('div', 'pf-set'); box.id = 'pf-set';
      var hd = m.querySelector('h2'); if (hd && hd.nextSibling) m.insertBefore(box, hd.nextSibling); else m.appendChild(box);
    }
    box.textContent = '';
    box.appendChild(h('label', '', 'Gestion des profils'));
    box.appendChild(h('small', '', L && L.max > 1 ? 'Chaque profil a ses propres favoris, son historique et sa reprise de lecture. Change de profil depuis ta photo en haut à droite.' : 'Ton compte inclut 1 profil. La formule VIP Duo ajoute un 2e profil avec ses propres favoris et son historique.'));
    if (L) { var mini = h('div', 'pf-mini'); L.profiles.forEach(function (p) { var s = h('span'), im = document.createElement('img'); im.alt = ''; im.src = av(p); s.appendChild(im); s.appendChild(document.createTextNode(p.name + (p.locked ? ' 🔒' : ''))); mini.appendChild(s); }); box.appendChild(mini); }
    var b = h('button', 'pf-btn gold'); b.type = 'button'; b.appendChild(icon('fas fa-users-cog')); b.appendChild(document.createTextNode(' Gérer les profils'));
    b.onclick = function () { var s = $('settings-overlay'); if (s) s.style.display = 'none'; openManage(); };
    box.appendChild(b);
  }
  var tries = 0, si = setInterval(function () { renderSettings(); if ($('pf-set') || ++tries > 40) clearInterval(si); }, 500);

  window.LK10Profiles = { switchTo: switchTo, manage: openManage, list: function () { return L; }, current: curP };
})();
