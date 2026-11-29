(function () {
  var iconChooserConfig = window.wagtailIconChooserConfig || {};

  function resolveLocale() {
    var lang = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
    if (lang.indexOf("ar") === 0) return "ar";
    if (lang.indexOf("fr") === 0) return "fr";
    return "en";
  }

  function getMessageMap() {
    var i18n = iconChooserConfig.messagesI18n;
    if (i18n && typeof i18n === "object") {
      var locale = resolveLocale();
      if (i18n[locale]) return i18n[locale];
      if (i18n.en) return i18n.en;
    }
    return iconChooserConfig.messages || {};
  }

  function t(key, fallback) {
    var I18N = getMessageMap();
    if (I18N[key]) return I18N[key];
    return fallback !== undefined ? fallback : key;
  }

  var MAX_RETRIES = 20;
  var RETRY_MS = 250;
  var tries = 0;
  var modalEl = null;
  var activeInput = null;
  var iconNamesCache = null;
  /** Icons per row (virtual rows = less DOM; matches grid columns). */
  var ICONS_PER_ROW = 4;

  function getLucideIcons() {
    if (!window.lucide) return null;
    if (window.lucide.icons) return window.lucide.icons;
    if (window.lucide.IconNode) return window.lucide.IconNode;
    return null;
  }

  function getIconNames() {
    if (iconNamesCache) return iconNamesCache;
    var iconsMap = getLucideIcons();
    if (!iconsMap) return null;
    var names = {};
    Object.keys(iconsMap).forEach(function (name) {
      names[toUpperCamelCase(name)] = true;
    });
    iconNamesCache = Object.keys(names).sort();
    return iconNamesCache;
  }

  function toLucideName(value) {
    if (!value) return value;
    if (value.indexOf("-") !== -1) return value.toLowerCase();
    return value
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
      .replace(/_/g, "-")
      .toLowerCase();
  }

  function toUpperCamelCase(value) {
    if (!value) return value;
    if (value.indexOf("-") !== -1 || value.indexOf("_") !== -1) {
      return value
        .replace(/[_-]+/g, " ")
        .split(" ")
        .filter(Boolean)
        .map(function (part) {
          return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        })
        .join("");
    }
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderLucideIn(root) {
    if (!window.lucide || typeof window.lucide.createIcons !== "function") return;
    window.lucide.createIcons({ root: root });
  }

  function ensurePrefixEl(input) {
    var wrap = input.closest(".icon-chooser-field-wrap");
    if (!wrap) {
      if (!input.parentNode) return null;
      wrap = document.createElement("span");
      wrap.className = "icon-chooser-field-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
    }
    var prefix = wrap.querySelector(".icon-chooser-prefix");
    if (!prefix) {
      prefix = document.createElement("span");
      prefix.className = "icon-chooser-prefix";
      prefix.setAttribute("data-icon-chooser-prefix", "");
      prefix.setAttribute("aria-hidden", "true");
      wrap.insertBefore(prefix, input);
    }
    return prefix;
  }

  function resolveIconNode(pascalName) {
    if (!pascalName || !window.lucide) return null;
    if (window.lucide[pascalName]) return window.lucide[pascalName];
    var iconsMap = getLucideIcons();
    if (!iconsMap) return null;
    if (iconsMap[pascalName]) return iconsMap[pascalName];
    var kebab = toLucideName(pascalName);
    var keys = Object.keys(iconsMap);
    for (var i = 0; i < keys.length; i += 1) {
      var key = keys[i];
      if (key === pascalName || toLucideName(key) === kebab) {
        return iconsMap[key];
      }
    }
    return null;
  }

  function updatePrefixIcon(input) {
    var prefix = ensurePrefixEl(input);
    if (!prefix) return;
    var value = (input.value || "").trim();
    var rendered = prefix.getAttribute("data-icon-value") || "";
    if (value === rendered && (!value || prefix.querySelector("svg"))) {
      return;
    }
    prefix.setAttribute("data-icon-value", value);
    prefix.innerHTML = "";
    if (!value) return;

    var pascal = toUpperCamelCase(value);
    var iconNode = resolveIconNode(pascal);
    if (iconNode && window.lucide && typeof window.lucide.createElement === "function") {
      prefix.appendChild(
        window.lucide.createElement(iconNode, {
          width: 18,
          height: 18,
          "stroke-width": 2,
        })
      );
      return;
    }

    var icon = document.createElement("i");
    icon.setAttribute("data-lucide", toLucideName(pascal));
    prefix.appendChild(icon);
    renderLucideIn(prefix);
  }

  function schedulePrefixRefresh(input) {
    updatePrefixIcon(input);
    window.requestAnimationFrame(function () {
      updatePrefixIcon(input);
    });
  }

  function refreshAllPrefixIcons() {
    document.querySelectorAll("input[data-icon-chooser='true']").forEach(updatePrefixIcon);
  }

  var syncTimerStarted = false;

  function startValueSyncTimer() {
    if (syncTimerStarted) return;
    syncTimerStarted = true;
    window.setInterval(function () {
      if (document.hidden || !getLucideIcons()) return;
      refreshAllPrefixIcons();
    }, 750);
  }

  function placeTriggerButton(input, wrap) {
    var host = wrap || input;
    if (!host.parentNode) return;

    var misplaced = host.querySelector(":scope > .icon-chooser-trigger");
    if (misplaced && host !== input) {
      host.parentNode.insertBefore(misplaced, host.nextSibling);
    }

    var trigger =
      host.nextElementSibling &&
      host.nextElementSibling.classList.contains("icon-chooser-trigger")
        ? host.nextElementSibling
        : null;

    if (!trigger) {
      trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "button button-secondary icon-chooser-trigger";
      trigger.textContent = t("chooseIcon", "Choose icon");
      trigger.addEventListener("click", function () {
        openModalForInput(input);
      });
      if (host.after) {
        host.after(trigger);
      } else {
        host.parentNode.insertBefore(trigger, host.nextSibling);
      }
    }
  }

  function ensureDelegateClick(scrollEl) {
    if (!scrollEl || scrollEl.dataset.iconChooserDelegated === "true") return;
    scrollEl.dataset.iconChooserDelegated = "true";
    scrollEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".icon-chooser-item");
      if (!btn || !scrollEl.contains(btn)) return;
      e.preventDefault();
      var upper = btn.getAttribute("data-icon-upper");
      if (upper) chooseIcon(upper);
    });
  }

  function buildRowHtml(chunk) {
    var parts = chunk.map(function (iconName) {
      var upperName = toUpperCamelCase(iconName);
      var lucideName = toLucideName(iconName);
      return (
        '<button type="button" class="icon-chooser-item" data-icon-upper="' +
        escapeHtml(upperName) +
        '">' +
        '<i data-lucide="' +
        escapeHtml(lucideName) +
        '"></i>' +
        '<span class="icon-chooser-item-name">' +
        escapeHtml(upperName) +
        "</span></button>"
      );
    });
    return '<div class="icon-chooser-row">' + parts.join("") + "</div>";
  }

  function buildClusterizeRows(iconNames) {
    if (!iconNames.length) {
      return [
        '<div class="icon-chooser-empty">' +
          escapeHtml(t("noMatch", "No icons match your search.")) +
          "</div>",
      ];
    }
    var rows = [];
    for (var i = 0; i < iconNames.length; i += ICONS_PER_ROW) {
      rows.push(buildRowHtml(iconNames.slice(i, i + ICONS_PER_ROW)));
    }
    return rows;
  }

  function ensureModalStyles() {
    if (document.getElementById("icon-chooser-modal-styles")) return;

    var style = document.createElement("style");
    style.id = "icon-chooser-modal-styles";
    // Use Wagtail semantic tokens so light/dark themes stay in sync with the admin.
    style.textContent =
      ".icon-chooser-modal-overlay{position:fixed;inset:0;background:color-mix(in srgb,var(--w-color-black) 45%,transparent);display:none;z-index:2000;}" +
      ".icon-chooser-modal{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(900px,92vw);max-height:80vh;background:var(--w-color-surface-page);color:var(--w-color-text-context);border:1px solid var(--w-color-border-furniture);border-radius:6px;box-shadow:0 10px 40px color-mix(in srgb,var(--w-color-black) 35%,transparent);display:none;z-index:2001;overflow:hidden;}" +
      ".icon-chooser-head{display:flex;gap:8px;align-items:center;padding:12px;border-bottom:1px solid var(--w-color-border-furniture);background:var(--w-color-surface-header);}" +
      ".icon-chooser-search{flex:1;padding:8px 10px;border:1px solid var(--w-color-border-field-default);border-radius:4px;background:var(--w-color-surface-field);color:var(--w-color-text-label);outline:none;}" +
      ".icon-chooser-search::placeholder{color:var(--w-color-text-placeholder);}" +
      ".icon-chooser-search:hover{border-color:var(--w-color-border-field-hover);}" +
      ".icon-chooser-search:focus{border-color:var(--w-color-focus);box-shadow:0 0 0 1px var(--w-color-focus);}" +
      ".icon-chooser-grid{padding:12px;background:var(--w-color-surface-page);}" +
      ".icon-chooser-clusterize-scroll{max-height:60vh!important;}" +
      ".icon-chooser-clusterize-content{min-height:48px;}" +
      ".icon-chooser-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:100%;}" +
      ".icon-chooser-empty{padding:16px;text-align:center;color:var(--w-color-text-meta);font-size:14px;}" +
      ".icon-chooser-item{display:flex;gap:8px;align-items:center;padding:8px;border:1px solid var(--w-color-border-furniture);border-radius:6px;background:var(--w-color-surface-field);color:var(--w-color-text-label);cursor:pointer;text-align:left;width:100%;box-sizing:border-box;}" +
      ".icon-chooser-item:hover{background:var(--w-color-surface-button-outline-hover);border-color:var(--w-color-border-button-outline-hover);color:var(--w-color-text-button-outline-hover);}" +
      ".icon-chooser-item:focus-visible{outline:2px solid var(--w-color-focus);outline-offset:2px;}" +
      ".icon-chooser-item svg{width:18px;height:18px;flex:0 0 auto;color:inherit;stroke:currentColor;}" +
      ".icon-chooser-item-name{font-size:12px;line-height:1.2;word-break:break-word;}" +
      "@media (max-width:767px){" +
      ".icon-chooser-item{justify-content:center;padding:10px;}" +
      ".icon-chooser-item-name{display:none;}" +
      "}";
    document.head.appendChild(style);
  }

  function createModal() {
    if (modalEl) return modalEl;

    ensureModalStyles();

    var overlay = document.createElement("div");
    overlay.className = "icon-chooser-modal-overlay";

    var modal = document.createElement("div");
    modal.className = "icon-chooser-modal";
    modal.innerHTML =
      '<div class="icon-chooser-head">' +
      '<input class="icon-chooser-search" type="text" placeholder="' +
      escapeHtml(t("searchPlaceholder", "Search icons...")) +
      '" autocomplete="off">' +
      '<button type="button" class="button button-secondary icon-chooser-close">' +
      escapeHtml(t("close", "Close")) +
      "</button>" +
      "</div>" +
      '<div class="icon-chooser-grid">' +
      '<div class="clusterize-scroll icon-chooser-clusterize-scroll">' +
      '<div class="clusterize-content icon-chooser-clusterize-content"></div>' +
      "</div>" +
      "</div>";

    document.body.appendChild(overlay);
    document.body.appendChild(modal);

    var scrollEl = modal.querySelector(".icon-chooser-clusterize-scroll");
    ensureDelegateClick(scrollEl);

    overlay.addEventListener("click", closeModal);
    modal.querySelector(".icon-chooser-close").addEventListener("click", closeModal);
    modal.querySelector(".icon-chooser-search").addEventListener("input", function (event) {
      renderGrid(event.target.value || "");
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeModal();
    });

    modalEl = { overlay: overlay, modal: modal, clusterize: null };
    return modalEl;
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.overlay.style.display = "none";
    modalEl.modal.style.display = "none";
    activeInput = null;
  }

  function chooseIcon(iconName) {
    if (!activeInput) return;
    var input = activeInput;
    input.value = toUpperCamelCase(iconName);
    schedulePrefixRefresh(input);
    input.dispatchEvent(new Event("change", { bubbles: true }));
    closeModal();
    window.setTimeout(function () {
      schedulePrefixRefresh(input);
    }, 50);
  }

  function renderGrid(filterTerm) {
    var modal = createModal();
    var scrollEl = modal.modal.querySelector(".icon-chooser-clusterize-scroll");
    var contentEl = modal.modal.querySelector(".icon-chooser-clusterize-content");
    var iconNames = getIconNames() || [];
    var normalized = (filterTerm || "").trim().toLowerCase();
    var filtered = normalized
      ? iconNames.filter(function (name) {
          var upperName = String(name || "");
          var lucideName = toLucideName(upperName);
          var searchableUpper = upperName.toLowerCase();
          return (
            searchableUpper.indexOf(normalized) !== -1 ||
            lucideName.indexOf(normalized) !== -1
          );
        })
      : iconNames;

    var rowHtmls = buildClusterizeRows(filtered);

    if (scrollEl) scrollEl.scrollTop = 0;

    if (typeof window.Clusterize !== "function") {
      contentEl.innerHTML = rowHtmls.join("");
      renderLucideIn(contentEl);
      return;
    }

    if (modal.clusterize) {
      modal.clusterize.update(rowHtmls);
      window.requestAnimationFrame(function () {
        renderLucideIn(contentEl);
      });
      return;
    }

    contentEl.innerHTML = "";
    modal.clusterize = new window.Clusterize({
      rows: rowHtmls,
      scrollElem: scrollEl,
      contentElem: contentEl,
      show_no_data_row: false,
      tag: "div",
      rows_in_block: 14,
      blocks_in_cluster: 2,
      callbacks: {
        clusterChanged: function () {
          renderLucideIn(contentEl);
        },
      },
    });

    window.requestAnimationFrame(function () {
      renderLucideIn(contentEl);
    });
  }

  function openModalForInput(input) {
    var modal = createModal();
    activeInput = input;
    modal.overlay.style.display = "block";
    modal.modal.style.display = "block";

    var search = modal.modal.querySelector(".icon-chooser-search");
    search.value = "";
    renderGrid("");
    var scrollEl = modal.modal.querySelector(".icon-chooser-clusterize-scroll");
    if (scrollEl) scrollEl.scrollTop = 0;
    search.focus();
  }

  function initInput(input) {
    if (input.dataset.iconChooserReady === "true") return;

    input.dataset.iconChooserReady = "true";
    input.readOnly = true;
    if (input.value) {
      input.value = toUpperCamelCase(input.value);
    }

    ensurePrefixEl(input);
    var wrap = input.closest(".icon-chooser-field-wrap");
    placeTriggerButton(input, wrap);
    input.addEventListener("click", function () {
      openModalForInput(input);
    });
    input.addEventListener("change", function () {
      schedulePrefixRefresh(input);
    });
    input.addEventListener("input", function () {
      schedulePrefixRefresh(input);
    });
    schedulePrefixRefresh(input);
  }

  function bootstrap() {
    var inputs = document.querySelectorAll("input[data-icon-chooser='true']");
    if (!inputs.length) return;
    inputs.forEach(initInput);
    startValueSyncTimer();
    if (getLucideIcons()) {
      refreshAllPrefixIcons();
    }
  }

  function bootstrapWithRetry() {
    bootstrap();
    if (getIconNames()) {
      refreshAllPrefixIcons();
      return;
    }

    if (tries < MAX_RETRIES) {
      tries += 1;
      window.setTimeout(bootstrapWithRetry, RETRY_MS);
    }
  }

  var bootstrapPending = false;

  function scheduleBootstrap() {
    if (bootstrapPending) return;
    bootstrapPending = true;
    window.setTimeout(function () {
      bootstrapPending = false;
      bootstrap();
    }, 150);
  }

  function setupObservers() {
    if (!window.MutationObserver) return;
    var observer = new MutationObserver(function (records) {
      var externalChange = records.some(function (record) {
        var target = record.target;
        if (!target || !target.closest) return true;
        if (target.closest(".icon-chooser-prefix")) return false;
        if (target.closest(".icon-chooser-modal")) return false;
        if (target.id === "icon-chooser-modal-styles") return false;
        return true;
      });
      if (!externalChange) return;
      scheduleBootstrap();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bootstrapWithRetry();
      setupObservers();
    });
  } else {
    bootstrapWithRetry();
    setupObservers();
  }
})();
