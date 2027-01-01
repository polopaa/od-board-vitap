# OD Board

A mobile first campus notice board for events that grant On Duty (OD) attendance. Built with React, Vite, Tailwind CSS, and Lucide icons.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build, run `npm run build`; `npm run preview` serves that build locally.

## Connect the live Google Sheets / Apps Script API

Copy `.env.example` to `.env.local` and set the deployed Apps Script Web App URL:

```env
VITE_OD_API_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
```

Restart the Vite server after changing environment variables. The app fetches an array of event objects from this URL on load. The response should use the schema in `src/data/events.json`, including `eligibility` as an array of strings. The `reviewStatus` field drives the Upcoming, Past, and Review Queue tabs.

The Submit Event form sends a `POST` request to the same URL with `Content-Type: text/plain;charset=utf-8` and a JSON string body. The submitted event has a unique `id` and `reviewStatus: "Draft"`. The Apps Script endpoint should parse the request body, save the event, and return a successful HTTP response. After a successful POST, the app fetches the list again. If the URL is missing or the GET fails, the bundled `src/data/events.json` list is shown with a fallback notice; event submission requires the live API.

## Local fallback data

The initial fallback list is in `src/data/events.json`. Each record follows the OD event schema. Sample registration links are placeholders. For data managed by a separate script, that script can append schema-valid objects to this file; restart the Vite dev server if the import does not refresh automatically.

## Notes

- Calendar links open Google Calendar with the event title, local event time, organizer, OD status, and proof instructions.
- The sample registration links are placeholders and should be replaced with real event links before publishing.
- Theme preference and submitted drafts are stored in local storage.
# od-board-vitap
