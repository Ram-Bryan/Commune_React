import { ResourceMeta } from '../../core/apj/models';
import { ActePersonneDto } from './commune-api.models';

export const actePersonneMeta: ResourceMeta<ActePersonneDto> = {
  name: 'acte-personne',
  label: 'Personne concernée',
  endpoint: '/apj/acte-personnes',
  capabilities: { read: true },
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
    { name: 'idacte', label: 'Acte', type: 'hidden' },
    {
      name: 'idpersonne',
      label: 'Personne',
      type: 'text',
      lookup: {
        resource: 'personnes',
        valueField: 'id',
        labelField: 'nomcomplet',
        searchFields: ['nomcomplet'],
        minChars: 2,
        limit: 20,
      },
      validations: [{ type: 'required', message: 'La personne est obligatoire.' }],
    },
  ],
  pages: {},
};
