import { ResourceSurcharge } from '../../core/apj/models';
import { libelleBooleen } from '../commune/libelles-format';

export const fournisseurSurcharge: ResourceSurcharge = {
  name: 'fournisseurs',
  label: 'Fournisseur',
  fields: [
    { name: 'id', label: 'Identifiant' },
    { name: 'nom', label: 'Nom' },
    { name: 'nif', label: 'NIF' },
    { name: 'stat', label: 'Stat' },
    { name: 'adresse', label: 'Adresse' },
    { name: 'contact', label: 'Contact' },
    { name: 'codepostal', label: 'Code postal' },
    {
      name: 'idtypefournisseur',
      label: 'Type de fournisseur',
      lookup: { minChars: 2, limit: 20 },
    },
    { name: 'estactif', label: 'Actif', format: libelleBooleen },
    { name: 'mail', label: 'Adresse e-mail' },
  ],
  pages: {
    recherche: {
      title: 'Fournisseurs',
      criteria: [{ name: 'nom', order: 1 }],
      columns: [
        { key: 'id', label: 'Identifiant', sortable: true },
        { key: 'nom', label: 'Nom', sortable: true },
        { key: 'nif', label: 'NIF' },
        { key: 'stat', label: 'Stat' },
        { key: 'idtypefournisseur', label: 'Type' },
        {
          key: 'estactif',
          label: 'Actif',
          format: (row) => libelleBooleen(row['estactif']) ?? '—',
        },
        { key: 'contact', label: 'Contact' },
        { key: 'mail', label: 'Adresse e-mail' },
      ],
    },
    consulte: {
      title: (fournisseur) =>
        `Fournisseur ${fournisseur['nom'] ?? fournisseur['id'] ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'nom', order: 2 },
        { name: 'nif', order: 3 },
        { name: 'stat', order: 4 },
        { name: 'adresse', order: 5 },
        { name: 'contact', order: 6 },
        { name: 'codepostal', order: 7 },
        { name: 'idtypefournisseur', label: 'Type de fournisseur', order: 8 },
        { name: 'estactif', label: 'Actif', order: 9 },
        { name: 'mail', order: 10 },
      ],
      returnHref: '/apj/fournisseurs',
    },
  },
};
