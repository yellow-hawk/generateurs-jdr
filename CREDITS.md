# Crédits

## SRD 5.2.1 (CC-BY-4.0)
This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Ce qui en vient :
- 15 profils de PNJ (`src/gen/stats/profils.ts`) et les traits, tailles, vitesses et sens de 6 peuples (`src/gen/pnj/peuples.ts`) ;
- 113 créatures (`src/gen/rencontre/bestiaire-srd521.json`, noms et textes français dans `bestiaire.ts`) ;
- 72 objets magiques (`src/gen/tresor/objets.ts`) : rareté, besoin d'un lien, effet résumé, valeur selon la rareté ;
- la mécanique des pièges (`src/gen/rencontre/pieges.ts`) : déclencheur, DD, dégâts par palier de niveau ;
- le budget de PX par personnage, par niveau et par difficulté (`src/gen/rencontre/budget.ts`).

Modifications :
- traduction en français par le projet (pas une traduction officielle), distances en mètres, sorts et traits résumés ;
- compétence du trait Formation des roturiers choisie d'après le métier, outil de métier utilisé comme gourdin ;
- traits du peuple ajoutés au profil sans changer le FP. Pas repris : Ténacité naine, lignages, et les traits des humains ;
- alignement choisi par le générateur (« neutre » dans tous les blocs d'origine), langue du peuple ajoutée ;
- noms français des créatures et des objets choisis par le projet, capacités résumées, dés et DD inchangés ;
- pièges habillés par le projet : qui les a posés, pourquoi, et comment ils se remarquent ;
- âges des peuples : choix du projet, le SRD 5.2.1 n'en donne pas.

Une seule version du SRD est utilisée : la 5.2.1. Ne pas y mêler de valeurs du SRD 5.1 (2014).

## Vérification des valeurs
Le PDF officiel n'a pas pu être ouvert pendant le développement. Les 15 profils ont été comparés, valeur par valeur, à deux transcriptions du SRD 5.2.1, qui concordent :
- 5e-bits/5e-database (`src/2024/en/5e-SRD-Monsters.json`) ;
- le paquet npm @opencharacter/5e-srd-5.2 (0.4.1).

`src/gen/stats/reference-srd521.json` en est extrait. L'initiative n'est donnée que par la seconde. Les traits des peuples n'ont été lus que dans la seconde.

Les 113 créatures ont été extraites de la première transcription et comparées à la seconde : les nombres concordent. Une différence : la vitesse de vol de la nuée d'insectes, facultative dans l'une. Le tertre errant n'a pas été repris : les deux transcriptions donnent une Discrétion différente (+3 et +2). Un test vérifie que chaque dé et chaque DD cité dans un texte français figure dans le texte d'origine. `bestiaire-srd521.json` et `objets-srd521.json` en sont extraits.

La rareté des objets concorde entre les deux, sauf quatre que la seconde ne donne pas (bouclier, armures et armes à bonus). Lus dans une seule source : la mécanique des pièges et le budget de PX (dmdocs.vercel.app). La valeur des objets par rareté (100, 400, 4 000 po, la moitié pour ce qui se consomme) n'a pas pu être relue à la source.

## Tables du projet
Écrites pour ce projet, sans recopier de livre : salles, bâtisseurs et occupants des donjons, peuplements, scènes de rencontre, signes avant-coureurs, ambiances et activités des salles, provenance et montants des trésors, niveau d'apparition des raretés, noms de lieux, erreurs des cartes de guilde. Règle du projet aussi : aucune créature d'un FP supérieur au niveau du groupe, et deux créatures au plus par personnage.

Les pierres et les objets de valeur ont leurs propres listes et leurs propres prix (`src/gen/tresor/butin.ts`). Les paliers ne reprennent pas ceux des livres (10, 25, 50, 100, 250, 500 po...). Les paliers de raretés, les montants par niveau et le partage entre pièces et objets sont aussi des choix du projet : le SRD 5.2.1 ne donne pas de table de trésor. Ces tables ont été relues sans avoir les livres sous la main : la différence avec eux n'est donc contrôlée que pour les prix.

## Noms
Les listes de noms ont été écrites pour ce projet. Aucun nom propre de roman, de jeu ou de film n'y a été repris volontairement.
