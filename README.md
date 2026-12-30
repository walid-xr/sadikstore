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

Run `npm run test:load` for a local Miniflare simulation with separate D1 instances. It checks the legacy order migration, duplicate requests, concurrent confirmations of the last unit, cancellations, search and pagination. It also sends bursts of up to 1,000 local checkout and catalog requests and compares the saved order references with those returned to shoppers. This measures application behavior under simulated concurrency. Production capacity also depends on Cloudflare limits and network conditions.

## Order handling

Each checkout inserts a separate order after checking the current catalog revision. Retries of the same checkout use the same request ID and return the saved reference. Only a confirmed order deducts stock. Changes to stock and order status commit in one D1 batch. The admin dashboard loads orders in pages of 50 and searches across pages. Pending orders expire after seven days.

For an upgrade, back up D1 and apply the updated `schema.sql` before publishing the new Worker. The schema is additive and safe to rerun. On first access, the Worker moves any existing order history from the catalog into the orders table in a transaction. Verify the number of migrated records before taking new orders. Keep the new Worker in place after migration so that the entire order history remains visible.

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
