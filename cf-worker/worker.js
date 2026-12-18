/**
 * Proxy raw GitHub userscripts with Content-Type text/javascript so
 * Tampermonkey @updateURL / @downloadURL can fetch them.
 *
 * Paths:
 *   /                          — index of allowed scripts (HTML summary for browsers, plain text for ?format=txt or non-HTML Accept)
 *   /<name>.user.js            — full script
 *   /<name>.meta.js            — ==UserScript== header only (update check)
 *   /nodeseek/                 — index of NodeSeek scripts
 *   /nodeseek/<name>.user.js   — from FengBujue0104/nodeseek-scripts
 *   /nodeseek/<name>.meta.js
 *   /misc/                     — index of other own scripts (e.g. 知乎摸鱼阅读)
 *   /misc/<name>.user.js       — from FengBujue0104/userscripts
 *   /misc/<name>.meta.js
 *   /third-party/<id>.meta.js  — ==UserScript== header of a whitelisted third-party
 *                                script, fetched from its original URL (header only,
 *                                the code itself is never rehosted)
 */

export const SCRIPTS = Object.freeze([
  "evolve_automation_zh.user.js",
  "spire-mech-kit.user.js",
  "soul-gem-kit.user.js",
  "fasting-kit.user.js",
]);

const ALLOWED = new Set(SCRIPTS);

// Second repo, served under /nodeseek/. Evolve paths above are unaffected.
const NODESEEK_PREFIX = "/nodeseek/";
export const NODESEEK_SCRIPTS = Object.freeze([
  "nodeseek-hotlist.user.js",
  "nodeseek-pro-max.user.js",
  "nodeseek-level1.user.js",
]);
const NODESEEK_ALLOWED = new Set(NODESEEK_SCRIPTS);

// Third repo, served under /misc/: the user's own scripts that are neither Evolve nor NodeSeek.
const MISC_PREFIX = "/misc/";
export const MISC_SCRIPTS = Object.freeze([
  "zhihu-moyu.user.js",
]);
const MISC_ALLOWED = new Set(MISC_SCRIPTS);

// Third-party scripts: listed on the index with install links to the original URLs.
// Only their ==UserScript== header is served, via /third-party/<id>.meta.js, for version checks.
const THIRD_PARTY_PREFIX = "/third-party/";
export const THIRD_PARTY = Object.freeze([
  {
    id: "bilibili-evolved",
    installUrl: "https://raw.githubusercontent.com/the1812/Bilibili-Evolved/preview/dist/bilibili-evolved.preview.user.js",
    headerUrl: "https://raw.githubusercontent.com/the1812/Bilibili-Evolved/preview/dist/bilibili-evolved.preview.user.js",
    source: "GitHub · the1812/Bilibili-Evolved",
  },
  {
    id: "baiduga",
    installUrl: "https://www.dadiyouhui02.cn/tampermonkey/baiduga.user.js",
    headerUrl: "https://www.dadiyouhui02.cn/tampermonkey/baiduga.user.js",
    source: "dadiyouhui02.cn",
  },
  {
    id: "novel-disguise",
    installUrl: "https://update.greasyfork.org/scripts/499657/%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E7%B2%BE%E7%AE%80%7C%E8%B5%B7%E7%82%B9%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%95%AA%E8%8C%84%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%AC%94%E8%B6%A3%E9%98%81%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85.user.js",
    headerUrl: "https://update.greasyfork.org/scripts/499657/%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E7%B2%BE%E7%AE%80%7C%E8%B5%B7%E7%82%B9%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%95%AA%E8%8C%84%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%AC%94%E8%B6%A3%E9%98%81%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85.meta.js",
    source: "Greasy Fork · 499657",
  },
  {
    id: "zhihu-enhancement",
    installUrl: "https://update.greasyfork.org/scripts/419081/%E7%9F%A5%E4%B9%8E%E5%A2%9E%E5%BC%BA.user.js",
    headerUrl: "https://update.greasyfork.org/scripts/419081/%E7%9F%A5%E4%B9%8E%E5%A2%9E%E5%BC%BA.meta.js",
    source: "Greasy Fork · 419081",
  },
]);
const THIRD_PARTY_BY_ID = new Map(THIRD_PARTY.map((t) => [t.id, t]));

export function extractMeta(source) {
  const match = String(source).match(
    /^[\s\S]*?(\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==)/,
  );
  return match ? match[1] + "\n" : null;
}

function scriptNameFromPath(pathname, allowed = ALLOWED) {
  let name;
  try {
    name = decodeURIComponent(pathname).replace(/^\/+/, "");
  } catch {
    return null;
  }
  if (name.includes("/") || name.includes("\\") || name.includes("..")) return null;
  if (name.endsWith(".meta.js")) {
    const user = name.slice(0, -".meta.js".length) + ".user.js";
    return allowed.has(user) ? { file: user, metaOnly: true } : null;
  }
  if (name.endsWith(".user.js") && allowed.has(name)) {
    return { file: name, metaOnly: false };
  }
  return null;
}

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Max-Age": "86400",
    ...extra,
  };
}

function textResponse(status, body, extraHeaders = {}) {
  return new Response(body, {
    status,
    headers: corsHeaders({
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    }),
  });
}

function jsResponse(body, filename, { cacheSeconds = 300 } = {}) {
  return new Response(body, {
    status: 200,
    headers: corsHeaders({
      "Content-Type": "text/javascript; charset=utf-8",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": `public, max-age=${cacheSeconds}`,
      "X-Content-Type-Options": "nosniff",
    }),
  });
}

// ---- HTML summary page (GET / for browsers) ----
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

function headerValue(meta, key) {
  if (!meta) return "";
  const zh = meta.match(new RegExp("^\\s*//\\s*@" + key + ":zh(?:-CN)?\\s+(.+?)\\s*$", "mi"));
  if (zh) return zh[1];
  const m = meta.match(new RegExp("^\\s*//\\s*@" + key + "\\s+(.+?)\\s*$", "m"));
  return m ? m[1] : "";
}

const UPSTREAM_UA = "evolve-scripts-cf-worker/1.0 (+https://github.com/FengBujue0104/evolve-automation-zh)";
// Some third-party hosts (dadiyouhui02.cn) reject non-browser user agents.
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

async function fetchMeta(fetchImpl, upstream, { ua = UPSTREAM_UA, cacheTtl = 300 } = {}) {
  try {
    const res = await fetchImpl(upstream, {
      headers: { "User-Agent": ua, Accept: "text/plain, application/javascript, */*" },
      redirect: "follow",
      cf: { cacheTtl, cacheEverything: true },
    });
    if (res.ok) return extractMeta(await res.text());
  } catch {
    // fall through
  }
  return null;
}

async function loadScriptInfo(fetchImpl, owner, repo, ref, file, prefix) {
  const upstream = `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${file}`;
  const meta = await fetchMeta(fetchImpl, upstream);
  return {
    file,
    path: prefix + file,
    metaPath: prefix + file.replace(/\.user\.js$/, ".meta.js"),
    name: headerValue(meta, "name") || file.replace(/\.user\.js$/, ""),
    version: headerValue(meta, "version"),
    description: headerValue(meta, "description"),
    author: headerValue(meta, "author"),
  };
}

async function loadThirdPartyInfo(fetchImpl, t) {
  const meta = await fetchMeta(fetchImpl, t.headerUrl, { ua: BROWSER_UA, cacheTtl: 120 });
  return {
    id: t.id,
    file: t.id,
    path: t.installUrl,
    metaPath: `${THIRD_PARTY_PREFIX}${t.id}.meta.js`,
    name: headerValue(meta, "name") || t.id,
    version: headerValue(meta, "version"),
    description: headerValue(meta, "description"),
    author: headerValue(meta, "author"),
    source: t.source,
    external: true,
  };
}

// ---- Reference UI assets (built from the user's Vite/React design reference) ----
const UI_CSS = String.raw`@layer properties{@supports (((-webkit-hyphens:none)) and (not (margin-trim:inline))) or ((-moz-orient:inline) and (not (color:rgb(from red r g b)))){*,:before,:after,::backdrop{--tw-rotate-x:initial;--tw-rotate-y:initial;--tw-rotate-z:initial;--tw-skew-x:initial;--tw-skew-y:initial}}}@layer theme{:root,:host{--font-sans:ui-sans-serif,system-ui,sans-serif,"Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol","Noto Color Emoji";--font-mono:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace;--default-font-family:var(--font-sans);--default-mono-font-family:var(--font-mono)}}@layer base{*,:after,:before,::backdrop{box-sizing:border-box;border:0 solid;margin:0;padding:0}::file-selector-button{box-sizing:border-box;border:0 solid;margin:0;padding:0}html,:host{-webkit-text-size-adjust:100%;tab-size:4;line-height:1.5;font-family:var(--default-font-family,ui-sans-serif,system-ui,sans-serif,"Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol","Noto Color Emoji");font-feature-settings:var(--default-font-feature-settings,normal);font-variation-settings:var(--default-font-variation-settings,normal);-webkit-tap-highlight-color:transparent}hr{height:0;color:inherit;border-top-width:1px}abbr:where([title]){-webkit-text-decoration:underline dotted;text-decoration:underline dotted}h1,h2,h3,h4,h5,h6{font-size:inherit;font-weight:inherit}a{color:inherit;-webkit-text-decoration:inherit;text-decoration:inherit}b,strong{font-weight:bolder}code,kbd,samp,pre{font-family:var(--default-mono-font-family,ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace);font-feature-settings:var(--default-mono-font-feature-settings,normal);font-variation-settings:var(--default-mono-font-variation-settings,normal);font-size:1em}small{font-size:80%}sub,sup{vertical-align:baseline;font-size:75%;line-height:0;position:relative}sub{bottom:-.25em}sup{top:-.5em}table{text-indent:0;border-color:inherit;border-collapse:collapse}:-moz-focusring{outline:auto}progress{vertical-align:baseline}summary{display:list-item}ol,ul,menu{list-style:none}img,svg,video,canvas,audio,iframe,embed,object{vertical-align:middle;display:block}img,video{max-width:100%;height:auto}button,input,select,optgroup,textarea{font:inherit;font-feature-settings:inherit;font-variation-settings:inherit;letter-spacing:inherit;color:inherit;opacity:1;background-color:#0000;border-radius:0}::file-selector-button{font:inherit;font-feature-settings:inherit;font-variation-settings:inherit;letter-spacing:inherit;color:inherit;opacity:1;background-color:#0000;border-radius:0}:where(select:is([multiple],[size])) optgroup{font-weight:bolder}:where(select:is([multiple],[size])) optgroup option{padding-inline-start:20px}::file-selector-button{margin-inline-end:4px}::placeholder{opacity:1}@supports (not ((-webkit-appearance:-apple-pay-button))) or (contain-intrinsic-size:1px){::placeholder{color:currentColor}@supports (color:color-mix(in lab,red,red)){::placeholder{color:color-mix(in oklab,currentcolor 50%,transparent)}}}textarea{resize:vertical}::-webkit-search-decoration{-webkit-appearance:none}::-webkit-date-and-time-value{min-height:1lh;text-align:inherit}::-webkit-datetime-edit{display:inline-flex}::-webkit-datetime-edit-fields-wrapper{padding:0}::-webkit-datetime-edit{padding-block:0}::-webkit-datetime-edit-year-field{padding-block:0}::-webkit-datetime-edit-month-field{padding-block:0}::-webkit-datetime-edit-day-field{padding-block:0}::-webkit-datetime-edit-hour-field{padding-block:0}::-webkit-datetime-edit-minute-field{padding-block:0}::-webkit-datetime-edit-second-field{padding-block:0}::-webkit-datetime-edit-millisecond-field{padding-block:0}::-webkit-datetime-edit-meridiem-field{padding-block:0}::-webkit-calendar-picker-indicator{line-height:1}:-moz-ui-invalid{box-shadow:none}button,input:where([type=button],[type=reset],[type=submit]){appearance:button}::file-selector-button{appearance:button}::-webkit-inner-spin-button{height:auto}::-webkit-outer-spin-button{height:auto}[hidden]:where(:not([hidden=until-found])){display:none!important}}@layer components;@layer utilities{.visible{visibility:visible}.transform{transform:var(--tw-rotate-x,)var(--tw-rotate-y,)var(--tw-rotate-z,)var(--tw-skew-x,)var(--tw-skew-y,)}.resize{resize:both}}:root{color-scheme:light;font-synthesis:none;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased;--ink:#151815;--muted:#666b64;--paper:#f2f3ed;--card:#fafbf7;--line:#dcded5;--night:#0c0f0d;--night-soft:#151916;--lime:#c7f56f;--lime-deep:#9ed341;--mono:"SFMono-Regular","Cascadia Code","Roboto Mono",Consolas,monospace;font-family:Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Hiragino Sans GB,Microsoft YaHei,sans-serif}*{box-sizing:border-box}html{scroll-behavior:smooth;background:var(--night);scroll-padding-top:112px}body{background:var(--night);min-width:320px;min-height:100vh;color:var(--ink);margin:0}body,button,a{-webkit-tap-highlight-color:transparent}button,a{font:inherit}a{color:inherit;text-decoration:none}button{border:0}::selection{color:#10130f;background:var(--lime)}:focus-visible{outline:2px solid var(--lime-deep);outline-offset:4px}.site-shell{min-height:100vh;overflow:clip}.page-width{width:min(1320px,100% - 80px);margin-inline:auto}.scroll-progress{z-index:120;background:var(--lime);transform-origin:0;will-change:transform;width:100%;height:3px;position:fixed;top:0;left:0;transform:scaleX(0);box-shadow:0 0 18px #c7f56f73}.site-header{z-index:100;color:#f4f6ef;border-bottom:1px solid #0000;width:100%;transition:background-color .24s,border-color .24s,-webkit-backdrop-filter .24s,backdrop-filter .24s;position:fixed;top:0;left:0}.site-header.is-scrolled{-webkit-backdrop-filter:blur(18px)saturate(140%);backdrop-filter:blur(18px)saturate(140%);background:#0c0f0de0;border-bottom-color:#ffffff17}.header-main{grid-template-columns:1fr auto 1fr;align-items:center;gap:28px;min-height:82px;display:grid}.brand{justify-self:start;align-items:center;gap:11px;width:fit-content;display:inline-flex}.brand-mark{width:39px;height:39px;color:var(--night);background:var(--lime);border-radius:11px;flex:none;justify-content:center;align-items:center;transition:transform .24s;display:inline-flex;transform:rotate(-3deg)}.brand:hover .brand-mark{transform:rotate(3deg)scale(1.04)}.brand-name{font-family:var(--mono);letter-spacing:-.025em;font-size:13px;font-weight:600}.category-nav{background:#ffffff0b;border:1px solid #ffffff13;border-radius:999px;align-items:center;gap:4px;padding:4px;display:flex}.category-nav a{color:#f4f6ef94;white-space:nowrap;border-radius:999px;align-items:flex-start;gap:4px;padding:9px 14px;font-size:12px;font-weight:550;transition:color .2s,background-color .2s;display:flex;position:relative}.category-nav a:hover{color:#fff}.category-nav a.is-active{color:#12150f;background:var(--lime)}.category-nav sup{font-family:var(--mono);opacity:.66;font-size:8px;line-height:1.2;top:auto}.hero{isolation:isolate;color:#f4f6ef;background:radial-gradient(circle at 15% 90%,#5a734617,transparent 34%),var(--night);align-items:center;min-height:780px;padding:160px 0 166px;display:flex;position:relative;overflow:hidden}.hero-grid-pattern{z-index:-4;opacity:.33;background-image:linear-gradient(#ffffff0b 1px,#0000 1px),linear-gradient(90deg,#ffffff0b 1px,#0000 1px);background-size:72px 72px;position:absolute;inset:0;-webkit-mask-image:linear-gradient(#000,#0000 88%);mask-image:linear-gradient(#000,#0000 88%)}.hero-glow{z-index:-3;filter:blur(12px);pointer-events:none;background:radial-gradient(circle,#c7f56f21,#c7f56f00 67%);width:780px;height:780px;position:absolute;top:-25%;right:-12%}.hero-orbit{z-index:-2;pointer-events:none;border:1px solid #c7f56f1f;border-radius:50%;position:absolute}.hero-orbit:after{content:"";background:var(--lime);border-radius:50%;width:8px;height:8px;position:absolute;top:50%;left:-4px;box-shadow:0 0 22px #c7f56fcc}.orbit-one{width:660px;height:660px;animation:18s ease-in-out infinite alternate orbit-drift;top:2%;right:-15%}.orbit-two{opacity:.65;width:390px;height:390px;animation:14s ease-in-out -5s infinite alternate-reverse orbit-drift;top:19%;right:-3%}.hero-watermark{z-index:-2;color:#0000;font-family:var(--mono);letter-spacing:-.14em;-webkit-text-stroke:1px #ffffff09;-webkit-user-select:none;user-select:none;font-size:clamp(280px,36vw,570px);font-weight:700;line-height:1;position:absolute;bottom:-15%;right:2.5%}.hero-inner{grid-template-columns:minmax(0,1.24fr) minmax(350px,.76fr);align-items:end;gap:clamp(60px,8vw,130px);display:grid}.hero-copy{min-width:0}.hero-eyebrow{color:#f4f6ef94;font-family:var(--mono);letter-spacing:.02em;align-items:center;gap:12px;margin-bottom:35px;font-size:11px;display:flex}.live-dot{background:var(--lime);border-radius:50%;width:7px;height:7px;animation:2.6s ease-out infinite live-pulse;box-shadow:0 0 0 5px #c7f56f17}.eyebrow-separator{background:#fff3;width:28px;height:1px}.hero h1{letter-spacing:-.075em;flex-direction:column;margin:0;font-size:clamp(66px,7.1vw,112px);font-weight:730;line-height:1.02;display:flex}.hero h1 span{white-space:nowrap;display:block}.hero h1 .title-accent{color:var(--lime);margin-top:10px;font-weight:520}.hero-scroll-cue{align-items:center;gap:18px;margin-top:52px;display:flex}.hero-scroll-cue a{width:42px;height:42px;color:var(--lime);border:1px solid #c7f56f47;border-radius:50%;justify-content:center;align-items:center;transition:color .2s,background-color .2s,transform .2s;display:inline-flex}.hero-scroll-cue a:hover{color:var(--night);background:var(--lime);transform:translateY(3px)}.scroll-cue-line{background:#ffffff21;width:80px;height:1px;overflow:hidden}.scroll-cue-line:after{content:"";background:var(--lime);width:40%;height:100%;animation:2.8s ease-in-out infinite line-travel;display:block}.install-guide{-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);background:linear-gradient(145deg,#ffffff13,#ffffff06);border:1px solid #ffffff1f;border-radius:23px;padding:30px;position:relative;overflow:hidden;box-shadow:0 28px 70px #0000003d}.install-guide:before{content:"";background:var(--lime);width:72px;height:2px;position:absolute;top:0;left:30px}.guide-icon{width:48px;height:48px;color:var(--lime);background:#c7f56f12;border:1px solid #c7f56f2b;border-radius:14px;justify-content:center;align-items:center;margin-bottom:24px;display:flex}.install-guide p{color:#f4f6efab;margin:0;font-size:14px;line-height:2}.install-guide strong{color:#f4f6ef;font-weight:650}.install-guide p a{color:var(--lime);text-underline-offset:4px;-webkit-text-decoration:underline #c7f56f59;text-decoration:underline #c7f56f59}.install-guide p a:hover{-webkit-text-decoration-color:var(--lime);text-decoration-color:var(--lime)}.install-guide code,.guide-file-types{font-family:var(--mono)}.install-guide code{color:var(--lime);background:#c7f56f12;border-radius:4px;padding:2px 5px;font-size:.9em}.guide-file-types{color:#f4f6ef6b;border-top:1px solid #ffffff17;gap:22px;margin-top:25px;padding-top:20px;font-size:10px;display:flex}.guide-file-types span{align-items:center;gap:7px;display:inline-flex}.guide-file-types i{background:var(--lime);opacity:.7;border-radius:50%;width:5px;height:5px}.hero-enter{opacity:0;animation:.85s cubic-bezier(.22,1,.36,1) forwards hero-enter}.enter-one{animation-delay:.1s}.enter-two{animation-delay:.22s}.enter-three{animation-delay:.39s}.content-surface{z-index:2;background:var(--paper);border-radius:38px 38px 0 0;margin-top:-64px;position:relative}.content-surface:before{content:"";background:#d4d7cc;border-radius:0 0 6px 6px;width:54px;height:4px;position:absolute;top:0;left:50%;transform:translate(-50%)}.content-inner{padding-top:48px;padding-bottom:110px}.category-section{--category-accent:#8ab638;padding-top:112px;scroll-margin-top:12px}.category-nodeseek{--category-accent:#7187cd}.category-misc{--category-accent:#ba8848}.category-thirdparty{--category-accent:#9a75b7}.section-header{grid-template-columns:auto auto minmax(40px,1fr);align-items:end;gap:22px;margin-bottom:30px;display:grid}.section-number{color:#c5c9bd;font-family:var(--mono);letter-spacing:-.08em;font-size:54px;font-weight:500;line-height:.92}.section-title-group{flex-direction:column;gap:8px;display:flex}.section-count{color:#858b80;font-family:var(--mono);letter-spacing:.04em;white-space:nowrap;background:#e8eae2;border-radius:6px;align-self:center;align-items:center;margin-left:5px;padding:5px 8px;font-size:9px;font-weight:500;line-height:1;display:inline-flex}.section-header h2{letter-spacing:-.045em;flex-wrap:wrap;align-items:center;gap:11px;margin:0;font-size:clamp(27px,3vw,37px);font-weight:680;line-height:1.15;display:flex}.section-title-icon{width:37px;height:37px;color:var(--category-accent);justify-content:center;align-items:center;font-size:20px;display:inline-flex}.section-rule{background:var(--line);height:1px;margin-bottom:5px}.category-description{max-width:850px;color:var(--muted);margin:-8px 0 28px 82px;font-size:13px;line-height:1.85}.script-grid{grid-template-columns:repeat(12,minmax(0,1fr));align-items:stretch;gap:18px;display:grid}.script-card{border:1px solid var(--line);background:#fafbf7e6;border-radius:20px;flex-direction:column;grid-column:span 6;min-width:0;min-height:350px;padding:25px 26px 22px;scroll-margin-top:110px;transition:transform .26s cubic-bezier(.22,1,.36,1),border-color .22s,box-shadow .26s,background-color .22s;display:flex;position:relative;overflow:hidden;box-shadow:inset 0 1px #ffffffd9}.script-card:before{content:"";background:var(--category-accent);transform-origin:0;width:48px;height:2px;transition:transform .28s;position:absolute;top:0;left:26px;transform:scaleX(.35)}.script-card:after{z-index:0;content:"";background:radial-gradient(circle,var(--category-accent),transparent 68%);width:240px;height:240px;position:absolute;top:-100px;right:-100px}@supports (color:color-mix(in lab,red,red)){.script-card:after{background:radial-gradient(circle,color-mix(in srgb,var(--category-accent)8%,transparent),transparent 68%)}}.script-card:after{pointer-events:none}.script-card>*{z-index:1;position:relative}.script-card:hover{border-color:var(--category-accent);background:#fff}@supports (color:color-mix(in lab,red,red)){.script-card:hover{border-color:color-mix(in srgb,var(--category-accent)40%,var(--line))}}.script-card:hover{transform:translateY(-5px);box-shadow:0 20px 45px #20261c13}.script-card:hover:before{transform:scaleX(1)}#evolve .script-card:first-child{grid-column:span 12;min-height:310px}#evolve .script-card:first-child .script-description{max-width:90ch}#evolve .script-card:not(:first-child),#nodeseek .script-card{grid-column:span 4}#misc .script-card{grid-column:span 12;min-height:300px}#thirdparty .script-card[data-script]:nth-child(2){grid-column:span 12}.card-topline{justify-content:space-between;align-items:center;gap:16px;display:flex}.card-index{color:#a3a99d;font-family:var(--mono);letter-spacing:.08em;font-size:10px}.version-badge{overflow-wrap:anywhere;color:#646b5e;max-width:75%;font-family:var(--mono);text-align:right;background:#eff1e9;border:1px solid #e3e6dc;border-radius:7px;align-items:center;padding:5px 9px;font-size:10px;line-height:1.3;display:inline-flex}.card-heading{margin-top:23px}.card-heading h3{overflow-wrap:anywhere;letter-spacing:-.025em;margin:0;font-size:22px;font-weight:670;line-height:1.42}#evolve .script-card:first-child .card-heading h3,#misc .card-heading h3{font-size:clamp(25px,2.4vw,32px)}#thirdparty .script-card:nth-child(2) .card-heading h3{max-width:1100px;font-size:20px;line-height:1.55}.file-label{color:#8a9083;align-items:flex-start;gap:7px;width:fit-content;max-width:100%;margin-top:13px;transition:color .18s;display:flex}.file-label:hover{color:var(--category-accent)}.file-label svg{flex:none;margin-top:2px}.file-label code{overflow-wrap:anywhere;font-family:var(--mono);font-size:10px;line-height:1.6}.script-author{color:#858b80;align-items:flex-start;gap:7px;margin-top:16px;font-size:11px;line-height:1.6;display:flex}.script-author svg{flex:none;margin-top:1px}.script-author a{overflow-wrap:anywhere;text-underline-offset:3px;-webkit-text-decoration:underline #0000;text-decoration:underline #0000;transition:text-decoration-color .18s}.script-author a:hover{text-decoration-color:currentColor}.script-description{color:#60665d;flex:1;margin:19px 0 25px;font-size:13px;line-height:1.9}.card-footer{border-top:1px solid #e7e9e1;justify-content:flex-end;align-items:center;gap:14px;min-height:45px;margin-top:auto;padding-top:17px;display:flex}.install-button{color:#f2f5ec;background:var(--ink);border:1px solid var(--ink);white-space:nowrap;border-radius:10px;flex:none;justify-content:center;align-items:center;gap:8px;min-height:40px;padding:10px 15px;font-size:11px;font-weight:600;transition:color .19s,background-color .19s,border-color .19s,transform .19s;display:inline-flex}.install-button:hover{color:#12160e;background:var(--lime);border-color:var(--lime-deep);transform:translateY(-2px)}.site-footer{color:#f4f6ef9e;background:var(--night)}.footer-inner{grid-template-columns:1fr auto 1fr;align-items:center;gap:24px;min-height:150px;display:grid}.footer-brand{color:#f4f6ef}.footer-brand .brand-mark{border-radius:10px;width:35px;height:35px}.footer-inner p{letter-spacing:.05em;margin:0;font-size:11px}.footer-top-link{width:42px;height:42px;color:var(--lime);border:1px solid #ffffff24;border-radius:50%;justify-content:center;justify-self:end;align-items:center;transition:color .18s,background-color .18s;display:inline-flex}.footer-top-link:hover{color:var(--night);background:var(--lime)}.floating-top{z-index:80;color:#11150e;background:var(--lime);opacity:0;pointer-events:none;border:1px solid #0000001a;border-radius:50%;justify-content:center;align-items:center;width:46px;height:46px;transition:opacity .22s,transform .22s,background-color .18s;display:flex;position:fixed;bottom:26px;right:26px;transform:translateY(14px);box-shadow:0 12px 30px #141b0e2e}.floating-top.is-visible{opacity:1;pointer-events:auto;transform:translateY(0)}.floating-top:hover{background:#dcffa0;transform:translateY(-3px)}.reveal{opacity:0;transition:opacity .7s cubic-bezier(.22,1,.36,1),transform .7s cubic-bezier(.22,1,.36,1);transform:translateY(24px)}.reveal.is-visible{opacity:1;transform:translateY(0)}.script-card.reveal{transition:opacity .65s cubic-bezier(.22,1,.36,1),transform .65s cubic-bezier(.22,1,.36,1),border-color .22s,box-shadow .26s,background-color .22s}.script-card.reveal.is-visible:hover{transform:translateY(-5px)}@keyframes hero-enter{0%{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}@keyframes live-pulse{0%,45%{box-shadow:0 0 0 4px #c7f56f17}75%,to{box-shadow:0 0 0 9px #c7f56f00}}@keyframes line-travel{0%{transform:translate(-110%)}55%,to{transform:translate(260%)}}@keyframes orbit-drift{0%{transform:rotate(-8deg)translate(0)}to{transform:rotate(8deg)translate(-18px,14px)}}@media(max-width:1180px){.page-width{width:min(1320px,100% - 56px)}.header-main{grid-template-columns:auto 1fr auto;gap:20px}.brand-name{display:none}.category-nav{justify-self:center}.hero-inner{grid-template-columns:minmax(0,1.1fr) minmax(330px,.9fr);gap:54px}.hero h1{font-size:clamp(62px,7.6vw,88px)}#evolve .script-card:not(:first-child),#nodeseek .script-card{grid-column:span 6}#nodeseek .script-card:last-child{grid-column:span 12;min-height:290px}}@media(max-width:900px){html{scroll-padding-top:132px}.header-main{grid-template-rows:60px 45px;grid-template-columns:auto 1fr;gap:0 16px;min-height:105px}.brand-name{display:inline}.category-nav{scrollbar-width:none;background:0 0;border:0;border-radius:0;grid-area:2/1/auto/-1;justify-content:space-between;justify-self:stretch;padding:0;overflow-x:auto}.category-nav::-webkit-scrollbar{display:none}.category-nav a{padding:8px 12px}.hero{min-height:auto;padding:164px 0 142px}.hero-inner{grid-template-columns:1fr;align-items:start;gap:58px}.hero h1{font-size:clamp(68px,12vw,100px)}.hero-copy{max-width:700px}.hero-scroll-cue{display:none}.install-guide{max-width:680px}.hero-orbit{opacity:.5}.category-section{padding-top:92px;scroll-margin-top:38px}.category-description{margin-left:0}.script-card,#evolve .script-card:not(:first-child),#nodeseek .script-card,#thirdparty .script-card[data-script]:nth-child(2){grid-column:span 6}#evolve .script-card:first-child,#misc .script-card,#nodeseek .script-card:last-child,#thirdparty .script-card[data-script]:nth-child(2){grid-column:span 12}.card-heading h3,#evolve .script-card:first-child .card-heading h3,#misc .card-heading h3{font-size:23px}.footer-inner{min-height:130px}}@media(max-width:680px){.page-width{width:calc(100% - 32px)}.header-main{grid-template-rows:57px 43px;min-height:100px}.brand-mark{border-radius:9px;width:34px;height:34px}.brand-name{font-size:11px}.category-nav{gap:2px}.category-nav a{padding:7px 9px;font-size:10px}.category-nav sup{display:none}.hero{padding:145px 0 120px}.hero-grid-pattern{background-size:48px 48px}.hero-eyebrow{flex-wrap:wrap;gap:9px;margin-bottom:25px;font-size:9px}.eyebrow-separator{width:16px}.hero h1{letter-spacing:-.075em;font-size:clamp(49px,15.5vw,78px);line-height:1.06}.hero h1 .title-accent{margin-top:6px}.hero-inner{gap:45px}.install-guide{border-radius:18px;padding:24px 21px}.install-guide:before{left:21px}.guide-icon{width:43px;height:43px;margin-bottom:20px}.install-guide p{font-size:12px;line-height:1.95}.guide-file-types{margin-top:20px;padding-top:16px}.orbit-one{right:-95%}.orbit-two{right:-55%}.content-surface{border-radius:25px 25px 0 0;margin-top:-42px}.content-inner{padding-top:28px;padding-bottom:74px}.category-section{padding-top:78px}.section-header{grid-template-columns:auto 1fr;align-items:center;gap:15px;margin-bottom:24px}.section-number{font-size:43px}.section-rule{display:none}.section-header h2{gap:7px;font-size:26px}.section-title-icon{width:30px;height:30px}.category-description{margin-top:-4px;font-size:12px}.script-grid{gap:13px}.script-card,#evolve .script-card:first-child,#evolve .script-card:not(:first-child),#nodeseek .script-card,#nodeseek .script-card:last-child,#misc .script-card,#thirdparty .script-card[data-script]:nth-child(2){grid-column:span 12;min-height:0}.script-card{border-radius:17px;padding:22px 20px 18px}.script-card:before{left:20px}.card-heading{margin-top:20px}.card-heading h3,#evolve .script-card:first-child .card-heading h3,#misc .card-heading h3,#thirdparty .script-card:nth-child(2) .card-heading h3{font-size:20px}.script-description{margin:17px 0 22px;font-size:12px;line-height:1.9}.card-footer{align-items:flex-end}.install-button{min-height:38px;padding:9px 12px;font-size:10px}.footer-inner{grid-template-columns:1fr auto;min-height:118px}.footer-inner p{display:none}.floating-top{width:43px;height:43px;bottom:16px;right:16px}}@media(max-width:390px){.brand-name{text-overflow:ellipsis;max-width:156px;overflow:hidden}.category-nav a{padding-inline:7px;font-size:9px}.hero h1{font-size:48px}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,:before,:after{scroll-behavior:auto!important;transition-duration:.01ms!important;animation-duration:.01ms!important;animation-iteration-count:1!important}.reveal,.hero-enter{opacity:1;transform:none}}@property --tw-rotate-x{syntax:"*";inherits:false}@property --tw-rotate-y{syntax:"*";inherits:false}@property --tw-rotate-z{syntax:"*";inherits:false}@property --tw-skew-x{syntax:"*";inherits:false}@property --tw-skew-y{syntax:"*";inherits:false}


/* ---- compact hero (GB-39 follow-up): lower hero so actions/cards show above the fold ---- */
.hero{min-height:0;padding:112px 0 72px}
.hero-inner{align-items:center;gap:clamp(36px,5vw,80px)}
.hero-eyebrow{margin-bottom:16px}
.hero h1{font-size:clamp(44px,4.6vw,68px)}
.hero h1 .title-accent{margin-top:4px}
.hero-scroll-cue{display:none}
.install-guide{padding:20px 24px;border-radius:20px}
.install-guide::before{left:24px}
.guide-icon{width:38px;height:38px;margin-bottom:12px;border-radius:11px}
.guide-icon svg{width:20px;height:20px}
.install-guide p{font-size:13px;line-height:1.8}
.guide-file-types{margin-top:14px;padding-top:12px}
.hero-watermark{font-size:clamp(200px,26vw,400px);bottom:-22%}
.content-surface{margin-top:-36px}
.content-inner{padding-top:32px}
.category-section{padding-top:72px}
@media (max-width:1180px){.hero{padding:112px 0 68px}}
@media (max-width:900px){.hero{padding:124px 0 64px}.hero-inner{gap:28px}.category-section{padding-top:60px}}
@media (max-width:680px){
  .hero{padding:112px 0 30px}
  .hero-eyebrow{margin-bottom:12px}
  .hero h1{font-size:clamp(38px,11vw,54px)}
  .hero h1 .title-accent{margin-top:3px}
  .hero-inner{gap:20px}
  .install-guide{padding:16px 18px;border-radius:16px}
  .install-guide::before{left:18px}
  .guide-icon{display:none}
  .install-guide p{font-size:12px;line-height:1.75}
  .guide-file-types{margin-top:12px;padding-top:10px}
  .content-surface{margin-top:-28px}
  .content-inner{padding-top:20px}
  .category-section{padding-top:52px}
}
/* tighten the gap between hero and the first category so first cards show */
.content-inner{padding-top:24px}
.category-section{padding-top:44px}
@media (max-width:900px){.category-section{padding-top:40px}}
@media (max-width:680px){
  .content-inner{padding-top:14px}
  .category-section{padding-top:22px}
  .category-section .section-header{margin-bottom:16px}
}
`;

const UI_ICONS = Object.freeze({
  "lucide-braces": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-braces lucide-curly-braces\" aria-hidden=\"true\"><path d=\"M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1\"></path><path d=\"M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1\"></path></svg>",
  "lucide-arrow-down": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-arrow-down\" aria-hidden=\"true\"><path d=\"M12 5v14\"></path><path d=\"m19 12-7 7-7-7\"></path></svg>",
  "lucide-puzzle": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.45\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-puzzle\" aria-hidden=\"true\"><path d=\"M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z\"></path></svg>",
  "lucide-gamepad-2": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-gamepad-2\" aria-hidden=\"true\"><line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\"></line><line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\"></line><line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\"></line><line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\"></line><path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5\"></path></svg>",
  "lucide-file-code-corner": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-file-code-corner lucide-file-code-2\" aria-hidden=\"true\"><path d=\"M4 12.15V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2h-3.35\"></path><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"></path><path d=\"m5 16-3 3 3 3\"></path><path d=\"m9 22 3-3-3-3\"></path></svg>",
  "lucide-download": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-download\" aria-hidden=\"true\"><path d=\"M12 15V3\"></path><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"></path><path d=\"m7 10 5 5 5-5\"></path></svg>",
  "lucide-circle-user-round": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-circle-user-round lucide-user-circle-2\" aria-hidden=\"true\"><path d=\"M17.925 20.056a6 6 0 0 0-11.851.001\"></path><circle cx=\"12\" cy=\"11\" r=\"4\"></circle><circle cx=\"12\" cy=\"12\" r=\"10\"></circle></svg>",
  "lucide-messages-square": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-messages-square\" aria-hidden=\"true\"><path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\"></path><path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\"></path></svg>",
  "lucide-shapes": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-shapes\" aria-hidden=\"true\"><path d=\"M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z\"></path><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"></rect><circle cx=\"17.5\" cy=\"17.5\" r=\"3.5\"></circle></svg>",
  "lucide-arrow-up-right": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-arrow-up-right\" aria-hidden=\"true\"><path d=\"M7 7h10v10\"></path><path d=\"M7 17 17 7\"></path></svg>",
  "lucide-arrow-up": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-arrow-up\" aria-hidden=\"true\"><path d=\"m5 12 7-7 7 7\"></path><path d=\"M12 19V5\"></path></svg>"
});
const uiIcon = (name, size, cls = "") =>
  UI_ICONS[name]
    .replace("<svg ", '<svg width="' + size + '" height="' + size + '" ')
    .replace('class="lucide', 'class="' + (cls ? cls + " " : "") + "lucide");

// ---- HTML summary page (GET / for browsers), styled after the user's UI design reference ----
const UI_CATEGORIES = [
  { id: "evolve", title: "Evolve 脚本", shortTitle: "Evolve", index: "01", icon: "lucide-gamepad-2" },
  { id: "nodeseek", title: "NodeSeek 脚本", shortTitle: "NodeSeek", index: "02", icon: "lucide-messages-square" },
  { id: "misc", title: "其他脚本", shortTitle: "其他", index: "03", icon: "lucide-shapes" },
  {
    id: "thirdparty",
    title: "第三方脚本",
    shortTitle: "第三方脚本",
    index: "04",
    emoji: "🔗",
    description:
      "这些脚本由其他作者维护，本站不转存代码；「安装 / 更新」直接打开原作者的发布地址。",
  },
];

function absUrl(origin, path) {
  return /^https?:\/\//i.test(path) ? path : origin + path;
}

function uiCardHtml(origin, s, cat, index) {
  const id = s.external ? s.id : s.file.replace(/\.user\.js$/, "");
  const isExternal = !!s.external;
  const ver = s.version ? `v${esc(s.version)}` : "版本未知";
  const fileLabel = isExternal ? `原作者地址 · ${s.source}` : s.path.replace(/^\//, "");
  const author = s.author || "";
  const authorIsUrl = /^https:\/\//.test(author);
  const authorHtml = author
    ? `<div class="script-author">${uiIcon("lucide-circle-user-round", 15)}${
        authorIsUrl
          ? `<a href="${esc(author)}" target="_blank" rel="noopener noreferrer">作者：${esc(author)}</a>`
          : `<span>作者：${esc(author)}</span>`
      }</div>`
    : "";
  const desc = `<p class="script-description">${esc(s.description || "")}</p>`;
  return `<article id="${esc(id)}" class="script-card reveal" data-script="" data-cat="${esc(cat)}" data-name="${esc(s.name)}" data-path="${esc(s.path)}" data-meta="${esc(s.metaPath)}" data-version="${esc(s.version)}" style="--card-order: ${index};"><div class="card-topline"><span class="card-index" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><span class="version-badge">${ver}</span></div><div class="card-heading"><h3>${esc(s.name)}</h3><a class="file-label" href="${esc(absUrl(origin, s.metaPath))}" target="_blank" rel="noopener noreferrer" title="${esc(fileLabel)}">${uiIcon("lucide-file-code-corner", 14)}<code>${esc(fileLabel)}</code></a></div>${authorHtml}${desc}<div class="card-footer"><a class="install-button" href="${esc(absUrl(origin, s.path))}" target="_blank" rel="noopener noreferrer">${uiIcon(isExternal ? "lucide-arrow-up-right" : "lucide-download", 16)}<span>安装 / 更新</span></a></div></article>`;
}


function uiSectionHtml(origin, c, items) {
  const icon = c.emoji ? c.emoji : uiIcon(c.icon, 25);
  return `<section id="${c.id}" class="category-section category-${c.id}"><header class="section-header reveal"><div class="section-number" aria-hidden="true">${c.index}</div><div class="section-title-group"><h2><span class="section-title-icon" aria-hidden="true">${icon}</span>${esc(c.title)}<span class="section-count">${items.length} 个脚本</span></h2></div><div class="section-rule" aria-hidden="true"></div></header>${c.description ? `<p class="category-description reveal">${esc(c.description)}</p>` : ""}<div class="script-grid">${items.map((s, i) => uiCardHtml(origin, s, c.id, i)).join("")}</div></section>`;
}

const UI_CLIENT_JS = String.raw`(function () {
  var cats = ["evolve", "nodeseek", "misc", "thirdparty"];

  if ("IntersectionObserver" in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-visible"); ro.unobserve(e.target); }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -36px" });
    Array.prototype.forEach.call(document.querySelectorAll(".reveal"), function (el) { ro.observe(el); });
    var navLinks = Array.prototype.slice.call(document.querySelectorAll(".category-nav a"));
    var so = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; })[0];
      if (!visible) return;
      navLinks.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + visible.target.id;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-18% 0px -58%", threshold: [0, 0.1, 0.3] });
    cats.forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  } else {
    Array.prototype.forEach.call(document.querySelectorAll(".reveal"), function (el) { el.classList.add("is-visible"); });
  }

  var header = document.querySelector(".site-header");
  var bar = document.querySelector(".scroll-progress");
  var fab = document.querySelector(".floating-top");
  var frame = 0;
  function onScrollFrame() {
    frame = 0;
    var top = window.scrollY;
    var scrollable = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = scrollable > 0 ? Math.min(top / scrollable, 1) : 0;
    if (bar) bar.style.transform = "scaleX(" + ratio + ")";
    if (header) header.classList.toggle("is-scrolled", top > 24);
    if (fab) {
      var show = top > 720;
      fab.classList.toggle("is-visible", show);
      fab.setAttribute("tabindex", show ? "0" : "-1");
    }
  }
  function onScroll() { if (!frame) frame = window.requestAnimationFrame(onScrollFrame); }
  onScrollFrame();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
})();`;

function pageHtml(origin, evolve, nodeseek, misc, thirdparty) {
  const groups = { evolve, nodeseek, misc, thirdparty };
  const total = evolve.length + nodeseek.length + misc.length + thirdparty.length;
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#0c0f0d">
<meta name="description" content="油猴脚本下载与更新 · scripts.fengbujue.com">
<title>油猴脚本下载与更新 · scripts.fengbujue.com</title>
<style>${UI_CSS}</style>
</head>
<body>
<div class="site-shell"><div class="scroll-progress" aria-hidden="true" style="transform: scaleX(0);"></div>
<header class="site-header"><div class="header-main page-width"><a class="brand" href="#top" aria-label="油猴脚本下载与更新"><span class="brand-mark" aria-hidden="true">${uiIcon("lucide-braces", 22)}</span><span class="brand-name">scripts.fengbujue.com</span></a><nav class="category-nav" aria-label="脚本分类">${UI_CATEGORIES.map((c, i) => `<a href="#${c.id}"${i === 0 ? ' class="is-active" aria-current="location"' : ""}><span>${esc(c.shortTitle)}</span><sup>${groups[c.id].length}</sup></a>`).join("")}</nav></div></header>
<main>
<section id="top" class="hero"><div class="hero-grid-pattern" aria-hidden="true"></div><div class="hero-glow" aria-hidden="true"></div><div class="hero-orbit orbit-one" aria-hidden="true"></div><div class="hero-orbit orbit-two" aria-hidden="true"></div><div class="hero-watermark" aria-hidden="true">${total}</div>
<div class="hero-inner page-width"><div class="hero-copy"><div class="hero-eyebrow hero-enter enter-one"><span class="live-dot" aria-hidden="true"></span><span>scripts.fengbujue.com</span><span class="eyebrow-separator" aria-hidden="true"></span><span>${total} 个脚本</span></div><h1 class="hero-enter enter-two"><span>油猴脚本</span><span class="title-accent">下载与更新</span></h1><div class="hero-scroll-cue hero-enter enter-three"><a href="#evolve" aria-label="Evolve 脚本">${uiIcon("lucide-arrow-down", 18)}</a><span class="scroll-cue-line" aria-hidden="true"></span></div></div>
<aside class="install-guide hero-enter enter-three" aria-label="安装方法"><div class="guide-icon" aria-hidden="true">${uiIcon("lucide-puzzle", 25)}</div><p><strong>安装方法：</strong>先在浏览器安装脚本管理器扩展（如 <a href="https://www.tampermonkey.net/" target="_blank" rel="noopener">Tampermonkey</a> 或 <a href="https://violentmonkey.github.io/" target="_blank" rel="noopener">Violentmonkey</a>），再点击脚本卡片上的「安装 / 更新」，在弹出的页面中确认安装。已安装的脚本会由脚本管理器自动检查更新，也可以随时再点一次「安装 / 更新」手动更新。</p><div class="guide-file-types" aria-hidden="true"><span><i></i>.user.js</span><span><i></i>.meta.js</span></div></aside></div></section>
<div class="content-surface"><div class="page-width content-inner">

${UI_CATEGORIES.map((c) => uiSectionHtml(origin, c, groups[c.id])).join("\n")}
</div></div>
</main>
<footer class="site-footer"><div class="page-width footer-inner"><a class="brand footer-brand" href="#top"><span class="brand-mark" aria-hidden="true">${uiIcon("lucide-braces", 20)}</span><span class="brand-name">scripts.fengbujue.com</span></a><p>油猴脚本下载与更新</p><a class="footer-top-link" href="#top" aria-label="回到顶部">${uiIcon("lucide-arrow-up", 18)}</a></div></footer>
<a href="#top" class="floating-top" aria-label="回到顶部" tabindex="-1">${uiIcon("lucide-arrow-up", 19)}</a>
</div>
<script>
${UI_CLIENT_JS}
<\/script>
</body>
</html>
`;
}

async function htmlIndexResponse(url, env, fetchImpl, method) {
  const owner = env.GITHUB_OWNER || "FengBujue0104";
  const ref = env.GITHUB_REF || "main";
  const nsRef = env.NODESEEK_REF || "main";
  const miscRef = env.MISC_REF || "main";
  const [evolve, nodeseek, misc, thirdparty] = await Promise.all([
    Promise.all(SCRIPTS.map((f) => loadScriptInfo(fetchImpl, owner, env.GITHUB_REPO || "evolve-automation-zh", ref, f, "/"))),
    Promise.all(NODESEEK_SCRIPTS.map((f) => loadScriptInfo(fetchImpl, owner, env.NODESEEK_REPO || "nodeseek-scripts", nsRef, f, NODESEEK_PREFIX))),
    Promise.all(MISC_SCRIPTS.map((f) => loadScriptInfo(fetchImpl, owner, env.MISC_REPO || "userscripts", miscRef, f, MISC_PREFIX))),
    Promise.all(THIRD_PARTY.map((t) => loadThirdPartyInfo(fetchImpl, t))),
  ]);
  const headers = corsHeaders({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "public, max-age=60",
    Vary: "Accept",
    "X-Content-Type-Options": "nosniff",
  });
  return new Response(method === "HEAD" ? null : pageHtml(url.origin, evolve, nodeseek, misc, thirdparty), { status: 200, headers });
}

function wantsHtml(request, url) {
  const fmt = url.searchParams.get("format");
  if (fmt === "txt") return false;
  if (fmt === "html") return true;
  return (request.headers.get("Accept") || "").includes("text/html");
}

function indexBody(origin) {
  const lines = [
    "Evolve Automation ZH userscript mirror",
    `source: https://github.com/${"FengBujue0104"}/evolve-automation-zh`,
    "",
    "GET /<name>.user.js   full script",
    "GET /<name>.meta.js   UserScript header only (for @updateURL)",
    "",
  ];
  for (const file of SCRIPTS) {
    const meta = file.replace(/\.user\.js$/, ".meta.js");
    lines.push(`${origin}/${file}`);
    lines.push(`${origin}/${meta}`);
    lines.push("");
  }
  lines.push("Other own scripts (知乎 / 其他), see also " + origin + MISC_PREFIX);
  lines.push("source: https://github.com/FengBujue0104/userscripts");
  lines.push("");
  for (const file of MISC_SCRIPTS) {
    lines.push(`${origin}${MISC_PREFIX}${file}`);
    lines.push(`${origin}${MISC_PREFIX}${file.replace(/\.user\.js$/, ".meta.js")}`);
    lines.push("");
  }
  lines.push("Third-party scripts (第三方脚本, install from the original author URL; header only at /third-party/<id>.meta.js)");
  lines.push("");
  for (const t of THIRD_PARTY) {
    lines.push(t.installUrl);
    lines.push(`${origin}${THIRD_PARTY_PREFIX}${t.id}.meta.js`);
    lines.push("");
  }
  return lines.join("\n");
}

function miscIndexBody(origin) {
  const lines = [
    "Other userscript mirror (知乎 / 其他)",
    "source: https://github.com/FengBujue0104/userscripts",
    "",
  ];
  for (const file of MISC_SCRIPTS) {
    lines.push(`${origin}${MISC_PREFIX}${file}`);
    lines.push(`${origin}${MISC_PREFIX}${file.replace(/\.user\.js$/, ".meta.js")}`);
    lines.push("");
  }
  return lines.join("\n");
}

async function thirdPartyMetaResponse(t, method, fetchImpl) {
  let upstreamRes;
  try {
    upstreamRes = await fetchImpl(t.headerUrl, {
      headers: { "User-Agent": BROWSER_UA, Accept: "text/plain, application/javascript, */*" },
      redirect: "follow",
      cf: { cacheTtl: 120, cacheEverything: true },
    });
  } catch {
    return textResponse(502, `Upstream fetch failed for ${t.id}`);
  }
  if (!upstreamRes.ok) {
    return textResponse(502, `Upstream ${upstreamRes.status} for ${t.id}`);
  }
  const meta = extractMeta(await upstreamRes.text());
  if (!meta) return textResponse(502, `No ==UserScript== header in ${t.id}`);
  const res = jsResponse(meta, `${t.id}.meta.js`, { cacheSeconds: 120 });
  if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
  return res;
}

function nodeseekIndexBody(origin) {
  const lines = [
    "NodeSeek userscript mirror",
    "source: https://github.com/FengBujue0104/nodeseek-scripts",
    "",
  ];
  for (const file of NODESEEK_SCRIPTS) {
    lines.push(`${origin}${NODESEEK_PREFIX}${file}`);
    lines.push(`${origin}${NODESEEK_PREFIX}${file.replace(/\.user\.js$/, ".meta.js")}`);
    lines.push("");
  }
  return lines.join("\n");
}

export async function handleRequest(request, env, { fetchImpl = fetch } = {}) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (method !== "GET" && method !== "HEAD") {
    return textResponse(405, "Method Not Allowed", { Allow: "GET, HEAD, OPTIONS" });
  }

  if (url.pathname === "/" || url.pathname === "") {
    if (wantsHtml(request, url)) {
      return htmlIndexResponse(url, env, fetchImpl, method);
    }
    const body = indexBody(url.origin);
    const res = textResponse(200, body, { "Cache-Control": "public, max-age=60" });
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  if (url.pathname.startsWith(THIRD_PARTY_PREFIX) || url.pathname === "/third-party") {
    const rest = url.pathname.slice(THIRD_PARTY_PREFIX.length);
    const m = rest.match(/^([a-z0-9-]+)\.meta\.js$/);
    const t = m ? THIRD_PARTY_BY_ID.get(m[1]) : null;
    if (!t) return textResponse(404, "Not Found");
    return thirdPartyMetaResponse(t, method, fetchImpl);
  }

  const isMisc = url.pathname.startsWith(MISC_PREFIX) || url.pathname === "/misc";
  if (isMisc && (url.pathname === "/misc" || url.pathname === MISC_PREFIX)) {
    const res = textResponse(200, miscIndexBody(url.origin), { "Cache-Control": "public, max-age=60" });
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  const isNodeseek = url.pathname.startsWith(NODESEEK_PREFIX) || url.pathname === "/nodeseek";
  if (isNodeseek && (url.pathname === "/nodeseek" || url.pathname === NODESEEK_PREFIX)) {
    const res = textResponse(200, nodeseekIndexBody(url.origin), { "Cache-Control": "public, max-age=60" });
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  const parsed = isMisc
    ? scriptNameFromPath(url.pathname.slice(MISC_PREFIX.length), MISC_ALLOWED)
    : isNodeseek
    ? scriptNameFromPath(url.pathname.slice(NODESEEK_PREFIX.length), NODESEEK_ALLOWED)
    : scriptNameFromPath(url.pathname);
  if (!parsed) return textResponse(404, "Not Found");

  const owner = env.GITHUB_OWNER || "FengBujue0104";
  const repo = isMisc
    ? env.MISC_REPO || "userscripts"
    : isNodeseek
    ? env.NODESEEK_REPO || "nodeseek-scripts"
    : env.GITHUB_REPO || "evolve-automation-zh";
  const ref = isMisc ? env.MISC_REF || "main" : isNodeseek ? env.NODESEEK_REF || "main" : env.GITHUB_REF || "main";
  const upstream = `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${parsed.file}`;

  const upstreamRes = await fetchImpl(upstream, {
    headers: {
      "User-Agent": "evolve-scripts-cf-worker/1.0 (+https://github.com/FengBujue0104/evolve-automation-zh)",
      Accept: "text/plain, application/javascript, */*",
    },
    redirect: "follow",
    cf: { cacheTtl: 300, cacheEverything: true },
  });

  if (!upstreamRes.ok) {
    return textResponse(
      upstreamRes.status === 404 ? 404 : 502,
      `Upstream ${upstreamRes.status} for ${parsed.file}`,
    );
  }

  const source = await upstreamRes.text();
  if (parsed.metaOnly) {
    const meta = extractMeta(source);
    if (!meta) return textResponse(502, `No ==UserScript== header in ${parsed.file}`);
    const filename = parsed.file.replace(/\.user\.js$/, ".meta.js");
    const res = jsResponse(meta, filename);
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  const res = jsResponse(source, parsed.file);
  if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
  return res;
}

export default {
  async fetch(request, env) {
    return handleRequest(request, env);
  },
};
