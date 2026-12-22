# Crédits

## SRD 5.1 (CC-BY-4.0)
This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

Ce qui en vient : 15 profils de PNJ (`src/gen/stats/profils.ts`) et les traits, âges, tailles et vitesses de 6 peuples (`src/gen/pnj/peuples.ts`).

Modifications : traduction en français, distances en mètres, traits du peuple ajoutés au profil, outil de métier utilisé comme gourdin, résumé des sorts et des traits. La traduction est celle du projet, pas une traduction officielle.

Une seule version du SRD est utilisée : la 5.1. Ne pas y mêler de valeurs du SRD 5.2.

## Vérification des valeurs
Le PDF officiel n'a pas pu être ouvert pendant le développement. Les valeurs chiffrées ont été comparées à deux transcriptions du SRD 5.1 :
- 5e-bits/5e-database (`src/2014/en/5e-SRD-Monsters.json`), dont `src/gen/stats/reference-srd51.json` est extrait ;
- le paquet npm @opencharacter/5e-srd-5.1 (0.4.1).

Un écart relevé : la première oublie la compétence Escamotage de l'espion, présente dans la seconde et sur 5thsrd.org. Elle a été rétablie.

## Noms
Les listes de noms ont été écrites pour ce projet. Aucun nom propre de roman, de jeu ou de film n'y a été repris volontairement.
