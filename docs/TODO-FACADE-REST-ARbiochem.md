# TODO — Façade REST Arbiochem pour l’interface Commune

**A** = backend Arbiochem / façade REST · **B** = contrat APJ / frontend / intégration
**Échéance :** semaine du 4 janvier 2027, **vente et achat inclus**

## 1. Tableau de bord

Statuts : ⬜ à faire · 🟨 en cours · ✅ validé · ⛔ bloqué

| Lot | Contenu | Priorité | Cible proposée | Gate de sortie | Statut |
|---|---|---|---|---|---|
| 0 | Cadrage | P0 | 30 déc. | Périmètre et risques documentés | 🟨 |
| 1 | Contrat REST / APJ | P1 | 31 déc. | Appel frontend minimal validé | ⬜ |
| 2 | Socle, sécurité, transport | P1/P2 | 1–2 janv. | Santé, 401/403, appel via proxy | ⬜ |
| 3 | Lectures et lookups | P2 | 2 janv. | Lookups branchés et testés | ⬜ |
| 4 | Vente | P2/P3 | 3–4 janv. | Recette vente | ⬜ |
| 5 | Paiement, annulation, durcissement | P3 | 5 janv. | Actions et non-régression testées | ⬜ |
| 6 | Achat | P3/P4 | 5–7 janv. | Parcours achat testé | ⬜ |
| 7 | Déploiement et exploitation | P4/P5 | 8 janv. | Gate final | ⬜ |

**Règle :** un lot ne démarre qu’après validation du gate précédent. L’achat ne commence qu’après la recette vente (son traçage se fait dès le lot 0).

**À faire tout de suite**
1. A : traçage vente, transactions, build Tomcat.
2. B : traçage achat, audit APJ/frontend, lookups, authentification.
3. A + B : synchro pour figer le périmètre pilote et les risques.

## 2. Suivi par lot

### Lot 0 — Cadrage (bloquant)

**A**
- [ ] L0-A1 Confirmer dépôt, branche, Java 8 / Tomcat 9 et build/déploiement (`build-tomcat.xml`)
- [x] L0-A2 Tracer la vente : création, lignes, calculs, validation, stock, paiement, caisse/compta, annulation
- [x] L0-A3 Pour chaque étape : méthode métier, transaction, permissions, dépendances (surcharges avec `Connection` vs méthodes qui ouvrent/ferment la leur)
- [ ] L0-A4 Confirmer l’instanciation et le cycle de vie des classes du JAR ; vérifier l’appel depuis une servlet sans perdre utilisateur, droits, effets métier
- [x] L0-A5 Vérifier les transactions (même `Connection`, rollback, commit/close internes) et les points de blocage (`Vente.validerObject`, `DmdAchat.fusionners`)
- [ ] L0-A6 Définir environnements dev/test/prod et comptes de test, sans secrets dans les sources

**B**
- [x] L0-B1 Relever les attentes APJ : métadonnées, pagination, tri, filtres, champs typés, erreurs, capacités, lookups, actions
- [x] L0-B2 Tracer l’achat : demande/commande, réception, facture, stock, paiement, compta, avoir
- [x] L0-B3 Confirmer modèles et libellés des lookups produit, client, fournisseur, magasin (`produits.Ingredients` vs `annexe.Produit`)
- [x] L0-B4 Identifier auth/session, rôles, mapping identité Commune → utilisateur Arbiochem ; proposer SSO ou deux sessions
- [x] L0-B5 Auditer `API_BASE_URL`, services APJ, intercepteur CSRF, proxy
- [x] L0-B6 Séparer le nécessaire du facultatif (OCR, PDF, prévisions, ristournes, rapports, rapprochements)

🚩 **Gate P0**
- [ ] Note de cadrage : périmètre pilote, risques transactionnels, authentification

### Lot 1 — Contrat REST compatible APJ

**A**
- [ ] L1-A1 Rédiger et versionner l’OpenAPI **avant tout écran**
- [ ] L1-A2 Ressources minimales : produits, clients, magasins, ventes, détails (fournisseurs et achats : tranche distincte)
- [ ] L1-A3 Opérations : recherche, consultation, brouillon avec détails, modification, validation, paiement si permis, annulation contrôlée, historique
- [ ] L1-A4 DTO d’entrée/sortie (pas de sérialisation directe des objets historiques)
- [ ] L1-A5 Formats : dates, montants, devises, états, pagination, identifiants ; sémantique maître/détail
- [ ] L1-A6 Erreurs stables : code HTTP, message sûr, erreurs par champ/ligne, identifiant de corrélation, aucune trace SQL
- [ ] L1-A7 Relations et lookups paginés, libellés adaptés à l’autocomplétion

**B**
- [ ] L1-B1 Choisir avec A : façade au contrat APJ **ou** adaptateur HTTP dédié (sans réécrire les règles métier)
- [ ] L1-B2 Vérifier la compatibilité (`GET /api/v1/apj/metadata` côté Commune)
- [ ] L1-B3 Préparer fixtures et appel frontend minimal
- [ ] L1-B4 Préparer config multi-backend et proxy (sans brancher les écrans)

🚩 **Gate P1**
- [ ] Contrat validé par un appel frontend minimal

### Lot 2 — Socle façade, sécurité, transport

**A — structure**
- [ ] L2-A1 Structure REST dédiée dans `arbiochem-war`, séparée des servlets historiques
- [ ] L2-A2 Routes (annotations ou `web.xml`) sans collision ni dépendance à un conteneur EJB
- [ ] L2-A3 Socle transactionnel (`Connection` partagée, commit/rollback)
- [ ] L2-A4 Pagination/tri bornés, listes blanches, requêtes prédéfinies ; jamais de classe, table, SQL ou méthode venant du HTTP
- [ ] L2-A5 Codes HTTP cohérents, aucune erreur transformée en succès ou corps vide
- [ ] L2-A6 Routes santé et version, sans configuration interne
- [ ] L2-A7 Adapter Ant/WAR/dépendances si nécessaire et documenter

**A — sécurité**
- [ ] L2-A8 Compte de service DB distinct de l’utilisateur
- [ ] L2-A9 SSO (OIDC recommandé) ou repli deux sessions ; vérifier l’adaptation requise sur Tomcat
- [ ] L2-A10 Identité signée si proxy/gateway ; journaliser l’utilisateur réel
- [ ] L2-A11 Permissions vérifiées côté serveur sur chaque ressource et action
- [ ] L2-A12 CSRF, cookies `Secure`/`HttpOnly`/`SameSite`, durée de session, HTTPS
- [ ] L2-A13 Limites de taille, validation des paramètres, logs sans secrets, réponses 401/403/expiration

**B — routage et client APJ**
- [ ] L2-B1 Proxy same-origin : `/api/v1` (Commune), `/api/arbiochem/v1`, règle placée avant `/api` (sinon CORS limité et documenté)
- [ ] L2-B2 URLs par environnement, sans secrets dans les bundles
- [ ] L2-B3 Configuration typée multi-API ou clients isolés (remplace l’`API_BASE_URL` unique)
- [ ] L2-B4 Adapter `ApjMetaService`, `ApjResourceService`, `ApjLookupService`, `ApjActionService`, routes maître/détail
- [ ] L2-B5 Métadonnées et caches séparés par backend, utilisateur, ressource ; purge au logout
- [ ] L2-B6 N’accepter que les endpoints configurés

**B — session**
- [ ] L2-B7 Login SSO, ou second login Arbiochem explicite ; aucun mot de passe stocké
- [ ] L2-B8 CSRF, cookies et jetons isolés entre domaines
- [ ] L2-B9 Définir et gérer expiration et logout (un domaine ou les deux)

🚩 **Gate P2**
- [ ] Santé/version répond ; 401/403 testés
- [ ] Appel authentifié de bout en bout via le proxy, routes Commune intactes

### Lot 3 — Lectures et lookups du pilote

**A**
- [ ] L3-A1 Lectures paginées et lookups produits, clients, magasins
- [ ] L3-A2 Tests : sérialisation, DTO, erreurs, autorisation ; rien de non déclaré exposé

**B**
- [ ] L3-B1 Ressources isolées (domaine `arbiochem`, groupe de navigation distinct)
- [ ] L3-B2 Brancher lectures et lookups
- [ ] L3-B3 Tests : routage, métadonnées (y compris invalides), séparation des caches

🚩 **Gate**
- [ ] Listes et recherches fonctionnent avec les droits appliqués

### Lot 4 — Vente

**A**
- [ ] L4-A1 Brouillon avec lignes, modification, relecture
- [ ] L4-A2 Validation serveur : quantités, prix, état, références, cohérence
- [ ] L4-A3 Appeler les workflows existants avec l’identité authentifiée ; préserver stock, caisse, paiements, compta
- [ ] L4-A4 Rollback total en cas d’erreur
- [ ] L4-A5 Annulation contrôlée et historique
- [ ] L4-A6 Tests d’intégration : détails, validation, stock, paiement, droits, références, double soumission, rollback

**B**
- [ ] L4-B1 Écrans bon de commande/vente en réutilisant les composants existants
- [ ] L4-B2 Fiche : lignes, totaux serveur, état, historique, actions
- [ ] L4-B3 Relire après chaque écriture ; aucun total ni succès simulé côté frontend
- [ ] L4-B4 Actions explicites (valider, annuler, payer) issues des métadonnées
- [ ] L4-B5 Pagination, filtres, erreurs par ligne, conflits, double soumission, indisponibilité
- [ ] L4-B6 Tests CRUD/actions/erreurs et test navigateur complet

🚩 **Gate P3 — recette vente**
- [ ] Critères d’acceptation vente satisfaits, aucune écriture partielle

### Lot 5 — Paiement, annulation, durcissement

**A**
- [ ] L5-A1 Finaliser paiement et annulation
- [ ] L5-A2 Vérifier qu’aucune table/classe/action non déclarée n’est accessible
- [ ] L5-A3 Non-régression des écrans historiques ; logs et corrélation

**B**
- [ ] L5-B1 Masquer les actions selon les capacités (le backend reste l’autorité)
- [ ] L5-B2 Erreurs et chargements séparés par domaine
- [ ] L5-B3 Thème, accessibilité, guards, responsive, liens directs/rafraîchissement
- [ ] L5-B4 Panne Arbiochem : Commune reste utilisable, aucun faux succès
- [ ] L5-B5 Tester SSO ou deux sessions, expiration, logout, CSRF, isolation

🚩 **Gate**
- [ ] Tests ci-dessus réussis

### Lot 6 — Achat (après recette vente)

**A**
- [ ] L6-A1 Fournisseurs, achats, détails : commande, réception, facture, stock, paiement, compta, avoir (workflows existants, transaction cohérente)
- [ ] L6-A2 Tests d’intégration achat de bout en bout

**B**
- [ ] L6-B1 Écrans fournisseur, achat, réception, facture
- [ ] L6-B2 Tests frontend et test navigateur achat

🚩 **Gate**
- [ ] Recette achat

### Lot 7 — Tests de contrat, déploiement, exploitation

**A**
- [ ] L7-A1 Compléter tests unitaires et d’intégration
- [ ] L7-A2 Déployer en intégration (config par environnement), recette utilisateurs, promotion
- [ ] L7-A3 Documenter configuration, proxy, comptes, certificats, journaux, métriques, rollback, support

**B**
- [ ] L7-B1 Tests de contrat des métadonnées, flux, erreurs, actions
- [ ] L7-B2 Valider depuis le navigateur, dans chaque environnement : proxy/CORS, cookies, routes, URLs

🚩 **Gate final**
- [ ] Critères ci-dessous vérifiés, recettes signées, rollback et support validés

## 3. Critères d’acceptation

- [ ] Ressources listées et recherchées via le contrat ; formulaires générés par les métadonnées
- [ ] Aucun accès en lecture ou écriture sans authentification et autorisation
- [ ] Une vente par API a les mêmes règles et effets que le workflow Arbiochem, sans duplication en base Commune
- [ ] Toute opération composée échoue explicitement, sans écriture partielle
- [ ] Tests contrat, backend et frontend réussis en intégration

## 4. Référence

```text
Frontend Angular Commune
        │ API REST / contrat APJ
        ▼
Façade REST dans arbiochem-war
        │ appels aux classes métier existantes
        ▼
arbiochem-ejb.jar ─── Base Oracle Arbiochem
```

**Principes :** Arbiochem reste propriétaire de la logique et des données. Le backend et la base Commune ne sont pas requis pour vente/achat. Aucune règle métier réécrite dans les servlets ou le frontend. Pas de SQL générique sur les tables de production.

**État connu, à confirmer**
- Modèles : [Vente.java](../../Archibiochem/arbiochem-ejb/src/java/vente/Vente.java), [FactureFournisseur.java](../../Archibiochem/arbiochem-ejb/src/java/faturefournisseur/FactureFournisseur.java), [DmdAchat.java](../../Archibiochem/arbiochem-ejb/src/java/faturefournisseur/DmdAchat.java)
- Cible : Tomcat 9, Java 8, [build-tomcat.xml](../../Archibiochem/build-tomcat.xml) (JAR embarqué dans le WAR). Le [build.xml](../../Archibiochem/build.xml) contient aussi une config WildFly, à ne pas utiliser.
- Pas de conteneur EJB supposé : `@Stateful` de `UserEJBBean` est commenté et une JSP fait `new UserEJBBean()`.
- [web.xml](../../Archibiochem/arbiochem-war/web/WEB-INF/web.xml) : servlets historiques, pas de façade REST vente/achat.
- [DeviseServlet.java](../../Archibiochem/arbiochem-war/src/java/servlet/DeviseServlet.java) renvoie du JSON avec Gson ; ne pas copier sa gestion d’erreurs.
- [UserEJB.java](../../Archibiochem/arbiochem-ejb/src/java/user/UserEJB.java) : création, mise à jour, validation, paiement ; usage réel et transactions à tracer.