#!/usr/bin/env node
/**
 * Local tests for the userscript proxy worker.
 * 1) Unit tests with a stub fetch that serves files from a local repo clone.
 * 2) Optional live test against wrangler dev if BASE_URL is set, or against
 *    the worker calling real raw.githubusercontent.com (LIVE=1).
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { handleRequest, extractMeta, SCRIPTS, NODESEEK_SCRIPTS, MISC_SCRIPTS, THIRD_PARTY } from "./worker.js";

const here = dirname(fileURLToPath(import.meta.url));
const localRepo = process.env.SCRIPT_DIR || "/workspace/evolve-automation-zh";
const nodeseekRepo = process.env.NODESEEK_DIR || "/workspace/ns-work/repo";
const env = {
  GITHUB_OWNER: "FengBujue0104",
  GITHUB_REPO: "evolve-automation-zh",
  GITHUB_REF: "main",
  NODESEEK_REPO: "nodeseek-scripts",
  NODESEEK_REF: "main",
};

let failed = 0;
function assert(cond, msg) {
  if (cond) console.log("  ok  " + msg);
  else {
    failed += 1;
    console.error("  FAIL " + msg);
  }
}

function stubFetch(dir) {
  return async (url) => {
    const u = String(url);
    const file = u.split("/").pop();
    const path = join(dir, file);
    if (!existsSync(path)) return new Response("missing " + file, { status: 404 });
    return new Response(readFileSync(path, "utf8"), {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  };
}

async function call(path, { method = "GET", fetchImpl } = {}) {
  const req = new Request("https://evolve-scripts.example.workers.dev" + path, { method });
  return handleRequest(req, env, { fetchImpl });
}

function headerVersion(text) {
  const m = String(text).match(/\/\/\s*@version\s+(\S+)/);
  return m ? m[1] : null;
}

console.log("== unit: extractMeta / routing (stub upstream) ==");
const fetchImpl = stubFetch(localRepo);

for (const file of SCRIPTS) {
  const local = readFileSync(join(localRepo, file), "utf8");
  const expectedVer = headerVersion(local);
  const metaName = file.replace(/\.user\.js$/, ".meta.js");

  const userRes = await call("/" + file, { fetchImpl });
  const userBody = await userRes.text();
  assert(userRes.status === 200, `${file} status 200 (got ${userRes.status})`);
  assert(
    (userRes.headers.get("Content-Type") || "").startsWith("text/javascript"),
    `${file} Content-Type text/javascript (got ${userRes.headers.get("Content-Type")})`,
  );
  assert(headerVersion(userBody) === expectedVer, `${file} @version ${expectedVer}`);
  assert(userBody === local, `${file} body matches local file`);

  const metaRes = await call("/" + metaName, { fetchImpl });
  const metaBody = await metaRes.text();
  assert(metaRes.status === 200, `${metaName} status 200 (got ${metaRes.status})`);
  assert(
    (metaRes.headers.get("Content-Type") || "").startsWith("text/javascript"),
    `${metaName} Content-Type text/javascript`,
  );
  assert(headerVersion(metaBody) === expectedVer, `${metaName} @version ${expectedVer}`);
  assert(metaBody.includes("// ==UserScript=="), `${metaName} has opening header`);
  assert(metaBody.includes("// ==/UserScript=="), `${metaName} has closing header`);
  assert(!metaBody.includes("function "), `${metaName} does not include script body`);
  assert(extractMeta(local) === metaBody, `${metaName} equals extractMeta()`);

  const headRes = await call("/" + file, { method: "HEAD", fetchImpl });
  const headBody = await headRes.text();
  assert(headRes.status === 200, `HEAD ${file} status 200`);
  assert(headBody === "", `HEAD ${file} empty body`);
  assert(
    (headRes.headers.get("Content-Type") || "").startsWith("text/javascript"),
    `HEAD ${file} Content-Type text/javascript`,
  );
}

const miss = await call("/not-a-script.user.js", { fetchImpl });
assert(miss.status === 404, "unknown script 404");
const traversal = await call("/../package.json", { fetchImpl });
assert(traversal.status === 404, "path traversal 404");
const idx = await call("/", { fetchImpl });
assert(idx.status === 200, "index 200");
const idxBody = await idx.text();
assert(idxBody.includes("evolve_automation_zh.user.js"), "index lists main script");


console.log("\n== unit: /nodeseek/ prefix (second repo) ==");
const seen = [];
const routedFetch = async (url) => {
  const u = String(url);
  seen.push(u);
  const evo = "https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/";
  const ns = "https://raw.githubusercontent.com/FengBujue0104/nodeseek-scripts/main/";
  const dir = u.startsWith(ns) ? nodeseekRepo : u.startsWith(evo) ? localRepo : null;
  const file = dir && u.slice((u.startsWith(ns) ? ns : evo).length);
  if (!dir || file.includes("/") || !existsSync(join(dir, file))) return new Response("missing", { status: 404 });
  return new Response(readFileSync(join(dir, file), "utf8"), { status: 200 });
};
for (const file of SCRIPTS) {
  seen.length = 0;
  const res = await call("/" + file, { fetchImpl: routedFetch });
  assert(res.status === 200 && seen[0] === `https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/${file}`,
    `evolve ${file} still proxies evolve-automation-zh`);
  assert((await res.text()) === readFileSync(join(localRepo, file), "utf8"), `evolve ${file} body unchanged`);
}
for (const file of NODESEEK_SCRIPTS) {
  const local = readFileSync(join(nodeseekRepo, file), "utf8");
  const ver = headerVersion(local);
  seen.length = 0;
  const res = await call("/nodeseek/" + file, { fetchImpl: routedFetch });
  const body = await res.text();
  assert(res.status === 200, `/nodeseek/${file} 200 (got ${res.status})`);
  assert(seen[0] === `https://raw.githubusercontent.com/FengBujue0104/nodeseek-scripts/main/${file}`, `/nodeseek/${file} upstream URL`);
  assert((res.headers.get("Content-Type") || "").startsWith("text/javascript"), `/nodeseek/${file} Content-Type`);
  assert(body === local, `/nodeseek/${file} body matches`);
  const meta = await call("/nodeseek/" + file.replace(/\.user\.js$/, ".meta.js"), { fetchImpl: routedFetch });
  const metaBody = await meta.text();
  assert(meta.status === 200 && headerVersion(metaBody) === ver, `/nodeseek/ meta ${file} @version ${ver}`);
  assert(metaBody === extractMeta(local), `/nodeseek/ meta ${file} header only`);
  assert(metaBody.includes(`https://scripts.fengbujue.com/nodeseek/${file}`), `${file} @downloadURL points to /nodeseek/`);
  const cross = await call("/" + file, { fetchImpl: routedFetch });
  assert(cross.status === 404, `/${file} without prefix 404`);
}
for (const file of SCRIPTS) {
  const r = await call("/nodeseek/" + file, { fetchImpl: routedFetch });
  assert(r.status === 404, `/nodeseek/${file} (evolve name under prefix) 404`);
}
for (const bad of ["/nodeseek/x/nodeseek-hotlist.user.js", "/nodeseek/%2e%2e%2fnodeseek-hotlist.user.js", "/nodeseek/%E0%A4%A.user.js"]) {
  const r = await call(bad, { fetchImpl: routedFetch });
  assert(r.status === 404, `bad path ${bad} 404 (got ${r.status})`);
}
const nsIdx = await call("/nodeseek/", { fetchImpl: routedFetch });
const nsIdxBody = await nsIdx.text();
assert(nsIdx.status === 200 && nsIdxBody.includes("/nodeseek/nodeseek-pro-max.user.js"), "/nodeseek/ index lists scripts");
assert(!idxBody.includes("nodeseek"), "root index unchanged (no nodeseek entries)");

// Stub fetch serving all three repos plus the saved third-party headers.
const allFetch = async (url) => {
  const u = String(url);
  const tp = {
    "https://raw.githubusercontent.com/the1812/Bilibili-Evolved/preview/dist/bilibili-evolved.preview.user.js": "tp1.js",
    "https://www.dadiyouhui02.cn/tampermonkey/baiduga.user.js": "tp2.js",
  };
  const tpDir = "/workspace/scripts-index/t42";
  if (tp[u]) return new Response(readFileSync(join(tpDir, tp[u]), "utf8"), { status: 200 });
  for (const t of THIRD_PARTY) if (u === t.headerUrl) {
    const res = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" } });
    return res;
  }
  const repos = [
    ["https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/", localRepo],
    ["https://raw.githubusercontent.com/FengBujue0104/nodeseek-scripts/main/", nodeseekRepo],
    ["https://raw.githubusercontent.com/FengBujue0104/userscripts/main/", process.env.MISC_DIR || "/workspace/userscripts-repo"],
  ];
  for (const [pre, dir] of repos) {
    if (u.startsWith(pre)) {
      const file = u.slice(pre.length);
      if (!file.includes("/") && existsSync(join(dir, file))) return new Response(readFileSync(join(dir, file), "utf8"), { status: 200 });
    }
  }
  return new Response("missing", { status: 404 });
};

console.log("\n== unit: HTML index: static list without page-side update checker ==");
{
  const htmlReq = new Request("https://scripts.fengbujue.com/", { headers: { Accept: "text/html" } });
  const htmlRes = await handleRequest(htmlReq, env, { fetchImpl: allFetch });
  const html = await htmlRes.text();
  assert(htmlRes.status === 200 && (htmlRes.headers.get("Content-Type") || "").startsWith("text/html"), "HTML index 200 text/html");
  for (const gone of ['id="check-all"', 'data-check="all"', "检查全部更新", "检查本类更新", "data-cat-check", "data-cat-status", 'class="update-checker', 'class="check-button', "card-state-slot", "check-explanation"]) {
    assert(!html.includes(gone), "HTML index has no page-side update checker: " + gone);
  }
  const cards = [...html.matchAll(/<article id="[^"]*" class="script-card reveal" data-script="" data-cat="([^"]+)" data-name="[^"]*" data-path="([^"]+)" data-meta="([^"]+)" data-version="([^"]*)"/g)];
  assert(cards.length === SCRIPTS.length + NODESEEK_SCRIPTS.length + MISC_SCRIPTS.length + THIRD_PARTY.length, `every card carries data attributes (${cards.length})`);
  for (const [, cat, path, meta, ver] of cards) {
    if (cat !== "thirdparty") assert(meta === path.replace(/\.user\.js$/, ".meta.js"), `card ${path} meta path ${meta}`);
    else assert(meta.startsWith("/third-party/") && path.startsWith("https://"), `third-party card ${path} uses worker header endpoint ${meta}`);
    const mres = await handleRequest(new Request("https://scripts.fengbujue.com" + meta), env, { fetchImpl: allFetch });
    assert(mres.status === 200 && headerVersion(await mres.text()) === ver, `card ${path} data-version ${ver} matches served .meta.js`);
  }
  const js = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || "";
  assert(js.length > 0, "inline reveal/scroll script present");
  try { new Function(js); assert(true, "inline page script parses"); } catch (e) { assert(false, "inline page script parses: " + e.message); }
  assert(!js.includes("fetch(") && !js.includes("check-button"), "inline script no longer reads .meta.js or handles check buttons");
  const txt = await call("/", { fetchImpl: allFetch });
  assert(!(await txt.text()).includes("check-all"), "plain-text index unchanged (no button markup)");
}


console.log("\n== unit: /misc/ prefix (third repo) + third-party headers + categories ==");
{
  const miscRepo = process.env.MISC_DIR || "/workspace/userscripts-repo";
  const tpDir = "/workspace/scripts-index/t42";
  const tpFiles = {
    "https://raw.githubusercontent.com/the1812/Bilibili-Evolved/preview/dist/bilibili-evolved.preview.user.js": "tp1.js",
    "https://www.dadiyouhui02.cn/tampermonkey/baiduga.user.js": "tp2.js",
    "https://update.greasyfork.org/scripts/499657/%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E7%B2%BE%E7%AE%80%7C%E8%B5%B7%E7%82%B9%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%95%AA%E8%8C%84%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%AC%94%E8%B6%A3%E9%98%81%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85.meta.js": "tp4.js",
    "https://update.greasyfork.org/scripts/419081/%E7%9F%A5%E4%B9%8E%E5%A2%9E%E5%BC%BA.meta.js": "tp6.js",
  };
  const seen2 = [];
  const f3 = async (url, init) => {
    const u = String(url);
    seen2.push({ u, ua: init && init.headers && init.headers["User-Agent"] });
    if (tpFiles[u] && existsSync(join(tpDir, tpFiles[u]))) return new Response(readFileSync(join(tpDir, tpFiles[u]), "utf8"), { status: 200 });
    const repos = [
      ["https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/", localRepo],
      ["https://raw.githubusercontent.com/FengBujue0104/nodeseek-scripts/main/", nodeseekRepo],
      ["https://raw.githubusercontent.com/FengBujue0104/userscripts/main/", miscRepo],
    ];
    for (const [pre, dir] of repos) {
      if (u.startsWith(pre)) {
        const file = u.slice(pre.length);
        if (!file.includes("/") && existsSync(join(dir, file))) return new Response(readFileSync(join(dir, file), "utf8"), { status: 200 });
      }
    }
    return new Response("missing", { status: 404 });
  };
  const c = (path, method = "GET") => handleRequest(new Request("https://scripts.fengbujue.com" + path, { method }), env, { fetchImpl: f3 });

  for (const file of MISC_SCRIPTS) {
    const local = readFileSync(join(miscRepo, file), "utf8");
    const ver = headerVersion(local);
    seen2.length = 0;
    const res = await c("/misc/" + file);
    assert(res.status === 200, "/misc/" + file + " 200 (got " + res.status + ")");
    assert(seen2[0] && seen2[0].u === "https://raw.githubusercontent.com/FengBujue0104/userscripts/main/" + file, "/misc/" + file + " upstream is userscripts repo");
    assert((res.headers.get("Content-Type") || "").startsWith("text/javascript"), "/misc/" + file + " Content-Type");
    assert((await res.text()) === local, "/misc/" + file + " body matches");
    const meta = await c("/misc/" + file.replace(/\.user\.js$/, ".meta.js"));
    const metaBody = await meta.text();
    assert(meta.status === 200 && metaBody === extractMeta(local) && headerVersion(metaBody) === ver, "/misc/ meta " + file + " header only, @version " + ver);
    assert(metaBody.includes("https://scripts.fengbujue.com/misc/" + file), file + " @downloadURL points to /misc/");
    assert((await c("/" + file)).status === 404, "/" + file + " without prefix 404");
    assert((await c("/nodeseek/" + file)).status === 404, "/nodeseek/" + file + " 404");
  }
  for (const file of [...SCRIPTS, ...NODESEEK_SCRIPTS]) assert((await c("/misc/" + file)).status === 404, "/misc/" + file + " 404");
  for (const bad of ["/misc/x/zhihu-moyu.user.js", "/misc/%2e%2e%2fzhihu-moyu.user.js"]) assert((await c(bad)).status === 404, "bad path " + bad + " 404");
  const mi = await c("/misc/");
  assert(mi.status === 200 && (await mi.text()).includes("/misc/zhihu-moyu.user.js"), "/misc/ index lists zhihu-moyu");

  for (const tp of THIRD_PARTY) {
    seen2.length = 0;
    const res = await c("/third-party/" + tp.id + ".meta.js");
    const body = await res.text();
    assert(res.status === 200, "/third-party/" + tp.id + ".meta.js 200 (got " + res.status + ")");
    assert(seen2.length === 1 && seen2[0].u === tp.headerUrl, tp.id + " fetched from whitelisted original URL" + (tp.headerUrl.endsWith(".meta.js") ? " (.meta.js)" : ""));
    assert(seen2[0] && /Mozilla/.test(seen2[0].ua || ""), tp.id + " fetched with browser User-Agent");
    assert((res.headers.get("Content-Type") || "").startsWith("text/javascript"), tp.id + " Content-Type");
    assert(/max-age=(60|120|180|300)\b/.test(res.headers.get("Cache-Control") || "") && !/no-store/.test(res.headers.get("Cache-Control") || ""), tp.id + " short cache (" + res.headers.get("Cache-Control") + ")");
    assert(body.startsWith("// ==UserScript==") && body.trimEnd().endsWith("// ==/UserScript=="), tp.id + " header block only");
    assert(!!headerVersion(body), tp.id + " header has @version " + headerVersion(body));
    const head = await c("/third-party/" + tp.id + ".meta.js", "HEAD");
    assert(head.status === 200 && (await head.text()) === "", "HEAD third-party " + tp.id);
    assert((await c("/third-party/" + tp.id + ".user.js")).status === 404, "/third-party/" + tp.id + ".user.js not rehosted (404)");
  }
  for (const bad of ["/third-party/", "/third-party/other.meta.js", "/third-party/baiduga.meta.js/x", "/third-party/https:%2F%2Fexample.com%2Fa.meta.js"]) {
    assert((await c(bad)).status === 404, "non-whitelisted " + bad + " 404");
  }

  const txt = await (await c("/?format=txt")).text();
  assert(txt.includes("/misc/zhihu-moyu.user.js") && txt.includes("/misc/zhihu-moyu.meta.js"), "plain-text index lists /misc/zhihu-moyu");
  for (const tp of THIRD_PARTY) assert(txt.includes(tp.installUrl) && txt.includes("/third-party/" + tp.id + ".meta.js"), "plain-text index lists third-party " + tp.id);

  const html = await (await handleRequest(new Request("https://scripts.fengbujue.com/", { headers: { Accept: "text/html" } }), env, { fetchImpl: f3 })).text();
  const total = SCRIPTS.length + NODESEEK_SCRIPTS.length + MISC_SCRIPTS.length + THIRD_PARTY.length;
  const cards = [...html.matchAll(/<article id="[^"]*" class="script-card reveal" data-script="" data-cat="([^"]+)" data-name="([^"]*)" data-path="([^"]+)" data-meta="([^"]+)" data-version="([^"]*)"/g)];
  assert(cards.length === total, "HTML lists all " + total + " scripts (" + cards.length + ")");
  const byCat = {};
  for (const m of cards) byCat[m[1]] = (byCat[m[1]] || 0) + 1;
  assert(byCat.evolve === 4 && byCat.nodeseek === 3 && byCat.misc === MISC_SCRIPTS.length && byCat.thirdparty === 4, "cards per category " + JSON.stringify(byCat));
  assert(html.includes('id="misc"') && html.includes("其他脚本") && html.includes('id="thirdparty"') && html.includes("第三方脚本"), "HTML has 知乎 / 其他 and 第三方脚本 sections");
  const tpCards = cards.filter((m) => m[1] === "thirdparty");
  for (const m of tpCards) {
    const tp = THIRD_PARTY.find((x) => x.installUrl === m[3].replace(/&amp;/g, "&"));
    assert(!!tp, "third-party card install link is original URL: " + m[2]);
    assert(tp && m[4] === "/third-party/" + tp.id + ".meta.js", "third-party card " + m[2] + " checks via worker endpoint");
  }
  assert(html.includes('data-name="知乎增强"'), "localized @name:zh-CN used for 知乎增强");
  for (const m of cards) {
    const metaRes = await c(m[4]);
    assert(metaRes.status === 200 && headerVersion(await metaRes.text()) === m[5], "card " + m[2] + " data-version " + m[5] + " matches " + m[4]);
  }
  assert(!html.includes('id="check-all"') && !html.includes('data-check='), "no global check button on HTML index");
  for (const cat of ["evolve", "nodeseek", "misc", "thirdparty"]) {
    assert(!html.includes('data-cat-check="' + cat + '"'), "category " + cat + " has no check button");
  }
  const js = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || "";
  try { new Function(js); assert(true, "inline page script parses (with categories)"); } catch (e) { assert(false, "inline page script parses: " + e.message); }
  assert(!js.includes("fetch("), "inline page script does not call fetch");
}

if (process.env.LIVE === "1") {
  console.log("\n== live: worker fetch of raw.githubusercontent.com ==");
  for (const file of SCRIPTS) {
    const res = await call("/" + file);
    const body = await res.text();
    const ver = headerVersion(body);
    assert(res.status === 200, `live ${file} status 200 (got ${res.status})`);
    assert(
      (res.headers.get("Content-Type") || "").startsWith("text/javascript"),
      `live ${file} Content-Type`,
    );
    assert(!!ver, `live ${file} has @version (${ver})`);
    const meta = await call("/" + file.replace(/\.user\.js$/, ".meta.js"));
    const metaBody = await meta.text();
    assert(meta.status === 200, `live meta ${file} 200`);
    assert(headerVersion(metaBody) === ver, `live meta @version matches ${ver}`);
  }
  for (const file of NODESEEK_SCRIPTS) {
    const res = await call("/nodeseek/" + file);
    const body = await res.text();
    const ver = headerVersion(body);
    assert(res.status === 200 && !!ver, `live /nodeseek/${file} 200 (${ver})`);
    const meta = await call("/nodeseek/" + file.replace(/\.user\.js$/, ".meta.js"));
    assert(headerVersion(await meta.text()) === ver, `live /nodeseek/ meta ${file} @version ${ver}`);
  }
}

if (process.env.BASE_URL) {
  const base = process.env.BASE_URL.replace(/\/$/, "");
  console.log(`\n== wrangler dev: ${base} ==`);
  for (const file of SCRIPTS) {
    const res = await fetch(base + "/" + file, {
      headers: { "User-Agent": "evolve-scripts-local-test/1.0" },
    });
    const body = await res.text();
    const ver = headerVersion(body);
    const localVer = headerVersion(readFileSync(join(localRepo, file), "utf8"));
    assert(res.status === 200, `dev ${file} status 200 (got ${res.status})`);
    assert(
      (res.headers.get("Content-Type") || "").startsWith("text/javascript"),
      `dev ${file} Content-Type (${res.headers.get("Content-Type")})`,
    );
    assert(ver === localVer, `dev ${file} @version ${ver} == local ${localVer}`);

    const metaRes = await fetch(base + "/" + file.replace(/\.user\.js$/, ".meta.js"), {
      headers: { "User-Agent": "evolve-scripts-local-test/1.0" },
    });
    const metaBody = await metaRes.text();
    assert(metaRes.status === 200, `dev meta ${file} 200`);
    assert(
      (metaRes.headers.get("Content-Type") || "").startsWith("text/javascript"),
      `dev meta Content-Type`,
    );
    assert(headerVersion(metaBody) === localVer, `dev meta @version ${localVer}`);
  }
  for (const file of NODESEEK_SCRIPTS) {
    const localVer = headerVersion(readFileSync(join(nodeseekRepo, file), "utf8"));
    for (const name of [file, file.replace(/\.user\.js$/, ".meta.js")]) {
      const res = await fetch(base + "/nodeseek/" + name, { headers: { "User-Agent": "evolve-scripts-local-test/1.0" } });
      const body = await res.text();
      assert(res.status === 200, `dev /nodeseek/${name} 200 (got ${res.status})`);
      assert((res.headers.get("Content-Type") || "").startsWith("text/javascript"), `dev /nodeseek/${name} Content-Type (${res.headers.get("Content-Type")})`);
      assert(headerVersion(body) === localVer, `dev /nodeseek/${name} @version ${headerVersion(body)} == local ${localVer}`);
    }
  }
}

console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
