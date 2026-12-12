(function () {
    const racine = document.documentElement;

    function themeActuel() {
        return racine.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function mettreAJourBoutons(theme) {
        const sombre = theme === 'dark';

        document.querySelectorAll('.theme-toggle').forEach((bouton) => {
            bouton.setAttribute('aria-label', sombre ? 'Activer le mode clair' : 'Activer le mode sombre');
            bouton.setAttribute('title', sombre ? 'Mode clair' : 'Mode sombre');
            bouton.setAttribute('aria-pressed', sombre ? 'true' : 'false');
        });
    }

    function appliquerTheme(theme) {
        if (theme === 'dark') {
            racine.setAttribute('data-theme', 'dark');
        } else {
            racine.removeAttribute('data-theme');
        }

        try {
            localStorage.setItem('theme', theme);
        } catch (e) {
            /* stockage indisponible */
        }

        mettreAJourBoutons(theme);
    }

    function initialiser() {
        mettreAJourBoutons(themeActuel());

        document.querySelectorAll('.theme-toggle').forEach((bouton) => {
            bouton.addEventListener('click', () => {
                appliquerTheme(themeActuel() === 'dark' ? 'light' : 'dark');
            });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialiser);
    } else {
        initialiser();
    }
})();
