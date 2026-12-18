#!/usr/bin/env node
/* 网站深度自检：DOM 替身真跑 assets/app.js + assets/cooking.js，
   期望值由 data/*.json 独立重算，不复用前端逻辑。
   用法：node scripts/test_site.js   （退出码 0=全过） */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const furnitureJ = JSON.parse(read("data/furniture.json"));
const materialsJ = JSON.parse(read("data/materials.json"));
const recipesJ = JSON.parse(read("data/recipes.json"));
const ingredientsJ = JSON.parse(read("data/ingredients.json"));

let passed = 0, failed = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push(name + (detail ? " :: " + detail : "")); }
}
function eq(name, got, want) {
  check(name, JSON.stringify(got) === JSON.stringify(want),
    "got=" + JSON.stringify(got) + " want=" + JSON.stringify(want));
}

/* ---------------- DOM 替身 ---------------- */
class El {
  constructor(id, opts) {
    opts = opts || {};
    this.id = id; this.tagName = (opts.tag || "DIV").toUpperCase();
    this.isSelect = !!opts.select;
    this.optionValues = opts.options ? opts.options.slice() : [];
    this._value = opts.value != null ? String(opts.value) : "";
    this.checked = !!opts.checked; this.hidden = !!opts.hidden;
    this.textContent = ""; this.innerHTML = ""; this.children = [];
    this.listeners = {}; this.attrs = opts.attrs || {};
    this._classes = new Set(opts.classes || []);
    const self = this;
    this.classList = {
      add: (c) => self._classes.add(c),
      remove: (c) => self._classes.delete(c),
      contains: (c) => self._classes.has(c),
      toggle: (c, force) => { if (force == null) force = !self._classes.has(c);
        force ? self._classes.add(c) : self._classes.delete(c); }
    };
  }
  get value() { return this._value; }
  set value(v) { // 模拟浏览器 select：赋不存在的 option 值 -> ""
    v = String(v);
    if (this.isSelect && this.optionValues.indexOf(v) < 0) v = "";
    this._value = v;
  }
  appendChild(child) {
    this.children.push(child);
    if (this.isSelect && child.value != null) this.optionValues.push(String(child.value));
    return child;
  }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  dispatch(type, event) {
    event = event || {};
    if (!event.target) event.target = this;
    if (!event.preventDefault) event.preventDefault = () => {};
    (this.listeners[type] || []).slice().forEach((fn) => fn(event));
  }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  querySelectorAll(sel) {
    if (sel === "button") return this._buttons || [];
    return [];
  }
}

function makeDOM() {
  const els = {};
  const def = (id, opts) => { els[id] = new El(id, opts); return els[id]; };
  def("stats"); def("sub"); def("langToggle", { tag: "button" });
  def("tabFurniture", { tag: "button", classes: ["active"] });
  def("tabCooking", { tag: "button" });
  // 家具
  def("furnitureControls"); def("furnitureMain");
  def("q", { tag: "input" });
  def("category", { tag: "select", select: true, options: [""] });
  def("sort", { tag: "select", select: true, options: ["rate", "diff", "perUnit", "cost", "sell"], value: "rate" });
  def("dir", { tag: "button" });
  def("onlyNormal", { tag: "input", checked: true });
  def("onlyCalc", { tag: "input", checked: true });
  def("showSources", { tag: "input" });
  def("matMode", { tag: "select", select: true, options: ["only", "includeAll", "includeAny", "exclude"], value: "only" });
  def("matInput", { tag: "input" }); def("matList"); def("matAdd", { tag: "button" });
  def("matChips"); def("matMsg");
  def("count"); def("tbody"); def("note"); def("invHead", { hidden: true }); def("srcHead", { hidden: true });
  def("invBox"); def("invMat", { tag: "input" }); def("invQty", { tag: "input", value: "50" });
  def("invAdd", { tag: "button" }); def("onlyCraftable", { tag: "input" }); def("invClear", { tag: "button" });
  def("invChips"); def("invMsg");
  def("matLookupDialog"); def("matLookupTitle"); def("matLookupMeta"); def("matLookupBody");
  const presets = def("presets");
  presets._buttons = ["all", "only:碎木", "only:寒松木", "tag:木材", "single", "tag:矿石", "tag:花卉", "tag:昆虫"]
    .map((p, i) => new El("preset" + i, { tag: "button", attrs: { "data-preset": p },
      classes: i === 0 ? ["active"] : [] }));
  // 料理
  def("cookingControls", { hidden: true }); def("cookingMain", { hidden: true });
  def("cq", { tag: "input" });
  def("ctool", { tag: "select", select: true, options: [""] });
  def("cprof", { tag: "select", select: true, options: ["100", "110", "115", "120"], value: "115" });
  def("csort", { tag: "select", select: true,
    options: ["diff", "rate", "star", "strength", "perDough", "cost"], value: "diff" });
  def("cdir", { tag: "button" });
  def("cstarReward", { tag: "input", value: "150" });
  def("cstarFee", { tag: "input", value: "10" });
  def("cbioStar", { tag: "select", select: true, options: ["1", "1.1", "1.3"], value: "1" });
  def("ccropMult", { tag: "select", select: true, options: ["1", "0.5", "0.8", "1.5", "2"], value: "1" });
  def("conlyNormal", { tag: "input", checked: true });
  def("cmatMode", { tag: "select", select: true,
    options: ["includeAll", "includeAny", "exclude", "only"], value: "includeAll" });
  def("cmatInput", { tag: "input" }); def("cmatList"); def("cmatAdd", { tag: "button" });
  def("cmatChips"); def("cmatMsg");
  const cpresets = def("cpresets");
  cpresets._buttons = ["all", "tag:鱼", "tag:海鲜", "noshop", "tag:水果", "single"]
    .map((p, i) => new El("cpreset" + i, { tag: "button", attrs: { "data-cpreset": p },
      classes: i === 0 ? ["active"] : [] }));
  def("ccount"); def("ctbody"); def("cnote"); def("cPolicyNote"); def("footerText");
  return els;
}

/* 加载页面：search 为初始 URL 查询串；mutateData 可注入改过的数据（XSS 测试） */
function loadPage(search, mutateData, hostname) {
  const els = makeDOM();
  const location = { search: search || "", pathname: "/index.html", hostname: hostname || "" };
  const store = {};
  const sandbox = {
    console, URLSearchParams,
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    },
    document: {
      documentElement: { lang: "zh-CN" },
      getElementById: (id) => els[id] || null,
      createElement: (tag) => new El("", { tag }),
      querySelector: () => null,
      querySelectorAll: () => [],
      title: ""
    },
    location,
    history: { replaceState: (s, t, url) => {
      if (url == null) return;
      const i = url.indexOf("?");
      location.search = i >= 0 ? url.slice(i) : "";
      if (i > 0) location.pathname = url.slice(0, i);
      else if (i < 0) location.pathname = url;
    } }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  if (mutateData) {
    sandbox.PP_DATA = mutateData.PP_DATA; sandbox.PP_COOKING = mutateData.PP_COOKING;
  } else {
    vm.runInContext(read("data/data.js"), sandbox);
  }
  vm.runInContext(read("assets/i18n.js"), sandbox);
  vm.runInContext(read("assets/app.js"), sandbox);
  vm.runInContext(read("assets/cooking.js"), sandbox);
  return { els, location, sandbox,
    params: () => new URLSearchParams(location.search) };
}

/* ---------------- 解析渲染结果 ---------------- */
function stripTags(html) {
  return html.replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}
function parseRows(tbodyHTML) {
  if (!tbodyHTML || tbodyHTML.indexOf('class="empty"') >= 0) return [];
  return tbodyHTML.split("<tr>").slice(1).map((chunk) => {
    const cells = [];
    const re = /<td[^>]*>([\s\S]*?)<\/td>/g; let m;
    while ((m = re.exec(chunk))) cells.push({ html: m[1], text: stripTags(m[1]) });
    return cells;
  });
}
const fRows = (p) => parseRows(p.els.tbody.innerHTML);
const cRows = (p) => parseRows(p.els.ctbody.innerHTML);
const fNames = (p) => fRows(p).map((r) => r[1].text.split(" （")[0]);
const cNames = (p) => cRows(p).map((r) => r[1].text.split(" ")[0]);
const num = (s) => (s === "—" || s === "" ? null : parseFloat(s.replace("%", "")));
function isMonotonic(vals, desc) {
  let prev = null;
  for (const v of vals) {
    if (v == null) continue;
    if (prev != null && (desc ? v > prev + 1e-9 : v < prev - 1e-9)) return false;
    prev = v;
  }
  return true;
}
function nullsLast(vals) {
  let seenNull = false;
  for (const v of vals) { if (v == null) seenNull = true; else if (seenNull) return false; }
  return true;
}

/* ---------------- 独立期望值（由 JSON 重算） ---------------- */
const matById = {}, matByName = {};
materialsJ.materials.forEach((m) => { matById[m.id] = m; matByName[m.name_zh] = m; });
const F = furnitureJ.furniture.map((f) => {
  let cost = 0, calc = f.sell_price != null && f.materials.length > 0, qty = 0;
  f.materials.forEach((mm) => {
    qty += mm.qty;
    const mat = matById[mm.material_id] || matByName[mm.name];
    if (!mat || mat.sell_price == null) calc = false; else cost += mat.sell_price * mm.qty;
  });
  return { f, cost: calc ? cost : null, diff: calc ? f.sell_price - cost : null,
    rate: calc && cost > 0 ? (f.sell_price - cost) / cost : null,
    qty, names: f.materials.map((m) => m.name) };
});
const fDefault = F.filter((r) => r.f.availability === "normal" && r.rate != null);
const SHOP = { "肉": 1, "蛋": 1, "奶": 1 };
const R = recipesJ.recipes.map((r) => ({ r,
  combo: (r.cheapest_combo || []).map((c) => c.name),
  hasShop: (r.cheapest_combo || []).some((c) => SHOP[c.name]) ||
    (r.slots || []).some((s) => SHOP[s]) }));
const rDefault = R.filter((x) => x.r.kind === "normal");
const recipeByName = {}; recipesJ.recipes.forEach((r) => { recipeByName[r.name_zh] = r; });

function clickPreset(p, preset) {
  const btn = p.els.presets._buttons.find((b) => b.getAttribute("data-preset") === preset);
  p.els.presets.dispatch("click", { target: btn });
}
function clickCPreset(p, preset) {
  const btn = p.els.cpresets._buttons.find((b) => b.getAttribute("data-cpreset") === preset);
  p.els.cpresets.dispatch("click", { target: btn });
}
function setVal(p, id, v, type) { p.els[id].value = v; p.els[id].dispatch(type || "input"); }
function addMat(p, name) { p.els.matInput.value = name; p.els.matAdd.dispatch("click"); }
function addCMat(p, name) { p.els.cmatInput.value = name; p.els.cmatAdd.dispatch("click"); }
const chipCount = (html) => (html.match(/class="chip"/g) || []).length;

/* ================= 数据一致性 ================= */
(function dataConsistency() {
  const sandbox = { window: null }; sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("data/data.js"), sandbox);
  try { // vm 跨 realm 对象原型不同，用 JSON 串比较内容
    assert.strictEqual(JSON.stringify(sandbox.PP_DATA.furniture), JSON.stringify(furnitureJ.furniture));
    assert.strictEqual(JSON.stringify(sandbox.PP_DATA.materials), JSON.stringify(materialsJ.materials));
    assert.strictEqual(JSON.stringify(sandbox.PP_DATA.meta), JSON.stringify(furnitureJ.meta));
    check("data.js 家具/材料/meta 与 JSON 一致", true);
  } catch (e) { check("data.js 家具/材料/meta 与 JSON 一致", false, e.message.slice(0, 200)); }
  try {
    assert.strictEqual(JSON.stringify(sandbox.PP_COOKING.recipes), JSON.stringify(recipesJ.recipes));
    assert.strictEqual(JSON.stringify(sandbox.PP_COOKING.ingredients), JSON.stringify(ingredientsJ.ingredients));
    assert.strictEqual(JSON.stringify(sandbox.PP_COOKING.meta), JSON.stringify(recipesJ.meta));
    check("data.js 料理/食材/meta 与 JSON 一致", true);
  } catch (e) { check("data.js 料理/食材/meta 与 JSON 一致", false, e.message.slice(0, 200)); }

  // preview 内嵌新鲜度：按 build_preview.py 逻辑重构并逐字比较
  let html = read("index.html");
  html = html.replace(/<link rel="stylesheet" href="assets\/style\.css(?:\?[^"]*)?">/,
    () => "<style>\n" + read("assets/style.css") + "\n</style>");
  for (const src of ["data/data.js", "assets/i18n.js", "assets/app.js", "assets/cooking.js"]) {
    const escSrc = src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    html = html.replace(new RegExp(`<script src="${escSrc}(?:\\?[^"]*)?"><\\/script>`),
      () => "<script>\n" + read(src) + "\n</script>");
  }
  check("preview-standalone 内嵌最新代码与数据", html === read("preview-standalone.html"),
    "不一致，重跑 scripts/build_preview.py");
  for (const src of ["data/data.js", "assets/i18n.js", "assets/app.js", "assets/cooking.js", "assets/style.css"]) {
    check(src + " 无 </script> 破坏内嵌", read(src).indexOf("</script") < 0);
  }
  // index 引用的 id 在 JS 里都有、JS 引用的 id 在 index 里都有
  const indexHTML = read("index.html");
  const jsIds = new Set();
  for (const src of ["assets/app.js", "assets/cooking.js"]) {
    for (const m of read(src).matchAll(/\$\("([A-Za-z]+)"\)/g)) jsIds.add(m[1]);
  }
  const missing = [...jsIds].filter((id) => indexHTML.indexOf(`id="${id}"`) < 0);
  eq("JS 引用的元素 id 在 index.html 都存在", missing, []);
  check("料理每道菜 slot_tags 非空且无未分类",
    recipesJ.recipes.every((r) => r.slot_tags.length &&
      !r.slot_tags.includes("未分类")));
  // CSS 静态检查
  const css = read("assets/style.css");
  check("CSS 有深色模式", /prefers-color-scheme:\s*dark/.test(css));
  check("CSS flex 子项可收缩防溢出", /min-width:\s*0/.test(css));
  check("CSS 有焦点样式", /:focus-visible/.test(css));
  check("CSS 未覆盖 hidden", /\[hidden\]\{display:none!important\}/.test(css) &&
    !/\.controls\s*\{[^}]*display\s*:/.test(css));
})();

/* ================= 家具 ================= */
(function furniture() {
  let p = loadPage("");
  eq("家具默认计数", fRows(p).length, fDefault.length);
  check("家具默认计数文案", p.els.count.textContent.indexOf(String(fDefault.length)) >= 0,
    p.els.count.textContent);
  const rates = fRows(p).map((r) => num(r[7].text));
  check("家具默认利润率降序", isMonotonic(rates, true));
  eq("家具榜首利润率300%", rates[0], 300);
  // 次级排序：利润率相同差价降序
  let secOk = true; const rows0 = fRows(p);
  for (let i = 1; i < rows0.length; i++) {
    if (num(rows0[i][7].text) === num(rows0[i - 1][7].text) &&
        num(rows0[i][6].text) > num(rows0[i - 1][6].text)) secOk = false;
  }
  check("家具同利润率按差价降序", secOk);
  // 每行重算：材料价/差价/利润率与显示一致
  let recalcBad = [];
  for (const r of rows0) {
    const mats = r[3].text.split("、").map((s) => {
      const m = s.match(/^(.+)×(\d+)$/); return m && { name: m[1], qty: +m[2] };
    });
    if (mats.some((x) => !x)) { recalcBad.push(r[1].text); continue; }
    const cost = mats.reduce((s, x) => s + matByName[x.name].sell_price * x.qty, 0);
    if (cost !== num(r[4].text) || num(r[5].text) - cost !== num(r[6].text) ||
        Math.abs(num(r[7].text) - (num(r[6].text) / cost) * 100) > 0.011)
      recalcBad.push(r[1].text);
  }
  eq("家具默认榜逐行重算一致", recalcBad.slice(0, 5), []);

  // 只用碎木 / 只用寒松木
  p = loadPage(""); clickPreset(p, "only:碎木");
  const onlySuimu = fDefault.filter((r) => r.names.length &&
    r.names.every((n) => n === "碎木"));
  eq("只用碎木计数", fRows(p).length, onlySuimu.length);
  eq("只用碎木榜首", fNames(p)[0], "裁荷长凳");
  check("只用碎木每行材料只有碎木",
    fRows(p).every((r) => r[3].text.split("、").every((s) => s.indexOf("碎木×") === 0)));
  p = loadPage(""); clickPreset(p, "only:寒松木");
  eq("只用寒松木计数", fRows(p).length,
    fDefault.filter((r) => r.names.length && r.names.every((n) => n === "寒松木")).length);
  // 大类 / 单一材料
  for (const tag of ["木材", "矿石", "花卉", "昆虫"]) {
    p = loadPage(""); clickPreset(p, "tag:" + tag);
    const want = fDefault.filter((r) => r.f.materials.length &&
      r.f.materials.every((mm) => {
        const m = matById[mm.material_id] || matByName[mm.name];
        return m && (m.tags || []).indexOf(tag) >= 0;
      })).length;
    eq("只用" + tag + "类计数", fRows(p).length, want);
  }
  p = loadPage(""); clickPreset(p, "single");
  eq("单一材料配方计数", fRows(p).length,
    fDefault.filter((r) => new Set(r.names).size === 1).length);

  // 包含全部/任一/排除/多选只用
  p = loadPage(""); setVal(p, "matMode", "includeAll", "change");
  addMat(p, "碎木"); addMat(p, "寒松木");
  eq("包含全部 碎木+寒松木", fRows(p).length,
    fDefault.filter((r) => r.names.includes("碎木") && r.names.includes("寒松木")).length);
  setVal(p, "matMode", "includeAny", "change");
  eq("包含任一 碎木/寒松木", fRows(p).length,
    fDefault.filter((r) => r.names.includes("碎木") || r.names.includes("寒松木")).length);
  setVal(p, "matMode", "exclude", "change");
  eq("排除 碎木+寒松木", fRows(p).length,
    fDefault.filter((r) => !r.names.includes("碎木") && !r.names.includes("寒松木")).length);
  check("排除后无行含碎木", fRows(p).every((r) => r[3].text.indexOf("碎木") < 0));
  setVal(p, "matMode", "only", "change");
  eq("只用 碎木+寒松木 多选", fRows(p).length,
    fDefault.filter((r) => r.names.length &&
      r.names.every((n) => n === "碎木" || n === "寒松木")).length);

  // 分类 + 材料叠加
  p = loadPage(""); clickPreset(p, "only:碎木");
  const cat = fRows(p)[0][2].text.split(" ")[0];
  setVal(p, "category", cat, "change");
  eq("分类+只用碎木叠加", fRows(p).length,
    onlySuimu.filter((r) => r.f.category === cat).length);
  check("分类叠加每行分类一致", fRows(p).every((r) => r[2].text.indexOf(cat) === 0));

  // 搜索：别名 / 材料 / 套组外字段 / 标记词
  p = loadPage(""); setVal(p, "q", "手工圖桌");
  check("搜索家具别名命中", fNames(p).includes("手工图桌"), fNames(p).join(","));
  p = loadPage(""); setVal(p, "q", "碎木");
  eq("搜索材料名计数", fRows(p).length,
    fDefault.filter((r) => r.names.includes("碎木") ||
      r.f.name_zh.includes("碎木")).length);
  p = loadPage("?all=1"); setVal(p, "q", "活动限定");
  check("搜索标记词活动限定", fRows(p).length > 0 &&
    fRows(p).every((r) => r[9].text.indexOf("活动限定") >= 0), String(fRows(p).length));
  p = loadPage(""); setVal(p, "q", "不存在的东西xyz");
  eq("搜索无结果空状态", fRows(p).length, 0);
  check("空状态文案", p.els.tbody.innerHTML.indexOf("没有符合条件") >= 0);

  // 开关组合
  const combos = [
    ["默认 normal+calc", "", fDefault.length],
    ["关normal", "?all=1", F.filter((r) => r.rate != null).length],
    ["关calc", "?nocalc=1", F.filter((r) => r.f.availability === "normal").length],
    ["全关", "?all=1&nocalc=1", F.length]
  ];
  for (const [label, search, want] of combos) {
    p = loadPage(search);
    eq("家具开关 " + label, fRows(p).length, want);
  }
  // 缺价/缺配方不崩溃不误算
  p = loadPage("?all=1&nocalc=1");
  const byName = {}; fRows(p).forEach((r) => { byName[r[1].text.split(" （")[0]] = r; });
  check("无配方条目标记", byName["流理台"] && byName["流理台"][9].text.indexOf("无配方") >= 0 &&
    byName["流理台"][4].text === "—");
  check("无售价条目标记", byName["鹤顶粉蝶挂画"] &&
    byName["鹤顶粉蝶挂画"][9].text.indexOf("无售价") >= 0 &&
    byName["鹤顶粉蝶挂画"][7].text === "—");
  check("材料缺价条目标记", byName["苍蓝萤石台阶"] &&
    byName["苍蓝萤石台阶"][9].text.indexOf("缺价") >= 0 &&
    byName["苍蓝萤石台阶"][6].text === "—");
  check("全表无 NaN/undefined", p.els.tbody.innerHTML.indexOf("NaN") < 0 &&
    p.els.tbody.innerHTML.indexOf("undefined") < 0);

  // 五种排序单调性（降序 + 升序 + null 最后）
  const colOf = { rate: 7, diff: 6, cost: 4, sell: 5 };
  for (const key of ["rate", "diff", "perUnit", "cost", "sell"]) {
    p = loadPage("?all=1&nocalc=1"); setVal(p, "sort", key, "change");
    let vals;
    if (key === "perUnit") {
      vals = fRows(p).map((r) => {
        const qty = r[3].text.split("、").reduce((s, x) => {
          const m = x.match(/×(\d+)$/); return s + (m ? +m[1] : 0);
        }, 0);
        return num(r[6].text) == null || !qty ? null : num(r[6].text) / qty;
      });
    } else vals = fRows(p).map((r) => num(r[colOf[key]].text));
    check("家具排序 " + key + " 降序单调", isMonotonic(vals, true));
    check("家具排序 " + key + " null最后", nullsLast(vals));
    p.els.dir.dispatch("click");
    vals = key === "perUnit"
      ? fRows(p).map((r) => {
          const qty = r[3].text.split("、").reduce((s, x) => {
            const m = x.match(/×(\d+)$/); return s + (m ? +m[1] : 0);
          }, 0);
          return num(r[6].text) == null || !qty ? null : num(r[6].text) / qty;
        })
      : fRows(p).map((r) => num(r[colOf[key]].text));
    check("家具排序 " + key + " 升序单调", isMonotonic(vals, false));
    check("家具排序 " + key + " 升序null最后", nullsLast(vals));
  }

  // 来源对比
  p = loadPage("?all=1&nocalc=1&src=1");
  check("来源对比表头显示", p.els.srcHead.hidden === false);
  const srcRows = fRows(p);
  check("来源对比每行有列", srcRows.every((r) => r.length === 11));
  eq("单来源标记计数", srcRows.filter((r) => r[10].text.indexOf("单来源") >= 0).length,
    F.filter((r) => (r.f.provenance || []).length < 2).length);
  let srcBad = 0;
  srcRows.forEach((r, i) => {
    const f = F.find((x) => x.f.name_zh === r[1].text.split(" （")[0]);
    if (!f) return;
    const hasG = (f.f.provenance || []).some((x) => x.source.indexOf("GamesDB") >= 0);
    const hasM = (f.f.provenance || []).some((x) => x.source.indexOf("木木") >= 0);
    if (r[10].text.indexOf("GamesDB " + (hasG ? "✓" : "✗")) < 0 ||
        r[10].text.indexOf("木木 " + (hasM ? "✓" : "✗")) < 0) srcBad++;
  });
  check("来源对比✓✗与provenance一致(同名行除外近似)", srcBad <= 1, "bad=" + srcBad);
  p = loadPage("");
  check("来源对比默认隐藏", p.els.srcHead.hidden === true &&
    fRows(p).every((r) => r.length === 10));

  // chip：重复 / 别名归一 / 不存在材料
  p = loadPage(""); addMat(p, "碎木"); addMat(p, "碎木");
  eq("chip 重复添加只留一个", chipCount(p.els.matChips.innerHTML), 1);
  p = loadPage(""); addMat(p, "不存在的材料xyz");
  eq("不存在材料不生成chip", chipCount(p.els.matChips.innerHTML), 0);
  check("不存在材料有反馈", (p.els.matMsg.textContent || "").length > 0,
    "matMsg=" + p.els.matMsg.textContent);
  check("不存在材料不清空输入", p.els.matInput.value === "不存在的材料xyz");
  eq("不存在材料不改变结果", fRows(p).length, fDefault.length);
  // 材料别名归一（注入别名数据）
  const clone = JSON.parse(JSON.stringify({ PP_DATA: {
    meta: furnitureJ.meta, furniture: furnitureJ.furniture,
    materials: materialsJ.materials.map((m) =>
      m.name_zh === "碎木" ? Object.assign({}, m, { aliases: ["碎木头"] }) : m)
  }, PP_COOKING: { meta: recipesJ.meta, recipes: recipesJ.recipes,
    ingredients: ingredientsJ.ingredients } }));
  p = loadPage("", clone); addMat(p, "碎木头");
  check("材料别名归一到canonical chip",
    p.els.matChips.innerHTML.indexOf("碎木") >= 0 &&
    p.els.matChips.innerHTML.indexOf("碎木头") < 0, p.els.matChips.innerHTML);
  eq("材料别名筛选计数", fRows(p).length, onlySuimu.length);
  p = loadPage("", clone); setVal(p, "q", "碎木头");
  check("搜索材料别名命中用碎木的成品", fRows(p).length > 0 &&
    fRows(p).every((r) => r[3].text.indexOf("碎木×") >= 0), String(fRows(p).length));

  // preset active 与实际状态一致性：手动移除 chip 后不应仍高亮 preset
  p = loadPage(""); clickPreset(p, "only:碎木");
  p.els.matChips.dispatch("click",
    { target: { getAttribute: (k) => (k === "data-remove" ? "碎木" : null) } });
  check("移除chip后preset回到不限高亮",
    p.els.presets._buttons.some((b) => b.getAttribute("data-preset") === "all" &&
      b.classList.contains("active")));
  eq("移除chip后恢复默认计数", fRows(p).length, fDefault.length);
})();

/* ================= 料理 ================= */
(function cooking() {
  let p = loadPage("?tab=cooking");
  eq("料理默认计数132", cRows(p).length, rDefault.length);
  check("料理默认全已核验", cRows(p).every((r) => r[11].text.indexOf("已核验") >= 0));
  check("料理默认直卖利润降序",
    isMonotonic(cRows(p).map((r) => num(r[6].text)), true));
  // 逐行重算（熟练115）：售价 half-up、利润、星订单
  let bad = [];
  for (const r of cRows(p)) {
    const rec = recipeByName[r[1].text.split(" ")[0]];
    const sell = Math.floor((rec.price_beginner * 115 + 50) / 100);
    if (sell !== num(r[5].text) || rec.combo_opportunity_cost !== num(r[4].text) ||
        sell - rec.combo_opportunity_cost !== num(r[6].text) ||
        160 - rec.combo_opportunity_cost !== num(r[7].text)) bad.push(rec.name_zh);
  }
  eq("料理默认榜逐行重算一致", bad.slice(0, 5), []);
  // 含商店食材警告计数
  eq("含商店食材警告计数",
    cRows(p).filter((r) => r[11].text.indexOf("含商店食材") >= 0).length,
    rDefault.filter((x) => x.hasShop).length);

  // 预设
  const catTags = (x) => (x.r.slot_tags || []).filter((t) => t !== "金色食材");
  const tagWant = (tag) => rDefault.filter((x) => catTags(x).length &&
    catTags(x).every((t) => t === tag || t === "紫色" + tag)).length;
  for (const tag of ["鱼", "海鲜", "水果"]) {
    p = loadPage("?tab=cooking"); clickCPreset(p, "tag:" + tag);
    eq("只用" + tag + "槽计数", cRows(p).length, tagWant(tag));
  }
  p = loadPage("?tab=cooking"); clickCPreset(p, "tag:水果");
  check("只用水果槽含金色水果菜不含玉米菜",
    cNames(p).includes("梦幻甜瓜莓梦汁") && cNames(p).includes("梦幻百香溢满杯") &&
    !cNames(p).includes("果味爆米花"), cNames(p).join(","));
  p = loadPage("?tab=cooking"); addCMat(p, "蔬菜");
  check("包含蔬菜含黄瓜槽菜", cNames(p).includes("田园蔬荟披萨"));
  p = loadPage("?tab=cooking"); clickCPreset(p, "noshop");
  eq("不用商店食材计数", cRows(p).length, rDefault.filter((x) => !x.hasShop).length);
  check("不用商店食材无警告", cRows(p).every((r) => r[11].text.indexOf("含商店食材") < 0));
  p = loadPage("?tab=cooking"); clickCPreset(p, "single");
  eq("单一品类计数", cRows(p).length, rDefault.filter((x) => {
    const u = new Set(catTags(x).map((t) => t.replace("紫色", "")));
    return u.size === 1 && !u.has("任意食材");
  }).length);
  check("单一品类不误纳任意/多品类菜",
    !cNames(p).includes("卡拉红汁炖肉") && !cNames(p).includes("果味爆米花") &&
    !cNames(p).includes("梦幻什锦砂锅"));
  check("单一品类含全水果梦幻菜",
    cNames(p).includes("梦幻甜瓜莓梦汁") && cNames(p).includes("梦幻百香溢满杯"));

  // 厨具
  for (const tool of ["煮锅", "烤箱", "榨汁机"]) {
    p = loadPage("?tab=cooking"); setVal(p, "ctool", tool, "change");
    eq("厨具 " + tool + " 计数", cRows(p).length,
      rDefault.filter((x) => x.r.tool === tool).length);
  }

  // 四档熟练度逐行售价 + 入门不增值
  for (const mult of [100, 110, 115, 120]) {
    p = loadPage("?tab=cooking&cprof=" + mult);
    let badN = 0;
    for (const r of cRows(p)) {
      const rec = recipeByName[r[1].text.split(" ")[0]];
      if (Math.floor((rec.price_beginner * mult + 50) / 100) !== num(r[5].text)) badN++;
    }
    eq("熟练度×" + mult / 100 + " 售价重算", badN, 0);
  }
  p = loadPage("?tab=cooking&cprof=100");
  check("入门档直卖利润最高<=0",
    Math.max(...cRows(p).map((r) => num(r[6].text))) <= 0);

  // 星订单边界
  const starCase = (reward, fee) => {
    const pp = loadPage("?tab=cooking");
    setVal(pp, "cstarReward", reward); setVal(pp, "cstarFee", fee);
    return pp;
  };
  p = starCase("0", "0");
  check("星订单0+0 利润=-食材价", cRows(p).every((r) => num(r[7].text) === -num(r[4].text)));
  p = starCase("-50", "10");
  check("星订单负報酬按0计", cRows(p).every((r) => num(r[7].text) === 10 - num(r[4].text)),
    p.els.ccount.textContent);
  check("星订单负報酬文案无负总额", p.els.ccount.textContent.indexOf("-40") < 0,
    p.els.ccount.textContent);
  p = starCase("", "");
  check("星订单空输入按0计不NaN", p.els.ctbody.innerHTML.indexOf("NaN") < 0 &&
    cRows(p).every((r) => num(r[7].text) === -num(r[4].text)));
  p = starCase("999999", "10");
  check("星订单大数精确", cRows(p).every((r) => num(r[7].text) === 1000009 - num(r[4].text)) &&
    p.els.ctbody.innerHTML.indexOf("NaN") < 0);
  p = starCase("150.6", "10.2");
  check("星订单小数取整无浮点尾巴",
    cRows(p).every((r) => Number.isInteger(num(r[7].text))) &&
    p.els.ccount.textContent.indexOf(".") < 0 ||
    /星订单按 \d+ 碎钱/.test(p.els.ccount.textContent), p.els.ccount.textContent);
  p = starCase("abc", "xyz");
  check("星订单非数字不NaN", p.els.ctbody.innerHTML.indexOf("NaN") < 0 &&
    p.els.ccount.textContent.indexOf("NaN") < 0, p.els.ccount.textContent);

  // 食材筛选：具体食材包含/排除/只用、品类词、重复、不存在
  const someCombo = rDefault.find((x) => x.combo.length >= 2).combo;
  p = loadPage("?tab=cooking"); addCMat(p, someCombo[0]); addCMat(p, someCombo[1]);
  const hayOf = (x) => (x.r.slots || []).concat(x.combo).concat(x.r.slot_tags || []);
  const hasSub = (x, m) => hayOf(x).some((h) => h.indexOf(m) >= 0);
  eq("食材包含全部计数", cRows(p).length,
    rDefault.filter((x) => hasSub(x, someCombo[0]) && hasSub(x, someCombo[1])).length);
  setVal(p, "cmatMode", "includeAny", "change");
  eq("食材包含任一计数", cRows(p).length,
    rDefault.filter((x) => hasSub(x, someCombo[0]) || hasSub(x, someCombo[1])).length);
  setVal(p, "cmatMode", "exclude", "change");
  eq("食材排除计数", cRows(p).length,
    rDefault.filter((x) => !hasSub(x, someCombo[0]) && !hasSub(x, someCombo[1])).length);
  p = loadPage("?tab=cooking"); setVal(p, "cmatMode", "only", "change");
  someCombo.forEach((n) => addCMat(p, n));
  check("只用具体组合食材含目标菜", cRows(p).length >= 1);
  check("只用具体组合每行组合都在所选内", cRows(p).every((r) => {
    const rec = recipeByName[r[1].text.split(" ")[0]];
    const byName = rec.cheapest_combo.every((c) => someCombo.includes(c.name));
    const ct = (rec.slot_tags || []).filter((t) => t !== "金色食材");
    const byTag = ct.length && ct.every((t) =>
      someCombo.includes(t) || someCombo.includes(t.replace("紫色", "")));
    const byTrial = r[3].text.indexOf("按所选试算") >= 0;
    return byName || byTag || byTrial;
  }));
  p = loadPage("?tab=cooking"); setVal(p, "cmatMode", "only", "change"); addCMat(p, "鱼");
  eq("只用手输品类词鱼", cRows(p).length, tagWant("鱼"));
  p = loadPage("?tab=cooking"); addCMat(p, "鱼"); addCMat(p, "鱼");
  eq("料理chip重复只留一个", chipCount(p.els.cmatChips.innerHTML), 1);
  p = loadPage("?tab=cooking"); addCMat(p, "不存在的食材xyz");
  eq("不存在食材不生成chip", chipCount(p.els.cmatChips.innerHTML), 0);
  check("不存在食材有反馈", (p.els.cmatMsg.textContent || "").length > 0);
  eq("不存在食材不改变结果", cRows(p).length, rDefault.length);

  // 搜索别名/增益
  const aliasRec = recipesJ.recipes.find((r) => r.kind === "normal" && (r.aliases || []).length);
  p = loadPage("?tab=cooking"); setVal(p, "cq", aliasRec.aliases[0]);
  check("料理搜索别名命中", cNames(p).includes(aliasRec.name_zh), cNames(p).join(","));

  // 六种排序
  const cCol = { diff: 6, star: 7, rate: 8, strength: 9, perDough: 10, cost: 4 };
  for (const key of ["diff", "rate", "star", "strength", "perDough", "cost"]) {
    p = loadPage("?tab=cooking&call=1"); setVal(p, "csort", key, "change");
    const valsOf = () => cRows(p).map((r) => {
      if (key === "rate") return num(r[8].text);
      if (key === "perDough") return num(r[10].text);
      return num(r[cCol[key]].text);
    });
    check("料理排序 " + key + " 降序单调", isMonotonic(valsOf(), true));
    check("料理排序 " + key + " null最后", nullsLast(valsOf()));
    p.els.cdir.dispatch("click");
    check("料理排序 " + key + " 升序单调", isMonotonic(valsOf(), false));
    check("料理排序 " + key + " 升序null最后", nullsLast(valsOf()));
  }

  p = loadPage("?tab=cooking&call=1"); setVal(p, "cq", "秘方");
  check("料理搜索标记词秘方", cRows(p).length > 0 &&
    cRows(p).every((r) => r[11].text.indexOf("秘方") >= 0), String(cRows(p).length));

  // 秘方/未核验默认隐藏，关开关全显
  p = loadPage("?tab=cooking&call=1");
  eq("关只看已核验全显153", cRows(p).length, R.length);
  check("全显含秘方标记", cRows(p).some((r) => r[11].text.indexOf("秘方") >= 0));
  check("料理全表无NaN/undefined", p.els.ctbody.innerHTML.indexOf("NaN") < 0 &&
    p.els.ctbody.innerHTML.indexOf("undefined") < 0);
})();

/* ================= URL 参数 ================= */
(function urlParams() {
  // 家具复杂状态 -> URL -> 新页面还原
  let p = loadPage("");
  clickPreset(p, "only:碎木");
  setVal(p, "sort", "diff", "change");
  p.els.dir.dispatch("click");
  p.els.onlyNormal.checked = false; p.els.onlyNormal.dispatch("change");
  p.els.onlyCalc.checked = false; p.els.onlyCalc.dispatch("change");
  p.els.showSources.checked = true; p.els.showSources.dispatch("change");
  const url1 = p.location.search;
  const names1 = fNames(p), count1 = fRows(p).length;
  const p2 = loadPage(url1);
  eq("家具URL还原计数", fRows(p2).length, count1);
  eq("家具URL还原顺序", fNames(p2), names1);
  check("家具URL还原控件", p2.els.sort.value === "diff" &&
    p2.els.onlyNormal.checked === false && p2.els.onlyCalc.checked === false &&
    p2.els.showSources.checked === true && chipCount(p2.els.matChips.innerHTML) === 1,
    url1);
  check("家具URL含nocalc", p.params().get("nocalc") === "1", url1);
  // 清空不残留
  p = loadPage("?q=碎木&cat=挂画&mats=碎木&mode=only&tag=木材&single=1&all=1&nocalc=1&src=1&asc=1&sort=diff");
  setVal(p, "q", ""); setVal(p, "category", "", "change");
  setVal(p, "sort", "rate", "change");
  p.els.onlyNormal.checked = true; p.els.onlyNormal.dispatch("change");
  p.els.onlyCalc.checked = true; p.els.onlyCalc.dispatch("change");
  p.els.showSources.checked = false; p.els.showSources.dispatch("change");
  clickPreset(p, "all"); // 清 mats/tag/single
  if (!p.els.dir.textContent.includes("高→低")) p.els.dir.dispatch("click");
  eq("家具清空后URL无残留", p.location.search.replace("?", ""), "");

  // 料理复杂状态还原
  p = loadPage("?tab=cooking");
  clickCPreset(p, "noshop");
  setVal(p, "ctool", "煮锅", "change");
  setVal(p, "cprof", "120", "change");
  setVal(p, "csort", "star", "change");
  setVal(p, "cstarReward", "300"); setVal(p, "cstarFee", "20");
  p.els.conlyNormal.checked = false; p.els.conlyNormal.dispatch("change");
  const curl = p.location.search, ccount = cRows(p).length, cnames = cNames(p);
  const cp2 = loadPage(curl);
  eq("料理URL还原计数", cRows(cp2).length, ccount);
  eq("料理URL还原顺序", cNames(cp2), cnames);
  check("料理URL还原控件", cp2.els.ctool.value === "煮锅" &&
    cp2.els.cprof.value === "120" && cp2.els.csort.value === "star" &&
    cp2.els.cstarReward.value === "300" && cp2.els.conlyNormal.checked === false, curl);
  check("料理URL仍在cooking页签", cp2.els.cookingMain.hidden === false);

  // tab 切换保留各自状态
  p = loadPage("");
  setVal(p, "q", "挂画");
  p.els.tabCooking.dispatch("click");
  check("切到料理页签显示", p.els.cookingMain.hidden === false &&
    p.els.furnitureMain.hidden === true);
  setVal(p, "cq", "鱼汤");
  p.els.tabFurniture.dispatch("click");
  check("切回家具页签显示", p.els.furnitureMain.hidden === false &&
    p.els.cookingMain.hidden === true);
  check("tab切换保留家具搜索", p.els.q.value === "挂画");
  check("tab切换URL含两边参数", p.params().get("q") === "挂画" &&
    p.params().get("cq") === "鱼汤" && !p.params().get("tab"), p.location.search);
  p.els.tabCooking.dispatch("click");
  check("再切料理保留搜索", p.els.cq.value === "鱼汤" &&
    p.params().get("tab") === "cooking");
  check("料理页签副标题切换", p.els.sub.textContent.indexOf("料理收益") === 0,
    p.els.sub.textContent);
  p.els.tabFurniture.dispatch("click");
  check("家具页签副标题切回", p.els.sub.textContent.indexOf("家具制作收益") === 0);

  // 非法参数不崩溃、不 NaN、回退默认
  p = loadPage("?sort=xxx&cat=不存在的分类&mode=xxx&mats=碎木&tag=不存在的大类");
  check("家具非法参数不崩溃", fRows(p).length >= 0 &&
    p.els.tbody.innerHTML.indexOf("NaN") < 0);
  eq("家具非法sort回退rate", p.els.sort.value, "rate");
  eq("家具非法tag被忽略只用碎木生效", fRows(p).length,
    fDefault.filter((r) => r.names.length && r.names.every((n) => n === "碎木")).length);
  p = loadPage("?mode=xxx&mats=碎木");
  eq("家具非法mode回退only计数", fRows(p).length,
    fDefault.filter((r) => r.names.length && r.names.every((n) => n === "碎木")).length);
  p = loadPage("?tab=cooking&cprof=abc&csort=xxx&cmode=xxx&cmats=鱼&ctool=不存在的厨具&cstar=-5&cfee=xyz");
  check("料理非法参数无NaN", p.els.ctbody.innerHTML.indexOf("NaN") < 0 &&
    p.els.ccount.textContent.indexOf("NaN") < 0, p.els.ccount.textContent);
  eq("料理非法cprof回退115", p.els.cprof.value, "115");
  eq("料理非法csort回退diff", p.els.csort.value, "diff");
  check("料理非法cstar负数按0", cRows(p).every((r) => num(r[7].text) === -num(r[4].text)),
    p.els.ccount.textContent);
  p = loadPage("?tab=xxx");
  check("非法tab回退家具", p.els.furnitureMain.hidden === false);
  p = loadPage("?mats=" + encodeURIComponent('"><svg onload=alert(1)>'));
  check("URL非法chip被清洗丢弃", p.els.matChips.innerHTML.indexOf("svg") < 0 &&
    chipCount(p.els.matChips.innerHTML) === 0, p.els.matChips.innerHTML);
})();

/* ================= XSS / 转义 ================= */
(function xss() {
  const evil = JSON.parse(JSON.stringify({
    PP_DATA: { meta: furnitureJ.meta,
      materials: materialsJ.materials,
      furniture: [Object.assign({}, furnitureJ.furniture[0], {
        name_zh: '<img src=x onerror=alert(1)>',
        aliases: ['"><script>alert(2)</script>'],
        recipe_source: '<b>bold</b>' })] },
    PP_COOKING: { meta: recipesJ.meta, ingredients: ingredientsJ.ingredients,
      recipes: [Object.assign({}, recipesJ.recipes[0], {
        name_zh: '<svg onload=alert(3)>', buff: '"><iframe>' })] }
  }));
  let p = loadPage("?src=1", evil);
  check("家具名XSS转义", p.els.tbody.innerHTML.indexOf("<img") < 0 &&
    p.els.tbody.innerHTML.indexOf("&lt;img") >= 0);
  check("家具别名XSS转义", p.els.tbody.innerHTML.indexOf("<script>alert(2)") < 0);
  check("取得方式XSS转义", p.els.tbody.innerHTML.indexOf("<b>bold</b>") < 0 &&
    p.els.tbody.innerHTML.indexOf("&lt;b&gt;") >= 0);
  p = loadPage("?tab=cooking", evil);
  check("料理名XSS转义", p.els.ctbody.innerHTML.indexOf("<svg") < 0 &&
    p.els.ctbody.innerHTML.indexOf("&lt;svg") >= 0);
})();


/* ================= 回归：隐形残留/分享还原/清洗 ================= */
(function regressions() {
  // preset 后手动加 chip，清掉 tag 残留
  let p = loadPage(""); clickPreset(p, "tag:木材"); addMat(p, "铁矿石");
  eq("preset后加chip无tag残留", fRows(p).length,
    fDefault.filter((r) => r.names.length && r.names.every((n) => n === "铁矿石")).length);
  p = loadPage("?tab=cooking"); clickCPreset(p, "noshop"); addCMat(p, "肉");
  check("料理preset后加chip无noshop残留", cRows(p).length > 0 &&
    cRows(p).every((r) => r[11].text.indexOf("含商店食材") >= 0), String(cRows(p).length));
  // 分享链接 preset 高亮同步
  p = loadPage("?tag=木材");
  check("URL tag还原preset高亮", p.els.presets._buttons.some((b) =>
    b.getAttribute("data-preset") === "tag:木材" && b.classList.contains("active")));
  p = loadPage("?mats=碎木&mode=only");
  check("URL只用碎木preset高亮", p.els.presets._buttons.some((b) =>
    b.getAttribute("data-preset") === "only:碎木" && b.classList.contains("active")));
  p = loadPage("?tab=cooking&cnoshop=1");
  check("URL noshop preset高亮", p.els.cpresets._buttons.some((b) =>
    b.getAttribute("data-cpreset") === "noshop" && b.classList.contains("active")));
  // URL mats 清洗：不存在/重复/空格
  p = loadPage("?mats=" + encodeURIComponent("不存在,碎木,碎木, 寒松木") + "&mode=only");
  eq("URL mats清洗后chip数", chipCount(p.els.matChips.innerHTML), 2);
  eq("URL mats清洗后计数", fRows(p).length, fDefault.filter((r) =>
    r.names.length && r.names.every((n) => n === "碎木" || n === "寒松木")).length);
  p = loadPage("?tab=cooking&ctag=" + encodeURIComponent("小麦"));
  eq("ctag非品类被忽略", cRows(p).length, rDefault.length);
  // 布尔参数只认 1
  p = loadPage("?all=0&single=false");
  eq("布尔参数0/false不生效", fRows(p).length, fDefault.length);
  // mode 单独入 URL
  p = loadPage(""); setVal(p, "matMode", "exclude", "change");
  check("mode无chip也入URL", p.params().get("mode") === "exclude", p.location.search);
  // 未知参数保留
  p = loadPage("?utm_source=test&q=碎木");
  check("未知URL参数保留", p.params().get("utm_source") === "test", p.location.search);
  // 星订单空输入 URL 写 0，刷新一致
  p = loadPage("?tab=cooking"); setVal(p, "cstarReward", "");
  check("星订单清空URL写0", p.params().get("cstar") === "0", p.location.search);
  const p2 = loadPage(p.location.search);
  check("星订单清空刷新后仍按0", cRows(p2).every((r) =>
    num(r[7].text) === 10 - num(r[4].text)));
  // 品类词/真实食材提示准确
  p = loadPage(""); addMat(p, "木材");
  check("家具品类词提示指preset", p.els.matMsg.textContent.indexOf("快捷筛选") >= 0,
    p.els.matMsg.textContent);
  p = loadPage("?tab=cooking"); setVal(p, "cmatMode", "only", "change"); addCMat(p, "罗非鱼");
  check("罗非鱼可正常加入且无报错", p.els.cmatMsg.textContent === "" && chipCount(p.els.cmatChips.innerHTML) === 1,
    p.els.cmatMsg.textContent);
  check("只用罗非鱼命中时鱼汤且按所选试算", cNames(p).includes("时鱼汤") &&
    cRows(p).some((r) => r[1].text.indexOf("时鱼汤") >= 0 && r[3].text.indexOf("按所选试算") >= 0));
  p = loadPage("?tab=cooking"); setVal(p, "cmatMode", "only", "change"); addCMat(p, "草莓");
  check("只用草莓命中水果槽菜且按所选试算", cNames(p).length > 0 && cRows(p).some((r) => r[3].text.indexOf("按所选试算") >= 0));
  p = loadPage("?tab=cooking&cbio=1.3&ccrop=2");
  check("鱼星级与菜市倍率写入控件与URL", p.els.cbioStar.value === "1.3" && p.els.ccropMult.value === "2" &&
    p.params().get("cbio") === "1.3" && p.params().get("ccrop") === "2");
  // 家具手头材料试算
  p = loadPage("");
  setVal(p, "invMat", "寒松木"); setVal(p, "invQty", "20"); p.els.invAdd.dispatch("click");
  setVal(p, "invMat", "白风铃草"); setVal(p, "invQty", "10"); p.els.invAdd.dispatch("click");
  check("手头材料显示库存列", !p.els.invHead.hidden && fRows(p).some((r) =>
    r[1].text.indexOf("白风铃草挂画") >= 0 && r[10].text.indexOf("2 件") >= 0 && r[10].text.indexOf("+120") >= 0));
  p.els.onlyCraftable.checked = true; p.els.onlyCraftable.dispatch("change");
  check("只看手头够做过滤", fNames(p).includes("白风铃草挂画") && fRows(p).every((r) => r[10].text.indexOf("件") >= 0));
  // 域名自动切换中英文
  p = loadPage("", null, "petit.ichenney.com");
  check("petit域名自动英文", p.sandbox.document.title.indexOf("Petit Planet Profit Lab") >= 0 &&
    p.els.count.textContent.indexOf("Showing") >= 0 && p.els.tabCooking.textContent === "🍳 Cooking" &&
    p.els.langToggle.textContent === "中文");
  p = loadPage("", null, "xbgd.ichenney.com");
  check("xbgd域名默认中文", p.sandbox.document.title.indexOf("星布谷地利润实验室") >= 0 &&
    p.els.count.textContent.indexOf("当前显示") >= 0);
  p = loadPage("?tab=cooking&lang=en");
  check("料理英文渲染", p.els.ccount.textContent.indexOf("Showing") >= 0 &&
    p.els.footerText.textContent.indexOf("Unofficial") >= 0);
  // 搜索材料大类/多词AND/料理商店标记
  p = loadPage(""); setVal(p, "q", "木材");
  check("家具搜材料大类有结果", fRows(p).length > 0);
  p = loadPage(""); setVal(p, "q", "碎木 桥");
  check("多词AND搜索", fRows(p).length > 0 &&
    fRows(p).every((r) => r[3].text.indexOf("碎木") >= 0 && r[1].text.indexOf("桥") >= 0),
    fNames(p).join(","));
  p = loadPage("?tab=cooking"); setVal(p, "cq", "含商店食材");
  check("料理搜含商店食材", cRows(p).length > 0 &&
    cRows(p).every((r) => r[11].text.indexOf("含商店食材") >= 0));
  // only 模式槽位短语
  const slotRec = recipesJ.recipes.find((r) => r.kind === "normal" &&
    r.slots.some((x) => x.indexOf(" ") > 0));
  p = loadPage("?tab=cooking"); setVal(p, "cmatMode", "only", "change");
  slotRec.slots.forEach((x) => addCMat(p, x));
  check("only槽位短语命中目标菜", cNames(p).includes(slotRec.name_zh),
    slotRec.name_zh + " slots=" + slotRec.slots.join("|") + " got=" + cNames(p).join(","));
  // 页签 stats/footer 切换
  p = loadPage("?tab=cooking");
  check("料理页签stats为料理口径", p.els.stats.textContent.indexOf("153 道") >= 0,
    p.els.stats.textContent);
  check("料理页签footer含Ask", p.els.footerText.textContent.indexOf("Ask") >= 0);
  p.els.tabFurniture.dispatch("click");
  check("切回家具stats恢复", p.els.stats.textContent.indexOf("319 款") >= 0,
    p.els.stats.textContent);

  // 全量英文数据与零汉字断言
  const hasCJK = (s) => /[\u4e00-\u9fff]/.test(String(s || ""));
  for (const [label, arr] of [
    ["furniture", furnitureJ.furniture],
    ["materials", materialsJ.materials],
    ["recipes", recipesJ.recipes],
    ["ingredients", ingredientsJ.ingredients]
  ]) {
    const badEn = arr.filter((x) => !x.name_en || hasCJK(x.name_en)).map((x) => x.name_zh);
    eq(label + " 全部含无汉字name_en", badEn, []);
  }
  p = loadPage("", null, "petit.ichenney.com");
  p.els.onlyNormal.checked = false; p.els.onlyNormal.dispatch("change");
  p.els.onlyCalc.checked = false; p.els.onlyCalc.dispatch("change");
  p.els.showSources.checked = true; p.els.showSources.dispatch("change");
  const fEnText = [
    p.els.sub.textContent, p.els.stats.textContent, p.els.count.textContent,
    p.els.note.textContent, p.els.footerText.textContent, stripTags(p.els.tbody.innerHTML),
    p.els.category.children.map((o) => o.textContent).join(" "),
    p.els.matList.children.map((o) => o.value).join(" "),
    p.els.presets._buttons.map((b) => b.textContent).join(" ")
  ].join("\n");
  const fCjkMatch = fEnText.match(/[\u4e00-\u9fff]+/g);
  eq("petit英文站家具页全量无汉字", fCjkMatch || [], []);

  p.els.tabCooking.dispatch("click");
  p.els.conlyNormal.checked = false; p.els.conlyNormal.dispatch("change");
  const cEnText = [
    p.els.sub.textContent, p.els.stats.textContent, p.els.ccount.textContent,
    p.els.cnote.textContent, p.els.footerText.textContent, stripTags(p.els.ctbody.innerHTML),
    p.els.ctool.children.map((o) => o.textContent).join(" "),
    p.els.cmatList.children.map((o) => o.value).join(" "),
    p.els.cpresets._buttons.map((b) => b.textContent).join(" ")
  ].join("\n");
  const cCjkMatch = cEnText.match(/[\u4e00-\u9fff]+/g);
  eq("petit英文站料理页全量无汉字", cCjkMatch || [], []);

  // 英文搜索与英文材料/食材筛选
  p = loadPage("", null, "petit.ichenney.com");
  setVal(p, "q", "DIY Bench");
  check("英文搜索DIY Bench命中", fRows(p).some((r) => r[1].text.indexOf("DIY Bench") >= 0));
  p = loadPage("", null, "petit.ichenney.com");
  addMat(p, "Broken Wood");
  check("英文加入Broken Wood筛选生效", fRows(p).length > 0 && p.els.matChips.innerHTML.indexOf("Broken Wood") >= 0);
  p = loadPage("?tab=cooking", null, "petit.ichenney.com");
  setVal(p, "cmatMode", "only", "change");
  addCMat(p, "Black Tilapia");
  check("英文料理加入Black Tilapia筛选生效", cRows(p).length > 0 && p.els.cmatChips.innerHTML.indexOf("Black Tilapia") >= 0);
})();

/* ================= 汇总 ================= */
console.log(`\n通过 ${passed} / 失败 ${failed}`);
if (failures.length) {
  console.log("失败项：");
  failures.forEach((f) => console.log("  ✗ " + f));
  process.exit(1);
}
console.log("全部通过");
