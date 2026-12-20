# Polaris Selector · AI cover reader

A small Cloudflare Worker. The app sends one photo of a sleeve or a centre label, a vision model names the record (artist, title, label, catalogue number), and the app confirms that answer against Discogs before showing it. The model only names the record; it never picks the pressing on its own.

It is the third layer of the scanner, used only when the phone's own reading (barcode, catalogue number, cover words) and your own crate don't find the record. In the app it is a Pro feature.

## Turn it on

1. Create an Anthropic API key at console.anthropic.com and give the account a small monthly spending limit.
2. Deploy:
   ```
   cd workers/selector-ai
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler kv namespace create LIMITS   # paste the id into wrangler.toml
   npx wrangler deploy
   ```
3. Put the Worker's address in `AI_URL` at the top of the AI section in `selector/app.js` and publish a new build.

The key lives only in Cloudflare, never in the app. Each device is limited to 40 photos a day.
