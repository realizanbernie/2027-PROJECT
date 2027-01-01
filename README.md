# BER 2027 Project Hub

Central repository for BER's 2027 projects. The root application is **BER Library**, and completed project source code is organized under `projects/`.

## Repository layout

- `public/`, `src/`, `prisma/`, `server-local.cjs` — BER Library application (root project).
- `projects/ber-personal-portfolio/` — imported full source of the BerEalIzan personal portfolio.
- `projects/` — directory for additional completed projects.

## BER Library

The root project is a local, browser-based science and technology book discovery catalog. It uses Node.js 18+ and public bibliographic APIs. It does not host book files or provide user accounts.

Run locally:

```bash
npm start
```

Open `http://127.0.0.1:3000`.

## Personal portfolio

The portfolio source is in `projects/ber-personal-portfolio/`. Its standalone instructions are in that directory's README.

Portfolio files include the HTML entry point, CSS, JavaScript project catalogue, favicon, social preview image and GitHub Pages workflow configuration.

## Project organization

Each future completed project should have its own folder under `projects/<project-name>/`, including its source, README, configuration and tests where applicable. Keep project-specific dependencies and run instructions documented separately.

## Important

The original `realizanbernie/ber-personal-portfolio` repository is retained as a backup/source for now. This consolidation does not delete it.
