# Publishing the video log

This project owns the website source, publication choices, media, build and publishing command. Hosting supplies an approved deployment target and operates infrastructure; it does not build or store our content. The artifact is **`out/site/`**, not a hosting-repository page or a single selected MP4.

## Target handoff

Obtain the approved bucket, optional slash-terminated key prefix (empty for bucket root), public base URL, AWS profile, region and expected account ID from the hosting operator. Keep actual deployment settings untracked. Do not read a sibling repository, Terraform state or credential files from the publishing code. Public base URL and S3 prefix mappings must agree; the publisher cannot infer CloudFront routing.

The installed AWS CLI is required only for upload. `AWS_CLI` may supply its executable path. No new dependency is needed. Use temporary credentials. Development uploads may be manual; production publishing requires an approved CI/CD workflow and appropriately scoped credentials. This command is not a production pipeline.

## Build and review

From this project's root:

```sh
npm run typecheck
npm run site -- --base-url https://example.com/
npm run site:serve
npm run site:publish:test
```

Replace the example URL with the assigned public base URL. Review the home page, video and tag pages, feed, media, licenses and publication choices. Missing renders produce warnings and pages without players; resolve or explicitly accept them before publishing. `doNotPublish` entries are omitted by the builder. Render output is not committed.

## Preview, then approve upload

```sh
npm run site:publish -- --bucket example-build-bucket --profile example --region us-east-2 --expected-account 123456789012 --base-url https://example.com/
```

These are synthetic examples, not deployment settings. Add `--prefix videos/` only if assigned that prefix. The default command prints the exact file keys, content types and cache policies, with **no AWS requests or writes**. It checks the built feed uses the supplied URL and rejects unexpected file extensions and symlinks. Review every file; these checks do not prove content is safe to publish. The build is consumed as-is, not rebuilt by publishing.

After explicit approval of the reviewed artifact and target, rerun the command with **`--upload`**. It verifies the caller's account and bucket owner before uploading, with the explicit profile and region. Each write also requires the expected bucket owner. Assets upload before pages/feed. Files at the same keys are overwritten; this is not atomic, and partial success is possible. Stop on any failure and inspect locally. AWS errors are intentionally not dumped into shared output.

## Verification, caching and removals

Verify uploaded object sizes, content types and cache headers with AWS S3 `head-object` using the explicit profile, region and expected bucket owner. After separately approved activation, verify HTTPS pages, relative links, video range requests and playback. Upload alone does not activate CloudFront, test the cutoff or demonstrate playback.

Pages, scripts, styles and feed use 60-second cache headers; images and MP4s use one day. Fixed keys can remain cached until expiry. No deletes, ACL/public-access changes, invalidations, infrastructure changes or CloudFront activation occur. Storage/request charges apply even while delivery is disabled.

The publisher deliberately does not delete remote files absent from the artifact. Marking a previously uploaded video `doNotPublish` removes it from the next local build, **not from S3 or edge caches**. Removals, retention, rollback and any invalidation need a separately reviewed operation. Preserve the last approved artifact outside Git for recovery; do not assume a rebuild reproduces old content after source changes.
