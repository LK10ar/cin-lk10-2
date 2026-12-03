/* Ciné LK10 — vip/profiles.service.js : PROFILS façon Netflix
   • Le profil « principal » = les données historiques du compte (favoris, historique, reprise...) : rien ne change pour les comptes existants.
   • Formule DUO (profilesMax = 2) : un 2e profil, avec SES PROPRES favoris, « à voir plus tard », top, historique, reprise.
   • Le site envoie l'en-tête  x-profile: main | <id du profil>  (ajouté automatiquement par lk10-profiles.js).
   • Si le VIP Duo expire, le 2e profil est CONSERVÉ mais verrouillé (il revient si le membre reprend un Duo). */
'use strict';
const mongoose = require('mongoose');
const VIP = require('./vip.service');

const PDATA = ['favorites', 'top', 'history', 'watchlater', 'viewsMap', 'progress', 'watchMinutes'];
const clone = v => { try { return v === undefined ? v : JSON.parse(JSON.stringify(v)); } catch (e) { return v; } };

module.exports = function (deps) {
    const { User, verifyToken, limit, cleanTxt, cleanUrl, isAdminUser } = deps;
    const imgOk = u => u === '' || cleanUrl(u) === u || (u.length < 230000 && /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+\/=]+$/.test(u));
    const maxFor = u => (isAdminUser && isAdminUser(u)) ? 5 : (VIP.isVipActive(u) ? (Number(u.profilesMax) === 2 ? 2 : 1) : 1);

    /* Profil actif d'après l'en-tête (null = principal). Un profil verrouillé (au-delà du quota) retombe sur le principal. */
    function pick(user, req) {
        const pid = String((req.headers && req.headers['x-profile']) || '');
        if (!pid || pid === 'main' || !mongoose.isValidObjectId(pid)) return { prof: null, idx: -1 };
        const idx = (user.profiles || []).findIndex(p => String(p._id) === pid);
        if (idx < 0 || idx + 1 >= maxFor(user)) return { prof: null, idx: -1 };
        return { prof: user.profiles[idx], idx };
    }

    /* Ouvre le compte « vu » depuis le profil actif.
       ctx.view  : objet qui se comporte comme l'ancien « user » (favorites, history, progress, viewsMap, markModified...)
       ctx.save(...champs) : enregistre seulement ces champs (profil principal : user.save()) */
    async function openProfile(req) {
        const user = await User.findById(req.userId);
        if (!user) return null;
        const { prof } = pick(user, req);
        if (!prof) return { user, view: user, main: true, save: () => user.save() };
        const view = { markModified() {} };
        PDATA.forEach(f => { view[f] = clone(prof[f]); });
        if (!Array.isArray(view.favorites)) view.favorites = [];
        if (!Array.isArray(view.top)) view.top = [];
        if (!Array.isArray(view.history)) view.history = [];
        if (!Array.isArray(view.watchlater)) view.watchlater = [];
        if (!view.viewsMap || typeof view.viewsMap !== 'object') view.viewsMap = {};
        if (!view.progress || typeof view.progress !== 'object') view.progress = {};
        view.watchMinutes = Number(view.watchMinutes) || 0;
        const save = async (...fields) => {
            const list = (fields.length ? fields : PDATA).filter(f => PDATA.includes(f));
            const set = {}; list.forEach(f => { set['profiles.$.' + f] = view[f]; });
            await User.updateOne({ _id: user._id, 'profiles._id': prof._id }, { $set: set });
        };
        return { user, view, main: false, save, profileId: String(prof._id) };
    }

    /* Version « publique » du compte pour GET /api/user/profile : données du profil actif, sans les autres profils */
    async function decorate(user, req) {
        const o = user.toObject();
        const { prof } = pick(user, req);
        o.maxProfiles = maxFor(user);
        o.profileId = 'main';
        o.profileName = user.mainProfileName || user.username;
        o.profileSetup = !!user.mainProfileName;
        if (prof) {
            PDATA.forEach(f => { o[f] = clone(prof[f]); });
            if (!Array.isArray(o.favorites)) o.favorites = [];
            if (!Array.isArray(o.top)) o.top = [];
            if (!Array.isArray(o.history)) o.history = [];
            if (!Array.isArray(o.watchlater)) o.watchlater = [];
            if (!o.viewsMap) o.viewsMap = {};
            if (!o.progress) o.progress = {};
            o.profilePic = prof.pic || o.profilePic;
            o.profileName = prof.name;
            o.profileId = String(prof._id);
        }
        delete o.profiles;
        return o;
    }

    const list = u => {
        const mx = maxFor(u), out = [{ id: 'main', name: u.mainProfileName || u.username, pic: u.profilePic || '', main: true, locked: false }];
        (u.profiles || []).forEach((p, i) => out.push({ id: String(p._id), name: p.name, pic: p.pic || '', main: false, locked: i + 1 >= mx }));
        return { max: mx, setup: !!u.mainProfileName, profiles: out };
    };

    function register(app) {
        app.get('/api/profiles', verifyToken, limit('prof-list', 120, 600000, r => r.userId), async (req, res) => {
            try {
                const u = await User.findById(req.userId).select('username profilePic mainProfileName profiles._id profiles.name profiles.pic isVip vipExpiresAt profilesMax email');
                if (!u) return res.status(404).json({ success: false });
                await VIP.syncVipStatus(u);
                res.json({ success: true, ...list(u) });
            } catch (e) { res.status(500).json({ success: false, message: 'Erreur serveur.' }); }
        });

        app.post('/api/profiles', verifyToken, limit('prof-create', 20, 3600000, r => r.userId), async (req, res) => {
            try {
                const name = cleanTxt((req.body || {}).name, 20), pic = String((req.body || {}).pic || '').trim();
                if (name.length < 1) return res.status(400).json({ success: false, message: 'Donne un nom à ce profil.' });
                if (!imgOk(pic)) return res.status(400).json({ success: false, message: 'Image invalide (lien http/https ou fichier image).' });
                const u = await User.findById(req.userId).select('username profilePic mainProfileName profiles isVip vipExpiresAt profilesMax email');
                if (!u) return res.status(404).json({ success: false });
                await VIP.syncVipStatus(u);
                const mx = maxFor(u);
                if (1 + (u.profiles || []).length >= mx) return res.status(403).json({ success: false, needDuo: mx < 2, message: mx < 2 ? 'Ta formule inclut 1 seul profil. Passe à la formule Duo (2 profils) pour en ajouter un.' : 'Tu as atteint le nombre maximum de profils.' });
                u.profiles.push({ name, pic });
                await u.save();
                res.json({ success: true, ...list(u) });
            } catch (e) { console.error('profiles/create:', e.message); res.status(500).json({ success: false, message: 'Erreur serveur.' }); }
        });

        app.post('/api/profiles/:id/update', verifyToken, limit('prof-update', 60, 3600000, r => r.userId), async (req, res) => {
            try {
                const b = req.body || {}, id = String(req.params.id);
                const u = await User.findById(req.userId).select('username profilePic mainProfileName profiles isVip vipExpiresAt profilesMax email');
                if (!u) return res.status(404).json({ success: false });
                await VIP.syncVipStatus(u);
                const hasName = typeof b.name === 'string', hasPic = typeof b.pic === 'string';
                const name = hasName ? cleanTxt(b.name, 20) : '', pic = hasPic ? String(b.pic).trim() : '';
                if (hasName && name.length < 1) return res.status(400).json({ success: false, message: 'Le nom ne peut pas être vide.' });
                if (hasPic && (!pic || !imgOk(pic))) return res.status(400).json({ success: false, message: 'Image invalide (lien http/https ou fichier image).' });
                if (id === 'main') {
                    if (hasName) u.mainProfileName = name;
                    if (hasPic) u.profilePic = pic;
                } else {
                    const i = (u.profiles || []).findIndex(p => String(p._id) === id);
                    if (i < 0) return res.status(404).json({ success: false, message: 'Profil introuvable.' });
                    if (i + 1 >= maxFor(u)) return res.status(403).json({ success: false, message: 'Ce profil est verrouillé (formule Duo terminée).' });
                    if (hasName) u.profiles[i].name = name;
                    if (hasPic) u.profiles[i].pic = pic;
                }
                await u.save();
                res.json({ success: true, ...list(u) });
            } catch (e) { console.error('profiles/update:', e.message); res.status(500).json({ success: false, message: 'Erreur serveur.' }); }
        });

        app.delete('/api/profiles/:id', verifyToken, limit('prof-del', 20, 3600000, r => r.userId), async (req, res) => {
            try {
                const id = String(req.params.id);
                if (id === 'main' || !mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Le profil principal ne peut pas être supprimé.' });
                const r = await User.updateOne({ _id: req.userId }, { $pull: { profiles: { _id: id } } });
                if (!r.modifiedCount) return res.status(404).json({ success: false, message: 'Profil introuvable.' });
                const u = await User.findById(req.userId).select('username profilePic mainProfileName profiles isVip vipExpiresAt profilesMax email');
                res.json({ success: true, ...list(u) });
            } catch (e) { res.status(500).json({ success: false, message: 'Erreur serveur.' }); }
        });
    }

    return { openProfile, decorate, register, maxFor, PDATA };
};
