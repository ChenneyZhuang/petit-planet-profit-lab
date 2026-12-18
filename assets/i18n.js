(function () {
  var host = (location && location.hostname) || "";
  var hostDefault = (host.indexOf("petit.") === 0 || host.indexOf("en.") === 0) ? "en" : "zh";
  var urlLang = new URLSearchParams((location && location.search) || "").get("lang");
  var lang = (urlLang === "en" || urlLang === "zh") ? urlLang : hostDefault;
  var listeners = [];

  function $(id) { return document.getElementById(id); }
  function setText(id, text) { var el = $(id); if (el) el.textContent = text; }
  function setAttr(id, attr, val) { var el = $(id); if (el) el.setAttribute(attr, val); }
  function setSelOpt(id, val, text) {
    var sel = $(id);
    if (!sel || !sel.querySelectorAll) return;
    Array.prototype.forEach.call(sel.querySelectorAll("option"), function (o) {
      if (o.value === val) o.textContent = text;
    });
  }
  function setLabelText(inputId, text) {
    var inp = $(inputId);
    if (!inp || !inp.parentNode || !inp.parentNode.childNodes) return;
    var nodes = inp.parentNode.childNodes;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].nodeType === 3 && nodes[i].nodeValue.trim()) {
        nodes[i].nodeValue = (i === 0 ? text + " " : " " + text);
        return;
      }
    }
  }

  var AVAIL_EN = {
    normal: "Available", event: "Event", gacha: "Gacha",
    uncatalogued: "Uncatalogued", unconfirmed: "Unconfirmed", quest: "Quest"
  };
  var KIND_EN = {
    normal: "Verified", secret: "Secret", freestyle: "Freestyle", festival_suspect: "Festival/Test?"
  };
  var TOOL_EN = { "煮锅": "Pot", "烤箱": "Oven", "榨汁机": "Juicer" };
  var QUALITY_EN = { "普通": "Common", "紫色珍稀": "Purple Rare", "金色梦幻": "Gold Dreamy" };

  function applyStatic() {
    var en = lang === "en";
    if (document.documentElement) document.documentElement.lang = en ? "en" : "zh-CN";
    var h1 = document.querySelector && document.querySelector("header h1");
    if (h1) h1.textContent = en ? "🌿 Petit Planet Profit Lab" : "🌿 星布谷地利润实验室";
    setText("langToggle", en ? "中文" : "EN");
    setAttr("langToggle", "aria-label", en ? "Switch to Chinese" : "Switch to English");
    setText("tabFurniture", en ? "🪑 Furniture" : "🪑 家具");
    setText("tabCooking", en ? "🍳 Cooking" : "🍳 料理");

    // 家具控件
    setAttr("q", "placeholder", en ? "Search item / material / set / source…" : "搜索成品 / 材料 / 套组 / 取得方式…");
    setSelOpt("category", "", en ? "All categories" : "全部分类");
    setSelOpt("sort", "rate", en ? "By Profit %" : "按利润率");
    setSelOpt("sort", "diff", en ? "By Profit" : "按单次差价");
    setSelOpt("sort", "perUnit", en ? "By Profit / Mat" : "按每份材料差价");
    setSelOpt("sort", "cost", en ? "By Mat Cost" : "按材料价");
    setSelOpt("sort", "sell", en ? "By Sell Price" : "按售价");
    setLabelText("onlyNormal", en ? "Available only" : "只看正常可获得");
    setLabelText("onlyCalc", en ? "Calculable only" : "只看可算利润");
    setLabelText("showSources", en ? "Show sources" : "显示来源对比");
    setSelOpt("matMode", "only", en ? "Only selected" : "只用所选材料");
    setSelOpt("matMode", "includeAll", en ? "Include all" : "包含全部所选材料");
    setSelOpt("matMode", "includeAny", en ? "Include any" : "包含任一所选材料");
    setSelOpt("matMode", "exclude", en ? "Exclude selected" : "排除所选材料");
    setAttr("matInput", "placeholder", en ? "Material name (e.g. 碎木, 寒松木)…" : "输入材料名，如 碎木、寒松木、铁矿石…");
    setText("matAdd", en ? "＋ Add" : "＋ 加入筛选");

    var invSum = document.querySelector && document.querySelector("#invBox summary");
    if (invSum) invSum.textContent = en
      ? "🎒 Hand-held Materials (enter 1–5 materials to check craftable count & profit)"
      : "🎒 手头材料试算（选填 1~5 样你刚刷到的材料，算能做几件与总差价）";
    setAttr("invMat", "placeholder", en ? "Material name…" : "材料名，如 寒松木、碎木…");
    setText("invAdd", en ? "＋ Add Stock" : "＋ 加入库存");
    setLabelText("onlyCraftable", en ? "Craftable only" : "只看手头够做");
    setText("invClear", en ? "Clear" : "清空库存");

    var fPresets = {
      all: ["不限", "All"], "only:碎木": ["🪵 只用碎木", "🪵 Scrap Wood Only"],
      "only:寒松木": ["❄️ 只用寒松木", "❄️ Frostpine Only"], "tag:木材": ["只用木材类", "Wood Only"],
      single: ["单一材料配方", "Single Material"], "tag:矿石": ["⛏️ 只用矿石类", "Ore Only"],
      "tag:花卉": ["🌸 只用花卉类", "Flower Only"], "tag:昆虫": ["🦋 只用昆虫类", "Bug Only"]
    };
    if ($("presets")) {
      var lbl = $("presets").querySelector && $("presets").querySelector(".preset-label");
      if (lbl) lbl.textContent = en ? "Presets:" : "快捷筛选：";
      Array.prototype.forEach.call($("presets").querySelectorAll("button"), function (b) {
        var k = b.getAttribute("data-preset");
        if (fPresets[k]) b.textContent = en ? fPresets[k][1] : fPresets[k][0];
      });
    }
    var fTh = document.querySelectorAll && document.querySelectorAll("#furnitureMain thead th");
    var fThText = en
      ? ["#", "Item", "Category / Set", "Materials", "Mat Cost", "Sell", "Profit", "Margin", "Profit/Mat", "Status", "Craftable / Total", "Sources"]
      : ["#", "成品", "分类 / 套组", "制作材料", "材料价", "售价", "差价", "利润率", "每份差价", "标记", "手头可做 / 总差价", "来源对比"];
    for (var i = 0; i < fTh.length && i < fThText.length; i++) fTh[i].textContent = fThText[i];

    // 料理控件
    setAttr("cq", "placeholder", en ? "Search dish / ingredient / buff…" : "搜索菜名 / 食材 / 增益…");
    setSelOpt("ctool", "", en ? "All cookware" : "全部厨具");
    setSelOpt("cprof", "100", en ? "Beginner ×1.0" : "入门 ×1.0");
    setSelOpt("cprof", "110", en ? "Master ×1.1" : "掌握 ×1.1");
    setSelOpt("cprof", "115", en ? "Proficient ×1.15" : "熟练 ×1.15");
    setSelOpt("cprof", "120", en ? "Perfect ×1.2" : "完美 ×1.2");
    setSelOpt("csort", "diff", en ? "By Direct Profit" : "按直卖利润");
    setSelOpt("csort", "rate", en ? "By Margin %" : "按直卖利润率");
    setSelOpt("csort", "star", en ? "By Star Order" : "按星订单利润");
    setSelOpt("csort", "strength", en ? "By Stamina" : "按回力气");
    setSelOpt("csort", "perDough", en ? "By Stamina/Coin" : "按力气/碎钱");
    setSelOpt("csort", "cost", en ? "By Ing Cost" : "按食材价");
    setLabelText("cstarReward", en ? "Star Order" : "星订单报酬");
    setLabelText("cstarFee", en ? "Delivery" : "配送费");
    setLabelText("cbioStar", en ? "Fish/Seafood" : "鱼/海鲜");
    setLabelText("ccropMult", en ? "Crop Market" : "菜市作物");
    setSelOpt("ccropMult", "1", en ? "Base ×1.0" : "基础 ×1.0");
    setSelOpt("ccropMult", "0.5", en ? "Low ×0.5" : "低价 ×0.5");
    setSelOpt("ccropMult", "0.8", en ? "Soft ×0.8" : "偏低 ×0.8");
    setSelOpt("ccropMult", "1.5", en ? "High ×1.5" : "高价 ×1.5");
    setSelOpt("ccropMult", "2", en ? "Surge ×2.0" : "暴涨 ×2.0");
    setLabelText("conlyNormal", en ? "Verified 132 only" : "只看已核验132道");
    setSelOpt("cmatMode", "includeAll", en ? "Include all" : "包含全部所选食材");
    setSelOpt("cmatMode", "includeAny", en ? "Include any" : "包含任一所选食材");
    setSelOpt("cmatMode", "exclude", en ? "Exclude selected" : "排除所选食材");
    setSelOpt("cmatMode", "only", en ? "Only selected" : "只用所选食材");
    setAttr("cmatInput", "placeholder", en ? "Ingredient / category (e.g. 鱼, 罗非鱼, 草莓)…" : "输入食材名，如 鱼、海鲜、肉、小麦…");
    setText("cmatAdd", en ? "＋ Add" : "＋ 加入筛选");
    var cPresets = {
      all: ["不限", "All"], "tag:鱼": ["🐟 只用鱼类槽", "🐟 Fish Slots"],
      "tag:海鲜": ["🦐 只用海鲜槽", "🦐 Seafood Slots"], noshop: ["🚫 不用商店食材", "🚫 No Shop Items"],
      "tag:水果": ["🍎 只用水果槽", "🍎 Fruit Slots"], single: ["单一品类", "Single Category"]
    };
    if ($("cpresets")) {
      var clbl = $("cpresets").querySelector && $("cpresets").querySelector(".preset-label");
      if (clbl) clbl.textContent = en ? "Presets:" : "快捷筛选：";
      Array.prototype.forEach.call($("cpresets").querySelectorAll("button"), function (b) {
        var k = b.getAttribute("data-cpreset");
        if (cPresets[k]) b.textContent = en ? cPresets[k][1] : cPresets[k][0];
      });
    }
    setText("cPolicyNote", en
      ? "Cost basis: Ludens cheapest combo base prices. Shop meat/egg/milk cost 10 to buy (count as 2 in dish price). Sell = round(base sum × proficiency). Market crop prices, fish stars & Dreamy King fruits shift actual profit."
      : "利润口径：以 Ludens「最便宜食材组合」基础价为机会成本，商店肉/蛋/奶按买入 10 计（计入菜价仅 2）；售价=round(食材基础价总和×熟练度倍率)。作物当日菜市价、鱼/海鲜星级、梦幻果王实际价值都会改变实际利润；图鉴另有固定档价 10/20/50 口径，见审计报告。");
    var cTh = document.querySelectorAll && document.querySelectorAll("#cookingMain thead th");
    var cThText = en
      ? ["#", "Dish", "Slots", "Cheapest Combo", "Ing Cost", "Sell", "Direct Profit", "Star Order", "Margin", "Stamina", "Stam/Coin", "Status"]
      : ["#", "菜名", "食材槽位", "最便宜组合", "食材价", "售价", "直卖利润", "星订单利润", "直卖利润率", "回力气", "力气/碎钱", "标记"];
    for (var j = 0; j < cTh.length && j < cThText.length; j++) cTh[j].textContent = cThText[j];
  }

  function setLang(next) {
    lang = next === "en" ? "en" : "zh";
    try {
      var p = new URLSearchParams(location.search);
      if (lang === hostDefault) p.delete("lang"); else p.set("lang", lang);
      var qs = p.toString();
      history.replaceState(null, "", (qs ? "?" + qs : location.pathname) + (location.hash || ""));
    } catch (e) { /* 忽略 */ }
    applyStatic();
    listeners.forEach(function (fn) { fn(lang); });
  }

  if ($("langToggle")) {
    $("langToggle").addEventListener("click", function () {
      setLang(lang === "en" ? "zh" : "en");
    });
  }
  applyStatic();

  window.PP_I18N = {
    isEn: function () { return lang === "en"; },
    t: function (zh, en) { return lang === "en" ? en : zh; },
    applyStatic: applyStatic,
    onChange: function (fn) { listeners.push(fn); },
    AVAIL_EN: AVAIL_EN,
    KIND_EN: KIND_EN,
    TOOL_EN: TOOL_EN,
    QUALITY_EN: QUALITY_EN
  };
})();
