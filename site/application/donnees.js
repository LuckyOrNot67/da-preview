// Données de démonstration de l'application adsmove. Tout est fictif : comptes, annonceur, montants, dates, atelier.
// Les montants conducteur reprennent la fourchette validée du site (Medium : 75 à 150 € par mois) ;
// les bonus restent « X » tant que leurs règles ne sont pas décidées.

const jour = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const AUJ = new Date(new Date().toISOString().slice(0, 10)).getTime();
export const aujourdhui = iso(AUJ);

// Comptes de démo : le code d'accès est celui qu'adsmove envoie par e-mail à la validation du compte.
export const COMPTES = {
  conducteur: { email: "sam@exemple.be", code: "482913", prenom: "Sam", nom: "Exemple" },
  annonceur: { email: "contact@studionord.be", code: "731604", entreprise: "Studio Nord", contact: "Équipe marketing" },
};

export const CAMPAGNE = {
  id: "studio-nord",
  annonceur: "Studio Nord",
  produit: "Le Double Cheddar",
  format: "Medium",
  surfaces: "Portes, arrière, rétroviseurs et capot",
  mois: 3,
  zone: "Bruxelles",
  visuel: "img/ad-cheddar.webp",
  affiche: "img/poster-cheddar.webp",
  debut: iso(AUJ - 20 * jour),
  fin: iso(AUJ + 70 * jour),
};

// Conducteur : sa voiture, l'atelier, son état (modifiable dans le panneau de démo).
export const CONDUCTEUR = {
  telephone: "+32 4XX XX XX XX",
  voiture: { modele: "Volkswagen Polo", annee: 2021, photo: "img/sn-polo-gauche.webp" },
  communes: ["Bruxelles", "Ixelles", "Etterbeek"],
  atelier: { nom: "Atelier démo · Bruxelles-Centre", adresse: "Adresse fictive · 1000 Bruxelles" },
  pose: { date: iso(AUJ - 20 * jour), heure: "10:00" },
  retrait: { date: iso(AUJ + 70 * jour), heure: "10:00" },
  posePrevue: { date: iso(AUJ + 6 * jour), heure: "14:00" },
  minimum: 75,
  maximum: 150,
  bonusDuMois: 0,
  lienParrainage: "adsmove.be/p/sam-x",
  releves: [
    { date: iso(AUJ - 20 * jour), km: 48200, par: "Relevé par le poseur" },
    { date: iso(AUJ - 6 * jour), km: 48820, par: "Relevé validé" },
  ],
};


// Annonceur : voitures de sa campagne, sans aucune donnée personnelle (ni nom, ni plaque, ni modèle, ni trajet).
const COMMUNES = ["Bruxelles", "Ixelles", "Etterbeek", "Schaerbeek", "Saint-Gilles", "Anderlecht", "Uccle", "Forest", "Jette", "Evere", "Molenbeek", "Woluwe"];
export const VOITURES = Array.from({ length: 12 }, (_, i) => ({
  n: String(i + 1).padStart(2, "0"),
  km: [1240, 980, 1615, 720, 1105, 1390, 860, 1530, 1010, 645, 1275, 930][i],
  communes: [COMMUNES[i], COMMUNES[(i + 3) % 12]],
  releve: iso(AUJ - ((i % 5) + 1) * jour),
}));

// Missions du conducteur : ce qu'il peut faire pour gagner plus. Seuils et lieux : exemples de démo ; montants « X » à décider.
export const MISSIONS = [
  { id: "km", ic: "route", type: "km", titre: "Rouler 1 000 km", quand: "Ce mois-ci", fait: 620, but: 1000, gain: "+ X €",
    resume: "Roulez un peu plus que d'habitude ce mois-ci.", preuve: "Votre relevé de compteur de fin de mois", action: "Activer ce bonus",
    etapes: ["Activez le bonus : vous visez 1 000 km ce mois-ci.", "Roulez dans vos communes, comme d'habitude, un peu plus souvent.", "À la fin du mois, envoyez votre relevé de compteur : s'il dépasse 1 000 km, le bonus est validé."] },
  { id: "midi", ic: "pin", type: "photo", titre: "Gare du Midi", quand: "Ce week-end", gain: "+ X €",
    resume: "Garez-vous deux heures aux abords de la gare.", preuve: "Photo de la voiture garée, la gare visible", action: "Envoyer la photo",
    etapes: ["Garez-vous aux abords de la gare, samedi ou dimanche.", "Laissez la voiture au moins deux heures.", "Envoyez une photo de la voiture garée, avec la gare visible."] },
  { id: "noel", ic: "star", type: "photo", titre: "Marché de Noël", quand: "Samedi 12 décembre", gain: "+ X €",
    resume: "Votre voiture près du marché de Noël du centre-ville.", preuve: "Photo de la voiture sur place", action: "Envoyer la photo",
    etapes: ["Garez-vous près du marché de Noël du centre-ville.", "Laissez la voiture au moins deux heures, l'après-midi.", "Envoyez une photo de la voiture sur place."] },
  { id: "parrain", ic: "user", type: "lien", titre: "Inviter un conducteur", quand: "Toute l'année", gain: "+ X €",
    resume: "Un conducteur que vous invitez démarre sa première campagne.", preuve: "Son inscription avec votre lien", action: "Copier mon lien",
    etapes: ["Copiez votre lien et envoyez-le à un conducteur.", "Il s'inscrit et adsmove lui propose une campagne.", "Dès sa pose, le bonus s'ajoute à vos gains."] },
];

// Annonceur : kilomètres parcourus par semaine par toute la flotte (somme des relevés).
// Visibilité estimée : méthode de calcul à décider par adsmove, affichée « X » d'ici là.
export const SEMAINES = [4210, 4480, 4610];

// Portefeuille du conducteur : gains validés à la fin de chaque mois, à recevoir par virement ou en activités.
// Partenaires : aucun n'est signé, catégories génériques en attendant.
export const PORTEFEUILLE = {
  disponible: { mois: "novembre", montant: 75 },
  historique: [],
  activites: [
    { ic: "star", titre: "Parc d'attractions", texte: "Des entrées pour une journée en famille." },
    { ic: "film", titre: "Cinéma", texte: "Des places pour les salles partenaires." },
    { ic: "resto", titre: "Restaurant", texte: "Un repas chez un restaurant partenaire." },
  ],
};
