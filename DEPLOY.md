# Host the UPSC Analyzer on Render
Deploy this repository as a Render Blueprint using `render.yaml`. It builds the
React app and serves the frontend and Express API from a single origin.
Use the Free instance, and enter a dedicated Google AI Studio key only in
Render's secret prompt for `GEMINI_API_KEY`. Do not put it in Git, a Vite
environment variable, or an email. Render generates `DEMO_PASSWORD`; retrieve
it in the service's Environment settings. Use `demo` as the username.
`GEMINI_MODEL` can override the default `gemini-3.5-flash-lite` if needed.

Once deployed, open `/health` for HTTP 200, then open the site, sign in and
analyze a small non-sensitive sample PDF with exam-relevant material. Confirm
the resulting topic cards display. Uploaded PDFs are sent to Gemini, so don't
use private documents. The upload limit is 10 MB. The free service can sleep
and take time to respond on the next visit.
