/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "mitgliedsantrag": {
    "slug": "mitgliedsantrag",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [],
    "creates": [
      {
        "role": "main",
        "entity": "mitgliedsantraege",
        "fields": [
          {
            "key": "mitgliedsart",
            "required": true
          },
          {
            "key": "ermaessigung_nachweis",
            "required": true,
            "when": {
              "field": "mitgliedsart",
              "values": [
                "ermaessigt"
              ],
              "op": "in"
            }
          },
          {
            "key": "foerderbetrag",
            "required": false,
            "when": {
              "field": "mitgliedsart",
              "values": [
                "foerder"
              ],
              "op": "in"
            }
          },
          {
            "key": "spende",
            "required": false
          },
          {
            "key": "anrede",
            "required": true
          },
          {
            "key": "vorname",
            "required": true
          },
          {
            "key": "nachname",
            "required": true
          },
          {
            "key": "geburtsdatum",
            "required": true
          },
          {
            "key": "strasse",
            "required": true
          },
          {
            "key": "hausnummer",
            "required": true
          },
          {
            "key": "plz",
            "required": true
          },
          {
            "key": "ort",
            "required": true
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "telefon",
            "required": false
          },
          {
            "key": "zustimmung_erziehungsberechtigter",
            "required": false
          },
          {
            "key": "eb_vorname",
            "required": false,
            "when": {
              "field": "zustimmung_erziehungsberechtigter",
              "values": [
                "true"
              ],
              "op": "in"
            }
          },
          {
            "key": "eb_nachname",
            "required": false,
            "when": {
              "field": "zustimmung_erziehungsberechtigter",
              "values": [
                "true"
              ],
              "op": "in"
            }
          },
          {
            "key": "eb_email",
            "required": false,
            "when": {
              "field": "zustimmung_erziehungsberechtigter",
              "values": [
                "true"
              ],
              "op": "in"
            }
          },
          {
            "key": "arbeitsgruppen",
            "required": false
          },
          {
            "key": "zeitschrift",
            "required": true
          },
          {
            "key": "kontoinhaber",
            "required": true
          },
          {
            "key": "iban",
            "required": true
          },
          {
            "key": "sepa_zustimmung",
            "required": true
          },
          {
            "key": "satzung_akzeptiert",
            "required": true
          },
          {
            "key": "datenschutz_akzeptiert",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": null
      },
      {
        "role": "children",
        "entity": "familienmitglieder",
        "fields": [
          {
            "key": "vorname",
            "required": true
          },
          {
            "key": "nachname",
            "required": true
          },
          {
            "key": "geburtsdatum",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "ref": "hauptmitglied"
      }
    ],
    "selections": [],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {},
    "choices": []
  }
};
