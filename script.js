(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header and mobile navigation */
  const header = $("[data-header]");
  const navToggle = $("[data-nav-toggle]");
  const nav = $("#site-nav");

  const setScrolled = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  setScrolled();
  window.addEventListener("scroll", setScrolled, { passive: true });

  const setNavOpen = (open) => {
    if (!header || !navToggle) return;
    header.classList.toggle("nav-open", open);
    document.body.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      setNavOpen(!header.classList.contains("nav-open"));
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) setNavOpen(false);
    });

    document.addEventListener("click", (event) => {
      if (!header.classList.contains("nav-open")) return;
      if (nav.contains(event.target) || navToggle.contains(event.target)) return;
      setNavOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && header.classList.contains("nav-open")) {
        setNavOpen(false);
        navToggle.focus();
      }
    });

    const desktop = window.matchMedia("(min-width: 761px)");
    const closeOnDesktop = (event) => {
      if (event.matches) setNavOpen(false);
    };
    if (desktop.addEventListener) desktop.addEventListener("change", closeOnDesktop);
    else desktop.addListener(closeOnDesktop);
  }

  /* Current copyright year */
  const now = new Date().getFullYear();
  $$("[data-year]").forEach((element) => {
    element.textContent = String(Math.max(now, 2026));
  });

  /* Screenshot rail */
  const rail = $("[data-rail]");
  const railProgress = $("[data-rail-progress]");
  const railCount = $("[data-rail-count]");
  const railPrev = $("[data-rail-prev]");
  const railNext = $("[data-rail-next]");
  const shotCount = rail ? $$(".shot", rail).length : 0;

  if (rail && shotCount > 0) {
    const isRTL = getComputedStyle(document.documentElement).direction === "rtl";

    const updateRail = () => {
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
      const ratio = maxScroll > 0 ? rail.scrollLeft / maxScroll : 0;
      const active = Math.min(shotCount, Math.max(1, Math.round(ratio * (shotCount - 1)) + 1));

      if (railCount) {
        railCount.textContent = String(active).padStart(2, "0") + " / " + String(shotCount).padStart(2, "0");
      }
      if (railProgress) {
        railProgress.style.width = (100 / shotCount) + "%";
        railProgress.style.transform = "translateX(" + (ratio * (shotCount - 1) * 100) + "%)";
      }
      if (railPrev) railPrev.disabled = rail.scrollLeft <= 3;
      if (railNext) railNext.disabled = rail.scrollLeft >= maxScroll - 3;
    };

    const scrollStep = () => {
      const card = $(".shot", rail);
      if (!card) return 240;
      const styles = getComputedStyle(rail);
      const gap = parseFloat(styles.columnGap || styles.gap) || 0;
      return card.getBoundingClientRect().width + gap;
    };

    const moveRail = (direction) => {
      rail.scrollBy({ left: direction * scrollStep(), behavior: reduceMotion ? "auto" : "smooth" });
    };

    if (railPrev) railPrev.addEventListener("click", () => moveRail(isRTL ? 1 : -1));
    if (railNext) railNext.addEventListener("click", () => moveRail(isRTL ? -1 : 1));

    let railFrame = 0;
    rail.addEventListener("scroll", () => {
      window.cancelAnimationFrame(railFrame);
      railFrame = window.requestAnimationFrame(updateRail);
    }, { passive: true });
    window.addEventListener("resize", updateRail);
    window.addEventListener("load", updateRail);
    updateRail();
  }

  /* Screenshot lightbox */
  const lightbox = $("#lightbox");
  const screenshotLinks = $$("[data-lightbox]");

  if (lightbox && screenshotLinks.length > 0) {
    const lightboxImage = $("[data-lightbox-image]", lightbox);
    const lightboxTitle = $("[data-lightbox-title]", lightbox);
    const lightboxCaption = $("[data-lightbox-caption]", lightbox);
    const lightboxCount = $("[data-lightbox-count]", lightbox);
    const closeButton = $("[data-lightbox-close]", lightbox);
    const previousButton = $("[data-lightbox-prev]", lightbox);
    const nextButton = $("[data-lightbox-next]", lightbox);
    let activeIndex = 0;
    let returnFocus = null;
    const pageRegions = $$("body > header, body > main, body > footer");

    const renderShot = (index) => {
      activeIndex = (index + screenshotLinks.length) % screenshotLinks.length;
      const link = screenshotLinks[activeIndex];
      const source = link.getAttribute("href");
      const title = link.getAttribute("data-title") || "Yalla Roll";
      const caption = link.getAttribute("data-caption") || "";
      const sourceImage = link.querySelector("img");

      if (lightboxImage && source) {
        lightboxImage.src = source;
        lightboxImage.alt = sourceImage ? sourceImage.alt : title;
      }
      if (lightboxTitle) lightboxTitle.textContent = title;
      if (lightboxCaption) lightboxCaption.textContent = caption;
      if (lightboxCount) {
        lightboxCount.textContent = String(activeIndex + 1).padStart(2, "0") + " / " + String(screenshotLinks.length).padStart(2, "0");
      }
    };

    const openLightbox = (index) => {
      returnFocus = document.activeElement;
      renderShot(index);
      pageRegions.forEach((region) => { region.inert = true; });
      lightbox.hidden = false;
      document.body.classList.add("lightbox-open");
      window.requestAnimationFrame(() => {
        if (closeButton) closeButton.focus();
      });
    };

    const closeLightbox = () => {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.classList.remove("lightbox-open");
      pageRegions.forEach((region) => { region.inert = false; });
      if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
    };

    screenshotLinks.forEach((link, index) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        openLightbox(index);
      });
    });

    if (closeButton) closeButton.addEventListener("click", closeLightbox);
    if (previousButton) previousButton.addEventListener("click", () => renderShot(activeIndex - 1));
    if (nextButton) nextButton.addEventListener("click", () => renderShot(activeIndex + 1));

    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        renderShot(activeIndex - 1);
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        renderShot(activeIndex + 1);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = $$("button, [href], input, select, textarea, [tabindex]:not([tabindex=\"-1\"])", lightbox)
        .filter((element) => !element.hasAttribute("disabled") && element.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }
})();
