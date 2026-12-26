import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, convertToParamMap, provideRouter } from '@angular/router';
import { ApjActionBarComponent } from './components/apj-action-bar.component';
import { ApjFormulaireComponent } from './components/apj-formulaire.component';
import { ApjLookupComponent } from './components/apj-lookup.component';
import { ApjPageRechercheComponent } from './components/apj-page-recherche.component';
import { ApjPageConsulteComponent } from './components/apj-page-consulte.component';
import { actionsSelonCapacites } from './components/apj-field-mapping';
import { ApjPageInsertMultipleComponent } from './components/apj-page-insert-multiple.component';
import { champsDuMeta } from './components/apj-field-mapping';
import { ActionMeta, ChampVue, ResourceMeta } from './models';
import { ApjActionService, ApjLookupService, ApjResourceService } from './services';
import { APJ_RESOURCE_REGISTRY } from './services';
import { ApjRechercheComponent } from '../affichage/apj-recherche.component';
import { fokontanyMeta } from '../../features/commune/fokontany.meta';
import { acteMeta } from '../../features/commune/acte.meta';
import { actePersonneMeta } from '../../features/commune/acte-personne.meta';
import { logementMeta } from '../../features/commune/logement.meta';
import { communeMeta } from '../../features/commune/commune.meta';
import { apjResourceGuard } from './apj-resource.guard';

interface TestRow {
  id: string;
  nom: string;
  population: number | null;
  dateCreation: string | null;
  active: boolean;
}

const resource: ResourceMeta<TestRow> = {
  name: 'test',
  label: 'Test',
  endpoint: '/tests',
  fields: [
    { name: 'id', label: 'ID', type: 'text' },
    {
      name: 'nom',
      label: 'Nom',
      type: 'text',
      validations: [{ type: 'maxLength', valeur: 20, message: 'Trop long.' }],
    },
    { name: 'population', label: 'Population', type: 'number' },
    { name: 'dateCreation', label: 'Date', type: 'date' },
    { name: 'active', label: 'Actif', type: 'checkbox' },
  ],
  pages: {
    recherche: {
      title: 'Tests',
      criteria: [{ name: 'nom' }],
      columns: [{ key: 'id' }, { key: 'nom' }],
      pageSize: 10,
    },
  },
};

const guardedResource: ResourceMeta<TestRow> = {
  ...resource,
  capabilities: { list: true, read: true, create: true, update: true },
  pages: {
    ...resource.pages,
    consulte: { title: 'Test', fields: [] },
    insert: { title: 'Test', form: { fields: [] } },
  },
};

const detailResource: ResourceMeta<never> = {
  name: 'acte-personne',
  label: 'Personne liée',
  endpoint: '/acte-personnes',
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
    { name: 'idacte', label: 'Acte', type: 'text' },
    {
      name: 'personne',
      label: 'Personne',
      type: 'text',
      validations: [{ type: 'required', message: 'La personne est obligatoire.' }],
    },
  ],
  pages: {},
};

const masterDetailResource: ResourceMeta<never> = {
  name: 'actes',
  label: 'Acte',
  endpoint: '/actes',
  masterDetail: {
    detailResource: 'acte-personne',
    parentLinkField: 'idacte',
    minRows: 1,
    maxRows: 3,
  },
  fields: [
    {
      name: 'reference',
      label: 'Référence',
      type: 'text',
      validations: [{ type: 'required', message: 'La référence est obligatoire.' }],
    },
  ],
  pages: {
    consulte: {
      title: (row) => String((row as unknown as { reference?: string }).reference ?? 'Acte'),
      fields: [{ name: 'reference', label: 'Référence' }],
    },
    insertMultiple: {
      title: 'Nouvel acte',
      editTitle: 'Modifier l’acte',
      parentForm: { fields: [{ name: 'reference', required: true }] },
      detailTitle: 'Personne',
      detailFields: [
        { name: 'id', visible: false, submit: false },
        { name: 'idacte', visible: false, submit: false },
        { name: 'personne', required: true },
      ],
    },
  },
};

const champsFormulaire: readonly ChampVue[] = [
  { name: 'id', visible: false, submit: false },
  { name: 'nom', required: true },
  { name: 'population' },
  { name: 'dateCreation' },
  { name: 'active' },
];

describe('APJ core', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: APJ_RESOURCE_REGISTRY,
          useValue: [
            guardedResource,
            masterDetailResource,
            detailResource,
          ],
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('charge la liste, recherche et change de page avec les bons paramètres', () => {
    const component = new ApjPageRechercheComponent<TestRow>(TestBed.inject(ApjResourceService));
    component.resource = resource;
    component.ngOnInit();

    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/tests' &&
          request.params.get('page') === '1' &&
          request.params.get('pageSize') === '10',
      )
      .flush({ rows: [], page: 1, pageSize: 10, total: 0 });

    component.rechercher({ nom: ' Alpha ' });
    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/tests' &&
          request.params.get('nom') === 'Alpha' &&
          request.params.get('page') === '1',
      )
      .flush({ rows: [], page: 1, pageSize: 10, total: 0 });

    component.allerPage(2);
    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/tests' &&
          request.params.get('nom') === 'Alpha' &&
          request.params.get('page') === '2',
      )
      .flush({ rows: [], page: 2, pageSize: 10, total: 0 });

    component.changerTaillePage(50);
    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/tests' &&
          request.params.get('pageSize') === '50' &&
          request.params.get('page') === '1',
      )
      .flush({ rows: [], page: 1, pageSize: 50, total: 0 });

    component.trier('nom');
    http
      .expectOne(
        (request) => request.params.get('sort') === 'nom' && request.params.get('order') === 'asc',
      )
      .flush({ rows: [], page: 1, pageSize: 50, total: 0 });

    component.trier('nom');
    http
      .expectOne(
        (request) => request.params.get('sort') === 'nom' && request.params.get('order') === 'desc',
      )
      .flush({ rows: [], page: 1, pageSize: 50, total: 0 });
    component.ngOnDestroy();
  });

  it('prépare des filtres date/nombre et un lookup pour la recherche Acte', () => {
    const criteres = champsDuMeta(
      acteMeta,
      acteMeta.pages.recherche?.criteria ?? [],
    );
    expect(criteres.find((champ) => champ.name === 'dateacte')?.type).toBe('date');
    expect(criteres.find((champ) => champ.name === 'montant')?.type).toBe('number');
    expect(criteres.find((champ) => champ.name === 'idtypeacte')?.lookup?.resource)
      .toBe('types-actes');

    const recherche = new ApjRechercheComponent();
    recherche.champs = criteres;
    let resultat: Record<string, string> | undefined;
    recherche.rechercher.subscribe((valeurs) => (resultat = valeurs));
    recherche.mettreAJour('dateacte', '2026-12-25');
    recherche.mettreAJour('montant', 0);
    recherche.mettreAJour('idtypeacte', 'AUTRE');
    recherche.soumettre();
    expect(resultat).toEqual({
      dateacte: '2026-12-25',
      montant: '0',
      idtypeacte: 'AUTRE',
    });
  });

  it('conserve les types du formulaire, omet le champ caché exclu et affiche les erreurs serveur', () => {
    const component = new ApjFormulaireComponent<TestRow>();
    component.resource = resource;
    component.champs = champsFormulaire;
    component.valeurs = {
      id: 'hidden-id',
      nom: 'Village',
      population: 1200,
      dateCreation: '2024-01-02',
      active: true,
    };
    component.ngOnChanges();

    expect(component.form.controls['population'].value).toBe(1200);
    expect(component.form.controls['dateCreation'].value).toBe('02/01/2024');
    expect(component.form.controls['active'].value).toBe(true);

    let payload: Record<string, unknown> | undefined;
    component.enregistrer.subscribe((value) => (payload = value));
    component.soumettre();
    expect(payload).toEqual({
      nom: 'Village',
      population: 1200,
      dateCreation: '2024-01-02',
      active: true,
    });

    component.serverErrors = { nom: ['Nom déjà utilisé.'] };
    component.ngOnChanges();
    expect(component.erreurs('nom')).toContain('Nom déjà utilisé.');
  });

  it('demande confirmation et appelle uniquement l’endpoint d’action explicite', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    const component = new ApjActionBarComponent<TestRow>(TestBed.inject(ApjActionService));
    const action: ActionMeta<TestRow> = {
      id: 'supprimer',
      label: 'Supprimer',
      endpoint: '/tests/{id}',
      method: 'DELETE',
      confirmation: 'Confirmer ?',
    };
    component.actions = [action];
    component.ligne = {
      id: 'a/b',
      nom: 'Village',
      population: null,
      dateCreation: null,
      active: true,
    };
    component.id = 'a/b';

    let succes = false;
    component.succes.subscribe(() => (succes = true));
    component.executer(action);

    const request = http.expectOne('/api/v1/tests/a%2Fb');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    expect(confirm).toHaveBeenCalledWith('Confirmer ?');
    expect(succes).toBe(true);

    confirm.mockReturnValue(false);
    component.executer(action);
    http.expectNone('/api/v1/tests/a%2Fb');
  });

  it('diffère la recherche de lookup, respecte le minimum et met en cache les résultats', () => {
    const service = TestBed.inject(ApjLookupService);
    const lookup = {
      resource: 'communes',
      valueField: 'idcommune',
      labelField: 'nom',
      searchFields: ['nom'],
      minChars: 2,
      limit: 20,
      debounceMs: 250,
    } as const;
    let tropCourt: readonly { value: string; label: string }[] = [];
    service.rechercher(lookup, 'A').subscribe((items) => (tropCourt = items));
    expect(tropCourt).toEqual([]);
    http.expectNone('/api/v1/apj/lookups/communes');

    vi.useFakeTimers();
    try {
      let resultat: readonly { value: string; label: string }[] = [];
      service.rechercher(lookup, 'An').subscribe((items) => (resultat = items));
      vi.advanceTimersByTime(249);
      http.expectNone('/api/v1/apj/lookups/communes');
      vi.advanceTimersByTime(1);
      http
        .expectOne(
          (request) =>
            request.url === '/api/v1/apj/lookups/communes' &&
            request.params.get('q') === 'An' &&
            request.params.get('limit') === '20',
        )
        .flush({ items: [{ value: 'C01', label: 'Analamanga' }] });
      expect(resultat).toEqual([{ value: 'C01', label: 'Analamanga' }]);

      let cache: readonly { value: string; label: string }[] = [];
      service.rechercher(lookup, 'An').subscribe((items) => (cache = items));
      expect(cache).toEqual([{ value: 'C01', label: 'Analamanga' }]);
      http.expectNone('/api/v1/apj/lookups/communes');
    } finally {
      vi.useRealTimers();
    }
  });

  it('charge les lookups personnes et types d’actes depuis la liste blanche', () => {
    const service = TestBed.inject(ApjLookupService);
    let personnes: readonly { value: string; label: string }[] = [];
    let types: readonly { value: string; label: string }[] = [];

    vi.useFakeTimers();
    try {
      service.rechercher(
        {
          resource: 'personnes',
          valueField: 'id',
          labelField: 'nomcomplet',
          searchFields: ['nomcomplet'],
          minChars: 2,
          debounceMs: 0,
        },
        'Rak',
      ).subscribe((items) => (personnes = items));
      vi.advanceTimersByTime(1);
      http
        .expectOne('/api/v1/apj/lookups/personnes?q=Rak&limit=20')
        .flush({ items: [{ value: 'PER001', label: 'Rakoto Jean' }] });

      service.rechercher(
        {
          resource: 'types-actes',
          valueField: 'id',
          labelField: 'nom',
          searchFields: ['nom'],
          minChars: 2,
          debounceMs: 0,
        },
        'Naissance',
      ).subscribe((items) => (types = items));
      vi.advanceTimersByTime(1);
      http
        .expectOne('/api/v1/apj/lookups/types-actes?q=Naissance&limit=20')
        .flush({ items: [{ value: 'NAISSANCE', label: 'Acte de naissance' }] });

      expect(personnes).toEqual([{ value: 'PER001', label: 'Rakoto Jean' }]);
      expect(types).toEqual([{ value: 'NAISSANCE', label: 'Acte de naissance' }]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('annule la recherche remplacée, sélectionne un résultat et affiche les erreurs', () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(ApjLookupComponent);
      fixture.componentRef.setInput('lookup', {
        resource: 'communes',
        valueField: 'idcommune',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        debounceMs: 250,
      });
      fixture.componentRef.setInput('label', 'Commune');
      fixture.detectChanges(false);

      const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
      const selectionnes: unknown[] = [];
      fixture.componentInstance.valeurChange.subscribe((value) => selectionnes.push(value));
      input.value = 'An';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.value = 'Anal';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      vi.advanceTimersByTime(250);

      http
        .expectOne(
          (request) =>
            request.url === '/api/v1/apj/lookups/communes' &&
            request.params.get('q') === 'Anal',
        )
        .flush({ items: [{ value: 'C01', label: 'Analamanga' }] });
      expect(fixture.componentInstance.resultats).toEqual([
        { value: 'C01', label: 'Analamanga' },
      ]);

      fixture.componentInstance.selectionner({ value: 'C01', label: 'Analamanga' });
      fixture.detectChanges(false);
      expect(selectionnes).toContain('C01');
      expect(fixture.componentInstance.texte).toBe('Analamanga');

      input.value = 'Erreur';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      vi.advanceTimersByTime(250);
      http
        .expectOne('/api/v1/apj/lookups/communes?q=Erreur&limit=20')
        .flush(
          { status: 403, title: 'Accès refusé', detail: 'Lookup interdit.' },
          { status: 403, statusText: 'Forbidden' },
        );
      expect(fixture.componentInstance.erreur).toBe('Lookup interdit.');
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('préremplit le lookup commune en modification et soumet la nouvelle clé', () => {
    const fixture = TestBed.createComponent(ApjFormulaireComponent);
    fixture.componentRef.setInput('resource', fokontanyMeta);
    fixture.componentRef.setInput('champs', fokontanyMeta.pages.insert!.form.fields);
    fixture.componentRef.setInput('valeurs', {
      id: 'FOK01',
      idcommune: 'COM01',
      communelib: 'Commune initiale',
      nom: 'Quartier',
    });
    fixture.detectChanges(false);

    const lookupDebug = fixture.debugElement.query(By.directive(ApjLookupComponent));
    const lookup = lookupDebug.componentInstance as ApjLookupComponent;
    expect(lookup.texte).toBe('Commune initiale');
    lookup.selectionner({ value: 'COM02', label: 'Nouvelle commune' });
    expect(fixture.componentInstance.form.controls['idcommune'].value).toBe('COM02');

    let payload: Record<string, unknown> | undefined;
    fixture.componentInstance.enregistrer.subscribe((value) => (payload = value));
    fixture.componentInstance.soumettre();
    expect(payload).toEqual({ idcommune: 'COM02', nom: 'Quartier' });

    let resultat: { id: string; idcommune: string; nom: string } | undefined;
    TestBed.inject(ApjResourceService)
      .creer(fokontanyMeta, payload!)
      .subscribe((value) => (resultat = value));
    const request = http.expectOne('/api/v1/apj/fokontany');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ idcommune: 'COM02', nom: 'Quartier' });
    request.flush({ id: 'FOK01', idcommune: 'COM02', nom: 'Quartier' });
    expect(resultat).toEqual({ id: 'FOK01', idcommune: 'COM02', nom: 'Quartier' });
    fixture.destroy();
  });

  it('parcourt la liste et la fiche Acte via les endpoints génériques', () => {
    const service = TestBed.inject(ApjResourceService);
    let liste: unknown;
    let fiche: unknown;

    service.rechercher(acteMeta, {}, 1, 25).subscribe((value) => (liste = value));
    const requestListe = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/actes' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '25',
    );
    requestListe.flush({
      rows: [{ id: 'ACT001', idtypeacte: 'NAISSANCE', dateacte: '2010-01-20' }],
      page: 1,
      pageSize: 25,
      total: 1,
    });
    expect(liste).toBeTruthy();

    service.obtenirMaitreDetail(acteMeta, 'ACT001').subscribe((value) => (fiche = value));
    const requestFiche = http.expectOne('/api/v1/apj/actes/ACT001');
    expect(requestFiche.request.method).toBe('GET');
    requestFiche.flush({
      parent: {
        id: 'ACT001',
        idtypeacte: 'NAISSANCE',
        idcommune: 'COM001',
        iddemandeur: 'PER001',
        dateacte: '2010-01-20',
        dateevenement: '2010-01-10',
        idlogement: 'LOG001',
        designation: null,
      },
      details: [{ id: 'APE001', idacte: 'ACT001', idpersonne: 'PER001' }],
    });
    expect(fiche).toMatchObject({
      parent: { id: 'ACT001', idtypeacte: 'NAISSANCE' },
      details: [{ idpersonne: 'PER001' }],
    });

    let reponseMultiple: unknown;
    service
      .sauvegarderMaitreDetail(acteMeta, null, {
        parent: {
          idtypeacte: 'AUTRE',
          idcommune: 'COM001',
          iddemandeur: 'PER001',
          dateacte: '2026-12-25',
        },
        lignesAjoutees: [{ idpersonne: 'PER001' }],
        lignesModifiees: [],
        lignesSupprimees: [],
      })
      .subscribe((value) => (reponseMultiple = value));
    const requestMultiple = http.expectOne(
      '/api/v1/apj/actes/actions/save-with-details',
    );
    expect(requestMultiple.request.method).toBe('POST');
    expect(requestMultiple.request.body).toMatchObject({
      lignesAjoutees: [{ idpersonne: 'PER001' }],
    });
    requestMultiple.flush({
      parent: { id: 'ACT000011', idtypeacte: 'AUTRE' },
      details: [{ id: 'APE000012', idacte: 'ACT000011', idpersonne: 'PER001' }],
    });
    expect(reponseMultiple).toMatchObject({
      parent: { id: 'ACT000011' },
      details: [{ idpersonne: 'PER001' }],
    });
  });

  it('affiche une fiche maître/détail avec ses lignes détail génériques', () => {
    const fixture = TestBed.createComponent(ApjPageConsulteComponent);
    fixture.componentRef.setInput('resource', masterDetailResource);
    fixture.componentRef.setInput('id', 'ACT001');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/actes/ACT001')
      .flush({
        parent: { id: 'ACT001', reference: 'R-1' },
        details: [{ id: 'AP1', idacte: 'ACT001', personne: 'P1' }],
      });
    fixture.detectChanges(false);

    const component = fixture.componentInstance as ApjPageConsulteComponent<Record<string, unknown>>;
    expect(component.state.value()).toEqual({ id: 'ACT001', reference: 'R-1' });
    expect(component.details()).toEqual([{ id: 'AP1', idacte: 'ACT001', personne: 'P1' }]);
    expect(fixture.nativeElement.textContent).toContain('Personne : P1');
    fixture.destroy();
  });

  it('déclare le pilote Acte comme maître/détail avec ses lookups', () => {
    const acte = acteMeta;
    const personne = actePersonneMeta;

    expect(acte.masterDetail).toEqual({
      detailResource: 'acte-personne',
      parentLinkField: 'idacte',
      minRows: 1,
    });
    expect(acte.pages.insertMultiple?.detailFields).toContainEqual(
      expect.objectContaining({ name: 'idpersonne', required: true }),
    );
    expect(
      acte.fields.find((champ) => champ.name === 'idtypeacte')?.lookup?.resource,
    ).toBe('types-actes');
    expect(
      acte.fields.find((champ) => champ.name === 'iddemandeur')?.lookup?.resource,
    ).toBe('personnes');
    expect(personne.fields.find((champ) => champ.name === 'idpersonne')?.lookup?.resource)
      .toBe('personnes');
  });

  it('déclare Commune comme ressource simple avec Nom obligatoire', () => {
    const nom = communeMeta.fields.find((champ) => champ.name === 'nom');
    expect(nom?.validations).toContainEqual({
      type: 'required',
      message: 'Le nom de la commune est obligatoire.',
    });
    expect(communeMeta.pages.insert?.form.fields).toContainEqual(
      expect.objectContaining({ name: 'nom', required: true }),
    );
  });

  it('déclare Logement avec un lookup Fokontany et des coordonnées nullables', () => {
    expect(logementMeta.endpoint).toBe('/apj/logements');
    expect(
      logementMeta.fields.find((champ) => champ.name === 'idfokontany')?.lookup?.resource,
    ).toBe('fokontany');
    expect(
      logementMeta.pages.consulte?.lists?.[0].items({
        id: 'LOG001',
        idfokontany: 'FOK001',
        nom: 'Maison',
        longitude: null,
        latitude: null,
        occupants: [
          {
            idpersonne: 'PER001',
            nom: 'Rabe',
            prenom: 'Jean',
            personne: 'Rabe Jean',
          },
        ],
      }),
    ).toEqual([{ label: 'Rabe Jean', detail: 'PER001' }]);
    expect(
      logementMeta.fields.find((champ) => champ.name === 'longitude')?.validations,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'min', valeur: -180 }),
        expect.objectContaining({ type: 'max', valeur: 180 }),
      ]),
    );
  });

  it('refuse une ressource inconnue, une capacité désactivée et un identifiant invalide', () => {
    const router = TestBed.inject(Router);
    const verifier = (
      resourceName: string,
      capability: string,
      id?: string,
      requiresId = false,
    ) =>
      TestBed.runInInjectionContext(() =>
        apjResourceGuard(
          {
            data: { apjCapability: capability, apjRequiresId: requiresId },
            paramMap: convertToParamMap({ resource: resourceName, ...(id ? { id } : {}) }),
          } as unknown as ActivatedRouteSnapshot,
          { url: '/' } as RouterStateSnapshot,
        ),
      );

    const inconnue = verifier('absente', 'read');
    expect(inconnue).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(inconnue as UrlTree)).toContain('cause=ressource-inconnue');

    const interdite = verifier('test', 'delete');
    expect(interdite).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(interdite as UrlTree)).toContain('cause=action-interdite');

    const idAbsent = verifier('test', 'read', undefined, true);
    expect(idAbsent).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(idAbsent as UrlTree)).toContain('cause=id-invalide');

    const idInvalide = verifier('test', 'read', '!invalide', true);
    expect(idInvalide).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(idInvalide as UrlTree)).toContain('cause=id-invalide');

    expect(verifier('test', 'read', 'ABC-123', true)).toBe(true);
  });

  it('masque les actions de suppression quand la capacité delete est désactivée', () => {
    const suppression: ActionMeta<TestRow> = {
      id: 'supprimer',
      label: 'Supprimer',
      endpoint: '/tests/{id}',
      method: 'DELETE',
    };

    expect(actionsSelonCapacites(guardedResource, [suppression])).toEqual([]);
    expect(
      actionsSelonCapacites(
        { ...guardedResource, capabilities: { ...guardedResource.capabilities, delete: true } },
        [suppression],
      ),
    ).toEqual([suppression]);
  });

  it('gère les lignes maître/détail et envoie un payload métier classé', () => {
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', masterDetailResource);
    fixture.componentRef.setInput('id', 'ACT001');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/actes/ACT001')
      .flush({
        parent: { reference: 'R-1' },
        details: [
          { id: 'AP1', idacte: 'ACT001', personne: 'P1' },
          { id: 'AP2', idacte: 'ACT001', personne: 'P2' },
        ],
      });
    fixture.detectChanges(false);

    const component = fixture.componentInstance;
    expect(component.details.length).toBe(2);
    const clePremiereLigne = component.cleLigne(component.details.at(0));
    component.changer(component.details.at(0), 'personne', '');
    component.enregistrer();
    http.expectNone('/api/v1/apj/actes/ACT001/actions/save-with-details');
    component.changer(component.parentForm, 'reference', 'R-2');
    component.changer(component.details.at(0), 'personne', 'P1 modifiée');
    component.supprimerLigne(1);
    expect(component.cleLigne(component.details.at(0))).toBe(clePremiereLigne);
    expect(component.peutSupprimer).toBe(false);
    expect(() => component.supprimerLigne(0)).toThrow('Le nombre minimum de lignes est atteint.');
    component.ajouterLigne();
    component.changer(component.details.at(1), 'personne', 'P3');
    component.ajouterLigne();
    component.changer(component.details.at(2), 'personne', 'P4');
    expect(component.peutAjouter).toBe(false);
    expect(() => component.ajouterLigne()).toThrow('Le nombre maximum de lignes est atteint.');

    let parentSauvegarde: Record<string, unknown> | undefined;
    component.sauvegarde.subscribe((parent) => (parentSauvegarde = parent));
    component.enregistrer();
    const request = http.expectOne('/api/v1/apj/actes/ACT001/actions/save-with-details');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      parent: { reference: 'R-2' },
      lignesAjoutees: [{ personne: 'P3' }, { personne: 'P4' }],
      lignesModifiees: [{ id: 'AP1', personne: 'P1 modifiée' }],
      lignesSupprimees: ['AP2'],
    });
    request.flush({
      parent: { id: 'ACT001', reference: 'R-2' },
      details: [
        { id: 'AP1', idacte: 'ACT001', personne: 'P1 modifiée' },
        { id: 'AP3', idacte: 'ACT001', personne: 'P3' },
      ],
    });
    expect(parentSauvegarde).toEqual({ id: 'ACT001', reference: 'R-2' });
    fixture.destroy();
  });
});
