import type { Familienmitglieder } from './app';

export type EnrichedFamilienmitglieder = Familienmitglieder & {
  hauptmitgliedName: string;
};
