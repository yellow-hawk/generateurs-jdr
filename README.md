# Générateurs JDR 5e : le carnet

Outil de MJ pour D&D 5e, en carnet de voyage encre et aquarelle. Site statique (React + TypeScript + Vite), données gardées dans le navigateur (IndexedDB).

## Lancer
```
npm install
npm run dev        # développement, http://localhost:5173
```

## Tester
```
npm test           # Vitest : générateur à graine, export/import du monde, cases vides
```

## Construire
```
npm run build      # vérifie les types puis produit dist/
npm run preview    # sert dist/ sur http://localhost:4173
```
`dist/` se publie tel quel sur GitHub Pages (chemins relatifs).

## Raccourcis
1 Sommaire, 2 Cartes, 3 page ouverte, 4 Nouvelle page, 5 Améliorations, / phrase, V joueurs ou MJ, Échap fermer. P, L, R : remplir la première case vide (PNJ, lieu, rencontre) de la page affichée.

## Organisation
- `src/core` : modèle du monde (types, graine, stockage Dexie, monde d'exemple).
- `src/ui` : carnet, marque-pages, renvois, pages, recettes SVG (plume, lavis, hachures).
- À venir : `src/gen` (générateurs, lots D2, D3, D5), `src/phrase` (lot D4).

Sauvegarde : boutons « Sauvegarder le carnet » et « Ouvrir une sauvegarde » sur le sommaire (fichier JSON).
