# Publishing library media

GitHub Pages serves V2, local previews, tutorials and branch files. The original files stay in Git for recovery, indexing and deduplication. Shared uploads, administrator data and login records are separate. Never put credentials in a deployment folder. Use only free plans. Stop for login if required.

## Images

Cloudflare Pages project `loda-province-agency-images` serves the complete set of approved poster originals, Facebook parts and collages. Use the current main revision before committing new media. Keep Wrangler and Sharp under `.local/pages-tools`. For a fresh worktree install with `npm install --prefix .local/pages-tools --ignore-scripts --no-fund --no-audit --save-exact wrangler@4.177.0 @napi-rs/keyring@1.3.0 sharp@0.35.5`. Set npm_config_prefix to the absolute path of that directory for Wrangler. Use the approved account and OS keyring.

1. After checking source approvals and duplicates, generate the local catalog and previews. Run `node scripts/pages-images.cjs optimize` once. Review the previews, byte counts and `node scripts/pages-images.cjs plan`. The plan includes new tracked or untracked files relative to HEAD. Check each proposed path against the intended additions.
2. Run `node scripts/check.cjs` and `node --test tests/*.test.cjs`. For eligible images, run `node scripts/pages-images.cjs publish`. This uploads a **complete static snapshot** including prior images and checks each new URL, MIME type, CORS and SHA-256 before updating `scripts/pages-images.json`. Stop on failure or capacity warnings. Never deploy just the delta. For a full image-site audit run `node scripts/pages-images.cjs verify`.
3. Keep previous files, including numbered WebP posters which share a directory with agency profile images. Only approved `files` are removed from the Pages artifact. Keep the original name and relative path in the catalog. A replacement requires a new path and verification. Check the manifest diff before release.

## Ordinary public videos

Use the existing Firebase project `loda-province-agency-app`, Spark only. Check the plan and remaining free Hosting storage and transfer before every video release, including retained releases, verification and smoke downloads. Stop if unknown, insufficient or billed. Do not activate billing or enable new services. Use the existing login. The helper looks for firebase-tools in `.local/pages-tools` or `.local/pages-phase3/tools` (tested with 16.0.1).

1. Start with a clean checkout at the current public main revision. Inspect finished media from the approved TG Content Group folder, exclude recruitment and unpublished work, and compare source and output hashes with the private records. Assign the next V number, a descriptive MP4 download name, Khmer, Chinese and English titles, a preview image and group P. Preserve the original and keep tutorials separate.
2. Prepare a UTF-8 JSON array in a new private file under `.local`. Include exactly the new items. Each record has `url` (for example `media/content/V157.mp4`), `name` (original path relative to the work drive root, starting with `TG Content Group/`), `sha256` (original bytes) and `outputSha256` (approved MP4 bytes). Never commit the batch file. Run `node scripts/publish-tg.cjs plan .local/batch.json`. Without new videos the plan needs no file and nothing is uploaded. Check both image and video plans, quotas, previews and tests before either publication.
3. For a nonempty approved plan, run `node scripts/publish-tg.cjs publish .local/batch.json --spark-confirmed` only after confirming Spark and free capacity. The flag records the operator's check, it cannot check billing itself. The helper pushes only approved MP4s to the same public repository's dedicated `media/video-sources` branch with a separate index. It reuses a matching backup on retry. A different file at the same path stops the release. Keep that branch and the original files.
4. The helper pins the backup revision, prepares a complete Hosting snapshot, verifies each new backup, deploys only Hosting and checks each new primary URL for CORS, byte ranges, MIME and SHA-256. It saves `scripts/pages-videos.json` only after success. Do not deploy Firestore, Storage, Functions or sign-in settings. Existing videos keep their immutable routes. Full audits of all older files consume transfer quota and are unnecessary on daily runs.

Check both manifests and pending catalog entries before pushing main. If one host fails leave the live catalog and private success records unchanged. Inspect published snapshots and reuse verified routes on retry. The Pages build rejects public media without verified routes. Keep thumbnails, video posters, tutorials and the branch directory on Pages.

## Release

Run both test commands again. Build a fresh preview with `node scripts/package-pages.cjs` in a clean worktree without an existing `_site`. The package must stay below 1,000,000,000 bytes. Keep original relative paths, IDs, hashes and names for user history. Check V2 detail URLs, language, categories, ordinary and group downloads, video playback and the shared gallery before and after publishing. Old direct file paths for migrated assets are no longer served by Pages. Use V2 detail links for sharing.

Restore the most recent working V2 manifests and client together if routing needs to be rolled back. Preserve storage snapshots and source assets. Replacing the entire catalog with in-site copies would exceed the size budget.
