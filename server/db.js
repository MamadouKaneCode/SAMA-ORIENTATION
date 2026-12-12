'use strict';

const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const { FILIERES } = require('../data.js');
const { hashMotDePasse, verifierMotDePasse, tokenAleatoire } = require('./security.js');

const cheminDb = path.join(__dirname, 'sama-orientation.db');
const db = new DatabaseSync(cheminDb);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
    CREATE TABLE IF NOT EXISTS filieres (
        id TEXT PRIMARY KEY,
        nom TEXT NOT NULL,
        donnees TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS resultats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        serie TEXT NOT NULL,
        notes TEXT NOT NULL,
        mention TEXT,
        domaine_pref TEXT,
        recommandations TEXT NOT NULL,
        cree_le TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nom TEXT NOT NULL,
        email TEXT NOT NULL,
        sujet TEXT NOT NULL,
        message TEXT NOT NULL,
        cree_le TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        mot_de_passe_hash TEXT NOT NULL,
        sel TEXT NOT NULL,
        cree_le TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        admin_id INTEGER NOT NULL,
        cree_le TEXT NOT NULL,
        expire_le TEXT NOT NULL,
        FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_resultats_cree_le ON resultats(cree_le);
    CREATE INDEX IF NOT EXISTS idx_sessions_expire_le ON sessions(expire_le);
`);

const requeteInsertion = db.prepare(
    'INSERT OR REPLACE INTO filieres (id, nom, donnees) VALUES (?, ?, ?)'
);
for (const filiere of FILIERES) {
    requeteInsertion.run(filiere.id, filiere.nom, JSON.stringify(filiere));
}

const RETENTION_JOURS = 90;
function purgerAnciensResultats() {
    const limite = new Date(Date.now() - RETENTION_JOURS * 24 * 60 * 60 * 1000).toISOString();
    db.prepare('DELETE FROM resultats WHERE cree_le < ?').run(limite);
    db.prepare('DELETE FROM sessions WHERE expire_le < ?').run(new Date().toISOString());
}
purgerAnciensResultats();

function seederAdmin() {
    const email = (process.env.ADMIN_EMAIL || 'admin@sama-orientation.sn').toLowerCase();
    const motDePasse = process.env.ADMIN_PASSWORD || 'Admin!Sama2026';

    const existant = db.prepare('SELECT id FROM admins WHERE email = ?').get(email);
    if (existant) return { email, parDefaut: false };

    const { sel, hash } = hashMotDePasse(motDePasse);
    db.prepare(
        'INSERT INTO admins (email, mot_de_passe_hash, sel, cree_le) VALUES (?, ?, ?, ?)'
    ).run(email, hash, sel, new Date().toISOString());

    if (!process.env.ADMIN_PASSWORD) {
        console.warn(
            '[AVERTISSEMENT] Mot de passe admin par défaut utilisé. ' +
            'Définissez ADMIN_EMAIL et ADMIN_PASSWORD dans server/.env avant la mise en production.'
        );
    }
    return { email, parDefaut: true };
}

function getAdminParEmail(email) {
    return db.prepare('SELECT * FROM admins WHERE email = ?').get(String(email).toLowerCase());
}

const LEURRE_HASH = hashMotDePasse(tokenAleatoire(16)).hash;
const LEURRE_SEL = tokenAleatoire(16);

function verifierAdmin(email, motDePasse) {
    const admin = getAdminParEmail(email);
    if (!admin) {
        verifierMotDePasse(String(motDePasse), LEURRE_SEL, LEURRE_HASH);
        return null;
    }
    return verifierMotDePasse(String(motDePasse), admin.sel, admin.mot_de_passe_hash) ? admin : null;
}

function creerSession(adminId, dureeMs = 2 * 60 * 60 * 1000) {
    const id = tokenAleatoire(32);
    const maintenant = Date.now();
    db.prepare(
        'INSERT INTO sessions (id, admin_id, cree_le, expire_le) VALUES (?, ?, ?, ?)'
    ).run(id, adminId, new Date(maintenant).toISOString(), new Date(maintenant + dureeMs).toISOString());
    return { id, expireLe: new Date(maintenant + dureeMs).toISOString() };
}

function getSession(id) {
    if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) return null;
    const session = db
        .prepare(
            `SELECT s.id, s.admin_id, s.expire_le, a.email
             FROM sessions s
             JOIN admins a ON a.id = s.admin_id
             WHERE s.id = ?`
        )
        .get(id);
    if (!session) return null;
    if (new Date(session.expire_le).getTime() < Date.now()) {
        supprimerSession(id);
        return null;
    }
    return session;
}

function supprimerSession(id) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
}

function addResultat({ serie, notes, mention, domainePref, recommandations }) {
    const info = db
        .prepare(
            `INSERT INTO resultats (serie, notes, mention, domaine_pref, recommandations, cree_le)
             VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
            serie,
            JSON.stringify(notes),
            mention || null,
            domainePref || null,
            JSON.stringify(recommandations),
            new Date().toISOString()
        );
    return Number(info.lastInsertRowid);
}

function getResultatsRecents(limite = 10) {
    return db
        .prepare('SELECT * FROM resultats ORDER BY id DESC LIMIT ?')
        .all(limite)
        .map((ligne) => ({
            id: ligne.id,
            serie: ligne.serie,
            notes: JSON.parse(ligne.notes),
            mention: ligne.mention,
            domaine_pref: ligne.domaine_pref,
            recommandations: JSON.parse(ligne.recommandations).map((r) => ({
                id: r.id,
                nom: r.nom,
                domaine: r.domaine,
                compatibilite: r.compatibilite,
            })),
            cree_le: ligne.cree_le,
        }));
}

function getStats() {
    const totalFilieres = db.prepare('SELECT COUNT(*) AS n FROM filieres').get().n;
    const totalResultats = db.prepare('SELECT COUNT(*) AS n FROM resultats').get().n;
    const totalMessages = db.prepare('SELECT COUNT(*) AS n FROM messages').get().n;
    const seriesDistincts = db
        .prepare('SELECT COUNT(DISTINCT serie) AS n FROM resultats')
        .get().n;
    const parSerie = db
        .prepare('SELECT serie, COUNT(*) AS n FROM resultats GROUP BY serie ORDER BY n DESC')
        .all();
    return { totalFilieres, totalResultats, totalMessages, seriesDistincts, parSerie };
}

function addMessage({ nom, email, sujet, message }) {
    const info = db
        .prepare(
            'INSERT INTO messages (nom, email, sujet, message, cree_le) VALUES (?, ?, ?, ?, ?)'
        )
        .run(nom, email, sujet, message, new Date().toISOString());
    return Number(info.lastInsertRowid);
}

function getMessages(limite = 50) {
    return db
        .prepare('SELECT * FROM messages ORDER BY id DESC LIMIT ?')
        .all(limite)
        .map((ligne) => ({
            id: ligne.id,
            nom: ligne.nom,
            email: ligne.email,
            sujet: ligne.sujet,
            message: ligne.message,
            cree_le: ligne.cree_le,
        }));
}

module.exports = {
    db,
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
};
