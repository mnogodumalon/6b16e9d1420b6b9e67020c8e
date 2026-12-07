/**
 * Required-field messages — WRITTEN BY THE BUILD AGENT, never by a heuristic.
 *
 * The layer knows two things about an empty required field: that it is
 * required and what its label is. Out of that it can only say „„Anreise" ist
 * ein Pflichtfeld". What the person should do instead („Bitte einen Gast
 * auswählen.") is meaning, and meaning is the agent's: the Phase-2 orchestrator
 * writes one short instruction per required field — what is needed, not why — to
 * `.intents-staging/messages.json`, the integration step validates it against
 * the app metadata and renders it into the block below. Scaffold updates keep
 * the block. Do not edit outside the markers.
 *
 * Every door reads this and nothing else: `useStepForm` (flows and public
 * pages), the generated {Entity}Dialog and the public form's server-error line.
 * A field without a sentence falls back to the label sentence — never to a
 * bare „Dieses Feld ist erforderlich".
 *
 * Required fields per entity (from the base view):
 *   - mitgliedsantraege: mitgliedsart (Mitgliedsart), anrede (Anrede), vorname (Vorname), nachname (Nachname), geburtsdatum (Geburtsdatum), strasse (Straße), hausnummer (Hausnummer), plz (PLZ), ort (Ort), email (E-Mail), zeitschrift (Mitgliederzeitschrift), kontoinhaber (Kontoinhaber), iban (IBAN), sepa_zustimmung (Ich erteile das SEPA-Lastschriftmandat für den Jahresbeitrag), satzung_akzeptiert (Ich akzeptiere die Satzung), datenschutz_akzeptiert (Ich akzeptiere die Datenschutzerklärung)
 *   - familienmitglieder: hauptmitglied (Hauptmitglied), vorname (Vorname), nachname (Nachname), geburtsdatum (Geburtsdatum)
 */
import { t, tx } from '@/i18n';
import { labelOf, type EntityKey } from './rules';

/** The writable fields of each entity — the keys a message may address (generated). */
export interface MessageFields {
  "mitgliedsantraege": "mitgliedsart" | "ermaessigung_nachweis" | "foerderbetrag" | "spende" | "jahresbeitrag" | "anrede" | "vorname" | "nachname" | "geburtsdatum" | "strasse" | "hausnummer" | "plz" | "ort" | "email" | "telefon" | "zustimmung_erziehungsberechtigter" | "eb_vorname" | "eb_nachname" | "eb_email" | "arbeitsgruppen" | "zeitschrift" | "kontoinhaber" | "iban" | "sepa_zustimmung" | "satzung_akzeptiert" | "datenschutz_akzeptiert" | "mitgliedsnummer" | "status" | "pruefvermerk";
  "familienmitglieder": "hauptmitglied" | "vorname" | "nachname" | "geburtsdatum";
}
export type MessageFieldKey<E extends EntityKey> = E extends keyof MessageFields ? MessageFields[E] : never;

export const REQUIRED_MESSAGES: { [E in EntityKey]?: Partial<Record<MessageFieldKey<E>, string>> } = {
  // <custom:messages>
  mitgliedsantraege: { mitgliedsart: "Bitte eine Mitgliedsart wählen.", anrede: "Bitte die Anrede wählen.", vorname: "Bitte den Vornamen eingeben.", nachname: "Bitte den Nachnamen eingeben.", geburtsdatum: "Bitte das Geburtsdatum wählen.", strasse: "Bitte die Straße eingeben.", hausnummer: "Bitte die Hausnummer eingeben.", plz: "Bitte die Postleitzahl eingeben.", ort: "Bitte den Ort eingeben.", email: "Bitte die E-Mail-Adresse eingeben.", zeitschrift: "Bitte die Zustellart der Zeitschrift wählen.", kontoinhaber: "Bitte den Kontoinhaber eingeben.", iban: "Bitte die IBAN eingeben.", sepa_zustimmung: "Bitte dem SEPA-Lastschriftmandat zustimmen.", satzung_akzeptiert: "Bitte die Satzung akzeptieren.", datenschutz_akzeptiert: "Bitte die Datenschutzerklärung akzeptieren." },
  familienmitglieder: { hauptmitglied: "Bitte einen Familienantrag auswählen.", vorname: "Bitte den Vornamen eingeben.", nachname: "Bitte den Nachnamen eingeben.", geburtsdatum: "Bitte das Geburtsdatum wählen." },
  // </custom:messages>
};

/** The sentence shown when `key` of `entity` is required and empty — the
 *  agent's own text (translated at runtime like every page string), else the
 *  label sentence. Call it while rendering, not at module scope. */
export function requiredMessage(entity: EntityKey, key: string): string {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  if (own && own.trim()) return tx(own);
  return t('v_required', { label: labelOf(entity, key) });
}

/** True when the agent wrote a sentence for the field. */
export function hasOwnMessage(entity: EntityKey, key: string): boolean {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  return Boolean(own && own.trim());
}
