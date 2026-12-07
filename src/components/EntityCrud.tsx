/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'mitgliedsantraege'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.mitgliedsantraege.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.mitgliedsantraege.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.mitgliedsantraege.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.mitgliedsantraege              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   mitgliedsantraege: mitgliedsart, ermaessigung_nachweis, foerderbetrag, spende, jahresbeitrag, anrede, vorname, nachname, …  ·  ← familienmitglieder (list + contextual +)
 *   familienmitglieder: hauptmitglied, vorname, nachname, geburtsdatum  ·  → mitgliedsantraege
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Mitgliedsantraege, Familienmitglieder } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichFamilienmitglieder } from '@/lib/enrich';
import type { EnrichedFamilienmitglieder } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { MitgliedsantraegeDialog, type MitgliedsantraegeDialogDefaults } from '@/components/dialogs/MitgliedsantraegeDialog';
import { MitgliedsantraegeDetails } from '@/components/details/MitgliedsantraegeDetails';
import { FamilienmitgliederDialog, type FamilienmitgliederDialogDefaults } from '@/components/dialogs/FamilienmitgliederDialog';
import { FamilienmitgliederDetails } from '@/components/details/FamilienmitgliederDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf, displayPart } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'mitgliedsantraege'; record: Mitgliedsantraege }
  | { type: 'familienmitglieder'; record: EnrichedFamilienmitglieder };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  mitgliedsantraege: EntityCrudApi<Mitgliedsantraege, MitgliedsantraegeDialogDefaults>;
  familienmitglieder: EntityCrudApi<Familienmitglieder, FamilienmitgliederDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { mitgliedsantraege: Mitgliedsantraege[]; familienmitglieder: EnrichedFamilienmitglieder[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [mitgliedsantraegeDialog, setMitgliedsantraegeDialog] = useState<{ defaults?: MitgliedsantraegeDialogDefaults; editing?: Mitgliedsantraege } | null>(null);
  const [familienmitgliederDialog, setFamilienmitgliederDialog] = useState<{ defaults?: FamilienmitgliederDialogDefaults; editing?: Familienmitglieder } | null>(null);
  const enrichedFamilienmitglieder = useMemo(() => enrichFamilienmitglieder(data.familienmitglieder, { mitgliedsantraegeMap: data.mitgliedsantraegeMap }), [data.familienmitglieder, data.mitgliedsantraegeMap]);

  function detailMitgliedsantraege(record: Mitgliedsantraege, push = false) {
    const item: OverlayItem = { type: 'mitgliedsantraege', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitMitgliedsantraege(fields: Mitgliedsantraege['fields']) {
    const editing = mitgliedsantraegeDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setMitgliedsantraege(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateMitgliedsantraegeEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('mitgliedsantraege')} — ${t('crud_updated')}`, async () => {
        data.setMitgliedsantraege(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateMitgliedsantraegeEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('mitgliedsantraege', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createMitgliedsantraegeEntry(fields);
      undoToast(`${appLabel('mitgliedsantraege')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('mitgliedsantraege', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailFamilienmitglieder(record: Familienmitglieder, push = false) {
    const rec = enrichedFamilienmitglieder.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'familienmitglieder', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitFamilienmitglieder(fields: Familienmitglieder['fields']) {
    const editing = familienmitgliederDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setFamilienmitglieder(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateFamilienmitgliederEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('familienmitglieder')} — ${t('crud_updated')}`, async () => {
        data.setFamilienmitglieder(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateFamilienmitgliederEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('familienmitglieder', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createFamilienmitgliederEntry(fields);
      undoToast(`${appLabel('familienmitglieder')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('familienmitglieder', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <MitgliedsantraegeDialog
        open={mitgliedsantraegeDialog !== null}
        onClose={() => setMitgliedsantraegeDialog(null)}
        onSubmit={submitMitgliedsantraege}
        defaultValues={mitgliedsantraegeDialog?.defaults}
        recordId={mitgliedsantraegeDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Mitgliedsantraege']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Mitgliedsantraege']}
      />
      <FamilienmitgliederDialog
        open={familienmitgliederDialog !== null}
        onClose={() => setFamilienmitgliederDialog(null)}
        onSubmit={submitFamilienmitglieder}
        defaultValues={familienmitgliederDialog?.defaults}
        recordId={familienmitgliederDialog?.editing?.record_id}
        mitgliedsantraegeList={data.mitgliedsantraege}
        enablePhotoScan={AI_PHOTO_SCAN['Familienmitglieder']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Familienmitglieder']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'mitgliedsantraege') {
            return (
              <>
                <RecordHeader title={displayNameOf('mitgliedsantraege', top.record.fields as Record<string, unknown>) || appLabel('mitgliedsantraege')} subtitle={top.record.fields.geburtsdatum ? formatDate(top.record.fields.geburtsdatum) : undefined} />
                <MitgliedsantraegeDetails
                  record={top.record}
                  familienmitgliederList={data.familienmitglieder}
                  onOpenFamilienmitglieder={(r) => detailFamilienmitglieder(r, true)}
                  onAddFamilienmitglieder={perms.canWrite('familienmitglieder') ? () => setFamilienmitgliederDialog({ defaults: { hauptmitglied: createRecordUrl(APP_IDS.MITGLIEDSANTRAEGE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'familienmitglieder') {
            return (
              <>
                <RecordHeader title={displayNameOf('familienmitglieder', top.record.fields as Record<string, unknown>) || appLabel('familienmitglieder')} subtitle={top.record.fields.geburtsdatum ? formatDate(top.record.fields.geburtsdatum) : undefined} />
                <FamilienmitgliederDetails
                  record={top.record}
                  mitgliedsantraegeList={data.mitgliedsantraege}
                  onOpenMitgliedsantraege={(r) => detailMitgliedsantraege(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'mitgliedsantraege') return perms.canWrite('mitgliedsantraege');
          if (top.type === 'familienmitglieder') return perms.canWrite('familienmitglieder');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'mitgliedsantraege') setMitgliedsantraegeDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'familienmitglieder') setFamilienmitgliederDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    mitgliedsantraege: {
      openCreate: (defaults?: MitgliedsantraegeDialogDefaults) => (perms.canWrite('mitgliedsantraege') ? setMitgliedsantraegeDialog({ defaults }) : refuse()),
      openEdit: (record: Mitgliedsantraege) => (perms.canWrite('mitgliedsantraege') ? setMitgliedsantraegeDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Mitgliedsantraege) => detailMitgliedsantraege(record, false),
      canWrite: perms.canWrite('mitgliedsantraege'),
    },
    familienmitglieder: {
      openCreate: (defaults?: FamilienmitgliederDialogDefaults) => (perms.canWrite('familienmitglieder') ? setFamilienmitgliederDialog({ defaults }) : refuse()),
      openEdit: (record: Familienmitglieder) => (perms.canWrite('familienmitglieder') ? setFamilienmitgliederDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Familienmitglieder) => detailFamilienmitglieder(record, false),
      canWrite: perms.canWrite('familienmitglieder'),
    },
    enriched: { mitgliedsantraege: data.mitgliedsantraege, familienmitglieder: enrichedFamilienmitglieder },
  };
}
