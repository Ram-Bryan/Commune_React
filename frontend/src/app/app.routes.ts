import { Routes } from '@angular/router';
import { CommunesPageComponent } from './features/commune/communes-page.component';
import { CommuneFormPageComponent } from './features/commune/commune-form-page.component';
import { CommuneDetailPageComponent } from './features/commune/commune-detail-page.component';
import { authGuard } from './core/api/auth.guard';
import { LoginPageComponent } from './core/api/login-page.component';
import { FokontanyPageComponent } from './features/commune/fokontany-page.component';
import { FokontanyFormPageComponent } from './features/commune/fokontany-form-page.component';
import { FokontanyDetailPageComponent } from './features/commune/fokontany-detail-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'commune/communes' },
  { path: 'login', component: LoginPageComponent },
  { path: 'commune/communes', component: CommunesPageComponent, canActivate: [authGuard] },
  { path: 'commune/communes/nouvelle', component: CommuneFormPageComponent, canActivate: [authGuard] },
  { path: 'commune/communes/:id/modifier', component: CommuneFormPageComponent, canActivate: [authGuard] },
  { path: 'commune/communes/:id', component: CommuneDetailPageComponent, canActivate: [authGuard] },
  { path: 'commune/fokontany', component: FokontanyPageComponent, canActivate: [authGuard] },
  { path: 'commune/fokontany/nouveau', component: FokontanyFormPageComponent, canActivate: [authGuard] },
  { path: 'commune/fokontany/:id/modifier', component: FokontanyFormPageComponent, canActivate: [authGuard] },
  { path: 'commune/fokontany/:id', component: FokontanyDetailPageComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'commune/communes' },
];
