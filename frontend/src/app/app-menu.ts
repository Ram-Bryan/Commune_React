import { ApjMetaService } from './core/apj/services';

export interface MenuItemConfig {
  label?: string;
  resource?: string;
  href?: string;
}

export interface MenuGroupConfig {
  label: string;
  items: readonly MenuItemConfig[];
}

export interface MenuItem {
  label: string;
  link: string;
}

export interface MenuGroup {
  label: string;
  items: readonly MenuItem[];
}

/** Groupes métier du menu latéral, dans l'ordre d'affichage. */
export const MENU_GROUPES: readonly MenuGroupConfig[] = [
  {
    label: 'Ventes',
    items: [
      { resource: 'bons-commande-client', label: 'Bons de commande clients' },
      { resource: 'ventes', label: 'Ventes' },
      { resource: 'bons-livraison-client', label: 'Livraisons clients' },
    ],
  },
  {
    label: 'Achats',
    items: [
      { resource: 'demandes-achat', label: "Demandes d'achat" },
      {
        resource: 'bons-commande-fournisseur',
        label: 'Bons de commande fournisseurs',
      },
      {
        resource: 'bons-livraison-fournisseur',
        label: 'Livraisons fournisseurs',
      },
      {
        resource: 'factures-fournisseur',
        label: 'Factures fournisseurs',
      },
    ],
  },
  {
    label: 'Stock',
    items: [
      { resource: 'mvt-stock', label: 'Mouvements de stock' },
      { resource: 'transferts-stock', label: 'Transferts de stock' },
      { resource: 'stock-engage', label: 'Stock engagé' },
      { resource: 'etat-stock', label: 'État du stock' },
      {
        resource: 'etat-stock-engage',
        label: 'État du stock engagé',
      },
      {
        resource: 'etat-stock-avec-engagement',
        label: 'Stock avec engagement',
      },
      {
        resource: 'etat-stock-par-entree',
        label: 'Stock par entrée',
      },
      {
        resource: 'etat-stock-par-entree-fournisseur',
        label: 'Stock par entrée (fournisseur)',
      },
      {
        resource: 'etat-stock-par-entree-standard',
        label: 'Stock par entrée (standard)',
      },
    ],
  },
  {
    label: 'Géographie',
    items: [
      { label: 'Carte géographique', href: '/carte' },
      { resource: 'communes' },
      { resource: 'fokontany' },
      { resource: 'logements' },
    ],
  },
  {
    label: 'Actes',
    items: [
      { label: 'Saisie d’acte', href: '/apj/actes/nouvelle' },
      { resource: 'actes', label: 'Registre des actes' },
      { resource: 'types-actes', label: 'Types d’actes' },
    ],
  },
  {
    label: 'Personnes et familles',
    items: [
      { resource: 'personnes' },
      { resource: 'residences' },
      { resource: 'mariages' },
    ],
  },
  {
    label: 'Référentiels',
    items: [
      { resource: 'produits', label: 'Produits' },
      { resource: 'clients', label: 'Clients' },
      { resource: 'fournisseurs', label: 'Fournisseurs' },
      { resource: 'magasins', label: 'Magasins' },
      { resource: 'tarifs-produits', label: 'Tarifs produits' },
      { resource: 'equivalences-vente', label: 'Équivalences de vente' },
      { resource: 'historique-prix', label: 'Historique des prix' },
      {
        resource: 'historique-prix-produits',
        label: 'Historique des prix produits',
      },
      {
        resource: 'historique-validations-dmd-achat',
        label: 'Historique des validations de demande d’achat',
      },
      { resource: 'unites', label: 'Unités' },
      { resource: 'categories', label: 'Catégories' },
      { resource: 'types-stock', label: 'Types de stock' },
      {
        resource: 'types-mvt-stock',
        label: 'Types de mouvement de stock',
      },
      { resource: 'types-magasin', label: 'Types de magasin' },
      { resource: 'types-fournisseur', label: 'Types de fournisseur' },
      { resource: 'types-achat', label: "Types d'achat" },
      { resource: 'modes-paiement', label: 'Modes de paiement' },
      { resource: 'sexes' },
      { resource: 'types-actes-champs' },
      { resource: 'types-actes-necessaires' },
    ],
  },
  {
    label: 'Tableau de bord',
    items: [{ label: 'Tableau de bord', href: '/dashboard' }],
  },
  {
    label: 'Préférences',
    items: [{ label: 'Apparence', href: '/apparence' }],
  },
];

/** Construit les entrées affichables à partir du registre des ressources APJ. */
export function construireMenuGroupes(metadata: ApjMetaService): MenuGroup[] {
  const groupes: MenuGroup[] = [];
  for (const groupe of MENU_GROUPES) {
    const items: MenuItem[] = [];
    for (const item of groupe.items) {
      if (item.href && item.label) {
        items.push({ label: item.label, link: item.href });
        continue;
      }
      if (!item.resource) continue;
      const resource = metadata.trouver(item.resource);
      if (!resource || resource.capabilities?.list !== true || !resource.pages.recherche) {
        continue;
      }
      items.push({
        label: item.label || resource.pages.recherche.title || resource.label,
        link: `/apj/${encodeURIComponent(resource.name)}`,
      });
    }
    if (items.length) {
      groupes.push({ label: groupe.label, items });
    }
  }
  return groupes;
}
