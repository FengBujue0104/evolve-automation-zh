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
  const m = meta.match(new RegExp("^\\s*//\\s*@" + key + "\\s+(.+?)\\s*$", "m"));
  return m ? m[1] : "";
}

async function loadScriptInfo(fetchImpl, owner, repo, ref, file, prefix) {
  const upstream = `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${file}`;
  let meta = null;
  try {
    const res = await fetchImpl(upstream, {
      headers: {
        "User-Agent": "evolve-scripts-cf-worker/1.0 (+https://github.com/FengBujue0104/evolve-automation-zh)",
        Accept: "text/plain, application/javascript, */*",
      },
      redirect: "follow",
      cf: { cacheTtl: 300, cacheEverything: true },
    });
    if (res.ok) meta = extractMeta(await res.text());
  } catch {
    meta = null;
  }
  return {
    file,
    path: prefix + file,
    metaPath: prefix + file.replace(/\.user\.js$/, ".meta.js"),
    name: headerValue(meta, "name") || file.replace(/\.user\.js$/, ""),
    version: headerValue(meta, "version"),
    description: headerValue(meta, "description"),
  };
}

function cardHtml(s) {
  const desc = s.description
    ? `<p class="desc">${esc(s.description)}</p>`
    : "";
  const ver = s.version ? `<span class="ver">v${esc(s.version)}</span>` : `<span class="ver muted">版本未知</span>`;
  return `<article class="card">
  <div class="card-head"><h3>${esc(s.name)}</h3>${ver}</div>
  <code class="file">${esc(s.path.replace(/^\//, ""))}</code>
  ${desc}
  <div class="actions">
    <a class="btn" href="${esc(s.path)}">安装 / 更新</a>
    <a class="link" href="${esc(s.metaPath)}">.meta.js</a>
  </div>
</article>`;
}

function pageHtml(origin, evolve, nodeseek) {
  const section = (id, title, repo, icon, items) => `<section id="${id}">
  <div class="sec-head"><h2><span class="ico">${icon}</span>${title}<span class="count">${items.length} 个脚本</span></h2>
  <a class="repo" href="https://github.com/FengBujue0104/${repo}" target="_blank" rel="noopener">源码仓库 ↗</a></div>
  <div class="grid">${items.map(cardHtml).join("\n")}</div>
</section>`;
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>油猴脚本下载与更新 · scripts.fengbujue.com</title>
<style>
:root{--bg:#f4f6fb;--card:#fff;--text:#1d2333;--muted:#667085;--line:#e4e8f1;--accent:#5b5bd6;--accent2:#8b5cf6;--btn-text:#fff;--chip:#eef0ff;--shadow:0 6px 24px rgba(30,41,80,.08)}
@media (prefers-color-scheme:dark){:root{--bg:#0f1220;--card:#181c2e;--text:#e8eaf3;--muted:#9aa3b8;--line:#272d45;--accent:#8b8bff;--accent2:#b794f6;--chip:#242a45;--shadow:0 6px 24px rgba(0,0,0,.35)}}
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",Roboto,sans-serif;background:var(--bg);color:var(--text);line-height:1.6}
a{color:var(--accent)}
.hero{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;padding:48px 20px 56px;text-align:center}
.hero h1{margin:0 0 8px;font-size:clamp(24px,4vw,36px);letter-spacing:.5px}
.hero p{margin:0;opacity:.92}
.hero nav{margin-top:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.hero nav a{color:#fff;text-decoration:none;border:1px solid rgba(255,255,255,.55);border-radius:999px;padding:4px 16px;font-size:14px}
.hero nav a:hover{background:rgba(255,255,255,.18)}
main{max-width:1080px;margin:-28px auto 0;padding:0 16px 40px}
.tip{background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);padding:16px 20px;margin-bottom:28px;font-size:15px}
.tip strong{color:var(--accent)}
section{margin-bottom:32px}
.sec-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.sec-head h2{margin:0;font-size:22px;display:flex;align-items:center;gap:8px}
.ico{font-size:22px}
.count{font-size:13px;font-weight:500;color:var(--muted);background:var(--chip);border-radius:999px;padding:2px 10px}
.repo{font-size:14px;text-decoration:none}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);padding:18px;display:flex;flex-direction:column;gap:8px;transition:transform .15s ease}
.card:hover{transform:translateY(-2px)}
.card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.card h3{margin:0;font-size:18px}
.ver{flex:none;font-size:12px;font-weight:600;color:var(--accent);background:var(--chip);border-radius:999px;padding:2px 10px;margin-top:3px}
.ver.muted{color:var(--muted)}
.file{font-size:12px;color:var(--muted);word-break:break-all}
.desc{margin:0;font-size:14px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.actions{margin-top:auto;padding-top:8px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.btn{display:inline-block;background:linear-gradient(135deg,var(--accent),var(--accent2));color:var(--btn-text);text-decoration:none;font-weight:600;padding:8px 20px;border-radius:10px}
.btn:hover{filter:brightness(1.08)}
.link{font-size:13px;text-decoration:none}
.link:hover{text-decoration:underline}
footer{text-align:center;color:var(--muted);font-size:13px;padding:0 16px 32px}
</style>
</head>
<body>
<header class="hero">
  <h1>🐒 油猴脚本下载与更新</h1>
  <p>scripts.fengbujue.com · 共 ${evolve.length + nodeseek.length} 个脚本，版本号自动读取自脚本头</p>
  <nav><a href="#evolve">Evolve</a><a href="#nodeseek">NodeSeek</a><a href="/?format=txt">纯文本列表</a></nav>
</header>
<main>
<div class="tip"><strong>安装方法：</strong>先在浏览器安装脚本管理器扩展（如 <a href="https://www.tampermonkey.net/" target="_blank" rel="noopener">Tampermonkey</a> 或 <a href="https://violentmonkey.github.io/" target="_blank" rel="noopener">Violentmonkey</a>），再点击脚本卡片上的「安装 / 更新」，在弹出的页面中确认安装。已安装的脚本会通过 <code>.meta.js</code> 自动检查更新，也可以随时再点一次「安装 / 更新」手动更新。</div>
${section("evolve", "Evolve", "evolve-automation-zh", "🧬", evolve)}
${section("nodeseek", "NodeSeek", "nodeseek-scripts", "💬", nodeseek)}
</main>
<footer>脚本文件由 GitHub 仓库自动同步 · <a href="${esc(origin)}/nodeseek/">NodeSeek 纯文本列表</a></footer>
</body>
</html>
`;
}

async function htmlIndexResponse(url, env, fetchImpl, method) {
  const owner = env.GITHUB_OWNER || "FengBujue0104";
  const ref = env.GITHUB_REF || "main";
  const nsRef = env.NODESEEK_REF || "main";
  const [evolve, nodeseek] = await Promise.all([
    Promise.all(SCRIPTS.map((f) => loadScriptInfo(fetchImpl, owner, env.GITHUB_REPO || "evolve-automation-zh", ref, f, "/"))),
    Promise.all(NODESEEK_SCRIPTS.map((f) => loadScriptInfo(fetchImpl, owner, env.NODESEEK_REPO || "nodeseek-scripts", nsRef, f, NODESEEK_PREFIX))),
  ]);
  const headers = corsHeaders({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "public, max-age=60",
    Vary: "Accept",
    "X-Content-Type-Options": "nosniff",
  });
  return new Response(method === "HEAD" ? null : pageHtml(url.origin, evolve, nodeseek), { status: 200, headers });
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
  return lines.join("\n");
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

  const isNodeseek = url.pathname.startsWith(NODESEEK_PREFIX) || url.pathname === "/nodeseek";
  if (isNodeseek && (url.pathname === "/nodeseek" || url.pathname === NODESEEK_PREFIX)) {
    const res = textResponse(200, nodeseekIndexBody(url.origin), { "Cache-Control": "public, max-age=60" });
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  const parsed = isNodeseek
    ? scriptNameFromPath(url.pathname.slice(NODESEEK_PREFIX.length), NODESEEK_ALLOWED)
    : scriptNameFromPath(url.pathname);
  if (!parsed) return textResponse(404, "Not Found");

  const owner = env.GITHUB_OWNER || "FengBujue0104";
  const repo = isNodeseek
    ? env.NODESEEK_REPO || "nodeseek-scripts"
    : env.GITHUB_REPO || "evolve-automation-zh";
  const ref = isNodeseek ? env.NODESEEK_REF || "main" : env.GITHUB_REF || "main";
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
