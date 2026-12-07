# Ahmad Abrar’s portfolio

Astro scaffold for a personal portfolio. The design puts four rounded cards on a quiet dotted canvas, with their own About, Experience, Projects, and Contact pages and a direct résumé link on the board.

## Local development

Use Node.js 24 and npm. The initial routes are placeholders for the board and its four destinations.

```sh
npm ci
npm run dev
```

Run `npm run check` for type checking and `npm run build` to generate the static site in `dist/`. Run `npm run preview` to serve that build locally.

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
| Pages | Astro + TypeScript | Static, directly linkable pages. Astro’s client router can keep a shared transition surface mounted between routes. |
| Layout and styling | CSS | Responsive card positions, spacing, color tokens and the subtle dot grid. |
| Motion | GSAP | One timed sequence for push-in, close-up, match cut and return. A reduced-motion path goes directly to the page. |
| Project visuals | Three.js, loaded on demand | Projects point-cloud scene and its camera. The board can display a still until the scene is needed. |
| Tooling | Node.js 24 + npm | Project-local dependencies and a lockfile. |
| Hosting | Cloudflare Pages | Serve the static build when the site is ready to deploy. |

References: [Astro routes](https://docs.astro.build/en/basics/astro-pages/), [Astro view transitions](https://docs.astro.build/en/guides/view-transitions/), [GSAP Timeline](https://gsap.com/docs/v3/GSAP/Timeline/), [Three.js Points](https://threejs.org/docs/pages/Points.html).
