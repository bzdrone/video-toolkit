# Publishing the video log

This project owns the website source, publication choices, media and build artifact. The intended direction is for the hosting operator to own infrastructure, access and deployment tooling, while this project selects the artifact and requests or initiates an explicitly approved release. The current `site:publish` command is still this project's publisher; migration to a hosting-provided tool has not been implemented. The default artifact is **`out/site/`**. Alternate review artifacts use another named directory beneath `out/`.

## Target handoff

The hosting operator reviews the bucket, optional slash-terminated prefix, public base URL, AWS profile, region and expected account. Public URL and S3 prefix mappings must agree; the publisher cannot infer CloudFront routing.

Supply the operator-reviewed settings at **`local/hosting/<target>.json`**, or pass them as publisher flags. This project reads the target file; it does not read hosting repositories, Terraform state or credential files. `local/` is ignored by Git; keep actual target settings and credentials out of tracked files. Receiving settings does not verify live identity or grant upload approval.

```json
{
  "bucket": "example-build-bucket",
  "prefix": "",
  "profile": "example",
  "region": "us-east-2",
  "expected-account": "123456789012",
  "base-url": "https://example.com/"
}
```

All values are strings; `prefix` and `expected-role` are optional; unknown keys are rejected. For scoped hosting access, set `expected-role` to the operator-assigned IAM role name. The publisher binds it to the manifest and rejects any other active role before accessing the bucket; changing it requires a fresh preview and approval. Target names use lower-case letters, digits and hyphens. `recordings/` is reserved for the separate recordings collection. Both preview and upload reject Toolkit releases whose effective S3 keys (target prefix plus artifact path) start with `recordings/`. This is a publisher check, not an AWS access policy.

The installed AWS CLI is required only for upload; `AWS_CLI` can specify its executable path. Use temporary credentials. `public-live` names the live public video log, which currently uses the approval-gated manual workflow described here. The name describes public visibility, not promotion to the separate production workflow. Production requires an approved CI/CD workflow and appropriately scoped short-lived credentials. This command is not that pipeline.

## Use the scoped release role

Get the operator-reviewed role-bound target JSON and release-only AWS CLI config from your hosting operator. Use the profile and region from that target; the role name must match its `expected-role`. Preview offline as usual. Before an approved upload, point only the release command's environment at the supplied config and check the assumed role. For example, in PowerShell (substitute the supplied config path, profile and region):

```powershell
$previous = $env:AWS_CONFIG_FILE
try {
    $env:AWS_CONFIG_FILE = (Resolve-Path 'local/hosting/example-release.awsconfig').Path
    aws sts get-caller-identity --profile example --region us-east-2 --query Arn --output text
    if ($LASTEXITCODE -ne 0) { throw 'Could not verify the scoped AWS identity.' }
    # Once approved, run the upload command below in this same scope.
} finally {
    $env:AWS_CONFIG_FILE = $previous
}
```

Verify the ARN names the reviewed account and `assumed-role/<expected-role>/…`; stop on mismatch. Don't fall back to a broader operations profile. If login has expired, renew the source login using the normal AWS config per the hosting operator, then retry identity verification. Do not commit the supplied config. Switching a target to scoped access requires a fresh preview and exact manifest approval; it does not authorize publication.

## Build a review candidate

```sh
npm run typecheck
npm run site:test
npm run site -- --target public-live --out out/site-candidate
```

`--target` supplies the public base URL; `--base-url <URL>` sets it directly. Without either the build is a localhost preview and cannot be published. `--out` defaults to `out/site`. The selected output directory is **deleted and rebuilt cleanly**: never point it at your only approved rollback artifact. A fresh candidate path preserves the previous artifact.

Review home, video and tag pages, feed, licenses and publication choices. For any work using third-party material such as CC BY samples, check that the published page or accompanying credits carry the required attribution, license links and change notices; a credit in a local README alone does not automatically reach the site. Missing renders produce warnings and missing players; resolve or explicitly accept them before publishing. `doNotPublish`, deleted videos and removed formats leave no old media in a clean build. Images and MP4s have full SHA-256 filenames. Browser playback and sound still require human review.

## Preview and approve exact bytes

Use a fresh manifest filename for each review; preview refuses to overwrite an existing manifest. It must live outside the artifact:

```sh
npm run site:publish -- --target public-live --artifact out/site-candidate --manifest out/site-candidate-release.json
```

Preview makes **no AWS requests**. It checks the feed URL, rejects hidden entries/symlinks and unexpected extensions, inventories every file's size, SHA-256, content type and cache policy, writes the manifest, and prints its SHA-256. Target settings—including bucket/prefix, account, profile, region and public URL—are included. Review all content and the destination; hashes do not establish publication safety. Manifest and actual settings stay ignored under `out/`/`local/`.

Obtain explicit approval for that artifact, destination and **exact manifest digest**. Check the delivery state first: uploading to an already-enabled distribution can publish content immediately as caches refresh, so approval must explicitly cover public publication. If delivery is disabled, enabling it requires separate approval. Only then run the same command with:

```sh
# Placeholder only: substitute the explicitly approved digest.
npm run site:publish -- --target public-live --artifact out/site-candidate --manifest out/site-candidate-release.json --upload --manifest-sha256 <approved-64-character-sha256>
```

Upload verifies the manifest digest and compares current files/metadata/target with the approved manifest before AWS calls. It verifies caller account and bucket owner using the explicit profile/region, rechecks each file immediately before writing, and requires the expected bucket owner on each write. Do not change the release or target during upload. Flags such as `--bucket` can override settings, but any change requires a new manifest and approval.

Assets precede pages/feed. Publication is **not atomic**: failure or concurrent writes can leave a partial release. Stop on any failure and review recovery locally. AWS raw errors are not dumped into shared output. The publisher never rebuilds content.

## Verification, caching, retirement and rollback

After upload, verify S3 sizes, content types and cache headers with explicit profile, region and expected owner. When delivery is enabled, verify HTTPS pages, links, range requests and playback; if it was disabled, activation requires separate approval first. Upload does not activate CloudFront, test the cutoff or demonstrate playback.

- Full-SHA-256-named images and MP4s: `public, max-age=31536000, immutable`.
- HTML, scripts, styles and feed: `public, max-age=60`.
- Legacy unversioned images/MP4s: one day, retained for older artifacts.

New media names avoid stale replacements; cached HTML can still briefly show an earlier release. No automatic deletes, invalidations, ACL/public-access changes, infrastructure changes or activation occur. Uploads incur storage/request costs even while delivery is disabled.

Marking a previously published video `doNotPublish` or removing a format removes it from the **next local artifact only**. Existing S3 objects and cached copies remain accessible. Retirement and old-media garbage collection require separate review, including cache and rollback retention needs. Do not delete objects still referenced by approved rollback artifacts.

Preserve each approved artifact and manifest outside Git, unchanged. Rollback is a separately approved upload of the preserved release; do not assume rebuilding old source recreates old content. Automated artifact retention and production CI/CD remain pending.
