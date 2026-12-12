const grille = document.getElementById('grille');
const champRecherche = document.getElementById('champRecherche');
const filtreDomaine = document.getElementById('filtreDomaine');
const filtreSerie = document.getElementById('filtreSerie');

let filieres = [].concat(FILIERES);
const domainesFiltre = new Set(filieres.map((f) => f.domaine));
const seriesCodes = Object.keys(SERIES);

function remplirOptionsDomaine() {
    filtreDomaine.innerHTML = '<option value="tous">Tous les domaines</option>';
    domainesFiltre.forEach((domaine) => {
        const option = document.createElement('option');
        option.value = domaine;
        option.textContent = domaine;
        filtreDomaine.appendChild(option);
    });
}

function remplirOptionsSeries() {
    filtreSerie.innerHTML = '<option value="toutes">Toutes les séries</option>';
    seriesCodes.forEach((code) => {
        const option = document.createElement('option');
        option.value = code;
        const s = SERIES[code];
        option.textContent = `${s.nom} (${s.groupe})`;
        filtreSerie.appendChild(option);
    });
}

async function chargerDepuisApi() {
    try {
        const reponse = await fetch('/api/filieres');
        if (!reponse.ok) return false;
        const donnees = await reponse.json();
        if (!Array.isArray(donnees) || donnees.length === 0) return false;
        filieres = donnees;
        domainesFiltre.clear();
        filieres.forEach((f) => domainesFiltre.add(f.domaine));
        remplirOptionsDomaine();
        appliquerFiltres();
        return true;
    } catch (_) {
        return false;
    }
}

function classSelectivite(selectivite) {
    return selectivite.includes('Très') ? 'elevee' : 'moyenne';
}

function creerCarte(filiere) {
    const carte = document.createElement('article');
    carte.className = 'carte';

    const seriesCompatibles = filiere.series.map((code) => `<span class="serie">${code}</span>`).join('');

    carte.innerHTML = `
        <div class="carte-haute">
            <div class="carte-icone"><i class="fa-solid ${filiere.icone}"></i></div>
            <div class="carte-titre">
                <h3>${filiere.nom}</h3>
                <span class="etiquette-domaine">${filiere.domaine}</span>
            </div>
        </div>
        <p>${filiere.description}</p>
        <span class="selectivite ${classSelectivite(filiere.selectivite)}">${filiere.selectivite}</span>
        <div class="debouches">
            <h4>Séries compatibles</h4>
            <div class="series">${seriesCompatibles}</div>
        </div>
        <div class="debouches">
            <h4>Débouchés</h4>
            <ul>${filiere.debouches.map((d) => `<li>${d}</li>`).join('')}</ul>
        </div>
        <div class="carte-infos">
            <span><i class="fa-regular fa-clock"></i> ${filiere.duree}</span>
            <span><i class="fa-solid fa-award"></i> ${filiere.selectivite}</span>
        </div>
    `;

    return carte;
}

function appliquerFiltres() {
    const texte = champRecherche.value.trim().toLowerCase();
    const domaine = filtreDomaine.value;
    const serie = filtreSerie.value;

    const resultats = filieres.filter((f) => {
        const dansDomaine = domaine === 'tous' || f.domaine === domaine;
        const dansSerie = serie === 'toutes' || f.series.includes(serie);
        const correspond = !texte || (f.nom + ' ' + f.description + ' ' + f.debouches.join(' ') + ' ' + f.series.join(' ')).toLowerCase().includes(texte);
        return dansDomaine && dansSerie && correspond;
    });

    if (resultats.length === 0) {
        grille.innerHTML = '<p class="sans-resultat">Aucune filière ne correspond à ces critères. Essaie d\'autres filtres.</p>';
        return;
    }

    grille.innerHTML = '';
    resultats.forEach((filiere) => grille.appendChild(creerCarte(filiere)));
}

champRecherche.addEventListener('input', appliquerFiltres);
filtreDomaine.addEventListener('change', appliquerFiltres);
filtreSerie.addEventListener('change', appliquerFiltres);

document.getElementById('reinitialiser').addEventListener('click', () => {
    champRecherche.value = '';
    filtreDomaine.value = 'tous';
    filtreSerie.value = 'toutes';
    appliquerFiltres();
});

remplirOptionsDomaine();
remplirOptionsSeries();
appliquerFiltres();
chargerDepuisApi();