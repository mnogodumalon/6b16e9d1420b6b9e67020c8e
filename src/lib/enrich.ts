import type { EnrichedFamilienmitglieder } from '@/types/enriched';
import type { Familienmitglieder, Mitgliedsantraege } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface FamilienmitgliederMaps {
  mitgliedsantraegeMap: Map<string, Mitgliedsantraege>;
}

export function enrichFamilienmitglieder(
  familienmitglieder: Familienmitglieder[],
  maps: FamilienmitgliederMaps
): EnrichedFamilienmitglieder[] {
  return familienmitglieder.map(r => ({
    ...r,
    hauptmitgliedName: resolveDisplay(r.fields.hauptmitglied, maps.mitgliedsantraegeMap, 'vorname', 'nachname'),
  }));
}
