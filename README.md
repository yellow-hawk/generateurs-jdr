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
1 Sommaire, 2 Cartes, 3 page ouverte, 4 Nouvelle page, 5 Améliorations (version MJ), / phrase, V joueurs ou MJ, Échap fermer. P, L, R : remplir la première case vide (PNJ, lieu, rencontre) de la page affichée ; sur un lieu ou une faction sans case, P crée quand même un PNJ. Ctrl+Z : annuler la dernière création ou le dernier tirage.

## Organisation
- `src/core` : modèle du monde (types, graine, stockage Dexie, monde d'exemple).
- `src/ui` : carnet, marque-pages, renvois, pages, recettes SVG (plume, lavis, hachures).
- `src/gen/noms` : chaînes de Markov par culture (6 cultures, listes écrites pour le projet), accent propre à chaque région.
- `src/gen/pnj` : tables conditionnelles. `generer.ts` décide, `rediger.ts` écrit la page sans hasard, `actions.ts` touche la base. Contraintes impossibles : `ContrainteImpossible` (code et alternatives prêtes à l'emploi, `erreurs.ts`).
- `src/gen/stats` : profils de PNJ du SRD 5.2.1, au format 2024. `ancien.ts` met à jour les carnets d'avant.
- `src/gen/francais.ts` : accords, élisions, articles.
- `src/gen/portraits` : portraits SVG tirés de `donnees.apparence`. `details.ts` relie chaque marque et chaque objet des tables à son dessin (`corps.ts` sur le buste, `croquis.ts` dans la marge) : une ligne ajoutée aux tables de `src/gen/pnj` demande une ligne ici, un test le vérifie. `src/ui/portraits` : affichage, filtres communs, vignettes mises en cache.
- À venir : donjons, rencontres, trésors et cartes (D3), `src/phrase` (D4).

Sauvegarde : boutons « Sauvegarder le carnet » et « Ouvrir une sauvegarde » sur le sommaire (fichier JSON).

## Règles à garder
- Secrets : marquer `mjSeul` (page, morceau de texte, fait, lien, case vide). `src/core/vue.ts` les retire avant l'affichage ; ne jamais cacher un secret en CSS. Un nouveau champ de `donnees` reste invisible aux joueurs tant qu'il n'est pas ajouté à `filtrerDonnees`.
- Textes des générateurs : `{masculin|féminin}` pour le PNJ, `<masculin|féminin>` pour la page d'en face, `{X}`, `{de X}`, `{à X}` pour citer une page. Un secret n'existe que comme suite d'un passé (`passes.ts`).
- Un donjon n'est jamais cité devant les joueurs dans une page générée : dire qui y travaille, c'est dire qu'il est occupé.
- Graines : un chemin stable (parent, type, case ou rang), jamais d'identifiant aléatoire ni de date.

## Règles 5e et licence
Les profils de PNJ et les traits des peuples viennent du SRD 5.2.1 (règles 2024), traduits et convertis en mètres. Détail et sources dans [CREDITS.md](CREDITS.md).

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
