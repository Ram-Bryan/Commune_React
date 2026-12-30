import { ResourceSurcharge } from '../../core/apj/models';
import {
  champEtat,
  champEtatLib,
  formaterDate,
  formaterMontant,
  formaterNombre,
  valeursEtat,
} from '../achat-vente/commun';

export const stockEngageSurcharge: ResourceSurcharge = {
  name: 'stock-engage',
  label: 'Stock engagé',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'designation', label: 'Désignation' },
    { name: 'daty', label: 'Date', format: formaterDate },
    {
      name: 'idmagasin',
      label: 'Magasin',
      placeholder: 'Rechercher un magasin…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idmagasinlib' },
    },
    { name: 'idmagasinlib', label: 'Magasin' },
    {
      name: 'idvente',
      label: 'Vente liée',
      placeholder: 'Rechercher une vente…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idventelib' },
    },
    { name: 'idventelib', label: 'Vente liée' },
    { name: 'idtransfert', label: 'Transfert lié' },
    {
      name: 'idtypemvstock',
      label: 'Type de mouvement',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idtypemvstocklib' },
    },
    { name: 'idtypemvstocklib', label: 'Type de mouvement' },
    { name: 'idobjet', label: 'Objet lié (identifiant)' },
    champEtatLib,
    champEtat,
  ],
  pages: {
    recherche: {
      title: 'Stock engagé',
      criteria: [
        { name: 'daty', order: 1 },
        { name: 'idmagasin', order: 2 },
        { name: 'idvente', order: 3 },
        { name: 'idtypemvstock', order: 4 },
        { name: 'designation', order: 5 },
      ],
      columns: [
        { key: 'id', label: 'Engagement', sortable: true },
        {
          key: 'daty',
          label: 'Date',
          sortable: true,
          format: (row) => formaterDate(row['daty']) ?? '—',
        },
        { key: 'designation', label: 'Désignation' },
        { key: 'idmagasinlib', label: 'Magasin' },
        { key: 'idventelib', label: 'Vente' },
        { key: 'idtypemvstocklib', label: 'Type' },
        { key: 'etat', label: 'État', format: (row) => valeursEtat(row) ?? '—' },
      ],
    },
    consulte: {
      title: (engagement) =>
        `Engagement de stock ${engagement['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'designation', order: 2 },
        { name: 'daty', order: 3 },
        { name: 'idmagasinlib', label: 'Magasin', order: 4 },
        { name: 'idventelib', label: 'Vente liée', order: 5 },
        { name: 'idtransfert', label: 'Transfert lié', order: 6 },
        { name: 'idtypemvstocklib', label: 'Type de mouvement', order: 7 },
        { name: 'idobjet', order: 8 },
        { name: 'etatlib', label: 'État', order: 9 },
      ],
      returnHref: '/apj/stock-engage',
    },
  },
};

export const stockEngageLigneSurcharge: ResourceSurcharge = {
  name: 'stock-engage-lignes',
  label: 'Ligne de stock engagé',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'idmvtstock', label: 'Mouvement' },
    { name: 'idproduit', label: 'Produit' },
    { name: 'idproduitlib', label: 'Produit' },
    { name: 'designation', label: 'Désignation' },
    { name: 'entree', label: 'Entrée', format: formaterNombre },
    { name: 'sortie', label: 'Sortie', format: formaterNombre },
    { name: 'reste', label: 'Reste', format: formaterNombre },
    { name: 'pu', label: 'Prix unitaire', format: formaterMontant },
    { name: 'mvtsrc', label: 'Lot source' },
    { name: 'idunite', label: 'Unité' },
    { name: 'idunitelib', label: 'Unité' },
  ],
};
