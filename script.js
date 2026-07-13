/* ==========================================================================
   SAVORIA — script.js
   Built feature-by-feature alongside each HTML section. Currently handles:
     1. Page-load state (triggers the logo rule + entrance animations)
     2. Sticky navbar glass transition on scroll
     3. Scroll progress bar
     4. Mobile menu (hamburger) toggle
     5. Scroll-reveal ([data-reveal] elements, e.g. About/Chef section)
     6. Chef video play/pause toggle (About section)
     7. Featured Menu category filter
     8. Gallery lightbox
     9. Testimonials carousel arrows
     10. Reservation form validation
     11. Newsletter signup validation
     12. Footer current year
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  /* --------------------------------------------------------------------
     1. PAGE LOAD STATE
     Adding this class after load (rather than having it in the HTML by
     default) is what lets the logo rule animate INTO view rather than
     simply appearing pre-drawn.
     -------------------------------------------------------------------- */
  requestAnimationFrame(() => {
    document.body.classList.add("is-loaded");
  });

  /* --------------------------------------------------------------------
     2 & 3. STICKY NAVBAR + SCROLL PROGRESS BAR
     One scroll listener drives both, since they're both a function of
     the same scrollY value — no reason to pay for two listeners.
     -------------------------------------------------------------------- */
  const navbar = document.getElementById("navbar");
  const progressBar = document.getElementById("progressBar");
  const SCROLL_THRESHOLD = 40; // px scrolled before the glass effect kicks in

  const handleScroll = () => {
    // Toggle the glass navbar state
    navbar.classList.toggle("navbar--scrolled", window.scrollY > SCROLL_THRESHOLD);

    // Update the progress bar width as a percentage of total scrollable height
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrolled = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;
    progressBar.style.setProperty("--scroll-progress", `${scrolled}%`);
  };

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll(); // run once on load in case the page is already scrolled (e.g. reload mid-page)

  /* --------------------------------------------------------------------
     4. MOBILE MENU (HAMBURGER)
     -------------------------------------------------------------------- */
  const hamburger = document.getElementById("hamburger");
  const navLinks = document.getElementById("navLinks");
  const navLinkItems = navLinks.querySelectorAll("[data-nav-link]");

  const closeMenu = () => {
    navLinks.classList.remove("is-open");
    hamburger.setAttribute("aria-expanded", "false");
    hamburger.setAttribute("aria-label", "Open navigation menu");
  };

  const openMenu = () => {
    navLinks.classList.add("is-open");
    hamburger.setAttribute("aria-expanded", "true");
    hamburger.setAttribute("aria-label", "Close navigation menu");
  };

  hamburger.addEventListener("click", () => {
    const isOpen = navLinks.classList.contains("is-open");
    isOpen ? closeMenu() : openMenu();
  });

  // Tapping a link closes the mobile menu so the destination is visible
  navLinkItems.forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  // Escape key closes the menu — keyboard users shouldn't get trapped
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navLinks.classList.contains("is-open")) {
      closeMenu();
      hamburger.focus();
    }
  });

  /* --------------------------------------------------------------------
     5. SCROLL REVEAL
     Any element marked [data-reveal] (currently the About/Chef media
     and content columns) fades/slides into place the first time it
     crosses into the viewport.

     Using IntersectionObserver instead of a scroll listener here because
     it doesn't run on every scroll frame — the browser only notifies us
     when an element's visibility actually changes, which is cheaper and
     is the correct tool for "has this appeared on screen yet" checks.
     -------------------------------------------------------------------- */
  const revealTargets = document.querySelectorAll("[data-reveal]");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target); // reveal once, then stop watching
          }
        });
      },
      {
        threshold: 0.2, // fires once ~20% of the element is visible
        rootMargin: "0px 0px -60px 0px", // triggers slightly before it reaches the very bottom edge
      }
    );

    revealTargets.forEach((target) => revealObserver.observe(target));
  } else {
    // Fallback for the rare browser without IntersectionObserver support:
    // reveal everything immediately rather than leaving content invisible.
    revealTargets.forEach((target) => target.classList.add("is-visible"));
  }

  /* --------------------------------------------------------------------
     6. CHEF VIDEO PLAY/PAUSE TOGGLE (About section)
     The video autoplays muted for the ambient effect, but autoplaying
     media must always be pausable — some users find continuous motion
     distracting, and that control has to be reachable by keyboard too.
     -------------------------------------------------------------------- */
  const chefVideo = document.querySelector(".about__video");
  const chefVideoToggle = document.getElementById("chefVideoToggle");

  if (chefVideo && chefVideoToggle) {
    chefVideoToggle.addEventListener("click", () => {
      const isPlaying = !chefVideo.paused;

      if (isPlaying) {
        chefVideo.pause();
        chefVideoToggle.setAttribute("aria-pressed", "false");
        chefVideoToggle.setAttribute("aria-label", "Play chef video");
      } else {
        chefVideo.play();
        chefVideoToggle.setAttribute("aria-pressed", "true");
        chefVideoToggle.setAttribute("aria-label", "Pause chef video");
      }
    });

    // If autoplay is blocked by the browser (some mobile browsers block it
    // even when muted, under certain data-saver settings), reflect that in
    // the button immediately instead of showing a "pause" icon for a video
    // that isn't actually playing.
    chefVideo.addEventListener("pause", () => {
      chefVideoToggle.setAttribute("aria-pressed", "false");
      chefVideoToggle.setAttribute("aria-label", "Play chef video");
    });

    chefVideo.addEventListener("play", () => {
      chefVideoToggle.setAttribute("aria-pressed", "true");
      chefVideoToggle.setAttribute("aria-label", "Pause chef video");
    });
  }

  /* --------------------------------------------------------------------
     7. FEATURED MENU — CATEGORY FILTER
     Pure client-side filtering: clicking a tab toggles the .is-hidden
     class on non-matching cards rather than removing them from the DOM,
     so no re-fetching or re-rendering is needed.
     -------------------------------------------------------------------- */
  const menuTabs = document.querySelectorAll(".menu__tab");
  const menuCards = document.querySelectorAll(".menu__card");
  const menuFilterStatus = document.getElementById("menuFilterStatus");

  menuTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const filter = tab.dataset.filter;

      // Update the tabs' visual + accessible pressed state
      menuTabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle("is-active", isActive);
        t.setAttribute("aria-pressed", String(isActive));
      });

      // Show/hide cards and count what's left visible
      let visibleCount = 0;
      menuCards.forEach((card) => {
        const matches = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !matches);
        if (matches) visibleCount += 1;
      });

      // The grid change is visual only — announce the result to screen
      // reader users via the live region sitting next to the grid.
      if (menuFilterStatus) {
        const label = filter === "all" ? "dishes" : filter;
        menuFilterStatus.textContent = `Showing ${visibleCount} ${label}.`;
      }
    });
  });

  /* --------------------------------------------------------------------
     8. GALLERY LIGHTBOX
     Clicking any gallery item opens a full-size preview. Built to be
     keyboard operable (Escape closes, arrow keys navigate) and to
     return focus to the item that opened it on close, since that's
     where a keyboard user's attention should land back.
     -------------------------------------------------------------------- */
  const galleryItems = Array.from(document.querySelectorAll(".gallery__item"));
  const lightbox = document.getElementById("lightbox");

  if (lightbox && galleryItems.length) {
    const lightboxImage = document.getElementById("lightboxImage");
    const lightboxClose = document.getElementById("lightboxClose");
    const lightboxPrev = document.getElementById("lightboxPrev");
    const lightboxNext = document.getElementById("lightboxNext");
    const lightboxBackdrop = lightbox.querySelector("[data-lightbox-close]");

    let activeIndex = 0;
    let previouslyFocusedElement = null;

    const renderLightboxImage = (index) => {
      // Wrap the index so Prev/Next cycle around both ends of the gallery
      activeIndex = (index + galleryItems.length) % galleryItems.length;
      const item = galleryItems[activeIndex];
      lightboxImage.src = item.dataset.full;
      lightboxImage.alt = item.querySelector(".gallery__image").alt;
    };

    const openLightbox = (index) => {
      previouslyFocusedElement = document.activeElement;
      renderLightboxImage(index);
      lightbox.hidden = false;
      document.body.classList.add("no-scroll"); // prevents the page scrolling behind the overlay
      lightboxClose.focus();
    };

    const closeLightbox = () => {
      lightbox.hidden = true;
      document.body.classList.remove("no-scroll");
      lightboxImage.src = ""; // stops the (now-hidden) image continuing to download/decode
      if (previouslyFocusedElement) previouslyFocusedElement.focus();
    };

    galleryItems.forEach((item, index) => {
      item.addEventListener("click", () => openLightbox(index));
    });

    lightboxClose.addEventListener("click", closeLightbox);
    lightboxBackdrop.addEventListener("click", closeLightbox);
    lightboxPrev.addEventListener("click", () => renderLightboxImage(activeIndex - 1));
    lightboxNext.addEventListener("click", () => renderLightboxImage(activeIndex + 1));

    document.addEventListener("keydown", (e) => {
      if (lightbox.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") renderLightboxImage(activeIndex - 1);
      if (e.key === "ArrowRight") renderLightboxImage(activeIndex + 1);
    });
  }

  /* --------------------------------------------------------------------
     9. TESTIMONIALS CAROUSEL
     The track is a native scroll-snap container (see style.css), so the
     arrows just need to scroll it by one card's width — no manual
     slide-position math, and touch/swipe keeps working for free.
     -------------------------------------------------------------------- */
  const testimonialsTrack = document.getElementById("testimonialsTrack");
  const testimonialPrev = document.getElementById("testimonialPrev");
  const testimonialNext = document.getElementById("testimonialNext");

  if (testimonialsTrack && testimonialPrev && testimonialNext) {
    const scrollByOneCard = (direction) => {
      const card = testimonialsTrack.querySelector(".testimonial");
      if (!card) return;
      const gap = parseFloat(getComputedStyle(testimonialsTrack).columnGap) || 0;
      const distance = card.getBoundingClientRect().width + gap;
      testimonialsTrack.scrollBy({ left: direction * distance, behavior: "smooth" });
    };

    testimonialPrev.addEventListener("click", () => scrollByOneCard(-1));
    testimonialNext.addEventListener("click", () => scrollByOneCard(1));
  }

  /* --------------------------------------------------------------------
     10. RESERVATION FORM VALIDATION
     The form has `novalidate` in the HTML because native browser error
     bubbles look inconsistent across browsers and can't be styled to
     match the glass panel — so validation and error messaging are
     handled here instead, one small pure function per field.
     -------------------------------------------------------------------- */
  const reservationForm = document.getElementById("reservationForm");
  const reservationSuccess = document.getElementById("reservationSuccess");

  if (reservationForm) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const fieldValidators = {
      resName: (value) => (value.trim() ? "" : "Please enter your name."),
      resEmail: (value) => {
        if (!value.trim()) return "Please enter your email.";
        return emailPattern.test(value) ? "" : "Please enter a valid email address.";
      },
      resPhone: (value) => {
        const digitCount = value.replace(/\D/g, "").length;
        if (!value.trim()) return "Please enter a phone number.";
        return digitCount >= 7 ? "" : "Please enter a valid phone number.";
      },
      resGuests: (value) => (value ? "" : "Please select a party size."),
      resDate: (value) => {
        if (!value) return "Please choose a date.";
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return new Date(value) >= today ? "" : "Please choose a date from today onward.";
      },
      resTime: (value) => (value ? "" : "Please choose a time."),
    };

    const setFieldError = (fieldId, message) => {
      const input = document.getElementById(fieldId);
      const errorEl = document.getElementById(`${fieldId}Error`);
      input.classList.toggle("is-invalid", Boolean(message));
      errorEl.textContent = message;
    };

    // Re-validate a field as the user corrects it, but only once it has
    // already been flagged — no one wants to be told a field is wrong
    // while they're still typing their first pass at it.
    Object.keys(fieldValidators).forEach((fieldId) => {
      const input = document.getElementById(fieldId);
      input.addEventListener("input", () => {
        const errorEl = document.getElementById(`${fieldId}Error`);
        if (errorEl.textContent) {
          setFieldError(fieldId, fieldValidators[fieldId](input.value));
        }
      });
    });

    reservationForm.addEventListener("submit", (e) => {
      e.preventDefault();
      let firstInvalidInput = null;

      Object.keys(fieldValidators).forEach((fieldId) => {
        const input = document.getElementById(fieldId);
        const message = fieldValidators[fieldId](input.value);
        setFieldError(fieldId, message);
        if (message && !firstInvalidInput) firstInvalidInput = input;
      });

      if (firstInvalidInput) {
        reservationSuccess.textContent = "";
        firstInvalidInput.focus();
        return;
      }

      // No backend exists yet — this only simulates a successful booking
      // client-side, which is the correct scope for a static site.
      const firstName = document.getElementById("resName").value.trim().split(" ")[0];
      reservationSuccess.textContent =
        `Thank you, ${firstName} — your table request has been received. We'll confirm by email shortly.`;
      reservationForm.reset();

      Object.keys(fieldValidators).forEach((fieldId) => setFieldError(fieldId, ""));
    });
  }

  /* --------------------------------------------------------------------
     11. NEWSLETTER SIGNUP VALIDATION (Footer)
     -------------------------------------------------------------------- */
  const newsletterForm = document.getElementById("newsletterForm");
  const newsletterStatus = document.getElementById("newsletterStatus");

  if (newsletterForm) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const emailInput = document.getElementById("newsletterEmail");

      if (!emailPattern.test(emailInput.value)) {
        newsletterStatus.textContent = "Please enter a valid email address.";
        newsletterStatus.classList.add("is-error");
        return;
      }

      newsletterStatus.textContent = "You're on the list — welcome to Savoria.";
      newsletterStatus.classList.remove("is-error");
      newsletterForm.reset();
    });
  }

  /* --------------------------------------------------------------------
     12. FOOTER — CURRENT YEAR
     Keeps the copyright year correct without a manual edit every
     January.
     -------------------------------------------------------------------- */
  const currentYearEl = document.getElementById("currentYear");
  if (currentYearEl) {
    currentYearEl.textContent = new Date().getFullYear();
  }
});