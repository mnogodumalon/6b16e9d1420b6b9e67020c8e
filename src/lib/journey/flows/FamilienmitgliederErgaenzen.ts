/**
 * useFamilienmitgliederErgaenzenFlow — the plumbing of the flow « Familienmitglieder ergänzen », generated from the plan.
 *
 * Writes `familienmitglieder` SEVERAL times — one record per entry of `flow.lists.familienmitglieder`; the form is the editor of one entry: asks `hauptmitglied`, `vorname`, `nachname`, `geburtsdatum`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   Lists (several records of one entity per run): `flow.lists.<key>` holds the
 *   entries — `add()` validates the editor form and takes its values as one more
 *   record, `remove(id)`, `edit(id)` (back into the editor), `entries`, `count`.
 *   Render the editor's fields INSIDE <ListEntries list={flow.lists.<key>}> (the
 *   block adds „Hinzufügen“ and the entry list); „Weiter“ on that step takes a
 *   filled editor as one more entry and needs at least one entry.
 *
 *   const flow = useFamilienmitgliederErgaenzenFlow({
 *     steps: { hauptmitglied: 1, vorname: 2, nachname: 2, geburtsdatum: 2 },
 *     items: { hauptmitglied: r => ({ id: r.id, title: fieldText(r, 'vorname') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <EntitySelectStep {...flow.picks.hauptmitglied.select} {...flow.pick('hauptmitglied')} />
 *     <ListEntries list={flow.lists.familienmitglieder}><Bound form={flow.forms.familienmitglieder} name="vorname" /><Bound form={flow.forms.familienmitglieder} name="nachname" /><Bound form={flow.forms.familienmitglieder} name="geburtsdatum" /></ListEntries>
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext, type SummaryItem,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type FamilienmitgliederErgaenzenFieldKey = 'geburtsdatum' | 'hauptmitglied' | 'nachname' | 'vorname';

export interface FamilienmitgliederErgaenzenForms {
  familienmitglieder: StepForm<'familienmitglieder'>;
}

// Alias so the option generics stay readable.
type Key = FamilienmitgliederErgaenzenFieldKey;

export interface FamilienmitgliederErgaenzenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    hauptmitglied?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    hauptmitglied?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

/** One entry of a list the flow creates several records from (`flow.lists.<key>`). */
export interface ListEntry { id: string; values: FormValues; labels: Record<string, string>; rows: SummaryItem[] }

const DEFAULT_STEPS: Record<string, number> = {"geburtsdatum": 2, "hauptmitglied": 1, "nachname": 2, "vorname": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const FAMILIENMITGLIEDERERGAENZEN_REVIEW_STEP = 3;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useFamilienmitgliederErgaenzenFlow(options: FamilienmitgliederErgaenzenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const familienmitglieder = useStepForm('familienmitglieder', {
    fields: ["hauptmitglied", "vorname", "nachname", "geburtsdatum"],
    steps: only(steps, ["hauptmitglied", "vorname", "nachname", "geburtsdatum"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["hauptmitglied", "vorname", "nachname", "geburtsdatum"]),
    messages: only(options.messages as Record<string, string> | undefined, ["hauptmitglied", "vorname", "nachname", "geburtsdatum"]),
  });
  const [familienmitgliederEntries, setFamilienmitgliederEntries] = useState<ListEntry[]>(() => readJourneyExtra<ListEntry[]>('familienmitglieder-ergaenzen', 'list:familienmitglieder') ?? []);
  useEffect(() => { writeJourneyExtra('familienmitglieder-ergaenzen', 'list:familienmitglieder', familienmitgliederEntries.length ? familienmitgliederEntries : null); }, [familienmitgliederEntries]);
  const forms: FamilienmitgliederErgaenzenForms = { familienmitglieder };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [];
  const allForms: StepForm[] = [familienmitglieder];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    hauptmitglied: useRecordSearch(servicePort, 'mitgliedsantraege', withPickPolicy('hauptmitglied', {
      searchFields: ["vorname", "nachname"] as never,
      filter: "r.v_mitgliedsart == 'familie' and r.v_status != 'abgelehnt'",
      where: (r: JourneyRecord) => ((fieldLookup(r, "mitgliedsart")?.key ?? null) === "familie" && (fieldLookup(r, "status")?.key ?? null) !== "abgelehnt") && (options.where?.hauptmitglied?.(r) ?? true),
      toItem: options.items?.hauptmitglied as never,
      claim: 'familienmitglieder.hauptmitglied',
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:familienmitglieder-ergaenzen:read:${entity}`);
  const picks = {
    hauptmitglied: { ...searches.hauptmitglied, select: { ...searches.hauptmitglied.select, create: true as boolean, hint: hintFor('hauptmitglied', 'mitgliedsantraege', {"conditions": [{"field": "mitgliedsart", "op": "eq", "value": "familie"}, {"field": "status", "op": "ne", "value": "abgelehnt"}], "mode": "all"} as PickWhere | null) } },
  };

  // Lists — several records of one entity in one run („ein paar Termine“): the
  // editor form takes one entry at a time, `add()` validates it and puts it on
  // the list, the plan creates one record per entry (02.11.2026: the wish said
  // several, the flow made exactly one and nobody reported the difference)
  const lists = {
    familienmitglieder: {
      entries: familienmitgliederEntries,
      count: familienmitgliederEntries.length,
      label: nounOne('familienmitglieder', entityLabel('familienmitglieder')),
      /** Validates the editor and takes its values as one more `familienmitglieder`; false when a required field is empty. */
      add: (): boolean => {
        if (!familienmitglieder.validate()) return false;
        const rows = familienmitglieder.summary().filter(r => r.value !== '—');
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        // the snapshot is taken HERE, never inside the updater: React may run the updater in the
        // next render, after reset() below emptied the editor — and payload() reads the latest
        // values (EF-38), so every entry arrived without its dates (EF-41, Doodle KB 5)
        const values = familienmitglieder.payload();
        const labels = { ...familienmitglieder.labels };
        setFamilienmitgliederEntries(list => [...list, { id, values, labels, rows }]);
        familienmitglieder.reset();
        return true;
      },
      remove: (id: string) => setFamilienmitgliederEntries(list => list.filter(e => e.id !== id)),
      /** Takes an entry back into the editor to change it. */
      edit: (id: string) => {
        const e = familienmitgliederEntries.find(x => x.id === id);
        if (!e) return;
        setFamilienmitgliederEntries(list => list.filter(x => x.id !== id));
        familienmitglieder.reset(e.values, e.labels);
      },
    },
  };
  const plan: PlanStep[] = [
    ...familienmitgliederEntries.map((entry, i) => ({
      key: `familienmitglieder:${entry.id}`, entity: 'familienmitglieder', label: `${nounOne('familienmitglieder', entityLabel('familienmitglieder'))} ${i + 1}`,
      values: (): FormValues => ({
        ...entry.values,
      }),
      // the review lists every entry („1. Termin: …“); „Ändern“ leads back to the list's step
      review: () => entry.rows.map(r => ({ ...r, key: `familienmitglieder:${entry.id}:${r.key}`, label: `${i + 1}. ${r.label}`, step: steps[r.key] })),
    } as PlanStep)),
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'familienmitglieder-ergaenzen', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    {
      const cur = forms.familienmitglieder.get('hauptmitglied');
      const fromLink = linkedParams.get('hauptmitglied');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.familienmitglieder.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('mitgliedsantraege', id).then(rec => {
        if (!on || !rec) return;
        picks.hauptmitglied.adopt(rec);
        const name = picks.hauptmitglied.labelOf(rec.id) ?? rec.id;
        (forms.familienmitglieder.set as (k: string, v: unknown, l?: string) => void)('hauptmitglied', rec.id, name);
        prefillFrom('hauptmitglied', rec);
      }).catch(() => undefined);
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: FamilienmitgliederErgaenzenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: FamilienmitgliederErgaenzenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    // the list's step: a filled editor is taken as one more entry; at least one entry is needed
    && (steps['hauptmitglied'] !== n || (hasValues(familienmitglieder) ? lists.familienmitglieder.add() : familienmitgliederEntries.length > 0 || familienmitglieder.validate()));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); familienmitglieder.reset(); setFamilienmitgliederEntries([]); };

  return {
    slug: 'familienmitglieder-ergaenzen' as const,
    draftKey: 'familienmitglieder-ergaenzen' as const,    entity: 'familienmitglieder' as const,
    form: familienmitglieder,
    forms, formList, picks, submit, steps, lists,    reviewStep: FAMILIENMITGLIEDERERGAENZEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type FamilienmitgliederErgaenzenFlow = ReturnType<typeof useFamilienmitgliederErgaenzenFlow>;
