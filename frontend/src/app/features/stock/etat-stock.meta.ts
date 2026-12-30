import type { ChampSurcharge, Colonne, ResourceSurcharge } from '../../core/apj/models';
import { formaterDate, formaterMontant, formaterNombre } from '../achat-vente/commun';

const champsBase: readonly ChampSurcharge[] = [
  { name: 'id', label: 'Identifiant' },
  {
    name: 'idproduit',
    label: 'Produit',
    placeholder: 'Rechercher un produit…',
    lookup: { minChars: 2, limit: 20, initialLabelField: 'idproduitlib' },
  },
  { name: 'idproduitlib', label: 'Produit' },
  {
    name: 'categorieingredient',
    label: 'Catégorie',
    lookup: { minChars: 2, limit: 20 },
  },
  { name: 'idtypeproduitlib', label: 'Type de produit' },
  {
    name: 'idmagasin',
    label: 'Magasin',
    placeholder: 'Rechercher un magasin…',
    lookup: { minChars: 2, limit: 20, initialLabelField: 'idmagasinlib' },
  },
  { name: 'idmagasinlib', label: 'Magasin' },
  {
    name: 'unite',
    label: 'Unité',
    lookup: { minChars: 2, limit: 20, initialLabelField: 'idunitelib' },
  },
  { name: 'idunitelib', label: 'Unité' },
  { name: 'entree', label: 'Entrée', format: formaterNombre },
  { name: 'sortie', label: 'Sortie', format: formaterNombre },
  { name: 'reste', label: 'Reste', format: formaterNombre },
  { name: 'quantite', label: 'Quantité', format: formaterNombre },
  { name: 'pu', label: 'Prix unitaire', format: formaterMontant },
  { name: 'montantreste', label: 'Valeur du reste', format: formaterMontant },
];

const champsTypeStock: ChampSurcharge = {
  name: 'typestock',
  label: 'Type de stock',
  lookup: { minChars: 2, limit: 20 },
};

const champsEntree: readonly ChampSurcharge[] = [
  { name: 'daty', label: 'Date', format: formaterDate },
  {
    name: 'idfournisseur',
    label: 'Fournisseur',
    lookup: { minChars: 2, limit: 20, initialLabelField: 'idfournisseurlib' },
  },
  { name: 'idfournisseurlib', label: 'Fournisseur' },
  { name: 'dateachat', label: "Date d'achat", format: formaterDate },
  { name: 'montantentree', label: 'Montant entrée', format: formaterMontant },
  { name: 'montantsortie', label: 'Montant sortie', format: formaterMontant },
];

const colonnesBase: readonly Colonne[] = [
  { key: 'idproduitlib', label: 'Produit', sortable: true },
  { key: 'idmagasinlib', label: 'Magasin' },
  { key: 'idunitelib', label: 'Unité' },
  { key: 'entree', label: 'Entrée', align: 'right', format: (row) => formaterNombre(row['entree']) ?? '—' },
  { key: 'sortie', label: 'Sortie', align: 'right', format: (row) => formaterNombre(row['sortie']) ?? '—' },
  { key: 'reste', label: 'Reste', sortable: true, align: 'right', format: (row) => formaterNombre(row['reste']) ?? '—' },
  { key: 'quantite', label: 'Quantité', align: 'right', format: (row) => formaterNombre(row['quantite']) ?? '—' },
  { key: 'pu', label: 'Prix unitaire', align: 'right', format: (row) => formaterMontant(row['pu']) ?? '—' },
  {
    key: 'montantreste',
    label: 'Valeur du reste',
    sortable: true,
    align: 'right',
    format: (row) => formaterMontant(row['montantreste']) ?? '—',
  },
];

const colonnesEntree: readonly Colonne[] = [
  {
    key: 'daty',
    label: 'Date',
    sortable: true,
    format: (row) => formaterDate(row['daty']) ?? '—',
  },
  { key: 'idfournisseurlib', label: 'Fournisseur' },
  {
    key: 'dateachat',
    label: 'Date d’achat',
    format: (row) => formaterDate(row['dateachat']) ?? '—',
  },
  {
    key: 'montantentree',
    label: 'Montant entrée',
    align: 'right',
    format: (row) => formaterMontant(row['montantentree']) ?? '—',
  },
  {
    key: 'montantsortie',
    label: 'Montant sortie',
    align: 'right',
    format: (row) => formaterMontant(row['montantsortie']) ?? '—',
  },
];

function surchargeEtatStock(options: {
  name: string;
  label: string;
  titre: string;
  typeStock: boolean;
  parEntree: boolean;
}): ResourceSurcharge {
  const champs: ChampSurcharge[] = [
    ...champsBase,
    ...(options.typeStock ? [champsTypeStock] : []),
    ...(options.parEntree ? champsEntree : []),
  ];
  const criteria = [
    { name: 'idproduit', order: 1 },
    { name: 'idmagasin', order: 2 },
    ...(options.typeStock ? [{ name: 'typestock', order: 3 }] : []),
    ...(options.parEntree
      ? [
          { name: 'daty', order: 3 },
          { name: 'idfournisseur', order: 4 },
        ]
      : []),
  ];
  const colonnes = options.parEntree
    ? [...colonnesEntree, ...colonnesBase]
    : [...colonnesBase];
  const champsFiche = [
    { name: 'idproduitlib', label: 'Produit', order: 1 },
    { name: 'idmagasinlib', label: 'Magasin', order: 2 },
    { name: 'idtypeproduitlib', label: 'Type de produit', order: 3 },
    { name: 'idunitelib', label: 'Unité', order: 4 },
    ...(options.typeStock ? [{ name: 'typestock', order: 5 }] : []),
    { name: 'entree', order: 6 },
    { name: 'sortie', order: 7 },
    { name: 'reste', order: 8 },
    { name: 'quantite', order: 9 },
    { name: 'pu', order: 10 },
    { name: 'montantreste', order: 11 },
    ...(options.parEntree
      ? [
          { name: 'daty', order: 12 },
          { name: 'idfournisseurlib', label: 'Fournisseur', order: 13 },
          { name: 'dateachat', order: 14 },
          { name: 'montantentree', order: 15 },
          { name: 'montantsortie', order: 16 },
        ]
      : []),
  ];
  return {
    name: options.name,
    label: options.label,
    fields: champs,
    pages: {
      recherche: {
        title: options.titre,
        criteria,
        columns: colonnes,
      },
      consulte: {
        title: (row) =>
          `${options.label} ${row['idproduitlib'] ?? row['id'] ?? ''}`.trim(),
        fields: champsFiche,
        returnHref: `/apj/${options.name}`,
      },
    },
  };
}

export const etatStockSurcharge = surchargeEtatStock({
  name: 'etat-stock',
  label: 'État du stock',
  titre: 'État du stock',
  typeStock: true,
  parEntree: false,
});

export const etatStockEngageSurcharge = surchargeEtatStock({
  name: 'etat-stock-engage',
  label: 'Stock engagé (état)',
  titre: 'État du stock engagé',
  typeStock: true,
  parEntree: false,
});

export const etatStockAvecEngagementSurcharge = surchargeEtatStock({
  name: 'etat-stock-avec-engagement',
  label: 'Stock avec engagement',
  titre: 'État du stock avec engagement',
  typeStock: true,
  parEntree: false,
});

export const etatStockParEntreeStandardSurcharge = surchargeEtatStock({
  name: 'etat-stock-par-entree-standard',
  label: 'Stock par entrée (standard)',
  titre: 'État du stock par entrée standard',
  typeStock: true,
  parEntree: false,
});

export const etatStockParEntreeSurcharge = surchargeEtatStock({
  name: 'etat-stock-par-entree',
  label: 'Stock par entrée',
  titre: 'État du stock par entrée',
  typeStock: false,
  parEntree: true,
});

export const etatStockParEntreeFournisseurSurcharge = surchargeEtatStock({
  name: 'etat-stock-par-entree-fournisseur',
  label: 'Stock par entrée (fournisseur)',
  titre: 'État du stock par entrée fournisseur',
  typeStock: false,
  parEntree: true,
});

export const etatStockSurcharges: readonly ResourceSurcharge[] = [
  etatStockSurcharge,
  etatStockEngageSurcharge,
  etatStockAvecEngagementSurcharge,
  etatStockParEntreeStandardSurcharge,
  etatStockParEntreeSurcharge,
  etatStockParEntreeFournisseurSurcharge,
];
