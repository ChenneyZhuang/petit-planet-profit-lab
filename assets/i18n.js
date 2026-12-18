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

  var CAT_EN = {
    "书架": "Bookshelf", "书柜": "Bookcase", "书桌": "Desk", "任务道具": "Quest Item",
    "其他": "Other", "其他装置": "Other Device", "农牧装饰": "Farm Decor",
    "单人床": "Single Bed", "单人椅": "Single Chair", "友邻礼物包装纸": "Neighbor Gift Wrap",
    "可赠送礼物": "Giftable Item", "台灯": "Table Lamp", "吊灯": "Chandelier",
    "喷泉": "Fountain", "地板": "Flooring", "地毯": "Rug", "地面装饰": "Ground Decor",
    "坡道": "Ramp", "墙体": "Wall Structure", "墙面": "Wallpaper",
    "壁挂装饰": "Wall Decor", "壁灯": "Wall Lamp", "多人椅": "Sofa / Bench",
    "学术用品": "Study Supplies", "家电": "Appliance", "屏风": "Screen",
    "展示架": "Display Rack", "展示柜": "Display Cabinet", "工具台": "Crafting Table",
    "工具箱": "Toolbox", "工艺品": "Craftwork", "床头柜": "Nightstand",
    "拱门": "Archway", "挂帘": "Curtain", "挂画": "Framed Painting",
    "摇椅": "Rocking Chair", "收纳箱": "Storage Box", "时钟": "Clock",
    "景观植物": "Landscape Plant", "栅栏": "Fence", "桌面装饰": "Tabletop Decor",
    "桥梁": "Bridge", "水井": "Water Well", "水景": "Water Feature",
    "池塘": "Pond", "流理台": "Kitchen Counter", "浴缸": "Bathtub",
    "游乐装饰": "Playground Decor", "玩偶": "Plushie", "生态缸": "Terrarium",
    "盆栽": "Potted Plant", "秋千": "Swing", "窗户": "Window",
    "立灯": "Floor Lamp", "置物柜": "Storage Cabinet", "置物桌": "Side Table",
    "茶几": "Coffee Table", "街道装饰": "Street Decor", "路灯": "Streetlamp",
    "躺椅": "Lounge Chair", "运动器材": "Sports Gear", "遮阳伞": "Parasol",
    "野营装饰": "Camping Decor", "镜子": "Mirror", "顶挂装饰": "Ceiling Decor",
    "餐具": "Tableware", "餐桌": "Dining Table"
  };

  var SET_EN = {
    "不知寒梅套组": "Plum Blossom Set",
    "凉草套组": "Cool Grass Set",
    "向日葵套组": "Sunflower Set",
    "听丰年套组": "Bountiful Year Set",
    "岁岁荣荣套组": "Evergreen Prosperity Set",
    "得闲套组": "Leisurely Bamboo Set",
    "暖家套组": "Cozy Home Set",
    "果果乐套组": "Fruity Joy Set",
    "桃林侠风套组": "Peach Grove Martial Set",
    "毛绒偶憩套组": "Plushie Nook Set",
    "泊光套组": "Mooring Light Set",
    "灿烂星套组": "Radiant Star Set",
    "牧流云套组": "Cloud Pastorale Set",
    "画室套组": "Art Studio Set",
    "绒绒雪丘套组": "Fluffy Snowhill Set",
    "花野栖居套组": "Floral Meadow Set",
    "萤雪岩套组": "Firefly Snowrock Set",
    "落日原套组": "Sunset Plain Set",
    "裁荷套组": "Lotus Breeze Set",
    "野风蒲草套组": "Wild Rush Set",
    "阅读室套组": "Reading Room Set",
    "露芽星套组": "Dewbud Star Set",
    "麦田拾穗套组": "Wheat Harvest Set"
  };

  var TAG_EN = {
    "作物": "Crop", "昆虫": "Bug", "木材": "Wood", "杂物": "Misc",
    "海鲜": "Seafood", "矿石": "Ore", "花卉": "Flower", "鱼": "Fish",
    "商店食材": "Shop Item", "树生水果": "Tree Fruit", "水果": "Fruit",
    "海胆": "Sea Urchin", "荤食": "Meat/Protein", "菇类": "Mushroom",
    "蔬菜": "Vegetable", "虾类": "Shrimp", "蟹类": "Crab",
    "谷物": "Grain", "贝类": "Shellfish", "采集物": "Forage",
    "鲜花": "Flower", "龙虾": "Lobster", "任意食材": "Any Ingredient",
    "竹笋": "Bamboo Shoot", "紫色海鲜": "Purple Seafood",
    "紫色鱼": "Purple Fish", "金色食材": "Gold Ingredient", "蘑菇": "Mushroom"
  };

  var UNLOCK_EN = {
    "自由保底菜": "Freestyle Fallback",
    "秘制 · 云果": "Secret · Yunguo",
    "秘制 · 伊佐奇": "Secret · Isaki",
    "秘制 · 哈佩诺": "Secret · Hapeno",
    "秘制 · 多杰朗": "Secret · Dorjelang",
    "秘制 · 缇卡": "Secret · Tika",
    "秘制 · 萨飞里": "Secret · Safari",
    "秘制 · 蛮蛮": "Secret · Manman"
  };

  var BUFF_BASE_EN = {
    "大力播洒": "Watering Power",
    "大力敲伐": "Chopping Power",
    "快乐传递": "Joy Spread",
    "快速翻土": "Fast Tilling",
    "轻盈潜行": "Light Sneak",
    "钓鱼之力": "Fishing Power"
  };
  var TIER_EN = { "一阶": "I", "二阶": "II", "三阶": "III" };

  var SOURCE_EN = {
    "万象收藏奖励 等 2 种": "Collection Reward & 1 more",
    "云果赠礼获得": "Yunguo Gift",
    "伊佐奇特别玩法获得": "Isaki Special Activity",
    "伊佐奇赠礼获得": "Isaki Gift",
    "创想卡制作": "Blueprint Crafting",
    "友邻纪念礼获得": "Neighbor Keepsake",
    "哈佩诺赠礼获得": "Hapeno Gift",
    "在星屿与友邻游戏获得": "Play with Neighbors on Starlet",
    "多杰朗赠礼获得": "Dorjelang Gift",
    "完成友邻事件": "Neighbor Event",
    "完成友邻亲密度事项": "Neighbor Affinity Task",
    "完成相关备忘事项": "Memo Task Reward",
    "开启塔法星海旅行惊喜箱可能获得": "Tafa Star-Sea Mystery Box",
    "开启沐雪季星海旅行惊喜箱可能获得": "Snowfall Star-Sea Mystery Box",
    "开启禾夏星海旅行惊喜箱可能获得": "Harvest Summer Mystery Box",
    "手工图桌制作": "DIY Bench Crafting",
    "星海唤舟获得": "Star-Sea Boat Gacha",
    "格连商店购买": "Glenn's Shop",
    "热贝尔赠礼获得": "Rebel Gift",
    "络米电视购": "Lomi TV Shopping",
    "绵朵莉赠礼获得": "Medoli Gift",
    "缇卡赠礼获得": "Tika Gift",
    "萨飞里赠礼获得": "Safari Gift",
    "蛮蛮赠礼获得": "Manman Gift",
    "铲子挖取获得": "Shovel Digging",
    "阿奇宝藏获得": "Aqi's Treasure",
    "鹤玉赠礼获得": "Heyu Gift"
  };

  var SLOT_BASE_EN = {
    "水果": "Fruit", "水果类": "Fruit", "鲜花": "Flower",
    "水果 或 鲜花": "Fruit or Flower",
    "素菜或荤菜": "Veg or Meat",
    "素食食材 或 荤食食材": "Veg or Meat",
    "荤食食材": "Meat/Protein",
    "鱼": "Fish", "鱼类": "Fish", "淡水鱼": "Freshwater Fish", "海鱼": "Saltwater Fish",
    "海鲜": "Seafood", "虾": "Shrimp", "蟹": "Crab", "贝类": "Shellfish",
    "龙虾": "Lobster", "海胆": "Sea Urchin",
    "蔬菜": "Vegetable", "谷物": "Grain", "谷物类": "Grain",
    "菇类": "Mushroom", "蘑菇": "Mushroom", "竹笋": "Bamboo Shoot",
    "红色水果": "Red Fruit", "绿色水果": "Green Fruit", "黄色水果": "Yellow Fruit", "蓝色水果": "Blue Fruit",
    "红色蔬菜": "Red Veg", "绿色蔬菜": "Green Veg", "黄色蔬菜": "Yellow Veg",
    "水稻": "Rice", "稻米": "Rice", "凤梨": "Pineapple", "马铃薯": "Potato", "百香果": "Passion Fruit"
  };

  var matNameCache = null, ingNameCache = null;
  function getMatMap() {
    if (!matNameCache) {
      matNameCache = {};
      var arr = (window.PP_DATA && window.PP_DATA.materials) || [];
      arr.forEach(function (m) { if (m.name_en) matNameCache[m.name_zh] = m.name_en; });
    }
    return matNameCache;
  }
  function getIngMap() {
    if (!ingNameCache) {
      ingNameCache = {};
      var arr = (window.PP_COOKING && window.PP_COOKING.ingredients) || [];
      arr.forEach(function (i) { if (i.name_en) ingNameCache[i.name_zh] = i.name_en; });
    }
    return ingNameCache;
  }

  var CROP_BASE_EN = {
    "小麦": "Wheat", "水稻": "Rice", "辣椒": "Pepper", "大蒜": "Garlic",
    "火龙果": "Dragon Fruit", "番茄": "Tomato", "甜瓜": "Melon", "百香果": "Passion Fruit",
    "土豆": "Potato", "菠萝": "Pineapple", "卷心菜": "Cabbage", "玉米": "Corn",
    "草莓": "Strawberry", "黄瓜": "Cucumber", "胡萝卜": "Carrot", "茄子": "Eggplant",
    "蓝莓": "Blueberry"
  };
  var ING_ALIAS_EN = {
    "松球鱼": "Golden Pinecone Fish",
    "紫色海扇蛤": "Purple Scallop",
    "女神鸟尾蛤": "Venus Cockle",
    "斑马虾蛄": "Zebra Mantis Shrimp",
    "火焰海胆": "Flame Sea Urchin",
    "皇帝星斑": "Emperor Star Grouper",
    "紫礁螯虾": "Purple Reef Crayfish",
    "红斑新岩瓷蟹": "Red-Spotted Porcelain Crab",
    "酪梨": "Avocado",
    "蘑菇": "Mushroom"
  };
  function normTwCrop(s) {
    return s.replace("高丽菜", "卷心菜").replace("马铃薯", "土豆")
      .replace("小黄瓜", "黄瓜").replace("凤梨", "菠萝");
  }

  function itemName(obj) {
    if (!obj) return "";
    return lang === "en" ? (obj.name_en || obj.name_zh || "") : (obj.name_zh || "");
  }
  function matName(zh) {
    if (!zh || lang !== "en") return zh || "";
    return getMatMap()[zh] || zh;
  }
  function ingName(zh) {
    if (!zh || lang !== "en") return zh || "";
    var map = getIngMap();
    if (map[zh]) return map[zh];
    if (ING_ALIAS_EN[zh]) return ING_ALIAS_EN[zh];
    var norm = normTwCrop(zh);
    if (map[norm]) return map[norm];
    if (norm.indexOf("梦幻果王") === 0) {
      var b1 = norm.slice(4);
      return "Dreamy King " + (CROP_BASE_EN[b1] || map[b1] || b1);
    }
    if (norm.indexOf("瘦小") === 0) {
      var b2 = norm.slice(2);
      return "Stunted " + (CROP_BASE_EN[b2] || b2);
    }
    if (norm.indexOf("奇异") === 0) {
      var b3 = norm.slice(2);
      return "Strange " + (CROP_BASE_EN[b3] || b3);
    }
    return getMatMap()[zh] || zh;
  }
  function cat(zh) { return (!zh || lang !== "en") ? (zh || "") : (CAT_EN[zh] || zh); }
  function set(zh) { return (!zh || lang !== "en") ? (zh || "") : (SET_EN[zh] || zh); }
  function tag(zh) { return (!zh || lang !== "en") ? (zh || "") : (TAG_EN[zh] || zh); }
  function unlock(zh) { return (!zh || lang !== "en") ? (zh || "") : (UNLOCK_EN[zh] || zh); }
  function source(zh) { return (!zh || lang !== "en") ? (zh || "") : (SOURCE_EN[zh] || zh); }
  function buff(zh) {
    if (!zh || lang !== "en") return zh || "";
    var parts = zh.split(/\s+/);
    if (parts.length === 2 && BUFF_BASE_EN[parts[0]] && TIER_EN[parts[1]]) {
      return BUFF_BASE_EN[parts[0]] + " " + TIER_EN[parts[1]];
    }
    return zh;
  }
  function slot(zh) {
    if (!zh || lang !== "en") return zh || "";
    var prefix = "";
    var rest = zh;
    if (rest.indexOf("紫色品质 ") === 0) { prefix = "Purple "; rest = rest.slice(5); }
    else if (rest.indexOf("金色品质 ") === 0) { prefix = "Gold "; rest = rest.slice(5); }
    else if (rest.indexOf("珍稀品质的") === 0) { prefix = "Rare "; rest = rest.slice(5); }
    else if (rest.indexOf("特等品质的") === 0) { prefix = "Prime "; rest = rest.slice(5); }
    var base = SLOT_BASE_EN[rest] || getIngMap()[rest] || getMatMap()[rest] || TAG_EN[rest] || rest;
    return prefix + base;
  }

  function applyStatic() {
    var en = lang === "en";
    if (document.documentElement) document.documentElement.lang = en ? "en" : "zh-CN";
    var h1 = document.querySelector && document.querySelector("header h1");
    if (h1) h1.textContent = en ? "🌿 Petit Planet Profit Lab" : "🌿 星布谷地利润实验室";
    setText("langToggle", en ? "中文" : "EN");
    setAttr("langToggle", "title", en ? "Switch to Chinese" : "Switch language");
    setAttr("langToggle", "aria-label", en ? "Switch to Chinese" : "Switch to English");
    setText("tabFurniture", en ? "🪑 Furniture" : "🪑 家具");
    setText("tabCooking", en ? "🍳 Cooking" : "🍳 料理");

    var tabsNav = document.querySelector && document.querySelector("nav.tabs");
    if (tabsNav) tabsNav.setAttribute("aria-label", en ? "Calculator tabs" : "计算模块");
    var fWrap = document.querySelector && document.querySelector("#furnitureMain .table-wrap");
    if (fWrap) fWrap.setAttribute("aria-label", en ? "Furniture crafting profit table" : "家具制作收益排行表");
    var cWrap = document.querySelector && document.querySelector("#cookingMain .table-wrap");
    if (cWrap) cWrap.setAttribute("aria-label", en ? "Cooking profit table" : "料理收益排行表");
    var dlgClose = document.querySelector && document.querySelector("#matLookupDialog .dlg-close");
    if (dlgClose) dlgClose.setAttribute("aria-label", en ? "Close" : "关闭");

    // 家具控件
    setAttr("q", "placeholder", en ? "Search item / material / set / source…" : "搜索成品 / 材料 / 套组 / 取得方式…");
    setAttr("q", "aria-label", en ? "Search" : "搜索");
    setAttr("category", "aria-label", en ? "Category" : "分类");
    setAttr("sort", "aria-label", en ? "Sort by" : "排序");
    setAttr("dir", "title", en ? "Toggle sort order" : "切换升降序");
    setAttr("matMode", "aria-label", en ? "Material filter mode" : "材料筛选方式");
    setAttr("matInput", "aria-label", en ? "Select material" : "选择材料");
    setAttr("invMat", "aria-label", en ? "Hand-held material name" : "手头材料名");
    setAttr("invQty", "aria-label", en ? "Hand-held material quantity" : "手头材料数量");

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
    setAttr("matInput", "placeholder", en ? "Material name (e.g. Broken Wood, Frostpine)…" : "输入材料名，如 碎木、寒松木、铁矿石…");
    setText("matAdd", en ? "＋ Add" : "＋ 加入筛选");

    var invSum = document.querySelector && document.querySelector("#invBox summary");
    if (invSum) invSum.textContent = en
      ? "🎒 Hand-held Materials (enter 1–5 materials to check craftable count & profit)"
      : "🎒 手头材料试算（选填 1~5 样你刚刷到的材料，算能做几件与总差价）";
    setAttr("invMat", "placeholder", en ? "Material name (e.g. Frostpine)…" : "材料名，如 寒松木、碎木…");
    setText("invAdd", en ? "＋ Add Stock" : "＋ 加入库存");
    setLabelText("onlyCraftable", en ? "Craftable only" : "只看手头够做");
    setText("invClear", en ? "Clear" : "清空库存");

    var fPresets = {
      all: ["不限", "All"], "only:碎木": ["🪵 只用碎木", "🪵 Broken Wood Only"],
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
    setAttr("cq", "aria-label", en ? "Search cooking" : "搜索料理");
    setAttr("ctool", "aria-label", en ? "Cookware" : "厨具");
    setAttr("cprof", "aria-label", en ? "Proficiency" : "熟练度");
    setAttr("csort", "aria-label", en ? "Sort dishes by" : "料理排序");
    setAttr("cdir", "title", en ? "Toggle sort order" : "切换升降序");
    setAttr("cbioStar", "aria-label", en ? "Fish/Seafood star" : "鱼海鲜星级");
    setAttr("ccropMult", "aria-label", en ? "Crop market multiplier" : "作物菜市倍率");
    setAttr("cmatMode", "aria-label", en ? "Ingredient filter mode" : "食材筛选方式");
    setAttr("cmatInput", "aria-label", en ? "Select ingredient" : "选择食材");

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
    setAttr("cmatInput", "placeholder", en ? "Ingredient / category (e.g. Fish, Black Tilapia, Strawberry)…" : "输入食材名，如 鱼、海鲜、肉、小麦…");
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
    QUALITY_EN: QUALITY_EN,
    itemName: itemName,
    matName: matName,
    ingName: ingName,
    cat: cat,
    set: set,
    tag: tag,
    unlock: unlock,
    buff: buff,
    source: source,
    slot: slot
  };
})();
