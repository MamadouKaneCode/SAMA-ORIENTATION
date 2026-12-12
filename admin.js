'use strict';

const ecranConnexion = document.getElementById('ecranConnexion');
const ecranDashboard = document.getElementById('ecranDashboard');
const formConnexion = document.getElementById('formConnexion');
const alerteConnexion = document.getElementById('alerteConnexion');
const emailAdmin = document.getElementById('emailAdmin');
const grilleStats = document.getElementById('grilleStats');
const listeMessages = document.getElementById('listeMessages');
const tableauResultats = document.getElementById('tableauResultats');

const SUJETS = {
    orientation: 'Question sur une filière',
    test: "Problème avec le test d'orientation",
    partenariat: 'Partenariat / établissement',
    autre: 'Autre',
};

function afficherEcran(connecte) {
    ecranConnexion.classList.toggle('actif', !connecte);
    ecranDashboard.classList.toggle('actif', connecte);
}

function element(tag, classes, texte) {
    const noeud = document.createElement(tag);
    if (classes) noeud.className = classes;
    if (texte !== undefined) noeud.textContent = texte;
    return noeud;
}

function afficherAlerte(message) {
    alerteConnexion.textContent = message;
    alerteConnexion.hidden = !message;
}

async function appelerApi(url, options = {}) {
    const reponse = await fetch(url, {
        credentials: 'same-origin',
        ...options,
    });
    if (reponse.status === 401) {
        afficherEcran(false);
        throw new Error('Session expirée. Reconnecte-toi.');
    }
    const donnees = await reponse.json().catch(() => ({}));
    if (!reponse.ok) {
        throw new Error(donnees.erreur || 'Erreur serveur.');
    }
    return donnees;
}

async function verifierSession() {
    try {
        const donnees = await appelerApi('/api/admin/session');
        emailAdmin.textContent = donnees.email;
        afficherEcran(true);
        await chargerTableauDeBord();
    } catch {
        afficherEcran(false);
    }
}

async function chargerTableauDeBord() {
    const [stats, resultats, messages] = await Promise.all([
        appelerApi('/api/admin/stats'),
        appelerApi('/api/admin/resultats?limite=20'),
        appelerApi('/api/admin/messages?limite=50'),
    ]);

    rendreStats(stats);
    rendreResultats(resultats.resultats || []);
    rendreMessages(messages.messages || []);
}

function rendreStats(stats) {
    grilleStats.innerHTML = '';
    const cartes = [
        { valeur: stats.totalResultats, label: 'Tests passés' },
        { valeur: stats.totalMessages, label: 'Messages reçus' },
        { valeur: stats.totalFilieres, label: 'Filières référencées' },
        { valeur: stats.seriesDistincts, label: 'Séries représentées' },
    ];
    for (const carte of cartes) {
        const boite = element('div', 'carte-stat');
        boite.appendChild(element('h3', null, String(carte.valeur ?? 0)));
        boite.appendChild(element('p', null, carte.label));
        grilleStats.appendChild(boite);
    }

    const section = element('div', 'message-carte');
    section.appendChild(element('strong', null, 'Tests par série'));
    const parSerie = stats.parSerie || [];
    if (parSerie.length === 0) {
        section.appendChild(element('p', 'vide', 'Aucun test enregistré pour le moment.'));
    } else {
        const total = parSerie.reduce((somme, l) => somme + l.n, 0) || 1;
        for (const ligne of parSerie) {
            const barre = element('div', 'barre-serie');
            barre.appendChild(element('span', 'nom', ligne.serie));
            const piste = element('span', 'piste');
            const remplissage = element('span');
            remplissage.style.width = `${Math.round((ligne.n / total) * 100)}%`;
            piste.appendChild(remplissage);
            barre.appendChild(piste);
            barre.appendChild(element('span', 'valeur', String(ligne.n)));
            section.appendChild(barre);
        }
    }
    grilleStats.appendChild(section);
}

function rendreResultats(resultats) {
    tableauResultats.innerHTML = '';
    if (resultats.length === 0) {
        tableauResultats.appendChild(element('p', 'vide', 'Aucun résultat enregistré.'));
        return;
    }

    const tableau = document.createElement('table');
    tableau.className = 'tableau';
    const entetes = ['Date', 'Série', 'Mention', 'Préférence', 'Top 3 recommandations'];
    const ligneEntetes = document.createElement('tr');
    for (const titre of entetes) {
        ligneEntetes.appendChild(element('th', null, titre));
    }
    tableau.appendChild(ligneEntetes);

    for (const resultat of resultats) {
        const ligne = document.createElement('tr');
        ligne.appendChild(element('td', null, new Date(resultat.cree_le).toLocaleString('fr-FR')));
        ligne.appendChild(element('td', null, resultat.serie));
        ligne.appendChild(element('td', null, resultat.mention || '—'));
        ligne.appendChild(element('td', null, resultat.domaine_pref || '—'));

        const cellule = document.createElement('td');
        for (const rec of (resultat.recommandations || []).slice(0, 3)) {
            const puces = element('span', 'puce', `${rec.nom} (${rec.compatibilite}%)`);
            cellule.appendChild(puces);
        }
        ligne.appendChild(cellule);
        tableau.appendChild(ligne);
    }
    tableauResultats.appendChild(tableau);
}

function rendreMessages(messages) {
    listeMessages.innerHTML = '';
    if (messages.length === 0) {
        listeMessages.appendChild(element('p', 'vide', 'Aucun message reçu.'));
        return;
    }

    for (const msg of messages) {
        const carte = element('article', 'message-carte');
        const meta = element('div', 'meta');
        const gauche = element('span');
        gauche.appendChild(element('strong', null, msg.nom));
        gauche.appendChild(document.createTextNode(` — ${msg.email}`));
        meta.appendChild(gauche);
        meta.appendChild(element('span', null, `${SUJETS[msg.sujet] || msg.sujet} · ${new Date(msg.cree_le).toLocaleString('fr-FR')}`));
        carte.appendChild(meta);
        carte.appendChild(element('p', null, msg.message));
        listeMessages.appendChild(carte);
    }
}

formConnexion.addEventListener('submit', async (e) => {
    e.preventDefault();
    afficherAlerte('');

    const email = formConnexion.elements.email.value.trim();
    const motDePasse = formConnexion.elements.motDePasse.value;

    if (!email || !motDePasse) {
        afficherAlerte('Renseigne email et mot de passe.');
        return;
    }

    const bouton = formConnexion.querySelector('button[type="submit"]');
    bouton.disabled = true;

    try {
        const donnees = await appelerApi('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, motDePasse }),
        });
        formConnexion.reset();
        emailAdmin.textContent = donnees.email;
        afficherEcran(true);
        await chargerTableauDeBord();
    } catch (err) {
        afficherAlerte(err.message || 'Connexion impossible.');
    } finally {
        bouton.disabled = false;
    }
});

document.getElementById('boutonDeconnexion').addEventListener('click', async () => {
    try {
        await appelerApi('/api/admin/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
        });
    } catch {
        /* la session est déjà invalidée côté serveur */
    }
    afficherEcran(false);
});

verifierSession();
