import type { Mitgliedsantraege, Familienmitglieder } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface MitgliedsantraegeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Mitgliedsantraege;
  /** 1:N „Familienmitglieder" (hauptmitglied): VOLLE Liste — der Block filtert auf diesen Record. */
  familienmitgliederList: Familienmitglieder[];
  /** Zeilen-Klick → overlay.push auf das Familienmitglieder-Detail (nie der Edit-Dialog). */
  onOpenFamilienmitglieder: (record: Familienmitglieder) => void;
  /** Kontextuelles „+": öffnet den Familienmitglieder-Dialog mit diesem Record vorgesetzt. */
  onAddFamilienmitglieder?: () => void;
}

export function MitgliedsantraegeDetails({
  record,
  familienmitgliederList,
  onOpenFamilienmitglieder,
  onAddFamilienmitglieder,
}: MitgliedsantraegeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('mitgliedsantraege', 'mitgliedsart')} value={record.fields.mitgliedsart} format="pill" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'ermaessigung_nachweis')} className="md:col-span-2">
          {record.fields.ermaessigung_nachweis ? (
            <MediaThumbnail src={record.fields.ermaessigung_nachweis as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('mitgliedsantraege', 'foerderbetrag')} value={record.fields.foerderbetrag} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'spende')} value={record.fields.spende} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'jahresbeitrag')} value={record.fields.jahresbeitrag} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'anrede')} value={record.fields.anrede} format="pill" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'hausnummer')} value={record.fields.hausnummer} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'plz')} value={record.fields.plz} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'ort')} value={record.fields.ort} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'zustimmung_erziehungsberechtigter')} value={record.fields.zustimmung_erziehungsberechtigter} format="bool" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'eb_vorname')} value={record.fields.eb_vorname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'eb_nachname')} value={record.fields.eb_nachname} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'eb_email')} value={record.fields.eb_email} format="email" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'arbeitsgruppen')} value={Array.isArray(record.fields.arbeitsgruppen) ? record.fields.arbeitsgruppen.map((v: unknown) => (v && typeof v === 'object' && 'label' in v) ? (v as {label: unknown}).label : v).join(', ') : null} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'zeitschrift')} value={record.fields.zeitschrift} format="pill" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'kontoinhaber')} value={record.fields.kontoinhaber} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'iban')} value={record.fields.iban} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'sepa_zustimmung')} value={record.fields.sepa_zustimmung} format="bool" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'satzung_akzeptiert')} value={record.fields.satzung_akzeptiert} format="bool" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'datenschutz_akzeptiert')} value={record.fields.datenschutz_akzeptiert} format="bool" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'mitgliedsnummer')} value={record.fields.mitgliedsnummer} format="text" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('mitgliedsantraege', 'pruefvermerk')} value={record.fields.pruefvermerk} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('familienmitglieder')}
        items={familienmitgliederList.filter(r => extractRecordId(r.fields.hauptmitglied) === record.record_id)}
        map={r => ({ name: displayNameOf('familienmitglieder', r.fields as Record<string, unknown>) || appLabel('familienmitglieder'), meta: displayPart(r.fields.geburtsdatum) })}
        onOpen={onOpenFamilienmitglieder}
        onAdd={onAddFamilienmitglieder}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.MITGLIEDSANTRAEGE} recordId={record.record_id} readOnly={!perms.canWrite('mitgliedsantraege')} />
    </>
  );
}
