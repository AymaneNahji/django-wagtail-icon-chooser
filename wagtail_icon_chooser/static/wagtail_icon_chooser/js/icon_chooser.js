(function () {
  /** Read live config: Wagtail sets ``wagtailIconChooserConfig`` after widget media JS may load. */
  function getConfig() {
    return window.wagtailIconChooserConfig || {};
  }

  function resolveLocale() {
    var lang = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
    if (lang.indexOf("ar") === 0) return "ar";
    if (lang.indexOf("fr") === 0) return "fr";
    return "en";
  }

  function getMessageMap() {
    var iconChooserConfig = getConfig();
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

  var MAX_RETRIES = 40;
  var RETRY_MS = 250;
  var tries = 0;
  var modalEl = null;
  var activeInput = null;
  var iconsCacheByKey = {};
  var remoteTextPromises = {};
  var remoteJsonPromises = {};
  var fontAwesomeStyleBySlug = null;
  var activeLibraryFilter = "";
  var ICONS_PER_ROW = 4;

  function parseLibrariesJson(raw) {
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (e) {
      /* ignore */
    }
    return null;
  }

  function getConfiguredLibraries() {
    var list = getConfig().libraries;
    if (Array.isArray(list) && list.length) return list;
    if (activeInput) {
      var fromInput = parseLibrariesJson(
        activeInput.getAttribute("data-icon-chooser-libraries-json")
      );
      if (fromInput) return fromInput;
    }
    return [{ id: "lucide", label: "Lucide", iconSource: "lucide", js: [], css: [] }];
  }

  function libraryLabel(libraryId) {
    var libraries = getConfiguredLibraries();
    for (var i = 0; i < libraries.length; i += 1) {
      if (libraries[i].id === libraryId) return libraries[i].label || libraryId;
    }
    return libraryId;
  }

  function getLucideIcons() {
    if (!window.lucide) return null;
    if (window.lucide.icons) return window.lucide.icons;
    if (window.lucide.IconNode) return window.lucide.IconNode;
    return null;
  }

  function toKebab(value) {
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

  function parseStoredValue(raw) {
    var value = (raw || "").trim();
    if (!value) {
      return { library: "", identifier: "", stored: "" };
    }
    if (value.indexOf(":") === -1) {
      return {
        library: "lucide",
        identifier: value,
        stored: "lucide:" + toUpperCamelCase(value),
      };
    }
    var parts = value.split(":");
    var library = parts.shift().toLowerCase();
    return { library: library, identifier: parts.join(":"), stored: value };
  }

  function normalizeStoredValue(raw) {
    return parseStoredValue(raw).stored;
  }

  function renderLucideIn(root) {
    if (!window.lucide || typeof window.lucide.createIcons !== "function") return;
    window.lucide.createIcons({ root: root });
  }

  function faStyleClass(style) {
    if (style === "brands") return "fa-brands";
    if (style === "regular") return "fa-regular";
    return "fa-solid";
  }

  function resolveFontAwesomeStyle(slug) {
    if (!fontAwesomeStyleBySlug) return "solid";
    return fontAwesomeStyleBySlug[slug] || "solid";
  }

  function buildIconPreviewHtml(parsed) {
    if (!parsed.library || !parsed.identifier) return "";
    var library = parsed.library;
    var identifier = parsed.identifier;

    if (library === "lucide") {
      var pascal = toUpperCamelCase(identifier);
      return '<i data-lucide="' + escapeHtml(toKebab(pascal)) + '"></i>';
    }
    if (library === "bootstrap") {
      return '<i class="bi bi-' + escapeHtml(toKebab(identifier)) + '"></i>';
    }
    if (library === "remix") {
      return '<i class="ri ri-' + escapeHtml(toKebab(identifier)) + '"></i>';
    }
    if (library === "tabler") {
      return '<i class="ti ti-' + escapeHtml(toKebab(identifier)) + '"></i>';
    }
    if (library === "phosphor") {
      return '<i class="ph-bold ph-' + escapeHtml(toKebab(identifier)) + '"></i>';
    }
    if (library === "fontawesome") {
      var faSlug = identifier;
      var faStyle = "solid";
      if (identifier.indexOf(":") !== -1) {
        var faParts = identifier.split(":");
        faStyle = faParts[0];
        faSlug = faParts.slice(1).join(":");
      } else {
        faStyle = resolveFontAwesomeStyle(toKebab(identifier));
      }
      return (
        '<i class="' +
        faStyleClass(faStyle) +
        " fa-" +
        escapeHtml(toKebab(faSlug)) +
        '"></i>'
      );
    }
    return "";
  }

  function renderPreviewIn(root, html) {
    root.innerHTML = html || "";
    renderLucideIn(root);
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

  function resolveLucideIconNode(pascalName) {
    if (!pascalName || !window.lucide) return null;
    if (window.lucide[pascalName]) return window.lucide[pascalName];
    var iconsMap = getLucideIcons();
    if (!iconsMap) return null;
    if (iconsMap[pascalName]) return iconsMap[pascalName];
    var kebab = toKebab(pascalName);
    var keys = Object.keys(iconsMap);
    for (var i = 0; i < keys.length; i += 1) {
      var key = keys[i];
      if (key === pascalName || toKebab(key) === kebab) {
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
    if (value === rendered && (!value || prefix.querySelector("i, svg"))) {
      return;
    }
    prefix.setAttribute("data-icon-value", value);
    prefix.innerHTML = "";

    if (!value) return;

    var parsed = parseStoredValue(value);
    if (parsed.library === "lucide") {
      var pascal = toUpperCamelCase(parsed.identifier);
      var iconNode = resolveLucideIconNode(pascal);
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
    }

    renderPreviewIn(prefix, buildIconPreviewHtml(parsed));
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
      if (document.hidden) return;
      refreshAllPrefixIcons();
    }, 750);
  }

  function enabledLibrariesForInput(input) {
    var raw = input.getAttribute("data-icon-libraries");
    if (!raw) return getConfiguredLibraries().map(function (lib) {
      return lib.id;
    });
    try {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (e) {
      /* ignore */
    }
    return getConfiguredLibraries().map(function (lib) {
      return lib.id;
    });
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
      var stored = btn.getAttribute("data-icon-value");
      if (stored) chooseIcon(stored);
    });
  }

  function iconEntryLabel(entry) {
    if (entry.library === "lucide") {
      return toUpperCamelCase(entry.identifier);
    }
    return toUpperCamelCase(entry.identifier);
  }

  function buildRowHtml(chunk) {
    var parts = chunk.map(function (entry) {
      var label = iconEntryLabel(entry);
      var preview = buildIconPreviewHtml({
        library: entry.library,
        identifier: entry.identifier,
      });
      return (
        '<button type="button" class="icon-chooser-item" data-icon-value="' +
        escapeHtml(entry.stored) +
        '">' +
        preview +
        '<span class="icon-chooser-item-meta">' +
        '<span class="icon-chooser-item-lib">' +
        escapeHtml(libraryLabel(entry.library)) +
        "</span>" +
        '<span class="icon-chooser-item-name">' +
        escapeHtml(label) +
        "</span></span></button>"
      );
    });
    return '<div class="icon-chooser-row">' + parts.join("") + "</div>";
  }

  function buildClusterizeRows(entries) {
    if (!entries.length) {
      return [
        '<div class="icon-chooser-empty">' +
          escapeHtml(t("noMatch", "No icons match your search.")) +
          "</div>",
      ];
    }
    var rows = [];
    for (var i = 0; i < entries.length; i += ICONS_PER_ROW) {
      rows.push(buildRowHtml(entries.slice(i, i + ICONS_PER_ROW)));
    }
    return rows;
  }

  function ensureModalStyles() {
    if (document.getElementById("icon-chooser-modal-styles")) return;

    var style = document.createElement("style");
    style.id = "icon-chooser-modal-styles";
    style.textContent =
      ".icon-chooser-modal-overlay{position:fixed;inset:0;background:color-mix(in srgb,var(--w-color-black) 45%,transparent);display:none;z-index:2000;}" +
      ".icon-chooser-modal{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(900px,92vw);max-height:80vh;background:var(--w-color-surface-page);color:var(--w-color-text-context);border:1px solid var(--w-color-border-furniture);border-radius:6px;box-shadow:0 10px 40px color-mix(in srgb,var(--w-color-black) 35%,transparent);display:none;z-index:2001;overflow:hidden;}" +
      ".icon-chooser-head{display:flex;gap:8px;align-items:center;padding:12px;border-bottom:1px solid var(--w-color-border-furniture);background:var(--w-color-surface-header);flex-wrap:wrap;}" +
      ".icon-chooser-search{flex:1;min-width:10rem;padding:8px 10px;border:1px solid var(--w-color-border-field-default);border-radius:4px;background:var(--w-color-surface-field);color:var(--w-color-text-label);outline:none;}" +
      ".icon-chooser-library{padding:8px 10px;border:1px solid var(--w-color-border-field-default);border-radius:4px;background:var(--w-color-surface-field);color:var(--w-color-text-label);outline:none;max-width:12rem;}" +
      ".icon-chooser-search::placeholder{color:var(--w-color-text-placeholder);}" +
      ".icon-chooser-search:hover,.icon-chooser-library:hover{border-color:var(--w-color-border-field-hover);}" +
      ".icon-chooser-search:focus,.icon-chooser-library:focus{border-color:var(--w-color-focus);box-shadow:0 0 0 1px var(--w-color-focus);}" +
      ".icon-chooser-grid{padding:12px;background:var(--w-color-surface-page);}" +
      ".icon-chooser-clusterize-scroll{max-height:60vh!important;}" +
      ".icon-chooser-clusterize-content{min-height:48px;}" +
      ".icon-chooser-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:100%;}" +
      ".icon-chooser-empty{padding:16px;text-align:center;color:var(--w-color-text-meta);font-size:14px;}" +
      ".icon-chooser-item{display:flex;gap:8px;align-items:center;padding:8px;border:1px solid var(--w-color-border-furniture);border-radius:6px;background:var(--w-color-surface-field);color:var(--w-color-text-label);cursor:pointer;text-align:left;width:100%;box-sizing:border-box;}" +
      ".icon-chooser-item:hover{background:var(--w-color-surface-button-outline-hover);border-color:var(--w-color-border-button-outline-hover);color:var(--w-color-text-button-outline-hover);}" +
      ".icon-chooser-item:focus-visible{outline:2px solid var(--w-color-focus);outline-offset:2px;}" +
      ".icon-chooser-item svg{width:18px;height:18px;flex:0 0 auto;color:inherit;stroke:currentColor;}" +
      ".icon-chooser-item i{font-size:18px;line-height:1;width:18px;text-align:center;flex:0 0 auto;}" +
      ".icon-chooser-item-meta{display:flex;flex-direction:column;gap:2px;min-width:0;}" +
      ".icon-chooser-item-lib{font-size:10px;line-height:1.1;color:var(--w-color-text-meta);text-transform:uppercase;letter-spacing:.03em;}" +
      ".icon-chooser-item-name{font-size:12px;line-height:1.2;word-break:break-word;}" +
      "@media (max-width:767px){" +
      ".icon-chooser-item{justify-content:center;padding:10px;}" +
      ".icon-chooser-item-meta{display:none;}" +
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
      '<select class="icon-chooser-library" aria-label="' +
      escapeHtml(t("library", "Library")) +
      '"></select>' +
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
    modal.querySelector(".icon-chooser-library").addEventListener("change", function (event) {
      activeLibraryFilter = event.target.value || "";
      renderGrid(modal.querySelector(".icon-chooser-search").value || "");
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

  function chooseIcon(storedValue) {
    if (!activeInput) return;
    var input = activeInput;
    input.value = normalizeStoredValue(storedValue);
    schedulePrefixRefresh(input);
    input.dispatchEvent(new Event("change", { bubbles: true }));
    closeModal();
    window.setTimeout(function () {
      schedulePrefixRefresh(input);
    }, 50);
  }

  function fetchRemoteText(url) {
    if (!url) return Promise.resolve("");
    if (remoteTextPromises[url]) return remoteTextPromises[url];
    remoteTextPromises[url] = fetch(url)
      .then(function (response) {
        if (!response.ok) throw new Error("text");
        return response.text();
      })
      .catch(function () {
        return "";
      });
    return remoteTextPromises[url];
  }

  function fetchRemoteJson(url) {
    if (!url) return Promise.resolve(null);
    if (remoteJsonPromises[url]) return remoteJsonPromises[url];
    remoteJsonPromises[url] = fetch(url)
      .then(function (response) {
        if (!response.ok) throw new Error("json");
        return response.json();
      })
      .catch(function () {
        return null;
      });
    return remoteJsonPromises[url];
  }

  function slugEntries(libraryId, slugs) {
    return slugs.map(function (slug) {
      return {
        library: libraryId,
        identifier: slug,
        stored: libraryId + ":" + slug,
        search: (libraryId + " " + slug + " " + toUpperCamelCase(slug)).toLowerCase(),
      };
    });
  }

  function parseCssIconSlugs(libraryId, cssText) {
    if (!cssText) return [];
    var slugs = [];
    var seen = {};
    var match;
    if (libraryId === "bootstrap") {
      var biRe = /\.bi-([\w-]+)::before/g;
      while ((match = biRe.exec(cssText)) !== null) {
        if (!seen[match[1]]) {
          seen[match[1]] = true;
          slugs.push(match[1]);
        }
      }
    } else if (libraryId === "remix") {
      var riRe = /\.ri-([\w-]+):before/g;
      while ((match = riRe.exec(cssText)) !== null) {
        if (match[1] === "lg" || match[1] === "fw") continue;
        if (!seen[match[1]]) {
          seen[match[1]] = true;
          slugs.push(match[1]);
        }
      }
    } else if (libraryId === "tabler") {
      var tiRe = /\.ti-([\w-]+):before/g;
      while ((match = tiRe.exec(cssText)) !== null) {
        if (!seen[match[1]]) {
          seen[match[1]] = true;
          slugs.push(match[1]);
        }
      }
    } else if (libraryId === "phosphor") {
      var phRe = /\.ph-bold\.ph-([\w-]+):before/g;
      while ((match = phRe.exec(cssText)) !== null) {
        if (!seen[match[1]]) {
          seen[match[1]] = true;
          slugs.push(match[1]);
        }
      }
    }
    slugs.sort();
    return slugs;
  }

  function fontAwesomeEntries(metadata) {
    if (!metadata || typeof metadata !== "object") return [];
    fontAwesomeStyleBySlug = fontAwesomeStyleBySlug || {};
    var slugs = Object.keys(metadata).sort();
    return slugs
      .filter(function (slug) {
        var free = metadata[slug] && metadata[slug].free;
        return Array.isArray(free) && free.length;
      })
      .map(function (slug) {
        var free = metadata[slug].free;
        var style = "solid";
        if (free.indexOf("solid") !== -1) style = "solid";
        else if (free.indexOf("regular") !== -1) style = "regular";
        else if (free.indexOf("brands") !== -1) style = "brands";
        fontAwesomeStyleBySlug[slug] = style;
        return {
          library: "fontawesome",
          identifier: slug,
          stored: "fontawesome:" + slug,
          search: ("fontawesome " + slug + " " + style).toLowerCase(),
        };
      });
  }

  function loadLibraryIcons(lib) {
    var source = lib.iconSource || (lib.id === "lucide" ? "lucide" : "");
    if (source === "lucide" || lib.id === "lucide") {
      return Promise.resolve(lucideEntries());
    }
    if (source === "css") {
      return fetchRemoteText(lib.iconSourceUrl).then(function (cssText) {
        return slugEntries(lib.id, parseCssIconSlugs(lib.id, cssText));
      });
    }
    if (source === "fontawesome_metadata") {
      return fetchRemoteJson(lib.iconSourceUrl).then(fontAwesomeEntries);
    }
    return Promise.resolve([]);
  }

  function lucideEntries() {
    var iconsMap = getLucideIcons();
    if (!iconsMap) return [];
    var names = {};
    Object.keys(iconsMap).forEach(function (name) {
      names[toUpperCamelCase(name)] = true;
    });
    return Object.keys(names)
      .sort()
      .map(function (pascal) {
        return {
          library: "lucide",
          identifier: pascal,
          stored: "lucide:" + pascal,
          search: ("lucide " + pascal + " " + toKebab(pascal)).toLowerCase(),
        };
      });
  }

  function libraryCacheKey(allowedLibraries) {
    return allowedLibraries.slice().sort().join(",");
  }

  function loadAllIcons(allowedLibraries) {
    var cacheKey = libraryCacheKey(allowedLibraries);
    if (iconsCacheByKey[cacheKey]) return Promise.resolve(iconsCacheByKey[cacheKey]);

    var allowed = {};
    allowedLibraries.forEach(function (id) {
      allowed[id] = true;
    });

    var libraries = getConfiguredLibraries().filter(function (lib) {
      return allowed[lib.id];
    });

    var tasks = libraries.map(loadLibraryIcons);

    return Promise.all(tasks).then(function (chunks) {
      var merged = chunks.reduce(function (acc, chunk) {
        return acc.concat(chunk || []);
      }, []);
      iconsCacheByKey[cacheKey] = merged;
      return merged;
    });
  }

  function filterIcons(entries, filterTerm, libraryFilter) {
    var normalized = (filterTerm || "").trim().toLowerCase();
    return entries.filter(function (entry) {
      if (libraryFilter && entry.library !== libraryFilter) return false;
      if (!normalized) return true;
      return entry.search.indexOf(normalized) !== -1;
    });
  }

  function renderGrid(filterTerm) {
    var modal = createModal();
    var scrollEl = modal.modal.querySelector(".icon-chooser-clusterize-scroll");
    var contentEl = modal.modal.querySelector(".icon-chooser-clusterize-content");
    var allowed = activeInput ? enabledLibrariesForInput(activeInput) : getConfiguredLibraries().map(function (l) {
      return l.id;
    });

    loadAllIcons(allowed).then(function (allIcons) {
      var filtered = filterIcons(allIcons, filterTerm, activeLibraryFilter);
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
    });
  }

  function populateLibrarySelect(selectEl, allowedLibraries) {
    selectEl.innerHTML = "";
    var allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = t("allLibraries", "All libraries");
    selectEl.appendChild(allOption);

    getConfiguredLibraries().forEach(function (lib) {
      if (allowedLibraries.indexOf(lib.id) === -1) return;
      var option = document.createElement("option");
      option.value = lib.id;
      option.textContent = lib.label || lib.id;
      selectEl.appendChild(option);
    });
  }

  function openModalForInput(input) {
    var modal = createModal();
    activeInput = input;
    modal.overlay.style.display = "block";
    modal.modal.style.display = "block";

    var allowed = enabledLibrariesForInput(input);
    var librarySelect = modal.modal.querySelector(".icon-chooser-library");
    populateLibrarySelect(librarySelect, allowed);

    var current = parseStoredValue(input.value);
    activeLibraryFilter = current.library && allowed.indexOf(current.library) !== -1 ? current.library : "";
    librarySelect.value = activeLibraryFilter;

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
      input.value = normalizeStoredValue(input.value);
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
    refreshAllPrefixIcons();
  }

  function iconsReadyForRetry() {
    var libraries = getConfiguredLibraries();
    var needsLucide = libraries.some(function (lib) {
      return lib.id === "lucide";
    });
    if (needsLucide && !getLucideIcons()) return false;
    return true;
  }

  function bootstrapWithRetry() {
    bootstrap();
    if (iconsReadyForRetry()) {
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