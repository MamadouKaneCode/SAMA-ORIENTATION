const form = document.getElementById('formContact');
const succes = document.getElementById('succes');
const erreurEnvoi = document.getElementById('erreurEnvoi');

const validateurs = {
    nom: (valeur) => {
        if (!valeur.trim()) return 'Le nom est obligatoire.';
        if (valeur.trim().length < 3) return 'Le nom doit contenir au moins 3 caractères.';
        return '';
    },
    email: (valeur) => {
        if (!valeur.trim()) return "L'email est obligatoire.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valeur.trim())) return 'Adresse email invalide.';
        return '';
    },
    sujet: (valeur) => {
        if (!valeur) return 'Choisis un sujet.';
        return '';
    },
    message: (valeur) => {
        if (!valeur.trim()) return 'Le message est obligatoire.';
        if (valeur.trim().length < 10) return 'Le message doit contenir au moins 10 caractères.';
        return '';
    },
};

function validerChamp(input) {
    const nom = input.name;
    const erreur = validateurs[nom] ? validateurs[nom](input.value) : '';
    const petit = form.querySelector(`.erreur[data-erreur="${nom}"]`);
    const champ = input.closest('.champ');

    if (petit) petit.textContent = erreur;
    if (champ) champ.classList.toggle('invalide', erreur !== '');
    return erreur === '';
}

['nom', 'email', 'sujet', 'message'].forEach((nom) => {
    const input = form.elements[nom];
    if (input) {
        input.addEventListener('blur', () => validerChamp(input));
        input.addEventListener('input', () => {
            if (input.closest('.champ')?.classList.contains('invalide')) {
                validerChamp(input);
            }
        });
    }
});

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    succes.hidden = true;
    erreurEnvoi.hidden = true;

    const champs = ['nom', 'email', 'sujet', 'message'];
    const tousValides = champs.reduce((ok, nom) => {
        const valide = validerChamp(form.elements[nom]);
        return ok && valide;
    }, true);

    if (!tousValides) {
        const premierInvalide = form.querySelector('.champ.invalide');
        if (premierInvalide) premierInvalide.querySelector('input, select, textarea').focus();
        return;
    }

    const bouton = form.querySelector('button[type="submit"]');
    bouton.disabled = true;

    try {
        const reponse = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nom: form.elements.nom.value,
                email: form.elements.email.value,
                sujet: form.elements.sujet.value,
                message: form.elements.message.value,
                societe: form.elements.societe ? form.elements.societe.value : '',
            }),
        });

        if (!reponse.ok) {
            const donnees = await reponse.json().catch(() => ({}));
            throw new Error(donnees.erreur || 'Envoi impossible.');
        }

        form.reset();
        form.querySelectorAll('.champ.invalide').forEach((c) => c.classList.remove('invalide'));
        form.querySelectorAll('.erreur').forEach((p) => { p.textContent = ''; });
        succes.hidden = false;
    } catch (err) {
        erreurEnvoi.textContent = err.message || 'Erreur réseau. Réessayez plus tard.';
        erreurEnvoi.hidden = false;
    } finally {
        bouton.disabled = false;
    }
});