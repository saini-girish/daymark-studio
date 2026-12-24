# Daymark Studio v0.11.1 — Task editing and nesting

## Editing tasks in v0.11.1

Double-click a title, description, or checklist item to edit it. Click outside to save. Enter saves a title and Escape cancels an inline edit. Changes in an existing task’s editor save automatically once the fields are valid. New tasks are created with **Add task**.

Drag a top-level task by its handle onto the middle of another task to nest it. Drop near the top or bottom edge to reorder within the current board. Open a nested task’s menu and choose **Move to top level** to undo the nesting. Nested tasks retain their own notes, deadline, checklist, completion and sync bookkeeping.

Daymark Sync continues to use the signed-in onQ browser session with explicit permission. Daymark never needs a copied session token. The Chat2L pilot uses its separate OAuth connection.


- Double-click task names, descriptions and checklist text; F2 also opens the editor. Enter saves a single line, Ctrl/Cmd+Enter saves a description, Escape cancels, and clicking away saves. Blank task/checklist names are not saved.
- Drag a top-level open task using its handle onto the centre of another open task to nest it. Drop at the top or bottom edge to reorder within a board. The outline means nest; the line means reorder. A parent with nested full tasks cannot be nested again (one nesting level). Existing checklists remain intact. The child retains its original group, date, details, completion, ID and course/sync links. Its menu can promote it back to the top level. Deleting a parent promotes its nested full tasks instead of deleting them.
- Progress counts nested tasks as part of their parent, rather than as separate top-level segments. Calendar deadlines remain independent. Export a backup before updating. Keep the same hosted URL and Chrome profile.
- Daymark Sync v0.2.2 is bundled and independent of Chat2L. The extension reads selected, visible onQ pages using the signed-in user's normal browser session. No school password or session token extraction is required; course documents currently sync as links and available syllabus text, not a full searchable document index. Released grades are matched conservatively and manual marks preserved. An optional experimental read-only grade API uses documented current-user GET routes in the signed-in onQ tab, without exporting credentials. It falls back to the visible grade page when the API is unavailable. API grades without visible weights require review. A full registered Brightspace OAuth integration is not implemented.

## Update existing Render service

1. Export your workspace in Daymark. Keep it off GitHub.
2. Download the current public GitHub repository as ZIP or clone it. Create a backup branch. Overlay this release's files at the repository root, including the `extension/` and `downloads/` folders, then inspect the diff; do not overwrite newer changes you need. Remove the old generated `Daymark-Studio-v0.10.0.html` only after confirming the new build works.
3. With Node 22+, run `npm run build` and `npm test`. Commit the reviewed changes and push to the branch used by Render. On Render, open the existing daymark-studio service and deploy the new commit (Manual Deploy > Deploy latest commit if auto-deploy is off). Do not create a new service.
4. Reload your existing Daymark URL, verify your workspace and test editing, nesting, reordering and onQ sync. Publish a GitHub release with tag `v0.11.1` only after testing the deployment. This ZIP is a source release candidate, not a published deployment.

The separate ChatGPT-hosted private site has its own data and code. This Render package cannot update that site automatically.

---

# Daymark Studio Render update

First launch opens with an empty workspace. Choose courses offers three setup options:

- **Daymark Sync** is the recommended route for Queen’s onQ. Download the existing Chrome extension from Daymark, load it unpacked, and select courses after signing in to onQ. Approve the first import in Daymark. The bundled extension targets `https://daymark-studio.onrender.com`.
- **Chat2L** opens the existing read-only OAuth connection and imports courses already synced to the student's Chat2L account.
- **Manual entry** opens the New course form directly and saves courses in the current browser.

Deploy the entire extracted ZIP to the root of the repository connected to the existing Render service. The Docker build serves the updated website and the extension download. Keep the same URL and browser profile for existing workspaces. This package contains no personal workspace export. Saved sample workspaces can be cleared from the header after exporting edits.

The HTML is already built. Run `npm run build` to rebuild from `extension/` and `npm test` to verify the build's UI and hosted connector behavior locally.

# Daymark Studio 0.10.0 — hosted pilot

This kit adds a public-website backend. Students visit the hosted HTTPS URL, select Connect Chat2L, authorize in Chat2L, return to Daymark and sync. They do not install Daymark or Node.js. Students without already synced courses must complete Chat2L’s own setup. This is not a published site or a verified production release.

## One-time deployment (site owner only)

1. Extract this ZIP and create a private Git repository containing the extracted files at its root (not the ZIP). Do not include personal transcript files, backups or credentials.
2. In Render (https://dashboard.render.com/), choose New > Blueprint and connect the repository. Review the configuration and pricing before deploying. The included render.yaml selects one free Docker web service for a limited pilot. Alternatively, use New > Web Service, select the Docker runtime and configure /healthz as its health check. Docker builds without npm dependencies. Use only one server instance.
3. Open the generated HTTPS URL. Render supplies RENDER_EXTERNAL_URL and PORT. If deploying on another host, set PUBLIC_URL to the exact external HTTPS origin, with no path, and PORT if required. For a custom domain, set PUBLIC_URL to that domain and visit only that domain.
4. Click Connect Chat2L, authorize a test account and confirm that courses and deadlines actually appear. Repeat in a separate browser profile with a second account and confirm no cross-account data. Test expiry, reconnect, denial, a blank Chat2L account, PDF transcript import, and disconnect before inviting users. Check the syllabus weights against the LMS. If authorization is rejected, contact Chat2L with your public callback URL (`https://YOUR-DOMAIN/oauth/callback`) and ask about dynamic registration for web clients, supported scopes and issuer. CHAT2L_AUTH_HOSTS can explicitly allow additional trusted authorization hosts after confirming them with Chat2L; do not use wildcards.
5. Share the hosted URL only after successful live tests. For local development use the separate loopback server below; do not expose it publicly.

## Architecture and limitations

The hosted backend discovers Chat2L OAuth metadata, dynamically registers a public web client per authorization, validates single-use state and PKCE, exchanges tokens on the server, and makes read-only Streamable HTTP MCP calls. Each browser receives an opaque HttpOnly/Secure/SameSite=Lax session cookie. OAuth tokens are held in server RAM, never sent to client JavaScript. Course responses go to the browser; the server does not persist course records. Browser workspace and transcript data remain local to the browser. Export a backup regularly. There is no Daymark user account, multi-device synchronization, durable token store, or external grade sync yet. Use separate profiles on shared devices; disconnect clears the local workspace on confirmation. A fresh OAuth session after restart/expiry may require starting a new workspace to prevent accidental merging; export the previous workspace before doing so. Disconnect removes Daymark's server session; revoke access at Chat2L Settings > Connections to revoke the upstream grant.

This pilot has seven-day server sessions (or earlier on service restart), ten-minute pending OAuth state, same-origin POST checks, per-session refresh throttling and a bounded in-memory session map. It is not a high-availability or security-audited production deployment. Before a broad launch, add encrypted persistent sessions, stable verified account identity, account-scoped workspaces, stronger abuse/rate controls, operational monitoring, privacy/terms and retention policies, and a security review. Free hosting can sleep or restart. Mock tests do not establish compatibility with the actual Chat2L provider. The test environment has no outbound network and did not run a real OAuth exchange or browser-based end-to-end test. A live account and HTTPS host are required to verify those. Chat2L's docs describe OAuth PKCE and dynamic registration, but the exact live metadata and web redirect acceptance remain unverified. The existing text parsers are best-effort. Grades remain manual, apart from transcript imports; do not claim live grade sync. No affiliation with Chat2L is implied.

Run `npm test` (Node 22+) for the grade/transcript, local mock connector and hosted mock OAuth/isolated session tests. No dependency installation is needed for the hosted service or tests. The local optional `mcp-remote` dependency is only needed for the old local connector. To rebuild the standalone HTML run `node build.cjs`.

## Legacy local / offline kit

# Daymark Studio · independent pilot

Open Daymark-Studio-v0.11.1.html in current Chrome for the offline planner. Choose courses changes visibility. Course colours follow the current weighted grade. Edit unit goals changes both milestones. Theme, dark mode, order and edits save in this browser profile, subject to browser storage. Keep the file in place and export backups before moving or replacing it. Imported data stays in this browser. Use a fresh profile for presentations.

## Local Chat2L prototype

Install Node.js 22 or 24. From the extracted folder run these commands.

    npm install --ignore-scripts
    npm run local

Open http://127.0.0.1:43781 and click Connect Chat2L. This version uses the third-party mcp-remote client to open Chat2L OAuth in a browser. Use one trusted personal computer and a single Chat2L account. The client caches authorization locally in its own configuration directory. Stop the server with Ctrl+C. Do not expose it over a network. The offline file and Chrome panel do not use this server or share its storage.

The first connection replaces sample data and requests current courses, up to 120 days of dated work and syllabus excerpts. Subsequent page loads or Refresh fetch calendar deadlines for all readable courses, and update assessments and tasks for visible active courses. The calendar uses Toronto dates. Undated work has no calendar cell. Use Choose courses to enable new courses and refresh. Existing assessment edits are preserved. Use Review Chat2L syllabus for changed or ambiguous weights. Only simple complete 100% matches populate automatically. Verify section, units, drop rules and grade cutoffs. Grade entry is manual. This pilot parses text returned by Chat2L. Formats can change, undated tasks can be missed and tasks with identical names within a course can merge. Tasks stay until removed or checked. Always verify submissions in your LMS.

The local connector has passed simulated response tests only. Installation and authorization have not been verified against the live service. No official partnership is implied.

## Demo

Check a task, switch scenes, simulate the midterm and expand BIOL 201's marks. Select any Queen’s grade to update the exam target. The And if I beg? switch turns on when all counted grades are entered. Turn it off to hide the grade gaps. Finish PSYC 110, then reopen from the transcript. Hidden courses remain in projected GPA. Unit goals track passing completed courses. They do not certify degree eligibility.

## Embedding

Load extension/daymark.js as in embed.html. Call load with the per-user snapshot and listen for daymark-change. For automatic collection set widget.provider to an async function accepting selected course codes or null and returning records like those in sync-test.mjs. Use a trusted host to manage permissions. The included server is for local testing only. Chrome users can load extension as an unpacked extension for the offline side panel.

Run npm test for the core and mock connector checks. Run node build.cjs to rebuild the HTML. PDF.js licensing is in extension/LICENSE.

## Upgrade to 0.10.0 and import previous courses

Export a JSON backup from your existing Daymark page before upgrading. Stop the old server with Ctrl+C, extract the new kit into a separate folder, run `npm install --ignore-scripts` and `npm run local` there, then reload http://127.0.0.1:43781 in the same browser profile. This release deliberately keeps the existing local storage key. For an offline file at a new path or a new extension installation, import the backup if data does not carry over. Do not reset the demo unless you intend to erase the workspace.

Select **Import transcript** at the top or in Personal transcript. Use a text-based unofficial transcript PDF, text file, or paste course rows. For example:

    Fall 2025
    ANAT 100 Human Anatomy 3.00 3.00 A+ 12.900
    CHEM 112 General Chemistry 6.00 A
    Winter 2026
    PHGY 216 Physiology 3.00 0.00 IP

The parser reads one course per line, with course code, title, units (attempted and optional earned units), letter grade and optional grade points. Verify and edit all rows and terms before import. Letter grades count directly toward GPA without creating fictional percentages. IP creates an active course; unsupported statuses (including transfer, pass/fail, withdrawal) and missing grades are excluded by default. No OCR; paste course rows if the PDF is scanned or layout extraction fails. The real user's SOLUS layout has not been supplied or validated. The transcript is processed locally; no transcript is uploaded to Chat2L. Existing completed records are skipped, active matching records can be archived with confirmation while retaining assessments, distinct terms allow repeats. Ambiguous matches are skipped; inspect results and edit manually. Use Edit on an imported completed course to correct its grade or reopen it. Demo import replaces sample data only after confirmation.

Syllabus review now merges duplicate rows with normalized matching names and equal weights, including date suffixes on midterm headings. Differing weights remain visible for review, and the same assessment cannot be selected twice with conflicting weights. Verify legitimate similarly named assessments against the original syllabus; numbered assessments remain distinct.
