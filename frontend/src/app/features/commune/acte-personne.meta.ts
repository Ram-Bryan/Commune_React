import { ResourceSurcharge } from '../../core/apj/models';
import { ActePersonneDto } from './models';

export const actePersonneSurcharge: ResourceSurcharge<ActePersonneDto> = {
  name: 'acte-personne',
  label: 'Personne concernée',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'idacte', label: 'Acte' },
    {
      name: 'idpersonne',
      label: 'Personne',
      lookup: { minChars: 2, limit: 20 },
    },
  ],
};
