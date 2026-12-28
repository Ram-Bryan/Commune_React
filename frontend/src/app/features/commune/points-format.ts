/** Formatage lisible des points géographiques renvoyés par l'API. */
export function formaterPoints(valeur: unknown): string | null {
  if (!Array.isArray(valeur) || valeur.length === 0) return null;

  const coordonnees: string[] = [];
  for (const point of valeur) {
    if (
      typeof point !== 'object' ||
      point === null ||
      !('latitude' in point) ||
      !('longitude' in point)
    ) {
      continue;
    }
    const latitude = Number(point.latitude);
    const longitude = Number(point.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
    coordonnees.push(`${latitude}, ${longitude}`);
  }
  return coordonnees.length ? coordonnees.join(' ; ') : null;
}
