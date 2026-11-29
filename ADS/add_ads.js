document.addEventListener("DOMContentLoaded", () => {
  const API = "https://api.tasswek.com";

  /* ===============================
     0. التحقق من تسجيل الدخول
  ================================ */
  const token = localStorage.getItem("token");
  if (!token) {
    alert("يرجى تسجيل الدخول أولاً");
    window.location.replace("/Auth/Login.html");
    return;
  }
  if (!window.AdRender) {
    console.error("ad_render.js غير محمّل");
    return;
  }

  /* ========== TOAST ========== */
  function showToast(msg, type = "success") {
    const toastBox = document.getElementById("toast-box");
    const toast = document.createElement("div");
    toast.classList.add("toast", type);

    const icons = {
      success: "fa-circle-check",
      error: "fa-circle-xmark",
      warning: "fa-triangle-exclamation",
    };
    const i = document.createElement("i");
    i.className = "fa-solid " + (icons[type] || icons.success);
    toast.appendChild(i);
    toast.appendChild(document.createTextNode(" " + msg)); // textContent آمن

    toastBox.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("hide");
      toast.addEventListener("animationend", () => toast.remove());
    }, 4000);
  }

  /* ===============================
     1. العناصر
  ================================ */
  const $ = (id) => document.getElementById(id);
  const form = $("adsForm");
  const titleInput = $("titleInput");
  const descInput = $("descInput");
  const imageInput = $("imageInput");
  const imageControls = $("imageControls");
  const positionInput = $("positionInput");
  const stage = $("previewStage");

  const zoomInput = $("zoomInput");
  const posXInput = $("posXInput");
  const posYInput = $("posYInput");
  const overlayInput = $("overlayInput");
  const textColorInput = $("textColorInput");

  const radio = (name) => form.querySelector(`input[name="${name}"]:checked`).value;

  /* ===============================
     2. قراءة الإعدادات + المعاينة الحيّة
        (نفس AdRender المستخدم في الصفحة الرئيسية = WYSIWYG)
  ================================ */
  function readSettings() {
    return window.AdRender.normalize({
      fit: radio("fit"),
      zoom: zoomInput.value,
      posX: posXInput.value,
      posY: posYInput.value,
      textAlign: radio("textAlign"),
      vAlign: radio("vAlign"),
      textSize: radio("textSize"),
      textColor: textColorInput.value,
      overlay: overlayInput.value,
    });
  }

  let previewUrl = "";
  const slide = window.AdRender.createSlide(
    { title: "عنوان الإعلان", description: "وصف الإعلان سيظهر هنا", settings: {} },
    { eager: true }
  );
  stage.appendChild(slide);

  function updatePreview() {
    $("zoomOut").textContent = zoomInput.value + "%";
    $("posXOut").textContent = posXInput.value + "%";
    $("posYOut").textContent = posYInput.value + "%";
    $("overlayOut").textContent = overlayInput.value + "%";
    $("descCount").textContent = descInput.value.length + " / " + descInput.maxLength;

    window.AdRender.updateSlide(
      slide,
      {
        title: titleInput.value || "عنوان الإعلان",
        description: descInput.value || "وصف الإعلان سيظهر هنا",
        settings: readSettings(),
      },
      { imageSrc: previewUrl || undefined }
    );
    stage.classList.toggle("has-image", !!previewUrl);
  }

  form.addEventListener("input", updatePreview);
  form.addEventListener("change", (e) => {
    if (e.target.name === "device") {
      const mobile = e.target.value === "mobile";
      stage.classList.toggle("is-mobile", mobile);
      stage.classList.toggle("is-desktop", !mobile);
    }
    updatePreview();
  });

  /* صورة: معاينة فورية عبر Object URL (أخف من FileReader) */
  imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = file ? URL.createObjectURL(file) : "";
    imageControls.disabled = !file;
    updatePreview();
  });

  $("resetImageBtn").addEventListener("click", () => {
    form.querySelector('input[name="fit"][value="cover"]').checked = true;
    zoomInput.value = 100;
    posXInput.value = 50;
    posYInput.value = 50;
    updatePreview();
  });

  document.querySelectorAll(".swatch").forEach((b) =>
    b.addEventListener("click", () => {
      textColorInput.value = b.dataset.color;
      updatePreview();
    })
  );

  /* ===============================
     3. نشر الإعلان
  ================================ */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!titleInput.value.trim()) {
      showToast("يرجى كتابة عنوان الإعلان", "warning");
      titleInput.focus();
      return;
    }
    if (!imageInput.files.length) {
      showToast("يرجى اختيار صورة للإعلان", "warning");
      imageInput.focus();
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const submitBtnHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = "جاري تجهيز الصورة...";

    try {
      let imageFile = imageInput.files[0];
      if (window.compressImage) {
        imageFile = await window.compressImage(imageFile, { maxSide: 1600, quality: 0.82 });
      }

      const fd = new FormData();
      fd.append("title", titleInput.value.trim());
      fd.append("description", descInput.value); // الأسطر الجديدة (\n) تُحفظ كما هي
      fd.append("image", imageFile);
      fd.append("settings", JSON.stringify(readSettings()));
      fd.append("position", positionInput.value); // first | last

      submitBtn.textContent = "جاري النشر...";
      const response = await fetch(`${API}/api/ads`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        body: fd,
      });
      const result = await response.json().catch(() => ({}));

      if (response.ok) {
        showToast("تم نشر الإعلان بنجاح", "success");
        form.reset();
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = "";
        imageControls.disabled = true;
        stage.classList.add("is-desktop");
        stage.classList.remove("is-mobile");
        slide.querySelector(".ad-img").removeAttribute("src");
        slide.querySelector(".ad-backdrop").style.backgroundImage = "";
        updatePreview();
        loadOrder();
      } else {
        showToast(result.message || "حدث خطأ أثناء الحفظ", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("خطأ في الاتصال بالخادم", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitBtnHtml;
    }
  });

  /* ===============================
     4. ترتيب الإعلانات (أول / ثاني / ثالث ...)
  ================================ */
  const orderList = $("orderList");
  const saveOrderBtn = $("saveOrderBtn");
  let ads = [];
  let dirty = false;

  const sortAds = (list) =>
    list.slice().sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) || b.id - a.id);

  async function loadOrder() {
    try {
      const res = await fetch(`${API}/api/ads`, { headers: { Accept: "application/json" } });
      const json = await res.json();
      ads = sortAds(Array.isArray(json.ads) ? json.ads : []);
      dirty = false;
      renderOrder();
    } catch (err) {
      console.error(err);
      orderList.innerHTML = "";
      const li = document.createElement("li");
      li.className = "order-empty";
      li.textContent = "تعذر تحميل الإعلانات";
      orderList.appendChild(li);
    }
  }

  function renderOrder(focusId, focusDir) {
    orderList.innerHTML = "";
    saveOrderBtn.disabled = !dirty;

    if (!ads.length) {
      const li = document.createElement("li");
      li.className = "order-empty";
      li.textContent = "لا توجد إعلانات منشورة بعد";
      orderList.appendChild(li);
      return;
    }

    ads.forEach((ad, i) => {
      const li = document.createElement("li");
      li.className = "order-row";
      li.dataset.id = ad.id;

      const num = document.createElement("span");
      num.className = "order-num";
      num.textContent = i + 1;

      const thumb = document.createElement("span");
      thumb.className = "order-thumb";
      const url = window.AdRender.imageUrl(ad);
      if (url) thumb.style.backgroundImage = `url("${url.replace(/"/g, "%22")}")`;

      const name = document.createElement("span");
      name.className = "order-name";
      name.textContent = ad.title || "(بدون عنوان)";
      if (i === 0) {
        const badge = document.createElement("em");
        badge.className = "order-badge";
        badge.textContent = "الأول";
        name.appendChild(badge);
      }

      const mkBtn = (cls, icon, label, dir) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "order-btn " + cls;
        b.setAttribute("aria-label", `${label}: ${ad.title || ""}`);
        b.innerHTML = `<i class="fas ${icon}" aria-hidden="true"></i>`;
        b.disabled = (dir === -1 && i === 0) || (dir === 1 && i === ads.length - 1);
        b.addEventListener("click", () => move(ad.id, dir));
        return b;
      };

      li.append(num, thumb, name, mkBtn("up", "fa-chevron-up", "تقديم", -1), mkBtn("down", "fa-chevron-down", "تأخير", 1));
      orderList.appendChild(li);
    });

    if (focusId != null) {
      const row = orderList.querySelector(`.order-row[data-id="${focusId}"]`);
      const pref = row && row.querySelector(focusDir === -1 ? ".up" : ".down");
      const target = pref && !pref.disabled ? pref : row && row.querySelector(".order-btn:not(:disabled)");
      if (target) target.focus();
    }
  }

  function move(id, dir) {
    const i = ads.findIndex((a) => a.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ads.length) return;
    [ads[i], ads[j]] = [ads[j], ads[i]];
    dirty = true;
    renderOrder(id, dir);
  }

  saveOrderBtn.addEventListener("click", async () => {
    saveOrderBtn.disabled = true;
    try {
      const res = await fetch(`${API}/api/ads/reorder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ order: ads.map((a) => a.id) }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        dirty = false;
        showToast("تم حفظ الترتيب", "success");
        saveOrderBtn.disabled = true;
      } else {
        saveOrderBtn.disabled = false;
        showToast(json.message || "تعذر حفظ الترتيب", "error");
      }
    } catch (err) {
      console.error(err);
      saveOrderBtn.disabled = false;
      showToast("خطأ في الاتصال بالخادم", "error");
    }
  });

  window.addEventListener("beforeunload", (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = ""; }
  });

  updatePreview();
  loadOrder();
});