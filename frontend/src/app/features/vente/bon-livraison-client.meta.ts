import { ResourceSurcharge } from '../../core/apj/models';
import {
  ETAT_CREE_CONDITION,
  actionsDocument,
  champEtat,
  formaterDate,
  formaterNombre,
  valeursEtat,
} from '../achat-vente/commun';

export const bonLivraisonClientSurcharge: ResourceSurcharge = {
  name: 'bons-livraison-client',
  label: 'Bon de livraison client',
  modifiableSi: ETAT_CREE_CONDITION,
  masterDetail: { minRows: 1 },
  fields: [
    { name: 'id', label: 'Identifiant' },
    {
      name: 'idvente',
      label: 'Vente à livrer',
      placeholder: 'Rechercher une vente validée…',
      lookup: {
        minChars: 2,
        limit: 20,
        copyValues: { magasin: 'idmagasin', idclient: 'idclient' },
      },
    },
    { name: 'daty', label: 'Date de livraison', format: formaterDate },
    {
      name: 'magasin',
      label: 'Magasin',
      helpText: 'Repris automatiquement de la vente.',
    },
    { name: 'idclient', label: 'Client' },
    { name: 'description', label: 'Description' },
    { name: 'vehicule', label: 'Véhicule' },
    { name: 'chauffeur', label: 'Chauffeur' },
    { name: 'remarque', label: 'Remarque', type: 'textarea' },
    champEtat,
  ],
  pages: {
    recherche: {
      title: 'Livraisons clients',
      criteria: [{ name: 'daty', order: 1 }],
      columns: [
        { key: 'id', label: 'Bon', sortable: true },
        {
          key: 'daty',
          label: 'Date',
          format: (row) => formaterDate(row['daty']) ?? '—',
        },
        { key: 'idvente', label: 'Vente' },
        { key: 'magasin', label: 'Magasin' },
        { key: 'etat', label: 'État', format: (row) => valeursEtat(row) ?? '—' },
      ],
      createHref: '/apj/bons-livraison-client/nouvelle',
      createLabel: 'Créer une livraison',
    },
    consulte: {
      title: (livraison) => `Bon de livraison ${livraison['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'idvente', label: 'Vente', order: 2 },
        { name: 'daty', label: 'Date de livraison', order: 3 },
        { name: 'magasin', label: 'Magasin', order: 4 },
        { name: 'idclient', label: 'Client', order: 5 },
        { name: 'description', order: 6 },
        { name: 'vehicule', order: 7 },
        { name: 'chauffeur', order: 8 },
        { name: 'remarque', order: 9 },
        { name: 'etat', label: 'État', order: 10 },
      ],
      returnHref: '/apj/bons-livraison-client',
      actions: actionsDocument({
        annulationMetier: true,
        libelleValider: 'Valider la livraison',
        libelleAnnuler: 'Annuler la livraison',
        confirmationValider: 'Valider cette livraison et sortir le stock ?',
        confirmationAnnuler: 'Annuler cette livraison et son mouvement de stock ?',
        confirmationSupprimer: 'Supprimer définitivement cette livraison ?',
      }),
    },
    insertMultiple: {
      title: 'Nouvelle livraison client',
      editTitle: 'Modifier la livraison client',
      detailTitle: 'Articles à livrer',
      submitLabel: 'Enregistrer le bon',
      parentForm: {
        fields: [
          { name: 'idvente', order: 1 },
          { name: 'daty', order: 2 },
          { name: 'magasin', order: 3, readonly: true },
          { name: 'idclient', visible: false },
          { name: 'description', order: 4 },
          { name: 'vehicule', order: 5 },
          { name: 'chauffeur', order: 6 },
          { name: 'remarque', order: 7 },
        ],
      },
      detailFields: [
        { name: 'id', visible: false, submit: false },
        {
          name: 'idventedetail',
          label: 'Article de la vente',
          order: 1,
        },
        { name: 'produit', visible: false },
        { name: 'quantite', label: 'Quantité à livrer', order: 2 },
        {
          name: 'mvtsrc',
          label: 'Lot source',
          order: 3,
        },
        { name: 'unite', visible: false },
      ],
    },
  },
};

export const bonLivraisonClientLigneSurcharge: ResourceSurcharge = {
  name: 'bon-livraison-client-lignes',
  label: 'Ligne de livraison',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'numbl', label: 'Bon de livraison' },
    {
      name: 'idventedetail',
      label: 'Article de la vente',
      placeholder: 'Rechercher un produit ou une référence…',
      lookup: {
        minChars: 2,
        limit: 20,
        contextFields: { idvente: 'idvente' },
        copyValues: { produit: 'idproduit', quantite: 'qte', unite: 'unite' },
      },
    },
    {
      name: 'produit',
      label: 'Produit',
    },
    {
      name: 'quantite',
      label: 'Quantité à livrer',
      format: formaterNombre,
      helpText: 'Préremplie avec le reste à livrer ; vous pouvez la réduire.',
      validations: [
        { type: 'min', valeur: 0.00001, message: 'La quantité doit être positive.' },
      ],
    },
    {
      name: 'mvtsrc',
      label: 'Lot source',
      placeholder: 'Rechercher un lot disponible…',
      helpText: 'Obligatoire pour les produits gérés par lot.',
      lookup: {
        minChars: 2,
        limit: 20,
        contextFields: { idproduit: 'produit', idmagasin: 'magasin' },
      },
    },
    { name: 'unite', label: 'Unité' },
    { name: 'idbc_fille', label: 'Ligne de bon de commande client' },
  ],
};
