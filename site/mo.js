/* Animations activées sauf si le visiteur a demandé moins de mouvement (fichier séparé : les pages n'acceptent aucun script écrit en ligne). */
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('mo');
