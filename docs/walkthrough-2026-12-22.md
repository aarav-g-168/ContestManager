# Website walkthrough — 22 December 2026

## Coverage

Browsed the local homepage, contest calendar, planner, journal, progress,
bookmarks, reminders, profile, settings, support, privacy, terms and admin pages.
Checked desktop light mode and a 375px mobile dark layout, mobile navigation,
platform search and filters, sorting, preference controls and signed-out gates.

Used a temporary local sample-data page to exercise the actual journal, profile,
settings, goals, feedback and contest-card components. This covered journal
selection/save/discard protection, invalid profile links, successful profile and
settings saves, editing goals, feedback failures/retries and separate action
spinners. All callbacks stayed in memory. The temporary route was removed.

Authenticated backend behavior uses the existing in-memory PostgreSQL suites;
this walkthrough did not create real accounts, send reminder emails, submit
production feedback, delete accounts or verify real inbox delivery. Real Google
OAuth, Storage uploads/downloads and production admin data need a signed-in
acceptance check after deployment.

## Fixes

- Contest search now trims pasted whitespace, accepts multiple search terms in
  any order and searches platform domains. The date strip uses the same search.
- Upcoming discovery and its date counts remove elapsed contests while a page
  remains open; personal history is preserved.
- The shared upcoming-feed cache now includes its 30-minute window in the key.
  This avoids serving a long-expired schedule on the first visit while it
  revalidates in the background.
- All mounted bookmark/reminder lists listen for successful account mutations.
  A late older response cannot overwrite a newer refresh. Transient failures
  retain the last known same-account values; authentication failures clear them.
- Requests keep their timeout even when an unmount cancellation signal is
  supplied. Profile and profile-photo reads also have deadlines instead of
  remaining in a loading state indefinitely.
- Guest discovery choices notify other mounted discovery panels in the same
  document, in addition to the existing cross-tab storage listener.
- Production dependency advisories reported during startup were checked through
  npm audit. Next.js and its ESLint configuration were patched together; the
  compatible transitive semver update was applied separately.

## Regression checks

`npm run test:walkthrough` covers pasted/multiword/domain search, authenticated
private requests, composed abort/deadline signals, response status preservation
and mutation notifications. It is included in `test:offline`.

No URL, database schema, paid service or secret changes are required for these
fixes. Local skills remain ignored.
