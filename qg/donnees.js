// QG adsmove · données de la maquette. La ville est ronde : le cerveau au centre, 6 terrains sur la première couronne (les pôles),
// 12 sur la couronne extérieure. Pour ajouter un pôle, on lui donne un terrain libre.
// Rien n'est encore branché : les agents ne travaillent pas pour de vrai, leur activité est simulée.

// terrain : [couronne, rang]. Couronne 1 : rang 0 devant à droite, puis dans le sens des aiguilles vu du ciel… jusqu'à 5 devant à gauche.
const libre = (t, i) => ({ id: "libre" + (i + 1), nom: "Terrain libre", couleur: "#6B6B71", terrain: t, vide: true, role: "Terrain à bâtir : prêt pour un futur pôle (facturation, conducteurs, poseurs…)." });
export const POLES = [
  { id: "direction", nom: "Direction", couleur: "#F4F4F2", terrain: [1, 3], role: "Reçoit vos missions et les répartit entre les pôles." },
  { id: "prospection", nom: "Prospection", couleur: "#8B6CFF", terrain: [1, 4], role: "Trouve et qualifie les annonceurs, prépare les e-mails que vous validez." },
  { id: "identite", nom: "Identité", couleur: "#FF7A45", terrain: [1, 1], role: "Logo, site, application, réseaux : garde l'image d'adsmove cohérente partout." },
  { id: "cafe", nom: "Cafétéria", couleur: "#3DDC97", terrain: [1, 5], role: "Les agents sans tâche attendent ici.", cafe: true },
  ...[[1, 0], [1, 2], [2, 1], [2, 2], [2, 4], [2, 5], [2, 7], [2, 8], [2, 10], [2, 11]].map(libre),
];
// le reste de la couronne extérieure : parcs et parking (décor)
export const DECOR = [{ genre: "parc", terrain: [2, 0] }, { genre: "parc", terrain: [2, 6] }, { genre: "parc", terrain: [2, 9] }, { genre: "parking", terrain: [2, 3] }];

export const AGENTS = [
  { id: "max", nom: "Max", pole: "direction", titre: "Chef d'orchestre", modele: "Opus 5.5",
    fait: "Lit votre mission, choisit le bon pôle, suit l'avancement et vous résume le résultat.",
    outils: ["Cerveau", "Tâches"], lit: ["identite.md", "regles.md"], declencheur: "Une mission écrite par vous" },
  { id: "lea", nom: "Léa", pole: "prospection", titre: "Prospection", modele: "Sonnet 5.5", premier: true,
    fait: "Quand une entreprise entre dans le CRM : lit sa fiche, cherche les infos utiles, note si elle correspond à adsmove, prépare un e-mail personnalisé. Vous validez avant tout envoi.",
    outils: ["CRM", "Recherche web", "Brouillon e-mail"], lit: ["cible.md", "offre.md", "ton-et-interdits.md", "regles.md"], declencheur: "Nouvelle entreprise dans le CRM" },
  { id: "iris", nom: "Iris", pole: "identite", titre: "Manager identité", modele: "Opus 5.5",
    fait: "Vérifie que le logo, les couleurs et les polices sont justes partout. Vous demande les fichiers qui manquent (AI, SVG) et distribue le travail.",
    outils: ["Cerveau", "Dépôt de fichiers", "GitHub"], lit: ["identite.md", "fichiers-de-marque.md"], declencheur: "Un fichier déposé ou une mission" },
  { id: "tom", nom: "Tom", pole: "identite", titre: "Site web", modele: "Sonnet 5.5",
    fait: "Met à jour le site : textes, images, logo. Vérifie le rendu sur ordinateur et mobile avant de publier.",
    outils: ["Claude Code", "GitHub"], lit: ["identite.md", "site.md"], declencheur: "Demande d'Iris" },
  { id: "zoe", nom: "Zoé", pole: "identite", titre: "Application", modele: "Sonnet 5.5",
    fait: "Met à jour l'application annonceur et conducteur avec les mêmes codes que le site.",
    outils: ["Claude Code", "GitHub"], lit: ["identite.md", "application.md"], declencheur: "Demande d'Iris" },
  { id: "nino", nom: "Nino", pole: "identite", titre: "Réseaux sociaux", modele: "Sonnet 5.5",
    fait: "Prépare les visuels et les textes des publications. Génère des éléments, vous demande l'assemblage final dans Photoshop ou Illustrator.",
    outils: ["Higgsfield", "Dépôt de fichiers"], lit: ["identite.md", "ton-et-interdits.md"], declencheur: "Demande d'Iris" },
];

// Le cerveau : des notes en Markdown. Contenu tiré de ce qui est déjà décidé pour adsmove ; « X » = à compléter.
export const CATEGORIES = { racine: ["Racine", "#F4F4F2"], marque: ["Marque", "#FF7A45"], offre: ["Offre", "#8B6CFF"], regles: ["Règles", "#FF5C7A"], projets: ["Projets", "#3DA9FC"], agents: ["Agents", "#3DDC97"] };
export const NOTES = [
  { f: "adsmove.md", cat: "racine", liens: ["identite.md", "offre.md", "regles.md", "cible.md", "site.md", "application.md"],
    t: "# adsmove\nAgence belge de publicité sur véhicules.\nFondateur : Lucas (seul).\nVoir : [[identite]] · [[offre]] · [[regles]] · [[cible]]" },
  { f: "identite.md", cat: "marque", liens: ["fichiers-de-marque.md", "ton-et-interdits.md"],
    t: "# Identité\n- Noir #0B0B0D, blanc cassé #F4F4F2, gris #A2A2A8\n- Titres : Inter Tight ExtraBold, capitales\n- Texte : Inter\n- Site toujours en mode nuit\n- Nom en minuscules : adsmove" },
  { f: "fichiers-de-marque.md", cat: "marque", liens: [],
    t: "# Fichiers de marque\n- Logo SVG : site/img/logo/adsmove.svg\n- Pictogramme : site/img/logo/picto.svg\n- Fichier source Illustrator (.ai) : X — à déposer\n- Gabarits Instagram : X — à déposer" },
  { f: "ton-et-interdits.md", cat: "marque", liens: ["regles.md"],
    t: "# Ton et interdits\n- Vouvoiement, phrases courtes, pas de jargon\n- Ne jamais inventer : clients, chiffres, prix\n- Ne jamais écrire « partenaire Ayvens »\n- Pas de marque de partenaire tant que rien n'est signé" },
  { f: "offre.md", cat: "offre", liens: ["prix.md"],
    t: "# Offre\nTrois formats d'habillage : Classique, Medium, Complet.\nPose et création incluses. L'annonceur peut fournir son visuel.\nSuivi : zones, kilomètres, bilan. Réponse sous 24 h." },
  { f: "prix.md", cat: "offre", liens: [],
    t: "# Prix (indicatifs, devis final sur demande)\n- Pose : 800 / 1 250 / 2 400 € par voiture\n- Diffusion : 525 à 650 € par voiture et par mois\n- Conducteurs : 50–100 / 75–150 / 100–200 € par mois" },
  { f: "cible.md", cat: "offre", liens: ["offre.md"],
    t: "# Cible (qui prospecter)\n- Zone : toute la Belgique\n- Type d'entreprise : X — à définir avec Lucas\n- Taille : X\n- Signaux d'intérêt : X\n- À exclure : X" },
  { f: "regles.md", cat: "regles", liens: [],
    t: "# Règles non négociables\n- Aucun envoi de prospection automatique : Lucas valide chaque e-mail\n- RGPD : pas de collecte à l'insu des gens\n- Pas de GPS\n- Aucune donnée par conducteur chez l'annonceur\n- Aucun secret dans le code ni dans les notes" },
  { f: "site.md", cat: "projets", liens: ["identite.md"],
    t: "# Site\nEn ligne (aperçu) : luckyornot67.github.io/da-preview/site/\nPages : accueil, conducteur, demande, mentions légales, vie privée.\nReste : brancher les formulaires, coordonnées, domaine." },
  { f: "application.md", cat: "projets", liens: ["identite.md"],
    t: "# Application\nDeux accès : annonceur et conducteur. Démo sans serveur.\nReste : serveur pour les comptes, missions et montants à décider." },
  { f: "journal-lea.md", cat: "agents", liens: ["cible.md"], t: "# Journal de Léa\n(vide — se remplit à chaque entreprise traitée)" },
  { f: "journal-iris.md", cat: "agents", liens: ["fichiers-de-marque.md"], t: "# Journal d'Iris\n(vide — se remplit à chaque demande)" },
];
