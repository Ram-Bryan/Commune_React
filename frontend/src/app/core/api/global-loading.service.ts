import { computed, Injectable, signal } from '@angular/core';
import { Observable, finalize } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class GlobalLoadingService {
  private readonly requestsEnCours = signal(0);
  readonly enCours = computed(() => this.requestsEnCours() > 0);

  suivre<T>(request: Observable<T>): Observable<T> {
    this.requestsEnCours.update((count) => count + 1);
    return request.pipe(
      finalize(() => this.requestsEnCours.update((count) => count - 1)),
    );
  }
}
