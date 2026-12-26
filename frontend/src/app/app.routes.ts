import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard } from './core/api/auth.guard';
import { LoginPageComponent } from './core/api/login-page.component';
import { apjResourceGuard } from './core/apj/apj-resource.guard';
import { ApjResourcePageComponent, ApjRouteErrorComponent } from './core/apj/components';
import { ApjMetaService } from './core/apj/services';

function redirectionAccueil(): string {
  const metadata = inject(ApjMetaService);
  const nom = metadata.premiereRessourceListable();
  return nom ? `/apj/${encodeURIComponent(nom)}` : '/apj/erreur?cause=route-inconnue';
}

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: redirectionAccueil },
  { path: 'login', component: LoginPageComponent },
  {
    path: 'apj/erreur',
    component: ApjRouteErrorComponent,
    canActivate: [authGuard],
  },
  {
    path: 'apj/:resource/:id/modifier',
    component: ApjResourcePageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjView: 'edit', apjCapability: 'update', apjRequiresId: true },
  },
  {
    path: 'apj/:resource/nouvelle',
    component: ApjResourcePageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjView: 'create', apjCapability: 'create' },
  },
  {
    path: 'apj/:resource/:id',
    component: ApjResourcePageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjView: 'detail', apjCapability: 'read', apjRequiresId: true },
  },
  {
    path: 'apj/:resource',
    component: ApjResourcePageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjView: 'list', apjCapability: 'list' },
  },
  { path: '**', redirectTo: 'apj/erreur?cause=route-inconnue' },
];
