(function () {
  var I = window.PP_I18N || {
    isEn: function () { return false; },
    t: function (z) { return z; },
    onChange: function () {},
    AVAIL_EN: {},
    itemName: function (o) { return (o && o.name_zh) || ""; },
    matName: function (z) { return z || ""; },
    cat: function (z) { return z || ""; },
    set: function (z) { return z || ""; },
    tag: function (z) { return z || ""; },
    source: function (z) { return z || ""; }
  };
  var data = window.PP_DATA || { materials: [], furniture: [], meta: {} };
  var matById = {}, matByName = {};
  data.materials.forEach(function (m) {
    matById[m.id] = m;
    matByName[m.name_zh] = m;
    if (m.name_en) {
      matByName[m.name_en] = m;
      matByName[m.name_en.toLowerCase()] = m;
    }
    (m.aliases || []).forEach(function (a) { matByName[a] = m; });
  });
  function resolveMat(name) {
    if (!name) return null;
    return matByName[name] || matByName[name.toLowerCase()] || null;
  }

  var AVAIL = {
    normal: "正常可获得", event: "活动限定", gacha: "唤舟限定",
    uncatalogued: "图鉴没算", unconfirmed: "可获得性未确认", quest: "任务物品"
  };

  var rows = data.furniture.map(function (f) {
    var cost = 0, calcable = f.sell_price != null, missing = [], qtyTotal = 0;
    (f.materials || []).forEach(function (mm) {
      qtyTotal += mm.qty;
      var mat = matById[mm.material_id] || matByName[mm.name];
      if (!mat || mat.sell_price == null) { calcable = false; missing.push(mm.name); }
      else cost += mat.sell_price * mm.qty;
    });
    if (!f.materials || !f.materials.length) calcable = false;
    var diff = calcable ? f.sell_price - cost : null;
    return {
      f: f,
      cost: calcable ? cost : null,
      diff: diff,
      rate: calcable && cost > 0 ? diff / cost : null,
      perUnit: calcable && qtyTotal > 0 ? diff / qtyTotal : null,
      missing: missing,
      matNames: (f.materials || []).map(function (mm) { return mm.name; })
    };
  });

  var $ = function (id) { return document.getElementById(id); };
  function safeReplace(url) {
    // file:// 双击打开时 Chrome 可能对 replaceState 抛 SecurityError，吞掉不影响筛选
    try { history.replaceState(null, "", url); } catch (e) { /* 本地文件场景 URL 不同步 */ }
  }
  var state = { tag: "", single: false, desc: true, mats: [], mode: "only", inv: {} };
  try {
    var savedInv = JSON.parse(localStorage.getItem("pp_inv_v1") || "{}");
    if (savedInv && typeof savedInv === "object") {
      Object.keys(savedInv).forEach(function (k) {
        var m = matByName[k], qv = parseInt(savedInv[k], 10);
        if (m && isFinite(qv) && qv > 0) state.inv[m.name_zh] = qv;
      });
    }
  } catch (e) { /* 忽略 localStorage 不可用 */ }
  function saveInv() {
    try { localStorage.setItem("pp_inv_v1", JSON.stringify(state.inv)); } catch (e) { /* 忽略 */ }
  }

  // ---- URL 参数（可分享筛选链接）----
  function readURL() {
    var p = new URLSearchParams(location.search);
    if (p.get("q")) $("q").value = p.get("q");
    if (p.get("cat") && cats[p.get("cat")]) $("category").value = p.get("cat");
    if (["rate", "diff", "perUnit", "cost", "sell"].indexOf(p.get("sort")) >= 0)
      $("sort").value = p.get("sort");
    if (["only", "includeAll", "includeAny", "exclude"].indexOf(p.get("mode")) >= 0) {
      state.mode = p.get("mode"); $("matMode").value = state.mode;
    }
    if (p.get("mats")) {
      var seenMat = {};
      state.mats = p.get("mats").split(",").map(function (x) { return x.trim(); })
        .filter(function (x) {
          var m = matByName[x];
          if (!m || seenMat[m.name_zh]) return false;
          seenMat[m.name_zh] = 1; return true;
        }).map(function (x) { return matByName[x].name_zh; });
    }
    if (p.get("tag") && tagSet[p.get("tag")]) state.tag = p.get("tag");
    if (p.get("single") === "1") state.single = true;
    if (p.get("all") === "1") $("onlyNormal").checked = false;
    if (p.get("nocalc") === "1") $("onlyCalc").checked = false;
    if (p.get("src") === "1") $("showSources").checked = true;
    if (p.get("asc") === "1") { state.desc = false; $("dir").textContent = I.t("↑ 低→高", "↑ Low→High"); }
  }
  function writeURL() {
    var p = new URLSearchParams(location.search);
    ["q","cat","sort","mats","mode","tag","single","all","nocalc","src","asc"]
      .forEach(function (k) { p.delete(k); });
    if ($("q").value.trim()) p.set("q", $("q").value.trim());
    if ($("category").value) p.set("cat", $("category").value);
    if ($("sort").value !== "rate") p.set("sort", $("sort").value);
    if (state.mats.length) p.set("mats", state.mats.join(","));
    if (state.mode !== "only") p.set("mode", state.mode);
    if (state.tag) p.set("tag", state.tag);
    if (state.single) p.set("single", "1");
    if (!$("onlyNormal").checked) p.set("all", "1");
    if (!$("onlyCalc").checked) p.set("nocalc", "1");
    if ($("showSources").checked) p.set("src", "1");
    if (!state.desc) p.set("asc", "1");
    var qs = p.toString();
    safeReplace((qs ? "?" + qs : location.pathname) + (location.hash || ""));
  }

  // stats
  var normal = rows.filter(function (r) { return r.f.availability === "normal"; }).length;
  var calcable = rows.filter(function (r) { return r.rate != null; }).length;
  function updateFurnitureStats() {
    $("stats").textContent = I.isEn()
      ? ("Catalog " + rows.length + " · Available " + normal + " · Calculable " + calcable +
         " · Materials " + data.materials.length +
         (data.meta && data.meta.generated ? " · Updated " + data.meta.generated : ""))
      : ("母表 " + rows.length + " 款 · 正常可获得 " + normal + " 款 · 可算利润 " + calcable +
         " 款 · 材料 " + data.materials.length + " 种" +
         (data.meta && data.meta.generated ? " · 数据生成于 " + data.meta.generated : ""));
  }
  updateFurnitureStats();

  // category + material datalist
  var cats = {}, matsUsed = {}, tagSet = {};
  rows.forEach(function (r) {
    if (r.f.category) cats[r.f.category] = 1;
    r.matNames.forEach(function (n) { matsUsed[n] = 1; });
  });
  data.materials.forEach(function (m) {
    (m.tags || []).forEach(function (t) { tagSet[t] = 1; });
  });
  Object.keys(cats).sort().forEach(function (c) {
    var o = document.createElement("option"); o.value = c; o.textContent = I.cat(c); $("category").appendChild(o);
  });
  function syncLocalizedControls() {
    if ($("category") && $("category").querySelectorAll) {
      Array.prototype.forEach.call($("category").querySelectorAll("option"), function (o) {
        if (o.value) o.textContent = I.cat(o.value);
      });
    }
    if ($("matList")) {
      var sortedMats = Object.keys(matsUsed).sort(function (a, b) {
        return I.isEn() ? I.matName(a).localeCompare(I.matName(b), "en") : a.localeCompare(b, "zh");
      });
      $("matList").innerHTML = "";
      sortedMats.forEach(function (c) {
        var o = document.createElement("option");
        o.value = I.isEn() ? I.matName(c) : c;
        $("matList").appendChild(o);
      });
    }
  }
  syncLocalizedControls();

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function fmtRate(r) {
    if (r == null) return "—";
    var p = Math.round(r * 10000) / 100;
    return p.toString().replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1") + "%";
  }
  function sourceCell(f) {
    var prov = f.provenance || [];
    var has = function (kw) { return prov.some(function (p) { return (p.source || "").indexOf(kw) >= 0; }); };
    var parts = [];
    parts.push(I.t("配方：", "Recipe: ") + (has("GamesDB") ? "GamesDB ✓" : "GamesDB ✗"));
    parts.push(I.t("售价：", "Sell: ") + (has("木木") ? I.t("木木 ✓", "Mumu ✓") : I.t("木木 ✗", "Mumu ✗")));
    if (prov.length < 2) parts.push('<span class="badge">' + I.t("单来源", "Single source") + "</span>");
    if (f.recipe_source) parts.push(I.t("取得：", "Source: ") + esc(I.source(f.recipe_source)));
    return parts.join("<br>");
  }

  function renderChips() {
    $("matChips").innerHTML = state.mats.map(function (m) {
      var lbl = I.matName(m);
      return '<span class="chip">' + esc(lbl) +
        ' <button data-remove="' + esc(m) + '" title="' + I.t("移除", "Remove") +
        '" aria-label="' + I.t("移除材料 ", "Remove ") + esc(lbl) + '">×</button></span>';
    }).join("");
  }
  function renderInvChips() {
    if (!$("invChips")) return;
    $("invChips").innerHTML = Object.keys(state.inv).map(function (m) {
      var lbl = I.matName(m);
      return '<span class="chip">' + esc(lbl) + '×' + state.inv[m] +
        ' <button data-inv-remove="' + esc(m) + '" title="' + I.t("移除", "Remove") +
        '" aria-label="' + I.t("移除库存 ", "Remove stock ") + esc(lbl) + '">×</button></span>';
    }).join("");
  }

  // ---- 通用材料/食材反查弹窗 ----
  var dlg = $("matLookupDialog");
  if (dlg && typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
    dlg.addEventListener("click", function (e) {
      if (e.target !== dlg) return;
      var rect = dlg.getBoundingClientRect();
      if (rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX && e.clientX <= rect.left + rect.width) return;
      dlg.close();
    });
  }
  window.PP_OPEN_LOOKUP = function (title, metaText, htmlBody) {
    if ($("matLookupTitle")) $("matLookupTitle").textContent = title;
    if ($("matLookupMeta")) $("matLookupMeta").textContent = metaText || "";
    if ($("matLookupBody")) $("matLookupBody").innerHTML = htmlBody || "";
    if (dlg && dlg.showModal) dlg.showModal();
  };
  function openMatLookup(matName) {
    var m = matByName[matName] || { name_zh: matName, sell_price: null, tags: [] };
    var uses = rows.filter(function (r) { return r.matNames.indexOf(m.name_zh) >= 0; }).map(function (r) {
      var mm = (r.f.materials || []).filter(function (x) { return x.name === m.name_zh; })[0];
      var qty = mm ? mm.qty : 1;
      var perMat = r.diff != null && qty > 0 ? r.diff / qty : null;
      return { r: r, qty: qty, perMat: perMat };
    }).sort(function (a, b) {
      if (a.perMat == null && b.perMat == null) return 0;
      if (a.perMat == null) return 1;
      if (b.perMat == null) return -1;
      return b.perMat - a.perMat;
    });
    var meta = I.isEn()
      ? ("Direct sell: " + (m.sell_price != null ? m.sell_price + " Dough" : "N/A") +
        ((m.tags && m.tags.length) ? " · Tags: " + m.tags.map(I.tag).join(", ") : "") +
        " · Used in " + uses.length + " recipes (sorted by profit per unit)")
      : ("直卖单价：" + (m.sell_price != null ? m.sell_price + " 碎钱" : "未核到") +
        ((m.tags && m.tags.length) ? " · 分类：" + m.tags.join("、") : "") +
        " · 共可制作 " + uses.length + " 款家具（按每份此材料差价降序）");
    var body = '<table><thead><tr><th>' + I.t("成品", "Item") + '</th><th class="num">' + I.t("需此材料", "Qty") +
      '</th><th class="num">' + I.t("单次差价", "Profit") + '</th><th class="num">' + I.t("每份此材料差价", "Profit/Unit") +
      '</th><th class="num">' + I.t("利润率", "Margin") + '</th><th>' + I.t("标记", "Status") + '</th></tr></thead><tbody>' +
      uses.map(function (u) {
        var r = u.r, f = r.f;
        var diffHtml = r.diff == null ? "—" : '<span class="' + (r.diff >= 0 ? "diff-pos" : "diff-neg") + '">' + (r.diff > 0 ? "+" : "") + r.diff + "</span>";
        var perHtml = u.perMat == null ? "—" : (Math.round(u.perMat * 100) / 100);
        var avTxt = I.isEn() ? (I.AVAIL_EN[f.availability] || f.availability) : (AVAIL[f.availability] || f.availability);
        return '<tr><td class="name">' + esc(I.itemName(f)) + '</td><td class="num">' + u.qty + '</td>' +
          '<td class="num">' + diffHtml + '</td><td class="num">' + perHtml + '</td>' +
          '<td class="num">' + fmtRate(r.rate) + '</td><td><span class="badge' + (f.availability === "normal" ? " normal" : "") + '">' +
          esc(avTxt) + '</span></td></tr>';
      }).join("") + "</tbody></table>";
    window.PP_OPEN_LOOKUP(I.t("📦 材料用途反查 · ", "📦 Material Lookup · ") + I.matName(m.name_zh), meta, body);
  }

  function syncPreset() {
    var want = null;
    if (!state.mats.length && !state.tag && !state.single) want = "all";
    else if (state.tag && !state.mats.length && !state.single) want = "tag:" + state.tag;
    else if (state.single && !state.mats.length && !state.tag) want = "single";
    else if (state.mats.length === 1 && state.mode === "only" && !state.tag && !state.single)
      want = "only:" + state.mats[0];
    Array.prototype.forEach.call($("presets").querySelectorAll("button"), function (b) {
      var on = b.getAttribute("data-preset") === want;
      b.classList.toggle("active", on);
      b.setAttribute && b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function render() {
    $("matMsg").textContent = "";
    var q = $("q").value.trim();
    var cat = $("category").value;
    var onlyNormal = $("onlyNormal").checked;
    var onlyCalc = $("onlyCalc").checked;
    var showSources = $("showSources").checked;
    var sortKey = $("sort").value;
    var hasInv = Object.keys(state.inv).length > 0;
    var onlyCraftable = hasInv && $("onlyCraftable") && $("onlyCraftable").checked;
    $("srcHead").hidden = !showSources;
    if ($("invHead")) $("invHead").hidden = !hasInv;

    var list = rows.filter(function (r) {
      var f = r.f;
      if (onlyNormal && f.availability !== "normal") return false;
      if (onlyCalc && r.rate == null) return false;
      if (cat && f.category !== cat) return false;
      if (onlyCraftable) {
        var canMake = (f.materials || []).length > 0 && (f.materials || []).every(function (mm) {
          return (state.inv[mm.name] || 0) >= mm.qty;
        });
        if (!canMake) return false;
      }
      if (state.single) {
        var uniq = {};
        r.matNames.forEach(function (n) { uniq[n] = 1; });
        if (Object.keys(uniq).length !== 1) return false;
      }
      if (state.tag) {
        var okTag = r.matNames.length > 0 && (f.materials || []).every(function (mm) {
          var m = matById[mm.material_id] || matByName[mm.name];
          return m && (m.tags || []).indexOf(state.tag) >= 0;
        });
        if (!okTag) return false;
      }
      if (state.mats.length) {
        var names = r.matNames;
        if (state.mode === "only") {
          if (!names.length || !names.every(function (n) { return state.mats.indexOf(n) >= 0; })) return false;
        } else if (state.mode === "includeAll") {
          if (!state.mats.every(function (m) { return names.indexOf(m) >= 0; })) return false;
        } else if (state.mode === "includeAny") {
          if (!state.mats.some(function (m) { return names.indexOf(m) >= 0; })) return false;
        } else if (state.mode === "exclude") {
          if (state.mats.some(function (m) { return names.indexOf(m) >= 0; })) return false;
        }
      }
      if (q) {
        var matExtra = [];
        r.matNames.forEach(function (n) {
          var m = matByName[n];
          if (m) matExtra = matExtra.concat(m.name_en ? [m.name_en] : []).concat(m.aliases || []).concat(m.tags || []).concat((m.tags || []).map(I.tag));
        });
        var flags = [];
        if (r.missing.length) flags.push("材料缺价 no price");
        if (f.sell_price == null) flags.push("无售价 no sell price");
        if (!r.matNames.length) flags.push("无配方 no recipe");
        if ((f.provenance || []).length < 2) flags.push("单来源 single source");
        var hay = [f.name_zh, f.name_en, f.category, I.cat(f.category), f.set, I.set(f.set),
          f.recipe_source, I.source(f.recipe_source), AVAIL[f.availability] || "", I.AVAIL_EN[f.availability] || ""]
          .concat(f.aliases || []).concat(r.matNames).concat(matExtra).concat(flags)
          .concat((f.provenance || []).map(function (pr) { return pr.source; })).join(" ").toLowerCase();
        var tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
        if (!tokens.every(function (t) { return hay.indexOf(t) >= 0; })) return false;
      }
      return true;
    });

    list.sort(function (a, b) {
      var av = sortKey === "sell" ? a.f.sell_price : a[sortKey];
      var bv = sortKey === "sell" ? b.f.sell_price : b[sortKey];
      // 利润率按显示精度（0.01%）比较，保证「显示相同」的行按次级序排
      if (sortKey === "rate") {
        av = av == null ? null : Math.round(av * 10000);
        bv = bv == null ? null : Math.round(bv * 10000);
      }
      if (av == null && bv == null)
        return I.isEn() ? I.itemName(a.f).localeCompare(I.itemName(b.f), "en") : a.f.name_zh.localeCompare(b.f.name_zh, "zh");
      if (av == null) return 1;
      if (bv == null) return -1;
      var d = state.desc ? bv - av : av - bv;
      if (d !== 0) return d;
      if (a.diff == null && b.diff != null) return 1;
      if (b.diff == null && a.diff != null) return -1;
      if (a.diff != null && b.diff != null) {
        var dd = state.desc ? b.diff - a.diff : a.diff - b.diff;
        if (dd !== 0) return dd;
      }
      return I.isEn() ? I.itemName(a.f).localeCompare(I.itemName(b.f), "en") : a.f.name_zh.localeCompare(b.f.name_zh, "zh");
    });

    var joiner = I.t("、", ", ");
    $("count").textContent = I.t("当前显示 " + list.length + " 款", "Showing " + list.length + " items");
    $("tbody").innerHTML = list.map(function (r, i) {
      var f = r.f;
      var mats = (f.materials || []).map(function (mm) {
        return '<button type="button" class="mat-link" data-lookup-mat="' + esc(mm.name) + '">' +
          esc(I.matName(mm.name)) + "</button>×" + mm.qty;
      }).join(joiner) || I.t("（配方未核到）", "(Recipe missing)");
      var alias = (!I.isEn() && f.aliases && f.aliases.length)
        ? ' <span class="alias">（' + esc(f.aliases.join(" / ")) + "）</span>" : "";
      var diff = r.diff == null ? "—"
        : '<span class="' + (r.diff >= 0 ? "diff-pos" : "diff-neg") + '">' +
          (r.diff > 0 ? "+" : "") + r.diff + "</span>";
      var avLabel = I.isEn() ? (I.AVAIL_EN[f.availability] || f.availability || "Unknown") : (AVAIL[f.availability] || f.availability || "未标注");
      var badge = '<span class="badge' + (f.availability === "normal" ? " normal" : "") + '">' +
        esc(avLabel) + "</span>";
      if (r.missing.length) badge += ' <span class="badge">' + I.t("材料缺价：", "No price: ") + esc(r.missing.map(I.matName).join(joiner)) + "</span>";
      if (f.sell_price == null) badge += ' <span class="badge">' + I.t("无售价", "No sell price") + "</span>";
      if (!r.matNames.length) badge += ' <span class="badge">' + I.t("无配方", "No recipe") + "</span>";
      var invCell = "";
      if (hasInv) {
        if (!(f.materials || []).length) {
          invCell = '<td class="num">—</td>';
        } else {
          var craftCnt = Infinity, missList = [];
          (f.materials || []).forEach(function (mm) {
            var have = state.inv[mm.name] || 0;
            craftCnt = Math.min(craftCnt, Math.floor(have / mm.qty));
            if (have < mm.qty) missList.push(esc(I.matName(mm.name)) + "×" + (mm.qty - have));
          });
          if (craftCnt > 0 && isFinite(craftCnt)) {
            var totDiff = r.diff == null ? "" : '<br><span class="' + (r.diff >= 0 ? "diff-pos" : "diff-neg") + '">' +
              (r.diff > 0 ? "+" : "") + (r.diff * craftCnt) + "</span>";
            invCell = '<td class="num">' + craftCnt + I.t(" 件", "x") + totDiff + "</td>";
          } else {
            invCell = '<td class="num"><span class="alias">' + I.t("缺 ", "Need ") + missList.slice(0, 2).join(joiner) +
              (missList.length > 2 ? "…" : "") + "</span></td>";
          }
        }
      }
      return "<tr><td>" + (i + 1) + '</td><td class="name">' + esc(I.itemName(f)) + alias + "</td>" +
        '<td class="cat">' + esc(I.cat(f.category) || "—") + (f.set ? "<br>" + esc(I.set(f.set)) : "") + "</td>" +
        '<td class="mats">' + mats + "</td>" +
        '<td class="num">' + (r.cost == null ? "—" : r.cost) + "</td>" +
        '<td class="num">' + (f.sell_price == null ? "—" : f.sell_price) + "</td>" +
        '<td class="num">' + diff + "</td>" +
        '<td class="num rate' + (r.rate != null && r.rate < 0 ? " diff-neg" : "") + '">' +
          fmtRate(r.rate) + "</td>" +
        '<td class="num">' + (r.perUnit == null ? "—" :
          (Math.round(r.perUnit * 100) / 100)) + "</td>" +
        "<td>" + badge + "</td>" +
        invCell +
        (showSources ? '<td class="src">' + sourceCell(f) + "</td>" : "") +
        "</tr>";
    }).join("") || '<tr><td colspan="' + (10 + (hasInv ? 1 : 0) + (showSources ? 1 : 0)) + '" class="empty">' +
      I.t("没有符合条件的成品，试着放宽筛选。", "No matching items. Try relaxing your filters.") + "</td></tr>";

    var notes = [];
    if (state.mats.length && state.mode === "only")
      notes.push(I.t("「只用" + state.mats.join("、") + "」= 配方材料全部来自所选材料。",
        "Only using: " + state.mats.map(I.matName).join(", ") + "."));
    if (state.tag) notes.push(I.t("「只用" + state.tag + "类」= 所有材料都属于" + state.tag + "大类。",
      "Category filter: " + I.tag(state.tag) + " only."));
    if (state.single) notes.push(I.t("单一材料配方：只消耗一种材料。", "Single-material recipes only."));
    notes.push(I.t("点击任意材料名可反查用途；利润率相同已按差价排序，实际刷钱还要看材料稀缺度与配方是否已解锁。",
      "Click any material name to reverse-lookup uses. Ties in margin are sorted by profit; actual farming efficiency depends on material scarcity and blueprint unlocks."));
    $("note").textContent = notes.join(" ");
    renderChips();
    renderInvChips();
    syncPreset();
    writeURL();
  }

  function addMaterial(name) {
    name = (name || "").trim();
    if (!name) return;
    var mat = resolveMat(name);
    if (!mat) {
      // 输入不存在的材料不生成无效 chip（会筛出 0 条还看不出原因），保留输入并提示
      $("matMsg").textContent = tagSet[name]
        ? I.t("「" + name + "」是材料大类，点上面的「只用" + name + "类」快捷筛选吧。",
              "\"" + name + "\" is a category—use the preset buttons above.")
        : I.t("没有「" + name + "」这种材料，从下拉里选一个吧。",
              "Unknown material \"" + name + "\". Pick one from the dropdown.");
      return;
    }
    // 手动加 chip 时清掉 preset 的 tag/single，避免隐形交集筛选
    state.tag = ""; state.single = false;
    $("matMsg").textContent = "";
    if (state.mats.indexOf(mat.name_zh) < 0) state.mats.push(mat.name_zh);
    $("matInput").value = "";
    clearPresetActive();
    render();
  }
  function clearPresetActive() {
    Array.prototype.forEach.call($("presets").querySelectorAll("button"), function (b) {
      b.classList.remove("active");
    });
  }

  // 搜索框用 input、选择/勾选框用 change，避免同一操作触发两次 render
  $("q").addEventListener("input", render);
  ["category", "sort", "onlyNormal", "onlyCalc", "showSources"].forEach(function (id) {
    $(id).addEventListener("change", render);
  });
  $("matMode").addEventListener("change", function () {
    state.mode = $("matMode").value; clearPresetActive(); render();
  });
  $("matAdd").addEventListener("click", function () { addMaterial($("matInput").value); });
  $("matInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); addMaterial($("matInput").value); }
  });
  $("matChips").addEventListener("click", function (e) {
    var m = e.target.getAttribute && e.target.getAttribute("data-remove");
    if (!m) return;
    state.mats = state.mats.filter(function (x) { return x !== m; });
    clearPresetActive();
    render();
  });
  $("dir").addEventListener("click", function () {
    state.desc = !state.desc;
    $("dir").textContent = state.desc ? I.t("↓ 高→低", "↓ High→Low") : I.t("↑ 低→高", "↑ Low→High");
    render();
  });
  $("presets").addEventListener("click", function (e) {
    if (e.target.tagName !== "BUTTON") return;
    var preset = e.target.getAttribute("data-preset") || "all";
    state.tag = ""; state.single = false; state.mats = [];
    if (preset.indexOf("only:") === 0) {
      state.mats = [preset.slice(5)]; state.mode = "only"; $("matMode").value = "only";
    } else if (preset.indexOf("tag:") === 0) {
      state.tag = preset.slice(4);
    } else if (preset === "single") {
      state.single = true;
    }
    clearPresetActive();
    e.target.classList.add("active");
    render();
  });
  $("tbody").addEventListener("click", function (e) {
    var m = e.target.getAttribute && e.target.getAttribute("data-lookup-mat");
    if (m) openMatLookup(m);
  });
  function addInv() {
    if (!$("invMat") || !$("invQty")) return;
    var name = ($("invMat").value || "").trim();
    var m = resolveMat(name);
    var qty = parseInt($("invQty").value, 10);
    if (!m) {
      if ($("invMsg")) $("invMsg").textContent = I.t("没有「" + name + "」这种材料，从下拉里选一个吧。",
        "Unknown material \"" + name + "\". Pick one from the dropdown.");
      return;
    }
    if (!isFinite(qty) || qty <= 0) {
      if ($("invMsg")) $("invMsg").textContent = I.t("数量请输入大于 0 的整数。", "Enter a positive integer quantity.");
      return;
    }
    if ($("invMsg")) $("invMsg").textContent = "";
    state.inv[m.name_zh] = qty;
    $("invMat").value = "";
    saveInv(); render();
  }
  if ($("invAdd")) $("invAdd").addEventListener("click", addInv);
  if ($("invMat")) $("invMat").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); addInv(); }
  });
  if ($("invQty")) $("invQty").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); addInv(); }
  });
  if ($("onlyCraftable")) $("onlyCraftable").addEventListener("change", render);
  if ($("invClear")) $("invClear").addEventListener("click", function () {
    state.inv = {};
    if ($("invMsg")) $("invMsg").textContent = "";
    saveInv(); render();
  });
  if ($("invChips")) $("invChips").addEventListener("click", function (e) {
    var m = e.target.getAttribute && e.target.getAttribute("data-inv-remove");
    if (!m) return;
    delete state.inv[m];
    saveInv(); render();
  });

  readURL();
  $("dir").textContent = state.desc ? I.t("↓ 高→低", "↓ High→Low") : I.t("↑ 低→高", "↑ Low→High");
  render();
  I.onChange(function () {
    $("dir").textContent = state.desc ? I.t("↓ 高→低", "↓ High→Low") : I.t("↑ 低→高", "↑ Low→High");
    syncLocalizedControls();
    if ($("furnitureMain") && !$("furnitureMain").hidden) updateFurnitureStats();
    render();
  });
})();
