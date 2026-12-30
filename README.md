# Sadik Store

[Visit Sadik Store](https://sadikstore-8hg.pages.dev) · [العربية](https://sadikstore-8hg.pages.dev/?lang=ar) · [English](https://sadikstore-8hg.pages.dev/?lang=en) · [Français](https://sadikstore-8hg.pages.dev/?lang=fr)

A menswear store in Laâyoune, Morocco. Shoppers browse new arrivals and categories, choose sizes, and confirm an order with the shop on WhatsApp. The store collects no online payments.

## Features

- Four new arrivals, photo categories and a catalog that loads more items on scroll
- Search, favorites and a cart saved in the browser
- French, Arabic with right-to-left layout, English and a light or dark theme
- An admin dashboard for products, up to three images per listing, stock by size and order status
- Server-side price and stock checks before generating a WhatsApp message

## Run locally

Use Node.js 22.12 or later. From the project directory, run the following commands.

```sh
npm ci
npm run setup
```

In the generated `.env` file, set `WHATSAPP` to the shop's Moroccan mobile number in international format, using only digits and starting with 212. This number will be visible to shoppers. It seeds new databases. For an existing database, change the destination in the admin dashboard.

```sh
npm run dev
```

Open [the local store](http://localhost:3977) or [local administration](http://localhost:3977/gestion-sadik). Setup creates a unique development password in `private/admin.txt`. Keep it in a password manager. Local data is independent of the live store.

## Tests

Run `npm test` to check an isolated build, authentication, stock, price validation and WhatsApp handoff. Tests use an in-memory database and send no messages.

## Cloudflare Pages

The build outputs static files and a Pages Worker in `dist/`. The Worker handles `/api/*` and `/photo/*`. Cloudflare D1 stores the catalog, uploaded images, orders, sessions and request limits.

1. Configure a Pages project and a D1 database. Set the project name and D1 database name and ID in the locally generated `wrangler.jsonc`. Use the binding name `DB`.
2. Apply `schema.sql` to the selected database. The starter catalog loads only when the store has no saved catalog.
3. Configure the production Pages secret `ADMIN_VERIFIER` with a fresh password verifier. The generation code is in `setup.mjs`. Use a separate production credential and keep the password private.
4. Run `npm run build` with `WHATSAPP` configured. Publish only `dist/` with Wrangler to the intended Pages project.
5. Check the public catalog, dashboard access and WhatsApp destination after publishing.

This repository contains the source and starter catalog. It excludes live orders, passwords, account credentials and environment files. Pushing a commit does not update the running store automatically.

## Assets

Product images are from [Sadik Store on Instagram](https://www.instagram.com/sadikstore.ma/). Individual source links are in `worker/start.json`. Product photography and branding remain with their respective owners. The Manrope font, Lucide icons and flag icons have separate license files in this repository.
