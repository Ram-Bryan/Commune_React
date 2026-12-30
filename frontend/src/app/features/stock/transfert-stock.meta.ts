import { ResourceSurcharge } from '../../core/apj/models';
import { libelleBooleen } from '../commune/libelles-format';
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

export const transfertStockSurcharge: ResourceSurcharge = {
  name: 'transferts-stock',
  label: 'Transfert de stock',
  modifiableSi: ETAT_CREE_CONDITION,
  masterDetail: { minRows: 1 },
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'designation', label: 'Désignation', placeholder: 'Motif du transfert' },
    { name: 'daty', label: 'Date du transfert', format: formaterDate },
    {
      name: 'idmagasindepart',
      label: 'Magasin de départ',
      placeholder: 'Rechercher un magasin…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idmagasindepartlib' },
    },
    { name: 'idmagasindepartlib', label: 'Magasin de départ' },
    {
      name: 'idmagasinarrive',
      label: "Magasin d'arrivée",
      placeholder: 'Rechercher un magasin…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idmagasinarrivelib' },
    },
    { name: 'idmagasinarrivelib', label: "Magasin d'arrivée" },
    { name: 'idof', label: 'Ordre de fabrication lié' },
    { name: 'isvente', label: 'Transfert de vente', format: libelleBooleen },
    { name: 'montantquantite', label: 'Montant', format: formaterMontant },
    champEtatLib,
    champEtat,
  ],
  pages: {
    recherche: {
      title: 'Transferts de stock',
      criteria: [
        { name: 'daty', order: 1 },
        { name: 'idmagasindepart', order: 2 },
        { name: 'idmagasinarrive', order: 3 },
        { name: 'designation', order: 4 },
      ],
      columns: [
        { key: 'id', label: 'Transfert', sortable: true },
        {
          key: 'daty',
          label: 'Date',
          sortable: true,
          format: (row) => formaterDate(row['daty']) ?? '—',
        },
        { key: 'designation', label: 'Désignation' },
        { key: 'idmagasindepartlib', label: 'Départ' },
        { key: 'idmagasinarrivelib', label: 'Arrivée' },
        {
          key: 'montantquantite',
          label: 'Montant',
          align: 'right',
          format: (row) => formaterMontant(row['montantquantite']) ?? '—',
        },
        { key: 'etat', label: 'État', format: (row) => valeursEtat(row) ?? '—' },
      ],
      createHref: '/apj/transferts-stock/nouvelle',
      createLabel: 'Créer un transfert de stock',
    },
    consulte: {
      title: (transfert) =>
        `Transfert de stock ${transfert['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'designation', order: 2 },
        { name: 'idmagasindepartlib', label: 'Magasin de départ', order: 3 },
        { name: 'idmagasinarrivelib', label: "Magasin d'arrivée", order: 4 },
        { name: 'daty', order: 5 },
        { name: 'idof', order: 6 },
        { name: 'isvente', order: 7 },
        { name: 'montantquantite', order: 8 },
        { name: 'etatlib', label: 'État', order: 9 },
      ],
      returnHref: '/apj/transferts-stock',
      actions: actionsDocument({
        annulationMetier: true,
        libelleValider: 'Valider le transfert',
        libelleAnnuler: 'Annuler le transfert',
        confirmationValider: 'Valider ce transfert de stock ?',
        confirmationAnnuler: 'Annuler ce transfert de stock et générer le transfert inverse ?',
        confirmationSupprimer: 'Supprimer définitivement ce transfert de stock ?',
      }),
    },
    insertMultiple: {
      title: 'Nouveau transfert de stock',
      editTitle: 'Modifier le transfert de stock',
      detailTitle: 'Articles transférés',
      submitLabel: 'Enregistrer le transfert',
      parentForm: {
        fields: [
          { name: 'daty', order: 1 },
          { name: 'idmagasindepart', order: 2 },
          { name: 'idmagasinarrive', order: 3 },
          { name: 'designation', order: 4 },
          { name: 'idof', order: 5 },
          { name: 'isvente', order: 6 },
        ],
      },
      detailFields: [
        { name: 'id', visible: false, submit: false },
        { name: 'idproduit', order: 1 },
        { name: 'quantite', order: 2 },
        { name: 'pu', order: 3 },
        { name: 'idsource', order: 4 },
        { name: 'remarque', order: 5 },
      ],
    },
  },
};

export const transfertStockLigneSurcharge: ResourceSurcharge = {
  name: 'transfert-stock-lignes',
  label: 'Ligne de transfert de stock',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'idtransfertstock', label: 'Transfert' },
    {
      name: 'idproduit',
      label: 'Produit',
      placeholder: 'Rechercher un produit…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idproduitlib' },
    },
    { name: 'idproduitlib', label: 'Produit' },
    {
      name: 'quantite',
      label: 'Quantité',
      format: formaterNombre,
      validations: [
        { type: 'min', valeur: 0.00001, message: 'La quantité doit être positive.' },
      ],
    },
    {
      name: 'pu',
      label: 'Prix unitaire',
      format: formaterMontant,
      validations: [
        { type: 'min', valeur: 0, message: 'Le prix unitaire doit être positif ou nul.' },
      ],
    },
    {
      name: 'idsource',
      label: 'Lot source',
      placeholder: 'Rechercher un lot disponible…',
      helpText: 'Requis selon le type de stock du produit.',
      lookup: {
        minChars: 2,
        limit: 20,
        contextFields: { idproduit: 'idproduit', idmagasin: 'idmagasindepart' },
      },
    },
    { name: 'remarque', label: 'Remarque' },
    { name: 'unite', label: 'Unité' },
    { name: 'montant', label: 'Montant', format: formaterMontant },
  ],
};
