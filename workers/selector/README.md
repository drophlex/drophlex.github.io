# Polaris Selector · server

Cloudflare Worker `selector`. It keeps the Discogs key out of the app and names records from a photo.

- Secret `DISCOGS_AUTH`: a Discogs personal token (or `key=…, secret=…`). Set it in the Cloudflare dashboard. Never in this repository.
- Binding `AI`: Workers AI.
- Answers from Discogs are kept six hours at most.
