/* =====================================================================
   /Wedgit/ad_render.js
   مكتبة مشتركة للإعلانات (تُستخدم في Home + Add_ADS لضمان أن المعاينة = العرض الفعلي)
   - AdRender.normalize(settings)        تنظيف/تحقق من إعدادات الإعلان
   - AdRender.createSlide(ad, opts)      بناء شريحة إعلان (DOM آمن بدون innerHTML)
   - AdRender.updateSlide(el, ad)        تحديث شريحة موجودة (للمعاينة الحية)
   - AdRender.mountCarousel(track, dots) تشغيل السكرول التلقائي + اليدوي + النقاط + الأسهم
   ===================================================================== */
(function (w) {
  "use strict";

  const BASE_URL = "https://api.tasswek.com";

  const DEFAULTS = {
    fit: "cover",        // cover = ملء الإطار | contain = الصورة كاملة
    posX: 50,            // موضع الصورة أفقياً %
    posY: 50,            // موضع الصورة عمودياً %
    zoom: 100,           // تكبير %
    textAlign: "start",  // start (يمين في RTL) | center | end
    vAlign: "center",    // top | center | bottom
    textSize: "md",      // sm | md | lg
    textColor: "#ffffff",
    overlay: 45          // تعتيم الخلفية 0-90
  };

  const OPTIONS = {
    fit: ["cover", "contain"],
    textAlign: ["start", "center", "end"],
    vAlign: ["top", "center", "bottom"],
    textSize: ["sm", "md", "lg"]
  };

  const clamp = (n, min, max, fallback) => {
    n = Number(n);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };

  function normalize(raw) {
    let s = raw;
    if (typeof s === "string") {
      try { s = JSON.parse(s); } catch (e) { s = {}; }
    }
    if (!s || typeof s !== "object") s = {};
    const pick = (k) => (OPTIONS[k].indexOf(s[k]) !== -1 ? s[k] : DEFAULTS[k]);
    return {
      fit: pick("fit"),
      posX: clamp(s.posX, 0, 100, DEFAULTS.posX),
      posY: clamp(s.posY, 0, 100, DEFAULTS.posY),
      zoom: clamp(s.zoom, 100, 250, DEFAULTS.zoom),
      textAlign: pick("textAlign"),
      vAlign: pick("vAlign"),
      textSize: pick("textSize"),
      textColor: /^#[0-9a-f]{6}$/i.test(s.textColor || "") ? s.textColor : DEFAULTS.textColor,
      overlay: clamp(s.overlay, 0, 90, DEFAULTS.overlay)
    };
  }

  function imageUrl(ad) {
    if (!ad || !ad.image) return "";
    if (/^(https?:|data:|blob:)/i.test(ad.image)) return ad.image;
    return BASE_URL + "/storage/" + String(ad.image).replace(/^\/+/, "");
  }

  // يسمح فقط بروابط داخلية أو http(s) — يمنع javascript:
  function safeLink(link) {
    if (!link || typeof link !== "string") return "";
    const l = link.trim();
    if (/^\/(?!\/)/.test(l) || /^https?:\/\//i.test(l)) return l;
    return "";
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- بناء/تحديث الشريحة ---------- */
  function createSlide(ad, opts) {
    opts = opts || {};
    const slide = el("div", "ad-slide");
    if (opts.id != null) slide.dataset.adId = String(opts.id);
    if (opts.index != null) {
      slide.dataset.index = String(opts.index);
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-roledescription", "شريحة");
      if (opts.total) slide.setAttribute("aria-label", (opts.index + 1) + " من " + opts.total);
    }

    const media = el("div", "ad-media");
    media.setAttribute("aria-hidden", "true");
    media.appendChild(el("div", "ad-backdrop"));
    const img = el("img", "ad-img");
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    img.loading = opts.eager ? "eager" : "lazy";
    media.appendChild(img);
    slide.appendChild(media);

    slide.appendChild(el("div", "ad-scrim"));

    const body = el("div", "ad-body");
    body.appendChild(el("h3", "ad-title"));
    body.appendChild(el("p", "ad-desc"));
    slide.appendChild(body);

    if (opts.clickable) {
      const hit = el("button", "ad-hit");
      hit.type = "button";
      hit.addEventListener("click", () => opts.onOpen && opts.onOpen(ad));
      slide.appendChild(hit);
    }

    if (opts.onDelete) {
      const del = el("button", "ad-delete");
      del.type = "button";
      del.innerHTML = '<i class="fas fa-trash" aria-hidden="true"></i> حذف';
      del.addEventListener("click", (e) => { e.stopPropagation(); opts.onDelete(ad, e); });
      slide.appendChild(del);
    }

    updateSlide(slide, ad, opts);
    return slide;
  }

  function updateSlide(slide, ad, opts) {
    opts = opts || {};
    const s = normalize(ad.settings);
    const src = opts.imageSrc || ad.__imageSrc || imageUrl(ad);

    slide.dataset.fit = s.fit;
    slide.dataset.size = s.textSize;
    slide.dataset.align = s.textAlign;
    slide.dataset.valign = s.vAlign;
    slide.style.setProperty("--ad-x", s.posX + "%");
    slide.style.setProperty("--ad-y", s.posY + "%");
    slide.style.setProperty("--ad-zoom", String(s.zoom / 100));
    slide.style.setProperty("--ad-text", s.textColor);
    slide.style.setProperty("--ad-ov", String(s.overlay / 100));

    const img = slide.querySelector(".ad-img");
    const backdrop = slide.querySelector(".ad-backdrop");
    if (src && img.getAttribute("src") !== src) {
      img.src = src;
      backdrop.style.backgroundImage = 'url("' + src.replace(/"/g, "%22") + '")';
    }

    const title = (ad.title || "").trim();
    const desc = (ad.description || "").trim();
    slide.querySelector(".ad-title").textContent = title;
    const d = slide.querySelector(".ad-desc");
    d.textContent = desc;
    d.hidden = !desc;

    const hit = slide.querySelector(".ad-hit");
    if (hit) hit.setAttribute("aria-label", "عرض تفاصيل الإعلان: " + title);

    const old = slide.querySelector(".ad-cta");
    if (old) old.remove();
    const link = safeLink(ad.link);
    if (link) {
      const cta = el("a", "ad-cta", "تصفح العرض");
      cta.href = link;
      cta.addEventListener("click", (e) => e.stopPropagation());
      slide.querySelector(".ad-body").appendChild(cta);
    }
  }

  /* ---------- Carousel ---------- */
  function mountCarousel(track, dotsEl, options) {
    options = options || {};
    const interval = options.interval || 5000;
    const INTERACT_DELAY = 8000;

    if (track._adsCtl) track._adsCtl.destroy();

    const slides = Array.prototype.slice.call(track.querySelectorAll(".ad-slide"));
    const n = slides.length;
    if (!n) return;

    const reduced = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rtl = getComputedStyle(track).direction === "rtl";

    track.classList.add("ads-track");
    track.tabIndex = 0;
    track.setAttribute("role", "region");
    track.setAttribute("aria-roledescription", "عرض شرائح");
    track.setAttribute("aria-label", "الإعلانات");

    let wrap = track.parentElement;
    if (!wrap.classList.contains("ads-carousel")) {
      wrap = el("div", "ads-carousel");
      track.parentNode.insertBefore(wrap, track);
      wrap.appendChild(track);
    }
    wrap.style.display = "";
    wrap.querySelectorAll(".ads-arrow").forEach((a) => a.remove());

    let index = 0, timer = null, hovering = false, focused = false, inView = true, userPaused = false;
    const cleanups = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); cleanups.push(() => t.removeEventListener(ev, fn, o)); };

    /* نقاط + زر إيقاف */
    let dots = [], pauseBtn = null;
    if (dotsEl) {
      dotsEl.innerHTML = "";
      dotsEl.style.display = n > 1 ? "flex" : "none";
      slides.forEach((_, i) => {
        const b = el("button", "ads-dot" + (i === 0 ? " active" : ""));
        b.type = "button";
        b.setAttribute("aria-label", "الانتقال إلى الإعلان " + (i + 1));
        b.addEventListener("click", () => { interact(); goTo(i); });
        dotsEl.appendChild(b);
        dots.push(b);
      });
      if (n > 1 && !reduced) {
        pauseBtn = el("button", "ads-playpause");
        pauseBtn.type = "button";
        pauseBtn.setAttribute("aria-pressed", "false");
        pauseBtn.setAttribute("aria-label", "إيقاف التشغيل التلقائي");
        pauseBtn.innerHTML = '<i class="fas fa-pause" aria-hidden="true"></i>';
        pauseBtn.addEventListener("click", () => {
          userPaused = !userPaused;
          pauseBtn.setAttribute("aria-pressed", String(userPaused));
          pauseBtn.setAttribute("aria-label", userPaused ? "تشغيل التمرير التلقائي" : "إيقاف التشغيل التلقائي");
          pauseBtn.innerHTML = '<i class="fas ' + (userPaused ? "fa-play" : "fa-pause") + '" aria-hidden="true"></i>';
          userPaused ? clearTimeout(timer) : schedule();
        });
        dotsEl.appendChild(pauseBtn);
      }
    }

    /* أسهم (تظهر على الشاشات الكبيرة فقط عبر CSS) */
    if (n > 1) {
      const mk = (cls, icon, label, step) => {
        const b = el("button", "ads-arrow " + cls);
        b.type = "button";
        b.setAttribute("aria-label", label);
        b.innerHTML = '<i class="fas ' + icon + '" aria-hidden="true"></i>';
        b.addEventListener("click", () => { interact(); goTo((index + step + n) % n); });
        wrap.appendChild(b);
      };
      mk("ads-arrow--prev", rtl ? "fa-chevron-right" : "fa-chevron-left", "الإعلان السابق", -1);
      mk("ads-arrow--next", rtl ? "fa-chevron-left" : "fa-chevron-right", "الإعلان التالي", 1);
    }

    function setActive(i) {
      index = i;
      slides.forEach((s, k) => s.classList.toggle("is-active", k === i));
      dots.forEach((d, k) => {
        d.classList.toggle("active", k === i);
        if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
      });
      schedule();
    }

    let jumpT = null;
    function goTo(i, smooth) {
      // قفزة تتجاوز شريحة واحدة (من الأخيرة للأولى، أو نقطة بعيدة): scroll-snap-stop: always كان يوقف
      // التمرير عند الشريحة الوسطى فيرتدّ التشغيل التلقائي بين آخر شريحتين ولا يعود للأولى أبداً.
      if (Math.abs(i - index) > 1) {
        track.classList.add("ads-jump");
        clearTimeout(jumpT);
        jumpT = setTimeout(() => track.classList.remove("ads-jump"), 1200);
      }
      const tr = track.getBoundingClientRect();
      const sr = slides[i].getBoundingClientRect();
      const delta = rtl ? sr.right - tr.right : sr.left - tr.left;
      track.scrollBy({ left: delta, behavior: smooth === false || reduced ? "instant" : "smooth" });
    }

    const canRun = () => !reduced && n > 1 && !userPaused && !hovering && !focused && !document.hidden && inView;

    function schedule(delay) {
      clearTimeout(timer);
      if (!canRun()) return;
      timer = setTimeout(() => {
        if (canRun()) { goTo((index + 1) % n); schedule(); } else schedule();
      }, delay || interval);
    }

    // أي تفاعل يدوي يوقف التلقائي مؤقتاً ثم يُستأنف
    function interact() { clearTimeout(timer); if (!userPaused) schedule(INTERACT_DELAY); }

    /* مزامنة الفهرس الحالي مع موضع التمرير الفعلي */
    if ("IntersectionObserver" in w) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(Number(e.target.dataset.index)); });
      }, { root: track, threshold: 0.6 });
      slides.forEach((s) => io.observe(s));
      cleanups.push(() => io.disconnect());

      const vis = new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        inView ? schedule() : clearTimeout(timer);
      }, { threshold: 0.25 });
      vis.observe(wrap);
      cleanups.push(() => vis.disconnect());
    }

    // pointer events + pointerType: على اللمس mouseenter يبقى "عالقاً" بعد أول لمسة ويوقف التشغيل التلقائي للأبد
    on(wrap, "pointerenter", (e) => { if (e.pointerType === "mouse") { hovering = true; clearTimeout(timer); } });
    on(wrap, "pointerleave", (e) => { if (e.pointerType === "mouse") { hovering = false; schedule(); } });
    // التركيز بالفأرة على نقطة/سهم لا يجب أن يوقف التشغيل التلقائي؛ فقط التركيز بالكيبورد (:focus-visible)
    on(wrap, "focusin", (e) => {
      let kb = true;
      try { kb = e.target.matches(":focus-visible"); } catch (err) {}
      focused = kb;
      if (kb) clearTimeout(timer);
    });
    on(wrap, "focusout", () => { focused = false; schedule(); });
    on(track, "pointerdown", interact);
    on(track, "touchstart", interact, { passive: true });
    on(track, "wheel", interact, { passive: true });
    on(document, "visibilitychange", () => (document.hidden ? clearTimeout(timer) : schedule()));
    on(track, "keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const forward = (e.key === "ArrowLeft") === rtl;
      e.preventDefault();
      interact();
      goTo((index + (forward ? 1 : -1) + n) % n);
    });

    let rz;
    on(w, "resize", () => { clearTimeout(rz); rz = setTimeout(() => goTo(index, false), 150); });

    slides[0].classList.add("is-active");
    schedule();

    track._adsCtl = {
      destroy() {
        clearTimeout(timer);
        clearTimeout(jumpT);
        cleanups.forEach((fn) => fn());
        track._adsCtl = null;
      }
    };
  }

  w.AdRender = { DEFAULTS, normalize, imageUrl, safeLink, createSlide, updateSlide, mountCarousel };
})(window);