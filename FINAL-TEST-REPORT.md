# Sakhi-Sync | Final correction and QA report

**Scope:** ₹1,500, frontend-only demonstration. **Release recommendation:** Ready to deliver for the agreed demonstration. This is not a clinical product.

## Corrections made

| Audit item | Resolution |
|---|---|
| H1 · Clinical ambiguity | The ASHA register and patient detail say **Requested next step**. Every colored category in the register carries its action text; the register and result explicitly say colors do not indicate medical risk or urgency. |
| M1 · Narrow-phone overflow | The grid and register columns can shrink; text can wrap. Verified across all five screens at 320 px. |
| M2 · Source readability | Reformatted JavaScript and CSS. The CSS formatting pass preserved the parsed rules and values; no formatter dependency was added to the shipped prototype. |
| M3 · Result interpretation | Remains intentionally non-clinical. Outcomes follow the participant's requested next step, not symptoms. No new screening model was introduced. |
| L1–L2 · Navigation and storage | A direct skip-link fragment renders and focuses the overview. A blocked-storage notice appears before the first action; in-memory interactions remain usable. |
| L3–L4 · Review and restart | A reviewed record remains visible when it leaves the active filter, with an explanation. A new draft can be started directly from the result without clearing existing records. |
| L5–L6 · Data robustness | The outcome maps by named prompt and option, not a hard-coded fifth index. Seed data is validated; malformed data shows a recovery message. Removed the unused icon. Fictional display data is escaped before rendering. |
| L7–L8 · Readability and headings | Enlarged the audited small informational labels, improved form borders, and made the question the first actual heading. |

The broader product-vision copy, multiple symptom selection and editable names were not necessary to fix the audit findings. Fixed fictional profiles remain intentional.

## Browser results

Both entry points were opened directly from an extracted ZIP with networking disabled. Tests cycled through the five pages at each viewport width and checked for page-level horizontal overflow.

| Browser on Windows | Widths checked | Layout checkpoints passed | Unexpected browser errors | External HTTP(S) requests |
|---|---|---:|---:|---:|
| Chrome 158.0.8127.108 | 1440, 820, 390, 320 px | 20/20 | 0 | 0 |
| Microsoft Edge 158.0.4370.61 | 1440, 820, 390, 320 px | 20/20 | 0 | 0 |

Verified: landing/navigation; required fictional profile and consent; unanswered-question validation; Back/Next; all three labels and five-answer summaries; result reload without duplicate entry; ASHA row and detail selection; review and follow-up completion; filter empty state and reset; retained reviewed record; new check-in; browser back/forward; keyboard skip; direct skip fragment; blocked storage; malformed data fallback. The same symptom/history choices produced all three labels when only the requested action changed.

## Handoff contents and setup

- Standalone HTML: open directly in Chrome or Edge. No server, account, API key, installation or internet required.
- Modular source: index HTML, app JavaScript, stylesheet and editable sample JSON. Local fonts and their license notices are bundled.
- Optional authoring utility: standard-library Python, used only to regenerate the HTML after source edits; no runtime package is required.
- README, one-page PDF guide, five actual browser screenshots, and this report.

## Boundaries and limitations

Only fictional check-ins and fixed responses are included. The interface is English; preferred language is a sample field. Browser tab storage, when available, keeps the demo state; there is no shared, durable clinical record. Registration, consent, results and follow-ups are demonstration interactions only. No WhatsApp, Gemini, Bhashini, voice, backend, database, authentication, doctor dashboard, hardware, BLE, notification or paid service was added. No diagnostic or sensor-accuracy claim is made.

Chrome and Edge viewport checks are not physical-device tests, a formal accessibility certification, or a clinical validation. Opening in other browsers was not part of this final test run.

**QA system date:** 2026-12-10

**Tested standalone SHA-256:** `4a1dd4a37756b7cf402f53a50ad0e442038649df81537682af7ac689c3779f0c`

## Six-record sample refresh

The starting register now has six fictional check-ins covering Telugu, Hindi, Kannada, Tamil, Malayalam and English. Anu's routine check-in is complete; Maya's requested review is complete; Tara reports often irregular periods but requests no follow-up. Labels represent requested actions, never medical judgements.

Rechecked offline in Chrome and Edge at 1440, 820, 390 and 320 pixels. Both browsers passed all 20 layout checkpoints and all three result paths. Direct checks confirmed the starting totals (six completed questionnaires, one awaiting worker review, one open routine check-in), each new sample's language and outcome, and Tara's actual questionnaire answers. A simulated older tab retained its draft, an existing worker review and its own submitted record when the new examples were added. No unexpected browser errors or external HTTP(S) requests were observed.

## Final resume and patient-switch regression
**Status: passed in Chrome and Microsoft Edge, offline.** The normal five-screen flow passed at 1440, 820, 390 and 320 px (20 screen/layout checkpoints per browser). Each browser also ran targeted regressions using **both** the modular and standalone entries:

- Left Anu’s check-in after Question 2. The landing action correctly displayed **Continue check-in · Question 3 of 5** and reopened Question 3.
- Canceled a switch to Maya. The full draft (including Anu, her answers, consent, language and index) was unchanged.
- Confirmed the same switch, reconsented, visited Overview and resumed. Maya opened at Question 1 with all answers blank; the five answers produced Maya’s result. No old patient answer or consent was carried over.
- Reproduced an older incomplete draft at the final question. Submission returned to Question 1, explained the missing answer, and allowed successful completion; no silent dead end.
- The Completed requests filter showed Anu and Maya’s two completed requests, excluding Tara’s record-only entry and a newly pending request. Reloading did not duplicate the submission.
- Six fictional examples and their recorded states remained intact; reviewed records and an existing in-progress draft from an older tab remained usable. The original core tests, including native validation, all three non-clinical labels, guarded navigation, storage fallback and responsive layout, also passed. No unexpected browser/page errors or external HTTP(S) requests were recorded.

No runtime dependencies, live integrations, medical scoring, new pages or real data were added. Browser viewport checks are not a physical-device test or a guarantee that every possible defect has been found.
