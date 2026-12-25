import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { apiProblemMessage, toApiProblem } from './core/api/api-error';
import { AuthService } from './core/api/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly title = signal('commune');
  readonly deconnexionEnCours = signal(false);
  readonly erreurDeconnexion = signal('');

  deconnecter(): void {
    if (this.deconnexionEnCours()) return;

    this.deconnexionEnCours.set(true);
    this.erreurDeconnexion.set('');
    this.auth.deconnecter().subscribe({
      next: () => {
        this.deconnexionEnCours.set(false);
        void this.router.navigate(['/login']);
      },
      error: (error: unknown) => {
        this.deconnexionEnCours.set(false);
        this.erreurDeconnexion.set(apiProblemMessage(toApiProblem(error)));
      },
    });
  }
}
