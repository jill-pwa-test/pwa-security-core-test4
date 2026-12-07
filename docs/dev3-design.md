# dev3 incremental development
- Preserve dev2 format and API; no migration of real data.
- Recovery reset checks candidate against existing password envelope before replacing it.
- Pending record transactions are registered for local lock cancellation; completed transactions remain committed.
- Rate limit uses a local monotonic waiting floor in addition to persisted wall-clock deadline; restart may extend waiting. Cross-window timing and reservations still require validation.
- Setup checks generation and background before writing. Full setup cancellation and orphan-store inspection remain open.
- Browser execution blocked by environment policy; no integration pass claimed.
- Remaining: IV ledger/backup branches, rotation, legacy compatibility, full error handling, settings, attachments, backup, UI/SW, iPhone and security review. DOC08 remains open.
