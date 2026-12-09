# ADR-0005: Images uploaded to the backend and stored on a volume, replacing Cloudinary

- **Status:** Proposed (depends on Q6)
- **Date:** 2026-12-09
- **Related:** PRD F8-AC4…7; parity P-91; Principles 3.10

## Context
v1 uploads images from the browser straight to Cloudinary with an unsigned preset, so anyone who knows the preset name can upload to that account. v1 stores only the `http` URL, with no type or size checks and no cleanup.

## Options
1. **Backend upload → `ImageStorage` → files on the `shopflick-data` volume; served by `GET /api/images/{id}`.** No external account. Works offline and in CI. Tied to one host's disk.
2. **Backend upload → Cloudinary (signed).** CDN delivery. Needs an account, secrets, and network access in tests.
3. Keep unsigned browser uploads. Rejected (anyone can upload).

## Decision
Option 1, behind an `ImageStorage` interface (`FileSystemImageStorage`), so option 2 can be added later as another adapter. Uploads are admin-only, sniffed by magic bytes (JPEG/PNG/WebP), at most 5 MB each and 8 per product. Keys are server-generated. Images are served with `Cache-Control: public, max-age=31536000, immutable` (the id never changes content). A daily job removes orphaned images older than 24 hours that no product or order item uses.

## Consequences
- `next/image` loads images from the same origin. No remote patterns are needed.
- Backups must include `/data/images` (same volume as the database).
- Tests: TC-IMG-01…10, TC-CAT-16.
