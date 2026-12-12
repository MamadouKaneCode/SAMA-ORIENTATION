'use strict';

try {
    process.loadEnvFile(require('node:path').join(__dirname, '.env'));
} catch {
    /* pas de .env : on garde les valeurs par défaut */
}

const express = require('express');
const path = require('node:path');
const { SERIES, MENTIONS, DOMAINE_SERIES, FILIERES } = require('../data.js');
const { recommander } = require('./recommender.js');
const {
    seederAdmin,
    verifierAdmin,
    creerSession,
    getSession,
    supprimerSession,
    addResultat,
    getResultatsRecents,
    getStats,
    addMessage,
    getMessages,
} = require('./db.js');
const {
    enTetesSecurite,
    creerRateLimiter,
    lireCookies,
    validerEmail,
    nettoyerTexte,
    messageTexte,
} = require('./security.js');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const RACINE = path.join(__dirname, '..');

const DUREE_SESSION_MS = 2 * 60 * 60 * 1000;
const SUJETS_AUTORISES = new Set(['orientation', 'test', 'partenariat', 'autre']);
const CLES_NOTES_AUTORISEES = new Set([
    'francais', 'philosophie', 'histoire', 'langues',
    'maths', 'physique', 'svt', 'sciencesIng',
]);
const DOMAINES_CONNUS = new Set(FILIERES.map((f) => f.domaine));

app.disable('x-powered-by');
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);

app.use(enTetesSecurite);

const limiteurGlobal = creerRateLimiter({
    fenetreMs: 15 * 60 * 1000,
    max: 300,
    message: 'Trop de requêtes. Réessayez dans quelques minutes.',
});
app.use(limiteurGlobal);

app.use((req, res, next) => {
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

app.use((req, res, next) => {
    const chemin = req.path.toLowerCase();
    const bloque =
        chemin.startsWith('/server') ||
        chemin.startsWith('/.vscode') ||
        chemin.startsWith('/.git') ||
        chemin.startsWith('/node_modules') ||
        chemin.startsWith('/.env') ||
        chemin.endsWith('.db') ||
        chemin.endsWith('.db-wal') ||
        chemin.endsWith('.db-shm') ||
        chemin.endsWith('.log') ||
        chemin.endsWith('.js.map');
    if (bloque) return res.status(404).send('Page introuvable');
    next();
});

app.use(express.static(RACINE, { index: 'acceuil.html', dotfiles: 'deny', fallthrough: true }));

function exigerJson(req, res, next) {
    const type = req.headers['content-type'] || '';
    if (!type.includes('application/json')) {
        return res.status(415).json({ erreur: 'Content-Type application/json requis.' });
    }
    next();
}

app.use('/api', (req, res, next) => {
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
        return exigerJson(req, res, next);
    }
    next();
});

app.use(express.json({ limit: '10kb' }));

function authAdmin(req, res, next) {
    const cookies = lireCookies(req);
    const session = getSession(cookies['sid']);
    if (!session) {
        return res.status(401).json({ erreur: 'Authentification requise.' });
    }
    req.admin = { id: session.admin_id, email: session.email };
    next();
}

app.get('/api/health', (req, res) => {
    res.json({ statut: 'ok', horodatage: new Date().toISOString() });
});

app.get('/api/series', (req, res) => {
    res.json({ series: SERIES, domainesSeries: DOMAINE_SERIES });
});

app.get('/api/filieres', (req, res) => {
    const serie = nettoyerTexte(req.query.serie, { max: 20 });
    const domaine = nettoyerTexte(req.query.domaine, { max: 60 });
    const texte = nettoyerTexte(req.query.texte, { max: 100 });

    if (req.query.serie !== undefined && serie === null) {
        return res.status(400).json({ erreur: 'Paramètre "serie" invalide.' });
    }
    if (req.query.domaine !== undefined && domaine === null) {
        return res.status(400).json({ erreur: 'Paramètre "domaine" invalide.' });
    }
    if (req.query.texte !== undefined && texte === null) {
        return res.status(400).json({ erreur: 'Paramètre "texte" invalide.' });
    }

    res.json(getFilieres({ serie, domaine, texte }));
});

function getFilieres({ serie, domaine, texte } = {}) {
    let liste = FILIERES.map((f) => f);
    const ser = serie && serie !== 'toutes' ? serie : null;
    const dom = domaine && domaine !== 'tous' ? domaine : null;
    const mot = texte ? texte.toLowerCase() : '';

    if (ser) liste = liste.filter((f) => f.series.includes(ser));
    if (dom) liste = liste.filter((f) => f.domaine === dom);
    if (mot) {
        liste = liste.filter((f) =>
            `${f.nom} ${f.description} ${f.debouches.join(' ')} ${f.series.join(' ')}`
                .toLowerCase()
                .includes(mot)
        );
    }
    return liste;
}

app.get('/api/filieres/:id', (req, res) => {
    const id = nettoyerTexte(req.params.id, { max: 60 });
    if (!id || !/^[a-z0-9_]+$/i.test(id)) {
        return res.status(400).json({ erreur: 'Identifiant invalide.' });
    }
    const filiere = FILIERES.find((f) => f.id === id);
    if (!filiere) return res.status(404).json({ erreur: 'Filière introuvable' });
    res.json(filiere);
});

const limiteurRecommandations = creerRateLimiter({
    fenetreMs: 60 * 1000,
    max: 10,
    message: 'Trop de tests envoyés. Patientez une minute.',
});

app.post('/api/recommandations', limiteurRecommandations, (req, res) => {
    const corps = req.body;
    if (!corps || typeof corps !== 'object' || Array.isArray(corps)) {
        return res.status(400).json({ erreur: 'Corps de requête invalide.' });
    }

    const { serie, notes, mention, domainePref } = corps;

    if (typeof serie !== 'string' || !SERIES[serie]) {
        return res.status(400).json({ erreur: 'Série invalide.' });
    }

    const mentionValide = typeof mention === 'string' && MENTIONS.includes(mention)
        ? mention
        : 'Passable';
    if (mention !== undefined && !MENTIONS.includes(mention)) {
        return res.status(400).json({ erreur: 'Mention invalide.' });
    }

    if (domainePref !== undefined) {
        if (typeof domainePref !== 'string' || domainePref.length > 60) {
            return res.status(400).json({ erreur: 'Domaine de préférence invalide.' });
        }
        if (domainePref !== 'tous' && !DOMAINES_CONNUS.has(domainePref)) {
            return res.status(400).json({ erreur: 'Domaine de préférence inconnu.' });
        }
    }

    const notesPropres = {};
    if (notes !== undefined) {
        if (!notes || typeof notes !== 'object' || Array.isArray(notes)) {
            return res.status(400).json({ erreur: 'Notes invalides.' });
        }
        for (const [cle, valeur] of Object.entries(notes)) {
            if (!CLES_NOTES_AUTORISEES.has(cle)) {
                return res.status(400).json({ erreur: `Matière inconnue : "${cle}".` });
            }
            const nombre = Number(valeur);
            if (!Number.isFinite(nombre) || nombre < 0 || nombre > 20) {
                return res.status(400).json({ erreur: `Note invalide pour "${cle}" (0 à 20).` });
            }
            notesPropres[cle] = nombre;
        }
    }

    const prefValide = domainePref === undefined ? 'tous' : domainePref;
    const recommandations = recommander(serie, notesPropres, mentionValide, prefValide);

    let id = null;
    try {
        id = addResultat({
            serie,
            notes: notesPropres,
            mention: mentionValide,
            domainePref: prefValide,
            recommandations,
        });
    } catch (err) {
        console.error('Erreur enregistrement du résultat :', err.message);
    }

    res.status(201).json({
        id,
        serie,
        mention: mentionValide,
        domainePref: prefValide,
        recommandations: recommandations.map((r) => ({
            id: r.id,
            nom: r.nom,
            domaine: r.domaine,
            icone: r.icone,
            description: r.description,
            duree: r.duree,
            selectivite: r.selectivite,
            compatibilite: r.compatibilite,
        })),
    });
});

const limiteurContact = creerRateLimiter({
    fenetreMs: 15 * 60 * 1000,
    max: 5,
    message: 'Trop de messages envoyés. Réessayez plus tard.',
});

app.post('/api/contact', limiteurContact, (req, res) => {
    const corps = req.body;
    if (!corps || typeof corps !== 'object' || Array.isArray(corps)) {
        return res.status(400).json({ erreur: 'Corps de requête invalide.' });
    }

    if (typeof corps.societe === 'string' && corps.societe.trim() !== '') {
        return res.status(201).json({ message: 'Message envoyé avec succès.' });
    }

    const nom = nettoyerTexte(corps.nom, { min: 3, max: 80 });
    const sujet = SUJETS_AUTORISES.has(corps.sujet) ? corps.sujet : null;
    const texteMessage = messageTexte(corps.message, { min: 10, max: 5000 });

    const erreurs = [];
    if (!nom) erreurs.push('Nom invalide (3 à 80 caractères).');
    if (!validerEmail(corps.email)) erreurs.push('Adresse email invalide.');
    if (!sujet) erreurs.push('Sujet invalide.');
    if (!texteMessage) erreurs.push('Message invalide (10 à 5000 caractères).');

    if (erreurs.length > 0) {
        return res.status(400).json({ erreur: erreurs.join(' '), details: erreurs });
    }

    try {
        addMessage({
            nom,
            email: String(corps.email).trim().toLowerCase(),
            sujet,
            message: texteMessage,
        });
    } catch (err) {
        console.error('Erreur enregistrement du message :', err.message);
        return res.status(500).json({ erreur: 'Erreur serveur. Réessayez plus tard.' });
    }

    res.status(201).json({ message: 'Message envoyé avec succès.' });
});

const limiteurLogin = creerRateLimiter({
    fenetreMs: 15 * 60 * 1000,
    max: 5,
    message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
});

app.post('/api/admin/login', limiteurLogin, (req, res) => {
    const corps = req.body || {};
    const email = typeof corps.email === 'string' ? corps.email.trim().toLowerCase() : '';
    const motDePasse = typeof corps.motDePasse === 'string' ? corps.motDePasse : '';

    if (!validerEmail(email) || !motDePasse || motDePasse.length > 200) {
        return res.status(400).json({ erreur: 'Identifiants invalides.' });
    }

    const admin = verifierAdmin(email, motDePasse);
    if (!admin) {
        return res.status(401).json({ erreur: 'Email ou mot de passe incorrect.' });
    }

    const session = creerSession(admin.id, DUREE_SESSION_MS);
    res.cookie('sid', session.id, {
        httpOnly: true,
        sameSite: 'strict',
        secure: req.secure,
        path: '/',
        maxAge: DUREE_SESSION_MS,
    });
    res.json({ message: 'Connexion réussie.', email: admin.email });
});

app.post('/api/admin/logout', authAdmin, (req, res) => {
    const cookies = lireCookies(req);
    supprimerSession(cookies['sid']);
    res.clearCookie('sid', { httpOnly: true, sameSite: 'strict', path: '/' });
    res.json({ message: 'Déconnexion réussie.' });
});

app.get('/api/admin/session', authAdmin, (req, res) => {
    res.json({ email: req.admin.email });
});

app.get('/api/admin/resultats', authAdmin, (req, res) => {
    const limite = Number.parseInt(req.query.limite, 10);
    const borne = Number.isInteger(limite) ? Math.min(Math.max(limite, 1), 100) : 20;
    res.json({ resultats: getResultatsRecents(borne) });
});

app.get('/api/admin/stats', authAdmin, (req, res) => {
    res.json(getStats());
});

app.get('/api/admin/messages', authAdmin, (req, res) => {
    const limite = Number.parseInt(req.query.limite, 10);
    const borne = Number.isInteger(limite) ? Math.min(Math.max(limite, 1), 100) : 50;
    res.json({ messages: getMessages(borne) });
});

app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ erreur: 'Route introuvable' });
    }
    res.status(404).send('Page introuvable');
});

app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ erreur: 'Requête trop volumineuse.' });
    }
    if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
        return res.status(400).json({ erreur: 'JSON invalide.' });
    }
    if (res.headersSent) return next(err);
    console.error('Erreur serveur :', err);
    res.status(500).json({ erreur: 'Erreur interne du serveur.' });
});

seederAdmin();

app.listen(PORT, () => {
    console.log(`Sama Orientation démarré : http://localhost:${PORT}`);
});
