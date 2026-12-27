# Publishing library media

GitHub Pages serves V2, local previews, tutorials and branch files. The original files stay in Git for recovery, indexing and deduplication. Shared uploads, administrator data and login records are separate. Never put credentials in a deployment folder. Use only free plans. Stop for login if required.

## Images

Cloudflare Pages project `loda-province-agency-images` serves the complete set of approved poster originals, Facebook parts and collages. Use the current main revision before committing new media. Keep Wrangler and Sharp under `.local/pages-tools`. For a fresh worktree install with `npm install --prefix .local/pages-tools --ignore-scripts --no-fund --no-audit --save-exact wrangler@4.177.0 @napi-rs/keyring@1.3.0 sharp@0.35.5`. Set npm_config_prefix to the absolute path of that directory for Wrangler. Use the approved account and OS keyring.

1. After checking source approvals and duplicates, generate the local catalog and previews. Run `node scripts/pages-images.cjs optimize` once. Review the previews, byte counts and `node scripts/pages-images.cjs plan`. The plan includes new tracked or untracked files relative to HEAD. Check each proposed path against the intended additions.
2. Run `node scripts/check.cjs` and `node --test tests/*.test.cjs`. For eligible images, run `node scripts/pages-images.cjs publish`. This uploads a **complete static snapshot** including prior images and checks each new URL, MIME type, CORS and SHA-256 before updating `scripts/pages-images.json`. Stop on failure or capacity warnings. Never deploy just the delta. For a full image-site audit run `node scripts/pages-images.cjs verify`.
3. Keep previous files, including numbered WebP posters which share a directory with agency profile images. Only approved `files` are removed from the Pages artifact. Keep the original name and relative path in the catalog. A replacement requires a new path and verification. Check the manifest diff before release.

## Ordinary public videos

Use the existing Firebase project `loda-province-agency-app`, Spark plan. The default Hosting site contains only the verified public MP4 snapshot. Never add private media, tutorials or application secrets to this snapshot. Keep V2 and the sign-in origin on GitHub Pages.

1. For new videos, make the approved source files available at an immutable revision in the same public repository before routing them. For example, publish just the new source files on a retained source branch first if they would exceed the Pages size limit. Do not use a moving branch name in the manifest.
2. Run `node scripts/pages-videos.cjs stage .local/video-release-N <full-public-commit>` in a new directory. Check the proposed manifest and the complete public folder. Existing revisions stay pinned. Verify every secondary URL with `node scripts/pages-videos.cjs verify-backup .local/video-release-N`.
3. With the approved account and free plan confirmed, run `firebase deploy --only hosting --project loda-province-agency-app --non-interactive` inside that staged directory. Set `FIREBASE_HOSTING_UPLOAD_CONCURRENCY=3` to limit bandwidth. Do not deploy Firestore rules, Functions or other services. Keep previous routes and never replace the complete snapshot with only new clips.
4. From the repository, run `node scripts/pages-videos.cjs verify .local/video-release-N` to check CORS, MIME, byte ranges and full SHA-256. After both checks succeed copy `proposed.json` to `scripts/pages-videos.json`. The browser uses the same revision-pinned repository copy if the video host fails. Test playback, seeking, downloads and ZIPs with each host. Full checks consume transfer quota.

## Release

Run both test commands again. Build a fresh preview with `node scripts/package-pages.cjs` in a clean worktree without an existing `_site`. The package must stay below 1,000,000,000 bytes. Keep original relative paths, IDs, hashes and names for user history. Check V2 detail URLs, language, categories, ordinary and group downloads, video playback and the shared gallery before and after publishing. Old direct file paths for migrated assets are no longer served by Pages. Use V2 detail links for sharing.

Restore the most recent working V2 manifests and client together if routing needs to be rolled back. Preserve storage snapshots and source assets. Replacing the entire catalog with in-site copies would exceed the size budget.
