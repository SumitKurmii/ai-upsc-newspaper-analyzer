# Publish a Daily Papers edition

The archive starts empty. Daily Papers reads a checked-in index and a single
JSON file per edition; readers never call Gemini to open these saved notes.
Regular uploads and My Uploads are independent of this archive. Only a maintainer
who can merge a repository change can publish.

1. Analyze a newspaper you are allowed to process using the ordinary upload flow.
2. Save the analysis JSON using the analysis export, or copy the successful
   `/api/analyze/pdf` response from the browser Network panel to a local
   `reviewed-notes.json` file. Review it for accuracy, original wording, and
   privacy before publication. Do not include the PDF, its filename, personal
   information, or substantial copies of the article text.
3. From the repository root, under Node.js 24:

   ```sh
   node client/scripts/publish-daily-paper.mjs YYYY-MM-DD "Newspaper name" "City or edition" /path/to/reviewed-notes.json
   node --test client/scripts/publish-daily-paper.test.mjs
   ```

   Use the paper's publication date (not the upload date). The script rejects
   duplicate dates for the same newspaper and edition. To correct a published
   analysis, update the existing detail JSON and adjust the index topic count
   if needed. Review both changes together; avoid concurrent publishing from
   separate branches without regenerating the index after reconciling them.
4. Review and commit the index and the matching edition under
   `client/public/daily-paper-archive/`. Do not commit the local source file. Deploy
   through the usual main-branch Render build, then open Daily Papers and
   select the edition from a signed-out browser.
