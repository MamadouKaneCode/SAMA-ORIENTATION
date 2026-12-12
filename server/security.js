'use strict';

const crypto = require('node:crypto');

const cryptoSecurise = (input) =>
    crypto.createHash('sha256').update(String(input)).digest();

function tokenAleatoire(taille = 32) {
    return crypto.randomBytes(taille).toString('hex');
}

function comparerSecurise(a, b) {
    const hA = cryptoSecurise(a);
    const hB = cryptoSecurise(b);
    return hA.length === hB.length && crypto.timingSafeEqual(hA, hB);
}

function hashMotDePasse(motDePasse) {
    const sel = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(String(motDePasse), sel, 64).toString('hex');
    return { sel, hash };
}

function verifierMotDePasse(motDePasse, sel, hashAttendu) {
    try {
        const hash = crypto.scryptSync(String(motDePasse), sel, 64);
        const attendu = Buffer.from(hashAttendu, 'hex');
        return attendu.length === hash.length && crypto.timingSafeEqual(hash, attendu);
    } catch {
        return false;
    }
}

function enTetesSecurite(req, res, next) {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.set('X-XSS-Protection', '0');
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.set('Cross-Origin-Opener-Policy', 'same-origin');
    res.set('Cross-Origin-Resource-Policy', 'same-origin');
    res.set(
        'Content-Security-Policy',
        [
            "default-src 'self'",
            "script-src 'self'",
            "style-src 'self' https://cdnjs.cloudflare.com",
            "font-src https://cdnjs.cloudflare.com",
            "img-src 'self' data:",
            "connect-src 'self'",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "object-src 'none'",
        ].join('; ')
    );
    if (req.secure) {
        res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
}

function creerRateLimiter({ fenetreMs = 15 * 60 * 1000, max = 100, message } = {}) {
    const tentatives = new Map();

    setInterval(() => {
        const maintenant = Date.now();
        for (const [cle, entree] of tentatives) {
            if (entree.premiere > maintenant - fenetreMs) continue;
            if (entree.compte >= max) tentatives.delete(cle);
            else if (entree.premiere + fenetreMs * 2 < maintenant) tentatives.delete(cle);
        }
    }, Math.min(fenetreMs, 60 * 1000)).unref?.();

    return (req, res, next) => {
        const ip = (req.ip || req.socket?.remoteAddress || 'inconnu').toString();
        const maintenant = Date.now();
        let entree = tentatives.get(ip);

        if (!entree || maintenant - entree.premiere > fenetreMs) {
            entree = { premiere: maintenant, compte: 0 };
            tentatives.set(ip, entree);
        }
        entree.compte += 1;

        res.set('RateLimit-Limit', String(max));
        res.set('RateLimit-Remaining', String(Math.max(max - entree.compte, 0)));
        res.set('RateLimit-Reset', String(Math.ceil((entree.premiere + fenetreMs - maintenant) / 1000)));

        if (entree.compte > max) {
            return res.status(429).json({
                erreur: message || 'Trop de requêtes. Réessayez plus tard.',
            });
        }
        next();
    };
}

function lireCookies(req) {
    const enTete = req.headers.cookie;
    if (!enTete) return {};
    const cookies = {};
    for (const morceau of enTete.split(';')) {
        const index = morceau.indexOf('=');
        if (index === -1) continue;
        const cle = morceau.slice(0, index).trim();
        const valeur = morceau.slice(index + 1).trim();
        if (!cle) continue;
        try {
            cookies[cle] = decodeURIComponent(valeur);
        } catch {
            cookies[cle] = valeur;
        }
    }
    return cookies;
}

function validerEmail(email) {
    if (typeof email !== 'string') return false;
    if (email.length > 254) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function nettoyerTexte(valeur, { max = 500, min = 0 } = {}) {
    if (typeof valeur !== 'string') return null;
    const propre = valeur.replace(/\s+/g, ' ').trim();
    if (propre.length < min || propre.length > max) return null;
    return propre;
}

function messageTexte(valeur, { max = 5000, min = 1 } = {}) {
    if (typeof valeur !== 'string') return null;
    const propre = valeur.replace(/\r\n/g, '\n').trim();
    if (propre.length < min || propre.length > max) return null;
    return propre;
}

module.exports = {
    tokenAleatoire,
    comparerSecurise,
    hashMotDePasse,
    verifierMotDePasse,
    enTetesSecurite,
    creerRateLimiter,
    lireCookies,
    validerEmail,
    nettoyerTexte,
    messageTexte,
};
