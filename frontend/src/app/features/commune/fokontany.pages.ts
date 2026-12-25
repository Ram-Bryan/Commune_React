import { PageConsulte, PageInsert, PageRecherche } from '../../core/apj/models';
import { FokontanyDto } from './commune-api.models';

export const fokontanyPageRecherche: PageRecherche<FokontanyDto> = {
  title: 'Fokontany',
  criteria: [{ name: 'nom', order: 1 }, { name: 'idcommune', order: 2 }],
  columns: [
    { key: 'id', sortable: true },
    { key: 'nom', sortable: true },
    { key: 'communelib', label: 'Commune', sortable: false },
  ],
  links: [
    {
      label: 'Consulter',
      href: (fokontany) => `/apj/fokontany/${encodeURIComponent(fokontany.id)}`,
    },
    {
      label: 'Modifier',
      href: (fokontany) =>
        `/apj/fokontany/${encodeURIComponent(fokontany.id)}/modifier`,
    },
  ],
  pageSize: 25,
  createHref: '/apj/fokontany/nouvelle',
  createLabel: 'Nouveau fokontany',
};

export const fokontanyPageConsulte: PageConsulte<FokontanyDto> = {
  title: (fokontany) => fokontany.nom,
  returnHref: '/apj/fokontany',
  editHref: (fokontany) => `/apj/fokontany/${encodeURIComponent(fokontany.id)}/modifier`,
  fields: [
    { name: 'id', order: 1 },
    { name: 'nom', order: 2 },
    { name: 'communelib', label: 'Commune', order: 3 },
    { name: 'nombrelogements', label: 'Nombre de logements', order: 4 },
  ],
  actions: [
    {
      id: 'supprimer',
      label: 'Supprimer',
      endpoint: '/apj/fokontany/{id}',
      method: 'DELETE',
      confirmation: 'Supprimer définitivement ce fokontany ?',
      tone: 'danger',
    },
  ],
};

export const fokontanyPageInsert: PageInsert = {
  title: 'Nouveau fokontany',
  editTitle: 'Modifier le fokontany',
  form: {
    fields: [
      { name: 'id', visible: false, submit: false },
      { name: 'communelib', visible: false, submit: false },
      { name: 'idcommune', label: 'Commune', required: true, order: 1 },
      { name: 'nom', required: true, order: 2 },
    ],
  },
  submitLabel: 'Créer le fokontany',
};
