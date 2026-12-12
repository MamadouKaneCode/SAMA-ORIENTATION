(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        const donnees = factory();
        root.SERIES = donnees.SERIES;
        root.FILIERES = donnees.FILIERES;
        root.MENTIONS = donnees.MENTIONS;
        root.MENTION_BONUS = donnees.MENTION_BONUS;
        root.DOMAINE_SERIES = donnees.DOMAINE_SERIES;
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const SERIES = {
        L1a: { groupe: 'Littéraire', nom: 'Série L1a', sciences: false, description: 'Lettres et sciences humaines.' },
        L1b: { groupe: 'Littéraire', nom: 'Série L1b', sciences: false, description: 'Lettres et sciences humaines.' },
        'L\'1': { groupe: 'Littéraire', nom: 'Série L\'1', sciences: false, description: 'Lettres modernes.' },
        L2: { groupe: 'Littéraire', nom: 'Série L2', sciences: false, description: 'Lettres, langues et sciences humaines.' },
        S1: { groupe: 'Scientifique', nom: 'Série S1', sciences: true, description: 'Sciences exactes (mathématiques, physique).' },
        S2: { groupe: 'Scientifique', nom: 'Série S2', sciences: true, description: 'Sciences de la vie et de la terre.' },
        S3: { groupe: 'Sciences et techniques', nom: 'Série S3', sciences: true, description: 'Sciences et technologies.' },
        S4: { groupe: 'Sciences et techniques', nom: 'Série S4', sciences: true, description: 'Sciences et technologies.' },
        S5: { groupe: 'Sciences et techniques', nom: 'Série S5', sciences: true, description: 'Sciences et technologies.' },
        T1: { groupe: 'Technique industrielle', nom: 'Série T1', sciences: true, description: 'Techniques industrielles.' },
        T2: { groupe: 'Technique industrielle', nom: 'Série T2', sciences: true, description: 'Techniques industrielles.' },
        'STIDD-E': { groupe: 'Technique industrielle', nom: 'STIDD Énergie', sciences: true, description: 'Sciences et technologies de l\'industrie (énergie).' },
        'STIDD-M': { groupe: 'Technique industrielle', nom: 'STIDD Mécanique', sciences: true, description: 'Sciences et technologies de l\'industrie (mécanique).' },
        F6: { groupe: 'Chimie', nom: 'Série F6', sciences: true, description: 'Sciences et technologies de la chimie.' },
        STEG: { groupe: 'Économie et gestion', nom: 'Série STEG', sciences: false, description: 'Sciences et technologies de l\'économie et de la gestion.' },
        LA: { groupe: 'Franco-arabe', nom: 'Série LA', sciences: false, description: 'Franco-arabe, lettres.' },
        'S1A': { groupe: 'Franco-arabe', nom: 'Série S1A', sciences: true, description: 'Franco-arabe, sciences.' },
        'S2A': { groupe: 'Franco-arabe', nom: 'Série S2A', sciences: true, description: 'Franco-arabe, sciences.' },
    };

    const DOMAINE_SERIES = [
        'Littéraires',
        'Scientifiques',
        'Sciences et techniques',
        'Techniques industrielles',
        'Chimie',
        'Économie et gestion',
        'Franco-arabe',
    ];

    const FILIERES = [
        {
            id: 'medecine', nom: 'Médecine', domaine: 'Santé', icone: 'fa-stethoscope',
            series: ['S1', 'S2'], poids: { sci: 0.9, lit: 0.1, tech: 0 },
            selectivite: 'Très sélective', duree: '7 ans',
            description: 'Formation de docteurs en médecine générale. Exige d\'excellentes notes en sciences.',
            debouches: ['Médecin généraliste', 'Spécialiste', 'Santé publique'],
        },
        {
            id: 'pharmacie', nom: 'Pharmacie', domaine: 'Santé', icone: 'fa-pills',
            series: ['S1', 'S2', 'F6'], poids: { sci: 0.9, lit: 0.1, tech: 0 },
            selectivite: 'Très sélective', duree: '5 ans',
            description: 'Formation en sciences pharmaceutiques, industrie du médicament et officine.',
            debouches: ['Pharmacien d\'officine', 'Industrie pharmaceutique', 'Laboratoire'],
        },
        {
            id: 'odontologie', nom: 'Chirurgie dentaire', domaine: 'Santé', icone: 'fa-tooth',
            series: ['S1', 'S2'], poids: { sci: 0.9, lit: 0.1, tech: 0 },
            selectivite: 'Très sélective', duree: '5 ans',
            description: 'Formation de chirurgiens-dentistes. Très sélective, forte exigence en biologie.',
            debouches: ['Chirurgien-dentiste', 'Orthodontiste', 'Santé bucco-dentaire'],
        },
        {
            id: 'soins_infirmiers', nom: 'Sciences infirmières', domaine: 'Santé', icone: 'fa-user-nurse',
            series: ['S1', 'S2', 'T2', 'STEG'], poids: { sci: 0.6, lit: 0.35, tech: 0.05 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Formation aux soins infirmiers et au travail en équipe de santé.',
            debouches: ['Infirmier', 'Cadre de santé', 'Soins à domicile'],
        },
        {
            id: 'maths_info', nom: 'Mathématiques & Informatique', domaine: 'Sciences', icone: 'fa-square-root-variable',
            series: ['S1', 'S2', 'S3', 'S4', 'S1A', 'S2A'], poids: { sci: 0.95, lit: 0.05, tech: 0 },
            selectivite: 'Sélective', duree: 'Licence (3 ans)',
            description: 'Mathématiques fondamentales et appliquées, bases solides de l\'informatique.',
            debouches: ['Data scientist', 'Enseignant', 'Ingénieur R&D'],
        },
        {
            id: 'physique_chimie', nom: 'Physique & Chimie', domaine: 'Sciences', icone: 'fa-atom',
            series: ['S1', 'S2', 'F6', 'S1A'], poids: { sci: 0.95, lit: 0.05, tech: 0 },
            selectivite: 'Sélective', duree: 'Licence (3 ans)',
            description: 'Étude de la matière, de l\'énergie et de leurs applications technologiques.',
            debouches: ['Chercheur', 'Ingénieur', 'Enseignement'],
        },
        {
            id: 'biologie', nom: 'Biologie & SVT', domaine: 'Sciences', icone: 'fa-dna',
            series: ['S1', 'S2', 'S3', 'S2A'], poids: { sci: 0.85, lit: 0.15, tech: 0 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Sciences de la vie : biologie, écologie, génétique et applications médicales.',
            debouches: ['Laboratoire', 'Environnement', 'Recherche'],
        },
        {
            id: 'informatique', nom: 'Informatique & TIC', domaine: 'Sciences', icone: 'fa-laptop-code',
            series: ['S1', 'S2', 'S3', 'S4', 'S5', 'STIDD-E', 'STIDD-M', 'S1A', 'S2A'],
            poids: { sci: 0.7, lit: 0.1, tech: 0.2 },
            selectivite: 'Sélective', duree: 'Licence (3 ans)',
            description: 'Programmation, réseaux, bases de données, intelligence artificielle.',
            debouches: ['Développeur', 'Admin système', 'Cybersécurité'],
        },
        {
            id: 'chimie_industrie', nom: 'Chimie industrielle', domaine: 'Sciences', icone: 'fa-flask',
            series: ['F6', 'S1', 'S2'], poids: { sci: 0.9, lit: 0.1, tech: 0 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Chimie appliquée aux procédés industriels et aux matériaux.',
            debouches: ['Génie des procédés', 'Qualité', 'Industrie'],
        },
        {
            id: 'genie_civil', nom: 'Génie civil & BTP', domaine: 'Ingénierie & Technologies', icone: 'fa-helmet-safety',
            series: ['T1', 'T2', 'STIDD-E', 'STIDD-M', 'S3', 'S4', 'S5'], poids: { sci: 0.5, lit: 0.1, tech: 0.4 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Construction, infrastructures, matériaux et topographie.',
            debouches: ['Ingénieur BTP', 'Conducteur de travaux', 'Urbanisme'],
        },
        {
            id: 'genie_mecanique', nom: 'Génie mécanique', domaine: 'Ingénierie & Technologies', icone: 'fa-gears',
            series: ['STIDD-M', 'T1', 'T2', 'S5'], poids: { sci: 0.4, lit: 0.1, tech: 0.5 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Conception, fabrication et maintenance des systèmes mécaniques.',
            debouches: ['Ingénieur mécanique', 'Maintenance industrielle', 'Automobile'],
        },
        {
            id: 'genie_energetique', nom: 'Génie énergétique', domaine: 'Ingénierie & Technologies', icone: 'fa-bolt',
            series: ['STIDD-E', 'STIDD-M', 'S4', 'S5', 'T2'], poids: { sci: 0.45, lit: 0.1, tech: 0.45 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Énergies renouvelables, électrotechnique et installation énergétiques.',
            debouches: ['Ingénieur énergie', 'Énergies renouvelables', 'Maintenance'],
        },
        {
            id: 'genie_electronique', nom: 'Électronique & Électrotechnique', domaine: 'Ingénierie & Technologies', icone: 'fa-microchip',
            series: ['T1', 'T2', 'STIDD-E', 'STIDD-M', 'S3', 'S4'], poids: { sci: 0.5, lit: 0.1, tech: 0.4 },
            selectivite: 'Sélective', duree: 'Licence (3 ans)',
            description: 'Circuits, systèmes embarqués, automatismes et télécommunications.',
            debouches: ['Ingénieur électronique', 'Systèmes embarqués', 'Télécoms'],
        },
        {
            id: 'agronomie', nom: 'Agronomie & Environnement', domaine: 'Ingénierie & Technologies', icone: 'fa-seedling',
            series: ['S2', 'S3', 'S4', 'T2', 'S2A'], poids: { sci: 0.7, lit: 0.2, tech: 0.1 },
            selectivite: 'Modérée', duree: 'Ingénieur (5 ans)',
            description: 'Production agricole, agro-alimentaire, gestion des ressources naturelles.',
            debouches: ['Agronome', 'Agro-industrie', 'Développement rural'],
        },
        {
            id: 'economie', nom: 'Économie', domaine: 'Économie & Gestion', icone: 'fa-chart-pie',
            series: ['STEG', 'S1', 'L2'], poids: { sci: 0.45, lit: 0.55, tech: 0 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Analyse économique, politiques publiques et développement.',
            debouches: ['Économiste', 'Banque', 'Administration'],
        },
        {
            id: 'gestion', nom: 'Gestion & Comptabilité', domaine: 'Économie & Gestion', icone: 'fa-calculator',
            series: ['STEG', 'L2', 'S1'], poids: { sci: 0.3, lit: 0.6, tech: 0.1 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Comptabilité, finance, ressources humaines et management.',
            debouches: ['Comptable', 'Auditeur', 'Contrôleur de gestion'],
        },
        {
            id: 'commerce', nom: 'Commerce & Marketing', domaine: 'Économie & Gestion', icone: 'fa-cart-shopping',
            series: ['STEG', 'L2', 'L1a'], poids: { sci: 0.25, lit: 0.65, tech: 0.1 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Vente, marketing, distribution et management commercial.',
            debouches: ['Chargé marketing', 'Commercial', 'E-commerce'],
        },
        {
            id: 'tourisme', nom: 'Tourisme & Hôtellerie', domaine: 'Économie & Gestion', icone: 'fa-plane',
            series: ['STEG', 'L2', 'L1a', 'L1b'], poids: { sci: 0.1, lit: 0.7, tech: 0.2 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Gestion hôtelière, accueil, tourisme et événementiel.',
            debouches: ['Hôtellerie', 'Tour-opérateur', 'Événementiel'],
        },
        {
            id: 'droit', nom: 'Droit', domaine: 'Droit & Sciences politiques', icone: 'fa-scale-balanced',
            series: ['L1a', 'L1b', 'L\'1', 'L2', 'LA', 'STEG'], poids: { sci: 0.15, lit: 0.85, tech: 0 },
            selectivite: 'Sélective', duree: 'Licence (3 ans)',
            description: 'Droit privé et public, procédure, droits de l\'homme.',
            debouches: ['Avocat', 'Magistrat', 'Juriste d\'entreprise'],
        },
        {
            id: 'lettres', nom: 'Lettres & Civilisations', domaine: 'Lettres & Sciences humaines', icone: 'fa-feather',
            series: ['L1a', 'L1b', 'L\'1', 'L2', 'LA'], poids: { sci: 0, lit: 1, tech: 0 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Littérature, langues, culture et analyse des textes.',
            debouches: ['Enseignement', 'Édition', 'Recherche'],
        },
        {
            id: 'langues', nom: 'Langues & Traduction', domaine: 'Lettres & Sciences humaines', icone: 'fa-language',
            series: ['LA', 'L1a', 'L1b', 'L\'1', 'L2', 'STEG', 'S1A', 'S2A'], poids: { sci: 0.05, lit: 0.95, tech: 0 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Linguistique, traduction, interprétation et langues étrangères.',
            debouches: ['Traducteur', 'Interprète', 'Enseignement'],
        },
        {
            id: 'histoire_geo', nom: 'Histoire & Géographie', domaine: 'Lettres & Sciences humaines', icone: 'fa-globe',
            series: ['L1a', 'L1b', 'L\'1', 'L2', 'LA'], poids: { sci: 0.05, lit: 0.95, tech: 0 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Histoire, géographie, aménagement du territoire et développement.',
            debouches: ['Enseignement', 'Documentation', 'Aménagement'],
        },
        {
            id: 'philosophie', nom: 'Philosophie', domaine: 'Lettres & Sciences humaines', icone: 'fa-brain',
            series: ['L1a', 'L1b', 'L\'1', 'L2'], poids: { sci: 0, lit: 1, tech: 0 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Pensée philosophique, logique, éthique et argumentation.',
            debouches: ['Enseignement', 'Recherche', 'Consulting'],
        },
        {
            id: 'communication', nom: 'Communication & Journalisme', domaine: 'Lettres & Sciences humaines', icone: 'fa-newspaper',
            series: ['L1a', 'L1b', 'L\'1', 'L2', 'STEG'], poids: { sci: 0.05, lit: 0.9, tech: 0.05 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Journalisme, communication d\'entreprise, médias et réseaux sociaux.',
            debouches: ['Journaliste', 'Community manager', 'Communication'],
        },
        {
            id: 'psychologie', nom: 'Psychologie & Sociologie', domaine: 'Lettres & Sciences humaines', icone: 'fa-people-group',
            series: ['L1a', 'L1b', 'L\'1', 'L2'], poids: { sci: 0.2, lit: 0.75, tech: 0.05 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Comportement humain, relations sociales et accompagnement.',
            debouches: ['Psychologue', 'Ressources humaines', 'Travail social'],
        },
        {
            id: 'sciences_pol', nom: 'Sciences politiques', domaine: 'Droit & Sciences politiques', icone: 'fa-landmark',
            series: ['L1a', 'L1b', 'L\'1', 'L2', 'LA', 'STEG'], poids: { sci: 0.15, lit: 0.8, tech: 0.05 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Analyse politique, relations internationales et politiques publiques.',
            debouches: ['Analyste', 'Fonction publique', 'Diplomatie'],
        },
        {
            id: 'etudes_islamiques', nom: 'Études arabes & islamiques', domaine: 'Lettres & Sciences humaines', icone: 'fa-mosque',
            series: ['LA', 'L1a', 'L1b', 'L\'1'], poids: { sci: 0, lit: 1, tech: 0 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Langue arabe, études islamiques et civilisations.',
            debouches: ['Enseignement', 'Traduction', 'Culture islamique'],
        },
        {
            id: 'education', nom: 'Sciences de l\'éducation', domaine: 'Éducation', icone: 'fa-graduation-cap',
            series: ['L1a', 'L1b', 'L2', 'S1', 'S2', 'STEG'], poids: { sci: 0.3, lit: 0.65, tech: 0.05 },
            selectivite: 'Modérée', duree: 'Licence (3 ans)',
            description: 'Métiers de l\'enseignement, ingénierie pédagogique et formation.',
            debouches: ['Enseignant', 'Formateur', 'Conseiller pédagogique'],
        },
    ];

    const MENTIONS = ['Passable', 'Assez-bien', 'Bien', 'Très bien'];
    const MENTION_BONUS = { 'Passable': 0, 'Assez-bien': 0.05, 'Bien': 0.1, 'Très bien': 0.15 };

    return { SERIES, FILIERES, MENTIONS, MENTION_BONUS, DOMAINE_SERIES };
});