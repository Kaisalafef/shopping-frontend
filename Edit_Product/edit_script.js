(function () {
  "use strict";

  // ===== Config =====
  const API_BASE = "https://api.tasswek.com/api";
  const REDIRECT_AFTER_SAVE = "/Proudcts/Products.html?role=admin";
  const MAX_IMAGES = 12;
  const MAX_SIZES = 30;
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

  const COLORS = [
    { label: "أسود", value: "black" }, { label: "أبيض", value: "white" },
    { label: "أحمر", value: "red" }, { label: "أزرق", value: "blue" },
    { label: "أخضر", value: "green" }, { label: "أصفر", value: "yellow" },
    { label: "رمادي", value: "gray" }, { label: "بيج", value: "beige" },
    { label: "بني", value: "brown" }, { label: "وردي", value: "pink" },
    { label: "بنفسجي", value: "purple" }, { label: "برتقالي", value: "orange" },
    { label: "زيتي", value: "olive" }, { label: "فضي", value: "silver" },
    { label: "ذهبي", value: "gold" }, { label: "تركوازي", value: "turquoise" },
    { label: "كحلي", value: "navy" }, { label: "لافندر", value: "lavender" },
    { label: "زمردي", value: "emerald" }, { label: "عنابي", value: "maroon" },
    { label: "كستنائي", value: "chestnut" },
  ];
  // أسماء غير معروفة لـ CSS: درجة تقريبية للمعاينة فقط
  const COLOR_FALLBACK_HEX = { emerald: "#50C878", chestnut: "#954535" };
  const dotColor = (v) => COLOR_FALLBACK_HEX[v] || v || "";

  const SIZE_SUGGESTIONS = ["S", "M", "L", "XL", "XXL", "3XL", "38", "40", "42", "44"];

  const state = {
    productId: null,
    loaded: false,
    categories: [],
    existing: [],   // { id, url, color, originalColor, removed, editable }
    added: [],      // { uid, file, url, color }
    uid: 0,
    sizes: [],      // ["S", "M", ...]
    exchangeRate: null,
  };

  const $ = (id) => document.getElementById(id);
  const els = {};

  // ===== Toast =====
  function showToast(msg, type = "success") {
    const box = $("toast-box");
    if (!box) return;
    const icons = {
      success: "fa-circle-check",
      error: "fa-circle-xmark",
      warning: "fa-triangle-exclamation",
    };
    const toast = document.createElement("div");
    toast.classList.add("toast", type);

    const icon = document.createElement("i");
    icon.className = `fa-solid ${icons[type] || icons.success}`;
    const text = document.createElement("span");
    text.textContent = msg;

    toast.append(icon, text);
    box.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("hide");
      toast.addEventListener("animationend", () => toast.remove());
    }, 4000);
  }

  // ===== Exchange rate hint =====
  async function loadExchangeRate() {
    try {
      const res = await fetch(`${API_BASE}/exchange-rate`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.exchangeRate = Number(data.rate) || null;
    } catch (err) {
      console.error("Failed to load exchange rate:", err);
      state.exchangeRate = null;
    } finally {
      updateCurrencyHint();
    }
  }

  function updateCurrencyHint() {
    if (!els.price || !els.currency || !els.currencyHint) return;
    const value = parseFloat(els.price.value);
    els.currencyHint.classList.remove("show-conversion");

    if (els.currency.value === "USD") {
      if (!isNaN(value) && value > 0 && state.exchangeRate) {
        const syp = (value * state.exchangeRate).toLocaleString("ar-SY", { maximumFractionDigits: 0 });
        els.currencyHint.textContent = `سيظهر للزبون تلقائياً بما يعادل ${syp} ل.س (حسب سعر الصرف الحالي)`;
        els.currencyHint.classList.add("show-conversion");
      } else {
        els.currencyHint.textContent = "سيتم تحويل هذا السعر تلقائياً إلى الليرة السورية عند عرضه للزبون";
      }
    } else {
      els.currencyHint.textContent = "السعر سيُعرض للزبون بالليرة السورية كما هو مُدخل";
    }
  }

  // ===== Categories (من الـ API، مثل صفحة الإضافة) =====
  async function loadCategories() {
    const select = els.category;
    select.disabled = true;
    select.innerHTML = `<option value="" disabled selected>جاري تحميل الفئات...</option>`;
    try {
      const res = await fetch(`${API_BASE}/categories`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.categories = Array.isArray(data) ? data : data.data || [];

      select.innerHTML = `<option value="" disabled selected>اختر الفئة...</option>`;
      state.categories.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat.id;
        opt.textContent = cat.name;
        select.appendChild(opt);
      });
    } catch (err) {
      console.error("Failed to load categories:", err);
      select.innerHTML = `<option value="" disabled selected>تعذر تحميل الفئات</option>`;
      showToast("تعذر تحميل قائمة الفئات، حاول تحديث الصفحة", "error");
    } finally {
      select.disabled = false;
    }
  }

  function selectProductCategory(product) {
    const cat = product.category;
    let id = product.category_id ?? (cat && typeof cat === "object" ? cat.id : null);

    if (id == null) {
      const name = typeof cat === "string" ? cat : cat && cat.name;
      const match = state.categories.find((c) => c.name === name || c.slug === name);
      if (match) id = match.id;
    }
    if (id != null) els.category.value = String(id);
  }

  // ===== Images =====
  const activeExisting = () => state.existing.filter((i) => !i.removed);
  const activeCount = () => activeExisting().length + state.added.length;

  function renderSkeleton() {
    els.imagesList.classList.remove("hidden");
    els.imagesList.innerHTML = Array.from({ length: 3 })
      .map(() => `<div class="image-card is-skeleton" aria-hidden="true"><div class="image-card__thumb"></div><div class="image-card__color"></div></div>`)
      .join("");
  }

  function buildImageCard(item, kind, n, isMain) {
    const isNew = kind === "new";
    const removed = !isNew && item.removed;
    const locked = !isNew && !item.editable;

    const card = document.createElement("div");
    card.className =
      "image-card" + (isMain ? " is-main" : "") + (removed ? " is-removed" : "") + (isNew ? " is-new" : "");

    card.innerHTML = `
      <div class="image-card__thumb">
        <img alt="معاينة الصورة ${n}">
        ${isMain ? '<span class="image-card__badge">رئيسية</span>' : ""}
        ${isNew ? '<span class="image-card__tag">جديدة</span>' : ""}
        ${removed ? '<div class="image-card__removed-note">ستُحذف عند الحفظ</div>' : ""}
        ${locked ? "" : `<button type="button" class="image-card__remove${removed ? " is-undo" : ""}"
            aria-label="${removed ? "تراجع عن إزالة الصورة" : "إزالة الصورة"} ${n}"
            title="${removed ? "تراجع" : "إزالة"}">${removed ? '<i class="fas fa-rotate-left"></i>' : "&times;"}</button>`}
      </div>
      <div class="image-card__color">
        <span class="color-dot is-none" aria-hidden="true"></span>
        <select class="form-select" aria-label="لون الصورة ${n}" ${removed || locked ? "disabled" : ""}>
          <option value="">بدون لون</option>
          ${COLORS.map((c) => `<option value="${c.value}"${c.value === item.color ? " selected" : ""}>${c.label}</option>`).join("")}
        </select>
      </div>`;

    card.querySelector("img").src = item.url;

    const dot = card.querySelector(".color-dot");
    const select = card.querySelector("select");
    const paintDot = () => {
      const c = dotColor(item.color);
      dot.style.background = c;
      dot.classList.toggle("is-none", !c);
    };
    paintDot();
    select.onchange = (e) => { item.color = e.target.value; paintDot(); };

    const btn = card.querySelector(".image-card__remove");
    if (btn) {
      btn.onclick = () => {
        if (isNew) {
          URL.revokeObjectURL(item.url);
          state.added = state.added.filter((x) => x.uid !== item.uid);
        } else {
          item.removed = !item.removed;
        }
        renderImages();
      };
    }
    return card;
  }

  function renderImages() {
    els.imagesList.innerHTML = "";
    const mainRef = activeExisting()[0] || state.added[0] || null;
    let n = 0;

    state.existing.forEach((item) => els.imagesList.appendChild(buildImageCard(item, "existing", ++n, item === mainRef)));
    state.added.forEach((item) => els.imagesList.appendChild(buildImageCard(item, "new", ++n, item === mainRef)));

    const total = state.existing.length + state.added.length;
    els.imagesList.classList.toggle("hidden", total === 0);
    els.imagesCount.textContent = activeCount();
    els.imagesError.classList.toggle("hidden", !state.loaded || activeCount() > 0);
  }

  function addImages(fileList) {
    let skipped = 0;
    for (const file of Array.from(fileList || [])) {
      if (!file.type.startsWith("image/")) { skipped++; continue; }
      if (activeCount() >= MAX_IMAGES) {
        showToast(`الحد الأقصى ${MAX_IMAGES} صورة لكل منتج`, "warning");
        break;
      }
      state.added.push({ uid: ++state.uid, file, color: "", url: URL.createObjectURL(file) });
    }
    if (skipped) showToast(`تم تجاهل ${skipped} ملف لأنه ليس صورة`, "warning");
    renderImages();
  }

  // ===== Sizes =====
  const normalizeSize = (s) => s.trim().replace(/\s+/g, " ");
  const hasSize = (s) => state.sizes.some((x) => x.toLowerCase() === s.toLowerCase());
  const removeSize = (s) => { state.sizes = state.sizes.filter((x) => x.toLowerCase() !== s.toLowerCase()); };

  function addSizes(raw) {
    const parts = String(raw).split(/[,،\n]+/).map(normalizeSize).filter(Boolean);
    let duplicates = 0;

    for (const p of parts) {
      if (p.length > 50) { showToast("المقاس طويل جداً (الحد 50 حرفاً)", "warning"); continue; }
      if (hasSize(p)) { duplicates++; continue; }
      if (state.sizes.length >= MAX_SIZES) {
        showToast(`الحد الأقصى ${MAX_SIZES} مقاساً`, "warning");
        break;
      }
      state.sizes.push(p);
    }
    if (duplicates) showToast(duplicates === 1 ? "هذا المقاس مضاف مسبقاً" : "تم تجاهل المقاسات المكررة", "warning");
    renderSizes();
  }

  function renderSizes() {
    els.sizesList.innerHTML = "";
    state.sizes.forEach((s) => {
      const li = document.createElement("li");
      li.className = "size-chip";

      const label = document.createElement("span");
      label.textContent = s;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "size-chip__remove";
      btn.setAttribute("aria-label", `حذف المقاس ${s}`);
      btn.innerHTML = "&times;";
      btn.addEventListener("click", () => { removeSize(s); renderSizes(); els.sizeInput.focus(); });

      li.append(label, btn);
      els.sizesList.appendChild(li);
    });

    els.sizesCount.textContent = state.sizes.length;
    els.sizesEmpty.classList.toggle("hidden", state.sizes.length > 0);
    els.sizeSuggest.querySelectorAll(".suggest-chip").forEach((b) =>
      b.setAttribute("aria-pressed", String(hasSize(b.dataset.size)))
    );
  }

  function buildSuggestions() {
    els.sizeSuggest.innerHTML = "";
    SIZE_SUGGESTIONS.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "suggest-chip";
      b.dataset.size = s;
      b.textContent = s;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        if (hasSize(s)) { removeSize(s); renderSizes(); } else { addSizes(s); }
      });
      els.sizeSuggest.appendChild(b);
    });
  }

  function commitPendingSize() {
    if (els.sizeInput.value.trim()) {
      addSizes(els.sizeInput.value);
      els.sizeInput.value = "";
    }
  }

  // ===== Load product =====
  async function enableEditMode(id) {
    state.productId = id;
    if (els.pageTitle) els.pageTitle.textContent = "تعديل المنتج";
    els.saveBtn.textContent = "حفظ التعديلات";
    els.saveBtn.disabled = true; // لا نسمح بالحفظ قبل اكتمال تحميل البيانات
    renderSkeleton();

    try {
      const res = await fetch(`${API_BASE}/products/${id}`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("فشل جلب بيانات المنتج");
      const result = await res.json();
      const product = result.data || result;

      els.title.value = product.name || "";
      els.price.value = product.price ?? "";
      els.currency.value = product.currency || "SYP";
      els.description.value = product.description || "";
      els.brand.value = product.brand && product.brand !== "N/A" ? product.brand : "";
      selectProductCategory(product);
      updateCurrencyHint();

      state.existing = (product.images || [])
        .filter((i) => i && i.url)
        .map((i) => {
          const color = i.color || "";
          return { id: i.id ?? null, url: i.url, color, originalColor: color, removed: false, editable: i.id != null };
        });
      if (state.existing.some((i) => !i.editable)) {
        console.error("ProductResource لا يُرجع id لعناصر images، لذلك لا يمكن حذف/تعديل الصور الحالية.");
        showToast("تعذر تحديد معرّفات الصور الحالية، لن تتمكن من حذفها أو تغيير ألوانها", "warning");
      }

      state.sizes = (product.sizes || []).map((s) => normalizeSize(String(s.size ?? ""))).filter(Boolean);

      state.loaded = true;
      renderImages();
      renderSizes();
      els.saveBtn.disabled = false;
    } catch (err) {
      console.error("Error fetching product:", err);
      els.imagesList.classList.add("hidden");
      showToast("حدث خطأ أثناء تحميل بيانات المنتج للتعديل", "error");
    }
  }

  // ===== Save =====
  async function saveChanges() {
    const token = localStorage.getItem("token");
    if (!token) { showToast("يرجى تسجيل الدخول", "warning"); return; }

    commitPendingSize();

    const name = els.title.value.trim();
    const description = els.description.value.trim();
    const price = els.price.value;

    if (!name || !price || !els.category.value) {
      showToast("يرجى ملء الحقول الأساسية (الاسم، السعر، الفئة)", "warning"); return;
    }
    if (!description) {
      showToast("يرجى كتابة وصف المنتج", "warning"); return;
    }
    if (activeCount() < 1) {
      renderImages();
      showToast("يجب أن يحتفظ المنتج بصورة واحدة على الأقل", "warning"); return;
    }

    const btnHtml = els.saveBtn.innerHTML;
    let saved = false;
    els.saveBtn.disabled = true;
    els.saveBtn.textContent = state.added.length ? "جاري تجهيز الصور..." : "جاري الحفظ...";
    const resetBtn = () => { els.saveBtn.disabled = false; els.saveBtn.innerHTML = btnHtml; };

    try {
      // ضغط الصور الجديدة داخل المتصفح قبل الرفع
      const files = await Promise.all(
        state.added.map((a) =>
          window.compressImage
            ? window.compressImage(a.file, { maxSide: 1280, quality: 0.82 }).catch(() => a.file)
            : a.file
        )
      );
      for (let i = 0; i < files.length; i++) {
        if (!files[i] || !ALLOWED_TYPES.includes(files[i].type)) {
          showToast(`صيغة الصورة الجديدة رقم ${i + 1} غير مدعومة، استخدم JPG أو PNG أو WEBP`, "error");
          resetBtn();
          return;
        }
      }

      els.saveBtn.textContent = "جاري الحفظ...";

      const fd = new FormData();
      fd.append("_method", "PUT");
      fd.append("name", name);
      fd.append("description", description);
      fd.append("price", price);
      fd.append("currency", els.currency.value || "SYP");
      fd.append("category_id", els.category.value);
      fd.append("brand", els.brand.value.trim() || "N/A");

      // المقاسات: نستبدل القائمة كاملة (حتى لو أصبحت فارغة)
      fd.append("sync_sizes", "1");
      state.sizes.forEach((s, i) => fd.append(`sizes[${i}][size]`, s));

      // الصور الحالية: حذف + تغيير لون
      state.existing.forEach((img) => {
        if (!img.editable) return;
        if (img.removed) fd.append("remove_image_ids[]", img.id);
        else if (img.color !== img.originalColor) fd.append(`image_colors[${img.id}]`, img.color);
      });

      // صور جديدة (اللون اختياري)
      state.added.forEach((a, i) => {
        fd.append(`images[${i}][file]`, files[i]);
        if (a.color) fd.append(`images[${i}][color]`, a.color);
      });

      const res = await fetch(`${API_BASE}/products/${state.productId}`, {
        method: "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        body: fd,
      });

      if (res.ok) {
        saved = true;
        showToast("تم تعديل المنتج بنجاح", "success");
        setTimeout(() => { window.location.href = REDIRECT_AFTER_SAVE; }, 1000);
      } else {
        const err = await res.json().catch(() => ({}));
        const first = err.errors ? Object.values(err.errors)[0][0] : null;
        showToast("فشل التعديل: " + (first || err.message || "تأكد من البيانات"), "error");
      }
    } catch (error) {
      console.error(error);
      showToast("خطأ في الاتصال بالسيرفر", "error");
    } finally {
      if (!saved) resetBtn();
    }
  }

  // ===== Init =====
  document.addEventListener("DOMContentLoaded", async () => {
    Object.assign(els, {
      title: $("title"), price: $("price"), currency: $("currency"), currencyHint: $("currencyHint"),
      description: $("description"), category: $("category"), brand: $("brand"),
      saveBtn: $("saveBtn"), pageTitle: document.querySelector("h1"),
      imagesList: $("imagesList"), imagesCount: $("imagesCount"), imagesError: $("imagesError"),
      imagesInput: $("imagesInput"), dropzone: $("dropzone"), addImagesBtn: $("addImagesBtn"),
      sizeInput: $("sizeInput"), addSizeBtn: $("addSizeBtn"), sizeSuggest: $("sizeSuggest"),
      sizesList: $("sizesList"), sizesCount: $("sizesCount"), sizesEmpty: $("sizesEmpty"),
    });

    // price / currency hint
    els.price.addEventListener("input", updateCurrencyHint);
    els.currency.addEventListener("change", updateCurrencyHint);

    // images
    els.addImagesBtn.addEventListener("click", () => els.imagesInput.click());
    els.imagesInput.addEventListener("change", (e) => {
      addImages(e.target.files);
      e.target.value = ""; // للسماح باختيار نفس الملف مرة أخرى
    });
    ["dragenter", "dragover"].forEach((ev) =>
      els.dropzone.addEventListener(ev, (e) => { e.preventDefault(); els.dropzone.classList.add("is-dragover"); })
    );
    ["dragleave", "drop"].forEach((ev) =>
      els.dropzone.addEventListener(ev, (e) => { e.preventDefault(); els.dropzone.classList.remove("is-dragover"); })
    );
    els.dropzone.addEventListener("drop", (e) => addImages(e.dataTransfer.files));

    // sizes
    buildSuggestions();
    renderSizes();
    els.addSizeBtn.addEventListener("click", () => {
      addSizes(els.sizeInput.value);
      els.sizeInput.value = "";
      els.sizeInput.focus();
    });
    els.sizeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault(); // لا نريد إرسال النموذج
        addSizes(els.sizeInput.value);
        els.sizeInput.value = "";
      }
    });

    // data
    renderImages();
    const productId = new URLSearchParams(window.location.search).get("editId");

    await Promise.all([loadCategories(), loadExchangeRate()]);

    if (productId) {
      els.saveBtn.addEventListener("click", saveChanges);
      enableEditMode(productId);
    } else {
      els.saveBtn.addEventListener("click", () => showToast("لم يتم تحديد المنتج المراد تعديله", "warning"));
    }
  });
})();