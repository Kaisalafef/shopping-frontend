/* ==========================================================================
   category_icons.js  —  أيقونات الأقسام (Tabler Icons)
   --------------------------------------------------------------------------
   ملف مشترك بين: صفحة إضافة المنتج + لوحة الرئيسية (admin/client)
   - يوفّر window.CategoryIcons:
       .html(icon)                  -> <i class="ti ti-..."></i> لعرض أيقونة القسم
       .toClass(icon)               -> كلاسات الأيقونة (يدعم القيم القديمة fa-...)
       .renderPicker(grid, opts)    -> يرسم شبكة اختيار الأيقونات مجمّعة بعناوين
   - القيمة المحفوظة في قاعدة البيانات بالشكل:  "ti ti-shirt"
   - الأيقونات القديمة (Font Awesome) تبقى تعمل وتُحوَّل تلقائياً إن وُجد مقابل لها.
   يتطلب تحميل:
   <link rel="stylesheet"
         href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.54.0/dist/tabler-icons.min.css">
   ========================================================================== */
(function (global) {
  "use strict";

  const PREFIX = "ti ti-";

  /* ------------------------------------------------------------------
     الأيقونات مجمّعة حسب نوع القسم (أسماء Tabler بدون البادئة)
     ------------------------------------------------------------------ */
  const GROUPS = [
    { title: "الأزياء والملابس", icons: [
      "shirt", "shirt-sport", "jacket", "hanger", "hanger-2", "shoe", "sock",
      "needle-thread", "yarn", "ironing-3"
    ]},
    { title: "حقائب وإكسسوارات", icons: [
      "shopping-bag", "paper-bag", "backpack", "luggage", "wallet",
      "eyeglass", "eyeglass-2", "sunglasses", "device-watch"
    ]},
    { title: "مجوهرات وساعات", icons: [
      "diamond", "diamonds", "rings", "crown", "clock", "hourglass",
      "stopwatch", "certificate"
    ]},
    { title: "نساء ورجال وأطفال", icons: [
      "woman", "man", "baby-carriage", "baby-bottle", "horse-toy",
      "balloon", "cube", "mood-kid", "puzzle"
    ]},
    { title: "الجمال والعناية", icons: [
      "perfume", "spray", "razor", "razor-electric", "massage", "cut",
      "scissors", "brush", "droplet", "bottle", "sparkles", "flower",
      "bath", "mood-smile", "dental"
    ]},
    { title: "الإلكترونيات", icons: [
      "device-mobile", "device-tablet", "device-laptop", "device-desktop",
      "device-tv", "headphones", "device-airpods", "device-speaker", "camera",
      "video", "keyboard", "mouse", "cpu", "usb", "printer", "router",
      "bluetooth", "wifi", "battery-4", "plug", "bulb", "device-sim",
      "device-mobile-charging", "microphone", "server"
    ]},
    { title: "الألعاب", icons: [
      "device-gamepad-2", "device-gamepad-3", "dice-5", "poker-chip",
      "brand-steam", "headset", "chess"
    ]},
    { title: "المنزل والأثاث", icons: [
      "home", "sofa", "armchair", "bed", "table", "lamp", "lamp-2", "door",
      "window", "candle", "toilet-paper"
    ]},
    { title: "الأجهزة المنزلية", icons: [
      "wash-machine", "fridge", "microwave", "air-conditioning", "blender",
      "cooker"
    ]},
    { title: "المطبخ", icons: [
      "tools-kitchen-2", "tools-kitchen", "soup", "glass-full", "cup", "mug",
      "bowl-chopsticks", "coffee"
    ]},
    { title: "الطعام والمشروبات", icons: [
      "apple", "carrot", "lemon", "cherry", "grape", "meat", "fish", "egg",
      "cheese", "bread", "wheat", "salad", "pizza", "burger", "ice-cream-2",
      "cake", "cookie", "candy", "milk", "beer"
    ]},
    { title: "الرياضة", icons: [
      "barbell", "run", "swimming", "bike", "yoga", "stretching", "treadmill",
      "karate", "golf", "skateboard", "ball-football", "ball-basketball",
      "ball-volleyball", "ball-tennis", "ball-baseball", "ball-bowling",
      "trophy", "medal"
    ]},
    { title: "السيارات والمركبات", icons: [
      "car", "car-suv", "truck", "motorbike", "scooter", "bus", "steering-wheel",
      "engine", "gas-station", "battery-automotive", "wheel", "car-crash",
      "plane", "ship"
    ]},
    { title: "الأدوات والصيانة", icons: [
      "tool", "tools", "hammer", "hammer-drill", "ladder", "nut", "paint",
      "settings"
    ]},
    { title: "الطاقة والكهرباء", icons: [
      "bolt", "solar-panel", "battery-charging", "plug-connected"
    ]},
    { title: "الكتب والقرطاسية", icons: [
      "book", "books", "notebook", "school", "pencil", "ruler-2", "calculator",
      "writing", "abc", "language", "bookmark", "paperclip"
    ]},
    { title: "الفن والهوايات", icons: [
      "palette", "guitar-pick", "music", "microphone-2", "camera-selfie",
      "movie", "masks-theater", "mask"
    ]},
    { title: "الحيوانات الأليفة", icons: [
      "paw", "dog", "cat", "bone", "feather", "pig", "horse", "spider"
    ]},
    { title: "الحدائق والزراعة", icons: [
      "plant", "plant-2", "leaf", "tree", "trees", "seeding", "cactus", "sun",
      "shovel", "wood", "mountain", "tent", "campfire"
    ]},
    { title: "الصحة والطب", icons: [
      "heartbeat", "first-aid-kit", "pill", "pills", "stethoscope", "vaccine",
      "bandage", "wheelchair", "medical-cross", "thermometer", "eye", "hospital"
    ]},
    { title: "المكتب والأعمال", icons: [
      "briefcase", "id", "file-text", "folder", "clipboard", "stack"
    ]},
    { title: "السفر والرحلات", icons: [
      "beach", "umbrella-2", "compass", "map-pin"
    ]},
    { title: "عام ومتنوع", icons: [
      "gift", "box", "package", "tag", "tags", "shopping-cart", "basket",
      "building-store", "star", "heart", "flame", "percentage", "discount-2",
      "category-2", "layout-grid", "apps"
    ]}
  ];

  /* لا نكرر الأيقونة نفسها في أكثر من مجموعة */
  (function dedupe() {
    const seen = new Set();
    GROUPS.forEach((g) => {
      g.icons = g.icons.filter((n) => (seen.has(n) ? false : (seen.add(n), true)));
    });
  })();

  /* ------------------------------------------------------------------
     تحويل أيقونات Font Awesome القديمة المحفوظة سابقاً إلى مقابلها في Tabler
     (المفتاح: اسم FA بدون fa-، القيمة: اسم Tabler)
     ------------------------------------------------------------------ */
  const LEGACY_MAP = {
    "shirt": "shirt", "person-dress": "woman", "person-dress-burst": "woman",
    "person": "man", "vest": "jacket", "vest-patches": "jacket",
    "user-tie": "briefcase", "hat-cowboy": "hanger", "mitten": "hanger",
    "scarf": "hanger", "socks": "sock", "shoe-prints": "shoe", "boot": "shoe",
    "glasses": "eyeglass", "ring": "rings", "gem": "diamond",
    "bag-shopping": "shopping-bag", "handbag": "shopping-bag", "wallet": "wallet",
    "baby": "mood-kid", "baby-carriage": "baby-carriage", "child": "mood-kid",
    "puzzle-piece": "puzzle", "gamepad": "device-gamepad-2", "shapes": "category-2",
    "spray-can-sparkles": "spray", "wand-magic-sparkles": "sparkles",
    "heart": "heart", "face-smile": "mood-smile", "hand": "massage",
    "bottle-droplet": "bottle", "pump-soap": "droplet", "scissors": "scissors",
    "laptop": "device-laptop", "mobile": "device-mobile",
    "mobile-screen": "device-mobile", "mobile-screen-button": "device-mobile",
    "tablet-screen-button": "device-tablet", "desktop": "device-desktop",
    "headphones": "headphones", "headphones-simple": "headphones",
    "camera": "camera", "video": "video", "tv": "device-tv",
    "keyboard": "keyboard", "computer-mouse": "mouse", "microchip": "cpu",
    "memory": "cpu", "hard-drive": "server", "usb": "usb", "plug": "plug",
    "battery-full": "battery-4", "house": "home", "couch": "sofa", "bed": "bed",
    "chair": "armchair", "table": "table", "kitchen-set": "tools-kitchen-2",
    "blender": "blender", "mug-hot": "coffee", "utensils": "tools-kitchen-2",
    "plate-wheat": "soup", "faucet": "droplet", "lightbulb": "bulb",
    "fan": "air-conditioning", "vacuum": "brush", "burger": "burger",
    "pizza-slice": "pizza", "apple-whole": "apple", "carrot": "carrot",
    "lemon": "lemon", "ice-cream": "ice-cream-2", "cake-candles": "cake",
    "bottle-water": "bottle", "wine-glass": "glass-full", "dumbbell": "barbell",
    "person-running": "run", "person-swimming": "swimming",
    "person-biking": "bike", "basketball": "ball-basketball",
    "futbol": "ball-football", "volleyball": "ball-volleyball",
    "baseball": "ball-baseball", "football": "ball-football",
    "table-tennis-paddle-ball": "ball-tennis", "medal": "medal",
    "trophy": "trophy", "car": "car", "car-side": "car", "car-rear": "car",
    "truck": "truck", "van-shuttle": "bus", "motorcycle": "motorbike",
    "bicycle": "bike", "scooter": "scooter", "gas-pump": "gas-station",
    "car-battery": "battery-automotive", "wrench": "tool", "clock": "clock",
    "stopwatch": "stopwatch", "hourglass": "hourglass", "crown": "crown",
    "book": "book", "book-open": "books", "bookmark": "bookmark",
    "graduation-cap": "school", "school": "school", "pencil": "pencil",
    "pen": "pencil", "pen-nib": "writing", "calculator": "calculator",
    "ruler": "ruler-2", "palette": "palette", "paintbrush": "brush",
    "music": "music", "guitar": "guitar-pick", "microphone": "microphone",
    "camera-retro": "camera", "film": "movie", "chess": "chess", "dice": "dice-5",
    "dog": "dog", "cat": "cat", "fish": "fish", "dove": "feather",
    "horse": "horse", "seedling": "seeding", "leaf": "leaf", "tree": "tree",
    "spa": "flower", "wheat-awn": "wheat", "sun": "sun",
    "screwdriver-wrench": "tools", "hammer": "hammer", "screwdriver": "tools",
    "toolbox": "tool", "gears": "settings", "bolt": "bolt", "gift": "gift",
    "box": "box", "box-open": "package", "tag": "tag", "tags": "tags",
    "cart-shopping": "shopping-cart", "basket-shopping": "basket",
    "store": "building-store", "shop": "building-store", "star": "star",
    "fire": "flame", "percent": "percentage"
  };

  /* ------------------------------------------------------------------
     أدوات
     ------------------------------------------------------------------ */
  // تنظيف القيمة: حروف/أرقام/مسافات/شرطات فقط (القيمة تدخل في class="")
  const sanitize = (s) => String(s == null ? "" : s).trim().replace(/[^a-z0-9\s_-]/gi, "");

  // يعيد كلاسات الأيقونة الجاهزة للعرض، أو "" إن لم توجد قيمة
  function toClass(icon) {
    const v = sanitize(icon);
    if (!v) return "";

    // أيقونة Tabler: "ti ti-shirt" أو "ti-shirt"
    if (/(^|\s)ti-/.test(v)) {
      return /(^|\s)ti(\s|$)/.test(v) ? v : "ti " + v;
    }

    // أيقونة Font Awesome قديمة: "fa-solid fa-shirt" / "fa-shirt" / "shirt"
    const tokens = v.split(/\s+/);
    const name = tokens[tokens.length - 1].replace(/^fa-/, "");
    if (LEGACY_MAP[name]) return PREFIX + LEGACY_MAP[name];

    const hasStyle = tokens.some((t) => /^(fas|far|fab|fa-solid|fa-regular|fa-brands)$/.test(t));
    const cls = tokens.slice(0, -1).concat("fa-" + name).join(" ");
    return (hasStyle ? "" : "fas ") + cls;
  }

  function html(icon) {
    const cls = toClass(icon);
    return cls ? `<i class="${cls}" aria-hidden="true"></i>` : "";
  }

  // أنماط الشبكة المجمّعة (تُحقن مرة واحدة حتى لا نعدّل ملفي CSS)
  function injectStyles() {
    if (document.getElementById("category-icons-style")) return;
    const st = document.createElement("style");
    st.id = "category-icons-style";
    st.textContent = `
      .icons-grid.icons-grid--grouped{display:block;max-height:310px;padding:0;overscroll-behavior:contain;scrollbar-width:thin}
      .icons-grid--grouped .icon-group{display:flex;flex-wrap:wrap;gap:8px;padding:0 10px 14px}
      .icons-grid--grouped .icon-group-title{flex:0 0 calc(100% + 20px);position:sticky;top:0;z-index:2;margin:0 -10px 2px;padding:10px 12px 8px;background:#f9fafb;color:#00093f;font-size:.8rem;font-weight:800;line-height:1.4;border-bottom:1px solid rgba(0,9,63,.08)}
      .icons-grid--grouped .icon-option i{font-size:1.45rem;line-height:1;pointer-events:none}
      .icons-grid--grouped .icon-option:focus-visible{outline:3px solid #ff9700;outline-offset:2px}
      @media (prefers-reduced-motion:reduce){.icons-grid--grouped .icon-option{transition:none!important}}
    `;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------------
     رسم شبكة الاختيار
     grid: عنصر .icons-grid
     opts: { selected: "ti ti-shirt" | قيمة قديمة | "", onSelect(value) }
     القيمة المختارة تُخزَّن أيضاً في grid.dataset.selectedIcon
     ------------------------------------------------------------------ */
  function renderPicker(grid, opts) {
    if (!grid) return;
    const o = opts || {};
    const selected = o.selected || "";
    const selectedCls = toClass(selected);

    injectStyles();
    grid.classList.add("icons-grid--grouped");
    grid.innerHTML = "";
    grid.dataset.selectedIcon = selected;

    let activeBtn = null;

    GROUPS.forEach((group) => {
      const section = document.createElement("div");
      section.className = "icon-group";

      const title = document.createElement("div");
      title.className = "icon-group-title";
      title.textContent = group.title;
      section.appendChild(title);

      group.icons.forEach((name) => {
        const value = PREFIX + name;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "icon-option";
        btn.title = name;
        btn.setAttribute("aria-label", group.title + ": " + name);
        btn.setAttribute("aria-pressed", "false");
        btn.innerHTML = `<i class="${value}" aria-hidden="true"></i>`;

        if (selectedCls && selectedCls === value) {
          btn.classList.add("active");
          btn.setAttribute("aria-pressed", "true");
          activeBtn = btn;
        }

        btn.addEventListener("click", () => {
          grid.querySelectorAll(".icon-option.active").forEach((b) => {
            b.classList.remove("active");
            b.setAttribute("aria-pressed", "false");
          });
          btn.classList.add("active");
          btn.setAttribute("aria-pressed", "true");
          grid.dataset.selectedIcon = value;
          if (typeof o.onSelect === "function") o.onSelect(value);
        });

        section.appendChild(btn);
      });
      grid.appendChild(section);
    });

    // اجعل الأيقونة المحددة ظاهرة عند فتح نافذة التعديل
    if (activeBtn) {
      requestAnimationFrame(() => {
        try { grid.scrollTop += activeBtn.getBoundingClientRect().top - grid.getBoundingClientRect().top - 70; } catch (e) { /* ignore */ }
      });
    }
  }

  global.CategoryIcons = {
    PREFIX,
    GROUPS,
    all: () => GROUPS.reduce((a, g) => a.concat(g.icons.map((n) => PREFIX + n)), []),
    toClass,
    html,
    renderPicker
  };
})(window);
