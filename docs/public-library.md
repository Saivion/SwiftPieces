# Free website and library

The working website lives on `Saivion/SwiftPiecesPro` branch `develop`. Use a separate single-branch checkout named `SwiftPieces` for it. This keeps the Pro checkout's sibling package and preview paths working. Pro uses its own `games` and `master` branches and has a separate Git history.

`Saivion/SwiftPieces` on `develop` is the public library. Keep it in `SwiftPiecesPublic`. Its root commit has no website parents. Public `main` is the legacy production branch and still contains historical website source until a separate production cutover. Never merge the unrelated public and private branches, even if they have the same name.

## Publish library updates

1. Work on the website's private `develop`. Review public contributions as file changes. Keep any required license notices. Never fetch unreviewed workflows into this checkout.
2. Review the exact paths in `scripts/public-files.txt`. Only those files are copied. The files under `scripts/public-core/` supply the public root, including the independent registry builder, documentation, CI, package manifests and lockfile. The file named `gitignore` becomes `.gitignore`. Keep scheduled releases and private UI out of the list until approved.
3. Stage and review the source changes. The export reads the Git index. Use a fresh output directory for each export and check both content and deletions before updating the public checkout.

```sh
npm run library:export -- --create ../library-review
git diff --no-index --stat ../SwiftPiecesPublic/registry ../library-review/registry
```

4. Copy only the reviewed changes into a clean, current public checkout. Stage the specific files there, review the diff and run the checks below. If a file is stale or extra, the comparison fails. Never copy either checkout's .git directory.

```sh
npm run library:export -- --check ../SwiftPiecesPublic
cd ../SwiftPiecesPublic
npm ci
npm test
npm run build
npm run swift:typecheck
```

5. Publish reviewed updates as ordinary commits on public `develop`. Keep the same public history for future releases. Confirm the CLI still installs from `https://swiftpieces.com/r`. The production site serves its own registry until a website release.

## Deployment boundary

The public package's build and release aliases only validate the library. They have no deployment code. Keep website credentials out of public CI. Configure the Free staging Worker to watch only the private Free `develop` checkout. Its commands are `npm run staging:build` and `npm run staging:deploy`. Keep the Pro Worker's preview filters separate.

Before any future production migration, verify the Worker repository and branch filters and set `SWIFTPIECES_RELEASE_WORKER=swiftpieces` only on the Free production build. A build of the private Free branch cannot deploy to production. Never promote a public library commit into the website's production history. Preserve old branches in a private recovery bundle, never by re-pushing them to the public repository.
