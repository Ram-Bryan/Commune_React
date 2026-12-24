import { Inject, Injectable, InjectionToken } from '@angular/core';
import { ResourceMeta } from '../models';

export type ApjResourceDefinition = ResourceMeta<never>;

export const APJ_RESOURCE_REGISTRY = new InjectionToken<readonly ApjResourceDefinition[]>(
  'APJ_RESOURCE_REGISTRY',
  { providedIn: 'root', factory: () => [] },
);

/** Accès aux descriptions locales des ressources APJ. */
@Injectable({ providedIn: 'root' })
export class ApjMetaService {
  private readonly resources = new Map<string, ApjResourceDefinition>();

  constructor(@Inject(APJ_RESOURCE_REGISTRY) registry: readonly ApjResourceDefinition[]) {
    for (const resource of registry) {
      if (this.resources.has(resource.name)) {
        throw new Error(`Description APJ dupliquée : ${resource.name}`);
      }
      this.resources.set(resource.name, resource);
    }
  }

  trouver<T extends object = Record<string, unknown>>(name: string): ResourceMeta<T> | undefined {
    const resource = this.resources.get(name);
    return resource ? this.typer<T>(resource) : undefined;
  }

  obtenir<T extends object = Record<string, unknown>>(name: string): ResourceMeta<T> {
    const resource = this.trouver<T>(name);
    if (!resource) {
      throw new Error(`Ressource APJ inconnue : ${name}`);
    }
    return resource;
  }

  private typer<T extends object>(resource: ApjResourceDefinition): ResourceMeta<T> {
    return resource as ResourceMeta<T>;
  }
}
