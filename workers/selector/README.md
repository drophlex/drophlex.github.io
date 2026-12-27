# Polaris Selector · server

Cloudflare Worker `selector`. It searches the Polaris vinyl catalogue and names records from a photo. No keys, no secrets.

- **Catalogue:** 8.1 million vinyl pressings from the Discogs monthly data dump (CC0), packed by `catalog/build.py` into one file and published as the `selector-catalog` release by the workflow `selector-catalog.yml` on the 6th of every month. The Worker reads only the small blocks it needs.
- **Photos:** Workers AI (binding `AI`), inside the free daily quota. Photos are not stored.
