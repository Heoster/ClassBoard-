# CODEEX Studio / ClassBoard

> **Still in development.** A browser-based presentation board for annotating PDFs, drawing, teaching and presenting. It can use an existing computer, tablet, display or projector; direct drawing on a display requires compatible touch or pen hardware.

## Using the board

- Open `/viewer?local=1` to start a blank board or choose a PDF without an account or upload. **Local work is temporary**: export the annotated PDF before leaving or refreshing.
- New boards start with the white pen. Use the pen options to choose another pen, colour or width; use darker ink on light PDF pages.
- Three-finger pinch zooms on touch screens. Zoom controls and mouse controls are also available. In viewer Settings → Tools, enable “Auto-hide toolbar on board tap” to clear the toolbar while using the board; tap Tools to bring it back. This preference is remembered on the device.
- Signed-in users can upload PDFs and open their private cloud library. Cloud edits are saved as version-checked snapshots. If a save fails or a second device changes the same document, export your work before leaving; automatic merging is not supported.
- PDF export is a separate file and may differ from the on-screen view, especially for rotated annotations.

The public product page is at `/`; `/developer` describes Heoster and links to public profiles. Signed-in visitors and installed-app launches open `/dashboard`; local viewing remains available without signing in.

## Development

Requires Node.js **22.12 or newer** and Corepack. The package manager is pinned in `package.json`.

```bash
npm install --global corepack@0.34.6  # update the bundled Corepack signing keys
corepack enable
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open `http://localhost:3000`. The local viewer does not require Supabase configuration. Cloud features require a Supabase project and the following in `.env.local` (see `.env.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Use only the public/publishable key in browser-visible configuration; **never** put a service-role key there. Configure Supabase Auth, allowed URLs and email delivery for your deployment.

### Database migrations

Apply **all** files in `supabase/migrations/` in filename order to the target Supabase project. Back up the database first. The `20260912000003_atomic_annotation_snapshots.sql` migration is required for cloud saves: it adds an atomic, owner-checked, versioned snapshot function and revokes direct annotation writes. Deploy the migration and matching application version together; older app versions that directly write annotations will no longer save. Test migrations and RLS on a staging project before applying them to production.

Concurrent editors are not automatically merged. A stale editor is blocked from overwriting a newer snapshot and should export its work before reopening the document. Pending or failed cloud edits remain only in the open browser session; this is **not** durable offline sync.

### Checks

```bash
corepack pnpm typecheck
corepack pnpm test
corepack pnpm audit --audit-level high
corepack pnpm build
corepack pnpm start
```

CI runs these checks. The test suite includes a local PostgreSQL-compatible test of snapshot rollback, revision conflicts and ownership checks; it does not replace testing against your actual Supabase project and policies.

## Deployment checklist

1. Provision a Node.js 22.12+ host and HTTPS; set the public Supabase URL and publishable key at **build time** and runtime. Local-only use does not require them.
2. Back up the database, apply every migration in order on staging, and verify sign-in, owner isolation, uploads, concurrent edits, failed saves, exports and backup restoration using test accounts. Then coordinate the snapshot migration and application release.
3. Build with `corepack pnpm install --frozen-lockfile && corepack pnpm build`, then run `corepack pnpm start` on a Node-capable host. Configure rate limiting, monitoring, logs, backups, incident response, storage limits and retention at your hosting/Supabase provider.
4. Exercise PDF upload/export, the three-finger gesture, accessibility and layout on supported browsers and physical devices. This repository does not establish a production service-level guarantee.
5. Audit dependencies regularly. Overrides in `pnpm-workspace.yaml` pin security fixes and should be reviewed when upgrading.

## Limitations

- Android packaging/signing and device validation are not complete. The old APK is not offered as a current release, and `scripts/build-apk.sh` intentionally fails rather than producing an unverified or placeholder APK.
- QR session delivery, phone pairing, multi-user real-time editing and PPT/PPTX conversion are not implemented. `/upload` supports signed-in PDF uploads; `/upload/:sessionId` is disabled. `/api/import` rejects unsupported uploads.
- Browser-only sessions should not be assumed to survive reload, crashes, a closed tab or network loss. Save a PDF export before leaving. The service-worker source is not currently registered by the application, so offline startup is not guaranteed.
- A password-protected or unsupported PDF may not open. The PDF exporter and input behaviour require further real-device testing.
- Lint is not part of the build because the repository's legacy ESLint configuration is not yet migrated to ESLint 9. Type checking and tests run separately.

## License

See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

### Development cache troubleshooting

Development and production builds use separate output directories (`.cache/next-dev` and `.next`). If a browser still shows a webpack runtime error after an update, export any unsaved local board work, then reload the page; a hard reload may be needed to replace stale scripts. If it persists, stop the development server, remove `.cache/next-dev`, and start it again. The service-worker source does not cache Next.js chunks, and is not currently registered by the application.
