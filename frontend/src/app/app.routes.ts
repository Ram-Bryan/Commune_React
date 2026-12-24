import { Routes } from '@angular/router';
import { CommunesPageComponent } from './features/commune/communes-page.component';
import { CommuneFormPageComponent } from './features/commune/commune-form-page.component';
import { CommuneDetailPageComponent } from './features/commune/commune-detail-page.component';
import { authGuard } from './core/api/auth.guard';
import { LoginPageComponent } from './core/api/login-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'commune/communes' },
  { path: 'login', component: LoginPageComponent },
  { path: 'commune/communes', component: CommunesPageComponent, canActivate: [authGuard] },
  { path: 'commune/communes/nouvelle', component: CommuneFormPageComponent, canActivate: [authGuard] },
  { path: 'commune/communes/:id/modifier', component: CommuneFormPageComponent, canActivate: [authGuard] },
  { path: 'commune/communes/:id', component: CommuneDetailPageComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'commune/communes' },
];
