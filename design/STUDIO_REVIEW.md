# Pi Design Group studio review

December 31, 2026 · GitHub Pages release

## Design judgment

Use the existing material. Seton Crossing has the only finished-site photographs among ten commercial projects. Nineteen projects have a single drawing. Give these sheets room and show the full composition at a readable size. Only use imagery identified with that project.

Keep the site specific to landscape architecture. A prospective client should be able to see comparable work, identify one thing Pi designed and contact the practice about it. The most distinctive part is the connection between a plan and the same site after construction.

## Decisions

**Opening screen.** Show the discipline and one sentence beside the moving view. Stack the text on phones. Keep the player in the header and the project choices below the film.

**Featured Projects and Services.** Pair the overall view with a detail. Either photograph opens the same project. On a phone, one photo uses the available space. Follow The Practice with three service names. Hover or keyboard focus reveals one line of detail and the matching photograph. On touch screens each link shows its own image and description. The service pages show a real project and a short observation. Scope and construction information are available on request.

**Project pages.** Thirty-four use a screen-filling opening. Pickel Residence, Ryan Residence and Arrive at D’Arcy II open with two views side by side on desktop and stack them on phones. This keeps the smaller originals in proportion. Twenty lead with drawings. Keyboard access and the full viewer remain available. Use the same frame for the lead, preview and vignette. The introduction appears once, followed by expandable credits. Short labels use title case.

**Movement.** Use the first frame of each film as its still image and keep the crop the same as playback begins. Use a short stagger for the headline and introduction. Buttons respond on press. Keep the hover target, displayed title and destination in sync while images load. The moving film can be paused in place, with a ring that tracks frames actually shown. It pauses automatically outside the viewport and while the tab is hidden. Reduced motion and Off take precedence over playback. Keep the three featured projects manual.

**Portfolio.** Preserve all 57 projects and all 284 images on the existing routes. Use one collection for Home and Projects. Photos cover 28 projects, drawings 53 and renderings 22. These groups overlap. After a filter change, the first image of the selected kind appears on the card and opens on the project page. Preserve the project and position on return. If the requested image type has no matches, show how many projects meet the remaining criteria and offer to open those results. A shared filtered link should skip downloading unrelated default covers. Without the filtering script the full set of project links remains available.

**Project and process.** Centre each comparison on a specific detail. Crestmont West shows a play space, D’Arcy the planted street edge, Evanston the shelter and Seton Crossing a walk to the shops. These drawings are plans and the photographs are perspective views. The divider compares how the design was built and makes no claim of geometric alignment. Each study has a direct shortcut, tap alternatives, keyboard control and links to the full images. Use the same source pairs on Our Approach.

**Inquiry.** Use the same portrait, name, role, phone and email on Contact and alongside Common Questions. On narrow screens show the contact after the questions. Only a matching project and category from the catalogue can supply the reference. Set the correct image and reference before the interactive form loads. Allow removal without losing the visitor’s draft. Include it in the copyable text, email draft and optional server message. Leave it out of a receipt to the sender.

## Comparisons in Chrome

[The Century Project](https://olsonkundig.com/projects/century-project/) and [Estate Klingelbeek](https://buroharro.nl/en/projecten/estate-klingelbeek/) informed the screen-filling openings. The previous D’Arcy photograph occupied 358 × 466 pixels at a phone size of 390 × 844. It now spans 390 × 844. On a 3,440 × 1,440 screen it grew from a 1,392 × 820 image to a full-screen opening. Subjects were checked in portrait and landscape. These measurements address layout. They do not establish visitor preferences or sales.

[Partners & Dalous](https://pda.archi/en/projects) uses differently sized views in the same row. The [expertise pages](https://pda.archi/en/expertises) and [Reed Hilderbrand](https://www.reedhilderbrand.com/) helped guide the balance between a single photograph and a short paragraph. All Pi assets come from the practice’s own collection.

The [Nelson Byrd Woltz studio](https://nbwla.com/studio) and [Reed Hilderbrand profile](https://www.reedhilderbrand.com/profile) informed the larger landscape and paired portraits on About. The [Nelson Byrd Woltz process page](https://nbwla.com/process) informed the pairing of a street view and a planting detail on Our Approach. The project filters use [shadcn/ui Select](https://ui.shadcn.com/docs/components/radix/select), with the original controls available if scripts are blocked.


### References viewed on X

- [Thomas Monavon, Partners & Dalous](https://x.com/thomasmonavon/status/2109932165773304304) and the [studio’s archive](https://pda.archi/en/projects) informed the accessible contact link and compact filtering. Keep the controls with the collection on Pi.
- [Seth Thompson’s architecture map](https://x.com/s3ththompson/status/2133265428868977114) keeps location and detail connected. Use the available project drawings and photos for context. Do not plot private homes.
- [Architectural Art showing RA!](https://x.com/4AAAAart/status/2041223355471179858) changes scale between drawing, close detail and wider photos. Pi moves this relationship earlier in the project story and retains the image credits.

All site media comes from the existing project material. No assets from the references are bundled.

## Maintenance and release

The silent film uses the earlier desktop source from revision `ca242f2`, file `public/media/hero.mp4`. Keep that original if re-editing. Use original frame ranges 112–219, 224–421 and 426–569 inclusive at 30 fps, with frames 94–111 for the return into frame 112. The three 0.6 s dissolves start at 3.0, 9.0 and 13.2 s. The loop is 414 frames, 13.8 seconds. Retain both MP4 and WebM copies at 1920 × 1080 and 648 × 864. The portrait version uses an 810 × 1080 crop at x = 556.

The [public release](https://imivani.github.io/pi-design-group/) contains the 30 earlier project pages, 27 additions and 284 gallery images. The new pages have six photographs, 26 drawings and nine renderings. Ten existing galleries gained 24 photographs and one drawing.

Use the [release commands](../README.md) to check the main domain and GitHub Pages paths. Test the opening, project menu, filters, viewer, history, comparisons and form with keyboard, touch and reduced motion. Revisit the artwork, names and credits before publication. The static version opens an email draft. Direct delivery requires the configured server and a confirmed successful receipt on that host. Local tests used simulated delivery only.
