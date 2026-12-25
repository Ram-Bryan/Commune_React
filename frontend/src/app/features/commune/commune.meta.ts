import { ResourceMeta } from '../../core/apj/models';
import { CommuneDto } from './commune-api.models';
import { communePageConsulte, communePageInsert, communePageRecherche } from './commune.pages';

export const communeFields = [
  {
    name: 'id',
    label: 'Identifiant',
    type: 'text',
    helpText: 'Identifiant généré par le serveur.',
  },
  {
    name: 'nom',
    label: 'Nom',
    type: 'text',
    placeholder: 'Nom de la commune',
    helpText: 'Nom officiel de la commune.',
    validations: [
      {
        type: 'required',
        message: 'Le nom de la commune est obligatoire.',
      },
      {
        type: 'maxLength',
        valeur: 255,
        message: 'Le nom ne doit pas dépasser 255 caractères.',
      },
    ],
  },
] as const;

export const communeMeta: ResourceMeta<CommuneDto> = {
  name: 'commune',
  label: 'Commune',
  endpoint: '/apj/communes',
  capabilities: {
    list: true,
    read: true,
    create: true,
    update: true,
    delete: true,
  },
  fields: communeFields,
  pages: {
    recherche: communePageRecherche,
    consulte: communePageConsulte,
    insert: communePageInsert,
  },
};
