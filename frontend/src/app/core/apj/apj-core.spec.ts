import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, convertToParamMap, provideRouter } from '@angular/router';
import { ApjActionBarComponent } from './components/apj-action-bar.component';
import { ApjFormulaireComponent } from './components/apj-formulaire.component';
import { ApjLookupComponent } from './components/apj-lookup.component';
import { ApjPageRechercheComponent } from './components/apj-page-recherche.component';
import { actionsSelonCapacites } from './components/apj-field-mapping';
import { ActionMeta, ChampVue, ResourceMeta } from './models';
import { ApjActionService, ApjLookupService, ApjResourceService } from './services';
import { APJ_RESOURCE_REGISTRY } from './services';
import { fokontanyMeta } from '../../features/commune/fokontany.meta';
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
        { provide: APJ_RESOURCE_REGISTRY, useValue: [guardedResource] },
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
    expect(component.form.controls['dateCreation'].value).toBe('2024-01-02');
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
    const request = http.expectOne('/api/v1/fokontany');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ idcommune: 'COM02', nom: 'Quartier' });
    request.flush({ id: 'FOK01', idcommune: 'COM02', nom: 'Quartier' });
    expect(resultat).toEqual({ id: 'FOK01', idcommune: 'COM02', nom: 'Quartier' });
    fixture.destroy();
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
});
