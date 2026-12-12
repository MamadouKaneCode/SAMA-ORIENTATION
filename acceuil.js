const bandeStats = document.querySelector('.bande-stats');
const pisteStats = document.querySelector('.bande-stats-piste');

if (bandeStats && pisteStats) {
    const modeles = Array.from(pisteStats.querySelectorAll('.stat'));

    modeles.forEach((stat) => {
        const cible = Number(stat.dataset.compte) || 0;
        const suffixe = stat.dataset.suffixe || '';
        const chiffre = stat.querySelector('h3');
        if (chiffre) chiffre.textContent = cible + suffixe;
    });

    const htmlModele = modeles.map((stat) => stat.outerHTML).join('');
    const vitesse = 45;

    function construireBandeau() {
        const largeurBande = bandeStats.clientWidth;

        pisteStats.innerHTML = htmlModele;
        const largeurGroupe = pisteStats.getBoundingClientRect().width || 1;

        const copies = Math.min(
            20,
            Math.max(2, Math.ceil(largeurBande / largeurGroupe) + 2)
        );

        pisteStats.innerHTML = htmlModele.repeat(copies);
        pisteStats.style.setProperty('--depart', `${-(100 / copies)}%`);
        pisteStats.style.setProperty('--duree', `${largeurGroupe / vitesse}s`);
    }

    construireBandeau();

    let minuterie;
    window.addEventListener('resize', () => {
        clearTimeout(minuterie);
        minuterie = setTimeout(construireBandeau, 200);
    });
}
