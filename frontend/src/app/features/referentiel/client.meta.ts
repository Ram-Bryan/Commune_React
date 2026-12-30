import { ResourceSurcharge } from '../../core/apj/models';

export const clientSurcharge: ResourceSurcharge = {
  name: 'clients',
  label: 'Client',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'nom', label: 'Nom' },
    { name: 'telephone', label: 'Téléphone' },
    { name: 'mail', label: 'Adresse e-mail' },
    { name: 'adresse', label: 'Adresse' },
    {
      name: 'idpersonne',
      label: 'Personne liée',
      lookup: { minChars: 2, limit: 20 },
    },
  ],
  pages: {
    recherche: {
      title: 'Clients',
      criteria: [
        { name: 'nom', order: 1 },
        { name: 'telephone', order: 2 },
        { name: 'mail', order: 3 },
      ],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        { key: 'nom', label: 'Nom', sortable: true },
        { key: 'telephone', label: 'Téléphone' },
        { key: 'mail', label: 'Adresse e-mail' },
        { key: 'adresse', label: 'Adresse' },
        { key: 'idpersonne', label: 'Personne liée' },
      ],
    },
    consulte: {
      title: (client) => `Client ${client['nom'] ?? client['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'nom', order: 2 },
        { name: 'telephone', order: 3 },
        { name: 'mail', order: 4 },
        { name: 'adresse', order: 5 },
        { name: 'idpersonne', label: 'Personne liée', order: 6 },
      ],
      returnHref: '/apj/clients',
    },
  },
};
