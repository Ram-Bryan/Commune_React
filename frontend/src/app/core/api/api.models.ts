/** Types communs à l'API REST (format d'erreur Problem Details, pagination). */

/** Corps d'erreur `application/problem+json` renvoyé par l'API. */
export interface ApiProblem {
  status: number;
  title: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

/** Paramètres de pagination des recherches. */
export interface PageQuery {
  page?: number;
  pageSize?: number;
}
