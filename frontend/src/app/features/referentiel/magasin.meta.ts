import { ResourceSurcharge } from '../../core/apj/models';
import { libelleBooleen } from '../commune/libelles-format';
import { formaterNombre } from '../achat-vente/commun';

export const magasinSurcharge: ResourceSurcharge = {
  name: 'magasins',
  label: 'Magasin',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'val', label: 'Libellé', placeholder: 'Nom du magasin' },
    { name: 'desce', label: 'Description', type: 'textarea' },
    {
      name: 'idtypemagasin',
      label: 'Type de magasin',
      placeholder: 'Rechercher un type de magasin…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idtypemagasinlib' },
    },
    { name: 'idtypemagasinlib', label: 'Type de magasin' },
    {
      name: 'idmagasinmere',
      label: 'Magasin parent',
      placeholder: 'Rechercher un magasin…',
      lookup: { minChars: 2, limit: 20 },
    },
    {
      name: 'idproduit',
      label: 'Produit associé',
      placeholder: 'Rechercher un produit…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idproduitlib' },
    },
    { name: 'idproduitlib', label: 'Produit associé' },
    {
      name: 'capacite',
      label: 'Capacité',
      format: formaterNombre,
      validations: [
        { type: 'min', valeur: 0, message: 'La capacité doit être positive ou nulle.' },
      ],
    },
    {
      name: 'actif',
      label: 'Actif',
      format: libelleBooleen,
      validations: [
        { type: 'min', valeur: 0, message: "L'indicateur actif doit valoir 0 ou 1." },
        { type: 'max', valeur: 1, message: "L'indicateur actif doit valoir 0 ou 1." },
      ],
    },
  ],
  pages: {
    recherche: {
      title: 'Magasins',
      criteria: [
        { name: 'val', order: 1 },
        { name: 'idtypemagasin', order: 2 },
      ],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        { key: 'val', label: 'Libellé', sortable: true },
        { key: 'desce', label: 'Description' },
        { key: 'idtypemagasinlib', label: 'Type' },
        {
          key: 'capacite',
          label: 'Capacité',
          align: 'right',
          format: (row) => formaterNombre(row['capacite']) ?? '—',
        },
        { key: 'idmagasinmere', label: 'Magasin parent' },
        {
          key: 'actif',
          label: 'Actif',
          format: (row) => libelleBooleen(row['actif']) ?? '—',
        },
      ],
      createHref: '/apj/magasins/nouvelle',
      createLabel: 'Créer un magasin',
    },
    consulte: {
      title: (magasin) =>
        `Magasin ${magasin['val'] ?? magasin['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'val', order: 2 },
        { name: 'desce', order: 3 },
        { name: 'idtypemagasinlib', label: 'Type de magasin', order: 4 },
        { name: 'idmagasinmere', label: 'Magasin parent', order: 5 },
        { name: 'idproduitlib', label: 'Produit associé', order: 6 },
        { name: 'capacite', order: 7 },
        { name: 'actif', order: 8 },
      ],
      returnHref: '/apj/magasins',
      actions: [
        {
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce magasin ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau magasin',
      editTitle: 'Modifier le magasin',
      submitLabel: 'Enregistrer le magasin',
    },
  },
};
