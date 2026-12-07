// Auto-generated. Per-entity form-enhancements config for "Mitgliedsanträge".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["mitgliedsnummer", "status", "anrede", {"row": ["vorname", "nachname"], "cols": "1fr 1fr"}, "geburtsdatum", {"row": ["strasse", "hausnummer"], "cols": "3fr 1fr"}, {"row": ["plz", "ort"], "cols": "1fr 2fr"}, "email", "telefon", "mitgliedsart", "foerderbetrag", "spende", "jahresbeitrag", "zeitschrift", "arbeitsgruppen", "kontoinhaber", "iban", "zustimmung_erziehungsberechtigter", {"row": ["eb_vorname", "eb_nachname"], "cols": "1fr 1fr"}, "eb_email", "sepa_zustimmung", "satzung_akzeptiert", "datenschutz_akzeptiert", "pruefvermerk"],
  defaults: {
    'status': { kind: 'lookup', key: 'neu', label: 'Neu' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
