/**
 * useMitgliedsantragPage — the workings of the public page „mitgliedsantrag“, generated from the plan.
 *
 * Antragsteller füllen den Mitgliedsantrag online in sechs Schritten aus: Mitgliedsart (bei ermäßigt mit Nachweis, bei Fördermitglied mit Betrag), persönliche Angaben (bei unter 18 mit Erziehungsberechtigtem), bei Familie beliebig viele weitere Familienmitglieder, Arbeitsgruppen und Zeitschrift, SEPA-Lastschrift mit IBAN-Prüfung und eine Zusammenfassung mit Satzung und Datenschutz. Es werden keine Mitglieder oder Anträge angezeigt. Mitgliedsnummer, Jahresbeitrag und Status setzt die Geschäftsstelle bzw. das System.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port,
 * reads no link and sends nothing itself.
 *
 *   const page = useMitgliedsantragPage();
 *   switch (page.state) { case 'open': …; case 'sent': …; case 'empty': …; … }
 *
 * States: loading · unavailable (not published, or it could not be read — `retry`) ·
 * missing-link (opened without its record, or the record is gone) · empty (nothing to answer
 * right now) · open (the visitor makes the entry) · sent (just sent — `entry.another()`).
 */
import type { JourneyRecord } from '@/lib/journey';
import { usePublicEntry, type PublicEntryView } from '@/lib/journey/usePublicEntry';
import type { EntityKey } from '@/lib/journey/rules';
import type { PublicPageBase } from '@/lib/journey/usePublicPage';
import { frameHeading, frameState, usePageFacts, usePageFrame } from '@/lib/journey/pageFrame';
import { ENTRIES } from '@/config/entries';

export const MitgliedsantragSlug = 'mitgliedsantrag';

export type MitgliedsantragState = 'loading' | 'unavailable' | 'missing-link' | 'empty' | 'open' | 'sent';
export type MitgliedsantragFactKey = never;

export interface MitgliedsantragFact {
  key: MitgliedsantragFactKey;
  /** the field's label in the structure */
  label: string;
  /** the value as text (dates and choices formatted); never empty — an empty field is no fact */
  text: string;
}

export interface MitgliedsantragPage {
  state: MitgliedsantragState;
  /** the link record's name, else the page's own title */
  heading: string;
  /** the page's sentence under the heading (the owner's words, Seitenverwaltung) */
  lead: string;
  /** what the page says about its link record, in the plan's order; only filled fields */
  facts: MitgliedsantragFact[];
  fact(key: MitgliedsantragFactKey): string;
  /** the link record, once read */
  record: JourneyRecord | null;
  /** the entry: the shown record, the visitor's input and send, what was sent, the entries so far */
  entry: PublicEntryView;
  retry(): void;
  base: PublicPageBase;
}

const FACTS: Array<{ key: MitgliedsantragFactKey; label: string }> = [];
const HEAD: EntityKey | null = null;
/** the design's steps: the visitor fields each step asks — [] = one card (checked against the page before the code) */
const STEPS: string[][] = [["mitgliedsart", "ermaessigung_nachweis", "foerderbetrag", "spende"], ["anrede", "vorname", "nachname", "geburtsdatum", "strasse", "hausnummer", "plz", "ort", "email", "telefon", "zustimmung_erziehungsberechtigter", "eb_vorname", "eb_nachname", "eb_email"], ["arbeitsgruppen", "zeitschrift"], ["kontoinhaber", "iban", "sepa_zustimmung", "satzung_akzeptiert", "datenschutz_akzeptiert"]];
/** the design's last step „Alles richtig?“ before the send */
const REVIEW = true;

export function useMitgliedsantragPage(): MitgliedsantragPage {
  // the frame (base, door, link record, facts), then the page's one section with its send
  const frame = usePageFrame(MitgliedsantragSlug, HEAD);
  const { base, record } = frame;
  const entry = usePublicEntry({ port: base.port, spec: ENTRIES[MitgliedsantragSlug], linkedId: base.linkedId, draftKey: MitgliedsantragSlug, steps: STEPS, review: REVIEW });
  const { facts, fact } = usePageFacts(record, FACTS);
  const state: MitgliedsantragState = frameState(base, frame.head)
    ?? (entry.status === 'loading' ? 'loading'
      : entry.status === 'error' ? 'unavailable'
        : entry.status === 'done' ? 'sent'
          : entry.status === 'empty' ? 'empty' : 'open');
  return {
    state,
    heading: frameHeading(base, record, null),
    lead: base.description,
    facts,
    fact,
    record,
    entry,
    retry: () => { frame.reloadHead(); entry.reload(); },
    base,
  };
}
