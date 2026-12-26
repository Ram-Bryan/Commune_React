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
  private readonly liste: ApjResourceDefinition[] = [];

  constructor(@Inject(APJ_RESOURCE_REGISTRY) registry: readonly ApjResourceDefinition[]) {
    for (const resource of registry) {
      for (const existante of this.liste) {
        if (existante.name === resource.name) {
          throw new Error(`Description APJ dupliquée : ${resource.name}`);
        }
      }
      this.liste.push(resource);
    }
  }

  ressourcesListables(): ApjResourceDefinition[] {
    const resultat: ApjResourceDefinition[] = [];
    for (const resource of this.liste) {
      if (resource.capabilities?.list === true && resource.pages.recherche) {
        resultat.push(resource);
      }
    }
    return resultat;
  }

  premiereRessourceListable(): string | null {
    const listables = this.ressourcesListables();
    return listables.length ? listables[0].name : null;
  }

  trouver<T extends object = Record<string, unknown>>(name: string): ResourceMeta<T> | undefined {
    for (const resource of this.liste) {
      if (resource.name === name) {
        return this.typer<T>(resource);
      }
    }
    return undefined;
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
