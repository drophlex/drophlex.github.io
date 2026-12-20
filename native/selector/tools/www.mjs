// copies the web app into www/ with the shared fonts, so the phone app works offline
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "fs";
const here = new URL("../", import.meta.url).pathname, web = here + "../../selector/", assets = here + "../../assets/";
rmSync(here + "www", { recursive: true, force: true }); mkdirSync(here + "www/assets", { recursive: true });
for (const f of ["index.html", "app.css", "app.js", "engine.js", "vision.js", "reader.js", "icon.svg", "icon-512.png", "manifest.webmanifest"]) cpSync(web + f, here + "www/" + f);
for (const f of ["archivo-var.woff2", "SpaceMono-Regular.ttf", "SpaceMono-Bold.ttf", "NotoJP-Bold-sub.ttf"]) cpSync(assets + f, here + "www/assets/" + f);
writeFileSync(here + "www/app.css", readFileSync(here + "www/app.css", "utf8").replaceAll("../assets/", "assets/"));
let html = readFileSync(here + "www/index.html", "utf8").replaceAll("../assets/", "assets/");
html = html.replace('<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">', '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">');
writeFileSync(here + "www/index.html", html);
console.log("www ready");
