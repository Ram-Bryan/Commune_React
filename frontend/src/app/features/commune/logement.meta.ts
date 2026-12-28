import { ResourceSurcharge } from '../../core/apj/models';
import { LogementDto } from './models';
import { formaterPoints } from './points-format';

export const logementSurcharge: ResourceSurcharge<LogementDto> = {
  name: 'logements',
  label: 'Logement',
  fields: [
    { name: 'id', label: 'Identifiant' },
    {
      name: 'idfokontany',
      label: 'Fokontany',
      lookup: {
        minChars: 2,
        limit: 20,
        initialLabelField: 'fokontanylib',
      },
    },
    { name: 'nom', label: 'Nom / adresse' },
    {
      name: 'longitude',
      label: 'Longitude',
      validations: [
        { type: 'min', valeur: -180, message: 'La longitude doit être supérieure ou égale à -180.' },
        { type: 'max', valeur: 180, message: 'La longitude doit être inférieure ou égale à 180.' },
      ],
    },
    {
      name: 'latitude',
      label: 'Latitude',
      validations: [
        { type: 'min', valeur: -90, message: 'La latitude doit être supérieure ou égale à -90.' },
        { type: 'max', valeur: 90, message: 'La latitude doit être inférieure ou égale à 90.' },
      ],
    },
    { name: 'fokontanylib', label: 'Fokontany' },
    { name: 'idcommune', label: 'Commune (identifiant)' },
    { name: 'communelib', label: 'Commune' },
    { name: 'nombrepersonnes', label: 'Occupants actuels' },
    {
      name: 'points',
      label: 'Points géographiques',
      format: formaterPoints,
      helpText: 'Point construit depuis la longitude et la latitude du logement.',
    },
  ],
  pages: {
    recherche: {
      title: 'Logements',
      criteria: [{ name: 'nom' }, { name: 'idfokontany' }, { name: 'nombrepersonnes' }],
      columns: [
        { key: 'id', sortable: true },
        { key: 'nom', label: 'Nom / adresse', sortable: true },
        { key: 'fokontanylib', label: 'Fokontany', sortable: false },
        { key: 'nombrepersonnes', label: 'Occupants', sortable: true },
      ],
      createHref: '/apj/logements/nouvelle',
      createLabel: 'Créer un logement',
    },
    consulte: {
      title: (logement) => logement.nom ?? `Logement ${logement.id}`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'fokontanylib', label: 'Fokontany', order: 2 },
        { name: 'communelib', label: 'Commune', order: 3 },
        { name: 'nom', label: 'Nom / adresse', order: 4 },
        { name: 'longitude', order: 5 },
        { name: 'latitude', order: 6 },
        { name: 'nombrepersonnes', label: 'Occupants actuels', order: 7 },
        { name: 'points', order: 8 },
      ],
      lists: [
        {
          title: 'Liste des occupants actuels',
          emptyMessage: 'Aucun occupant actuel pour ce logement.',
          items: (logement) =>
            (logement.occupants ?? []).map((occupant) => ({
              label: occupant.personne,
              detail: occupant.idpersonne,
            })),
        },
      ],
      returnHref: '/apj/logements',
      editHref: (logement) => `/apj/logements/${encodeURIComponent(logement.id)}/modifier`,
      actions: [
        {
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce logement ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau logement',
      editTitle: 'Modifier le logement',
      submitLabel: 'Enregistrer le logement',
    },
  },
};
