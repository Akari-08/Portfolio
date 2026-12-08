# Ahmad Abrar’s portfolio

An Astro portfolio with five movable cards and a web résumé. About opens a working notebook, Experience circles its rays back into place, and Projects opens through layered particle ribbons. Each project has a moving diagram that carries through to its detail page.

Drag a card anywhere in the visible workspace with a mouse, or use its grip on touch. A focused grip also accepts arrow keys to move the card and Escape to reset it.

With a mouse or hovering pen, the board grid ripples and cursor sweeps stir up currents in the Projects particles and the Awards medal. Dots ride the current, fade as they drift, and are replaced by fresh dots that gradually reform the shape. Pointer effects follow the browser’s reduced-motion preference.

## Local development

Use Node.js 24 and npm. Project, experience, and contact data live in `src/content/portfolio.ts`. The source PDF stays local.

```sh
npm ci
npm run dev
```

Run `npm run check` for type checking and `npm run build` to generate the static site in `dist/`. Run `npm run preview` to serve the build and contact endpoint locally with Cloudflare Pages.

## Contact delivery

The form posts to `/api/contact`. A Cloudflare Pages Function sends through Resend and sets the visitor’s email as the reply address. Configure `RESEND_API_KEY` as a secret and `CONTACT_FROM_EMAIL` as an address on a verified Resend sending domain in the Pages project. For a local delivery test, put the same values in an ignored `.dev.vars` file at the project root. The recipient comes from `profile.email` in `src/content/portfolio.ts`.

The endpoint rejects cross-site submissions, limits payload size, and sends plain text with web addresses made non-clickable where recognized. It throttles repeated requests by Cloudflare visitor IP within each running function instance. For shared throttling, set a Cloudflare rate-limiting rule for `POST /api/contact` on the live hostname.

For bot verification, set both `TURNSTILE_SITE_KEY` and the secret `TURNSTILE_SECRET_KEY` in Pages. The function verifies each challenge for the contact action and matching hostname before it sends. Keep the secret on the server.

[Cloudflare Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/) · [Resend domains](https://resend.com/docs/dashboard/domains/introduction)

## Design references

- [Board homepage](docs/design/whiteboard-homepage.png)
- [Projects transition storyboard](docs/design/projects-transition-storyboard.png)

The storyboard follows the same point-cloud artwork from the Projects card into the Projects page over 0.8 seconds.

Keep the original portfolio PDF and other personal source material in the local, Git-ignored `docs/reference/` folder. Put files approved for the live site, such as the public résumé, in `public/`.

## Folder layout

```text
portfolio-whiteboard/
├── README.md
├── docs/                       design references and local source material
├── public/                     files served as-is, such as the résumé
└── src/
    ├── pages/                  route entry points
    ├── layouts/                shared document shell and navigation
    ├── features/
    │   ├── board/              card layout, positioning and drag handling
    │   ├── transitions/        camera movement, focus handoff, back-to-board
    │   ├── about/              profile and personal story
    │   ├── experience/         experience views
    │   ├── projects/           project index, details and interactive visuals
    │   └── contact/            contact views
    ├── content/                project and portfolio copy
    ├── assets/                 illustrations, textures and project media
    └── styles/                 design tokens, resets and global type
```

Pages assemble their feature components. The board owns positioning. The transition layer controls the handoff between board and destination. Project data and visuals stay with their feature or in shared content and assets.

## Stack

| Layer | Choice | Role |
| --- | --- | --- |
| Pages | Astro + TypeScript | Static, directly linkable pages with Astro’s client router for the point-cloud transition. |
| Layout and styling | CSS | Responsive card positions, spacing, color tokens and the subtle dot grid. |
| Motion | GSAP | One timed sequence for push-in, close-up, match cut and return. A reduced-motion path goes directly to the page. |
| Project visuals | Canvas and Three.js | The board paints a static ridge. Projects loads the animated version when it enters view. |
| Tooling | Node.js 24 + npm | Project-local dependencies and a lockfile. |
| Hosting | Cloudflare Pages | Serve the static build when the site is ready to deploy. |

References: [Astro routes](https://docs.astro.build/en/basics/astro-pages/), [Astro view transitions](https://docs.astro.build/en/guides/view-transitions/), [GSAP Timeline](https://gsap.com/docs/v3/GSAP/Timeline/), [Three.js Points](https://threejs.org/docs/pages/Points.html).
