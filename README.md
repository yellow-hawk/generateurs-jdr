# Générateurs JDR 5e : le carnet

Outil de MJ pour D&D 5e, en carnet de voyage encre et aquarelle. Site statique (React + TypeScript + Vite), données gardées dans le navigateur (IndexedDB).

## Lancer
```
npm install
npm run dev        # développement, http://localhost:5173
```

## Tester
```
npm test           # Vitest : générateurs, 500 donjons, cartes, secrets des joueurs, sauvegarde (quelques minutes)
```

## Construire
```
npm run build      # vérifie les types puis produit dist/
npm run preview    # sert dist/ sur http://localhost:4173
```
`dist/` se publie tel quel sur GitHub Pages (chemins relatifs).

## Raccourcis
1 Sommaire, 2 Cartes, 3 page ouverte, 4 Nouvelle page, 5 Améliorations (version MJ), / phrase, V joueurs ou MJ, Échap fermer. P, L, R : remplir la première case vide (PNJ, lieu, rencontre) de la page affichée ; sans case, la page est créée quand même et reliée à celle-ci. M : la carte en plein écran, version joueurs, sans aucun bouton ; M ou Échap pour sortir. Sur un donjon, flèches gauche et droite : salle précédente, salle suivante. Sur une carte, molette et glisser. Ctrl+Z : annuler le dernier geste (création, nouveau tirage, salle explorée).

## Organisation
- `src/core` : modèle du monde (types, graine, stockage Dexie, monde d'exemple).
- `src/ui` : carnet, marque-pages, renvois, pages, recettes SVG (plume, lavis, hachures).
- `src/gen/noms` : chaînes de Markov par culture (6 cultures, listes écrites pour le projet), accent propre à chaque région.
- `src/gen/pnj` : tables conditionnelles. `generer.ts` décide, `rediger.ts` écrit la page sans hasard, `actions.ts` touche la base. Contraintes impossibles : `ContrainteImpossible` (code et alternatives prêtes à l'emploi, `erreurs.ts`).
- `src/gen/stats` : profils de PNJ du SRD 5.2.1, au format 2024. `ancien.ts` met à jour les carnets d'avant.
- `src/gen/francais.ts` : accords, élisions, articles.
- `src/gen/donjon` : `generer.ts` choisit les salles et leurs liens, puis l'histoire et les occupants, puis `plan.ts` pose tout sur une grille ; `salles.ts`, `histoire.ts` et `phrases.ts` sont les tables ; `rediger.ts` écrit la page.
- `src/gen/rencontre` : bestiaire du SRD 5.2.1, budget de PX, peuplements (qui vit avec qui, où, comment), scènes, pièges.
- `src/gen/tresor`, `src/gen/lieu` : trésors avec leur provenance, lieux créés depuis une page.
- `src/gen/carte` : la géographie, calculée depuis la graine du monde et les pages du carnet, et ce que la guilde imprime de faux.
- `src/gen/actions.ts` : seul endroit où ces générateurs touchent la base (créer, « Autre », explorer, visiter).
- `src/ui/cartes` : dessin des trois cartes. Des fonctions pures rendent une liste de traits et la place de chaque étiquette ; `toile.ts` place les étiquettes sans chevauchement, `CarteSvg.tsx` affiche.
- `src/gen/portraits` : portraits SVG tirés de `donnees.apparence`. `details.ts` relie chaque marque et chaque objet des tables à son dessin (`corps.ts` sur le buste, `croquis.ts` dans la marge) : une ligne ajoutée aux tables de `src/gen/pnj` demande une ligne ici, un test le vérifie. `src/ui/portraits` : affichage, filtres communs, vignettes mises en cache.
- À venir : `src/phrase` (D4).

Sauvegarde : boutons « Sauvegarder le carnet » et « Ouvrir une sauvegarde » sur le sommaire (fichier JSON).

## Règles à garder
- Secrets : marquer `mjSeul` (page, morceau de texte, fait, lien, case vide). `src/core/vue.ts` les retire avant l'affichage ; ne jamais cacher un secret en CSS. Un nouveau champ de `donnees` reste invisible aux joueurs tant qu'il n'est pas ajouté à `filtrerDonnees`.
- Textes des générateurs : `{masculin|féminin}` pour le PNJ, `<masculin|féminin>` pour la page d'en face, `{X}`, `{de X}`, `{à X}` pour citer une page. Un secret n'existe que comme suite d'un passé (`passes.ts`).
- Un donjon garde tout dans `donnees.donjon`, réservé au MJ. Les joueurs reçoivent `donnees.plan` : les salles marquées explorées, sans numéro, danger, piège ni passage secret. Tant qu'aucune salle n'est explorée, sa page entière leur est cachée, sauf si le lieu leur était déjà connu.
- Un lieu ajouté ne doit déplacer aucun autre sur la carte : `regionDe` pose les pages dans l'ordre du carnet, chacune avec sa propre graine.
- Tout texte sur une carte passe par `Etiqueteur`, sinon le test de chevauchement ne le voit pas. Il mesure au moins 13 px à l'écran. Sur une carte très remplie, un nom peut couper un sentier ; s'il n'a vraiment pas de place, un numéro le remplace, avec sa légende.
- Une ambiance, une activité ou un affût qui suppose quelque chose le dit devant la phrase : `[eau !ciel >sieste] Texte` (il faut de l'eau, pas de ciel ouvert, et la salle dort ensuite). Les faits d'une salle viennent de `faitsDe`.
- Tout ce qui peut échouer à l'affichage est sous une `Garde` : le reste du carnet reste ouvert, et les joueurs lisent un message qui ne nomme rien.
- L'adresse d'une page réservée au MJ devient `#/r/...` : l'historique du navigateur se lit aussi devant les joueurs.
- `donjon.connu` : le lieu était connu des joueurs avant son plan (`ecrit`) ou l'est resté après « Autre plan » (`vu`).
- Un donjon n'est jamais cité devant les joueurs dans une page générée : dire qui y travaille, c'est dire qu'il est occupé.
- Graines : un chemin stable (parent, type, case ou rang), jamais d'identifiant aléatoire ni de date.

## Règles 5e et licence
Les profils de PNJ, les traits des peuples, les créatures, les objets magiques, la mécanique des pièges et le budget de PX viennent du SRD 5.2.1 (règles 2024), traduits et convertis en mètres. Détail et sources dans [CREDITS.md](CREDITS.md).

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
