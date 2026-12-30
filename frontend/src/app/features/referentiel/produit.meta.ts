import { ResourceSurcharge } from '../../core/apj/models';
import { libelleBooleen } from '../commune/libelles-format';
import { formaterMontant, formaterNombre } from '../achat-vente/commun';

export const produitSurcharge: ResourceSurcharge = {
  name: 'produits',
  label: 'Produit',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'libelle', label: 'Libellé' },
    {
      name: 'unite',
      label: 'Unité',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'unitelib' },
    },
    { name: 'unitelib', label: 'Unité' },
    {
      name: 'typestock',
      label: 'Type de stock',
      lookup: { minChars: 2, limit: 20 },
    },
    { name: 'seuil', label: "Seuil d'alerte", format: formaterNombre },
    {
      name: 'quantiteparpack',
      label: 'Quantité par pack',
      format: formaterNombre,
    },
    { name: 'pu', label: 'Prix unitaire', format: formaterMontant },
    { name: 'pv', label: 'Prix de vente', format: formaterMontant },
    { name: 'tva', label: 'TVA', format: formaterNombre },
    { name: 'actif', label: 'Actif', format: libelleBooleen },
    { name: 'isachat', label: 'Achat', format: libelleBooleen },
    {
      name: 'idfournisseur',
      label: 'Fournisseur',
      lookup: { minChars: 2, limit: 20 },
    },
  ],
  pages: {
    recherche: {
      title: 'Produits',
      criteria: [{ name: 'libelle', order: 1 }],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        { key: 'libelle', label: 'Libellé', sortable: true },
        { key: 'unitelib', label: 'Unité' },
        { key: 'typestock', label: 'Type de stock' },
        {
          key: 'pu',
          label: 'Prix unitaire',
          align: 'right',
          format: (row) => formaterMontant(row['pu']) ?? '—',
        },
        {
          key: 'pv',
          label: 'Prix de vente',
          align: 'right',
          format: (row) => formaterMontant(row['pv']) ?? '—',
        },
        {
          key: 'actif',
          label: 'Actif',
          format: (row) => libelleBooleen(row['actif']) ?? '—',
        },
        { key: 'idfournisseur', label: 'Fournisseur' },
      ],
    },
    consulte: {
      title: (produit) =>
        `Produit ${produit['libelle'] ?? produit['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'libelle', order: 2 },
        { name: 'unitelib', label: 'Unité', order: 3 },
        { name: 'typestock', label: 'Type de stock', order: 4 },
        { name: 'seuil', order: 5 },
        { name: 'quantiteparpack', order: 6 },
        { name: 'pu', order: 7 },
        { name: 'pv', order: 8 },
        { name: 'tva', order: 9 },
        { name: 'actif', order: 10 },
        { name: 'isachat', order: 11 },
        { name: 'idfournisseur', label: 'Fournisseur', order: 12 },
      ],
      returnHref: '/apj/produits',
    },
  },
};
