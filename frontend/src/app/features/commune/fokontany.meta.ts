import { ResourceMeta } from '../../core/apj/models';
import { FokontanyDto } from './commune-api.models';
import {
  fokontanyPageConsulte,
  fokontanyPageInsert,
  fokontanyPageRecherche,
} from './fokontany.pages';

export const fokontanyMeta: ResourceMeta<FokontanyDto> = {
  name: 'fokontany',
  label: 'Fokontany',
  endpoint: '/apj/fokontany',
  capabilities: {
    list: true,
    read: true,
    create: true,
    update: true,
    delete: true,
  },
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      type: 'text',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'idcommune',
      label: 'Commune',
      type: 'select',
      lookup: {
        resource: 'communes',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        limit: 20,
        initialLabelField: 'communelib',
      },
    },
    {
      name: 'nom',
      label: 'Nom',
      type: 'text',
      placeholder: 'Nom du fokontany',
      validations: [
        {
          type: 'maxLength',
          valeur: 255,
          message: 'Le nom ne doit pas dépasser 255 caractères.',
        },
      ],
    },
    { name: 'communelib', label: 'Commune', type: 'text' },
    { name: 'nombrelogements', label: 'Nombre de logements', type: 'number' },
  ],
  pages: {
    recherche: fokontanyPageRecherche,
    consulte: fokontanyPageConsulte,
    insert: fokontanyPageInsert,
  },
};
