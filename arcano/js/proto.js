/* Arcano Cero · prototipo del mazo nuevo: La Torre (XVI), La Estrella (XVII), La Luna (XVIII) y el reverso.
   Mismo formato que el mazo actual (200 × 330). Trazo dorado de alto contraste sobre fondo nocturno.
   Se prueban aquí antes de ampliar el estilo a las 78 cartas. */
"use strict";
const PROTO_IDS=[16,17,18];
const protoOn=()=>ld("arc_proto")!==0;
function star8(x,y,R,r){let d="";for(let i=0;i<16;i++){const a=-Math.PI/2+i*Math.PI/8,k=i%2?r:R;d+=(i?"L":"M")+(x+Math.cos(a)*k).toFixed(1)+" "+(y+Math.sin(a)*k).toFixed(1)}return d+"Z"}
function protoFrame(id,inner,c,rev){
  const G=PAL.g,H=PAL.hi,FF="Cinzel,Georgia,serif";
  const name=c.name.toUpperCase();
  return `<svg viewBox="0 0 200 330" role="img" aria-label="${esc(c.name)}${rev?" invertida":""}" xmlns="http://www.w3.org/2000/svg"><defs>
  <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.panel}"/><stop offset=".6" stop-color="${PAL.bg}"/><stop offset="1" stop-color="${PAL.panel}"/></linearGradient>
  <radialGradient id="${id}h" cx=".5" cy=".38" r=".6"><stop offset="0" stop-color="${G}" stop-opacity=".30"/><stop offset="1" stop-color="${G}" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${H}"/><stop offset=".55" stop-color="${G}"/><stop offset="1" stop-color="${PAL.gd||G}"/></linearGradient>
  <filter id="${id}f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <clipPath id="${id}c"><rect x="14" y="52" width="172" height="214" rx="8"/></clipPath></defs>
  <g ${rev?'transform="rotate(180 100 165)"':""}>
  <rect width="200" height="330" rx="14" fill="url(#${id}b)"/>
  <rect x="5" y="5" width="190" height="320" rx="11" fill="none" stroke="url(#${id}g)" stroke-width="2.2"/>
  <rect x="10.5" y="10.5" width="179" height="309" rx="7.5" fill="none" stroke="${G}" stroke-width=".7" opacity=".55"/>
  ${[[20,20],[180,20],[20,310],[180,310]].map(([x,y])=>`<path d="${star8(x,y,5,1.8)}" fill="${G}"/>`).join("")}
  <text x="100" y="40" font-size="18" letter-spacing="3" text-anchor="middle" fill="url(#${id}g)" font-family="${FF}" font-weight="700">${c.num}</text>
  <path d="M40 34h34M126 34h34" stroke="${G}" stroke-width=".8" opacity=".7"/>
  <rect x="14" y="52" width="172" height="214" rx="8" fill="url(#${id}h)" stroke="${G}" stroke-width=".8" opacity=".95"/>
  <g clip-path="url(#${id}c)" color="${G}" stroke="${G}" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id}f)">${inner}</g>
  <rect x="20" y="276" width="160" height="32" rx="16" fill="${PAL.bg}" fill-opacity=".92" stroke="url(#${id}g)" stroke-width="1.1"/>
  <text x="100" y="297" font-size="13" letter-spacing="2.4" text-anchor="middle" fill="${H}" font-family="${FF}" font-weight="700">${esc(name)}</text>
  </g></svg>`}
const PROTO_ART={
 16:(G,H)=>`<path d="M14 266l30-44 22 10 34-28 30 20 26-12 30 54z" fill="${PAL.panel}" stroke-width="1.4"/>
  <path d="M74 236V112h52v124" fill="${PAL.bg}"/><path d="M74 236V112h52v124M74 150h52M74 190h52" />
  <path d="M68 112h64l-6-12H74z" fill="${PAL.bg}"/><path d="M78 100l-4-14 10 8 6-16 6 16 8-16 6 16 10-8-4 14" transform="rotate(-24 100 92) translate(10 -22)" fill="${G}" fill-opacity=".35"/>
  <rect x="92" y="122" width="16" height="20" rx="8"/><rect x="84" y="162" width="12" height="18" rx="6"/><rect x="106" y="200" width="12" height="18" rx="6"/>
  <path d="M100 128q-6 -8 0-14q6 6 0 14M90 168q-5-7 0-12q5 5 0 12M112 206q-5-7 0-12q5 5 0 12" fill="${G}" stroke-width="1"/>
  <path d="M178 54l-26 34 14 2-30 38" stroke="${H}" stroke-width="3.2"/><path d="M178 54l-26 34 14 2-30 38" stroke="${G}" stroke-width="7" opacity=".25"/>
  <g stroke-width="1.6"><circle cx="52" cy="146" r="5"/><path d="M52 151l-6 18M52 156l-12-2M52 156l10 6M46 169l-6 10M46 169l6 8"/>
  <circle cx="150" cy="176" r="5"/><path d="M150 181l4 18M150 186l12-4M150 186l-10 8M154 199l8 8M154 199l-6 10"/></g>
  ${Array.from({length:22},(_,i)=>{const x=24+((i*37)%152),y=60+((i*53)%120);return `<path d="M${x} ${y}v5" stroke-width="2" opacity=".75"/>`}).join("")}`,
 17:(G,H)=>`<path d="${star8(100,92,34,11)}" fill="${G}" fill-opacity=".9" stroke="${H}" stroke-width="1"/><circle cx="100" cy="92" r="46" stroke-width=".8" stroke-dasharray="1 5"/>
  ${[[38,70],[162,70],[30,118],[170,118],[56,148],[144,148],[100,40]].map(([x,y],i)=>`<path d="${star8(x,y,i===6?7:8.5,2.6)}" fill="${G}" stroke="none"/>`).join("")}
  <path d="M14 232q44-12 86 0t86 0V266H14z" fill="${G}" fill-opacity=".12" stroke-width="1.2"/><path d="M24 244q16-6 32 0t32 0M110 250q16-6 32 0t32 0" stroke-width="1" opacity=".7"/>
  <circle cx="96" cy="178" r="9" fill="${PAL.bg}"/><path d="M88 176q8-12 18 0" stroke-width="1.2"/>
  <path d="M96 187q-6 22-20 36h44q-10-18-14-36" fill="${PAL.bg}"/><path d="M80 223l-12 14h28M112 223l10 12" />
  <path d="M90 196l-22 8M102 196l22 6"/><path d="M60 198l8 8-6 6-8-8z" fill="${G}" fill-opacity=".5"/><path d="M126 196l8 8-6 6-8-8z" fill="${G}" fill-opacity=".5"/>
  <path d="M60 210q-4 14 2 30" stroke="${H}" stroke-dasharray="2 3"/><path d="M134 210q6 14 14 24q8 6 18 4" stroke="${H}" stroke-dasharray="2 3"/>
  <path d="M164 230v-44M164 196q-10-8-18-2M164 206q10-8 18-2" stroke-width="1.3"/><path d="M164 186q4-8 10-6l-4 4" stroke-width="1.3"/>`,
 18:(G,H)=>`<circle cx="100" cy="96" r="30" fill="${G}" fill-opacity=".9" stroke="${H}"/><path d="M114 72a30 30 0 1 0 0 48a24 24 0 1 1 0-48z" fill="${PAL.bg}" fill-opacity=".55" stroke="none"/>
  ${Array.from({length:32},(_,i)=>{const a=i*Math.PI/16,r1=36,r2=i%2?44:52;return `<path d="M${(100+Math.cos(a)*r1).toFixed(1)} ${(96+Math.sin(a)*r1).toFixed(1)}L${(100+Math.cos(a)*r2).toFixed(1)} ${(96+Math.sin(a)*r2).toFixed(1)}" stroke-width="1.2"/>`}).join("")}
  ${[[70,140],[86,150],[100,138],[116,152],[132,142]].map(([x,y])=>`<path d="M${x} ${y}q-3 5 0 7q3-2 0-7z" fill="${G}" stroke-width=".8"/>`).join("")}
  <path d="M26 230V150h24v80M26 150l12-14 12 14" fill="${PAL.bg}"/><rect x="34" y="166" width="8" height="12" rx="4"/>
  <path d="M150 230V150h24v80M150 150l12-14 12 14" fill="${PAL.bg}"/><rect x="158" y="166" width="8" height="12" rx="4"/>
  <path d="M100 266q-18-20 6-34t-4-40q-6-12 8-24" stroke-width="1.4" stroke-dasharray="3 3"/>
  <path d="M14 250q40-10 86-2t86 2V266H14z" fill="${G}" fill-opacity=".14"/>
  <path d="M90 258q10-12 20 0M94 254l-8-6M106 254l8-6M98 246v-6M102 246v-6" stroke-width="1.6"/>
  <path d="M58 214l-6-10 8 2 4-8 4 10-4 8zM142 214l6-10-8 2-4-8-4 10 4 8z" fill="${PAL.bg}" stroke-width="1.3"/>`
};
function protoSVG(ci,rev){const c=DECK[ci],id="p"+(_cid++);return protoFrame(id,PROTO_ART[ci](PAL.g,PAL.hi),c,rev)}
function protoBackSVG(){const G=PAL.g,H=PAL.hi,id="pb";
  const ring=Array.from({length:48},(_,i)=>{const a=i*Math.PI/24,r1=58,r2=i%4?62:68;return `<path d="M${(100+Math.cos(a)*r1).toFixed(1)} ${(165+Math.sin(a)*r1).toFixed(1)}L${(100+Math.cos(a)*r2).toFixed(1)} ${(165+Math.sin(a)*r2).toFixed(1)}"/>`}).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 330"><defs><radialGradient id="${id}r" cx=".5" cy=".5" r=".65"><stop offset="0" stop-color="${PAL.panel}"/><stop offset="1" stop-color="${PAL.bg}"/></radialGradient><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${H}"/><stop offset=".5" stop-color="${G}"/><stop offset="1" stop-color="${H}"/></linearGradient></defs>
  <rect width="200" height="330" rx="14" fill="url(#${id}r)"/><rect x="5" y="5" width="190" height="320" rx="11" fill="none" stroke="url(#${id}g)" stroke-width="2.4"/><rect x="12" y="12" width="176" height="306" rx="7" fill="none" stroke="${G}" stroke-width=".8" stroke-dasharray="1 4"/>
  <g stroke="${G}" fill="none" stroke-linecap="round"><circle cx="100" cy="165" r="74" stroke-width=".7"/><g stroke-width="1.1">${ring}</g><circle cx="100" cy="165" r="40" stroke-width="2.6" stroke="url(#${id}g)"/><circle cx="100" cy="165" r="33" stroke-width=".7"/>
  <path d="M100 76v34M100 220v34M24 165h36M140 165h36" stroke-width="1"/><path d="M100 44l6 14-6 6-6-6zM100 286l6-14-6-6-6 6z" fill="${G}"/></g>
  <circle cx="100" cy="165" r="24" fill="${G}"/><circle cx="109" cy="159" r="21" fill="${PAL.bg}"/>
  <path d="${star8(100,30,7,2.4)}" fill="${G}"/><path d="${star8(100,300,7,2.4)}" fill="${G}"/>
  ${[[32,60],[168,60],[32,270],[168,270]].map(([x,y])=>`<path d="${star8(x,y,5,1.6)}" fill="${G}"/>`).join("")}</svg>`}
