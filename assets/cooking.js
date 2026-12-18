(function () {
  var I = window.PP_I18N || {
    isEn: function () { return false; },
    t: function (z) { return z; },
    onChange: function () {},
    KIND_EN: {}, TOOL_EN: {}, QUALITY_EN: {},
    itemName: function (o) { return (o && o.name_zh) || ""; },
    ingName: function (z) { return z || ""; },
    tag: function (z) { return z || ""; },
    unlock: function (z) { return z || ""; },
    buff: function (z) { return z || ""; },
    slot: function (z) { return z || ""; }
  };
  var data = window.PP_COOKING || { recipes: [], ingredients: [], meta: {} };
  var $ = function (id) { return document.getElementById(id); };
  function safeReplace(url) {
    try { history.replaceState(null, "", url); } catch (e) { /* file:// 本地打开时 URL 不同步 */ }
  }
  var SHOP = { "肉": 1, "蛋": 1, "奶": 1 };
  var KIND = { normal: "已核验", secret: "秘方", freestyle: "什锦保底", festival_suspect: "节日/测试嫌疑" };
  var state = { tag: "", single: false, noshop: false, desc: true, mats: [], mode: "includeAll" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function sellPrice(r, mult) {
    if (r.price_beginner == null) return null;
    return Math.floor((r.price_beginner * mult + 50) / 100); // half-up，避免浮点/银行家舍入
  }

  var rows = data.recipes.map(function (r) {
    var comboNames = (r.cheapest_combo || []).map(function (c) { return c.name; });
    var slotText = (r.slots || []).join(" + ");
    return { r: r, comboNames: comboNames, slotText: slotText,
      hasShop: comboNames.some(function (n) { return SHOP[n]; }) ||
        (r.slots || []).some(function (s) { return s === "肉" || s === "蛋" || s === "奶"; }) };
  });

  // 厨具 + 食材 datalist（槽位品类 + 最便宜组合 + 全部107种具体食材）
  var tools = {}, mats = {}, ingByName = {};
  rows.forEach(function (x) {
    if (x.r.tool) tools[x.r.tool] = 1;
    (x.r.slots || []).forEach(function (s) { mats[s] = 1; });
    x.comboNames.forEach(function (n) { mats[n] = 1; });
    (x.r.slot_tags || []).forEach(function (t) { mats[t] = 1; });
  });
  var slotTagSet = {}, ingredientNames = {};
  rows.forEach(function (x) {
    (x.r.slot_tags || []).forEach(function (t) { slotTagSet[t] = 1; });
  });
  (data.ingredients || []).forEach(function (i) {
    ingredientNames[i.name_zh] = 1;
    ingByName[i.name_zh] = i;
    mats[i.name_zh] = 1;
  });

  function ingMatchesSlot(ing, slotStr) {
    if (!ing || !slotStr) return false;
    var tags = ing.tags || [];
    var hasTag = function (t) { return tags.indexOf(t) >= 0; };
    var clean = slotStr.replace(/^(?:紫色品质|金色品质|特等品质的|珍稀品质的)\s*/g, "").trim();
    if (slotStr.indexOf("金色") >= 0) {
      if (ing.name_zh.indexOf("梦幻果王") < 0 && ing.name_zh.indexOf("金色") < 0 && ing.name_zh !== clean) return false;
    }
    if (slotStr.indexOf("紫色品质") >= 0 || slotStr.indexOf("珍稀") >= 0) {
      var isPurpleBio = (hasTag("鱼") || hasTag("海鲜")) && ing.sell_price != null && ing.sell_price >= 30;
      if (ing.name_zh.indexOf("紫色") < 0 && !isPurpleBio && ing.name_zh !== clean) return false;
    }
    if (ing.name_zh === clean || ing.name_zh.indexOf(clean) >= 0) return true;
    if (clean.indexOf("任意") >= 0 || clean.indexOf("素菜或荤菜") >= 0 || clean.indexOf("素食食材 或 荤食食材") >= 0) return true;
    if (clean === "水果 或 鲜花") return hasTag("水果") || hasTag("鲜花");
    if (clean === "鱼" || clean === "鱼类" || clean === "淡水鱼" || clean === "海鱼") return hasTag("鱼");
    if (clean === "海鲜") return hasTag("海鲜");
    if (clean === "虾") return hasTag("虾类");
    if (clean === "蟹") return hasTag("蟹类");
    if (clean === "贝") return hasTag("贝类");
    if (clean === "龙虾") return hasTag("龙虾");
    if (clean === "海胆") return hasTag("海胆");
    if (clean === "水果") return hasTag("水果");
    if (clean === "蔬菜") return hasTag("蔬菜");
    if (clean === "谷物") return hasTag("谷物");
    if (clean === "鲜花") return hasTag("鲜花");
    if (clean === "蘑菇" || clean === "菇类") return hasTag("菇类");
    if (clean === "竹笋") return ing.name_zh === "竹笋";
    if (clean.indexOf("荤食") >= 0) return hasTag("荤食");
    return false;
  }

  function ingOppPrice(ing, nameFallback, bioMult, cropMult) {
    if (!ing) return null;
    if (SHOP[ing.name_zh] || (ing.tags || []).indexOf("商店食材") >= 0) return ing.buy_price || 10;
    if (ing.sell_price == null) return null;
    var tags = ing.tags || [];
    var p = ing.sell_price;
    if (bioMult !== 1 && (tags.indexOf("鱼") >= 0 || tags.indexOf("海鲜") >= 0)) {
      return Math.floor((p * Math.round(bioMult * 100) + 50) / 100);
    }
    if (cropMult !== 1 && tags.indexOf("作物") >= 0) {
      return Math.floor((p * Math.round(cropMult * 100) + 50) / 100);
    }
    return p;
  }
  Object.keys(tools).sort().forEach(function (t) {
    var o = document.createElement("option"); o.value = t; o.textContent = I.isEn() ? (I.TOOL_EN[t] || t) : t; $("ctool").appendChild(o);
  });
  var cmatResolve = {};
  Object.keys(mats).forEach(function (m) {
    cmatResolve[m] = m;
    var disp = ingByName[m] ? I.ingName(m) : (slotTagSet[m] ? I.tag(m) : I.slot(m));
    if (disp) cmatResolve[disp.toLowerCase()] = m;
    if (ingByName[m] && ingByName[m].name_en) cmatResolve[ingByName[m].name_en.toLowerCase()] = m;
  });
  function displayCMat(m) {
    if (!I.isEn()) return m;
    if (ingByName[m]) return I.ingName(m);
    if (slotTagSet[m]) return I.tag(m);
    var sl = I.slot(m);
    return sl !== m ? sl : I.ingName(m);
  }
  function syncLocalizedControls() {
    if ($("ctool") && $("ctool").querySelectorAll) {
      Array.prototype.forEach.call($("ctool").querySelectorAll("option"), function (o) {
        if (o.value) o.textContent = I.isEn() ? (I.TOOL_EN[o.value] || o.value) : o.value;
      });
    }
    if ($("cmatList")) {
      var sorted = Object.keys(mats).sort(function (a, b) {
        return I.isEn() ? displayCMat(a).localeCompare(displayCMat(b), "en") : a.localeCompare(b, "zh");
      });
      $("cmatList").innerHTML = "";
      sorted.forEach(function (m) {
        var o = document.createElement("option");
        o.value = displayCMat(m);
        $("cmatList").appendChild(o);
      });
    }
  }
  syncLocalizedControls();

  function readURL() {
    var p = new URLSearchParams(location.search);
    if (p.get("cq")) $("cq").value = p.get("cq");
    if (p.get("ctool") && tools[p.get("ctool")]) $("ctool").value = p.get("ctool");
    if (["100", "110", "115", "120"].indexOf(p.get("cprof")) >= 0)
      $("cprof").value = p.get("cprof");
    if (["diff", "rate", "star", "strength", "perDough", "cost"].indexOf(p.get("csort")) >= 0)
      $("csort").value = p.get("csort");
    if (["includeAll", "includeAny", "exclude", "only"].indexOf(p.get("cmode")) >= 0) {
      state.mode = p.get("cmode"); $("cmatMode").value = state.mode;
    }
    if (p.get("cmats")) {
      var seenMat = {};
      state.mats = p.get("cmats").split(",").map(function (x) { return x.trim(); })
        .filter(function (x) {
          if (!mats[x] || seenMat[x]) return false;
          seenMat[x] = 1; return true;
        });
    }
    if (p.get("ctag") && slotTagSet[p.get("ctag")]) state.tag = p.get("ctag");
    if (p.get("csingle") === "1") state.single = true;
    if (p.get("cnoshop") === "1") state.noshop = true;
    if (p.get("call") === "1") $("conlyNormal").checked = false;
    if (p.get("cstar")) $("cstarReward").value = p.get("cstar");
    if (p.get("cfee")) $("cstarFee").value = p.get("cfee");
    if ($("cbioStar") && ["1", "1.1", "1.3"].indexOf(p.get("cbio")) >= 0) $("cbioStar").value = p.get("cbio");
    if ($("ccropMult") && ["1", "0.5", "0.8", "1.5", "2"].indexOf(p.get("ccrop")) >= 0) $("ccropMult").value = p.get("ccrop");
    if (p.get("casc") === "1") { state.desc = false; $("cdir").textContent = I.t("↑ 低→高", "↑ Low→High"); }
  }
  function writeURL() {
    var p = new URLSearchParams(location.search);
    ["cq","ctool","cprof","csort","cmode","cmats","ctag","csingle","cnoshop","call","cstar","cfee","cbio","ccrop","casc"]
      .forEach(function (k) { p.delete(k); });
    if ($("cq").value.trim()) p.set("cq", $("cq").value.trim());
    if ($("ctool").value) p.set("ctool", $("ctool").value);
    if ($("cprof").value !== "115") p.set("cprof", $("cprof").value);
    if ($("csort").value !== "diff") p.set("csort", $("csort").value);
    if (state.mats.length) p.set("cmats", state.mats.join(","));
    if (state.mode !== "includeAll") p.set("cmode", state.mode);
    if (state.tag) p.set("ctag", state.tag);
    if (state.single) p.set("csingle", "1");
    if (state.noshop) p.set("cnoshop", "1");
    if (!$("conlyNormal").checked) p.set("call", "1");
    if (moneyInput("cstarReward") !== 150) p.set("cstar", String(moneyInput("cstarReward")));
    if (moneyInput("cstarFee") !== 10) p.set("cfee", String(moneyInput("cstarFee")));
    if ($("cbioStar") && $("cbioStar").value !== "1") p.set("cbio", $("cbioStar").value);
    if ($("ccropMult") && $("ccropMult").value !== "1") p.set("ccrop", $("ccropMult").value);
    if (!state.desc) p.set("casc", "1");
    var qs = p.toString();
    safeReplace((qs ? "?" + qs : location.pathname) + (location.hash || ""));
  }
  // 星订单报酬/配送费：非数字、负数按 0，小数取整，上限防天文数字撑爆排版
  function moneyInput(id) {
    var v = parseFloat($(id).value);
    if (!isFinite(v) || v < 0) return 0;
    return Math.min(Math.round(v), 999999999);
  }

  function renderChips() {
    $("cmatChips").innerHTML = state.mats.map(function (m) {
      var lbl = displayCMat(m);
      return '<span class="chip">' + esc(lbl) + ' <button data-remove="' + esc(m) +
        '" title="' + I.t("移除", "Remove") + '" aria-label="' + I.t("移除食材 ", "Remove ") + esc(lbl) + '">×</button></span>';
    }).join("");
  }

  function syncPreset() {
    var want = null;
    if (!state.mats.length && !state.tag && !state.single && !state.noshop) want = "all";
    else if (state.tag && !state.mats.length && !state.single && !state.noshop)
      want = "tag:" + state.tag;
    else if (state.noshop && !state.mats.length && !state.tag && !state.single) want = "noshop";
    else if (state.single && !state.mats.length && !state.tag && !state.noshop) want = "single";
    Array.prototype.forEach.call($("cpresets").querySelectorAll("button"), function (b) {
      var on = b.getAttribute("data-cpreset") === want;
      b.classList.toggle("active", on);
      b.setAttribute && b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function render() {
    $("cmatMsg").textContent = "";
    var q = $("cq").value.trim(), tool = $("ctool").value;
    var mult = parseInt($("cprof").value, 10);
    var sortKey = $("csort").value;
    var starTotal = moneyInput("cstarReward") + moneyInput("cstarFee");
    var onlyNormal = $("conlyNormal").checked;
    var bioMult = $("cbioStar") ? (parseFloat($("cbioStar").value) || 1) : 1;
    var cropMult = $("ccropMult") ? (parseFloat($("ccropMult").value) || 1) : 1;
    var selectedIngs = state.mats.map(function (m) { return ingByName[m]; }).filter(Boolean);
    var allAreIngs = selectedIngs.length === state.mats.length && selectedIngs.length > 0;

    var list = rows.filter(function (x) {
      var r = x.r;
      if (onlyNormal && r.kind !== "normal") return false;
      if (tool && r.tool !== tool) return false;
      if (state.noshop && x.hasShop) return false;
      // 「金色食材」是品质标记不是品类，品类判定里忽略它（真实品类另有 tag）
      var catTags = (r.slot_tags || []).filter(function (t) { return t !== "金色食材"; });
      if (state.tag && !catTags.length) return false;
      if (state.tag && !catTags.every(function (t) {
        return t === state.tag || t === "紫色" + state.tag;
      })) return false;
      if (state.single) {
        var uniq = {}; catTags.forEach(function (t) { uniq[t.replace("紫色", "")] = 1; });
        // 任意槽能放任何品类，不算单一品类
        if (Object.keys(uniq).length !== 1 || uniq["任意食材"]) return false;
      }
      if (state.mats.length) {
        var hay = (r.slots || []).concat(x.comboNames).concat(r.slot_tags || []);
        var has = function (m) { return hay.some(function (h) { return h.indexOf(m) >= 0; }); };
        if (state.mode === "includeAll" && !state.mats.every(has)) return false;
        if (state.mode === "includeAny" && !state.mats.some(has)) return false;
        if (state.mode === "exclude" && state.mats.some(has)) return false;
        if (state.mode === "only") {
          // 口径：最便宜组合、槽位品类、槽位名，或所选具体食材能填满全部槽位
          var byName = x.comboNames.length > 0 && x.comboNames.every(function (n) {
            return state.mats.indexOf(n) >= 0;
          });
          var tags = (r.slot_tags || []).filter(function (t) { return t !== "金色食材"; });
          var byTag = tags.length > 0 && tags.every(function (t) {
            return state.mats.indexOf(t) >= 0 || state.mats.indexOf(t.replace("紫色", "")) >= 0;
          });
          var bySlot = (r.slots || []).length > 0 && r.slots.every(function (sl) {
            return state.mats.indexOf(sl) >= 0;
          });
          var byIngSlot = allAreIngs && (r.slots || []).length > 0 && r.slots.every(function (sl) {
            return selectedIngs.some(function (ing) { return ingMatchesSlot(ing, sl); });
          });
          if (!byName && !byTag && !bySlot && !byIngSlot) return false;
        }
      }
      if (q) {
        var text = [r.name_zh, r.name_en, r.tool, I.TOOL_EN[r.tool] || "", r.unlock, I.unlock(r.unlock),
          r.buff, I.buff(r.buff), r.quality, I.QUALITY_EN[r.quality] || "", x.slotText,
          (r.slots || []).map(I.slot).join(" + "), KIND[r.kind] || "", I.KIND_EN[r.kind] || "",
          x.hasShop ? "含商店食材 商店食材 shop item" : ""]
          .concat(r.aliases || []).concat(x.comboNames).concat(x.comboNames.map(I.ingName))
          .concat(r.slot_tags || []).concat((r.slot_tags || []).map(I.tag))
          .concat((r.provenance || []).map(function (pr) { return pr.source; })).join(" ").toLowerCase();
        var tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
        if (!tokens.every(function (t) { return text.indexOf(t) >= 0; })) return false;
      }
      return true;
    }).map(function (x) {
      var r = x.r;
      var activeCombo = r.cheapest_combo || [];
      var isCustomTrial = false;
      var baseSum = r.price_beginner;
      var cost = r.combo_opportunity_cost;

      // 「只用所选具体食材」且并非原本最便宜组合时，按所选食材实时重算
      if (state.mats.length && state.mode === "only" && allAreIngs && (r.slots || []).length > 0) {
        var origAllSelected = x.comboNames.length > 0 && x.comboNames.every(function (n) {
          return state.mats.indexOf(n) >= 0;
        });
        if (!origAllSelected) {
          var custom = [], cBase = 0, cOpp = 0, valid = true;
          r.slots.forEach(function (sl) {
            var cands = selectedIngs.filter(function (ing) { return ingMatchesSlot(ing, sl); });
            if (!cands.length) { valid = false; return; }
            cands.sort(function (a, b) { return (a.sell_price || 9999) - (b.sell_price || 9999); });
            var pick = cands[0];
            if (pick.sell_price == null) valid = false;
            custom.push({ name: pick.name_zh, base_price: pick.sell_price });
            if (pick.sell_price != null) {
              cBase += pick.sell_price;
              cOpp += ingOppPrice(pick, pick.name_zh, bioMult, cropMult);
            }
          });
          if (valid) {
            activeCombo = custom;
            baseSum = cBase;
            cost = cOpp;
            isCustomTrial = true;
          }
        }
      }

      // 若未走自定义试算但调整了鱼星级或菜市作物倍率，按组合食材重算机会成本
      if (!isCustomTrial && (bioMult !== 1 || cropMult !== 1) && activeCombo.length && cost != null) {
        var adjCost = 0, okAdj = true;
        activeCombo.forEach(function (c) {
          var ing = ingByName[c.name];
          if (ing) {
            var op = ingOppPrice(ing, c.name, bioMult, cropMult);
            if (op == null) okAdj = false;
            else adjCost += op;
          } else if (c.base_price != null) {
            adjCost += SHOP[c.name] ? 10 : c.base_price;
          } else {
            okAdj = false;
          }
        });
        if (okAdj) cost = adjCost;
      }

      var sell = baseSum != null ? Math.floor((baseSum * mult + 50) / 100) : null;
      return {
        x: x, r: r, sell: sell, cost: cost,
        activeCombo: activeCombo, isCustomTrial: isCustomTrial,
        diff: sell != null && cost != null ? sell - cost : null,
        rate: sell != null && cost ? (sell - cost) / cost : null,
        star: cost != null ? starTotal - cost : null,
        strength: r.strength,
        perDough: r.strength != null && sell ? r.strength / sell : null
      };
    });

    list.sort(function (a, b) {
      var av = a[sortKey], bv = b[sortKey];
      if (sortKey === "rate") {
        av = av == null ? null : Math.round(av * 10000);
        bv = bv == null ? null : Math.round(bv * 10000);
      }
      if (av == null && bv == null)
        return I.isEn() ? I.itemName(a.r).localeCompare(I.itemName(b.r), "en") : a.r.name_zh.localeCompare(b.r.name_zh, "zh");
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
      return I.isEn() ? I.itemName(a.r).localeCompare(I.itemName(b.r), "en") : a.r.name_zh.localeCompare(b.r.name_zh, "zh");
    });

    var joiner = I.t("、", ", ");
    $("ccount").textContent = I.isEn()
      ? ("Showing " + list.length + " dishes · Proficiency ×" + (mult / 100) + " · Star Order " + starTotal + " Dough")
      : ("当前显示 " + list.length + " 道 · 熟练度倍率 ×" + (mult / 100) + " · 星订单按 " + starTotal + " 碎钱计");
    $("ctbody").innerHTML = list.map(function (y, i) {
      var r = y.r, x = y.x;
      var combo = (y.activeCombo || []).map(function (c) {
        return '<button type="button" class="mat-link" data-lookup-ing="' + esc(c.name) + '">' +
          esc(I.ingName(c.name)) + "</button>" + (c.base_price != null ? "(" + c.base_price + ")" : "");
      }).join(joiner) || "—";
      if (y.isCustomTrial) combo += ' <span class="alias">' + I.t("（按所选试算）", " (Selected trial)") + "</span>";
      var fmt = function (v) {
        if (v == null) return "—";
        return '<span class="' + (v >= 0 ? "diff-pos" : "diff-neg") + '">' + (v > 0 ? "+" : "") + v + "</span>";
      };
      var kindLbl = I.isEn() ? (I.KIND_EN[r.kind] || r.kind) : (KIND[r.kind] || r.kind);
      var badge = '<span class="badge' + (r.kind === "normal" ? " normal" : "") + '">' + esc(kindLbl) + "</span>";
      badge += ' <span class="badge normal">' + (r.provenance || []).length + I.t(" 来源", " src") + "</span>";
      if (x.hasShop) badge += ' <span class="badge">' + I.t("含商店食材⚠", "Shop Item⚠") + "</span>";
      if (r.quality) badge += ' <span class="badge normal">' + esc(I.isEn() ? (I.QUALITY_EN[r.quality] || r.quality) : r.quality) + "</span>";
      var toolTxt = r.tool ? (I.isEn() ? (I.TOOL_EN[r.tool] || r.tool) : r.tool) : "";
      var slotDisp = (r.slots || []).map(I.slot).join(" + ") || "—";
      return "<tr><td>" + (i + 1) + '</td><td class="name">' + esc(I.itemName(r)) +
        (toolTxt ? '<br><span class="alias">' + esc(toolTxt) + (r.unlock ? " · " + esc(I.unlock(r.unlock)) : "") + "</span>" : "") + "</td>" +
        '<td class="mats">' + esc(slotDisp) + "</td>" +
        '<td class="mats">' + combo + "</td>" +
        '<td class="num">' + (y.cost == null ? "—" : y.cost) + "</td>" +
        '<td class="num">' + (y.sell == null ? "—" : y.sell) + "</td>" +
        '<td class="num">' + fmt(y.diff) + "</td>" +
        '<td class="num">' + fmt(y.star) + "</td>" +
        '<td class="num' + (y.rate != null && y.rate < 0 ? " diff-neg" : "") + '">' +
          (y.rate == null ? "—" :
            (Math.round(y.rate * 10000) / 100).toString().replace(/\.0+$/, "") + "%") + "</td>" +
        '<td class="num">' + (r.strength == null ? "—" : r.strength) + "</td>" +
        '<td class="num">' + (y.perDough == null ? "—" :
          Math.round(y.perDough * 100) / 100) + "</td>" +
        "<td>" + badge + "</td></tr>";
    }).join("") || '<tr><td colspan="12" class="empty">' +
      I.t("没有符合条件的料理，试着放宽筛选。", "No matching dishes. Try relaxing your filters.") + "</td></tr>";

    $("cnote").textContent = I.t(
      "直卖利润 = 售价 − 最便宜组合机会成本；入门档加工基本不增值，掌握 +10% 起才开始赚。星订单利润与菜价无关，用最便宜合格食材交单最划算，但每日接单次数有限。",
      "Direct Profit = Sell − Cheapest combo opportunity cost. Beginner (×1.0) rarely adds value; profit starts at Master (×1.1). Star Order profit is fixed regardless of dish price—use the cheapest valid ingredients."
    );
    renderChips();
    syncPreset();
    if (!$("cookingMain").hidden) writeURL();
  }

  function clearPreset() {
    Array.prototype.forEach.call($("cpresets").querySelectorAll("button"), function (b) {
      b.classList.remove("active");
    });
  }
  function addMat(name) {
    name = (name || "").trim();
    if (!name) return;
    var resolved = mats[name] ? name : (cmatResolve[name.toLowerCase()] || "");
    if (!resolved) {
      $("cmatMsg").textContent = ingredientNames[name]
        ? I.t("「" + name + "」是真实食材，但不在任何菜的槽位/最便宜组合里，当前筛选按最便宜组合算，选下拉里的食材或品类吧。",
              "\"" + name + "\" is not matched to any dish slot.")
        : I.t("没有「" + name + "」这个食材/品类，从下拉里选一个吧。",
              "Unknown ingredient/category \"" + name + "\". Pick one from the dropdown.");
      return;
    }
    state.tag = ""; state.single = false; state.noshop = false;
    $("cmatMsg").textContent = "";
    if (state.mats.indexOf(resolved) < 0) state.mats.push(resolved);
    $("cmatInput").value = "";
    clearPreset(); render();
  }

  // 搜索/数字框用 input、选择/勾选框用 change，避免同一操作触发两次 render
  ["cq", "cstarReward", "cstarFee"].forEach(function (id) {
    $(id).addEventListener("input", render);
  });
  ["cstarReward", "cstarFee"].forEach(function (id) {
    $(id).addEventListener("change", function () {
      $(id).value = String(moneyInput(id)); render();
    });
  });
  ["ctool", "cprof", "csort", "conlyNormal"].forEach(function (id) {
    $(id).addEventListener("change", render);
  });
  ["cbioStar", "ccropMult"].forEach(function (id) {
    if ($(id)) $(id).addEventListener("change", render);
  });
  $("ctbody").addEventListener("click", function (e) {
    var ingName = e.target.getAttribute && e.target.getAttribute("data-lookup-ing");
    if (!ingName || !window.PP_OPEN_LOOKUP) return;
    var ing = ingByName[ingName] || { name_zh: ingName, sell_price: null, tags: [] };
    var mult = parseInt($("cprof").value, 10);
    var uses = rows.filter(function (x) {
      return x.comboNames.indexOf(ingName) >= 0 ||
        (ingByName[ingName] && (x.r.slots || []).some(function (sl) { return ingMatchesSlot(ingByName[ingName], sl); }));
    }).map(function (x) {
      var r = x.r, sell = sellPrice(r, mult), cost = r.combo_opportunity_cost;
      var diff = sell != null && cost != null ? sell - cost : null;
      return { r: r, diff: diff, sell: sell, cost: cost, direct: x.comboNames.indexOf(ingName) >= 0 };
    }).sort(function (a, b) {
      if (a.diff == null && b.diff == null) return 0;
      if (a.diff == null) return 1;
      if (b.diff == null) return -1;
      return b.diff - a.diff;
    });
    var meta = I.isEn()
      ? ("Base sell: " + (ing.sell_price != null ? ing.sell_price + " Dough" : "N/A") +
        ((ing.tags && ing.tags.length) ? " · Tags: " + ing.tags.map(I.tag).join(", ") : "") +
        " · Usable in " + uses.length + " dishes (at ×" + (mult / 100) + ")")
      : ("直卖基础价：" + (ing.sell_price != null ? ing.sell_price + " 碎钱" : "未核到") +
        ((ing.tags && ing.tags.length) ? " · 标签：" + ing.tags.join("、") : "") +
        " · 共有 " + uses.length + " 道菜可用此食材（当前按 ×" + (mult / 100) + " 排）");
    var body = '<table><thead><tr><th>' + I.t("菜名", "Dish") + '</th><th>' + I.t("食材槽位", "Slots") +
      '</th><th class="num">' + I.t("最便宜成本", "Min Cost") + '</th><th class="num">' + I.t("售价", "Sell") +
      '</th><th class="num">' + I.t("直卖利润", "Profit") + '</th><th>' + I.t("匹配", "Match") + '</th></tr></thead><tbody>' +
      uses.map(function (u) {
        var r = u.r;
        var diffHtml = u.diff == null ? "—" : '<span class="' + (u.diff >= 0 ? "diff-pos" : "diff-neg") + '">' + (u.diff > 0 ? "+" : "") + u.diff + "</span>";
        return '<tr><td class="name">' + esc(I.itemName(r)) + '</td><td class="mats">' + esc((r.slots || []).map(I.slot).join(" + ")) +
          '</td><td class="num">' + (u.cost == null ? "—" : u.cost) + '</td><td class="num">' + (u.sell == null ? "—" : u.sell) +
          '</td><td class="num">' + diffHtml + '</td><td><span class="badge normal">' +
          (u.direct ? I.t("最便宜组合", "Cheapest Combo") : I.t("槽位兼容", "Slot Match")) + '</span></td></tr>';
      }).join("") + "</tbody></table>";
    window.PP_OPEN_LOOKUP(I.t("🥘 食材用途反查 · ", "🥘 Ingredient Lookup · ") + I.ingName(ingName), meta, body);
  });
  $("cmatMode").addEventListener("change", function () {
    state.mode = $("cmatMode").value; clearPreset(); render();
  });
  $("cmatAdd").addEventListener("click", function () { addMat($("cmatInput").value); });
  $("cmatInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); addMat($("cmatInput").value); }
  });
  $("cmatChips").addEventListener("click", function (e) {
    var m = e.target.getAttribute && e.target.getAttribute("data-remove");
    if (!m) return;
    state.mats = state.mats.filter(function (x) { return x !== m; });
    clearPreset();
    render();
  });
  $("cdir").addEventListener("click", function () {
    state.desc = !state.desc;
    $("cdir").textContent = state.desc ? I.t("↓ 高→低", "↓ High→Low") : I.t("↑ 低→高", "↑ Low→High");
    render();
  });
  $("cpresets").addEventListener("click", function (e) {
    if (e.target.tagName !== "BUTTON") return;
    var preset = e.target.getAttribute("data-cpreset") || "all";
    state.tag = ""; state.single = false; state.noshop = false; state.mats = [];
    if (preset.indexOf("tag:") === 0) state.tag = preset.slice(4);
    else if (preset === "noshop") state.noshop = true;
    else if (preset === "single") state.single = true;
    clearPreset(); e.target.classList.add("active");
    render();
  });

  var furnitureStats = $("stats") ? $("stats").textContent : "";
  // ---- 页签切换 ----
  function setTab(cooking) {
    $("furnitureControls").hidden = cooking;
    $("furnitureMain").hidden = cooking;
    $("cookingControls").hidden = !cooking;
    $("cookingMain").hidden = !cooking;
    $("tabFurniture").classList.toggle("active", !cooking);
    $("tabCooking").classList.toggle("active", cooking);
    if ($("sub")) $("sub").textContent = cooking
      ? I.t("料理收益 · 售价 = 食材基础价总和 × 熟练度倍率 · 直卖 / 星订单 / 回力气三种去向对比",
            "Cooking Profit · Sell = Base Ingredient Sum × Proficiency · Direct Sell / Star Order / Stamina")
      : I.t("家具制作收益 · 利润率 =（成品售价 − 材料直卖价）÷ 材料直卖价 · 材料价为机会成本（昆虫/鱼按 1★、花卉按基础档）",
            "Furniture Crafting Profit · Margin = (Sell − Material Value) ÷ Material Value · Opportunity Cost (1★ Bugs/Fish, Base Flowers)");
    document.title = cooking
      ? I.t("星布谷地利润实验室 · 料理收益", "Petit Planet Profit Lab · Cooking")
      : I.t("星布谷地利润实验室 · 家具制作收益", "Petit Planet Profit Lab · Furniture");
    $("tabFurniture").setAttribute && $("tabFurniture").setAttribute("aria-selected", cooking ? "false" : "true");
    $("tabCooking").setAttribute && $("tabCooking").setAttribute("aria-selected", cooking ? "true" : "false");
    if (!cooking && $("stats") && window.PP_DATA) {
      var fRowsAll = (window.PP_DATA.furniture || []);
      var fNorm = fRowsAll.filter(function (f) { return f.availability === "normal"; }).length;
      $("stats").textContent = I.isEn()
        ? ("Catalog " + fRowsAll.length + " · Available " + fNorm + " · Materials " + (window.PP_DATA.materials || []).length +
           (window.PP_DATA.meta && window.PP_DATA.meta.generated ? " · Updated " + window.PP_DATA.meta.generated : ""))
        : furnitureStats;
    }
    if (cooking && $("stats")) {
      var verified = rows.filter(function (x) { return x.r.kind === "normal"; }).length;
      $("stats").textContent = I.isEn()
        ? ("Catalog " + rows.length + " · Verified " + verified +
           " · Ingredients " + (data.ingredients || []).length +
           (data.meta && data.meta.generated ? " · Updated " + data.meta.generated : ""))
        : ("母表 " + rows.length + " 道 · 已核验 " + verified +
           " 道 · 食材 " + (data.ingredients || []).length + " 种" +
           (data.meta && data.meta.generated ? " · 数据生成于 " + data.meta.generated : ""));
    }
    if ($("footerText")) $("footerText").textContent = cooking
      ? I.t("非官方玩家工具，与米哈游/HoYoverse 无关。菜谱/厨具/回力气来自 Ask Petit Planet、最便宜组合与售价来自 Ludens（每条出处见 data/recipes.json）；母表 153 道，默认只看已核验 132 道，秘方/什锦保底/节日嫌疑单独标注。筛选条件会同步到网址，可直接分享链接。",
            "Unofficial fan-made tool, not affiliated with miHoYo / HoYoverse. Recipes/cookware/stamina from Ask Petit Planet; cheapest combos & prices from Ludens. Filters sync to the URL for easy sharing.")
      : I.t("非官方玩家工具，与米哈游/HoYoverse 无关。配方来自 GamesDB、售价/分类/取得方式来自木木家具图鉴、材料单价来自 BWiki 等（每条出处见 data/furniture.json 与 data/materials.json）；两库并集 319 条，重合 313 条。活动限定 / 唤舟 / 图鉴没算 / 可获得性未确认的配方默认不进榜，可关掉「只看正常可获得」查看。筛选条件会同步到网址，可直接分享链接。",
            "Unofficial fan-made tool, not affiliated with miHoYo / HoYoverse. Recipes from GamesDB, prices/categories from Mumu DB, material prices from BWiki. Event / Gacha / Uncatalogued / Unconfirmed items are hidden by default. Filters sync to the URL for easy sharing.");
    var p = new URLSearchParams(location.search);
    if (cooking) p.set("tab", "cooking"); else p.delete("tab");
    var qs = p.toString();
    safeReplace((qs ? "?" + qs : location.pathname) + (location.hash || ""));
    if (cooking) render();
  }
  $("tabFurniture").addEventListener("click", function () { setTab(false); });
  $("tabCooking").addEventListener("click", function () { setTab(true); });

  readURL();
  $("cdir").textContent = state.desc ? I.t("↓ 高→低", "↓ High→Low") : I.t("↑ 低→高", "↑ Low→High");
  var tabParam = new URLSearchParams(location.search).get("tab");
  if (tabParam === "cooking") setTab(true);
  else {
    if (tabParam) {
      var p2 = new URLSearchParams(location.search);
      p2.delete("tab");
      var qs2 = p2.toString();
      safeReplace((qs2 ? "?" + qs2 : location.pathname) + (location.hash || ""));
    }
    setTab(false);
    render();
  }
  I.onChange(function () {
    $("cdir").textContent = state.desc ? I.t("↓ 高→低", "↓ High→Low") : I.t("↑ 低→高", "↑ Low→High");
    syncLocalizedControls();
    setTab(!$("cookingMain").hidden);
  });
})();
