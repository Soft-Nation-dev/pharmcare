# PharmCare frontend

Responsive React frontend for PharmCare customers, Nigerian pharmacy partners and administrators.

## Configuration

Copy `.env.example` to `.env.local` when a different API deployment is required:

```env
VITE_API_BASE_URL=https://pharmcare-backend.onrender.com
```

The application expects the backend response envelope `{ success, message, data }`.

## Run locally

```sh
npm ci
npm run dev
```

`npm run build` creates the production bundle and `npm run lint` checks the source.

## Live workspaces

- Public customer discovery: `/`, `/medicines`, `/price-comparison`, `/pharmacies`
- Customer account: `/profile`
- Pharmacy portal: `/pharmacy/dashboard`, `/pharmacy/inventory`, `/pharmacy/profile`
- Administration: `/admin/dashboard`, `/admin/requests`, `/admin/pharmacies`, `/admin/users`

Authentication, pharmacy verification, product discovery, inventory and administration use the configured API. Complaints/reports remain disabled until an audited backend workflow is available.

There is no payment, checkout, delivery, diagnosis, prescription or online-consultation workflow.


## Medicine catalogue images

Optimised WebP product-pack images are stored in `public/product-images/` and mapped to catalogue entries by `catalogueNumber` in `src/data/medicationCatalogue.json`. The matching `image-manifest.json` lists the supplied product image paths. Product images are served from `/product-images/` in the deployed frontend.
