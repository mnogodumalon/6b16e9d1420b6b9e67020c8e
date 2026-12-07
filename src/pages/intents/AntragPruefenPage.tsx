/**
 * Antrag prüfen — 4-Schritt-Wizard für die Geschäftsstelle.
 * Steps: 1) Offenen Antrag wählen → 2) Angaben, Nachweis & Zustimmung ansehen → 3) Prüfvermerk eintragen → 4) Prüfen & entscheiden (aktivieren / ablehnen / in Prüfung setzen).
 * Reads: mitgliedsantraege. Writes: mitgliedsantraege (update: pruefvermerk, status).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IconCheck, IconX, IconFileText, IconUserShield } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { fieldText, fieldLookup, fieldDate, fieldNumber } from '@/lib/journey';
import { useAntragPruefenFlow } from '@/lib/journey/flows/AntragPruefen';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { tx } from '@/i18n';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4 py-2 border-b border-border last:border-0">
      <dt className="text-sm text-muted-foreground sm:w-56 shrink-0">{label}</dt>
      <dd className="text-sm text-foreground min-w-0 break-words">{children}</dd>
    </div>
  );
}

export default function AntragPruefenPage() {
  const [step, setStep] = useState(1);
  const flow = useAntragPruefenFlow({
    steps: { mitgliedsantraege: 1, pruefvermerk: 3 },
    items: {
      mitgliedsantraege: r => ({
        id: r.id,
        title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
        subtitle: [fieldLookup(r, 'mitgliedsart')?.label, fieldLookup(r, 'status')?.label].filter(Boolean).join(' · '),
      }),
    },
  });

  const selectedId = flow.pick('mitgliedsantraege').selectedId as string | undefined;
  const rec = selectedId ? flow.picks.mitgliedsantraege.recordOf(selectedId) : undefined;

  const art = rec ? fieldLookup(rec, 'mitgliedsart') : null;
  const status = rec ? fieldLookup(rec, 'status') : null;
  const geb = rec ? fieldDate(rec, 'geburtsdatum') : null;
  const beitrag = rec ? fieldNumber(rec, 'jahresbeitrag') : null;
  const nachweis = rec ? fieldText(rec, 'ermaessigung_nachweis') : '';
  const nachweisUrl = /^https?:\/\//.test(nachweis) ? nachweis : null;
  const zustimmung = rec ? rec.fields.zustimmung_erziehungsberechtigter === true : false;
  const ebName = rec ? `${fieldText(rec, 'eb_vorname')} ${fieldText(rec, 'eb_nachname')}`.trim() : '';
  const ebEmail = rec ? fieldText(rec, 'eb_email') : '';

  return (
    <IntentWizardShell
      title={tx('Antrag prüfen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{ description: tx('Mitgliedsantrag sichten, Ergebnis vermerken und über die Aufnahme entscheiden.'), needs: [tx('Name des Antragstellers')] }}
    >
      <WizardStep label={tx('Antrag')} description={tx('Welchen neuen oder in Prüfung befindlichen Antrag möchtest du bearbeiten?')}>
        <EntitySelectStep
          {...flow.picks.mitgliedsantraege.select}
          {...flow.pick('mitgliedsantraege')}
          searchPlaceholder={tx('Name oder E-Mail …')}
          emptyText={tx('Aktuell gibt es keinen offenen Antrag.')}
        />
      </WizardStep>

      <WizardStep label={tx('Angaben')} description={tx('Angaben, Nachweis und Zustimmung im Überblick.')} needs={['mitgliedsantraege']}>
        {rec ? (
          <div className="space-y-4">
            <dl className="rounded-xl border border-border bg-card p-4 overflow-hidden">
              <Row label={tx('Name')}>{`${fieldText(rec, 'vorname')} ${fieldText(rec, 'nachname')}`.trim()}</Row>
              <Row label={tx('Mitgliedsart')}>{art?.label ?? '—'}</Row>
              <Row label={tx('Geburtsdatum')}>{geb ? formatDate(geb) : '—'}</Row>
              <Row label={tx('Jahresbeitrag')}>{beitrag != null ? formatCurrency(beitrag) : '—'}</Row>
              <Row label={tx('Status')}>
                {status ? <StatusBadge statusKey={status.key} label={status.label} /> : '—'}
              </Row>
            </dl>

            {art?.key === 'ermaessigt' && (
              <div className="rounded-xl border border-border bg-card p-4 flex items-start gap-3 overflow-hidden">
                <IconFileText size={20} className="shrink-0 text-muted-foreground mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{tx('Nachweis für Ermäßigung')}</p>
                  {nachweis ? (
                    nachweisUrl ? (
                      <a href={nachweisUrl} target="_blank" rel="noreferrer" className="text-sm text-primary underline">
                        {tx('Nachweis öffnen')}
                      </a>
                    ) : (
                      <p className="text-sm text-foreground break-words">{tx('Nachweis liegt vor.')}</p>
                    )
                  ) : (
                    <p className="text-sm text-amber-700">{tx('Es wurde kein Nachweis hochgeladen.')}</p>
                  )}
                </div>
              </div>
            )}

            {geb && (
              <div className="rounded-xl border border-border bg-card p-4 flex items-start gap-3 overflow-hidden">
                <IconUserShield size={20} className="shrink-0 text-muted-foreground mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{tx('Erziehungsberechtigte Person')}</p>
                  <p className="text-sm flex items-center gap-1.5">
                    {zustimmung ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700"><IconCheck size={16} />{tx('Zustimmung liegt vor')}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-muted-foreground"><IconX size={16} />{tx('Keine Zustimmung angegeben')}</span>
                    )}
                  </p>
                  {(ebName || ebEmail) && (
                    <p className="text-sm text-foreground break-words">{[ebName, ebEmail].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
              </div>
            )}

            <StepNav onBack={() => setStep(1)} onNext={() => setStep(3)} nextStepLabel={tx('Prüfvermerk')} />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>{tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}</StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Prüfvermerk')} description={tx('Halte das Ergebnis deiner Prüfung fest.')} needs={['mitgliedsantraege']}>
        <div className="space-y-4">
          <Bound form={flow.forms.mitgliedsantraege} name="pruefvermerk" rows={5} />
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Entscheiden')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Entscheidung')} description={tx('Aktivieren, ablehnen oder weiter in Prüfung halten.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Der Status des Antrags wird gesetzt und dein Prüfvermerk gespeichert.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          actions={{ copy: false, print: false }}
          next={[
            { label: tx('Familienmitglieder ergänzen'), href: '#/intents/familienmitglieder-ergaenzen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
