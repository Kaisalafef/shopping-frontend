const getAuthHeaders = () => ({
  Accept: "application/json",
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

(function () {
  "use strict";

  // ===== Config =====
  const API_BASE = "https://api.tasswek.com/api";
  const CATEGORY_FIELD_NAME = "category_id";

  // قائمة الأيقونات في /Wedgit/category_icons.js (window.CategoryIcons)

  const COLORS = [
    { label: "أسود", value: "black" }, { label: "أبيض", value: "white" },
    { label: "أحمر", value: "red" }, { label: "أزرق", value: "blue" },
    { label: "أخضر", value: "green" }, { label: "أصفر", value: "yellow" },
    { label: "رمادي", value: "gray" }, { label: "بيج", value: "beige" },
    { label: "بني", value: "brown" }, { label: "وردي", value: "pink" },
    { label: "بنفسجي", value: "purple" }, { label: "برتقالي", value: "orange" },
    { label: "زيتي", value: "olive" }, { label: "فضي", value: "silver" },
    { label: "ذهبي", value: "gold" }, { label: " تركوازي", value: "turquoise" },
    { label: "كحلي", value: "navy" }, { label: "لافندر", value: "lavender" },
    { label: "زمردي", value: "emerald" }, { label: "عنابي", value: "maroon" },
    { label: "كستنائي", value: "chestnut" },
  ];

  const state = {
    images: [], sizes: [], imageId: 0, sizeId: 0, isEdit: false, productId: null,
    exchangeRate: null,
  };

  // ===== سعر الصرف: يُجلب مرة واحدة لعرض معاينة تلقائية بالليرة للأدمن =====
  async function loadExchangeRate() {
    try {
      const res = await fetch(`${API_BASE}/exchange-rate`, {
        headers: { Accept: "application/json" },
      });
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

  // ===== تحديث نص المعاينة أسفل حقل السعر =====
  function updateCurrencyHint() {
    if (!els.currencyHint || !els.currency || !els.price) return;

    const value = parseFloat(els.price.value);
    els.currencyHint.classList.remove("show-conversion");

    if (els.currency.value === "USD") {
      if (!isNaN(value) && value > 0 && state.exchangeRate) {
        const syp = (value * state.exchangeRate).toLocaleString("ar-SY", {
          maximumFractionDigits: 0,
        });
        els.currencyHint.textContent = `سيظهر للزبون تلقائياً بما يعادل ${syp} ل.س (حسب سعر الصرف الحالي)`;
        els.currencyHint.classList.add("show-conversion");
      } else {
        els.currencyHint.textContent = "سيتم تحويل هذا السعر تلقائياً إلى الليرة السورية عند عرضه للزبون";
      }
    } else {
      els.currencyHint.textContent = "السعر سيُعرض للزبون بالليرة السورية كما هو مُدخل";
    }
  }

  const els = {
    title: document.getElementById("title"),
    price: document.getElementById("price"),
    currency: document.getElementById("currency"),
    currencyHint: document.getElementById("currencyHint"),
    description: document.getElementById("description"),
    category: document.getElementById("category"),
    brand: document.getElementById("brand"),
    colorsList: document.getElementById("colorsList"),
    sizesList: document.getElementById("sizesList"),
    addColorBtn: document.getElementById("addColorBtn"),
    imagesInput: document.getElementById("imagesInput"),
    dropzone: document.getElementById("dropzone"),
    imagesCount: document.getElementById("imagesCount"),
    addSizeBtn: document.getElementById("addSizeBtn"),
    saveBtn: document.getElementById("saveBtn"),
    
    // Add-category modal
    addCategoryBtn: document.getElementById("addCategoryBtn"),
    categoryModalOverlay: document.getElementById("categoryModalOverlay"),
    closeCategoryModalBtn: document.getElementById("closeCategoryModal"),
    cancelCategoryBtn: document.getElementById("cancelCategoryBtn"),
    saveCategoryBtn: document.getElementById("saveCategoryBtn"),
    newCategoryName: document.getElementById("newCategoryName"),
    
    // Icon Selection elements
    categoryIconInput: document.getElementById("categoryIcon"),
    iconGrid: document.getElementById("iconGrid"),
  };

  function showToast(msg, type = "success") {
    let toastBox = document.getElementById("toast-box");
    let toast = document.createElement("div");
    toast.classList.add("toast", type);
    let icon = "";
    if (type === "success") icon = '<i class="fa-solid fa-circle-check"></i>';
    if (type === "error") icon = '<i class="fa-solid fa-circle-xmark"></i>';
    if (type === "warning") icon = '<i class="fa-solid fa-triangle-exclamation"></i>';
    toast.innerHTML = `${icon} ${msg}`;
    toastBox.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("hide");
      toast.addEventListener("animationend", () => toast.remove());
    }, 4000);
  }

  // ===== دالة طباعة الأيقونات في الواجهة =====
  function renderIcons() {
    if (!els.iconGrid) return;
    if (!window.CategoryIcons) {
      console.error("category_icons.js غير محمّل — أضف <script src=\"/Wedgit/category_icons.js\"> قبل add_script.js");
      els.iconGrid.textContent = "تعذر تحميل الأيقونات";
      return;
    }
    window.CategoryIcons.renderPicker(els.iconGrid, {
      selected: els.categoryIconInput.value,
      onSelect: (value) => { els.categoryIconInput.value = value; },
    });
  }

  // ===== Categories (loaded dynamically) =====
  async function loadCategories(selectedId = null) {
  const categorySelect = els.category;
  if (!categorySelect) return;
  categorySelect.disabled = true;
  categorySelect.innerHTML = `<option value="" disabled selected>جاري تحميل الفئات...</option>`;
  
  try {
    // تم إزالة getAuthHeaders() من هنا لمنع إرسال توكن خاطئ لمسار عام
    const res = await fetch(`${API_BASE}/categories`, { 
        headers: { "Accept": "application/json" } 
    });
    
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
      const categories = Array.isArray(data) ? data : data.data || [];
      categorySelect.innerHTML = `<option value="" disabled ${selectedId ? "" : "selected"}>اختر الفئة...</option>`;
      categories.forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat.id;
        option.textContent = cat.name;
        categorySelect.appendChild(option);
      });
      if (selectedId) categorySelect.value = selectedId;
    } catch (err) {
      console.error("Failed to load categories:", err);
      categorySelect.innerHTML = `<option value="" disabled selected>تعذر تحميل الفئات</option>`;
      showToast("تعذر تحميل قائمة الفئات، حاول تحديث الصفحة", "error");
    } finally {
      categorySelect.disabled = false;
    }
  }

  // ===== Quick "add category" modal =====
  function resetCategoryModalFields() {
    els.newCategoryName.value = "";
    els.categoryIconInput.value = "";
    // إزالة التحديد وإعادة الشبكة لأولها
    renderIcons();
    if (els.iconGrid) els.iconGrid.scrollTop = 0;
  }

  function openCategoryModal() {
    resetCategoryModalFields();
    els.categoryModalOverlay.classList.remove("hidden");
  }

  function closeCategoryModal() {
    els.categoryModalOverlay.classList.add("hidden");
  }

  async function addCategory(event) {
    if(event) event.preventDefault();

    const categoryName = els.newCategoryName.value;
    const categoryIcon = els.categoryIconInput.value;
    const token = localStorage.getItem("token");

    if (!token) {
        showToast("يرجى تسجيل الدخول أولاً", "warning");
        return;
    }
    if(!categoryName) {
        showToast("يرجى إدخال اسم القسم", "warning");
        return;
    }
    if(!categoryIcon) {
        showToast("يرجى اختيار أيقونة للقسم", "warning");
        return;
    }

    try {
        els.saveCategoryBtn.disabled = true;
        els.saveCategoryBtn.textContent = "جاري الحفظ...";

        const response = await fetch(`${API_BASE}/categories`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name: categoryName, icon: categoryIcon })
        });

        const data = await response.json();

        if (response.ok) {
            showToast("تم إضافة القسم بنجاح", "success");
            closeCategoryModal();
            loadCategories(); 
        } else {
            showToast(data.message || "حدث خطأ أثناء الإضافة", "error");
        }
    } catch (error) {
        showToast("فشل الاتصال بالخادم", "error");
    } finally {
        els.saveCategoryBtn.disabled = false;
        els.saveCategoryBtn.textContent = "حفظ القسم";
    }
  }

  // ===== الصور + الألوان (اللون اختياري لكل صورة) =====
  const MAX_IMAGES = 12;
  // أسماء ألوان غير معروفة لـ CSS: نعرض لها درجة تقريبية فقط في المعاينة
  const COLOR_FALLBACK_HEX = { emerald: "#50C878", chestnut: "#954535" };
  const dotColor = (v) => COLOR_FALLBACK_HEX[v] || v || "";

  const renderImages = () => {
    els.colorsList.innerHTML = "";

    state.images.forEach((img, index) => {
      const card = document.createElement("div");
      card.className = "image-card" + (index === 0 ? " is-main" : "");
      card.innerHTML = `
        <div class="image-card__thumb">
          <img alt="معاينة الصورة ${index + 1}">
          ${index === 0 ? '<span class="image-card__badge">رئيسية</span>' : ""}
          <button type="button" class="image-card__remove" aria-label="حذف الصورة" title="حذف">&times;</button>
          ${index !== 0 ? '<button type="button" class="image-card__main" aria-label="جعلها الصورة الرئيسية" title="جعلها رئيسية"><i class="fas fa-star"></i></button>' : ""}
        </div>
        <div class="image-card__color">
          <span class="color-dot is-none" aria-hidden="true"></span>
          <select class="form-select" aria-label="لون الصورة ${index + 1}">
            <option value="">بدون لون</option>
            ${COLORS.map((c) => `<option value="${c.value}"${c.value === img.color ? " selected" : ""}>${c.label}</option>`).join("")}
          </select>
        </div>`;

      card.querySelector("img").src = img.url;

      const dot = card.querySelector(".color-dot");
      const select = card.querySelector("select");
      const paintDot = () => {
        const c = dotColor(img.color);
        dot.style.background = c;
        dot.classList.toggle("is-none", !c);
      };
      paintDot();
      select.onchange = (e) => { img.color = e.target.value; paintDot(); };

      card.querySelector(".image-card__remove").onclick = () => {
        URL.revokeObjectURL(img.url);
        state.images = state.images.filter((x) => x.id !== img.id);
        renderImages();
      };

      const mainBtn = card.querySelector(".image-card__main");
      if (mainBtn) {
        mainBtn.onclick = () => {
          const i = state.images.findIndex((x) => x.id === img.id);
          state.images.unshift(state.images.splice(i, 1)[0]);
          renderImages();
        };
      }

      els.colorsList.appendChild(card);
    });

    els.imagesCount.textContent = state.images.length;
    els.colorsList.classList.toggle("hidden", !state.images.length);
  };

  const addImages = (fileList) => {
    let skipped = 0;
    for (const file of Array.from(fileList || [])) {
      if (!file.type.startsWith("image/")) { skipped++; continue; }
      if (state.images.length >= MAX_IMAGES) {
        showToast(`الحد الأقصى ${MAX_IMAGES} صورة لكل منتج`, "warning");
        break;
      }
      state.images.push({ id: ++state.imageId, file, color: "", url: URL.createObjectURL(file) });
    }
    if (skipped) showToast(`تم تجاهل ${skipped} ملف لأنه ليس صورة`, "warning");
    renderImages();
  };

  const addSizeRow = (value = "") => {
    const id = ++state.sizeId;
    const size = { id, value };
    state.sizes.push(size);
    const row = document.createElement("div");
    row.className = "option-item";
    row.innerHTML = `<label><input type="text" class="form-input" placeholder="مثال: XL"><button type="button" class="btn-remove">&times;</button></label>`;
    const input = row.querySelector("input");
    const remove = row.querySelector(".btn-remove");
    input.value = value;
    input.oninput = (e) => (size.value = e.target.value);
    remove.onclick = () => {
      row.remove();
      state.sizes = state.sizes.filter((s) => s.id !== id);
    };
    els.sizesList.appendChild(row);
  };

    const saveProduct = async () => {
    if (!localStorage.getItem("token")) {
      showToast("يرجى تسجيل الدخول", "warning"); return;
    }
    if (!els.title.value || !els.price.value || !els.category.value) {
      showToast("يرجى ملء الحقول الأساسية", "warning"); return;
    }
    if (!state.images.length) {
      showToast("أضف صورة واحدة على الأقل", "warning"); return;
    }

    const saveBtnHtml = els.saveBtn.innerHTML;
    let saved = false;
    els.saveBtn.disabled = true;
    els.saveBtn.textContent = "جاري تجهيز الصور...";

    const resetBtn = () => {
      els.saveBtn.disabled = false;
      els.saveBtn.innerHTML = saveBtnHtml;
    };

    try {
      // ضغط الصور داخل المتصفح قبل الرفع
      const files = await Promise.all(
        state.images.map((c) =>
          c.file && window.compressImage
            ? window.compressImage(c.file, { maxSide: 1280, quality: 0.82 })
            : c.file
        )
      );

      // التأكد أن الصيغة مقبولة في السيرفر (يمنع مشكلة HEIC وغيرها)
      const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
      for (let i = 0; i < files.length; i++) {
        if (files[i] && !ALLOWED_TYPES.includes(files[i].type)) {
          showToast(`صيغة الصورة رقم ${i + 1} غير مدعومة، استخدم JPG أو PNG أو WEBP`, "error");
          resetBtn();
          return;
        }
      }

      const fd = new FormData();
      fd.append("name", els.title.value);
      fd.append("description", els.description.value);
      fd.append("price", els.price.value);
      fd.append(CATEGORY_FIELD_NAME, els.category.value);
      fd.append("brand", els.brand.value || "");
      fd.append("currency", els.currency.value || "SYP");

      state.sizes.forEach((s, i) => { if (s.value) fd.append(`sizes[${i}][size]`, s.value); });

      // نرسل فقط الصور التي فيها ملف فعلي، بفهرس متسلسل بدون فجوات
      let j = 0;
      state.images.forEach((c, i) => {
        if (!files[i]) return;
        if (c.color) fd.append(`images[${j}][color]`, c.color); // اللون اختياري
        fd.append(`images[${j}][file]`, files[i]);
        j++;
      });

      let url = `${API_BASE}/products`;
      if (state.isEdit) {
        url += `/${state.productId}`;
        fd.append("_method", "PUT");
      }

      const res = await fetch(url, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: fd,
      });

      if (res.ok) {
        showToast("تمت إضافة المنتج بنجاح!", "success");
        saved = true;
        setTimeout(() => location.reload(), 1500);
      } else {
        const err = await res.json();
        if (err.errors) {
          showToast(Object.values(err.errors)[0][0], "error");
        } else {
          showToast("حدث خطأ أثناء إضافة المنتج", "error");
        }
      }
    } catch (e) {
      showToast("فشل الاتصال بالسيرفر!", "error");
    } finally {
      if (!saved) resetBtn();
    }
  };

  els.addColorBtn.onclick = () => els.imagesInput.click();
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
  els.addSizeBtn.onclick = () => addSizeRow();
  els.saveBtn.onclick = saveProduct;

  if (els.price) els.price.addEventListener("input", updateCurrencyHint);
  if (els.currency) els.currency.addEventListener("change", updateCurrencyHint);

  if (els.addCategoryBtn) els.addCategoryBtn.onclick = openCategoryModal;
  if (els.closeCategoryModalBtn) els.closeCategoryModalBtn.onclick = closeCategoryModal;
  if (els.cancelCategoryBtn) els.cancelCategoryBtn.onclick = closeCategoryModal;
  if (els.saveCategoryBtn) els.saveCategoryBtn.onclick = addCategory;
  if (els.categoryModalOverlay) {
    els.categoryModalOverlay.onclick = (e) => {
      if (e.target === els.categoryModalOverlay) closeCategoryModal();
    };
  }

  // استدعاء الدوال عند تحميل الصفحة
  renderIcons(); 
  loadCategories();
  loadExchangeRate();
  renderImages();
  addSizeRow();
})();