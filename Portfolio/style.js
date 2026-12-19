/* =========================================================
   Smrithi Krishna — Portfolio & Products Hub Scripts
   ========================================================= */

(() => {
    "use strict";

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    const el = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text != null) node.textContent = text;
        return node;
    };

    const prefersReducedMotion =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Safe localStorage ---------- */
    const storage = {
        get(key) {
            try { return localStorage.getItem(key); } catch (e) { return null; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
        }
    };

    /* ---------- Typing effect ---------- */
    const typingEl = $("#typing");

    if (typingEl) {
        const words = [
            "Computer Science Engineering Student",
            "Web Developer & AI Builder",
            "Cybersecurity Enthusiast",
            "UI/UX Designer",
            "Open Source Contributor",
            "Aspiring Software Developer"
        ];

        if (prefersReducedMotion) {
            typingEl.textContent = words[0];
        } else {
            let wordIndex = 0;
            let charIndex = 0;
            let isDeleting = false;

            const type = () => {
                const current = words[wordIndex];

                if (!isDeleting) {
                    charIndex++;
                    typingEl.textContent = current.slice(0, charIndex);

                    if (charIndex === current.length) {
                        isDeleting = true;
                        return setTimeout(type, 1600);
                    }
                } else {
                    charIndex--;
                    typingEl.textContent = current.slice(0, charIndex);

                    if (charIndex === 0) {
                        isDeleting = false;
                        wordIndex = (wordIndex + 1) % words.length;
                    }
                }

                setTimeout(type, isDeleting ? 45 : 85);
            };

            type();
        }
    }

    /* ---------- Dark / light theme ---------- */
    const themeToggle = $("#theme-toggle");

    const setTheme = (dark) => {
        document.body.classList.toggle("dark-mode", dark);

        if (themeToggle) {
            const icon = $("i", themeToggle);
            if (icon) {
                icon.classList.toggle("fa-sun", dark);
                icon.classList.toggle("fa-moon", !dark);
            }
            themeToggle.setAttribute("aria-pressed", String(dark));
            themeToggle.setAttribute(
                "aria-label",
                dark ? "Switch to light mode" : "Switch to dark mode"
            );
        }

        storage.set("theme", dark ? "dark" : "light");
    };

    if (themeToggle) {
        const saved = storage.get("theme");
        setTheme(saved === "dark");

        themeToggle.addEventListener("click", () => {
            setTheme(!document.body.classList.contains("dark-mode"));
        });
    }

    /* ---------- Mobile navigation ---------- */
    const menuBtn = $(".menu-btn");
    const navLinks = $(".nav-links");

    const setMenu = (open) => {
        if (!menuBtn || !navLinks) return;

        navLinks.classList.toggle("active", open);
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");

        const icon = $("i", menuBtn);
        if (icon) {
            icon.classList.toggle("fa-bars", !open);
            icon.classList.toggle("fa-xmark", open);
        }
    };

    if (menuBtn && navLinks) {
        menuBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            setMenu(!navLinks.classList.contains("active"));
        });

        $$("a", navLinks).forEach((link) => {
            link.addEventListener("click", () => setMenu(false));
        });

        document.addEventListener("click", (e) => {
            if (navLinks.classList.contains("active") && !e.target.closest(".navbar")) {
                setMenu(false);
            }
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && navLinks.classList.contains("active")) {
                setMenu(false);
                menuBtn.focus();
            }
        });
    }

    /* ---------- Navbar scroll, active spy & back-to-top ---------- */
    const navbar = $(".navbar");
    const backToTop = $("#backToTop");
    const navAnchors = $$(".nav-links a[href^='#']");
    const spySections = navAnchors
        .map((a) => $(a.getAttribute("href")))
        .filter(Boolean);

    let scrollQueued = false;

    const updateActiveNav = () => {
        const y = window.scrollY + 140;
        let currentId = "";

        for (const sec of spySections) {
            if (sec.offsetTop <= y) {
                currentId = sec.id;
            }
        }

        navAnchors.forEach((a) => {
            const matches = a.getAttribute("href") === `#${currentId}`;
            a.classList.toggle("active", matches);
        });
    };

    const onScroll = () => {
        scrollQueued = false;

        if (navbar) {
            navbar.classList.toggle("scrolled", window.scrollY > 56);
        }

        if (backToTop) {
            backToTop.style.display = window.scrollY > 360 ? "flex" : "none";
        }

        updateActiveNav();
    };

    window.addEventListener("scroll", () => {
        if (!scrollQueued) {
            scrollQueued = true;
            requestAnimationFrame(onScroll);
        }
    }, { passive: true });

    if (backToTop) {
        backToTop.style.display = "none";
        backToTop.addEventListener("click", () => {
            window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion ? "auto" : "smooth"
            });
        });
    }

    onScroll();

    /* =========================================================
       PRODUCTS & PROJECTS HUB
    ========================================================= */

    const ALL_PROJECTS = Array.isArray(window.PORTFOLIO_PROJECTS)
        ? window.PORTFOLIO_PROJECTS
        : [];

    const CAT_LABELS = {
        all: "All",
        live: "Live & Demo",
        ai: "AI & Voice",
        web: "Web Apps",
        uiux: "Design & UI/UX",
        cyber: "Cybersecurity",
        concept: "Concepts"
    };

    const SHORT_CAT = {
        ai: "AI & Voice",
        web: "Web App",
        uiux: "UI/UX Design",
        cyber: "Cybersecurity",
        concept: "Concept"
    };

    const hasLiveLink = (p) =>
        (p.links || []).some((l) => l.kind === "live" || l.kind === "demo");

    const matchesFilter = (p, filter) => {
        if (filter === "all") return true;
        if (filter === "live") return hasLiveLink(p);
        const cats = p.cats || [p.cat];
        return cats.includes(filter) || p.cat === filter;
    };

    const matchesQuery = (p, q) => {
        if (!q) return true;
        const hay = [
            p.title,
            p.kicker,
            p.caption,
            ...(p.tags || [])
        ].join(" ").toLowerCase();
        return hay.includes(q);
    };

    const createLinkButton = (link) => {
        const kind = link.kind || "code";
        const cls =
            kind === "live"
                ? "prod-btn prod-btn-live"
                : kind === "demo"
                    ? "prod-btn prod-btn-demo"
                    : "prod-btn prod-btn-code";

        const iconClass =
            kind === "code"
                ? "fa-brands fa-github"
                : kind === "demo"
                    ? "fa-solid fa-play"
                    : link.internal
                        ? "fa-solid fa-arrow-right"
                        : "fa-solid fa-arrow-up-right-from-square";

        const a = el("a", cls);
        a.href = link.url;
        if (!link.internal) {
            a.target = "_blank";
            a.rel = "noopener noreferrer";
        }
        a.appendChild(el("span", null, link.label));
        const icon = el("i", iconClass);
        icon.setAttribute("aria-hidden", "true");
        a.appendChild(icon);
        return a;
    };

    const buildVisual = (p, showBadges = true) => {
        const palClass = `pal-${p.cat || "web"}`;
        const visual = el("div", `card-visual ${p.image ? "has-img" : palClass}`);

        if (p.image) {
            const img = el("img", p.imageFit === "contain" ? "is-contain" : "");
            img.src = p.image;
            img.alt = p.title;
            img.loading = "lazy";
            visual.appendChild(img);
        } else {
            const inner = el("div", "visual-art-inner");
            const iconBox = el("div", "visual-art-icon");
            const icon = el("i", p.icon || "fa-solid fa-cube");
            icon.setAttribute("aria-hidden", "true");
            iconBox.appendChild(icon);
            inner.appendChild(iconBox);

            const shortTitle = p.title.split("–")[0].split("—")[0].trim();
            inner.appendChild(el("div", "visual-art-label", shortTitle));
            visual.appendChild(inner);
        }

        if (showBadges) {
            const catBadge = el("span", "card-badge-cat", SHORT_CAT[p.cat] || "Project");
            visual.appendChild(catBadge);

            if (hasLiveLink(p)) {
                const isOnlyVideo = (p.links || []).every((l) => l.kind !== "live");
                visual.appendChild(el("span", "card-badge-live", isOnlyVideo ? "Demo" : "Live"));
            }
        }

        return visual;
    };

    const buildCard = (p, isFeatured = false) => {
        const card = el("article", isFeatured ? "featured-card" : "product-card");
        card.appendChild(buildVisual(p, true));

        const body = el("div", "card-body");
        body.appendChild(el("div", "card-kicker", p.kicker || SHORT_CAT[p.cat] || "Project"));

        const title = el("h3", "card-title", p.title);
        body.appendChild(title);

        if (p.caption) {
            body.appendChild(el("p", "card-caption", p.caption));
        }

        const tags = p.tags || [];
        if (tags.length) {
            const tagsWrap = el("div", "card-tags");
            const limit = isFeatured ? 4 : 3;
            tags.slice(0, limit).forEach((t) => {
                tagsWrap.appendChild(el("span", "card-tag", t));
            });
            if (tags.length > limit) {
                tagsWrap.appendChild(el("span", "card-tag more-tag", `+${tags.length - limit}`));
            }
            body.appendChild(tagsWrap);
        }

        const actions = el("div", "card-actions");
        const links = p.links || [];
        links.slice(0, 2).forEach((l) => {
            actions.appendChild(createLinkButton(l));
        });

        const detailsBtn = el("button", "prod-btn prod-btn-details", "Details");
        detailsBtn.type = "button";
        const infoIcon = el("i", "fa-solid fa-circle-info");
        infoIcon.setAttribute("aria-hidden", "true");
        detailsBtn.prepend(infoIcon);
        detailsBtn.addEventListener("click", () => openModalById(p.id));
        actions.appendChild(detailsBtn);

        body.appendChild(actions);
        card.appendChild(body);
        return card;
    };

    /* Render Featured Products Row (top 3 spotlight items) */
    const featuredGrid = $("#featuredProjectsGrid");
    if (featuredGrid && ALL_PROJECTS.length) {
        const spotlightIds = ["expressmate", "yarnbloom", "student-portal-uiux"];
        const spotlight = spotlightIds
            .map((id) => ALL_PROJECTS.find((p) => p.id === id))
            .filter(Boolean);
        const picks = spotlight.length >= 3
            ? spotlight
            : ALL_PROJECTS.filter((p) => p.featured).slice(0, 3);

        picks.forEach((p) => featuredGrid.appendChild(buildCard(p, true)));
    }

    /* Filter State & Controls */
    const filtersWrap = $("#projectFilters");
    const productsGrid = $("#productsGrid");
    const searchInput = $("#projectSearch");
    const clearSearchBtn = $("#clearSearchBtn");
    const resultsCount = $("#resultsCount");
    const resetFiltersBtn = $("#resetFiltersBtn");
    const emptyState = $("#emptyState");
    const emptyResetBtn = $("#emptyResetBtn");
    const catalogViewWrap = $("#catalogViewWrap");
    const carouselViewWrap = $("#carouselViewWrap");
    const viewBtns = $$(".view-btn");

    let activeFilter = "all";
    let searchQuery = "";
    let activeView = "grid";
    let currentFiltered = ALL_PROJECTS.slice();

    const FILTER_ORDER = ["all", "live", "ai", "web", "uiux", "cyber", "concept"];

    const renderFilters = () => {
        if (!filtersWrap) return;
        filtersWrap.textContent = "";

        FILTER_ORDER.forEach((key) => {
            const count = ALL_PROJECTS.filter((p) => matchesFilter(p, key)).length;
            const btn = el("button", `filter-pill${activeFilter === key ? " active" : ""}`);
            btn.type = "button";
            btn.setAttribute("role", "tab");
            btn.setAttribute("aria-selected", String(activeFilter === key));
            btn.dataset.filter = key;

            btn.appendChild(el("span", null, CAT_LABELS[key]));
            btn.appendChild(el("span", "filter-count", String(count)));

            btn.addEventListener("click", () => {
                activeFilter = key;
                updateFilterUI();
                renderCatalog();
                if (activeView === "carousel") {
                    setView("grid");
                }
            });

            filtersWrap.appendChild(btn);
        });
    };

    const updateFilterUI = () => {
        $$(".filter-pill", filtersWrap).forEach((btn) => {
            const isActive = btn.dataset.filter === activeFilter;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-selected", String(isActive));
        });
    };

    const renderCatalog = () => {
        if (!productsGrid) return;
        const q = searchQuery.trim().toLowerCase();

        currentFiltered = ALL_PROJECTS.filter(
            (p) => matchesFilter(p, activeFilter) && matchesQuery(p, q)
        );

        productsGrid.textContent = "";
        currentFiltered.forEach((p) => {
            productsGrid.appendChild(buildCard(p, false));
        });

        const hasItems = currentFiltered.length > 0;
        if (emptyState) emptyState.hidden = hasItems;
        productsGrid.hidden = !hasItems;

        if (resultsCount) {
            resultsCount.textContent =
                `Showing ${currentFiltered.length} of ${ALL_PROJECTS.length} products`;
        }

        const isFiltered = activeFilter !== "all" || Boolean(q);
        if (resetFiltersBtn) resetFiltersBtn.hidden = !isFiltered;
        if (clearSearchBtn) clearSearchBtn.hidden = !searchQuery;
    };

    const setView = (view) => {
        activeView = view;

        viewBtns.forEach((btn) => {
            const isActive = btn.dataset.view === view;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-pressed", String(isActive));
        });

        if (view === "carousel") {
            if (catalogViewWrap) catalogViewWrap.hidden = true;
            if (carouselViewWrap) carouselViewWrap.hidden = false;
            requestAnimationFrame(() => {
                if (window.portfolioCarousel && window.portfolioCarousel.refresh) {
                    window.portfolioCarousel.refresh();
                }
            });
        } else {
            if (carouselViewWrap) carouselViewWrap.hidden = true;
            if (catalogViewWrap) catalogViewWrap.hidden = false;
            if (productsGrid) {
                productsGrid.classList.toggle("is-list", view === "list");
            }
        }
    };

    const resetAllFilters = () => {
        activeFilter = "all";
        searchQuery = "";
        if (searchInput) searchInput.value = "";
        updateFilterUI();
        renderCatalog();
    };

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            searchQuery = searchInput.value;
            renderCatalog();
            if (activeView === "carousel" && searchQuery.trim()) {
                setView("grid");
            }
        });
    }

    if (clearSearchBtn) {
        clearSearchBtn.addEventListener("click", () => {
            searchQuery = "";
            if (searchInput) {
                searchInput.value = "";
                searchInput.focus();
            }
            renderCatalog();
        });
    }

    if (resetFiltersBtn) resetFiltersBtn.addEventListener("click", resetAllFilters);
    if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAllFilters);

    viewBtns.forEach((btn) => {
        btn.addEventListener("click", () => setView(btn.dataset.view));
    });

    /* Keyboard shortcut `/` to jump straight to product search */
    document.addEventListener("keydown", (e) => {
        if (
            e.key === "/" &&
            !e.ctrlKey &&
            !e.metaKey &&
            !e.altKey &&
            document.activeElement.tagName !== "INPUT" &&
            document.activeElement.tagName !== "TEXTAREA" &&
            modal && modal.hidden
        ) {
            e.preventDefault();
            if (activeView === "carousel") setView("grid");
            if (searchInput) {
                searchInput.scrollIntoView({
                    behavior: prefersReducedMotion ? "auto" : "smooth",
                    block: "center"
                });
                searchInput.focus({ preventScroll: true });
            }
        }
    });

    renderFilters();
    renderCatalog();

    /* =========================================================
       PRODUCT QUICK-VIEW MODAL
    ========================================================= */

    const modal = $("#productModal");
    const modalCloseBtn = $("#modalCloseBtn");
    const modalVisual = $("#modalVisual");
    const modalKicker = $("#modalKicker");
    const modalCounter = $("#modalCounter");
    const modalTitle = $("#modalTitle");
    const modalCaption = $("#modalCaption");
    const modalTags = $("#modalTags");
    const modalLinks = $("#modalLinks");
    const modalPrevBtn = $("#modalPrevBtn");
    const modalNextBtn = $("#modalNextBtn");
    const modalViewIn3DBtn = $("#modalViewIn3DBtn");

    let modalList = ALL_PROJECTS;
    let modalIndex = -1;
    let lastFocused = null;

    const renderModal = () => {
        if (modalIndex < 0 || !modalList.length) return;
        const p = modalList[modalIndex];

        modalVisual.textContent = "";
        modalVisual.appendChild(buildVisual(p, true));

        modalKicker.textContent = p.kicker || SHORT_CAT[p.cat] || "Project";
        modalCounter.textContent = `${modalIndex + 1} / ${modalList.length}`;
        modalTitle.textContent = p.title;
        modalCaption.textContent = p.caption || "";

        modalTags.textContent = "";
        (p.tags || []).forEach((t) => {
            modalTags.appendChild(el("span", "card-tag", t));
        });

        modalLinks.textContent = "";
        const links = p.links || [];
        if (links.length) {
            links.forEach((l) => modalLinks.appendChild(createLinkButton(l)));
        } else {
            modalLinks.appendChild(
                el("p", "modal-no-links", "Concept / showcase build — no public repository link yet.")
            );
        }
    };

    const openModalById = (id) => {
        if (!modal) return;
        const inFiltered = currentFiltered.findIndex((p) => p.id === id);
        if (inFiltered >= 0) {
            modalList = currentFiltered;
            modalIndex = inFiltered;
        } else {
            modalList = ALL_PROJECTS;
            modalIndex = Math.max(0, ALL_PROJECTS.findIndex((p) => p.id === id));
        }

        lastFocused = document.activeElement;
        renderModal();
        modal.hidden = false;
        document.body.classList.add("modal-open");
        if (modalCloseBtn) modalCloseBtn.focus();
    };

    const closeModal = () => {
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        document.body.classList.remove("modal-open");
        if (lastFocused && typeof lastFocused.focus === "function") {
            lastFocused.focus();
        }
    };

    const stepModal = (dir) => {
        if (!modalList.length) return;
        modalIndex = (modalIndex + dir + modalList.length) % modalList.length;
        renderModal();
    };

    if (modal) {
        if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
        if (modalPrevBtn) modalPrevBtn.addEventListener("click", () => stepModal(-1));
        if (modalNextBtn) modalNextBtn.addEventListener("click", () => stepModal(1));

        modal.addEventListener("click", (e) => {
            if (e.target.dataset && e.target.dataset.closeModal === "true") {
                closeModal();
            }
        });

        if (modalViewIn3DBtn) {
            modalViewIn3DBtn.addEventListener("click", () => {
                const p = modalList[modalIndex];
                const fullIdx = ALL_PROJECTS.findIndex((item) => item.id === p.id);
                closeModal();
                setView("carousel");
                if (window.portfolioCarousel && window.portfolioCarousel.jumpTo && fullIdx >= 0) {
                    setTimeout(() => window.portfolioCarousel.jumpTo(fullIdx), 60);
                }
                const wrap = $("#carouselViewWrap");
                if (wrap) {
                    wrap.scrollIntoView({
                        behavior: prefersReducedMotion ? "auto" : "smooth",
                        block: "center"
                    });
                }
            });
        }

        document.addEventListener("keydown", (e) => {
            if (modal.hidden) return;
            if (e.key === "Escape") closeModal();
            else if (e.key === "ArrowLeft") stepModal(-1);
            else if (e.key === "ArrowRight") stepModal(1);
        });
    }

    /* =========================================================
       OPEN SOURCE REPOSITORY FILTER
    ========================================================= */

    const repoSearch = $("#repoSearch");
    const repoCount = $("#repoCount");
    const repoChips = $$("#repoGrid .repo-chip");

    if (repoSearch && repoChips.length) {
        repoSearch.addEventListener("input", () => {
            const q = repoSearch.value.trim().toLowerCase();
            let shown = 0;

            repoChips.forEach((chip) => {
                const match = !q || chip.textContent.toLowerCase().includes(q);
                chip.hidden = !match;
                if (match) shown++;
            });

            if (repoCount) {
                repoCount.textContent =
                    shown === 1 ? "1 repository" : `${shown} repositories`;
            }
        });
    }

    /* =========================================================
       COPY EMAIL BUTTON
    ========================================================= */

    const copyEmailBtn = $("#copyEmailBtn");

    if (copyEmailBtn) {
        copyEmailBtn.addEventListener("click", async () => {
            const email = copyEmailBtn.dataset.email || "";
            if (!email) return;

            let copied = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(email);
                    copied = true;
                }
            } catch (e) { /* fallback below */ }

            if (!copied) {
                const ta = document.createElement("textarea");
                ta.value = email;
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.select();
                try { copied = document.execCommand("copy"); } catch (e) { /* ignore */ }
                ta.remove();
            }

            if (copied) {
                const icon = $("i", copyEmailBtn);
                const label = $("span", copyEmailBtn);
                copyEmailBtn.classList.add("copied");
                if (icon) icon.className = "fa-solid fa-check";
                if (label) label.textContent = "Copied!";

                setTimeout(() => {
                    copyEmailBtn.classList.remove("copied");
                    if (icon) icon.className = "fa-regular fa-copy";
                    if (label) label.textContent = "Copy";
                }, 2000);
            }
        });
    }

    /* =========================================================
       CONTACT FORM (AJAX)
    ========================================================= */

    const contactForm = $("#contactForm");

    if (contactForm) {
        const successMessage = $("#success-message");
        let errorMessage = $("#error-message");

        if (!errorMessage && successMessage) {
            errorMessage = document.createElement("p");
            errorMessage.id = "error-message";
            errorMessage.setAttribute("role", "alert");
            successMessage.insertAdjacentElement("afterend", errorMessage);
        }

        if (successMessage) successMessage.setAttribute("role", "status");

        const showMessage = (target, text) => {
            if (!target) return;
            if (text) target.textContent = text;
            target.classList.add("visible");
        };

        const hideMessages = () => {
            [successMessage, errorMessage].forEach((node) => {
                if (node) node.classList.remove("visible");
            });
        };

        contactForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            hideMessages();

            const submitBtn = $("button[type='submit']", contactForm);
            const labelEl = submitBtn ? $("span", submitBtn) : null;
            const prevLabel = labelEl ? labelEl.textContent : "";

            if (submitBtn) submitBtn.disabled = true;
            if (labelEl) labelEl.textContent = "Sending…";

            try {
                const response = await fetch(contactForm.action, {
                    method: "POST",
                    body: new FormData(contactForm),
                    headers: { Accept: "application/json" }
                });
                const result = await response.json().catch(() => ({}));

                if (response.ok && result.success) {
                    contactForm.reset();
                    showMessage(successMessage);
                } else {
                    throw new Error(result.message || "Request failed");
                }
            } catch (error) {
                showMessage(
                    errorMessage,
                    "Sorry, your message could not be sent. Please try again or email me directly."
                );
            } finally {
                if (submitBtn) submitBtn.disabled = false;
                if (labelEl) labelEl.textContent = prevLabel || "Send Message";
            }
        });
    }
})();
