import { ResourceSurcharge } from '../../core/apj/models';

export const bonLivraisonClientSurcharge: ResourceSurcharge = {
  name: 'bons-livraison-client',
  label: 'Bon de livraison client',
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
    { name: 'daty', label: 'Date de livraison' },
    {
      name: 'magasin',
      label: 'Magasin',
      helpText: 'Repris automatiquement de la vente.',
    },
    { name: 'idclient', label: 'Client' },
    { name: 'remarque', label: 'Remarque' },
    { name: 'etat', label: 'État' },
  ],
  pages: {
    recherche: {
      title: 'Livraisons clients',
      criteria: [{ name: 'idvente' }, { name: 'daty' }, { name: 'magasin' }],
      columns: [
        { key: 'id', label: 'Bon', sortable: true },
        { key: 'daty', label: 'Date', sortable: true },
        { key: 'idvente', label: 'Vente', sortable: true },
        { key: 'magasin', label: 'Magasin' },
        { key: 'etat', label: 'État' },
      ],
      createHref: '/apj/bons-livraison-client/nouvelle',
      createLabel: 'Créer une livraison',
    },
    consulte: {
      title: (livraison) => `Bon de livraison ${livraison['id'] ?? ''}`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'idvente', label: 'Vente', order: 2 },
        { name: 'daty', label: 'Date de livraison', order: 3 },
        { name: 'magasin', label: 'Magasin', order: 4 },
        { name: 'idclient', label: 'Client', order: 5 },
        { name: 'remarque', order: 6 },
        { name: 'etat', label: 'État', order: 7 },
      ],
      returnHref: '/apj/bons-livraison-client',
      editHref: (livraison) =>
        `/apj/bons-livraison-client/${encodeURIComponent(String(livraison['id']))}/modifier`,
      actions: [
        {
          name: 'valider',
          label: 'Valider la livraison',
          method: 'POST',
          confirmation: 'Valider cette livraison et sortir le stock ?',
          visibleSi: { champ: 'etat', operateur: 'egal', valeur: 1 },
        },
      ],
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
          { name: 'remarque', order: 4 },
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
      name: 'quantite',
      label: 'Quantité à livrer',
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
  ],
};
