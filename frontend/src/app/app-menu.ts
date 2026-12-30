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
    items: [{ resource: 'bons-livraison-client', label: 'Livraisons clients' }],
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
      { resource: 'sexes' },
      { resource: 'types-actes' },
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
