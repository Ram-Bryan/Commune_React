import { Component, Input } from '@angular/core';

@Component({
  selector: 'commune-loading-bar',
  standalone: true,
  template: '<div class="loading-bar" role="status"><span class="visually-hidden">{{ label }}</span></div>',
  styles: [
    `
      :host {
        position: fixed;
        z-index: 1000;
        inset: 0 0 auto;
        display: block;
        height: 3px;
        pointer-events: none;
      }

      .loading-bar {
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: color-mix(in srgb, var(--accent) 22%, transparent);
      }

      .loading-bar::after {
        display: block;
        width: 30%;
        height: 100%;
        background: var(--gold);
        content: "";
        animation: loading-bar-slide 1.2s ease-in-out infinite;
      }

      .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        clip-path: inset(50%);
      }

      @keyframes loading-bar-slide {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(400%);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .loading-bar::after {
          width: 100%;
          animation: none;
        }
      }
    `,
  ],
})
export class CommuneLoadingBarComponent {
  @Input() label = 'Chargement';
}
