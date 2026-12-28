import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export const DEFAULT_APPEARANCE = {
  primary: '#00227d',
  accent: '#fdc425',
  font: 'arial',
} as const;

export const APPEARANCE_FONTS = [
  { id: 'arial', label: 'Arial', family: 'Arial, Helvetica, sans-serif' },
  { id: 'georgia', label: 'Georgia', family: 'Georgia, "Times New Roman", serif' },
  { id: 'verdana', label: 'Verdana', family: 'Verdana, Geneva, sans-serif' },
  { id: 'trebuchet', label: 'Trebuchet MS', family: '"Trebuchet MS", Arial, sans-serif' },
] as const;

export type AppearanceFont = (typeof APPEARANCE_FONTS)[number]['id'];

export interface AppearanceSettings {
  primary: string;
  accent: string;
  font: AppearanceFont;
}

const STORAGE_KEY = 'commune.appearance';
const HEX_COLOR = /^#[\da-f]{6}$/i;

@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly settings = signal<AppearanceSettings>({ ...DEFAULT_APPEARANCE });
  readonly persistenceError = signal('');

  constructor() {
    this.appliquer(this.lirePreferences());
  }

  appliquer(settings: AppearanceSettings): void {
    const preferences = this.normaliser(settings);
    this.settings.set(preferences);

    if (!this.browser) return;
    const root = this.document.documentElement;
    const font = APPEARANCE_FONTS.find((option) => option.id === preferences.font)!;
    const primaryHover = this.foncer(preferences.primary, 0.12);

    root.style.setProperty('--primary', preferences.primary);
    root.style.setProperty('--primary-hover', primaryHover);
    root.style.setProperty('--primary-border', this.foncer(preferences.primary, 0.2));
    root.style.setProperty('--primary-contrast', this.couleurTexte(preferences.primary));
    root.style.setProperty('--primary-hover-contrast', this.couleurTexte(primaryHover));
    root.style.setProperty('--accent', preferences.accent);
    root.style.setProperty('--accent-contrast', this.couleurTexte(preferences.accent));
    root.style.setProperty('--font-family', font.family);
    root.style.setProperty('--font-display', font.family);
  }

  enregistrer(settings: AppearanceSettings): boolean {
    this.appliquer(settings);
    try {
      this.storage()?.setItem(STORAGE_KEY, JSON.stringify(this.settings()));
      this.persistenceError.set('');
      return true;
    } catch {
      this.persistenceError.set('Impossible d’enregistrer les préférences dans ce navigateur.');
      return false;
    }
  }

  reinitialiser(): boolean {
    this.appliquer({ ...DEFAULT_APPEARANCE });
    try {
      this.storage()?.removeItem(STORAGE_KEY);
      this.persistenceError.set('');
      return true;
    } catch {
      this.persistenceError.set('Impossible de supprimer les préférences enregistrées.');
      return false;
    }
  }

  couleurTexte(hex: string): string {
    const [red, green, blue] = this.rgb(hex).map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    const contrasteBlanc = 1.05 / (luminance + 0.05);
    const contrasteNoir = (luminance + 0.05) / 0.05;
    return contrasteBlanc >= contrasteNoir ? '#ffffff' : '#171717';
  }

  private lirePreferences(): AppearanceSettings {
    try {
      const serialized = this.storage()?.getItem(STORAGE_KEY);
      if (!serialized) return { ...DEFAULT_APPEARANCE };
      const value: unknown = JSON.parse(serialized);
      if (!this.estPreferences(value)) {
        this.persistenceError.set('Les préférences enregistrées sont invalides ; les valeurs par défaut sont appliquées.');
        return { ...DEFAULT_APPEARANCE };
      }
      return value;
    } catch {
      this.persistenceError.set('Impossible de lire les préférences enregistrées ; les valeurs par défaut sont appliquées.');
      return { ...DEFAULT_APPEARANCE };
    }
  }

  private storage(): Storage | null {
    return this.browser ? this.document.defaultView?.localStorage ?? null : null;
  }

  private estPreferences(value: unknown): value is AppearanceSettings {
    if (typeof value !== 'object' || value === null) return false;
    const candidate = value as Record<string, unknown>;
    return (
      typeof candidate['primary'] === 'string'
      && HEX_COLOR.test(candidate['primary'])
      && typeof candidate['accent'] === 'string'
      && HEX_COLOR.test(candidate['accent'])
      && APPEARANCE_FONTS.some((font) => font.id === candidate['font'])
    );
  }

  private normaliser(settings: AppearanceSettings): AppearanceSettings {
    return this.estPreferences(settings) ? { ...settings } : { ...DEFAULT_APPEARANCE };
  }

  private rgb(hex: string): [number, number, number] {
    return [
      Number.parseInt(hex.slice(1, 3), 16),
      Number.parseInt(hex.slice(3, 5), 16),
      Number.parseInt(hex.slice(5, 7), 16),
    ];
  }

  private foncer(hex: string, amount: number): string {
    const channels = this.rgb(hex).map((channel) =>
      Math.round(channel * (1 - amount)).toString(16).padStart(2, '0'),
    );
    return `#${channels.join('')}`;
  }
}
