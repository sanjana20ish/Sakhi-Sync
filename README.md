# Sakhi-Sync | Basic community check-in

This is the **five-screen, frontend-only concept demonstration**. It is not the earlier full platform. No installation, sign-in, database, internet connection or API key is needed. There are no runtime dependencies beyond your browser.

## Open it
1. Save the ZIP and extract the entire folder. On Windows, right-click the ZIP and choose **Extract All**.
2. Open the extracted `index.html` in a current desktop browser such as Chrome or Edge. Keep the neighboring CSS, JavaScript and assets together. Alternatively open the self-contained `Sakhi-Sync_Basic-Demo.html`; its styles, scripts and fonts are embedded. The two entry points are equivalent and do not synchronize their practice sessions.
3. Start from **Overview → Start screening**, or open **ASHA desk** immediately to inspect six preloaded examples, one for each language preference.

## A two-minute walkthrough
- Choose **Anu (sample)**. Her age and fictional community area fill in. Select a preferred language and check the demo consent box. All UI text is English; the language choice records a preference only.
- Answer five prompts: cycle regularity, time between periods, a reported symptom, reported history and the requested next step. Back lets you revise earlier answers.
- Choose **Request a routine check-in** for an illustrative **Yellow** result. Read the five-answer summary and choose **Open ASHA desk**.
- Select a patient, expand the answers, then use **Mark reviewed** or **Complete follow-up**. The register and counts update in the browser. Use **Start another check-in** on the result page to begin a new draft. Existing demo entries stay in the register.

## Three useful records to show
- **Anu (Telugu):** requested a routine check-in (Yellow). The fictional worker has completed it.
- **Maya (Malayalam):** specifically requested worker review (Red). Her note has already been reviewed.
- **Tara (English):** reports often irregular periods but asks to keep the record only (Green). Green describes her request, not a medical all-clear.

The other three seeded notes show Nila awaiting review, Meera awaiting a check-in, and Leela requesting no follow-up. All answers, reviews and follow-ups are fictional.

## Pausing, switching patients and completed requests
- Returning to Overview during a questionnaire shows **Continue check-in** and the actual question number. If only registration is in progress, choose **Continue registration**.
- If you change the sample patient after answering questions, **Cancel** keeps the patient, answers, consent and progress. Confirming the switch clears the previous draft, requires fresh demo consent, and starts at Question 1. Previously submitted records are not changed.
- If a saved draft from an older version has a missing earlier answer, submitting the last question takes you to the first unanswered prompt and explains what to do next.
- On **ASHA desk**, choose **Completed requests** to see Anu’s completed check-in and Maya’s completed review. Record-only entries are not completed requests.

## Meaning of the labels
| Final choice | Display label | What it means here |
| --- | --- | --- |
| Keep the record only | Green | No practice follow-up requested |
| Request a routine check-in | Yellow | A routine check-in was requested |
| Ask an ASHA worker to review the note | Red | A worker review was requested |

Only the requested next step determines the label. It is not a medical screening algorithm, diagnostic category, urgency judgment or PCOS risk score. Other answers are summarized, not interpreted.

## Data and boundaries
All identities and answers come from predefined samples. There are no free-text identifiers, phone numbers, uploads or network requests. Tab-scoped session storage keeps progress across refreshes when the browser permits it. If storage is blocked, the demo still runs in memory; refreshing then loses changes. There is no durable clinical record and nothing is sent to a worker. Do not enter real patient information.

No WhatsApp, Bhashini, Gemini, voice processing, doctor account, backend, PostgreSQL, physical sensors, BLE, notifications or deployment is included. Future hardware compatibility has not been implemented or verified.

## Source and presentation assets
- `index.html`: document structure and navigation.
- `style.css`: responsive design, forms, result states and reduced-motion support.
- `data/samples.json`: editable fictional profiles, questions, seeded records and illustrative label mapping. A copy is embedded in the HTML for offline use.
- `tools/build_demo.py`: optional, standard-library-only authoring utility. After changing the JSON, CSS or JavaScript, run `python tools/build_demo.py` in the source folder to refresh both HTML entry points. End users do not run this command.
- `app.js`: navigation, form validation, questionnaire state, result summary and dashboard interactions.
- `assets/` and `licenses/`: local Manrope and Newsreader fonts plus their SIL Open Font Licenses.
- `screenshots/`: full-resolution browser captures of the five completed screens.
- `Quick-Start.pdf`: one-page presentation guide.

**Verification:** tested by opening extracted local files in Chrome and Edge with networking disabled. See `FINAL-TEST-REPORT.md` for the complete acceptance record. All three labels were exercised, including question navigation, consent, refresh, ASHA detail/updates, empty filters and a second check-in. Screen widths checked: 1440, 820, 390 and 320 pixels. This is browser viewport testing, not clinical validation or physical-device certification.

The dataset is intended for fictional edits only. If you reorder or change questions, update the seeded answer arrays to match and start with a fresh browser session. The requested-next-step prompt must retain its ID and its three options must match their outcome entries.
