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

// Bonus proposés, sans GPS. Règles et montants à décider : « X » tant que ce n'est pas validé.
export const BONUS = [
  { ic: "route", titre: "Rouler plus", vous: "Vous dépassez X km dans le mois.", preuve: "Votre relevé de compteur du mois.", gain: "+ X €" },
  { ic: "pin", titre: "Zones visibles", vous: "Vous garez la voiture dans une zone indiquée par adsmove : centre-ville, gare, zone commerçante.", preuve: "Une photo de la voiture garée sur place.", gain: "+ X €" },
  { ic: "star", titre: "Événements", vous: "Votre voiture est présente à un événement annoncé par adsmove.", preuve: "Une photo de la voiture sur place.", gain: "+ X €" },
  { ic: "user", titre: "Parrainage", vous: "Un conducteur que vous recommandez démarre sa première campagne.", preuve: "Son inscription à votre nom.", gain: "+ X €" },
];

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
  { id: "km", ic: "route", type: "km", titre: "Rouler 1 000 km ce mois-ci", detail: "Comptés avec votre relevé de compteur.", fait: 620, but: 1000, gain: "+ X €", action: "Envoyer mon compteur" },
  { id: "midi", ic: "pin", type: "photo", titre: "Gare du Midi", quand: "Ce week-end", detail: "Garez-vous deux heures aux abords de la gare, puis envoyez une photo de la voiture sur place.", gain: "+ X €", action: "Envoyer la photo" },
  { id: "noel", ic: "star", type: "photo", titre: "Marché de Noël du centre", quand: "Samedi 12 décembre", detail: "Garez la voiture près du marché, puis envoyez une photo de la voiture sur place.", gain: "+ X €", action: "Envoyer la photo" },
  { id: "parrain", ic: "user", type: "lien", titre: "Inviter un conducteur", quand: "Toute l'année", detail: "Il démarre sa première campagne : vous touchez un bonus.", gain: "+ X €", action: "Copier mon lien" },
];

// Annonceur : kilomètres parcourus par semaine par toute la flotte (somme des relevés).
export const SEMAINES = [4210, 4480, 4610];
