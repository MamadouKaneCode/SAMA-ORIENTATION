const champRecherche = document.getElementById('champRecherche');
const boutonsFiltres = document.querySelectorAll('.filtre');
const cartes = Array.from(document.querySelectorAll('.carte'));
const grille = document.getElementById('grille');

const modal = document.getElementById('modalRessource');
const modalContenu = document.getElementById('modalContenu');
const modalFond = modal.querySelector('.modal-fond');
const boutonFermer = document.getElementById('modalFermer');

let categorieActive = 'tous';
let texteRecherche = '';

function ouvrirModal(carte) {
    const titre = carte.querySelector('h3').textContent;
    const etiquette = carte.querySelector('.etiquette').textContent;
    const contenu = carte.querySelector('.contenu-ressource').cloneNode(true);

    modalContenu.innerHTML = '';
    const tete = document.createElement('div');
    tete.innerHTML = `<span class="etiquette">${etiquette}</span><h3>${titre}</h3>`;
    modalContenu.appendChild(tete);
    modalContenu.appendChild(contenu);

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalContenu.querySelector('h3, p, ul, h4')?.focus();
}

function fermerModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
}

document.querySelectorAll('.carte .lien').forEach((bouton) => {
    bouton.addEventListener('click', () => ouvrirModal(bouton.closest('.carte')));
});

boutonFermer.addEventListener('click', fermerModal);
modalFond.addEventListener('click', fermerModal);
modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fermerModal();
});

function appliquerFiltres() {
    const visibles = cartes.filter((carte) => {
        const dansCategorie =
            categorieActive === 'tous' || carte.dataset.categorie === categorieActive;
        const correspond = carte.textContent.toLowerCase().includes(texteRecherche);
        return dansCategorie && correspond;
    });

    cartes.forEach((carte) => {
        carte.style.display = visibles.includes(carte) ? 'flex' : 'none';
    });

    const existant = grille.querySelector('.sans-resultat');
    if (visibles.length === 0 && !existant) {
        const message = document.createElement('p');
        message.className = 'sans-resultat';
        message.textContent = 'Aucune ressource trouvée. Essaie un autre mot-clé.';
        grille.appendChild(message);
    } else if (visibles.length > 0 && existant) {
        existant.remove();
    }
}

boutonsFiltres.forEach((bouton) => {
    bouton.addEventListener('click', () => {
        boutonsFiltres.forEach((b) => b.classList.remove('actif'));
        bouton.classList.add('actif');
        categorieActive = bouton.dataset.categorie;
        appliquerFiltres();
    });
});

champRecherche.addEventListener('input', (e) => {
    texteRecherche = e.target.value.trim().toLowerCase();
    appliquerFiltres();
});