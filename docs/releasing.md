# Releasing swiftpieces.com

For the maintainer. Contributors never need any of this: a pull request is checked on GitHub, and a fork can't reach the site.

## The path

```
pull request ──► develop ──► staging            the same code as a Worker of its own, with its own storage
                    │
                    └─ pull request ──► main ──► npm run release ──► swiftpieces.com
```

Merging into `main` is the release. Nothing else is, and there is no other button to press. What changed is what happens between the merge and the visitors:

1. **Build and test the real thing.** `npm run cf:build` ends by starting the built Worker and asking it for every page in the sitemap, the API, and every script and style sheet those pages load. A build that would crash on Cloudflare stops here. Pull requests run the same test.
2. **Upload.** The new version exists on Cloudflare and nobody gets it.
3. **Test it at the real address.** It goes live at 0%: only requests that ask for it by name reach it. The same test runs again, now with the real storage.
4. **10% of visitors for four minutes**, while the checks repeat and the server errors of both versions are compared. Needs the version key rule below; without it this step is skipped.
5. **Everyone**, watched for two more minutes.

If anything fails, all traffic goes back to the version that was live, by itself, and the build turns red. Before step 4 no visitor has seen it at all.

**People with the site open.** A page that was open when a release went out offers a reload at the bottom left ("This site has a new version") once that release has been out for about ten minutes, so never one that is taken back while it is tested. It stays away from the studios, and from a page someone has typed on. How it knows is in `lib/new-version.ts`. Nothing to do for it.

## When something is wrong

**The build is red.** The site is fine: it still runs the version from before. The last lines of the build log in Cloudflare name the page or step that failed. Fix it on `develop` and release again.

**The site is broken and the release went through.** Put the last version back. It takes seconds and no build:

- Dashboard: Workers & Pages › `swiftpieces` › Deployments › the version before › **Rollback**. Works from a phone.
- Or from a checkout, signed in to Cloudflare: `npm run rollback`, or `npm run rollback -- <version id>` for an older one (`npx wrangler deployments list` lists them).

Then revert the change on `main` too. The next build of `main` releases whatever is there.

**"Another release is part way through."** Two merges close together: let the first finish and retry the second build. If nothing is running, a build was cut off in the middle: `npm run rollback`, then retry.

**It has to go out now.** Set the build variable `RELEASE_SPLIT` to `off` to skip the 10% step. The tests stay.

A rollback changes code only. Storage stays as it is, so a new version must be able to live with what the old one wrote, and the other way round.

## Changes a release doesn't carry

A release moves traffic between versions, and a version holds the code, bindings and variables. Domains, routes, cron times and `observability` in `wrangler.jsonc` belong to the Worker itself. After changing one of those, run `npx wrangler triggers deploy` for routes and crons, or set it in the dashboard.

## Trying it

| Command | What it does |
| --- | --- |
| `npm run cf:build` | The production build, with the Worker test at the end. |
| `npm run smoke:worker` | Only the test, against the last build. `-- --keep` leaves the Worker running to click through. |
| `node scripts/release/smoke.mjs --base <address>` | The same test against any running copy. `--key` for the main pages only. |

`scripts/release/site.mjs` lists the pages that must never be down and the answers the API must give. Add to it when something new must not break.

## One-time setup

In the Cloudflare dashboard. Until it is done, a merge into `main` still goes out the old way, all at once, but only after the Worker test in the build has passed.

**1. Staging.** Workers & Pages › Create › import this repository, with the name `swiftpieces-staging`:

| Setting | Value |
| --- | --- |
| Production branch | `develop` |
| Build command | `npm run staging:build` |
| Deploy command | `npm run staging:deploy` |
| Preview command | `npx opennextjs-cloudflare upload --env staging` |
| Enable Preview Builds | on |
| Build variables | `NODE_VERSION` = `22.23.4` |

Its storage exists already and is named in `wrangler.jsonc` under `env.staging`. Then, on the `swiftpieces` Worker, under Settings › Build › Branch control, turn **Enable Preview Builds** off: branches are previews of staging from now on. To keep staging private, put Cloudflare Access in front of it and give its build a service token (`CLOUDFLARE_ACCESS_CLIENT_ID` and `CLOUDFLARE_ACCESS_CLIENT_SECRET`). Search engines are told to stay out either way.

Every build writes about 160 MB of pages to staging's bucket, so give it the same clean-up rule the production bucket has:

```bash
npx wrangler r2 bucket lifecycle add swiftpieces-staging-cache expire-isr-cache incremental-cache/ --expire-days 7
```

**2. The release command.** On the `swiftpieces` Worker, Settings › Build: change the deploy command to `npm run release`.

**3. The version key rule.** The site's zone › Rules › Create rule › Request Header Transform Rule. All incoming requests, **Set dynamic**, header `Cloudflare-Workers-Version-Key`, value `ip.src`. It keeps each visitor on one version while two are live. Without it a page from one version would ask the other for its scripts, so the release skips the 10% step until `/api/health` says `"affinity":true`.

**4. Watching visitors' errors (optional).** Give the build's API token **Workers Observability: Read**, or set a token with it as the build secret `RELEASE_METRICS_TOKEN`. Without it, a release watches its own test requests only.

**5. Sentry (optional).** Set the build variable `NEXT_PUBLIC_SENTRY_DSN` to the project's DSN, and server errors are reported with the commit they came from. In Sentry, add an alert for new issues, so a release that breaks something is an email and not a surprise.
