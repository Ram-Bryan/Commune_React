import { PageConsulte, PageInsert, PageRecherche } from '../../core/apj/models';
import { CommuneDto } from './commune-api.models';

export const communePageRecherche: PageRecherche<CommuneDto> = {
  title: 'Communes',
  criteria: [{ name: 'nom', order: 1 }],
  columns: [
    { key: 'id', sortable: true, align: 'left' },
    { key: 'nom', sortable: true, align: 'left' },
  ],
  links: [
    {
      label: 'Consulter',
      href: (commune) => `/commune/communes/${encodeURIComponent(commune.id)}`,
    },
    {
      label: 'Modifier',
      href: (commune) => `/commune/communes/${encodeURIComponent(commune.id)}/modifier`,
    },
  ],
  pageSize: 25,
  createHref: '/commune/communes/nouvelle',
  createLabel: 'Nouvelle commune',
};

export const communePageConsulte: PageConsulte<CommuneDto> = {
  title: (commune) => commune.nom,
  returnHref: '/commune/communes',
  editHref: (commune) => `/commune/communes/${encodeURIComponent(commune.id)}/modifier`,
  fields: [
    { name: 'id', order: 1 },
    { name: 'nom', order: 2 },
  ],
  actions: [
    {
      id: 'supprimer',
      label: 'Supprimer',
      endpoint: '/communes/{id}',
      method: 'DELETE',
      confirmation: 'Supprimer définitivement cette commune ?',
      tone: 'danger',
    },
  ],
};

export const communePageInsert: PageInsert = {
  title: 'Nouvelle commune',
  editTitle: 'Modifier la commune',
  form: {
    fields: [
      { name: 'id', visible: false, submit: false },
      { name: 'nom', required: true, order: 1 },
    ],
  },
  submitLabel: 'Créer la commune',
};
