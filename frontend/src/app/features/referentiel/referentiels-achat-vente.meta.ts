import { ResourceSurcharge } from '../../core/apj/models';
import { formaterDate, formaterMontant, formaterNombre, libelleEtat } from '../achat-vente/commun';

/** Référentiels simples (id, val, desce) en lecture seule. */
function surchargeReferenceSimple(
  name: string,
  label: string,
  titre: string,
): ResourceSurcharge {
  return {
    name,
    label,
    fields: [
      { name: 'id', label: 'Identifiant' },
      { name: 'val', label: 'Libellé' },
      { name: 'desce', label: 'Description' },
    ],
    pages: {
      recherche: {
        title: titre,
        columns: [
          { key: 'id', label: 'Identifiant' },
          { key: 'val', label: 'Libellé' },
          { key: 'desce', label: 'Description' },
        ],
      },
      consulte: {
        title: (row) => `${label} ${row['val'] ?? row['id'] ?? ''}`.trim(),
        fields: [
          { name: 'id', order: 1 },
          { name: 'val', order: 2 },
          { name: 'desce', order: 3 },
        ],
        returnHref: `/apj/${name}`,
      },
    },
  };
}

export const uniteSurcharge = surchargeReferenceSimple('unites', 'Unité', 'Unités');
export const categorieSurcharge = surchargeReferenceSimple(
  'categories',
  'Catégorie',
  'Catégories',
);
export const typeStockSurcharge = surchargeReferenceSimple(
  'types-stock',
  'Type de stock',
  'Types de stock',
);
export const typeMvtStockSurcharge = surchargeReferenceSimple(
  'types-mvt-stock',
  'Type de mouvement de stock',
  'Types de mouvement de stock',
);
export const typeMagasinSurcharge = surchargeReferenceSimple(
  'types-magasin',
  'Type de magasin',
  'Types de magasin',
);
export const typeFournisseurSurcharge = surchargeReferenceSimple(
  'types-fournisseur',
  'Type de fournisseur',
  'Types de fournisseur',
);
export const typeAchatSurcharge = surchargeReferenceSimple(
  'types-achat',
  "Type d'achat",
  "Types d'achat",
);
export const modePaiementSurcharge = surchargeReferenceSimple(
  'modes-paiement',
  'Mode de paiement',
  'Modes de paiement',
);

export const tarifProduitSurcharge: ResourceSurcharge = {
  name: 'tarifs-produits',
  label: 'Tarif produit',
  fields: [
    { name: 'id', label: 'Identifiant' },
    {
      name: 'idingredient',
      label: 'Produit',
      placeholder: 'Rechercher un produit…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idingredientlib' },
    },
    { name: 'idingredientlib', label: 'Produit' },
    { name: 'daty', label: 'Date du tarif', format: formaterDate },
    {
      name: 'prixunitaire',
      label: 'Prix unitaire',
      format: formaterMontant,
      validations: [
        { type: 'min', valeur: 0, message: 'Le prix unitaire doit être positif ou nul.' },
      ],
    },
    {
      name: 'unite',
      label: 'Unité',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'unitelib' },
    },
    { name: 'unitelib', label: 'Unité' },
    {
      name: 'idmagasin',
      label: 'Magasin',
      placeholder: 'Rechercher un magasin…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idmagasinlib' },
    },
    { name: 'idmagasinlib', label: 'Magasin' },
    { name: 'idtypeclient', label: 'Type de client' },
  ],
  pages: {
    recherche: {
      title: 'Tarifs produits',
      criteria: [
        { name: 'idingredient', order: 1 },
        { name: 'idmagasin', order: 2 },
        { name: 'daty', order: 3 },
      ],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        { key: 'idingredientlib', label: 'Produit' },
        { key: 'idmagasinlib', label: 'Magasin' },
        { key: 'unitelib', label: 'Unité' },
        {
          key: 'daty',
          label: 'Date',
          sortable: true,
          format: (row) => formaterDate(row['daty']) ?? '—',
        },
        {
          key: 'prixunitaire',
          label: 'Prix unitaire',
          align: 'right',
          format: (row) => formaterMontant(row['prixunitaire']) ?? '—',
        },
      ],
      createHref: '/apj/tarifs-produits/nouvelle',
      createLabel: 'Créer un tarif produit',
    },
    consulte: {
      title: (tarif) =>
        `Tarif produit ${tarif['idingredientlib'] ?? tarif['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'idingredientlib', label: 'Produit', order: 2 },
        { name: 'idmagasinlib', label: 'Magasin', order: 3 },
        { name: 'unitelib', label: 'Unité', order: 4 },
        { name: 'daty', order: 5 },
        { name: 'prixunitaire', order: 6 },
        { name: 'idtypeclient', order: 7 },
      ],
      returnHref: '/apj/tarifs-produits',
      actions: [
        {
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce tarif produit ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau tarif produit',
      editTitle: 'Modifier le tarif produit',
      submitLabel: 'Enregistrer le tarif',
    },
  },
};

export const equivalenceVenteSurcharge: ResourceSurcharge = {
  name: 'equivalences-vente',
  label: 'Équivalence de vente',
  fields: [
    { name: 'id', label: 'Identifiant' },
    {
      name: 'idproduit1',
      label: 'Produit 1',
      placeholder: 'Rechercher un produit…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idproduit1lib' },
    },
    { name: 'idproduit1lib', label: 'Produit 1' },
    {
      name: 'idproduit2',
      label: 'Produit 2',
      placeholder: 'Rechercher un produit…',
      lookup: { minChars: 2, limit: 20, initialLabelField: 'idproduit2lib' },
    },
    { name: 'idproduit2lib', label: 'Produit 2' },
    {
      name: 'quantite',
      label: 'Quantité',
      format: formaterNombre,
      validations: [
        { type: 'min', valeur: 0.00001, message: 'La quantité doit être positive.' },
      ],
    },
    {
      name: 'poids',
      label: 'Poids',
      format: formaterNombre,
      validations: [
        { type: 'min', valeur: 0, message: 'Le poids doit être positif ou nul.' },
      ],
    },
  ],
  pages: {
    recherche: {
      title: 'Équivalences de vente',
      criteria: [
        { name: 'idproduit1', order: 1 },
        { name: 'idproduit2', order: 2 },
      ],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        { key: 'idproduit1lib', label: 'Produit 1' },
        { key: 'idproduit2lib', label: 'Produit 2' },
        {
          key: 'quantite',
          label: 'Quantité',
          align: 'right',
          format: (row) => formaterNombre(row['quantite']) ?? '—',
        },
        {
          key: 'poids',
          label: 'Poids',
          align: 'right',
          format: (row) => formaterNombre(row['poids']) ?? '—',
        },
      ],
      createHref: '/apj/equivalences-vente/nouvelle',
      createLabel: 'Créer une équivalence de vente',
    },
    consulte: {
      title: (equivalence) =>
        `Équivalence ${equivalence['idproduit1lib'] ?? equivalence['id'] ?? ''} / ${equivalence['idproduit2lib'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'idproduit1lib', label: 'Produit 1', order: 2 },
        { name: 'idproduit2lib', label: 'Produit 2', order: 3 },
        { name: 'quantite', order: 4 },
        { name: 'poids', order: 5 },
      ],
      returnHref: '/apj/equivalences-vente',
      actions: [
        {
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette équivalence de vente ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouvelle équivalence de vente',
      editTitle: "Modifier l'équivalence de vente",
      submitLabel: "Enregistrer l'équivalence",
    },
  },
};

export const historiquePrixSurcharge: ResourceSurcharge = {
  name: 'historique-prix',
  label: 'Historique des prix',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'daty', label: 'Date', format: formaterDate },
    { name: 'produit', label: 'Produit' },
    {
      name: 'idproduit',
      label: 'Produit',
      lookup: { minChars: 2, limit: 20 },
    },
    { name: 'pv', label: 'Prix de vente', format: formaterMontant },
    { name: 'etat', label: 'État', format: libelleEtat },
    { name: 'etatlib', label: 'État' },
    { name: 'idfacturefournisseurfille', label: 'Ligne de facture fournisseur' },
    { name: 'remarque', label: 'Remarque' },
  ],
  pages: {
    recherche: {
      title: 'Historique des prix',
      criteria: [
        { name: 'daty', order: 1 },
        { name: 'idproduit', order: 2 },
        { name: 'produit', order: 3 },
      ],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        {
          key: 'daty',
          label: 'Date',
          sortable: true,
          format: (row) => formaterDate(row['daty']) ?? '—',
        },
        { key: 'produit', label: 'Produit' },
        {
          key: 'pv',
          label: 'Prix de vente',
          align: 'right',
          format: (row) => formaterMontant(row['pv']) ?? '—',
        },
        {
          key: 'etat',
          label: 'État',
          format: (row) => String(row['etatlib'] ?? '') || libelleEtat(row['etat']) || '—',
        },
        { key: 'remarque', label: 'Remarque' },
      ],
    },
    consulte: {
      title: (prix) =>
        `Historique des prix ${prix['produit'] ?? prix['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'daty', order: 2 },
        { name: 'produit', order: 3 },
        { name: 'idproduit', label: 'Produit', order: 4 },
        { name: 'pv', order: 5 },
        { name: 'etatlib', label: 'État', order: 6 },
        { name: 'idfacturefournisseurfille', order: 7 },
        { name: 'remarque', order: 8 },
      ],
      returnHref: '/apj/historique-prix',
    },
  },
};

export const historiquePrixProduitsSurcharge: ResourceSurcharge = {
  name: 'historique-prix-produits',
  label: 'Historique des prix produits',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'daty', label: 'Date', format: formaterDate },
    { name: 'idingredients', label: 'Produit' },
    { name: 'idingredientslib', label: 'Produit' },
    { name: 'pu', label: 'Prix unitaire', format: formaterMontant },
    { name: 'remarque', label: 'Remarque' },
  ],
  pages: {
    recherche: {
      title: 'Historique des prix produits',
      criteria: [
        { name: 'daty', order: 1 },
        { name: 'idingredients', order: 2 },
      ],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        {
          key: 'daty',
          label: 'Date',
          sortable: true,
          format: (row) => formaterDate(row['daty']) ?? '—',
        },
        { key: 'idingredientslib', label: 'Produit' },
        {
          key: 'pu',
          label: 'Prix unitaire',
          align: 'right',
          format: (row) => formaterMontant(row['pu']) ?? '—',
        },
        { key: 'remarque', label: 'Remarque' },
      ],
    },
    consulte: {
      title: (prix) =>
        `Historique des prix ${prix['idingredientslib'] ?? prix['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'daty', order: 2 },
        { name: 'idingredientslib', label: 'Produit', order: 3 },
        { name: 'pu', order: 4 },
        { name: 'remarque', order: 5 },
      ],
      returnHref: '/apj/historique-prix-produits',
    },
  },
};

export const historiqueValidationDemandeAchatSurcharge: ResourceSurcharge = {
  name: 'historique-validations-dmd-achat',
  label: 'Historique des validations de demande d’achat',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'iddmdachat', label: "Demande d'achat" },
    { name: 'nomuser', label: 'Utilisateur' },
    { name: 'refuser', label: 'Validateur (identifiant)' },
    { name: 'daty', label: 'Date', format: formaterDate },
    { name: 'heure', label: 'Heure' },
  ],
  pages: {
    recherche: {
      title: 'Historique des validations de demande d’achat',
      criteria: [
        { name: 'daty', order: 1 },
        { name: 'iddmdachat', order: 2 },
        { name: 'nomuser', order: 3 },
      ],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        { key: 'iddmdachat', label: "Demande d'achat" },
        { key: 'nomuser', label: 'Utilisateur' },
        { key: 'refuser', label: 'Validateur' },
        {
          key: 'daty',
          label: 'Date',
          sortable: true,
          format: (row) => formaterDate(row['daty']) ?? '—',
        },
        { key: 'heure', label: 'Heure' },
      ],
    },
    consulte: {
      title: (historique) =>
        `Validation de la demande ${historique['iddmdachat'] ?? historique['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'iddmdachat', label: "Demande d'achat", order: 2 },
        { name: 'nomuser', label: 'Utilisateur', order: 3 },
        { name: 'refuser', label: 'Validateur (identifiant)', order: 4 },
        { name: 'daty', order: 5 },
        { name: 'heure', order: 6 },
      ],
      returnHref: '/apj/historique-validations-dmd-achat',
    },
  },
};

export const referentielsAchatVenteSurcharges: readonly ResourceSurcharge[] = [
  uniteSurcharge,
  categorieSurcharge,
  typeStockSurcharge,
  typeMvtStockSurcharge,
  typeMagasinSurcharge,
  typeFournisseurSurcharge,
  typeAchatSurcharge,
  modePaiementSurcharge,
  tarifProduitSurcharge,
  equivalenceVenteSurcharge,
  historiquePrixSurcharge,
  historiquePrixProduitsSurcharge,
  historiqueValidationDemandeAchatSurcharge,
];
