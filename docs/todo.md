TOTAL: 15h
Jour 1: 7h30
Jour 2: 7h30

# Test (2h)
## Acte (1h30)
- OK creation de fokontany, logement, commune
- creation d'acte:
    - mariage: 
        - OK verifier entre 2 personne.
        - OK on marie 2 personnes, on veut marier l'autre --> erreur encore marie
        - verifier changement de logement (residence + mariage)

    - (OK si on part du demenagement) residence:
        - regarder si:
            - nouveau logement a la personne
            - ancien logement n'a plus la personne
            - mettre en null la date du nouveau logement
        - personne 1 rempli --> sa famille est rempli par defaut (pere, mere, freres et soeur) (FACULTATIF)
    
    - OK demenagement:
        - OK meme test que residence 

    - OK divorce:
        - OK verifier entre 2 personne qui ne sont pas marie
        - OK verifie entre 2 personnes qui sont marie
        - personne 1 remplie -> personne 2 rempli par defaut (marie) (FACULTATIF)
    
    - OK Legaliser un acte et certifier un acte

    - OK CIN: un enfant de 10 ans ne peux pas avoir de CIN

    - Scenario d'argent:
        - OK creer un acte de residence le 10/10/2028
        - OK ne pas valider
        - OK dashboard a 0 entre 10/09/2028 a 10/12/2028 
        - OK valider
        - OK dashoabrd a 2000 entre 10/09/2028 a 10/12/2028 
        - OK legaliser la residence le 10/10/2028 et valider
        - OK dashabord a 5000
        - OK creer un CIN le 10/08/2028 et valider
        - OK dashboard a 15000

            - creer un acte de naissance meme personne le 10/08/2028 et valider
            - dahsabord entre 9 a 12 a 2000
            - dahsboard entre 8 a 12 a 7000
            - creation d'un nouveau type d'acte avec tarif de 1000 pour le 8/10/2028 a valider
            - dashboard a 8000

## Achat/Vente/Stock (30min)
- faire un achat de plusieurs choses. Voir dashabord. Valeur de stocks doivent augemente. Regarder le stock du produit
- faire une vente de plusieurs choses. Voir dashaboard. Valeur de stocks doit baisser. Regarder le stock du produit

# Coder et Apprendre (9h)
- creer un CRUD simple de:
    - ClassMAPTable: Animal (id, nom, date de naissance): (2h)
        - OBJECTIF: comprendre l'utilisation des annotations
        - sans surcharge frontend d'abord
        - setVisible des champs du formulaire de recherche et des colonnes de la liste
        - changer des libelle
        - changer des couleurs
        - rajouter un bouton qui va vers le dashboard
    - ClassEtat: Paie (id, id_personne, salaire, etat, iduser): (2h)
        - Sans surcharge d'abord
        - comprendre le LOOKUP et jouer avec les css
        - si valider, colorier la ligne en bleu
        - si salaire > 1000, colorier la ligne en vert
        - changer le id_personne en dropdownlist et non autocomplete
        - rajouter un bouton AJOUTER qui appelle /ajouter et qui ajoute 1000 a tous les 
    - ClasseMere et ClasseFille: (3h)
        - ProduitCommande (id, nom, pu)
        - Commande (id, date, id_personne, etat, iduser)
        - CommandeLigne (id, id_mere, id_produit, quantite, etat, iduser)
            - CRUD de Commande:
                - Sans surcharge d'abord
                - formulaire ajout: on a un tableau pour rajouter les lignes fille
                - avoir une colonne Total: boucle les commaadeligne et faire produit*quantite en somme

    - Rajouter une page PageTest.ts (2h)
        - faire une liste SEULEMENT des Paie
        - Rajouter un bouton "+1000":
            - dynamiquemnt Ajax call routes /ajouter
            - Ajoute +1000 au a toutes les fiches de paie
            - Dynamquement on voit les tableau s'update
        - Rajouter un fomulaire:
            - input number ajout
            - confirm --> appelle /ajouter?q=ajout (parametre)
            - ajoute le nombre donner au salaire
            - Backend  vairable ajoute ne doit pas etre negatif sinon renvoie erreur
            - Rien n'est dynamique. La page se rafraichit apres l'appel.
        - Rajouter un bouton voir liste des paie complet: va vers la page de liste de paie CRUD au complet
    
    - Demander des aleas

# Apprendre le Framework Et Projet (2h)
- ou se trouve les creation CRUDs des pages
- ou se trouve la creation des routes
- ou se trouve les fichiers essentiels backend et leur roles 
- comprendre le foncitonnement de la page de Saisie de Acte

# Question (2h)
- pourquoi tout est en autocomplete et non en dropdownlist
- est ce que on a l'historique des personnes y resident ? 
- est ce que un acte de residence signifie que la personne a change
- les communes doivent etre remplis par defaut par la personne 1 rempli ?
- sur les tableau des  listes CRUDs on pourrait trier par colonnes comme l'APJ java.

# Remarques, Question, Probleme, Changement
Ce sont les tests que j ai fait. Tout a ete fait a travers l'interface GUI sauf si dit le contraire.

Tag Remarques: Ce que j ai oberve
Tag Question: Les questions auqels il faut repondres
Tag Changement: Les changements qu il faut faire pour le code
Tag Probleme: Les problemes rencontre

## Global creation type acte: 
- CHANGEMENT la commune doit etre prerempli par defaut par la personne 1 concerne qu on choisi, peu importe le type d'acte
- CHANGEMENT les validations de creation d'acte doit se faire lors de la creation et non lorsqu on clique sur le bouton VALIDER pour confirmer l'etat 
- CHANGEMENT: pour n'importe quel interface d'insertion de produit (achat, vente, stock,...): le prix unitaire ne s ecrit pas mais il se deduit. Donc quand on choisi le produit, les autres colonnes sont prerempli dynamquement. De meme pour la quanditte en stock
- CHANGEMENT: possibilite de creation de clients, produits et fournisseurs 
- QUESTIONS: on n est pas en API REST dans toutes l'application ? Alors pk il y a des endpoints avec url comme ca: actions/save-with-details. Par exemple pour la creation de vente. 

## Probleme Acte mariage:
Tout a ete fait sur l interface:
- j ai creer 2 nouvelle commune avec leur propres fokontany et logement
- j ai creer 2 nouvelle Personne qui reside respectivement dans ces 2 commune AVEC LEUR LOGEMENT
- je veux marier les 2 personnes: il donne une erreur: Erreur de validation — global : Le champ idlogement est obligatoire pour ce type d'acte.

J ai essaye les donnes qui existe actuellement en legacy dans la base:
- Acte de mariage de Odette et Paul le 01/01/2015, Commune Ivandry. Ca a donne la meme erruer. Jai reessaye avec la date de 02/01/2027 ca a donne la meme erreur. J ai inverser Ivandry en Analamahitsy et ca donne la meme erreur.
- J ai essaye sur plusieurs personne aussi mais ca ne marche pas.

Hypothese: 
- Erreur cause par la date de l'acte et la date de residence du logement ?

## Confusion creation de residence:
- CHANGEMENT ET QUESTION est ce que nouvelle residence = nouveau demenagement. Par flexibiite, oui. Behaior actuel: je creer une nouvelle residence, il revoie erreur: Erreur de validation — datefin : La personne possède déjà une résidence actuelle.
- REMARQUES J ai skip les tests de residences, on passe au demenagement

## Demenagement:
- QUESTION c'est la commune ou reside la personne actuellemt qui doit etre remplli ou c est la commune ou il va demenager (Peut etre la commune actuelle).  Behavior actuel: c'est la commune ou la personne reside ACTUELLEMNT qui delivre. ? 

## Legalisation et Certification:
- CHANGEMENT Dans la fiche de l'acte, on a 2 bouton: legaliser et certifier, ca legalise/certifie et valide automatiquement.
- QUESTION pour lesgaliasation et certification, comment ne pas les affiche dans la liste des actes car ce ne sont pas des actes mais des actions.

## Confusion creation d acte de naissance
- REMARQUE ET QUESTION: J ai change la residence de qq le 09/10/2026. J ai creer un certificat de naissance le 08/10/2026. j ai eu l erreur: Erreur de validation — global : La résidence initiale commence après la date de naissance.
Je pensai que ct une erreur du au date. Mais enft, j ai remarque que les dates dans toutes cette apps etait en MOIS/JOUR/ANNEE. C'est possible de tout changer (tout input date) ne JOUR/MOIS/ANNEE, ou c est trop de refractorisation ? Mais il faut quand meme investiguer cette erreur si ce n est pas la cause  Quelle est la cause de cette erreur. J ai compris enft que ca doit etre la residence initiale mais enft j ai toujours la meme erruer: Erreur de validation — global : La résidence initiale commence après la date de naissance. Il faut ecrire un autre scenario de test. OU mettre dans les paramettre de prefernece un switch qui permete de swithc l input date format

## Workflow de creation d'achat:
- QUESTION: comment creer un achat, quels page ensuite quels pages ?
- PROBLEME: J ai essaye de valider une demande d'achat creer et ca a donnee: Erreur HTTP 500 — Http failure response for http://localhost:4200/api/v1/apj/demandes-achat/DMD001660/actions/valider: 500 Internal Server Error
- REMARQUE: j ai SKIP les test d'achats, on passe au ventes

## Vente:
- lors de creation de vente: Erreur HTTP 500 — Http failure response for http://localhost:4200/api/v1/apj/ventes/actions/save-with-details: 500 Internal Server Error