# Releasing swiftpieces.com

For the maintainer. Contributors never need any of this: a pull request is checked on GitHub, and a fork can't reach the site.

## Repository split

Use the [public library guide](public-library.md) for the current branch layout. Public `develop` is the library only. Private `develop` is the website. The production branch has not migrated. The path below describes the original release pipeline. Do not open a release pull request between the new public library and the production website.

## The original release path

```
pull request ──► develop ──► pull request ──► main ──► npm run release ──► swiftpieces.com
     │              │                          │
     └──────────────┴── built and tested, ─────┘── tested again at the real address, before any visitor
                        nothing published
```

Merging into `main` is the release. Nothing else is, and there is no other button to press. What changed is what happens between the merge and the visitors:

1. **Build and test the real thing.** `npm run cf:build` ends by starting the built Worker and asking it for every page in the sitemap, the API, and every script and style sheet those pages load. Then a real browser uses it: the menu, the search, the filters, the copy buttons. A build that would crash on Cloudflare stops here, and so does one with a button that does nothing. Every branch goes through this step, and only this step: Cloudflare builds it and publishes nothing.
2. **Upload.** The new version exists on Cloudflare and nobody gets it.
3. **Test it at the real address.** It goes live at 0%: only requests that ask for it by name reach it. The same tests run again, clicks included, now with the real storage. They only read.
4. **Everyone, at once.** For two more minutes the checks repeat, and the server errors visitors get are compared with the old version's. A release can still be taken back until about four minutes after the first visitor got it, and not after that.

If anything fails, all traffic goes back to the version that was live, by itself, and the build turns red. Before step 4 no visitor has seen it at all.

**People with the site open.** A page that was open when a release went out offers a reload at the bottom left ("This site has a new version") about five minutes after everyone started getting it. A release that fails its checks is taken back sooner than that, so it isn't offered. It stays away from the studios, and from a page someone has typed on. How it knows is in `lib/new-version.ts`. Nothing to do for it.

## When something is wrong

**The build is red.** The site is fine: it still runs the version from before. The last lines of the build log in Cloudflare name the page or step that failed. Fix it on `develop` and release again.

**The site is broken and the release went through.** Put the last version back. It takes seconds and no build:

- Dashboard: Workers & Pages › `swiftpieces` › Deployments › the version before › **Rollback**. Works from a phone.
- Or from a checkout, signed in to Cloudflare: `npm run rollback`, or `npm run rollback -- <version id>` for an older one (`npx wrangler deployments list` lists them).

Then revert the change on `main` too. The next build of `main` releases whatever is there.

**"Another release is part way through."** Two merges close together: let the first finish and retry the second build. If nothing is running, a build was cut off in the middle: `npm run rollback`, then retry.

**A click test is wrong, and not the site.** Set the build variable `RELEASE_CLICKS` to `off` and retry the build: it leaves the click tests out. Fix the test and remove the variable again.

A rollback changes code only. Storage stays as it is, so a new version must be able to live with what the old one wrote, and the other way round.

## Changes a release doesn't carry

A release moves traffic between versions, and a version holds the code, bindings and variables. Domains, routes, cron times and `observability` in `wrangler.jsonc` belong to the Worker itself. After changing one of those, run `npx wrangler triggers deploy` for routes and crons, or set it in the dashboard.

## Trying it

| Command | What it does |
| --- | --- |
| `npm run cf:build` | The production build, with the tests at the end. |
| `npm run smoke:worker` | Only the tests, against the last build. `-- --keep` leaves the Worker running to click through. |
| `node scripts/release/smoke.mjs --base <address>` | Every page of any running copy, without the clicks. `--key` for the main pages only. |
| `node scripts/release/clicks.mjs --base <address>` | Only the click tests. `--only "search"` for one of them. On a Mac it uses Google Chrome; `CHROME` is the path of another one. |

`scripts/release/site.mjs` lists the pages that must never be down and the answers the API must give. Add to it when something new must not break. `scripts/release/site-clicks.mjs` has the clicks: one short entry for each thing a visitor does and what must happen then. A redesign that moves or renames one of those buttons has to change its entry too.

## One-time setup

In the Cloudflare dashboard, under `swiftpieces` › Settings › Build. Leave the build command (`npm run cf:build`) as it is.

**1. The preview command (also called non-production branch deploy command), at any time.** Set it to `npm run release`. It only runs on other branches than `main`, and there it says that the build was tested and publishes nothing. Leave **Enable Preview Builds** on, or branches aren't built at all. Don't press **Switch to Worker Previews**: it can't be undone, and this setup doesn't need it.

**2. The deploy command, right before the first release.** Set it to `npm run release` too. `main` only gets that command when `develop` is merged into it, so a fix merged into `main` between the two would fail to deploy. Until it is set, a merge into `main` goes out the old way, without the test at the real address.

**3. Watching visitors' errors (optional).** Give the build's API token **Workers Observability: Read**, or set a token with it as the build secret `RELEASE_METRICS_TOKEN`. Without it, a release watches its own test requests only.

**4. Sentry (optional).** Set the build variable `NEXT_PUBLIC_SENTRY_DSN` to the project's DSN, and server errors are reported with the commit they came from. In Sentry, add an alert for new issues, so a release that breaks something is an email and not a surprise.

There is no staging site. `env.staging` in `wrangler.jsonc` and the `staging:` scripts can make one, as a Worker of its own, but nothing here needs it.
