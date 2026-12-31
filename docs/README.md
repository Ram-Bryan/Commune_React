# Documentation

Index des documents du projet. Les documents actifs décrivent le
fonctionnement actuel ; les archives sont conservées pour le contexte
historique.

## Guides actifs

| Document | Contenu |
|---|---|
| [`../README.md`](../README.md) | Présentation du projet et démarrage rapide. |
| [`setup.md`](setup.md) | Mise en place complète : base Oracle (instantané), API Java, frontend, tests et dépannage. |
| [`FRONTEND.md`](FRONTEND.md) | Fonctionnement du frontend Angular APJ : métadonnées, surcharges, flux de création. |
| [`ANNOTATION.md`](ANNOTATION.md) | Guide pratique des annotations APJ côté backend. |
| [`typeacte.md`](typeacte.md) | Ajouter ou faire évoluer un type d'acte et son métier. |
| [`projet.md`](projet.md) | Spécification métier d'origine et périmètre fonctionnel. |
| [`recette.md`](recette.md) | Scénarios de recette métier. |
| [`todo-migration-B.md`](todo-migration-B.md) | Plan de migration achat / vente / stock. |
| [`refractor/todo-moteur.md`](refractor/todo-moteur.md) | Suivi du moteur Angular générique. |
| [`refractor/todo-serveur.md`](refractor/todo-serveur.md) | Suivi du serveur Java / API APJ. |
| [`apj.md`](apj.md) | Référence technique historique du framework APJ. |

## Références legacy

Ces dossiers contiennent des sources legacy conservées comme référence
technique ou historique, et non comme code actif :

- [`framework/`](framework/) : sources des anciens frameworks APJ (Java et C#) ;
- [`achat-vente/`](achat-vente/) : sources legacy AKOHO du module achat / vente / stock.

## Archives

Le dossier [`archive/`](archive/) regroupe les documents historiques qui ne
décrivent plus l'état courant du projet :

- [`archive/setup1.md`](archive/setup1.md) : ancienne procédure de mise en place ;
- [`archive/fa-maninona.md`](archive/fa-maninona.md) : notes de brainstorming ;
- [`archive/refractor/MANQUE-MOTEUR.md`](archive/refractor/MANQUE-MOTEUR.md) et
  [`archive/refractor/MANQUE-SERVEUR.md`](archive/refractor/MANQUE-SERVEUR.md) :
  analyses initiales des manques, dont les points sont suivis dans
  `refractor/todo-moteur.md` et `refractor/todo-serveur.md`.

## Base de données

Les scripts SQL sont organisés dans [`../sql/`](../sql/) :

- [`../sql/snapshot/`](../sql/snapshot/) : source de vérité pour installer une
  base neuve (structure SQL + données Data Pump) ;
- [`../sql/archive/`](../sql/archive/) : anciens scripts historiques.
