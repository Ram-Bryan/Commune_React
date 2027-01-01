import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APJ_RESOURCES } from '../../app.config';
import { construireMenuGroupes } from '../../app-menu';
import { METADATA_BACKEND_COMPLET } from './apj-metadata-complet.fixture';
import { ApjPageConsulteComponent } from './components/apj-page-consulte.component';
import { ApjPageInsertComponent } from './components/apj-page-insert.component';
import { ApjPageInsertMultipleComponent } from './components/apj-page-insert-multiple.component';
import {
  ActionMeta,
  ConditionChamp,
  ResourceMeta,
  ResourceSurcharge,
  conditionChampVraie,
} from './models';
import {
  APJ_RESOURCE_REGISTRY,
  ApjMetaService,
  fusionnerMetadata,
} from './services';

const SURCHARGES = APJ_RESOURCES as unknown as readonly ResourceSurcharge<never>[];
const FUSION = fusionnerMetadata(METADATA_BACKEND_COMPLET, SURCHARGES);
const RESSOURCES = FUSION.ressources as ReadonlyMap<
  string,
  ResourceMeta<Record<string, unknown>>
>;

const DOCUMENTS_ANNULATION_METIER = [
  'bons-livraison-fournisseur',
  'ventes',
  'bons-livraison-client',
  'mvt-stock',
  'transferts-stock',
] as const;

const DOCUMENTS_ANNULATION_BROUILLON = [
  'demandes-achat',
  'bons-commande-fournisseur',
  'factures-fournisseur',
  'bons-commande-client',
] as const;

const DOCUMENTS_A_VALIDER_ET_ANNULER = [
  ...DOCUMENTS_ANNULATION_BROUILLON,
  ...DOCUMENTS_ANNULATION_METIER,
] as const;

function metaRessource(name: string): ResourceMeta<Record<string, unknown>> {
  const meta = RESSOURCES.get(name);
  if (!meta) throw new Error(`Ressource introuvable : ${name}`);
  return meta;
}

function actionsParId(
  meta: ResourceMeta<Record<string, unknown>>,
): ReadonlyMap<string, ActionMeta<Record<string, unknown>>> {
  return new Map(
    (meta.pages.consulte?.actions ?? []).map((action) => [action.id, action]),
  );
}

function verite(condition: ConditionChamp | undefined, valeurs: Record<string, unknown>): boolean {
  if (!condition) return false;
  return conditionChampVraie(condition, valeurs);
}

describe('APJ — surcharges achat, vente, stock et référentiels', () => {
  it('déclare chaque surcharge sur une ressource backend et des champs existants', () => {
    const nomsBackend = new Set(Object.keys(METADATA_BACKEND_COMPLET.resources));
    expect(SURCHARGES).toHaveLength(55);
    for (const surcharge of SURCHARGES) {
      expect(nomsBackend.has(surcharge.name)).toBe(true);
      const ressource = METADATA_BACKEND_COMPLET.resources[surcharge.name];
      const nomsChamps = new Set(ressource.fields.map((champ) => champ.name));
      for (const champ of surcharge.fields ?? []) {
        expect(
          nomsChamps.has(champ.name),
          `${surcharge.name}.${champ.name} absent des métadonnées backend`,
        ).toBe(true);
      }
    }
  });

  it('respecte les filtres et tris autorisés par le backend pour toutes les ressources', () => {
    for (const meta of RESSOURCES.values()) {
      const backend = METADATA_BACKEND_COMPLET.resources[meta.name];
      expect(backend, meta.name).toBeDefined();
      const champsBackend = new Map(
        backend.fields.map((champ) => [champ.name, champ]),
      );

      for (const critere of meta.pages.recherche?.criteria ?? []) {
        const champ = champsBackend.get(critere.name);
        expect(
          champ && champ.filter !== 'none',
          `${meta.name} : critère non filtrable « ${critere.name} »`,
        ).toBe(true);
      }

      for (const colonne of meta.pages.recherche?.columns ?? []) {
        const nom = String(colonne.key);
        const champ = champsBackend.get(nom);
        expect(champ, `${meta.name} : colonne inconnue « ${nom} »`).toBeDefined();
        if (colonne.sortable === true) {
          expect(
            champ?.sortable === true,
            `${meta.name} : colonne non triable « ${nom} »`,
          ).toBe(true);
        }
      }

      const champsDetail = backend.masterDetail
        ? new Set(
            METADATA_BACKEND_COMPLET.resources[backend.masterDetail.detailResource]
              .fields.map((champ) => champ.name),
          )
        : null;

      for (const champ of meta.pages.consulte?.fields ?? []) {
        expect(
          champsBackend.has(champ.name),
          `${meta.name} : champ de fiche inconnu « ${champ.name} »`,
        ).toBe(true);
      }
      for (const champ of meta.pages.insert?.form.fields ?? []) {
        expect(
          champsBackend.has(champ.name),
          `${meta.name} : champ de formulaire inconnu « ${champ.name} »`,
        ).toBe(true);
      }
      for (const champ of meta.pages.insertMultiple?.parentForm.fields ?? []) {
        expect(
          champsBackend.has(champ.name),
          `${meta.name} : champ parent inconnu « ${champ.name} »`,
        ).toBe(true);
      }
      for (const champ of meta.pages.insertMultiple?.detailFields ?? []) {
        expect(
          champsDetail?.has(champ.name),
          `${meta.name} : champ de détail inconnu « ${champ.name} »`,
        ).toBe(true);
      }

      for (const action of meta.pages.consulte?.actions ?? []) {
        if (action.id === 'supprimer') {
          expect(backend.capabilities.delete, `${meta.name} : suppression interdite`).toBe(true);
          continue;
        }
        expect(
          backend.actions.some((candidat) => candidat.name === action.id),
          `${meta.name} : action inconnue « ${action.id} »`,
        ).toBe(true);
      }
    }
  });

  it('expose valider, annuler et supprimer uniquement dans les états autorisés', () => {
    for (const nom of DOCUMENTS_A_VALIDER_ET_ANNULER) {
      const meta = metaRessource(nom);
      expect(meta.pages.consulte?.modifiableSi, nom).toEqual({
        champ: 'etat',
        operateur: 'egal',
        valeur: 1,
      });
      expect(verite(meta.pages.consulte?.modifiableSi, { etat: 1 }), nom).toBe(true);
      expect(verite(meta.pages.consulte?.modifiableSi, { etat: 11 }), nom).toBe(false);
      expect(verite(meta.pages.consulte?.modifiableSi, { etat: 0 }), nom).toBe(false);

      const actions = actionsParId(meta);
      expect(verite(actions.get('valider')?.visibleSi, { etat: 1 }), nom).toBe(true);
      expect(verite(actions.get('valider')?.visibleSi, { etat: 11 }), nom).toBe(false);
      expect(verite(actions.get('supprimer')?.visibleSi, { etat: 1 }), nom).toBe(true);
      expect(verite(actions.get('supprimer')?.visibleSi, { etat: 11 }), nom).toBe(false);

      const annuler = actions.get('annuler');
      expect(annuler, nom).toBeDefined();
      expect(verite(annuler?.visibleSi, { etat: 1 }), nom).toBe(true);
      expect(verite(annuler?.visibleSi, { etat: 0 }), nom).toBe(false);
    }

    for (const nom of DOCUMENTS_ANNULATION_BROUILLON) {
      const annuler = actionsParId(metaRessource(nom)).get('annuler');
      expect(verite(annuler?.visibleSi, { etat: 11 }), nom).toBe(false);
    }

    for (const nom of DOCUMENTS_ANNULATION_METIER) {
      const annuler = actionsParId(metaRessource(nom)).get('annuler');
      expect(verite(annuler?.visibleSi, { etat: 11 }), nom).toBe(true);
    }
  });

  it('masque le lien Modifier des documents validés ou annulés dans les listes', () => {
    for (const nom of DOCUMENTS_A_VALIDER_ET_ANNULER) {
      const meta = metaRessource(nom);
      const modifier = meta.pages.recherche?.links?.find(
        (lien) => lien.label === 'Modifier',
      );
      expect(modifier, nom).toBeDefined();
      expect(verite(modifier?.visibleSi, { etat: 1 }), nom).toBe(true);
      expect(verite(modifier?.visibleSi, { etat: 11 }), nom).toBe(false);
      expect(verite(modifier?.visibleSi, { etat: 0 }), nom).toBe(false);
    }
  });

  it('construit le menu complet avec les groupes Ventes, Achats, Stock et Référentiels', () => {
    const metadataFactice = {
      trouver: (name: string) => RESSOURCES.get(name),
    } as unknown as ApjMetaService;
    const menu = construireMenuGroupes(metadataFactice);

    expect(menu.map((groupe) => groupe.label)).toEqual([
      'Ventes',
      'Achats',
      'Stock',
      'Géographie',
      'Actes',
      'Personnes et familles',
      'Référentiels',
      'Tableau de bord',
      'Préférences',
    ]);

    const liens = (groupe: string) =>
      menu.find((item) => item.label === groupe)?.items.map((item) => item.link) ?? [];

    expect(liens('Ventes')).toEqual([
      '/apj/bons-commande-client',
      '/apj/ventes',
      '/apj/bons-livraison-client',
    ]);
    expect(liens('Achats')).toEqual([
      '/apj/demandes-achat',
      '/apj/bons-commande-fournisseur',
      '/apj/bons-livraison-fournisseur',
      '/apj/factures-fournisseur',
    ]);
    expect(liens('Stock')).toEqual([
      '/apj/mvt-stock',
      '/apj/transferts-stock',
      '/apj/stock-engage',
      '/apj/etat-stock',
      '/apj/etat-stock-engage',
      '/apj/etat-stock-avec-engagement',
      '/apj/etat-stock-par-entree',
      '/apj/etat-stock-par-entree-fournisseur',
      '/apj/etat-stock-par-entree-standard',
    ]);
    expect(liens('Actes')).toContain('/apj/types-actes');
    expect(liens('Référentiels')).toEqual(
      expect.arrayContaining([
        '/apj/produits',
        '/apj/clients',
        '/apj/fournisseurs',
        '/apj/magasins',
        '/apj/tarifs-produits',
        '/apj/equivalences-vente',
        '/apj/sexes',
        '/apj/types-actes-champs',
        '/apj/types-actes-necessaires',
      ]),
    );
    expect(liens('Référentiels')).not.toContain('/apj/types-actes');
  });
});

describe('APJ — verrouillage des documents validés ou annulés', () => {
  let http: HttpTestingController;
  let metadata: ApjMetaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: APJ_RESOURCE_REGISTRY, useValue: APJ_RESOURCES },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    http
      .expectOne(
        (request) =>
          request.method === 'GET' && request.url === '/api/v1/apj/metadata',
      )
      .flush(METADATA_BACKEND_COMPLET);
  });

  afterEach(() => http.verify());

  it('verrouille le formulaire maître/détail d’une vente validée et refuse l’enregistrement', () => {
    const meta = metaRessource('ventes');
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', meta);
    fixture.componentRef.setInput('id', 'V-1');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/ventes/V-1')
      .flush({
        parent: { id: 'V-1', etat: 11, designation: 'Vente validée' },
        details: [{ id: 'L1', idvente: 'V-1', quantite: 1 }],
      });
    fixture.detectChanges(false);

    expect(fixture.componentInstance.verrouille()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain(
      'Ce document a été validé ou annulé : il ne peut plus être modifié.',
    );
    expect(fixture.nativeElement.querySelector('form')).toBeNull();

    fixture.componentInstance.enregistrer();
    http.expectNone('/api/v1/apj/ventes/V-1/actions/save-with-details');
    fixture.destroy();
  });

  it('autorise la modification d’une vente encore au brouillon', () => {
    const meta = metaRessource('ventes');
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', meta);
    fixture.componentRef.setInput('id', 'V-2');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/ventes/V-2')
      .flush({
        parent: { id: 'V-2', etat: 1, designation: 'Vente brouillon' },
        details: [{ id: 'L2', idvente: 'V-2', quantite: 1 }],
      });
    fixture.detectChanges(false);

    expect(fixture.componentInstance.verrouille()).toBe(false);
    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
    fixture.destroy();
  });

  it('verrouille le formulaire simple d’un document validé', () => {
    const commune = metaRessource('communes');
    const meta: ResourceMeta<Record<string, unknown>> = {
      ...commune,
      pages: {
        ...commune.pages,
        consulte: {
          ...commune.pages.consulte!,
          modifiableSi: { champ: 'etat', operateur: 'egal', valeur: 1 },
        },
      },
    };
    const fixture = TestBed.createComponent(ApjPageInsertComponent);
    fixture.componentRef.setInput('resource', meta);
    fixture.componentRef.setInput('id', 'COM1');
    fixture.detectChanges(false);

    http
      .expectOne(
        (request) =>
          request.method === 'GET' &&
          request.url === '/api/v1/apj/communes' &&
          request.params.get('pageSize') === '200',
      )
      .flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    http
      .expectOne('/api/v1/apj/communes/COM1')
      .flush({ id: 'COM1', nom: 'Commune', etat: 11, points: [] });
    fixture.detectChanges(false);

    expect(fixture.componentInstance.verrouille()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain(
      'Ce document a été validé ou annulé : il ne peut plus être modifié.',
    );

    fixture.componentInstance.enregistrer({ nom: 'Modifiée' });
    http.expectNone(
      (request) =>
        request.method === 'PUT' && request.url === '/api/v1/apj/communes/COM1',
    );
    fixture.destroy();
  });

  it('masque le bouton Modifier et les actions incompatibles sur une fiche validée', () => {
    const meta = metaRessource('ventes');
    const fixture = TestBed.createComponent(ApjPageConsulteComponent);
    fixture.componentRef.setInput('resource', meta);
    fixture.componentRef.setInput('id', 'V-3');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/ventes/V-3')
      .flush({
        parent: { id: 'V-3', etat: 11, designation: 'Vente validée' },
        details: [],
      });
    fixture.detectChanges(false);

    expect(fixture.componentInstance.estModifiable({ id: 'V-3', etat: 11 })).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain('Modifier');
    expect(fixture.nativeElement.textContent).not.toContain('Valider');
    expect(fixture.nativeElement.textContent).not.toContain('Supprimer');
    expect(fixture.nativeElement.textContent).toContain('Annuler');
    fixture.destroy();
  });

  it('affiche le bouton Modifier et les actions de brouillon sur une fiche créée', () => {
    const meta = metaRessource('ventes');
    const fixture = TestBed.createComponent(ApjPageConsulteComponent);
    fixture.componentRef.setInput('resource', meta);
    fixture.componentRef.setInput('id', 'V-4');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/ventes/V-4')
      .flush({
        parent: { id: 'V-4', etat: 1, designation: 'Vente brouillon' },
        details: [],
      });
    fixture.detectChanges(false);

    expect(fixture.componentInstance.estModifiable({ id: 'V-4', etat: 1 })).toBe(true);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Modifier');
    expect(text).toContain('Valider');
    expect(text).toContain('Annuler');
    expect(text).toContain('Supprimer');
    fixture.destroy();
  });
});
