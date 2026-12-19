# 📰 UPSC Newspaper Analyzer

An AI-powered full-stack web application that analyzes newspaper PDFs for UPSC Civil Services Exam relevance. Powered by the Google Gemini API, it extracts key topics, maps them to UPSC syllabus sections, and provides structured study insights.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, Tailwind CSS v4, Framer Motion |
| Backend | Node.js, Express 5, Multer |
| AI | Google Gemini API (`@google/genai`) |

---

## Run locally

Use Node.js 24 and a Google AI Studio API key.

1. Install dependencies with `npm ci --prefix client` and `npm ci --prefix server`.
2. Copy `server/.env.example` to `server/.env` and set `GEMINI_API_KEY`.
3. Run `npm run dev --prefix server` and, in a second terminal, `npm run dev --prefix client`.
4. Open http://localhost:5173. The local API listens on port 7001 by default.

The Analyzer accepts newspaper PDFs up to 10 MB and extracts structured
Prelims and Mains notes. Files are sent to Google Gemini for analysis; don't
upload sensitive material.

## Saved and daily papers

- **My Uploads:** Opt in when analyzing a PDF to keep the PDF and notes in the
  current browser profile. Reopen, download or delete the saved upload. Using
  the exact same PDF in that browser reopens the saved analysis. Local history
  does not sync between devices and can disappear when browser data is cleared.
- **Daily Papers:** Browse public, reviewed notes by the newspaper's publication
  date, name and edition. Opening an edition does not trigger an upload or a
  Gemini request. User uploads never populate the archive automatically.
- **Publish a Daily Paper:** Download the analysis notes as JSON, review and edit
  the facts and summaries, and run the following from the repository root:

  ```sh
  node client/scripts/publish-daily-paper.mjs YYYY-MM-DD "Newspaper" "Edition" reviewed-notes.json
  ```

  Review the two changed files under `client/public/daily-paper-archive/`, then commit
  and deploy. Publish only notes you are allowed to share, with no private
  details or copied article text. Never commit an original newspaper PDF.

## Production deployment

See [DEPLOY.md](DEPLOY.md) for the main-branch Render release and public usage controls.

## License

See [LICENSE](LICENSE).
