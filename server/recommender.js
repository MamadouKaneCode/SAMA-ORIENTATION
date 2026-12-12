const { FILIERES, MENTION_BONUS } = require('../data.js');

const CLES_SCIENCES = ['maths', 'physique', 'svt', 'sciencesIng'];
const CLES_LITTERAIRES = ['francais', 'philosophie', 'histoire', 'langues'];

function moyenne(cles, notes) {
    let somme = 0;
    let n = 0;
    cles.forEach((cle) => {
        const valeur = Number(notes[cle]);
        if (valeur !== undefined && !Number.isNaN(valeur)) {
            somme += valeur;
            n += 1;
        }
    });
    return n ? somme / n : 10;
}

function recommander(serie, notes = {}, mention = 'Passable', domainePref = 'tous') {
    const sciMoy = moyenne(CLES_SCIENCES, notes);
    const litMoy = moyenne(CLES_LITTERAIRES, notes);

    return FILIERES
        .filter((f) => f.series.includes(serie))
        .map((f) => {
            if (domainePref && domainePref !== 'tous' && f.domaine !== domainePref) return null;

            const poidsTotal = f.poids.sci + f.poids.lit;
            const profilEffectif =
                (sciMoy * f.poids.sci + litMoy * f.poids.lit) / (poidsTotal || 1);

            let fit = profilEffectif / 16;
            fit = Math.min(fit, 1);
            fit += MENTION_BONUS[mention] || 0;
            fit = Math.min(fit, 1);

            return {
                ...f,
                compatibilite: Math.max(Math.round(fit * 100), 5),
                sciMoyenne: Number(sciMoy.toFixed(2)),
                litMoyenne: Number(litMoy.toFixed(2)),
            };
        })
        .filter(Boolean)
        .sort((a, b) => b.compatibilite - a.compatibilite)
        .slice(0, 6);
}

module.exports = { recommander };