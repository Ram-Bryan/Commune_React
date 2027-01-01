import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, GuardResult, Router } from '@angular/router';
import { ApjCapability } from './models';
import { ApjMetaService, ApjResourceDefinition } from './services';

const CAPACITIES: readonly ApjCapability[] = ['list', 'read', 'create', 'update', 'delete'];

/** Vérifie une capacité APJ sur les métadonnées déjà chargées. */
export function verifierAccesRessource(
  route: ActivatedRouteSnapshot,
  metadata: ApjMetaService,
  router: Router,
): GuardResult {
  const configuredName = route.data['apjResource'];
  const resourceName = route.paramMap.get('resource')
    ?? (typeof configuredName === 'string' ? configuredName : '');
  const capability = route.data['apjCapability'];

  if (!estCapacite(capability)) {
    return router.createUrlTree(['/apj/erreur'], {
      queryParams: { cause: 'configuration-invalide' },
    });
  }
  const action = capability;
  const resource = metadata.trouver<never>(resourceName);
  if (!resource) {
    return router.createUrlTree(['/apj/erreur'], {
      queryParams: { cause: 'ressource-inconnue', resource: resourceName },
    });
  }
  if (!capaciteDisponible(resource, action, metadata)) {
    return router.createUrlTree(['/apj/erreur'], {
      queryParams: { cause: 'action-interdite', resource: resourceName, action },
    });
  }

  if (route.data['apjRequiresId'] === true) {
    const id = route.paramMap.get('id');
    if (!id || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
      return router.createUrlTree(['/apj/erreur'], {
        queryParams: { cause: 'id-invalide', resource: resourceName },
      });
    }
  }
  return true;
}

export const apjResourceGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const metadata = inject(ApjMetaService);
  return verifierAccesRessource(route, metadata, router);
};

function capaciteDisponible(
  resource: ApjResourceDefinition | undefined,
  capability: ApjCapability,
  metadata: ApjMetaService,
): boolean {
  if (!resource || resource.capabilities?.[capability] !== true) return false;
  switch (capability) {
    case 'list':
      return !!resource.pages.recherche;
    case 'read':
      return !!resource.pages.consulte;
    case 'create':
    case 'update':
      if (resource.pages.insertMultiple) {
        const detailName = resource.masterDetail?.detailResource;
        return !!detailName && !!metadata.trouver<never>(detailName);
      }
      return !!resource.pages.insert;
    case 'delete':
      return true;
  }
}

function estCapacite(value: unknown): value is ApjCapability {
  return typeof value === 'string' && CAPACITIES.some((capacity) => capacity === value);
}
