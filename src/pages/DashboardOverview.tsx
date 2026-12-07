import { useMemo, useState } from 'react';
import { format, differenceInYears, parseISO, isValid } from 'date-fns';
import { IconPlus, IconFileCheck, IconUsersGroup, IconId, IconUserExclamation } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { Mitgliedsantraege } from '@/types/app';
import { LOOKUP_OPTIONS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { formatCurrency, lookupKey } from '@/lib/formatters';
import { tx, appLabel } from '@/i18n';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { KanbanWidget, type KanbanCard, type KanbanColumn, type KanbanTone } from '@/components/widgets/KanbanWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';

type Filter = 'offen' | 'ohneNummer' | null;

function fullName(r: Mitgliedsantraege): string {
  return `${r.fields.vorname ?? ''} ${r.fields.nachname ?? ''}`.trim() || '—';
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { mitgliedsantraege } = data;
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>(null);

  const advance = (r: Mitgliedsantraege) => {
    const s = lookupKey(r.fields.status);
    const next = s === 'neu' ? 'in_pruefung' : s === 'in_pruefung' ? 'aktiv' : null;
    if (!next) return undefined;
    return flowActionFor('mitgliedsantraege', 'status', r.record_id, next);
  };
  const advanceLabel = (r: Mitgliedsantraege) =>
    lookupKey(r.fields.status) === 'neu' ? tx('Prüfen') : tx('Aktivieren');

  const crud = useEntityCrud(data, {
    footer: top => {
      if (top.type !== 'mitgliedsantraege') return undefined;
      const go = advance(top.record);
      return go ? { label: advanceLabel(top.record), onClick: go } : undefined;
    },
  });
  const enrichedFam = crud.enriched.familienmitglieder;

  const isOffen = (r: Mitgliedsantraege) => ['neu', 'in_pruefung'].includes(lookupKey(r.fields.status) ?? 'neu');
  const age = (r: Mitgliedsantraege) => {
    if (!r.fields.geburtsdatum) return null;
    const d = parseISO(r.fields.geburtsdatum);
    return isValid(d) ? differenceInYears(clock, d) : null;
  };

  const offen = useMemo(() => mitgliedsantraege.filter(isOffen), [mitgliedsantraege]);
  const ohneNummer = useMemo(
    () => mitgliedsantraege.filter(r => !r.fields.mitgliedsnummer && lookupKey(r.fields.status) !== 'abgelehnt'),
    [mitgliedsantraege],
  );
  const nachweis = offen.filter(r => lookupKey(r.fields.mitgliedsart) === 'ermaessigt');
  const minderjaehrig = offen.filter(r => { const a = age(r); return a !== null && a < 18; });
  const offenSumme = offen.reduce((s, r) => s + (r.fields.jahresbeitrag ?? 0), 0);

  const famCount = useMemo(() => {
    const m = new Map<string, number>();
    enrichedFam.forEach(f => {
      const id = extractRecordId(f.fields.hauptmitglied);
      if (id) m.set(id, (m.get(id) ?? 0) + 1);
    });
    return m;
  }, [enrichedFam]);
  const familien = mitgliedsantraege.filter(r => lookupKey(r.fields.mitgliedsart) === 'familie' && lookupKey(r.fields.status) !== 'abgelehnt');

  const columns = useMemo<KanbanColumn[]>(
    () => (LOOKUP_OPTIONS['mitgliedsantraege']?.['status'] ?? []).map(o => ({ key: o.key, label: o.label })),
    [],
  );
  const toneFor = (s: string): KanbanTone => s === 'aktiv' ? 'success' : s === 'neu' ? 'warning' : s === 'in_pruefung' ? 'primary' : 'default';

  const visible = mitgliedsantraege.filter(r =>
    filter === 'offen' ? isOffen(r) : filter === 'ohneNummer' ? ohneNummer.includes(r) : true);
  const cards = useMemo<KanbanCard[]>(
    () => [...visible]
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
      .map(r => {
        const s = lookupKey(r.fields.status) ?? 'neu';
        return {
          id: `antrag:${r.record_id}`,
          column: s,
          title: fullName(r),
          subtitle: [r.fields.mitgliedsart?.label?.split(' (')[0], r.fields.mitgliedsnummer].filter(Boolean).join(' · '),
          tone: toneFor(s),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visible],
  );

  const chartRows = useMemo<ChartRow<Mitgliedsantraege>[]>(
    () => mitgliedsantraege.map(r => ({ id: `antrag:${r.record_id}`, data: r })),
    [mitgliedsantraege],
  );

  const open = (id: string) => {
    const r = mitgliedsantraege.find(x => x.record_id === id);
    if (r) crud.mitgliedsantraege.openDetail(r);
  };

  const actionOf = (r: Mitgliedsantraege) => {
    const go = advance(r);
    return go ? { label: advanceLabel(r), onClick: go } : undefined;
  };

  const newest = offen[0];
  const context = offen.length > 0
    ? tx`${namen(offen.map(r => r.fields.vorname ?? ''))} warten auf deine Prüfung — ${countOf('mitgliedsantraege', offen.length, appLabel('mitgliedsantraege'))} offen.`
    : tx`Alle Anträge sind bearbeitet.`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
          <p className="text-xs text-muted-foreground">{format(clock, 'dd.MM.yyyy')}</p>
        </div>
        {crud.mitgliedsantraege.canWrite && (
          <Button onClick={() => crud.mitgliedsantraege.openCreate({ status: 'neu' })}>
            <IconPlus size={16} className="shrink-0" />
            <span>{tx('Antrag erfassen')}</span>
          </Button>
        )}
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Offene Anträge')}
              value={offen.length}
              icon={<IconFileCheck size={18} className="text-muted-foreground" />}
              tone={offen.length > 0 ? 'primary' : 'default'}
              onClick={() => setFilter(f => (f === 'offen' ? null : 'offen'))}
              active={filter === 'offen'}
            />
            <StatStripItem
              title={tx('Ohne Mitgliedsnummer')}
              value={ohneNummer.length}
              icon={<IconId size={18} className="text-muted-foreground" />}
              tone={ohneNummer.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'ohneNummer' ? null : 'ohneNummer'))}
              active={filter === 'ohneNummer'}
            />
            <StatStripItem
              title={tx('Beiträge in Prüfung')}
              value={formatCurrency(offenSumme)}
              icon={<IconUserExclamation size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <KanbanWidget
            cards={cards}
            columns={columns}
            defaultCollapsed={['abgelehnt']}
            onCardClick={card => open(card.id.split(':')[1] ?? '')}
            onCardMove={(cardId, col) => {
              const r = mitgliedsantraege.find(x => x.record_id === cardId.split(':')[1]);
              const go = r ? flowActionFor('mitgliedsantraege', 'status', r.record_id, col) : null;
              if (go) { go(); undoToast(tx('Status wird im Ablauf bestätigt')); return tx('Im Ablauf bestätigen'); }
              return tx('Den Status ändert die Prüfung im Ablauf „Antrag prüfen“.');
            }}
            onAddCard={crud.mitgliedsantraege.canWrite ? col => crud.mitgliedsantraege.openCreate({ status: col }) : undefined}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Nachweis prüfen (ermäßigt)')}
              icon={<IconFileCheck size={16} />}
              items={nachweis.map(r => ({
                id: r.record_id,
                title: fullName(r),
                secondLine: (
                  <>
                    <span className={r.fields.ermaessigung_nachweis ? 'font-medium text-emerald-600' : 'font-medium text-destructive'}>
                      {r.fields.ermaessigung_nachweis ? tx('Nachweis vorhanden') : tx('Nachweis fehlt')}
                    </span>
                    <span className="text-muted-foreground"> · {r.fields.status?.label}</span>
                  </>
                ),
                action: actionOf(r),
              }))}
              onItemClick={open}
              empty={{ text: tx('Kein ermäßigter Antrag wartet auf Prüfung.') }}
            />
            <WorkList
              title={tx('Minderjährige: Erziehungsberechtigte')}
              icon={<IconUserExclamation size={16} />}
              items={minderjaehrig.map(r => {
                const complete = !!(r.fields.eb_vorname && r.fields.eb_nachname && r.fields.eb_email && r.fields.zustimmung_erziehungsberechtigter);
                return {
                  id: r.record_id,
                  title: fullName(r),
                  secondLine: (
                    <>
                      <span className={complete ? 'font-medium text-emerald-600' : 'font-medium text-destructive'}>
                        {complete ? tx('Angaben vollständig') : tx('Angaben unvollständig')}
                      </span>
                      <span className="text-muted-foreground"> · {`${r.fields.eb_vorname ?? ''} ${r.fields.eb_nachname ?? ''}`.trim() || '—'}</span>
                    </>
                  ),
                  action: actionOf(r),
                };
              })}
              onItemClick={open}
              empty={{ text: tx('Keine offenen Anträge von Minderjährigen.') }}
            />
            <WorkList
              title={tx('Familien & ihre Mitglieder')}
              icon={<IconUsersGroup size={16} />}
              items={familien.map(r => {
                const n = famCount.get(r.record_id) ?? 0;
                return {
                  id: r.record_id,
                  title: fullName(r),
                  secondLine: (
                    <span className={n === 0 ? 'font-medium text-amber-600' : 'text-muted-foreground'}>
                      {n === 0 ? tx('Noch keine Familienmitglieder') : countOf('familienmitglieder', n, appLabel('familienmitglieder'))}
                    </span>
                  ),
                  action: {
                    label: tx('Ergänzen'),
                    onClick: () => { window.location.hash = `/intents/familienmitglieder-ergaenzen?record=${encodeURIComponent(r.record_id)}`; },
                  },
                };
              })}
              onItemClick={open}
              empty={{ text: newest ? tx`Noch keine Familienanträge — zuletzt: ${fullName(newest)}` : tx('Noch keine Familienanträge.') }}
            />
            <ChartWidget<Mitgliedsantraege>
              title={tx('Anträge je Mitgliedsart')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.mitgliedsart, label: tx('Mitgliedsart') }}
              interaction={{ mode: 'drill', onSegmentClick: seg => { const id = seg.rowIds[0]?.split(':')[1]; if (id) open(id); } }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
