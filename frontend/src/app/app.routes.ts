import { Routes } from '@angular/router';
import { authGuard } from './core/api/auth.guard';
import { LoginPageComponent } from './core/api/login-page.component';
import {
  apjProtectedGuard,
  apjProtectedResourceGuard,
} from './core/apj/apj-protected.guard';
import { ApjResourcePageComponent, ApjRouteErrorComponent } from './core/apj/components';
import { LayoutComponent } from './layout.component';
import { CartePageComponent } from './features/carte/carte-page.component';
import { DashboardPageComponent } from './features/dashboard/dashboard-page.component';
import { ActeSaisiePageComponent } from './features/commune/acte-saisie-page.component';
import { TypeActePageComponent } from './features/commune/type-acte-page.component';
import { AppearancePageComponent } from './features/appearance/appearance-page.component';

function redirectionAccueil(): string {
  return '/dashboard';
}

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: redirectionAccueil },
  { path: 'login', component: LoginPageComponent },
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: 'dashboard',
        component: DashboardPageComponent,
        canActivate: [apjProtectedGuard],
      },
      {
        path: 'carte',
        component: CartePageComponent,
        canActivate: [apjProtectedGuard],
      },
      {
        path: 'apparence',
        component: AppearancePageComponent,
        canActivate: [apjProtectedGuard],
      },
      {
        path: 'apj/erreur',
        component: ApjRouteErrorComponent,
        canActivate: [authGuard],
      },
      // Routes dédiées de saisie Acte, déclarées avant les routes génériques.
      {
        path: 'apj/actes/nouvelle',
        component: ActeSaisiePageComponent,
        canActivate: [apjProtectedResourceGuard],
        data: { apjView: 'create', apjResource: 'actes', apjCapability: 'create' },
      },
      {
        path: 'apj/actes/:id/modifier',
        component: ActeSaisiePageComponent,
        canActivate: [apjProtectedResourceGuard],
        data: {
          apjView: 'edit',
          apjResource: 'actes',
          apjCapability: 'update',
          apjRequiresId: true,
        },
      },
      // Routes dédiées de configuration d'un type d'acte, avant les routes génériques.
      {
        path: 'apj/types-actes/nouvelle',
        component: TypeActePageComponent,
        canActivate: [apjProtectedResourceGuard],
        data: { apjView: 'create', apjResource: 'types-actes', apjCapability: 'create' },
      },
      {
        path: 'apj/types-actes/:id/modifier',
        component: TypeActePageComponent,
        canActivate: [apjProtectedResourceGuard],
        data: {
          apjView: 'edit',
          apjResource: 'types-actes',
          apjCapability: 'update',
          apjRequiresId: true,
        },
      },
      {
        path: 'apj/:resource/:id/modifier',
        component: ApjResourcePageComponent,
        canActivate: [apjProtectedResourceGuard],
        data: { apjView: 'edit', apjCapability: 'update', apjRequiresId: true },
      },
      {
        path: 'apj/:resource/nouvelle',
        component: ApjResourcePageComponent,
        canActivate: [apjProtectedResourceGuard],
        data: { apjView: 'create', apjCapability: 'create' },
      },
      {
        path: 'apj/:resource/:id',
        component: ApjResourcePageComponent,
        canActivate: [apjProtectedResourceGuard],
        data: { apjView: 'detail', apjCapability: 'read', apjRequiresId: true },
      },
      {
        path: 'apj/:resource',
        component: ApjResourcePageComponent,
        canActivate: [apjProtectedResourceGuard],
        data: { apjView: 'list', apjCapability: 'list' },
      },
      { path: '**', redirectTo: 'apj/erreur?cause=route-inconnue' },
    ],
  },
  { path: '**', redirectTo: 'apj/erreur?cause=route-inconnue' },
];
