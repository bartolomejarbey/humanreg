/* ==========================================================================
   Refresh Studio Kadaň — Global JavaScript
   Mobile menu, navbar scroll state, scroll reveal, floating CTA, stat counters.
   ========================================================================== */

(function () {
  "use strict";

  /* --- Mobile Menu Toggle --- */
  var navToggle = document.querySelector(".nav-toggle");
  var mainNav = document.querySelector(".main-nav");

  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      var isOpen = mainNav.classList.toggle("is-open");
      navToggle.classList.toggle("is-active", isOpen);
      navToggle.setAttribute("aria-expanded", String(isOpen));
      document.body.style.overflow = isOpen ? "hidden" : "";
    });

    mainNav.querySelectorAll(".main-nav__link").forEach(function (link) {
      // Dropdown toggle (Služby) na mobilu se NEzavírá menu, jen expanduje sub-list
      if (link.classList.contains("main-nav__dropdown-toggle")) return;
      link.addEventListener("click", function () {
        mainNav.classList.remove("is-open");
        navToggle.classList.remove("is-active");
        navToggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });

    // Dropdown link uvnitř Služby — kliknutí zavře celé mobile menu
    mainNav.querySelectorAll(".main-nav__dropdown-link").forEach(function (link) {
      link.addEventListener("click", function () {
        mainNav.classList.remove("is-open");
        navToggle.classList.remove("is-active");
        navToggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1024 && mainNav.classList.contains("is-open")) {
        mainNav.classList.remove("is-open");
        navToggle.classList.remove("is-active");
        navToggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      }
    });
  }

  /* --- Služby dropdown toggle (klik = toggle aria-expanded) --- */
  var dropdownToggles = document.querySelectorAll(".main-nav__dropdown-toggle");
  dropdownToggles.forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var expanded = btn.getAttribute("aria-expanded") === "true";
      dropdownToggles.forEach(function (other) {
        if (other !== btn) other.setAttribute("aria-expanded", "false");
      });
      btn.setAttribute("aria-expanded", String(!expanded));
    });
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".main-nav__item--dropdown")) {
      dropdownToggles.forEach(function (btn) {
        btn.setAttribute("aria-expanded", "false");
      });
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      dropdownToggles.forEach(function (btn) {
        btn.setAttribute("aria-expanded", "false");
      });
    }
  });

  /* --- Navbar scroll state + Floating CTA visibility --- */
  var header = document.querySelector(".site-header");
  var floatingCta = document.querySelector(".floating-cta");

  var onScroll = function () {
    var y = window.scrollY;

    if (header) {
      header.classList.toggle("scrolled", y > 80);
    }

    if (floatingCta) {
      floatingCta.classList.toggle("show", y > 600);
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* --- Scroll Reveal (IntersectionObserver) --- */
  var revealElements = document.querySelectorAll(".fade-in, .reveal");

  if (revealElements.length > 0 && "IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    revealElements.forEach(function (el) {
      el.classList.add("is-visible");
      el.classList.add("visible");
    });
  }

  /* --- Stat Counter Animation --- */
  var statNumbers = document.querySelectorAll(".stat-number[data-target]");

  function animateCounter(el) {
    var target = parseInt(el.getAttribute("data-target"), 10);
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";

    // Pro malá čísla nedává count-up smysl — skoč rovnou na cíl
    if (!isFinite(target) || target <= 5) {
      el.textContent = prefix + target.toLocaleString("cs-CZ") + suffix;
      return;
    }

    var duration = 1800;
    var start = performance.now();

    function tick(now) {
      var elapsed = now - start;
      var progress = Math.min(elapsed / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.floor(target * eased);
      el.textContent = prefix + current.toLocaleString("cs-CZ") + suffix;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  }

  if (statNumbers.length > 0 && "IntersectionObserver" in window) {
    var statsObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            statsObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );

    statNumbers.forEach(function (el) {
      statsObserver.observe(el);
    });
  }

  /* --- Video modal: click-to-play self-hosted MP4 (nuskin tiles).
     Žádný preload v <video> dokud user neklikne → mobile data + Safari
     autoplay restrictions: vždy spuštěno user gestem, takže funguje i iOS. */
  var videoModal = document.getElementById("videoModal");
  var videoModalPlayer = document.getElementById("videoModalPlayer");
  var videoTriggers = document.querySelectorAll(".nuskin-video-trigger");

  if (videoModal && videoModalPlayer && videoTriggers.length > 0) {
    var videoModalClose = videoModal.querySelector(".video-modal__close");
    var lastVideoTrigger = null;

    function openVideoModal(src, trigger) {
      lastVideoTrigger = trigger || null;
      videoModalPlayer.src = src;
      videoModal.classList.add("is-active");
      document.body.style.overflow = "hidden";
      // Přesuň fokus do modalu (a11y: dialog musí dostat fokus)
      if (videoModalClose) videoModalClose.focus();
      // Play až po short delay aby src stihl propagate (Safari quirk)
      setTimeout(function () {
        var p = videoModalPlayer.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      }, 50);
    }

    function closeVideoModal() {
      videoModalPlayer.pause();
      videoModalPlayer.removeAttribute("src");
      videoModalPlayer.load();
      videoModal.classList.remove("is-active");
      document.body.style.overflow = "";
      // Vrať fokus na spouštěcí tlačítko
      if (lastVideoTrigger && typeof lastVideoTrigger.focus === "function") lastVideoTrigger.focus();
      lastVideoTrigger = null;
    }

    videoTriggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var src = btn.getAttribute("data-video-src");
        if (src) openVideoModal(src, btn);
      });
    });

    if (videoModalClose) videoModalClose.addEventListener("click", closeVideoModal);

    videoModal.addEventListener("click", function (e) {
      if (e.target === videoModal) closeVideoModal();
    });

    document.addEventListener("keydown", function (e) {
      if (!videoModal.classList.contains("is-active")) return;
      if (e.key === "Escape") {
        closeVideoModal();
        return;
      }
      // Focus trap: drž Tab uvnitř modalu
      if (e.key === "Tab") {
        var nodes = videoModal.querySelectorAll(
          'button, [href], video[controls], [tabindex]:not([tabindex="-1"])'
        );
        var focusables = [];
        for (var i = 0; i < nodes.length; i++) {
          if (nodes[i] === videoModalClose || nodes[i].offsetParent !== null) focusables.push(nodes[i]);
        }
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (focusables.indexOf(document.activeElement) === -1) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* --- Prosincová akce Human Regenerator --- */
  var offerEndsAt = Date.parse("2027-01-01T00:00:00+01:00");
  if (Date.now() >= offerEndsAt) return;

  var offerElements = document.querySelectorAll(".price-hero-offer, #akce-human-regenerator");
  offerElements.forEach(function (element) {
    element.hidden = false;
  });

  if (/^\/dekujeme(?:\.html)?\/?$/.test(window.location.pathname)) return;

  var offerSessionKey = "refreshstudio:offer:2026-12";
  try {
    if (sessionStorage.getItem(offerSessionKey)) return;
  } catch (error) {
    // Prohlížeč může úložiště v soukromém režimu blokovat.
  }

  var offerDialog = document.createElement("dialog");
  if (typeof offerDialog.showModal !== "function") return;
  offerDialog.className = "offer-dialog";
  offerDialog.setAttribute("aria-label", "Akce Human Regenerator");
  offerDialog.setAttribute("data-i18n-aria", "offer.label");
  offerDialog.innerHTML = `
    <button class="offer-dialog__close" type="button" aria-label="Zavřít nabídku" data-i18n-aria="offer.close" autofocus>×</button>
    <img class="offer-dialog__poster" width="1088" height="1344" alt="Akce Human Regenerator: 10 procedur za 25 000 Kč do 31. 12. 2026" data-i18n-alt="offer.poster">
    <a class="offer-dialog__link" href="/cenik#akce-human-regenerator" data-i18n="offer.link">Zobrazit nabídku v ceníku</a>
  `;

  var offerPoster = offerDialog.querySelector("img");
  offerDialog.querySelector("button").addEventListener("click", function () {
    offerDialog.close();
  });
  offerDialog.querySelector("a").addEventListener("click", function () {
    offerDialog.close();
  });
  offerDialog.addEventListener("click", function (event) {
    if (event.target === offerDialog) offerDialog.close();
  });
  offerDialog.addEventListener("close", function () {
    offerDialog.remove();
  });

  offerPoster.addEventListener("load", function () {
    if (Date.now() >= offerEndsAt) {
      offerDialog.remove();
      offerElements.forEach(function (element) {
        element.hidden = true;
      });
      return;
    }

    offerDialog.showModal();
    try {
      sessionStorage.setItem(offerSessionKey, "1");
    } catch (error) {
      // Plakát je použitelný i bez uloženého stavu.
    }
  }, { once: true });

  offerPoster.addEventListener("error", function () {
    offerDialog.remove();
  }, { once: true });

  document.body.appendChild(offerDialog);
  offerPoster.src = "/images/promo/human-regenerator-akce-2026-12.webp";
})();
