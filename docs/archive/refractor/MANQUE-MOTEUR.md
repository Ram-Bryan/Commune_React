# Ce qui manque au core affichage actuel

> **Document historique.** Cette analyse décrit l’état initial du core
> `core/affichage`. Les manques ont depuis été traités ou reportés : voir la
> checklist à jour dans [`todo-moteur.md`](../../refractor/todo-moteur.md) et le plan des
> écrans métier (dont l’écran Acte dédié) dans
> [`../../../frontend/todo-frontend-projet.md`](../../../frontend/todo-frontend-projet.md).

## But du document

Ce document décrit ce que le core Angular `core/affichage` ne fait pas encore.
Les manques sont classés du plus important au moins important pour un MVP.

Pour chaque point, on donne :

- **Constat** : ce qui manque aujourd'hui.
- **Pourquoi c'est important** : l'impact concret.
- **Solution** : la piste simple à mettre en place.

Pour ce document, le MVP veut dire : liste, recherche, fiche, création,
modification et actions simples sur les ressources principales, avec des
erreurs propres et du code réutilisable.

---

## Verdict rapide

Le core actuel est un bon début.

Il sait déjà afficher :

- une liste avec recherche et pagination ;
- un tableau ;
- une fiche ;
- un formulaire simple.

C'est suffisant pour un premier écran comme les communes.

Mais ce n'est pas encore un vrai moteur générique. Aujourd'hui, chaque écran
fait encore lui-même le chargement des données, les appels HTTP, les erreurs,
la navigation et la validation. Le core ne fait que l'affichage.

Il manque donc surtout la couche qui décrit les ressources et qui pilote les
écrans de façon générique.

---

## Priorité 1 — Très important pour le MVP

### 1. Une couche générique pour charger les données

**Constat**

Les composants du core reçoivent des données et émettent des événements.
Mais le chargement, l'envoi, la gestion des erreurs et la pagination sont
faits dans chaque page métier.

**Pourquoi c'est important**

Pour chaque nouvelle ressource, on risque de recopier la même page avec les
mêmes appels, les mêmes états de chargement et les mêmes erreurs. Le code
devient vite dupliqué et difficile à corriger partout.

**Solution**

Créer des services génériques pour les ressources (API, métadonnées, actions)
et des pages génériques qui gèrent le chargement, les erreurs et la
pagination. Les pages métier ne gardent que la configuration ou les cas
particuliers.

---

### 2. Une description plus complète des champs

**Constat**

Le modèle de champ actuel contient seulement : nom, libellé, type, obligatoire,
lecture seule et options.

Il manque beaucoup de choses :

- visible ou caché selon l'écran ;
- désactivé ;
- visible selon une condition ;
- aide ou placeholder ;
- texte long, case à cocher, booléen, fichier ;
- liste dynamique ou lookup ;
- règles de validation ;
- actions liées au champ.

**Pourquoi c'est important**

Un même champ peut être visible sur la fiche mais caché dans le formulaire.
Sans modèle commun, chaque écran doit coder ces différences à la main. On perd
alors la logique générique.

**Solution**

Étendre le modèle des champs : type, visibilité par écran, validation,
lookup, options, etc. Les conditions doivent être des données simples, pas du
texte exécuté comme du code. Attention : cacher un champ côté écran n'est pas
une sécurité. Le serveur doit toujours vérifier.

---

### 3. Une seule source de configuration par ressource

**Constat**

Aujourd'hui, les champs sont répétés pour chaque écran : recherche, colonnes,
formulaire, fiche. Par exemple, le fichier de configuration des communes
redéclare plusieurs fois les mêmes champs.

**Pourquoi c'est important**

Les écrans peuvent diverger : un champ ajouté au formulaire mais oublié dans
la liste, un libellé différent, etc. Ajouter une ressource demande aussi de
recopier plusieurs blocs.

**Solution**

Avoir une seule description de la ressource, avec les champs définis une fois.
Chaque écran choisit ensuite les champs à afficher et ajoute ses petites
options : visible, obligatoire, ordre, etc.

Pour le MVP, cette description peut rester en TypeScript. Plus tard, elle
pourra venir du backend.

---

### 4. Des formulaires plus solides

**Constat**

Le formulaire actuel utilise `ngModel`, stocke toutes les valeurs comme du
texte (`Record<string, string>`), affiche une seule erreur globale et compte
surtout sur le `required` HTML.

**Pourquoi c'est important**

La création et la modification sont des écrans de base du MVP. Il faut gérer
correctement les nombres, les dates, les booléens, les erreurs par champ et
les messages du serveur. Sinon on risque des données mal converties et des
utilisateurs bloqués par un message d'erreur peu clair.

**Solution**

Passer à des formulaires typés (`FormGroup`), avec validation par champ et
affichage des erreurs du serveur sur le bon champ. Le formulaire générique
doit aussi savoir construire ses champs à partir de la description de la
ressource.

---

### 5. Des actions métier, pas seulement des liens

**Constat**

La fiche a seulement un bouton « Modifier ». Le tableau a seulement des liens.
Il n'y a pas de bouton Supprimer, de confirmation, ni d'actions comme
« Valider » ou « Annuler ».

**Pourquoi c'est important**

Le MVP ne fait pas que afficher et modifier. Il faut aussi supprimer et
déclencher des actions métier. Certains écrans, comme les demandes d'acte,
ont besoin d'actions liées à l'état.

**Solution**

Ajouter une description des actions (nom, libellé, condition, confirmation) et
un service générique pour les appeler. Les actions doivent appeler des
endpoints explicites côté serveur. Cacher un bouton côté Angular n'est jamais
une protection.

---

### 6. Renommer le type de résultat de recherche

**Constat**

Dans le core actuel, `PageRecherche<T>` est utilisé pour le résultat d'une
recherche (`rows`, `page`, `pageSize`, `total`).

**Pourquoi c'est important**

Dans le plan et dans le framework Java, `PageRecherche` est le nom de la page
de recherche elle-même (sa description). Garder ce nom pour le résultat va
créer une confusion partout.

**Solution**

Renommer le résultat en `PageResult<T>`. Libérer le nom `PageRecherche` pour
décrire l'écran de recherche, comme dans le plan.

---

## Priorité 2 — Important, mais peut attendre le premier écran MVP

### 7. Listes et tableaux plus complets

**Constat**

Le tableau gère la pagination simple. Il manque le tri, le choix de la taille
de page, les filtres date et nombre, les boutons d'action dans les lignes, les
confirmations et la suppression depuis la liste.

**Pourquoi c'est important**

Les agents ont besoin de retrouver et traiter les données rapidement. Une
liste limitée oblige à ouvrir chaque fiche pour agir.

**Solution**

Étendre le modèle de colonnes et de recherche : tri, type de filtre, taille de
page, actions de ligne. Ajouter les boutons et confirmations dans le tableau
générique.

---

### 8. Listes déroulantes et lookups dynamiques

**Constat**

Les options des listes déroulantes sont statiques et passées à la main. Il
n'existe pas de lookup avec chargement depuis le serveur.

**Pourquoi c'est important**

Beaucoup de formulaires pointent vers une autre ressource : commune,
fokontany, type d'acte, etc. Les listes ne doivent pas être codées en dur si
les données changent ou sont nombreuses.

**Solution**

Ajouter un service de lookup avec recherche et cache. Dans la description du
champ, indiquer la ressource source, le champ valeur et le champ libellé.

---

### 9. Routes génériques avec liste blanche

**Constat**

Les routes sont écrites à la main pour les communes : liste, nouvelle fiche,
modification, détail.

**Pourquoi c'est important**

Recopier les routes pour chaque ressource est répétitif. Mais tout rendre
générique sans contrôle serait dangereux : l'utilisateur ne doit pas pouvoir
demander n'importe quelle ressource.

**Solution**

Avoir des routes génériques de type `/apj/:resource`, mais vérifiées par une
liste blanche et par les capacités de la ressource. Garder des routes
explicites pour les écrans particuliers.

---

### 10. Le modèle maître / détail (`PageInsertMultiple`)

**Constat**

Le core n'a pas de formulaire avec lignes enfants. Il ne sait pas ajouter ou
supprimer plusieurs lignes liées à un objet principal.

**Pourquoi c'est important**

Certains écrans réels fonctionnent comme ça : un objet principal avec une
liste de détails. Ce n'est pas forcément nécessaire pour le tout premier écran
communes, mais ça arrive vite dans l'application.

**Solution**

Créer un composant générique avec un `FormArray` pour les lignes enfants.
La description de la ressource indique la relation principal / détail. La
sauvegarde passe par une action explicite côté serveur, avec une seule
transaction.

---

### 11. Tests du core

**Constat**

Il n'y a pas de tests automatiques dans le frontend actuel.

**Pourquoi c'est important**

Le core est utilisé par plusieurs écrans. Un bug dans le tableau, le
formulaire ou la gestion des erreurs peut casser plusieurs pages en même
temps.

**Solution**

Ajouter des tests simples mais ciblés : rendu de la liste, du formulaire, des
erreurs, des champs cachés, de la pagination et des actions.

---

## Priorité 3 — Plus tard, après le MVP de base

### 12. Recettes et écrans spéciaux

**Constat**

Le core ne prévoit rien pour les écrans qui ne sont pas du simple CRUD :
onglets, sections personnalisées, boutons selon l'état, contenu métier
spécifique.

**Pourquoi c'est important**

Certains écrans réels ne rentrent pas dans un formulaire générique. Il faut
un moyen de les décrire sans recréer toute la coquille de la page.

**Solution**

Ajouter une couche de recettes par-dessus la description de la ressource :
onglets, actions, conditions, composants personnalisés pour le contenu d'un
onglet. Les recettes sont l'exception, pas la règle par défaut.

---

### 13. Pont avec les JSP et compatibilité des anciennes URLs

**Constat**

Le core ne prévoit pas de pont avec les anciens écrans JSP ni de
compatibilité avec les anciennes URLs et leurs paramètres.

**Pourquoi c'est important**

Même si ce n'est pas une fonction du MVP, c'est utile pour migrer les écrans
existants sans casser les favoris et les liens internes.

**Solution**

Ajouter plus tard un adaptateur qui transforme une configuration JSP en
description standard, et un adaptateur qui redirige les anciennes URLs vers
les nouvelles routes. Cette compatibilité doit avoir une date de fin.

---

### 14. Métadonnées venant du backend

**Constat**

Aujourd'hui, la description des écrans est côté frontend. Il n'y a pas encore
d'endpoint de métadonnées côté serveur.

**Pourquoi c'est important**

Le plan cible veut que le backend fournisse la description des ressources,
pour que le frontend reste générique. Mais ce n'est pas obligatoire pour un
premier MVP : on peut commencer avec des descriptions TypeScript.

**Solution**

Pour le MVP : garder des descriptions TypeScript avec le même format que les
futures métadonnées. Plus tard : déplacer la source vers un endpoint backend
et générer ou documenter les contrats à partir de là.

---

### 15. Confort, sécurité fine et options avancées

**Constat**

Il manque encore :

- confirmation avant de quitter un formulaire modifié ;
- états de chargement plus visuels ;
- permissions fines par écran ou par champ ;
- traduction ;
- cache et mise à jour optimiste ;
- actions en masse ;
- export ;
- recherche avancée.

**Pourquoi c'est important**

Ce sont des améliorations utiles, mais elles ne bloquent pas le premier MVP.

**Solution**

Les ajouter une par une après avoir stabilisé les priorités 1 et 2.
La sécurité de base (liste blanche, validation serveur, actions explicites)
reste obligatoire dès le départ.

---

## Ce qu'il faut garder du core actuel

Tout n'est pas à jeter :

- le découpage en composants d'affichage simples ;
- les composants liste, recherche, tableau, fiche et formulaire ;
- les signals et la protection contre les réponses HTTP arrivant dans le
  désordre ;
- le modèle `ApiProblem` et la conversion des erreurs.

Le travail consiste surtout à ajouter la couche manquante autour de ces bons
éléments : description des ressources, services génériques, formulaires
typés, actions et routes contrôlées.
