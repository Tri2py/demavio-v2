# Node.js operations and encrypted recovery

The web app and maintenance worker use the same PostgreSQL database and persistent media directory. Apply all migrations before starting either service. Nothing here requires running the retained Django code.

## Local worker

```powershell
npm run maintenance
npm run maintenance:watch
```

The first runs expiry cleanup once. The second runs hourly with demo checks and creates one encrypted backup per UTC day while running. It also runs immediately at startup. Keep the process running; this development command does not install a Windows service. Restarting the worker may produce another backup that day. Backups are deliberately not auto-pruned; arrange off-machine copies and a storage/retention policy.

After `npm run build`, the equivalent production command is:

```sh
node dist/scripts/maintenance.js --watch --check-demos --backup
```

The Docker Compose `maintenance` service runs that command and restarts automatically. Docker configuration has not been executed in the Windows development environment. Check worker logs and archive delivery on the deployment host.

Expired authentication sessions, reset tokens, rate-limit buckets and temporary contact handoffs are removed without changing project content. Conversation/enquiry deletion is gated by the administrator's explicit retention approval; the settings form requires a published privacy page before enabling it. The supplied local policy is not approved automatically. Closed enquiries are removed only after the configured period; linked conversations remain while an enquiry needs them. Backups preserve data until their own retention expires, so include archives in the published policy.

Demo checks run only for active external endpoints on `DEMO_ALLOWED_HOSTS`. They use HTTPS HEAD, a verified public IPv4 address, a five-second timeout and no redirects. A failed check disables public launch through availability checks. Checks do not reset external applications or enforce their session duration; those require integration with each application. Local representations are development fixtures only.

## Keys and archives

`npm run backup` writes `data/backups/demavio-<timestamp>.enc`. It takes a repeatable-read logical snapshot of application tables, records migration names, includes media and checksums, compresses it and authenticates/encrypts it with AES-256-GCM. It verifies the encrypted archive immediately after writing. Runtime environment files are excluded.

In production, set `BACKUP_KEY` to the base64 encoding of 32 cryptographically random bytes in private server settings. Preserve it separately in a secrets manager or offline private store. A missing key stops production backups; a different or lost key prevents recovery. In development only, an absent key is generated into ignored `data/backup-key`. Do not commit that file or upload it with the archives. `MEDIA_ROOT` may select an absolute persistent upload directory; otherwise it defaults to `public/media`.

Verification without restoring:

```powershell
npm run backup -- --verify PATH_TO_ARCHIVE.enc
```

The format targets a small initial deployment: snapshots/media are buffered in memory and verified decompression is capped at 1 GB. For large datasets use managed continuous PostgreSQL backup or `pg_dump` plus coordinated media snapshots. Pause uploads during a formal recovery-point backup if database/media consistency across concurrent edits is required. Use private storage because database snapshots include account hashes and customer records.

## Restore to a separate empty destination

Create a separate database and media directory. Apply the exact migrations listed in the archive to that database using `npm run db:migrate` with its connection configured. Do not import fixture/source data. Restore refuses nonempty application tables or media files, schema mismatch, invalid paths and media checksum mismatch. It does not overwrite the running database.

Set `RESTORE_DATABASE_URL` and `RESTORE_MEDIA_ROOT` privately to those separate destinations, retain `DATABASE_URL` for the existing database, then run:

```powershell
npm run backup -- --restore PATH_TO_ARCHIVE.enc
```

Production compiled equivalent: `node dist/scripts/backup.js --restore PATH_TO_ARCHIVE.enc`. Verify the restored application under a separate origin before deciding to switch deployment configuration. Active sessions/reset tokens in the archive are restored as part of the snapshot; revoke sessions/reset tokens before a disaster-recovery cutover if appropriate.

`npm run backup:check` is a guarded development recovery drill: it works only with this workspace's `127.0.0.1:55432/demavio` cluster, creates a fresh database with its own generated name, migrates/restores it, compares every restored table's row contents and verifies media, and drops only that test database. It retains the encrypted archive and recovered test media. It never edits the running database. The drill passed locally with 31 tables and an uploaded image.
