// QG adsmove · plan de la ville. Les agents, les pôles, le cerveau et le journal viennent de etat.json
// (fabriqué par `python3 outils/qg.py construire` à partir du dépôt). Ici : seulement où se trouve chaque bâtiment.

// terrain : [x, z] en mètres depuis le cerveau (z positif = vers nous). Un terrain fait 20 × 16 m ; laisser au moins 3 m entre deux.
export const PLAN = { direction: [-6, -21], prospection: [-25, 2], identite: [25, -3], suivi: [29, 18], cafe: [5, 21] };
// terrains libres, dans l'ordre où les prochains pôles s'installeront
export const LIBRES = [[-20, 23], [17, -24], [-29, -17], [-52, -15], [47, -19], [22, -45], [-28, -40], [2, 43], [-24, 45], [-46, 27], [52, 24]];
export const CAFE = { id: "cafe", nom: "Cafétéria", couleur: "#3DDC97", cafe: true, role: "Quand un agent n'a plus eu de travail depuis 10 minutes, il peut faire une pause ici ou aller relire le cerveau." };
export const DECOR = [{ genre: "parc", terrain: [-52, 6] }, { genre: "parc", terrain: [52, 2] }, { genre: "parc", terrain: [28, 40] }, { genre: "parking", terrain: [-3, -42] }];
// catégories du cerveau = sous-dossiers de cerveau/
export const CATEGORIES = { racine: ["Racine", "#F4F4F2"], marque: ["Marque", "#FF7A45"], offre: ["Offre", "#8B6CFF"], regles: ["Règles", "#FF5C7A"], projets: ["Projets", "#3DA9FC"], agents: ["Agents", "#3DDC97"], outils: ["Outils", "#FFC24B"], decisions: ["Décisions", "#B0B4BC"] };
