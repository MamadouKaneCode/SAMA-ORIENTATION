const NOTES_LITTERAIRES = [
    { id: 'francais', label: 'Français' },
    { id: 'philosophie', label: 'Philosophie' },
    { id: 'histoire', label: 'Histoire-Géographie' },
    { id: 'langues', label: 'Langues vivantes / Arabe' },
];

const NOTES_SCIENTIFIQUES = [
    { id: 'maths', label: 'Mathématiques' },
    { id: 'physique', label: 'Physique-Chimie' },
    { id: 'svt', label: 'SVT / Biologie' },
    { id: 'sciencesIng', label: 'Sciences de l\'ingénieur / Technique' },
];

const grilleSeries = document.getElementById('grilleSeries');
const notesLitteraires = document.getElementById('notesLitteraires');
const notesScientifiques = document.getElementById('notesScientifiques');
const etapeSciences = document.getElementById('etapeSciences');
const form = document.getElementById('formTest');
const erreurSerie = form.querySelector('[data-erreur="serie"]');

const etapesElement = Array.from(document.querySelectorAll('.etape'));
const progressionElements = Array.from(document.querySelectorAll('.etape-prog'));

let serieChoisie = null;
let etapes = [1, 2, 3, 4];
let etapeCourante = 0;
const notes = {};

function creerSerieCarte(code) {
    const s = SERIES[code];
    const carte = document.createElement('div');
    carte.className = 'carte-serie';
    carte.dataset.code = code;
    carte.tabIndex = 0;
    carte.innerHTML = `
        <h4>${s.nom}</h4>
        <span>${s.groupe}</span>
        <p>${s.description}</p>
    `;
    carte.addEventListener('click', () => selectionnerSerie(code));
    carte.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectionnerSerie(code);
        }
    });
    return carte;
}

function selectionnerSerie(code) {
    serieChoisie = code;
    erreurSerie.textContent = '';
    grilleSeries.querySelectorAll('.carte-serie').forEach((c) => {
        c.classList.toggle('choisie', c.dataset.code === code);
    });
    etapes = SERIES[code].sciences ? [1, 2, 3, 4] : [1, 2, 4];
    etapeSciences.classList.remove('active');
    progressionElements.forEach((p) => {
        if (p.dataset.prog === '3') p.style.display = SERIES[code].sciences ? '' : 'none';
    });
}

function creerChampNote(metadata) {
    const champ = document.createElement('div');
    champ.className = 'champ-note';
    champ.innerHTML = `
        <label for="note-${metadata.id}">${metadata.label}</label>
        <input type="range" id="note-${metadata.id}" min="0" max="20" step="0.5" value="10">
        <span class="valeur-note">10</span>
    `;
    const range = champ.querySelector('input');
    const valeur = champ.querySelector('.valeur-note');
    notes[metadata.id] = 10;
    range.addEventListener('input', () => {
        notes[metadata.id] = Number(range.value);
        valeur.textContent = range.value;
    });
    return champ;
}

NOTES_LITTERAIRES.forEach((m) => notesLitteraires.appendChild(creerChampNote(m)));
NOTES_SCIENTIFIQUES.forEach((m) => notesScientifiques.appendChild(creerChampNote(m)));

Object.keys(SERIES).forEach((code) => grilleSeries.appendChild(creerSerieCarte(code)));

const mentionSelect = document.getElementById('mention');
MENTIONS.forEach((m) => {
    const option = document.createElement('option');
    option.value = m;
    option.textContent = m;
    mentionSelect.appendChild(option);
});

const domaineSelect = document.getElementById('domainePref');
const optionTous = document.createElement('option');
optionTous.value = 'tous';
optionTous.textContent = 'Pas de préférence';
domaineSelect.appendChild(optionTous);
[...new Set(FILIERES.map((f) => f.domaine))].forEach((domaine) => {
    const option = document.createElement('option');
    option.value = domaine;
    option.textContent = domaine;
    domaineSelect.appendChild(option);
});

function mettreAJourProgression() {
    progressionElements.forEach((p) => p.classList.remove('active', 'fait'));
    etapes.forEach((numEtape, index) => {
        const element = progressionElements.find((p) => p.dataset.prog === String(numEtape));
        if (!element) return;
        if (index < etapeCourante) element.classList.add('fait');
        if (index === etapeCourante) element.classList.add('active');
    });
}

function afficherEtape() {
    etapesElement.forEach((e) => e.classList.remove('active'));
    const numEtape = etapes[etapeCourante];
    const element = etapesElement.find((e) => e.dataset.etape === String(numEtape));
    if (element) element.classList.add('active');

    document.getElementById('boutonPrecedent').hidden = etapeCourante === 0;
    const derniereEtape = etapeCourante === etapes.length - 1;
    document.getElementById('boutonSuivant').hidden = derniereEtape;
    document.getElementById('boutonResultats').hidden = !derniereEtape;

    mettreAJourProgression();
}

function validerEtape(numEtape) {
    if (numEtape === 1 && !serieChoisie) {
        erreurSerie.textContent = 'Veuillez choisir votre série pour continuer.';
        return false;
    }
    return true;
}

document.getElementById('boutonPrecedent').addEventListener('click', () => {
    if (etapeCourante > 0) {
        etapeCourante -= 1;
        afficherEtape();
    }
});

document.getElementById('boutonSuivant').addEventListener('click', () => {
    if (!validerEtape(etapes[etapeCourante])) return;
    if (etapeCourante < etapes.length - 1) {
        etapeCourante += 1;
        afficherEtape();
    }
});

function moyenne(cles) {
    let somme = 0;
    let n = 0;
    cles.forEach((cle) => {
        if (notes[cle] !== undefined) {
            somme += Number(notes[cle]);
            n += 1;
        }
    });
    return n ? somme / n : 10;
}

function recommander(serie, mention, domainePref) {
    const sciMoy = moyenne(['maths', 'physique', 'svt', 'sciencesIng']);
    const litMoy = moyenne(['francais', 'philosophie', 'histoire', 'langues']);

    const resultats = FILIERES
        .filter((f) => f.series.includes(serie))
        .map((f) => {
            if (domainePref && domainePref !== 'tous' && f.domaine !== domainePref) return null;

            const poidsTotal = f.poids.sci + f.poids.lit;
            const profilEffectif = (sciMoy * f.poids.sci + litMoy * f.poids.lit) / poidsTotal;

            let fit = profilEffectif / 16;
            fit = Math.min(fit, 1);
            fit += MENTION_BONUS[mention] || 0;
            fit = Math.min(fit, 1);

            return {
                f,
                pourcentage: Math.max(Math.round(fit * 100), 5),
                sciMoy,
                litMoy,
            };
        })
        .filter(Boolean)
        .sort((a, b) => b.pourcentage - a.pourcentage)
        .slice(0, 6);

    return resultats;
}

function creerCarteResultat(resultat) {
    const { f, pourcentage } = resultat;
    const carte = document.createElement('article');
    carte.className = 'carte-resultat';

    const seriesCompatibles = f.series.map((code) => `<span>${code}</span>`).join('');
    const taux = pourcentage < 50
        ? '<p class="taux faible">À consolider avec de bonnes notes</p>'
        : `<p class="taux">Compatibilité ${pourcentage}%</p>`;

    carte.innerHTML = `
        <div class="resultat-icone"><i class="fa-solid ${f.icone}"></i></div>
        <div class="resultat-info">
            <h3>${f.nom}</h3>
            <span class="etiquette-domaine">${f.domaine}</span>
            <p>${f.description}</p>
        </div>
        <div class="pourcentage">
            <div class="numero">${pourcentage}%</div>
            <div class="barre-progres"><span data-pct="${pourcentage}"></span></div>
            ${taux}
        </div>
    `;

    return carte;
}

function moy() {
    const maj = {};
    Object.keys(notes).forEach((cle) => { maj[cle] = notes[cle]; });
    return maj;
}

function enregistrerResultat() {
    try {
        fetch('/api/recommandations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                serie: serieChoisie,
                notes: moy(),
                mention: mentionSelect.value,
                domainePref: domaineSelect.value,
            }),
        }).catch(() => {});
    } catch (_) {
        /* serveur indisponible : le test reste utilisable en local */
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validerEtape(etapes[etapeCourante])) return;

    const serie = SERIES[serieChoisie];
    const mention = mentionSelect.value;
    const domainePref = domaineSelect.value;

    const recommandations = recommander(serieChoisie, mention, domainePref);
    const liste = document.getElementById('listeResultats');
    liste.innerHTML = '';

    document.getElementById('recapProfil').textContent =
        `Série ${serie.nom} · Mention ${mention}`;

    const resultats = document.getElementById('resultats');
    form.hidden = true;
    resultats.hidden = false;

    enregistrerResultat();

    if (recommandations.length === 0) {
        liste.innerHTML = '<p class="sous-titre">Aucune filière trouvée pour ce profil. Explorez le catalogue des filières.</p>';
        return;
    }

    recommandations.forEach((resultat) => {
        liste.appendChild(creerCarteResultat(resultat));
    });

    requestAnimationFrame(() => {
        liste.querySelectorAll('.barre-progres span').forEach((barre) => {
            barre.style.width = barre.dataset.pct + '%';
        });
    });

    resultats.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('refaireTest').addEventListener('click', () => {
    form.reset();
    form.hidden = false;
    document.getElementById('resultats').hidden = true;
    serieChoisie = null;
    etapes = [1, 2, 3, 4];
    etapeCourante = 0;
    Object.keys(notes).forEach((cle) => {
        notes[cle] = 10;
        const range = document.getElementById(`note-${cle}`);
        if (range) {
            range.value = 10;
            const valeur = range.closest('.champ-note').querySelector('.valeur-note');
            valeur.textContent = '10';
        }
    });
    grilleSeries.querySelectorAll('.carte-serie').forEach((c) => c.classList.remove('choisie'));
    erreurSerie.textContent = '';
    progressionElements.forEach((p) => { p.style.display = ''; });
    mentionSelect.value = MENTIONS[0];
    domaineSelect.value = 'tous';
    afficherEtape();
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

afficherEtape();