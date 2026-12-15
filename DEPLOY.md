# Deploy the UPSC Newspaper Analyzer

One Node service on the Render Free plan serves both the React frontend and the
Express API. Connect this repository as a Render Blueprint with branch `main`
and path `render.yaml`. For an existing Blueprint, switch its tracked branch
to `main` and sync, rather than creating a second service. Confirm the next
deployment uses `main` and the expected commit.

Use a dedicated, billing-disabled Google AI Studio project for this public app.
Set only its server-side `GEMINI_API_KEY` in Render. Do not put it in Git,
client environment variables, screenshots, or logs. Public analysis accepts
real PDFs up to 10 MB. The public service allows up to 25 analysis attempts
per UTC day and two active requests at a time. The counters are in-memory
per instance and reset on restart; they are not a substitute for free-tier
provider quotas. When a limit is reached, the app returns a message to retry.

Once Render says Live, open the app from a signed-out browser and upload a small,
non-sensitive PDF. A successful analysis returns topic cards. A 200 from
`/health` only confirms that the server is running. PDF contents are sent
to Google Gemini for processing.

For a private deployment, set `PUBLIC_ACCESS=false` and a fresh `DEMO_PASSWORD`
in the deployment configuration. Sign in as `demo`. Keep the password out of Git.
