# Pi Design Group

[The live portfolio](https://imivani.github.io/pi-design-group/) includes 57 project pages and 284 gallery images. The December 31 release added 27 pages and 66 images, including 25 additions to ten existing galleries. The homepage and [Projects](http://127.0.0.1:4321/projects/) share one searchable collection. The three featured projects stay in place until a visitor changes the selection. [Our Approach](http://127.0.0.1:4321/approach/) compares four plans with photographs of the built work.

[D’Arcy](http://127.0.0.1:4321/darcy/#plan-and-photo), Crestmont West, Evanston and Seton Crossing place their plan comparisons beside the project summary. Choose [Photos](http://127.0.0.1:4321/projects/?media=photos), [Drawings](http://127.0.0.1:4321/projects/?media=drawings) or [Renderings](http://127.0.0.1:4321/projects/?media=renderings) to open the matching image directly. A project inquiry carries a removable reference into the visitor’s draft.

The [studio review](design/STUDIO_REVIEW.md) explains the design and the [full-frame plan](design/FULL_FRAME_PLAN.md) records the scope. The GitHub Pages site serves the root of the `gh-pages` branch. Building locally leaves the public site unchanged.

## Local preview

Use Node.js 24, Git and Chrome. From the checkout directory, install the locked dependencies and start the site.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [the homepage](http://127.0.0.1:4321/) or [the project collection](http://127.0.0.1:4321/#projects). On Windows, **Open PI Design.vbs** starts the preview and opens it in your browser. **Start-Website.ps1 -NoBrowser** starts the preview quietly.

## Check a release

With the preview running, use a second terminal in this directory for the browser tests. Use a clean checkout or stop the preview before reinstalling dependencies.

```powershell
npm.cmd test -- --workers=3
npm.cmd run check
```

For the GitHub Pages address [imivani.github.io/pi-design-group](https://imivani.github.io/pi-design-group/), set both the host and the path in the terminal you use to build. The test command serves the files locally for the checks and closes the temporary server.

```powershell
$env:SITE_URL = 'https://imivani.github.io'
$env:SITE_BASE = '/pi-design-group/'
npm.cmd run build
npm.cmd run verify -- /pi-design-group/ --layouts
```

The site files are inside `dist`. Keep `.nojekyll`, `_astro`, `404.html` and the media directory at the same level as `index.html`. Never publish the full checkout, source folders or private review files. A GitHub Pages release uses the **contents** of `dist` directly. A push to a connected repository may also trigger deployments on other hosts.

For a site at the root of a domain, use its actual public origin and `/` as the base. A fresh terminal avoids inheriting the settings above.

```powershell
$env:SITE_URL = 'https://pi-design-group.vercel.app'
$env:SITE_BASE = '/'
npm.cmd run build
npm.cmd run verify -- / --layouts
```

The build checks project addresses, image references, internal links, page titles, the sitemap, search and navigation. With `--layouts` it checks every page at 320, 390, 768, 1440, 1920 and 3440 pixels. After an approved deployment, run `node scripts/verify-live.mjs https://imivani.github.io/pi-design-group/` with the actual published URL. It checks the opening film, all project addresses, the menu previews, the featured controls, search, the plan comparison and phone navigation. It saves a report in `design/review/`.

## Inquiries and privacy

By default, the form prepares an email draft and lets the visitor send it in their own mail app. GitHub Pages always uses this mode. Phone, email and a copyable summary remain available.

A root-domain deployment with the server function in `api/contact.ts` can opt into direct delivery. Set `PUBLIC_CONTACT_DELIVERY=direct` at build time and configure `RESEND_API_KEY` on the server. `CONTACT_TO` overrides the receiving address. `CONTACT_FROM` uses a verified sender and enables receipt emails. Keep secrets in the hosting settings. Test the configured mailbox before advertising direct delivery.

The site requests Vercel Web Analytics on Vercel and the practice domain. Review `src/pages/privacy.astro` when the hosting, analytics or email arrangements change.

## Updating the work

- `src/data/project-list.json` supplies stable addresses, names, preview images, descriptions, credits and search aliases. Keep existing addresses even where the name has changed.
- `src/data/project-details.ts` combines the original galleries with the additions in `src/data/portfolio-2026.json`. The first gallery image must match the default project preview. The first image of each kind supplies filtered previews. Keep the drawing and photograph indices in the four editorial studies paired with the correct detail. Label photographs, drawings and renderings accurately and confirm permission and credits before publication.
- `src/data/practice.ts` records selected experience and the process steps. `src/data/project-facts.ts` uses the project year from this record. Only claim a completion date if it has been confirmed separately.
- `src/data/categories.ts`, `src/data/discovery.ts`, `src/data/services.ts`, `src/data/inquiry.ts` and `src/data/faq.ts` supply the categories, searchable terms, service pages, inquiry choices and common questions.
- `src/components/ProjectArchive.astro` powers the homepage and standalone collection. The shared header and motion settings apply across the site. The film control pauses only the homepage footage for the current tab. Check keyboard focus, narrowed searches, previous and next, back navigation, and reduced and disabled motion after changes.
- `src/data/covers.json` holds the framing of the cover photographs. `src/data/wide-images.json` links larger files to their originals. `src/data/project-sequence.ts` places each gallery item in a comparison, wide scene, pair, group of extra views or drawing. The image viewer keeps its original order.
- The preview photographs in Services and in the menu come from `service.study.detail`. The service page uses the project cover or the alternate frame in `service.study.opening`. Check the actual photograph and project link after changing a gallery.
- Regenerate screen-size copies from approved public images with `node scripts/project-images.mjs` and `node scripts/scene-images.mjs`. Run `npm.cmd run images` to refresh link previews. These generated images are already included. None of these steps require the original portfolio drive for a normal build.

Earlier decisions and recordings in `design/` describe their own revisions. The [build notes](design/BUILD_NOTES.md) identify the current direction. Earlier media import and capture scripts are historical tools. Review their sources and selectors before using them again.

The source and imagery are provided for this project. No open-source license is granted by this repository.
