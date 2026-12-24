import { Inject, Injectable, InjectionToken } from '@angular/core';
import { ResourceMeta } from '../models';

export const APJ_RESOURCE_REGISTRY = new InjectionToken<readonly ResourceMeta[]>(
  'APJ_RESOURCE_REGISTRY',
  { providedIn: 'root', factory: () => [] },
);

/** Accès aux descriptions locales des ressources APJ. */
@Injectable({ providedIn: 'root' })
export class ApjMetaService {
  private readonly resources = new Map<string, ResourceMeta>();

  constructor(@Inject(APJ_RESOURCE_REGISTRY) registry: readonly ResourceMeta[]) {
    for (const resource of registry) {
      if (this.resources.has(resource.name)) {
        throw new Error(`Description APJ dupliquée : ${resource.name}`);
      }
      this.resources.set(resource.name, resource);
    }
  }

  trouver(name: string): ResourceMeta | undefined {
    return this.resources.get(name);
  }

  obtenir(name: string): ResourceMeta {
    const resource = this.trouver(name);
    if (!resource) {
      throw new Error(`Ressource APJ inconnue : ${name}`);
    }
    return resource;
  }
}
