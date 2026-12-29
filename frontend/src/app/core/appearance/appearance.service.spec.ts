import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppearanceService, DEFAULT_APPEARANCE } from './appearance.service';

describe('AppearanceService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    for (const variable of [
      '--primary',
      '--primary-hover',
      '--primary-border',
      '--primary-contrast',
      '--primary-hover-contrast',
      '--accent',
      '--accent-contrast',
      '--font-family',
      '--font-display',
    ]) {
      document.documentElement.style.removeProperty(variable);
    }
    document.documentElement.removeAttribute('data-theme');
    TestBed.resetTestingModule();
  });

  it('choisit le texte avec le meilleur contraste', () => {
    const service = TestBed.inject(AppearanceService);

    expect(service.couleurTexte('#ffffff')).toBe('#171717');
    expect(service.couleurTexte('#000000')).toBe('#ffffff');
  });

  it('applique les préférences enregistrées dès son initialisation et migre vers le thème clair par défaut', () => {
    const settings = { primary: '#ffffff', accent: '#000000', font: 'georgia' };
    localStorage.setItem('commune.appearance', JSON.stringify(settings));

    const service = TestBed.inject(AppearanceService);

    expect(service.settings()).toEqual({ ...settings, theme: 'light' });
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe('#ffffff');
    expect(document.documentElement.style.getPropertyValue('--primary-contrast')).toBe('#171717');
    expect(document.documentElement.style.getPropertyValue('--accent-contrast')).toBe('#ffffff');
    expect(document.documentElement.style.getPropertyValue('--font-family')).toContain('Georgia');
  });

  it('enregistre les préférences et permet de les réinitialiser', () => {
    const service = TestBed.inject(AppearanceService);
    const settings = {
      primary: '#123456',
      accent: '#abcdef',
      font: 'verdana' as const,
      theme: 'light' as const,
    };

    expect(service.enregistrer(settings)).toBe(true);
    expect(JSON.parse(localStorage.getItem('commune.appearance') ?? '')).toEqual(settings);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    expect(service.reinitialiser()).toBe(true);
    expect(localStorage.getItem('commune.appearance')).toBeNull();
    expect(service.settings()).toEqual(DEFAULT_APPEARANCE);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('force le thème clair ou sombre puis revient au thème système', () => {
    const service = TestBed.inject(AppearanceService);
    const base = { primary: '#00227d', accent: '#fdc425', font: 'system' as const };

    service.appliquer({ ...base, theme: 'light' });
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    service.appliquer({ ...base, theme: 'dark' });
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    service.appliquer({ ...base, theme: 'system' });
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});
