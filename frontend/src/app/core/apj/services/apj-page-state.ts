import { signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { ApiProblem } from '../../api/api.models';
import { toApiProblem } from '../../api/api-error';

/** État de chargement réutilisable qui annule toute requête remplacée. */
export class ApjPageState<T> {
  readonly value = signal<T | null>(null);
  readonly loading = signal(false);
  readonly error = signal<ApiProblem | null>(null);
  private request?: Subscription;

  executer(
    request: Observable<T>,
    onValue?: (value: T) => void,
    onError?: (problem: ApiProblem) => void,
  ): void {
    this.request?.unsubscribe();
    this.request = undefined;
    this.value.set(null);
    this.loading.set(true);
    this.error.set(null);
    this.request = request.subscribe({
      next: (value) => {
        this.value.set(value);
        onValue?.(value);
      },
      error: (error) => {
        const problem = toApiProblem(error);
        this.error.set(problem);
        onError?.(problem);
        this.loading.set(false);
      },
      complete: () => this.loading.set(false),
    });
  }

  effacerErreur(): void {
    this.error.set(null);
  }

  annuler(): void {
    this.request?.unsubscribe();
    this.request = undefined;
    this.loading.set(false);
  }

  reinitialiser(): void {
    this.annuler();
    this.value.set(null);
    this.error.set(null);
  }
}
