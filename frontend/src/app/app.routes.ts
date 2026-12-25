import { Routes } from '@angular/router';
import { CommunesPageComponent } from './features/commune/communes-page.component';
import { CommuneFormPageComponent } from './features/commune/commune-form-page.component';
import { CommuneDetailPageComponent } from './features/commune/commune-detail-page.component';
import { authGuard } from './core/api/auth.guard';
import { LoginPageComponent } from './core/api/login-page.component';
import { apjResourceGuard } from './core/apj/apj-resource.guard';
import { ApjResourcePageComponent, ApjRouteErrorComponent } from './core/apj/components';
import { FokontanyPageComponent } from './features/commune/fokontany-page.component';
import { FokontanyFormPageComponent } from './features/commune/fokontany-form-page.component';
import { FokontanyDetailPageComponent } from './features/commune/fokontany-detail-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'apj/commune' },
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
  {
    path: 'commune/communes',
    component: CommunesPageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjResource: 'commune', apjCapability: 'list' },
  },
  {
    path: 'commune/communes/nouvelle',
    component: CommuneFormPageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjResource: 'commune', apjCapability: 'create' },
  },
  {
    path: 'commune/communes/:id/modifier',
    component: CommuneFormPageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjResource: 'commune', apjCapability: 'update', apjRequiresId: true },
  },
  {
    path: 'commune/communes/:id',
    component: CommuneDetailPageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjResource: 'commune', apjCapability: 'read', apjRequiresId: true },
  },
  {
    path: 'commune/fokontany',
    component: FokontanyPageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjResource: 'fokontany', apjCapability: 'list' },
  },
  {
    path: 'commune/fokontany/nouveau',
    component: FokontanyFormPageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjResource: 'fokontany', apjCapability: 'create' },
  },
  {
    path: 'commune/fokontany/:id/modifier',
    component: FokontanyFormPageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjResource: 'fokontany', apjCapability: 'update', apjRequiresId: true },
  },
  {
    path: 'commune/fokontany/:id',
    component: FokontanyDetailPageComponent,
    canActivate: [authGuard, apjResourceGuard],
    data: { apjResource: 'fokontany', apjCapability: 'read', apjRequiresId: true },
  },
  { path: '**', redirectTo: 'apj/erreur?cause=route-inconnue' },
];
