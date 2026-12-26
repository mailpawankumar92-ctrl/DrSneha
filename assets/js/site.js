(function () {
  var toggle = document.querySelector("[data-menu-toggle]");
  var panel = document.querySelector("[data-mobile-panel]");
  var pendingAnalyticsEvents = [];

  var trackEvent = function (name, params) {
    params = params || {};
    params.transport_type = "beacon";

    if (typeof window.gtag === "function") {
      window.gtag("event", name, params);
      return;
    }

    pendingAnalyticsEvents.push({ name: name, params: params });
  };

  if (toggle && panel) {
    var setMenu = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      panel.classList.toggle("open", open);
      document.body.classList.toggle("menu-open", open);
      // The page behind the open menu does not take focus or taps.
      document.querySelectorAll("main, .footer, .mobile-sticky-cta, .skip-link").forEach(function (part) { part.inert = open; });
    };

    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    panel.addEventListener("click", function (event) {
      if (event.target.closest && event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && panel.classList.contains("open")) {
        setMenu(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 980 && panel.classList.contains("open")) setMenu(false);
    });
  }

  var sticky = document.querySelector(".mobile-sticky-cta");
  var heroCta = document.querySelector('.hero .btn-primary[href="/contact"], .page-hero .btn-primary[href="/contact"], .hm-hero .btn[href="/contact"]');
  if (sticky && heroCta && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      sticky.classList.toggle("is-hidden", entries[0].isIntersecting);
    }).observe(heroCta);
  }

  // On phones, fold the cards in [data-fold] sections to their headings.
  var foldCards = document.querySelectorAll("[data-fold] .card");
  var phone = window.matchMedia("(max-width: 559px)");
  var setFolds = function () {
    foldCards.forEach(function (card, index) {
      var heading = card.querySelector("h3");
      var text = card.querySelector("p");
      if (!heading || !text) return;
      var button = heading.querySelector(".fold-button");
      if (phone.matches && !button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "fold-button";
        button.textContent = heading.textContent;
        text.id = text.id || "fold-" + index;
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-controls", text.id);
        heading.textContent = "";
        heading.appendChild(button);
        text.hidden = true;
        card.classList.add("fold-card");
        button.addEventListener("click", function () {
          var open = button.getAttribute("aria-expanded") === "true";
          button.setAttribute("aria-expanded", String(!open));
          text.hidden = open;
        });
      } else if (!phone.matches && button) {
        heading.textContent = button.textContent;
        text.hidden = false;
        card.classList.remove("fold-card");
      }
    });
  };
  if (foldCards.length) {
    setFolds();
    if (phone.addEventListener) phone.addEventListener("change", setFolds);
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest("a[href]") : null;
    if (!link) return;

    var href = link.getAttribute("href") || "";
    var label = (link.textContent || "").trim().replace(/\s+/g, " ");

    if (href.indexOf("psychologytoday.com") !== -1) {
      trackEvent("book_appointment_click", {
        link_url: href,
        link_text: label || "Psychology Today"
      });
    } else if (href.indexOf("hotdoc.com.au") !== -1) {
      trackEvent("booking_profile_click", {
        link_url: href,
        link_text: label || "HotDoc"
      });
    } else if (href.indexOf("mailto:") === 0) {
      trackEvent("contact_email_click", {
        link_url: href,
        link_text: label || "Email"
      });
    } else if (href.indexOf("tel:") === 0) {
      trackEvent("contact_phone_click", {
        link_url: href,
        link_text: label || "Phone"
      });
    }
  });


  // Enquiry form: a short message below each field that needs attention.
  var form = document.querySelector(".enquiry-form");
  if (form) {
    form.noValidate = true;
    var messageFor = function (field) {
      if (field.validity.valid) return "";
      if (field.validity.valueMissing) return field.type === "email" ? "Enter your email address." : "Enter your name.";
      return "Enter a full email address, for example name@example.com.";
    };
    var showMessage = function (field) {
      var id = field.id + "-error";
      var note = document.getElementById(id);
      var text = messageFor(field);
      if (!text) {
        if (note) note.remove();
        field.removeAttribute("aria-invalid");
        field.removeAttribute("aria-describedby");
        return;
      }
      if (!note) {
        note = document.createElement("p");
        note.id = id;
        note.className = "field-error";
        field.insertAdjacentElement("afterend", note);
      }
      note.textContent = text;
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", id);
    };
    var required = form.querySelectorAll("input[required]");
    required.forEach(function (field) {
      field.addEventListener("input", function () {
        if (field.getAttribute("aria-invalid")) showMessage(field);
      });
    });
    form.addEventListener("submit", function (event) {
      required.forEach(showMessage);
      var first = form.querySelector('[aria-invalid="true"]');
      if (first) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  window.addEventListener("load", function () {
    var loadAnalytics = function () {
      if (window.__analyticsLoaded) return;
      window.__analyticsLoaded = true;

      var script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=G-12Q1JF38PZ";
      document.head.appendChild(script);

      window.dataLayer = window.dataLayer || [];
      function gtag(){ window.dataLayer.push(arguments); }
      window.gtag = gtag;
      gtag("js", new Date());
      gtag("config", "G-12Q1JF38PZ", { anonymize_ip: true });

      pendingAnalyticsEvents.forEach(function (event) {
        gtag("event", event.name, event.params);
      });
      pendingAnalyticsEvents = [];
    };

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(loadAnalytics, { timeout: 3000 });
    } else {
      window.setTimeout(loadAnalytics, 1800);
    }
  });
})();
