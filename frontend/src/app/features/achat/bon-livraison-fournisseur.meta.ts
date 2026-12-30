import { ResourceSurcharge } from '../../core/apj/models';
import {
  ETAT_CREE_CONDITION,
  actionsDocument,
  champEtat,
  champEtatLib,
  formaterDate,
  formaterMontant,
  formaterNombre,
  valeursEtat,
} from '../achat-vente/commun';

export const bonLivraisonFournisseurSurcharge: ResourceSurcharge = {
  name: 'bons-livraison-fournisseur',
  label: 'Bon de livraison fournisseur',
  modifiableSi: ETAT_CREE_CONDITION,
  masterDetail: { minRows: 1 },
  fields: [
    { name: 'id', label: 'Identifiant' },
    {
      name: 'idbc',
      label: 'Bon de commande fournisseur',
      placeholder: 'Rechercher un bon de commande…',
      lookup: { minChars: 2, limit: 20 },
    },
    { name: 'daty', label: 'Date de livraison', format: formaterDate },
    {
      name: 'idfournisseur',
      label: 'Fournisseur',
      placeholder: 'Rechercher un fournisseur…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idfournisseurlib' },
    },
    { name: 'idfournisseurlib', label: 'Fournisseur' },
    {
      name: 'magasin',
      label: 'Magasin',
      placeholder: 'Rechercher un magasin…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'magasinlib' },
    },
    { name: 'magasinlib', label: 'Magasin' },
    {
      name: 'idfacturefournisseur',
      label: 'Facture fournisseur',
      lookup: { minChars: 2, limit: 20 },
    },
    { name: 'remarque', label: 'Remarque', type: 'textarea' },
    champEtatLib,
    champEtat,
  ],
  pages: {
    recherche: {
      title: 'Bons de livraison fournisseur',
      criteria: [
        { name: 'daty', order: 1 },
        { name: 'idfournisseur', order: 2 },
        { name: 'magasin', order: 3 },
      ],
      columns: [
        { key: 'id', label: 'Livraison', sortable: true },
        {
          key: 'daty',
          label: 'Date',
          sortable: true,
          format: (row) => formaterDate(row['daty']) ?? '—',
        },
        { key: 'idbc', label: 'Bon de commande' },
        { key: 'idfournisseurlib', label: 'Fournisseur' },
        { key: 'magasinlib', label: 'Magasin' },
        { key: 'etat', label: 'État', format: (row) => valeursEtat(row) ?? '—' },
      ],
      createHref: '/apj/bons-livraison-fournisseur/nouvelle',
      createLabel: 'Créer un bon de livraison fournisseur',
    },
    consulte: {
      title: (livraison) => `Bon de livraison fournisseur ${livraison['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'idbc', label: 'Bon de commande fournisseur', order: 2 },
        { name: 'daty', order: 3 },
        { name: 'idfournisseurlib', label: 'Fournisseur', order: 4 },
        { name: 'magasinlib', label: 'Magasin', order: 5 },
        { name: 'idfacturefournisseur', label: 'Facture fournisseur', order: 6 },
        { name: 'remarque', order: 7 },
        { name: 'etatlib', label: 'État', order: 8 },
      ],
      returnHref: '/apj/bons-livraison-fournisseur',
      actions: actionsDocument({
        annulationMetier: true,
        libelleValider: 'Valider la livraison',
        libelleAnnuler: 'Annuler la livraison',
        confirmationValider: 'Valider cette livraison fournisseur et entrer le stock ?',
        confirmationAnnuler: 'Annuler cette livraison fournisseur et son mouvement de stock ?',
        confirmationSupprimer: 'Supprimer définitivement cette livraison fournisseur ?',
      }),
    },
    insertMultiple: {
      title: 'Nouveau bon de livraison fournisseur',
      editTitle: 'Modifier le bon de livraison fournisseur',
      detailTitle: 'Articles livrés',
      submitLabel: 'Enregistrer la livraison',
      parentForm: {
        fields: [
          { name: 'idbc', order: 1 },
          { name: 'daty', order: 2 },
          { name: 'idfournisseur', order: 3 },
          { name: 'magasin', order: 4 },
          { name: 'idfacturefournisseur', order: 5 },
          { name: 'remarque', order: 6 },
        ],
      },
      detailFields: [
        { name: 'id', visible: false, submit: false },
        { name: 'idbc_fille', order: 1 },
        { name: 'produit', order: 2 },
        { name: 'quantite', order: 3 },
        { name: 'pu', order: 4 },
        { name: 'tauxdechange', order: 5 },
        { name: 'unite', order: 6 },
        { name: 'designation', order: 7 },
      ],
    },
  },
};

export const bonLivraisonFournisseurLigneSurcharge: ResourceSurcharge = {
  name: 'bon-livraison-fournisseur-lignes',
  label: 'Ligne de bon de livraison fournisseur',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'numbl', label: 'Bon de livraison' },
    {
      name: 'idbc_fille',
      label: 'Ligne du bon de commande',
      placeholder: 'Rechercher une ligne de bon de commande…',
      lookup: { minChars: 2, limit: 20 },
    },
    {
      name: 'produit',
      label: 'Produit',
      placeholder: 'Rechercher un produit…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'produitlib' },
    },
    { name: 'produitlib', label: 'Produit' },
    {
      name: 'quantite',
      label: 'Quantité livrée',
      validations: [
        { type: 'min', valeur: 0.00001, message: 'La quantité doit être positive.' },
      ],
    },
    {
      name: 'pu',
      label: 'Prix unitaire',
      format: formaterMontant,
      validations: [{ type: 'min', valeur: 0, message: 'Le prix unitaire doit être positif ou nul.' }],
    },
    {
      name: 'tauxdechange',
      label: 'Taux de change',
      format: formaterNombre,
      validations: [{ type: 'min', valeur: 0, message: 'Le taux de change doit être positif ou nul.' }],
    },
    {
      name: 'unite',
      label: 'Unité',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'unitelib' },
    },
    { name: 'unitelib', label: 'Unité' },
    { name: 'designation', label: 'Désignation' },
    { name: 'montant', label: 'Montant', format: formaterMontant },
  ],
};
