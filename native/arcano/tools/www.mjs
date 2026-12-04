// Copies the Arcano Cero web app into www/ with its fonts bundled, so the phone app works offline.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "fs";
const here = new URL("../", import.meta.url).pathname, web = here + "../../arcano/", fs = here + "node_modules/@fontsource/";
rmSync(here + "www", { recursive: true, force: true });
cpSync(web, here + "www", { recursive: true });
mkdirSync(here + "www/fonts", { recursive: true });

const faces = [
  ["Cinzel", "cinzel", "400", "normal"], ["Cinzel", "cinzel", "600", "normal"], ["Cinzel", "cinzel", "700", "normal"],
  ["Lora", "lora", "400", "normal"], ["Lora", "lora", "600", "normal"], ["Lora", "lora", "400", "italic"],
  ["Share Tech Mono", "share-tech-mono", "400", "normal"]
];
let css = "";
for (const [fam, id, w, st] of faces) {
  const f = `${id}-latin-${w}-${st}.woff2`;
  cpSync(`${fs}${id}/files/${f}`, here + "www/fonts/" + f);
  css += `@font-face{font-family:"${fam}";font-style:${st};font-weight:${w};font-display:swap;src:url(fonts/${f}) format("woff2")}\n`;
}
writeFileSync(here + "www/fonts/fonts.css", css);

let html = readFileSync(here + "www/index.html", "utf8");
html = html.replace(/<link[^>]+fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="fonts/fonts.css">');
html = html.replace(/<link[^>]+fonts\.gstatic\.com[^>]*>\s*/g, "");
html = html.replace(/<meta name="robots"[^>]*>\s*/g, "");
html = html.replace(/<meta name="viewport" content="([^"]*)">/, (m, c) => `<meta name="viewport" content="${c.includes("user-scalable") ? c : c + ",user-scalable=no"}">`);
writeFileSync(here + "www/index.html", html);
console.log("www ready");
