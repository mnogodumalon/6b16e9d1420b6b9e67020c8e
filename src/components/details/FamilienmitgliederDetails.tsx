import type { Familienmitglieder, Mitgliedsantraege } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface FamilienmitgliederDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Familienmitglieder;
  /** N:1-Ziel „Mitgliedsantraege": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitgliedsantraegeList: Mitgliedsantraege[];
  /** Klick auf die Mitgliedsantraege-Relation → overlay.push auf dessen Detail. */
  onOpenMitgliedsantraege?: (record: Mitgliedsantraege) => void;
}

export function FamilienmitgliederDetails({
  record,
  mitgliedsantraegeList,
  onOpenMitgliedsantraege,
}: FamilienmitgliederDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const hauptmitgliedTarget = mitgliedsantraegeList.find(r => r.record_id === extractRecordId(record.fields.hauptmitglied));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('familienmitglieder', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('familienmitglieder', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('familienmitglieder', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('familienmitglieder', 'hauptmitglied')}
          name={hauptmitgliedTarget ? (displayNameOf('mitgliedsantraege', hauptmitgliedTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[hauptmitgliedTarget?.fields.email, hauptmitgliedTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={hauptmitgliedTarget && onOpenMitgliedsantraege ? () => onOpenMitgliedsantraege!(hauptmitgliedTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.FAMILIENMITGLIEDER} recordId={record.record_id} readOnly={!perms.canWrite('familienmitglieder')} />
    </>
  );
}
