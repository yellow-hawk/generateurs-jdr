# Crédits

## SRD 5.2.1 (CC-BY-4.0)
This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Ce qui en vient : 15 profils de PNJ (`src/gen/stats/profils.ts`) et les traits, tailles, vitesses et sens de 6 peuples (`src/gen/pnj/peuples.ts`).

Modifications :
- traduction en français par le projet (pas une traduction officielle), distances en mètres, sorts et traits résumés ;
- compétence du trait Formation des roturiers choisie d'après le métier, outil de métier utilisé comme gourdin ;
- traits du peuple ajoutés au profil sans changer le FP. Pas repris : Ténacité naine, lignages, et les traits des humains ;
- alignement choisi par le générateur (« neutre » dans tous les blocs d'origine), langue du peuple ajoutée ;
- âges des peuples : choix du projet, le SRD 5.2.1 n'en donne pas.

Une seule version du SRD est utilisée : la 5.2.1. Ne pas y mêler de valeurs du SRD 5.1 (2014).

## Vérification des valeurs
Le PDF officiel n'a pas pu être ouvert pendant le développement. Les 15 profils ont été comparés, valeur par valeur, à deux transcriptions du SRD 5.2.1, qui concordent :
- 5e-bits/5e-database (`src/2024/en/5e-SRD-Monsters.json`) ;
- le paquet npm @opencharacter/5e-srd-5.2 (0.4.1).

`src/gen/stats/reference-srd521.json` en est extrait. L'initiative n'est donnée que par la seconde. Les traits des peuples n'ont été lus que dans la seconde.

## Noms
Les listes de noms ont été écrites pour ce projet. Aucun nom propre de roman, de jeu ou de film n'y a été repris volontairement.
