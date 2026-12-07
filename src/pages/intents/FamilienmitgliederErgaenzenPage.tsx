/**
 * Familienmitglieder ergänzen — 3-Schritt-Wizard.
 * Steps: 1) Familienantrag als Hauptmitglied wählen → 2) Familienmitglieder erfassen (beliebig viele) → 3) Prüfen & anlegen.
 * Reads: mitgliedsantraege. Writes: familienmitglieder (ein Datensatz pro Eintrag, über flow.submit).
 * Composes: IntentWizardShell, EntitySelectStep, ListEntries, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { ListEntries } from '@/components/blocks/ListEntries';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup } from '@/lib/journey';
import { useFamilienmitgliederErgaenzenFlow } from '@/lib/journey/flows/FamilienmitgliederErgaenzen';
import { tx } from '@/i18n';

export default function FamilienmitgliederErgaenzenPage() {
  const [step, setStep] = useState(1);
  const flow = useFamilienmitgliederErgaenzenFlow({
    steps: { hauptmitglied: 1, vorname: 2, nachname: 2, geburtsdatum: 2 },
    items: {
      hauptmitglied: r => {
        const art = fieldLookup(r, 'mitgliedsart')?.label;
        const status = fieldLookup(r, 'status')?.label;
        return {
          id: r.id,
          title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
          subtitle: [art, status].filter(Boolean).join(' · '),
        };
      },
    },
  });

  return (
    <IntentWizardShell
      title={tx('Familienmitglieder ergänzen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Trage zu einem Familienantrag weitere Haushaltsmitglieder nach.'),
        needs: [tx('Name des Hauptmitglieds'), tx('Vorname, Nachname und Geburtsdatum jeder Person')],
      }}
    >
      <WizardStep label={tx('Familienantrag')} description={tx('Wähle den Antrag, zu dem die Personen gehören.')}>
        <EntitySelectStep
          {...flow.picks.hauptmitglied.select}
          {...flow.pick('hauptmitglied')}
          searchPlaceholder={tx('Name oder E-Mail suchen …')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Familienmitglieder')}
        description={tx('Erfasse jede Person einzeln und füge sie hinzu — so viele du brauchst.')}
        needs={['hauptmitglied']}
      >
        <ListEntries list={flow.lists.familienmitglieder}>
          <Bound form={flow.forms.familienmitglieder} name="vorname" />
          <Bound form={flow.forms.familienmitglieder} name="nachname" />
          <Bound form={flow.forms.familienmitglieder} name="geburtsdatum" />
        </ListEntries>
        <StepNav
          onBack={() => setStep(1)}
          onNext={() => flow.validateStep(2)}
          nextStepLabel={tx('Prüfen')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Familienmitglieder erscheinen sofort beim Familienantrag.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Antrag prüfen'), href: '#/intents/antrag-pruefen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
