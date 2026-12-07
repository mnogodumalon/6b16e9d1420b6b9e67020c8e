import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Mitgliedsantraege {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mitgliedsart?: LookupValue;
    ermaessigung_nachweis?: string;
    foerderbetrag?: number;
    spende?: number;
    jahresbeitrag?: number;
    anrede?: LookupValue;
    vorname?: string;
    nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    email?: string;
    telefon?: string;
    zustimmung_erziehungsberechtigter?: boolean;
    eb_vorname?: string;
    eb_nachname?: string;
    eb_email?: string;
    arbeitsgruppen?: LookupValue[];
    zeitschrift?: LookupValue;
    kontoinhaber?: string;
    iban?: string;
    sepa_zustimmung?: boolean;
    satzung_akzeptiert?: boolean;
    datenschutz_akzeptiert?: boolean;
    mitgliedsnummer?: string;
    status?: LookupValue;
    pruefvermerk?: string;
  };
}

export interface Familienmitglieder {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    hauptmitglied?: RecordUrl; // applookup -> URL zu 'Mitgliedsantraege' Record
    vorname?: string;
    nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  MITGLIEDSANTRAEGE: '6b16e9a78a6e97165bf7080e',
  FAMILIENMITGLIEDER: '6b16e9b96c395d5d2c88a8bb',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'mitgliedsantraege': {
    mitgliedsart: [{ key: "einzel", get label() { return lookupLabel('mitgliedsantraege', 'mitgliedsart', "einzel") ?? "Einzelmitglied (60 € im Jahr)"; } }, { key: "ermaessigt", get label() { return lookupLabel('mitgliedsantraege', 'mitgliedsart', "ermaessigt") ?? "Ermäßigt (30 € im Jahr) für Schüler, Studierende, Rentner, Bürgergeld"; } }, { key: "familie", get label() { return lookupLabel('mitgliedsantraege', 'mitgliedsart', "familie") ?? "Familie (90 € im Jahr)"; } }, { key: "foerder", get label() { return lookupLabel('mitgliedsantraege', 'mitgliedsart', "foerder") ?? "Fördermitglied (frei wählbar ab 100 € im Jahr)"; } }],
    anrede: [{ key: "frau", get label() { return lookupLabel('mitgliedsantraege', 'anrede', "frau") ?? "Frau"; } }, { key: "herr", get label() { return lookupLabel('mitgliedsantraege', 'anrede', "herr") ?? "Herr"; } }, { key: "divers", get label() { return lookupLabel('mitgliedsantraege', 'anrede', "divers") ?? "Divers"; } }],
    arbeitsgruppen: [{ key: "amphibienschutz", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "amphibienschutz") ?? "Amphibienschutz"; } }, { key: "streuobstwiesen", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "streuobstwiesen") ?? "Streuobstwiesen"; } }, { key: "vogelzaehlung", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "vogelzaehlung") ?? "Vogelzählung"; } }, { key: "umweltbildung", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "umweltbildung") ?? "Umweltbildung"; } }, { key: "oeffentlichkeitsarbeit", get label() { return lookupLabel('mitgliedsantraege', 'arbeitsgruppen', "oeffentlichkeitsarbeit") ?? "Öffentlichkeitsarbeit"; } }],
    zeitschrift: [{ key: "gedruckt", get label() { return lookupLabel('mitgliedsantraege', 'zeitschrift', "gedruckt") ?? "Gedruckt per Post"; } }, { key: "digital", get label() { return lookupLabel('mitgliedsantraege', 'zeitschrift', "digital") ?? "Nur digital"; } }],
    status: [{ key: "neu", get label() { return lookupLabel('mitgliedsantraege', 'status', "neu") ?? "Neu"; } }, { key: "in_pruefung", get label() { return lookupLabel('mitgliedsantraege', 'status', "in_pruefung") ?? "In Prüfung"; } }, { key: "aktiv", get label() { return lookupLabel('mitgliedsantraege', 'status', "aktiv") ?? "Aktiv"; } }, { key: "abgelehnt", get label() { return lookupLabel('mitgliedsantraege', 'status', "abgelehnt") ?? "Abgelehnt"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'mitgliedsantraege': {
    'mitgliedsart': 'lookup/radio',
    'ermaessigung_nachweis': 'file',
    'foerderbetrag': 'number',
    'spende': 'number',
    'jahresbeitrag': 'number',
    'anrede': 'lookup/select',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'geburtsdatum': 'date/date',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'zustimmung_erziehungsberechtigter': 'bool',
    'eb_vorname': 'string/text',
    'eb_nachname': 'string/text',
    'eb_email': 'string/email',
    'arbeitsgruppen': 'multiplelookup/checkbox',
    'zeitschrift': 'lookup/radio',
    'kontoinhaber': 'string/text',
    'iban': 'string/text',
    'sepa_zustimmung': 'bool',
    'satzung_akzeptiert': 'bool',
    'datenschutz_akzeptiert': 'bool',
    'mitgliedsnummer': 'string/text',
    'status': 'lookup/select',
    'pruefvermerk': 'string/textarea',
  },
  'familienmitglieder': {
    'hauptmitglied': 'applookup/select',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'geburtsdatum': 'date/date',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMitgliedsantraege = StripLookup<Mitgliedsantraege['fields']>;
export type CreateFamilienmitglieder = StripLookup<Familienmitglieder['fields']>;