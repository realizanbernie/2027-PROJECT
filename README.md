# BER Library — Local No-Login Edition

A local, browser-based science and technology book discovery catalog. This edition runs without PostgreSQL, Docker, accounts, or login. Book search uses the Open Library public API; optional matching details use Google Books. An internet connection is needed for online search and remote covers.

## Run locally

Requirements: Node.js 18 or newer. No npm dependencies are required.

```bash
npm start
```

Open `http://127.0.0.1:3000`. To access from another device on the same network, open `http://YOUR-COMPUTER-IP:3000`. The server binds to `0.0.0.0`.

Optional port override: `PORT=4173 npm start`.

## Local data and privacy

Bookmarks, favorites, reading lists, recently opened books, and reading progress are saved in the current browser's local storage. There is no login, registration, account, borrowing, or server-side user database in this edition.

## Health check

`http://127.0.0.1:3000/health` returns a small JSON status response.

## Notes

The catalog discovers bibliographic records; it does not host book files. Availability and access rights are determined by each linked source.
