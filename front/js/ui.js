/**
 * 웅진IT 퍼블리싱 UI 공통 스크립트
 */

document.addEventListener("DOMContentLoaded", () => {
    initPageTitle();
    initHeader();
    initHeaderAutoHide();
    initMobileGnb();
    initPcGnb();
    initSearchLayer();
    initFamilySite();
    initEmailDomain();
    initInflowSelect();
    initCategoryPanels();
    initTabMenu();
    initBridgeTabs();
    initCompanyTab();
    initFaqAccordion();
    initProjectCaseAccordion();
    initLayerPopupEvents();
    initIndustrySliders();
    initServiceItemCycle();
    initScrollTop();
    initHashScroll();
    initBssCont3TitleHeight();
});

/* ==========================================================================
   0. 페이지 타이틀 등장 애니메이션 (Page Title)
   ========================================================================== */
function initPageTitle() {
    const title = document.querySelector("main > .title");
    if (!title) return;

    requestAnimationFrame(() => {
        title.classList.add("act");
    });
}

/* ==========================================================================
   1. 헤더 스크롤 감지 (Header Scroll Effect)
   ========================================================================== */
function initHeader() {
    const header = document.querySelector("header");
    if (!header) return;

    const handleScroll = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        if (scrollTop > 10) {
            header.classList.add("is-scrolled");
        } else {
            header.classList.remove("is-scrolled");
        }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
}

/* ==========================================================================
   1-1. 탭 페이지 헤더 자동 숨김 (Header Auto Hide with Sticky Tab)
   - 탭(.tab-list) 또는 카테고리(.category-list)가 헤더 아래에 고정된 이후
     · 아래로 스크롤: 헤더 숨김 + 탭 top 0
     · 위로 스크롤: 헤더 노출 + 탭 헤더 바로 아래
   - 탭 클릭 이동 중에는 헤더 상태를 도착 상태로 미리 고정(lock)하여 도착 후 위치 보정(튐) 없음
   ========================================================================== */
let headerAutoHide = null;

// 문서 기준 top (border-box)
function getDocTop(element) {
    return element.getBoundingClientRect().top + window.scrollY;
}

// sticky 요소의 고정 전(원래 위치) 문서 기준 top — sticky 상태와 무관하게 계산
function getStickyNaturalTop(element) {
    const prev = element.previousElementSibling;
    if (prev) {
        const prevMarginBottom = parseFloat(window.getComputedStyle(prev).marginBottom) || 0;
        return prev.getBoundingClientRect().bottom + window.scrollY + prevMarginBottom;
    }

    const parent = element.parentElement;
    const parentStyle = window.getComputedStyle(parent);
    const parentBorderTop = parseFloat(parentStyle.borderTopWidth) || 0;
    const parentPaddingTop = parseFloat(parentStyle.paddingTop) || 0;
    return getDocTop(parent) + parentBorderTop + parentPaddingTop;
}

function initHeaderAutoHide() {
    const header = document.querySelector("header");
    const tabList = document.querySelector(".tab-list, .category-list");
    if (!header || !tabList) return;

    const root = document.documentElement;
    const SCROLL_DIR_EPS = 2;
    let hidden = false;
    let locked = false;
    let lastScrollY = window.scrollY;
    let ticking = false;

    const getHeaderHeight = () => header.offsetHeight;

    // 탭이 뷰포트 상단에 닿은 뒤에 헤더를 숨긴다.
    // 헤더 높이만큼 일찍 숨기면 sticky top이 0이 되어, 탭이 헤더 아래에 처음 닿는 구간에서 고정되지 않는다.
    const isPastTab = (scrollY) => scrollY > 0 && scrollY >= getStickyNaturalTop(tabList) - 1;

    // 모바일 GNB · 검색 레이어 · 키보드 포커스가 헤더 안에 있으면 숨기지 않음
    const isHeaderBusy = () =>
        header.classList.contains("act") ||
        document.body.classList.contains("no-scroll") ||
        Boolean(header.querySelector(":focus-visible"));

    const apply = (nextHidden) => {
        hidden = nextHidden;
        header.classList.toggle("is-hide", hidden);
        root.style.setProperty("--sticky-tab-top", `${hidden ? 0 : getHeaderHeight()}px`);
    };

    const sync = () => {
        ticking = false;
        // iOS 바운스(오버스크롤) 구간은 범위 내로 보정 — 상·하단 튕김 시 방향 반전으로 헤더·탭이 깜빡이지 않도록
        const scrollY = Math.min(getMaxScroll(), Math.max(0, window.scrollY));
        const delta = scrollY - lastScrollY;

        if (!locked) {
            let nextHidden = hidden;
            if (!isPastTab(scrollY) || isHeaderBusy()) {
                nextHidden = false;
            } else if (delta > SCROLL_DIR_EPS) {
                nextHidden = true;
            } else if (delta < -SCROLL_DIR_EPS) {
                nextHidden = false;
            }
            if (nextHidden !== hidden) apply(nextHidden);
        }

        // 느린 스크롤도 방향이 누적되도록 임계값 이상 이동했을 때만 기준점 갱신
        if (Math.abs(delta) > SCROLL_DIR_EPS) lastScrollY = scrollY;
    };

    const requestSync = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(sync);
    };

    header.classList.add("is-auto-hide");
    window.addEventListener("scroll", requestSync, { passive: true });
    window.addEventListener("resize", () => {
        apply(hidden);
        requestSync();
    });

    headerAutoHide = {
        // 헤더 숨김 여부에 따른 탭 고정 top
        getTabTop: (isHeaderHidden = hidden) => (isHeaderHidden ? 0 : getHeaderHeight()),
        // 탭 클릭 이동 — 도착 상태로 헤더를 먼저 전환하고 이동 중 방향 감지 중지
        lock: (nextHidden) => {
            locked = true;
            apply(nextHidden);
        },
        unlock: () => {
            locked = false;
            lastScrollY = window.scrollY;
        }
    };

    apply(false);
    sync();
}

function getMaxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

// 요소별 추가 sticky 오프셋 (--sticky-offset, px·rem) — 예: 카테고리 아래 2단 탭(.company-tab)
function getStickyOffset(element) {
    const raw = window.getComputedStyle(element).getPropertyValue("--sticky-offset").trim();
    const value = parseFloat(raw);
    if (!value) return 0;
    if (raw.endsWith("rem")) {
        return value * (parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 10);
    }
    return value;
}

// 헤더 숨김 여부에 따른 sticky 탭 고정 top (헤더 자동 숨김 미적용 시 CSS top 사용)
function getStickyTabTop(element, isHeaderHidden) {
    if (!headerAutoHide) return parseFloat(window.getComputedStyle(element).top) || 0;
    return headerAutoHide.getTabTop(isHeaderHidden) + getStickyOffset(element);
}

/**
 * 탭 클릭 이동 공통 스크롤
 * - 이동 방향으로 도착 시 헤더 상태를 먼저 확정(아래: 숨김 / 위: 노출)하고 이동 → 도착 후 위치 보정(튐) 없음
 * - getTargetTop(isHeaderHidden): 헤더 상태별 목표 scrollTop
 * - options.forceHeaderHidden: 도착 시 헤더를 숨긴 채로 고정 (type2 탭)
 * - 이동 중 사용자가 직접 스크롤(휠·터치·키)하면 즉시 종료
 */
let cancelScrollWithHeader = null;

function scrollWithHeader(getTargetTop, onEnd, options) {
    if (cancelScrollWithHeader) cancelScrollWithHeader();

    const forceHeaderHidden = Boolean(options && options.forceHeaderHidden);
    const clampTop = (top) => Math.min(getMaxScroll(), Math.max(0, Math.round(top)));
    const rawHiddenTop = getTargetTop(true);
    const downTop = clampTop(rawHiddenTop);
    // type2는 위로 올라가 탭에 붙을 때도 헤더를 다시 열지 않는다. 페이지가 짧아 그 위치에 닿지 못하면 기존 방향 규칙을 따른다.
    const canStickHidden = downTop + 1 >= Math.round(rawHiddenTop);
    const isHeaderHidden = Boolean(headerAutoHide) && (
        forceHeaderHidden ? canStickHidden : downTop > window.scrollY + 1
    );
    const targetTop = isHeaderHidden ? downTop : clampTop(getTargetTop(false));
    const USER_EVENTS = ["wheel", "touchstart", "keydown"];
    let idleTimer = null;

    const end = () => {
        clearTimeout(idleTimer);
        window.removeEventListener("scroll", onProgress);
        window.removeEventListener("scrollend", end);
        USER_EVENTS.forEach((type) => window.removeEventListener(type, end));
        cancelScrollWithHeader = null;
        if (headerAutoHide) headerAutoHide.unlock();
        if (onEnd) onEnd();
    };

    // scrollend 미지원 브라우저 대비 — 스크롤 이벤트가 150ms 없으면 종료
    function onProgress() {
        clearTimeout(idleTimer);
        idleTimer = setTimeout(end, 150);
    }

    cancelScrollWithHeader = end;
    if (headerAutoHide) headerAutoHide.lock(isHeaderHidden);

    window.addEventListener("scroll", onProgress, { passive: true });
    window.addEventListener("scrollend", end);
    USER_EVENTS.forEach((type) => window.addEventListener(type, end, { passive: true }));
    onProgress();

    window.scrollTo({ top: targetTop, behavior: "smooth" });
}

/* ==========================================================================
   1-2. 주소 해시(#id) 스크롤
   - 주소에 id가 있으면 브라우저가 해당 요소로 스크롤한다
   - #sapJoule 은 sticky 탭에 가리지 않도록 목표 위치에서 tab-list 높이만큼 뺀다
   ========================================================================== */
function getHashId() {
    const raw = (location.hash || "").replace(/^#/, "");
    if (!raw) return "";
    try {
        return decodeURIComponent(raw);
    } catch (error) {
        return raw;
    }
}

function applySapJouleScrollMargin() {
    const target = document.getElementById("sapJoule");
    const tabList = document.querySelector(".tab-list");
    if (!target || !tabList) return 0;

    const offset = tabList.offsetHeight;
    target.style.scrollMarginTop = `${offset}px`;
    return offset;
}

function initHashScroll() {
    const scrollToSapJoule = () => {
        if (getHashId() !== "sapJoule") return;

        const target = document.getElementById("sapJoule");
        if (!target) return;

        const offset = applySapJouleScrollMargin();
        scrollWithHeader(
            () => getDocTop(target) - offset,
            null,
            { forceHeaderHidden: true }
        );
    };

    applySapJouleScrollMargin();
    window.addEventListener("resize", applySapJouleScrollMargin);
    window.addEventListener("hashchange", scrollToSapJoule);
    window.addEventListener("load", scrollToSapJoule);
    if (document.readyState === "complete") scrollToSapJoule();
}

/* ==========================================================================
   2. 모바일 GNB & 아코디언 메뉴 (Mobile GNB & Accordion)
   ========================================================================== */
function initMobileGnb() {
    const moGnbBtn = document.querySelector(".mo-menu");
    const moGnb = document.querySelector(".mo-gnb");
    const header = document.querySelector("header");
    if (!moGnbBtn || !moGnb) return;

    const slideDuration = 300;

    // 슬라이드 다운 애니메이션
    const slideDown = (target) => {
        if (!target) return;
        target.style.removeProperty("display");
        let display = window.getComputedStyle(target).display;
        if (display === "none") display = "block";
        target.style.display = display;

        const height = target.scrollHeight;
        target.style.overflow = "hidden";
        target.style.height = "0px";
        target.style.transition = `height ${slideDuration}ms ease-in-out`;

        target.offsetHeight; // Reflow 강제 실행

        target.style.height = height + "px";

        const onTransitionEnd = () => {
            target.style.removeProperty("height");
            target.style.removeProperty("overflow");
            target.style.removeProperty("transition");
            target.removeEventListener("transitionend", onTransitionEnd);
        };
        target.addEventListener("transitionend", onTransitionEnd);
    };

    // 슬라이드 업 애니메이션
    const slideUp = (target) => {
        if (!target) return;
        target.style.overflow = "hidden";
        target.style.height = target.scrollHeight + "px";
        target.style.transition = `height ${slideDuration}ms ease-in-out`;

        target.offsetHeight; // Reflow 강제 실행

        target.style.height = "0px";

        const onTransitionEnd = () => {
            target.style.display = "none";
            target.style.removeProperty("height");
            target.style.removeProperty("overflow");
            target.style.removeProperty("transition");
            target.removeEventListener("transitionend", onTransitionEnd);
        };
        target.addEventListener("transitionend", onTransitionEnd);
    };

    // 하위 서브메뉴 모두 닫기
    const closeSubMenu = (li) => {
        const activeLinks = li.querySelectorAll("a.act");
        activeLinks.forEach((a) => {
            a.classList.remove("act");
            a.setAttribute("aria-expanded", "false");
        });

        const openUls = li.querySelectorAll("ul");
        openUls.forEach((ul) => {
            if (window.getComputedStyle(ul).display !== "none") {
                slideUp(ul);
            }
        });
    };

    // 모바일 GNB 상태 초기화
    const resetMoGnb = () => {
        const activeLinks = moGnb.querySelectorAll("a.act");
        activeLinks.forEach((a) => {
            a.classList.remove("act");
            a.setAttribute("aria-expanded", "false");
        });

        const subUls = moGnb.querySelectorAll("ul ul");
        subUls.forEach((ul) => {
            ul.style.display = "none";
            ul.style.removeProperty("height");
            ul.style.removeProperty("overflow");
            ul.style.removeProperty("transition");
        });
        moGnb.scrollTop = 0;
    };

    // 모바일 메뉴 열기/닫기 토글
    moGnbBtn.addEventListener("click", () => {
        const isOpening = !moGnbBtn.classList.contains("act");
        moGnbBtn.classList.toggle("act", isOpening);
        moGnbBtn.setAttribute("aria-expanded", isOpening ? "true" : "false");
        moGnb.classList.toggle("act", isOpening);
        if (header) header.classList.toggle("act", isOpening);

        // 검색 레이어가 열려 있다면 닫기
        const searchLayer = document.querySelector(".search-layer");
        const searchBtn = document.querySelector(".function-menu .search");
        if (searchLayer && searchLayer.classList.contains("act")) {
            searchLayer.classList.remove("act");
            if (searchBtn) searchBtn.classList.remove("act");
        }

        // 바디 스크롤 락
        document.body.classList.toggle("no-scroll", isOpening);

        if (!isOpening) {
            resetMoGnb();
        }
    });

    // 모바일 아코디언 메뉴 클릭 이벤트
    const moGnbLinks = moGnb.querySelectorAll("a");
    moGnbLinks.forEach((link) => {
        const subMenu = link.nextElementSibling;
        if (subMenu && subMenu.tagName === "UL") {
            link.setAttribute("role", "button");
            link.setAttribute("aria-expanded", "false");

            link.addEventListener("click", (e) => {
                e.preventDefault();
                const parentLi = link.closest("li");
                const isOpening = !link.classList.contains("act");

                // 형제 서브메뉴 닫기 (아코디언 형태)
                if (parentLi && parentLi.parentElement) {
                    const siblingLis = Array.from(parentLi.parentElement.children).filter(
                        (child) => child !== parentLi && child.tagName === "LI"
                    );
                    siblingLis.forEach((siblingLi) => {
                        closeSubMenu(siblingLi);
                    });
                }

                if (isOpening) {
                    link.classList.add("act");
                    link.setAttribute("aria-expanded", "true");
                    slideDown(subMenu);
                } else {
                    link.classList.remove("act");
                    link.setAttribute("aria-expanded", "false");
                    slideUp(subMenu);

                    const childActiveLinks = subMenu.querySelectorAll("a.act");
                    childActiveLinks.forEach((a) => {
                        a.classList.remove("act");
                        a.setAttribute("aria-expanded", "false");
                    });

                    const childUls = subMenu.querySelectorAll("ul");
                    childUls.forEach((ul) => {
                        ul.style.display = "none";
                        ul.style.removeProperty("height");
                        ul.style.removeProperty("overflow");
                        ul.style.removeProperty("transition");
                    });
                }
            });
        }
    });

    // PC 해상도로 리사이즈 시 모바일 메뉴 초기화 및 닫기
    window.addEventListener("resize", () => {
        if (window.innerWidth > 1024) {
            if (moGnbBtn.classList.contains("act")) {
                moGnbBtn.classList.remove("act");
                moGnbBtn.setAttribute("aria-expanded", "false");
                moGnb.classList.remove("act");
                if (header) header.classList.remove("act");
                document.body.classList.remove("no-scroll");
                resetMoGnb();
            }
        }
    });
}

/* ==========================================================================
   3. PC GNB 네비게이션 (PC GNB Hover & Focus)
   ========================================================================== */
function initPcGnb() {
    const pcGnb = document.querySelector(".pc-gnb");
    const pcGnbList = document.querySelectorAll(".pc-gnb > ul > li");
    if (!pcGnb || !pcGnbList.length) return;
    const header = pcGnb.closest("header");

    const gnbSubs = Array.from(pcGnbList, (item) => item.querySelector(".gnb-sub")).filter(Boolean);
    const CLOSE_DURATION = 300; // common.css .gnb-sub.is-closing transition 시간
    let currentSub = null;
    let closeTimer = null;

    // transition 없이 즉시 스타일 적용 (닫힘 효과 중이면 함께 해제)
    const setInstant = (gnbSub, height, visibility) => {
        gnbSub.style.transition = "none";
        gnbSub.classList.remove("is-closing");
        gnbSub.style.height = height;
        gnbSub.style.visibility = visibility;
        void gnbSub.offsetHeight; // reflow
        gnbSub.style.transition = "";
    };

    const openGnbSub = (gnbSub) => {
        if (!gnbSub || gnbSub === currentSub) return;
        clearTimeout(closeTimer);

        // 열려 있던 서브의 현재 높이를 이어받아 접힘 없이 전환 (닫히는 중인 서브는 높이 승계 제외)
        let startHeight = 0;
        gnbSubs.forEach((sub) => {
            if (sub === gnbSub || sub.style.visibility !== "visible") return;
            if (!sub.classList.contains("is-closing")) {
                startHeight = Math.max(startHeight, sub.getBoundingClientRect().height);
            }
            setInstant(sub, "0", "hidden");
        });

        // 컬럼 fade-down 재시작 (아래 setInstant의 reflow로 애니메이션 리셋)
        gnbSub.classList.remove("on");

        // 높이가 고정된 상태에선 scrollHeight가 실제 컨텐츠보다 클 수 있어 auto로 측정
        setInstant(gnbSub, "auto", "visible");
        const targetHeight = gnbSub.offsetHeight;
        setInstant(gnbSub, startHeight + "px", "visible");
        gnbSub.style.height = targetHeight + "px";
        gnbSub.classList.add("on");
        if (header) header.classList.add("gnb-open");
        pcGnbList.forEach((item) => item.classList.toggle("on", item.contains(gnbSub)));
        currentSub = gnbSub;
    };

    const closeGnbSub = () => {
        if (!currentSub) return;
        const gnbSub = currentSub;

        // 아래→위로 걷히며 fade-out 후 숨김
        gnbSub.classList.remove("on");
        gnbSub.classList.add("is-closing");
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
            setInstant(gnbSub, "0", "hidden");
            // 닫힘 효과가 끝난 뒤 z-index 원복
            if (header) header.classList.remove("gnb-open");
        }, CLOSE_DURATION);

        pcGnbList.forEach((item) => item.classList.remove("on"));
        currentSub = null;
    };

    pcGnbList.forEach((item) => {
        const gnbSub = item.querySelector(".gnb-sub");
        if (!gnbSub) return;

        item.addEventListener("mouseenter", () => openGnbSub(gnbSub));
        item.addEventListener("focusin", () => openGnbSub(gnbSub));
    });

    // pc-gnb 영역(1depth 사이 gap 포함)을 벗어날 때까지 열린 상태 유지
    pcGnb.addEventListener("mouseleave", () => {
        // 클릭으로 생긴 포커스는 무시하고, 키보드 포커스가 남아 있을 때만 유지
        const focused = document.activeElement;
        if (pcGnb.contains(focused) && focused.matches(":focus-visible")) return;
        closeGnbSub();
    });
    pcGnb.addEventListener("focusout", (event) => {
        if (!pcGnb.contains(event.relatedTarget) && !pcGnb.matches(":hover")) closeGnbSub();
    });

    // ESC 키 입력 시 열려있는 PC GNB 서브메뉴 닫기
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeGnbSub();
    });
}

/* ==========================================================================
   4. 헤더 검색 레이어 토글 (Header Search Layer)
   ========================================================================== */
function initSearchLayer() {
    const searchBtn = document.querySelector(".function-menu .search");
    const searchLayer = document.querySelector(".search-layer");
    if (!searchBtn || !searchLayer) return;

    const searchInput = searchLayer.querySelector(".search-input input[type='text'], input[type='search']");
    const closeBtn = searchLayer.querySelector(".close, .search-close, .btn-close");
    const recommendBtns = searchLayer.querySelectorAll(".recommend-list button");

    const closeSearchLayer = () => {
        searchBtn.classList.remove("act");
        searchBtn.setAttribute("aria-expanded", "false");
        searchLayer.classList.remove("act");
        document.body.classList.remove("no-scroll");
        searchBtn.focus();
    };

    const openSearchLayer = () => {
        searchBtn.classList.add("act");
        searchBtn.setAttribute("aria-expanded", "true");
        searchLayer.classList.add("act");
        document.body.classList.add("no-scroll");

        // 검색창 내부 input 자동 포커스
        if (searchInput) {
            setTimeout(() => searchInput.focus(), 100);
        }

        // 모바일 메뉴가 열려 있다면 닫기
        const moGnbBtn = document.querySelector(".mo-menu");
        const moGnb = document.querySelector(".mo-gnb");
        const header = document.querySelector("header");
        if (moGnbBtn && moGnbBtn.classList.contains("act")) {
            moGnbBtn.classList.remove("act");
            moGnbBtn.setAttribute("aria-expanded", "false");
            moGnb.classList.remove("act");
            if (header) header.classList.remove("act");
        }
    };

    searchBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = searchLayer.classList.contains("act");
        if (isOpen) {
            closeSearchLayer();
        } else {
            openSearchLayer();
        }
    });

    // 닫기 버튼 클릭 이벤트
    if (closeBtn) {
        closeBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            closeSearchLayer();
        });
    }

    // 추천 검색어를 입력칸에 넣고 검색 버튼을 누른 것과 같이 보낸다
    if (recommendBtns.length && searchInput) {
        recommendBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
                searchInput.value = btn.textContent.trim();
                const form = searchInput.form;
                if (!form) return;
                if (typeof form.requestSubmit === "function") {
                    form.requestSubmit();
                } else {
                    form.submit();
                }
            });
        });
    }

    // ESC 키로 검색 레이어 닫기
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && searchLayer.classList.contains("act")) {
            closeSearchLayer();
        }
    });
}

/* ==========================================================================
   5. 패밀리 사이트 드롭다운 (Family Site Dropdown)
   ========================================================================== */
function initFamilySite() {
    const familySite = document.querySelector(".family-site");
    if (!familySite) return;

    const familySiteBtn = familySite.querySelector("button");
    if (!familySiteBtn) return;

    const closeFamilySite = () => {
        familySite.classList.remove("is-open");
        familySiteBtn.setAttribute("aria-expanded", "false");
    };

    familySiteBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        const isOpen = familySite.classList.toggle("is-open");
        familySiteBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    familySite.querySelectorAll("ul a").forEach((link) => {
        link.addEventListener("click", closeFamilySite);
    });

    document.addEventListener("click", (event) => {
        if (!familySite.contains(event.target)) {
            closeFamilySite();
        }
    });

    // 포커스 벗어남 및 ESC 키 처리
    familySite.addEventListener("focusout", (event) => {
        if (!familySite.contains(event.relatedTarget)) {
            closeFamilySite();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && familySite.classList.contains("is-open")) {
            closeFamilySite();
            familySiteBtn.focus();
        }
    });
}

/* ==========================================================================
   6. 이메일 도메인 선택 (Email Domain Select - 다중 폼 지원)
   ========================================================================== */
function initEmailDomain() {
    const emailContainers = document.querySelectorAll(".email, .form-item.email, .forms-cont");
    if (!emailContainers.length) return;

    emailContainers.forEach((container) => {
        const domainSelect = container.querySelector("select[name='email-domain'], select[name='email-domain-select'], select#email-domain");
        const domainInput = container.querySelector("input[name='email-domain'], input[name='email2']");

        if (domainSelect && domainInput) {
            domainSelect.addEventListener("change", function () {
                if (this.value === "직접입력" || this.value === "") {
                    domainInput.value = "";
                    domainInput.readOnly = false;
                    domainInput.focus();
                } else {
                    domainInput.value = this.value;
                    domainInput.readOnly = true;
                }
            });
        }
    });
}

/* ==========================================================================
   7. 문의하기 유입경로 '기타' 선택 시 추가 인풋 노출 (Inflow Other Input)
   ========================================================================== */
function initInflowSelect() {
    const inflowSelect = document.querySelector("#inflow");
    const inflowOtherInput = document.querySelector("#inflowOther");
    if (!inflowSelect || !inflowOtherInput) return;

    const updateInflowOther = () => {
        if (inflowSelect.value === "17" || inflowSelect.value === "기타") {
            inflowOtherInput.classList.add("show");
            inflowOtherInput.focus();
        } else {
            inflowOtherInput.classList.remove("show");
            inflowOtherInput.value = "";
        }
    };

    inflowSelect.addEventListener("change", updateInflowOther);

    // 서버 오류 시 문의하기 페이지로 다시 돌아올 경우, 기타 선택 시 입력값 SHOW
    const isOther = inflowSelect.value === "17" || inflowSelect.value === "기타";
    inflowOtherInput.classList.toggle("show", isOther);
}

/* ==========================================================================
   8. 문의구분: IT솔루션 / 웅진그룹 상호 배타 선택 (Inquiry Category Panels)
   ========================================================================== */
function initCategoryPanels() {
    const itCategoryPanel = document.querySelector('.inquiry-form .category-panel[data-panel="it"]');
    const groupCategoryPanel = document.querySelector('.inquiry-form .category-panel[data-panel="group"]');
    if (!itCategoryPanel || !groupCategoryPanel) return;

    const getCategoryChecks = (panel) => panel.querySelectorAll('input[name="categories"], input[name="category"]');
    const hasCheckedCategory = (panel) => [...getCategoryChecks(panel)].some((input) => input.checked);

    const setCategoryChecksDisabled = (panel, disabled) => {
        getCategoryChecks(panel).forEach((input) => {
            if (disabled) input.checked = false;
            input.disabled = disabled;
        });
    };

    const syncCategoryPanels = () => {
        const itChecked = hasCheckedCategory(itCategoryPanel);
        const groupChecked = hasCheckedCategory(groupCategoryPanel);

        setCategoryChecksDisabled(groupCategoryPanel, itChecked);
        setCategoryChecksDisabled(itCategoryPanel, groupChecked);
    };

    [itCategoryPanel, groupCategoryPanel].forEach((panel) => {
        getCategoryChecks(panel).forEach((input) => {
            input.addEventListener("change", syncCategoryPanels);
        });
    });

    // 초기 로딩 시 상태 동기화
    syncCategoryPanels();
}

/* ==========================================================================
   9. 탭 메뉴 & 카테고리 탭 (Tab Menu & Category Tabs)
   ========================================================================== */
function initBridgeTabs() {
    document.querySelectorAll(".bridge-tabs").forEach((tabList) => {
        const bridge = tabList.closest(".bridge-area");
        if (!bridge) return;

        const buttons = tabList.querySelectorAll("button");
        const panels = bridge.querySelectorAll(".bridge-tabs-cont");

        const scrollButtonToStart = (button) => {
            if (!button || window.matchMedia("(min-width: 1025px)").matches) return;

            const left = button.getBoundingClientRect().left - tabList.getBoundingClientRect().left + tabList.scrollLeft;
            const maxLeft = Math.max(0, tabList.scrollWidth - tabList.clientWidth);
            const targetLeft = Math.min(Math.max(0, left), maxLeft);
            if (Math.abs(tabList.scrollLeft - targetLeft) < 1) return;

            tabList.scrollTo({ left: targetLeft, behavior: "smooth" });
        };

        buttons.forEach((button, index) => {
            button.addEventListener("click", () => {
                panels.forEach((panel, panelIndex) => {
                    panel.classList.toggle("hide", panelIndex !== index);
                });
                requestAnimationFrame(() => scrollButtonToStart(button));
            });
        });
    });
}

function initTabMenu() {
    // 1) 카테고리 리스트 (category-list, category-list2) 단순 활성화 토글
    const categoryContainers = document.querySelectorAll(".category-list, .category-list2, .sub-tab-list");
    categoryContainers.forEach((container) => {
        const buttons = container.querySelectorAll("button");
        buttons.forEach((button) => {
            button.addEventListener("click", () => {
                buttons.forEach((btn) => btn.classList.remove("act"));
                button.classList.add("act");
            });
        });
    });

    // 1-1) 모바일 category-list 버튼 5개 이상 — 클릭한 버튼이 왼쪽에 보이도록 가로 스크롤 이동
    document.querySelectorAll(".category-list").forEach((list) => {
        const buttons = list.querySelectorAll("button");
        if (buttons.length < 5) return;

        buttons.forEach((button) => {
            button.addEventListener("click", () => {
                if (window.matchMedia("(min-width: 1025px)").matches) return;
                if (list.scrollWidth <= list.clientWidth) return;

                const left = button.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
                const maxLeft = Math.max(0, list.scrollWidth - list.clientWidth);
                list.scrollTo({ left: Math.min(Math.max(0, left), maxLeft), behavior: "smooth" });
            });
        });
    });

    // 2) 탭 메뉴 (tab-list) - data-target ↔ tab-cont id 매칭으로 스크롤 이동 및 ScrollSpy
    const tabContainers = document.querySelectorAll(".tab-list");
    tabContainers.forEach((tabContainer) => {
        const tabButtons = Array.from(tabContainer.querySelectorAll("button"));
        if (!tabButtons.length) return;

        // sticky 요소 자체는 스크롤 컨테이너가 되면 아래로 스크롤할 때 고정이 풀린다
        let tabScroller = tabContainer.querySelector(":scope > .tab-scroll");
        if (!tabScroller) {
            tabScroller = document.createElement("div");
            tabScroller.className = "tab-scroll";
            while (tabContainer.firstChild) tabScroller.appendChild(tabContainer.firstChild);
            tabContainer.appendChild(tabScroller);
        }

        const parentSection = tabContainer.closest(".inner-cont, .content, main") || document;
        const fallbackContents = Array.from(parentSection.querySelectorAll(".tab-cont"));

        const getTargetCont = (button, index) => {
            const targetId = (button.getAttribute("data-target") || "").replace(/^#/, "");
            if (targetId) {
                const byId = document.getElementById(targetId);
                if (byId) return byId;
            }
            return fallbackContents[index] || null;
        };

        const tabTargets = tabButtons
            .map((button, index) => ({ button, cont: getTargetCont(button, index) }))
            .filter((item) => item.cont);

        const isType2 = tabContainer.classList.contains("type2");
        const SPY_THRESHOLD = 30;
        let isClickScrolling = false;
        let clickedButton = null;

        const setActiveTab = (activeButton) => {
            if (activeButton.classList.contains("act")) return;
            tabButtons.forEach((btn) => {
                btn.classList.toggle("act", btn === activeButton);
            });
            scrollTabIntoView(activeButton);
        };

        // 모바일 가로 스크롤 탭 — 활성 탭이 보이도록 탭 영역만 가로 이동 (scrollIntoView는 세로 스크롤까지 발생하여 사용 안 함)
        const scrollTabIntoView = (button) => {
            if (tabContainer.scrollWidth <= tabContainer.clientWidth) return;
            const left = button.offsetLeft - (tabContainer.clientWidth - button.offsetWidth) / 2;
            tabContainer.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
        };

        // 모바일: 활성 버튼이 스크롤 범위 안에서 가장 왼쪽에 오도록 가로 스크롤
        const scrollTabToStart = (button, behavior = "smooth") => {
            if (!button || window.matchMedia("(min-width: 1025px)").matches) return;

            const left = button.getBoundingClientRect().left - tabScroller.getBoundingClientRect().left + tabScroller.scrollLeft;
            const maxLeft = Math.max(0, tabScroller.scrollWidth - tabScroller.clientWidth);
            const targetLeft = Math.min(Math.max(0, left), maxLeft);
            if (Math.abs(tabScroller.scrollLeft - targetLeft) < 1) return;

            if (behavior === "auto") {
                tabScroller.scrollLeft = targetLeft;
                return;
            }

            tabScroller.scrollTo({ left: targetLeft, behavior });
        };

        const alignActiveTab = (behavior = "auto") => {
            scrollTabToStart(tabContainer.querySelector("button.act"), behavior);
        };

        // 도착 스크롤 위치 — type2·첫 번째 컨텐츠는 탭이 --sticky-tab-top에 고정되는 위치, 나머지는 컨텐츠 상단이 탭 바로 아래
        const getTargetScrollTop = (targetCont, index, isHeaderHidden) => {
            const tabTop = getStickyTabTop(tabContainer, isHeaderHidden);
            return isType2 || index === 0
                ? getStickyNaturalTop(tabContainer) - tabTop
                : getDocTop(targetCont) - tabTop - tabContainer.offsetHeight;
        };

        const scrollToContent = (targetCont, index, forceHeaderHidden) => {
            isClickScrolling = true;
            scrollWithHeader(
                (isHeaderHidden) => getTargetScrollTop(targetCont, index, isHeaderHidden),
                () => {
                    isClickScrolling = false;
                    // 페이지 하단 등 목표까지 스크롤이 닿지 않아도 클릭한 탭 유지
                    if (clickedButton) setActiveTab(clickedButton);
                },
                forceHeaderHidden ? { forceHeaderHidden: true } : undefined
            );
        };

        tabButtons.forEach((button, index) => {
            button.addEventListener("click", () => {
                setActiveTab(button);
                scrollTabToStart(button);

                const targetCont = getTargetCont(button, index);
                if (!targetCont) return;

                clickedButton = button;

                if (isType2) {
                    fallbackContents.forEach((cont) => {
                        cont.classList.toggle("hide", cont !== targetCont);
                    });

                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => scrollToContent(targetCont, index, true));
                    });
                    return;
                }

                scrollToContent(targetCont, index);
            });
        });

        // 페이지 스크롤 시 현재 보고 있는 tab-cont 섹션에 맞춰 tab 버튼 활성화 (ScrollSpy)
        // 모바일에서는 활성 버튼이 왼쪽 끝에 오도록 가로 위치도 맞춘다
        const onScroll = () => {
            if (!isClickScrolling && tabTargets.length > 0 && !isType2) {
                clickedButton = null;

                const line = getStickyTabTop(tabContainer) + tabContainer.offsetHeight + SPY_THRESHOLD;
                let activeButton = tabTargets[0].button;

                tabTargets.forEach(({ button, cont }) => {
                    if (cont.getBoundingClientRect().top <= line) {
                        activeButton = button;
                    }
                });

                // 페이지 최하단 도달 시 마지막 탭 활성 (마지막 컨텐츠가 짧아 기준선에 닿지 않는 경우)
                if (window.scrollY > 0 && window.scrollY >= getMaxScroll() - 2) {
                    activeButton = tabTargets[tabTargets.length - 1].button;
                }

                setActiveTab(activeButton);
            }

            alignActiveTab("auto");
        };

        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        onScroll();
    });
}

/* ==========================================================================
   9-1. 회사정보 탭 (Company Tab)
   ========================================================================== */
function initCompanyTab() {
    const tabContainers = document.querySelectorAll(".company-tab");
    if (!tabContainers.length) return;

    tabContainers.forEach((tabContainer) => {
        const buttons = Array.from(tabContainer.querySelectorAll("button"));
        if (!buttons.length) return;

        const scroller = tabContainer.querySelector(":scope > .tab-scroll");

        const alignButton = (button, behavior = "auto") => {
            if (!button || !scroller || window.matchMedia("(min-width: 1025px)").matches) return;

            const scrollerRect = scroller.getBoundingClientRect();
            const btnRect = button.getBoundingClientRect();
            const overflowLeft = scrollerRect.left - btnRect.left;
            const overflowRight = btnRect.right - scrollerRect.right;
            let next = scroller.scrollLeft;

            if (overflowLeft > 1) next -= overflowLeft;
            else if (overflowRight > 1) next += overflowRight;

            const maxLeft = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
            next = Math.min(Math.max(0, next), maxLeft);
            if (Math.abs(scroller.scrollLeft - next) < 1) return;

            if (behavior === "auto") {
                scroller.scrollLeft = next;
                return;
            }

            scroller.scrollTo({ left: next, behavior });
        };

        const companyCont = tabContainer.nextElementSibling && tabContainer.nextElementSibling.classList.contains("company-cont")
            ? tabContainer.nextElementSibling
            : (tabContainer.parentElement ? tabContainer.parentElement.querySelector(".company-cont") : null);
        const tabContents = companyCont ? Array.from(companyCont.querySelectorAll(".tab-cont")) : [];

        // type2 tab-list와 동일: 탭 sticky 위치로 이동 + 이동 중 헤더 숨김 고정
        const scrollToContent = () => {
            scrollWithHeader(
                (isHeaderHidden) => getStickyNaturalTop(tabContainer) - getStickyTabTop(tabContainer, isHeaderHidden),
                undefined,
                { forceHeaderHidden: true }
            );
        };

        buttons.forEach((button) => {
            button.addEventListener("click", () => {
                buttons.forEach((btn) => btn.classList.remove("act"));
                button.classList.add("act");
                alignButton(button, "smooth");

                const targetId = (button.getAttribute("data-target") || "").trim().replace(/^#/, "");
                if (targetId) {
                    const targetCont = document.getElementById(targetId);
                    if (targetCont && targetCont.classList.contains("tab-cont")) {
                        tabContents.forEach((cont) => cont.classList.remove("act"));
                        targetCont.classList.add("act");
                    }

                    requestAnimationFrame(() => {
                        requestAnimationFrame(scrollToContent);
                    });
                }
            });
        });

        // 하위 버튼 5개 이상 — 로드 시 'act' 버튼이 왼쪽에 보이도록 가로 스크롤 이동
        const scrollActToStart = () => {
            const actButton = tabContainer.querySelector("button.act");
            const list = scroller || tabContainer;
            if (!actButton || window.matchMedia("(min-width: 1025px)").matches) return;
            if (list.scrollWidth <= list.clientWidth) return;

            const left = actButton.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
            const maxLeft = Math.max(0, list.scrollWidth - list.clientWidth);
            list.scrollTo({ left: Math.min(Math.max(0, left), maxLeft), behavior: "smooth" });
        };

        if (buttons.length >= 5) {
            if (document.readyState === "complete") {
                requestAnimationFrame(scrollActToStart);
            } else {
                window.addEventListener("load", scrollActToStart, { once: true });
            }
        } else {
            requestAnimationFrame(() => alignButton(tabContainer.querySelector("button.act")));
        }
    });
}

/* ==========================================================================
   10. FAQ 아코디언 (FAQ Accordion)
   ========================================================================== */
function initFaqAccordion() {
    const faqLists = document.querySelectorAll(".faq .faq-list, .history > .history-list");
    if (!faqLists.length) return;

    faqLists.forEach((list) => {
        const items = list.querySelectorAll(":scope > .faq-item, :scope > .history-item");

        items.forEach((item) => {
            const head = item.querySelector(".item-head");
            const cont = item.querySelector(".item-cont");
            if (!head || !cont) return;

            const isOpen = head.classList.contains("act") || cont.classList.contains("act");
            head.classList.toggle("act", isOpen);
            cont.classList.toggle("act", isOpen);
            head.setAttribute("aria-expanded", isOpen ? "true" : "false");

            head.addEventListener("click", (e) => {
                e.preventDefault();
                const willOpen = !head.classList.contains("act");

                items.forEach((other) => {
                    if (other === item) return;
                    const otherHead = other.querySelector(".item-head");
                    const otherCont = other.querySelector(".item-cont");
                    // if (otherHead) {
                    //     otherHead.classList.remove("act");
                    //     otherHead.setAttribute("aria-expanded", "false");
                    // }
                    // if (otherCont) otherCont.classList.remove("act");
                });

                head.classList.toggle("act", willOpen);
                cont.classList.toggle("act", willOpen);
                head.setAttribute("aria-expanded", willOpen ? "true" : "false");
            });
        });
    });
}

/* ==========================================================================
   11. 프로젝트 사례 아코디언 (Project Case Accordion)
   ========================================================================== */
function initProjectCaseAccordion() {
    // .faq.project-case 는 initFaqAccordion 에서 이미 바인딩하므로 제외
    const projectLists = document.querySelectorAll(".project-case:not(.faq) .project-list");
    if (!projectLists.length) return;

    projectLists.forEach((list) => {
        const items = list.querySelectorAll(".project-item");

        items.forEach((item) => {
            const head = item.querySelector(".item-head");
            const cont = item.querySelector(".item-cont");
            if (!head || !cont) return;

            const isOpen = head.classList.contains("act") || cont.classList.contains("act");
            head.classList.toggle("act", isOpen);
            cont.classList.toggle("act", isOpen);
            head.setAttribute("aria-expanded", isOpen ? "true" : "false");

            head.addEventListener("click", (e) => {
                e.preventDefault();
                const willOpen = !head.classList.contains("act");

                head.classList.toggle("act", willOpen);
                cont.classList.toggle("act", willOpen);
                head.setAttribute("aria-expanded", willOpen ? "true" : "false");
            });
        });
    });
}

/* ==========================================================================
   12. 레이어 팝업 열기 / 닫기 (Layer Popup - Global Functions)
   ========================================================================== */
function syncBodyScrollForPopups() {
    const hasActivePopup = document.querySelector(".layer-pop.act");
    if (hasActivePopup) {
        document.body.classList.add("no-scroll");
    } else {
        document.body.classList.remove("no-scroll");
    }
}

/**
 * 레이어 팝업 열기
 * @param {string} popup - 열고자 하는 레이어 팝업 클래스명 (예: 'download', 'terms1')
 * @param {Event} [event] - 클릭 이벤트 객체 (선택)
 */
const openLayer = (popup, event) => {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const target = document.querySelector(".layer-pop." + popup);
    if (!target) return;

    target.classList.add("act");
    syncBodyScrollForPopups();

    // 접근성: 팝업 내부 첫 포커스 가능한 요소로 포커스 이동
    const focusable = target.querySelector("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
    if (focusable) {
        setTimeout(() => focusable.focus(), 100);
    }
};

/**
 * 레이어 팝업 닫기
 * @param {HTMLElement|string} el - 닫기 버튼 엘리먼트 또는 팝업 선택자
 */
const closeLayer = (el) => {
    let target;
    if (typeof el === "string") {
        target = document.querySelector(".layer-pop." + el);
    } else if (el instanceof HTMLElement) {
        target = el.closest(".layer-pop");
    }

    if (!target) return;

    target.classList.remove("act");
    syncBodyScrollForPopups();
};

// 인라인 onclick 등 전역 호출을 위해 window 객체에 등록
window.openLayer = openLayer;
window.closeLayer = closeLayer;

/* ==========================================================================
   13. 레이어 팝업 이벤트 바인딩 (배경 클릭, 취소 버튼, ESC 키)
   ========================================================================== */
function initLayerPopupEvents() {
    const popups = document.querySelectorAll(".layer-pop");
    popups.forEach((pop) => {
        // 팝업 배경(딤드 영역) 클릭 시 닫기
        // 메인 팝업은 딤이 맨 뒤 레이어에만 있으므로, 여러 개면 맨 앞 팝업을 닫는다
        pop.addEventListener("click", (e) => {
            if (e.target !== pop) return;
            if (pop.classList.contains("home")) {
                const activeHomes = document.querySelectorAll(".layer-pop.home.act");
                const top = activeHomes[activeHomes.length - 1];
                if (top) closeLayer(top);
                return;
            }
            closeLayer(pop);
        });

        // 팝업 내부 취소 버튼 클릭 시 닫기
        const cancelBtn = pop.querySelector(".pop-foot .btn-outline-default");
        if (cancelBtn) {
            cancelBtn.addEventListener("click", () => {
                closeLayer(pop);
            });
        }
    });

    // ESC 키로 활성화된 최상단 레이어 팝업 닫기
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            const activePopups = document.querySelectorAll(".layer-pop.act");
            if (activePopups.length > 0) {
                const topPopup = activePopups[activePopups.length - 1];
                closeLayer(topPopup);
            }
        }
    });
}

/* ==========================================================================
   14. 산업 페이지 슬라이더 (Project Cases / Services)
   ========================================================================== */
function initIndustrySliders() {
    if (typeof Swiper === "undefined") return;

    document.querySelectorAll(".project-slider").forEach((slider) => {
        const swiperEl = slider.querySelector(".swiper");
        if (!swiperEl) return;

        new Swiper(swiperEl, {
            slidesPerView: 2,
            spaceBetween: 10,
            loop: true,
            watchOverflow: true,
            observer: true,
            observeParents: true,
            pagination: {
                el: slider.querySelector(".swiper-pagination"),
                clickable: true
            },
            navigation: {
                prevEl: slider.querySelector(".project-slider-prev"),
                nextEl: slider.querySelector(".project-slider-next")
            },
            breakpoints: {
                1025: {
                    slidesPerView: 3,
                    spaceBetween: 20
                }
            }
        });
    });

    document.querySelectorAll(".services-slider").forEach((slider) => {
        const swiperEl = slider.querySelector(".swiper");
        if (!swiperEl) return;

        const mobileQuery = window.matchMedia("(max-width: 1024px)");
        let servicesSwiper = null;

        const createServicesSwiper = () => {
            if (servicesSwiper) {
                servicesSwiper.destroy(true, true);
                servicesSwiper = null;
            }

            if (mobileQuery.matches) {
                servicesSwiper = new Swiper(swiperEl, {
                    loop: true,
                    slidesPerView: 1,
                    spaceBetween: 10,
                    grid: {
                        rows: 2,
                        fill: "column"
                    },
                    watchOverflow: true,
                    observer: true,
                    observeParents: true,
                    pagination: {
                        el: slider.querySelector(".swiper-pagination"),
                        clickable: true
                    }
                });
                return;
            }

            const paginationEl = slider.querySelector(".swiper-pagination");
            if (paginationEl) paginationEl.innerHTML = "";

            servicesSwiper = new Swiper(swiperEl, {
                loop: true,
                slidesPerView: 3,
                spaceBetween: 20,
                watchOverflow: true,
                observer: true,
                observeParents: true,
                navigation: {
                    prevEl: slider.querySelector(".services-slider-prev"),
                    nextEl: slider.querySelector(".services-slider-next")
                }
            });
        };

        createServicesSwiper();
        mobileQuery.addEventListener("change", createServicesSwiper);
    });
}

/* ==========================================================================
   15. 모바일·태블릿 서비스 목록 순차 강조 (Service Item Cycle)
   ========================================================================== */
function initServiceItemCycle() {
    const lists = document.querySelectorAll(".service-list");
    if (!lists.length) return;

    const cycleQuery = window.matchMedia("(max-width: 1439px)");
    const interval = 3000;
    const timers = new Map();

    const getItems = (list) => list.querySelectorAll(":scope > .service-item");

    const clearOn = (list) => {
        getItems(list).forEach((item) => item.classList.remove("on"));
    };

    const stop = (list) => {
        const timer = timers.get(list);
        if (timer) {
            clearInterval(timer);
            timers.delete(list);
        }
        clearOn(list);
    };

    const start = (list) => {
        const items = getItems(list);
        if (!items.length || timers.has(list)) return;

        let index = 0;
        const activate = () => {
            items.forEach((item, i) => item.classList.toggle("on", i === index));
            index = (index + 1) % items.length;
        };

        activate();
        timers.set(list, setInterval(activate, interval));
    };

    const sync = () => {
        lists.forEach((list) => {
            if (!getItems(list).length) return;
            if (cycleQuery.matches) {
                start(list);
            } else {
                stop(list);
            }
        });
    };

    if (typeof cycleQuery.addEventListener === "function") {
        cycleQuery.addEventListener("change", sync);
    } else {
        cycleQuery.addListener(sync);
    }

    sync();
}

/* ==========================================================================
   16. 페이지 최상단 이동 버튼 (Scroll To Top)
   ========================================================================== */
function initScrollTop() {
    const scrollAction = document.querySelector(".scroll-action");
    const btnTop = scrollAction && scrollAction.querySelector(".scroll-top");
    if (!scrollAction || !btnTop) return;

    const header = document.querySelector("header");

    const sync = () => {
        const threshold = header ? header.offsetHeight : 0;
        scrollAction.classList.toggle("is-top-visible", window.scrollY >= threshold);
    };

    btnTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    sync();
}

// 해시 스크롤보다 먼저 #sapJoule 여백을 잡는다 (스크립트는 body 끝에서 실행)
applySapJouleScrollMargin();

/* 웅진IT 서브타이틀 모티브 — 통합 JS (title.js)
   [data-wjh-motif] 요소마다 모티브 SVG/3D 구조를 삽입합니다. 의존성 없음. */
(function () {
  var MOTIFS = {
    /* 01_Business_AI (Business AI) */
    "HelixArc": "<div style=\"position:absolute;inset:0;animation:arcBreath var(--drift, 14s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;animation:arcSpin var(--spin, 82s) linear infinite;animation-direction:var(--dir, normal);\"><svg viewBox=\"0 0 168.99 169\" style=\"position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;fill:none;stroke:currentColor;stroke-width:calc(1px * var(--lw-scale, 1));vector-effect:non-scaling-stroke;stroke:url(#arcRad);\"><defs><radialGradient id=\"arcRad\" gradientUnits=\"userSpaceOnUse\" cx=\"84.5\" cy=\"84.5\" r=\"86\"><stop offset=\"0\" stop-color=\"#999999\"></stop><stop offset=\"1\" stop-color=\"#f0f0f0\"></stop></radialGradient></defs><g><path vector-effect=\"non-scaling-stroke\" d=\"M84.5,132.45c-8.3,4.91-17.98,7.73-28.32,7.73C25.67,140.18.89,115.64.5,85.22c0-.24,0-.48,0-.72s0-.48,0-.72C.89,37.72,38.35.5,84.5.5s83.61,37.22,83.99,83.28\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-44.64-36.69-80.71-81.42-80.71-15.04,0-29.14,4.08-41.23,11.2C21.97,28.32,6.03,54.2,5.65,83.85c0,.23,0,.46,0,.69,0,.23,0,.46,0,.69.45,29.01,23.45,52.54,52.06,53.44,9.71.31,18.86-1.97,26.78-6.21\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-43.22-35.54-78.13-78.85-78.13-14.57,0-28.23,3.95-39.94,10.85C26.58,30.11,11.15,55.18,10.8,83.91c0,.22,0,.44,0,.66,0,.22,0,.44,0,.66.43,27.59,21.73,50.13,48.45,51.92,9.08.63,17.7-1.13,25.25-4.7\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-41.8-34.39-75.56-76.27-75.56-14.1,0-27.31,3.83-38.65,10.5C31.2,31.9,16.26,56.17,15.95,83.98c0,.21,0,.42,0,.63,0,.21,0,.42,0,.63.4,26.18,20,47.71,44.84,50.4,8.45.94,16.53-.29,23.71-3.18\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-40.37-33.23-72.98-73.7-72.98-13.63,0-26.4,3.7-37.36,10.16-21.63,12.74-36.07,36.21-36.34,63.09,0,.2,0,.4,0,.59,0,.2,0,.4,0,.59.38,24.77,18.28,45.29,41.23,48.89,7.81,1.26,15.37.56,22.17-1.67\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-38.95-32.08-70.41-71.12-70.41-13.16,0-25.49,3.58-36.07,9.81-20.88,12.31-34.82,34.97-35.06,60.93,0,.19,0,.37,0,.56,0,.19,0,.38,0,.56.35,23.36,16.57,42.83,37.62,47.37,7.19,1.55,14.21,1.4,20.64-.15\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-37.53-30.93-67.83-68.55-67.83-12.69,0-24.58,3.45-34.77,9.46-20.13,11.87-33.57,33.73-33.78,58.76,0,.18,0,.35,0,.53,0,.18,0,.35,0,.53.28,21.95,14.86,40.41,34,45.85,6.55,1.86,13.04,2.24,19.1,1.37\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-36.11-29.78-65.26-65.97-65.26-12.22,0-23.67,3.32-33.48,9.12-19.38,11.43-32.33,32.49-32.49,56.6,0,.17,0,.33,0,.5,0,.17,0,.33,0,.5.26,20.54,13.14,37.99,30.39,44.33,5.92,2.18,11.88,3.09,17.56,2.88\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-34.69-28.62-62.68-63.4-62.68-11.75,0-22.76,3.2-32.19,8.77-18.63,11-31.08,31.25-31.21,54.44,0,.16,0,.31,0,.47,0,.16,0,.31,0,.47.25,19.13,11.42,35.58,26.78,42.81,5.29,2.49,10.72,3.93,16.02,4.4\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-33.26-27.47-60.11-60.82-60.11-11.28,0-21.84,3.07-30.9,8.42-17.88,10.56-29.88,30.02-29.93,52.28,0,.15,0,.29,0,.44,0,.15,0,.29,0,.44.23,17.72,9.7,33.18,23.17,41.3,4.66,2.81,9.55,4.78,14.49,5.91\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-31.84-26.32-57.54-58.25-57.54-10.81,0-20.93,2.94-29.61,8.08-17.13,10.13-28.62,28.78-28.64,50.11,0,.14,0,.27,0,.41,0,.14,0,.27,0,.4.21,16.31,7.96,30.8,19.56,39.78,4.02,3.14,8.39,5.62,12.95,7.43\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M168.49,83.78c-.38-30.42-25.16-54.96-55.67-54.96-10.34,0-20.02,2.82-28.32,7.73-16.38,9.69-27.36,27.54-27.36,47.95s10.98,38.26,27.36,47.95\"></path></g><g><path vector-effect=\"non-scaling-stroke\" d=\"M84.49,36.55c8.3-4.91,17.98-7.73,28.32-7.73,30.51,0,55.29,24.54,55.68,54.96,0,.24,0,.48,0,.72s0,.48,0,.72c-.38,46.06-37.84,83.28-83.99,83.28S.88,131.28.5,85.22\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,44.64,36.69,80.71,81.42,80.71,15.04,0,29.14-4.08,41.23-11.2,23.88-14.05,39.81-39.93,40.19-69.58,0-.23,0-.46,0-.69,0-.23,0-.46,0-.69-.45-29.01-23.45-52.54-52.06-53.44-9.71-.31-18.86,1.97-26.78,6.21\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,43.22,35.54,78.13,78.85,78.13,14.57,0,28.23-3.95,39.94-10.85,23.13-13.61,38.56-38.69,38.91-67.41,0-.22,0-.44,0-.66,0-.22,0-.44,0-.66-.43-27.59-21.73-50.13-48.45-51.92-9.08-.63-17.7,1.13-25.25,4.7\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,41.8,34.39,75.56,76.27,75.56,14.1,0,27.31-3.83,38.65-10.5,22.38-13.18,37.31-37.45,37.62-65.25,0-.21,0-.42,0-.63,0-.21,0-.42,0-.63-.4-26.18-20-47.71-44.84-50.4-8.45-.94-16.53.29-23.71,3.18\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,40.37,33.23,72.98,73.7,72.98,13.63,0,26.4-3.7,37.36-10.16,21.63-12.74,36.07-36.21,36.34-63.09,0-.2,0-.4,0-.59,0-.2,0-.4,0-.59-.38-24.77-18.28-45.29-41.23-48.89-7.81-1.26-15.37-.56-22.17,1.67\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,38.95,32.08,70.41,71.12,70.41,13.16,0,25.49-3.58,36.07-9.81,20.88-12.31,34.82-34.97,35.06-60.93,0-.19,0-.37,0-.56,0-.19,0-.38,0-.56-.35-23.36-16.57-42.83-37.62-47.37-7.19-1.55-14.21-1.4-20.64.15\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,37.53,30.93,67.83,68.55,67.83,12.69,0,24.58-3.45,34.77-9.46,20.13-11.87,33.57-33.73,33.78-58.76,0-.18,0-.35,0-.53,0-.18,0-.35,0-.53-.28-21.95-14.86-40.41-34-45.85-6.55-1.86-13.04-2.24-19.1-1.37\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,36.11,29.78,65.26,65.97,65.26,12.22,0,23.67-3.32,33.48-9.12,19.38-11.43,32.33-32.49,32.49-56.6,0-.17,0-.33,0-.5,0-.17,0-.33,0-.5-.26-20.54-13.14-37.99-30.39-44.33-5.92-2.18-11.88-3.09-17.56-2.88\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,34.69,28.62,62.68,63.4,62.68,11.75,0,22.76-3.2,32.19-8.77,18.63-11,31.08-31.25,31.21-54.44,0-.16,0-.31,0-.47,0-.16,0-.31,0-.47-.25-19.13-11.42-35.58-26.78-42.81-5.29-2.49-10.72-3.93-16.02-4.4\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,33.26,27.47,60.11,60.82,60.11,11.28,0,21.84-3.07,30.9-8.42,17.88-10.56,29.88-30.02,29.93-52.28,0-.15,0-.29,0-.44,0-.15,0-.29,0-.44-.23-17.72-9.7-33.18-23.17-41.3-4.66-2.81-9.55-4.78-14.49-5.91\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,31.84,26.32,57.54,58.25,57.54,10.81,0,20.93-2.94,29.61-8.08,17.13-10.13,28.62-28.78,28.64-50.11,0-.14,0-.27,0-.41,0-.14,0-.27,0-.4-.21-16.31-7.96-30.8-19.56-39.78-4.02-3.14-8.39-5.62-12.95-7.43\"></path><path vector-effect=\"non-scaling-stroke\" d=\"M.5,85.22c.38,30.42,25.16,54.96,55.67,54.96,10.34,0,20.02-2.82,28.32-7.73,16.38-9.69,27.36-27.54,27.36-47.95s-10.98-38.26-27.36-47.95\"></path></g></svg></div></div>",
    /* 02_Business_SOLUTION (Business SOLUTION) */
    "CubeStack": "<div style=\"position:absolute;inset:0;container-type:size;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation:csDrift var(--drift, 15s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(-30deg) rotateY(-45deg);will-change:transform;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation:csSpin var(--spin, 120s) linear var(--st0, 0s) infinite;animation-direction:var(--dir, normal);will-change:transform;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation-name:var(--rowA, csRowCW);animation-duration:var(--rloop, 5s);animation-timing-function:cubic-bezier(.65,0,.35,1);animation-delay:var(--rt0, 1.35s);animation-iteration-count:infinite;animation-fill-mode:backwards;\"><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,-19.2cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:-28.22cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 3 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,-19.2cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:-28.22cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,-19.2cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:-28.22cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 3 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,-19.2cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:-28.22cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,-19.2cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:-28.22cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 1 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,-19.2cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:-28.22cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,-19.2cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:-28.22cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 3 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,-19.2cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:-28.22cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,-19.2cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:-28.22cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 3 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div></div><div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation-name:var(--rowB, csRowCCW);animation-duration:var(--rloop, 5s);animation-timing-function:cubic-bezier(.65,0,.35,1);animation-delay:calc(var(--rt0, 1.35s) + var(--rstag, .16s));animation-iteration-count:infinite;animation-fill-mode:backwards;\"><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,0cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:0.00cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,0cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:0.00cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 1 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,0cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:0.00cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,0cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:0.00cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 1 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,0cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:0.00cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 0 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,0cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:0.00cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 1 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,0cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:0.00cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,0cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:0.00cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 1 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,0cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:0.00cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div></div><div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation-name:var(--rowA, csRowCW);animation-duration:var(--rloop, 5s);animation-timing-function:cubic-bezier(.65,0,.35,1);animation-delay:calc(var(--rt0, 1.35s) + 2 * var(--rstag, .16s));animation-iteration-count:infinite;animation-fill-mode:backwards;\"><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,19.2cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:28.22cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 3 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,19.2cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:28.22cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(-19.2cqw,19.2cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:-40.32cqw;--dy:28.22cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 3 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,19.2cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:28.22cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,19.2cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:28.22cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 1 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(0cqw,19.2cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:0.00cqw;--dy:28.22cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,19.2cqw,-19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:28.22cqw;--dz:-40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 3 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,19.2cqw,0cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:28.22cqw;--dz:0.00cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 2 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div><div style=\"position:absolute;left:50%;top:50%;width:17.2cqw;height:17.2cqw;margin:-8.6cqw 0 0 -8.6cqw;transform-style:preserve-3d;transform:translate3d(19.2cqw,19.2cqw,19.2cqw);\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;--cs:17.2cqw;--ch:8.6cqw;--dx:40.32cqw;--dy:28.22cqw;--dz:40.32cqw;animation:csGather var(--bdur, .58s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .1s) + 3 * var(--bstag, .11s)) both;\"><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(180deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-dark, #888888) 0%, var(--c-dark, #888888) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateY(-90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(90deg) translateZ(var(--ch));\"></div><div style=\"position:absolute;left:0;top:0;width:var(--cs);height:var(--cs);backface-visibility:hidden;--LW:calc(1.25px * var(--lw-scale, 1) * var(--lw-mul, 1));--LG:0deg, var(--c-light, #CACACA) 0%, var(--c-light, #CACACA) 100%;background-color:#fff;background-image:linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG)),linear-gradient(var(--LG));background-repeat:no-repeat;background-size:100% var(--LW),100% var(--LW),var(--LW) 100%,var(--LW) 100%;background-position:0 0,0 100%,0 0,100% 0;transform:rotateX(-90deg) translateZ(var(--ch));\"></div></div></div></div></div></div></div></div>",
    /* 03_Business_ERP (Business ERP) */
    "SunSpiral": "<div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation:nDrift var(--drift, 0s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(calc(var(--rx, 0deg) + var(--tx, 5deg))) rotateY(calc(var(--ry, 0deg) + var(--ty, 4deg)));\"><div style=\"position:absolute;inset:0;animation:nSpin var(--spin, 110s) linear infinite;animation-direction:var(--dir, normal);\"><svg viewBox=\"0 0 276.56 251.04\" style=\"position:absolute;left:7.33%;top:14.13%;width:88.96%;height:80.75%;overflow:visible;\"><g style=\"opacity:var(--n-orig, 1);--ux:0.999;--uy:0.035;--r0:75.5px;--i:50;--ho:0;--sh:1.0px;--tr:-1.0px;--s:1;--a:2.01deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"276.01 113.73 275.59 117.8 173.72 115.74 173.47 111.66 276.01 113.73\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.986;--uy:0.167;--r0:75.7px;--i:49;--ho:0;--sh:2.2px;--tr:-2.2px;--s:1;--a:9.61deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"273.76 132.03 272.85 136.01 173.98 121.82 174.23 117.75 273.76 132.03\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.956;--uy:0.295;--r0:76.0px;--i:48;--ho:0;--sh:3.6px;--tr:-3.6px;--s:1;--a:17.15deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"269.29 149.87 267.9 153.71 173.48 127.94 174.23 123.92 269.29 149.87\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.909;--uy:0.418;--r0:76.4px;--i:47;--ho:0;--sh:5.0px;--tr:-5.0px;--s:1;--a:24.70deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"262.69 166.9 260.83 170.54 172.2 134.04 173.44 130.15 262.69 166.9\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.847;--uy:0.532;--r0:76.8px;--i:46;--ho:0;--sh:6.6px;--tr:-6.6px;--s:1;--a:32.13deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"254.1 182.86 251.81 186.24 170.1 140.08 171.81 136.37 254.1 182.86\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.771;--uy:0.637;--r0:77.3px;--i:45;--ho:0;--sh:8.2px;--tr:-8.2px;--s:1;--a:39.56deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"243.69 197.51 241 200.58 167.19 145.93 169.35 142.46 243.69 197.51\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.682;--uy:0.731;--r0:77.9px;--i:44;--ho:0;--sh:9.9px;--tr:-9.9px;--s:1;--a:46.99deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"231.66 210.66 228.61 213.38 163.5 151.5 166.06 148.32 231.66 210.66\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.584;--uy:0.812;--r0:78.5px;--i:43;--ho:0;--sh:11.7px;--tr:-11.7px;--s:1;--a:54.28deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"218.21 222.15 214.86 224.48 159.06 156.67 161.99 153.82 218.21 222.15\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.476;--uy:0.879;--r0:79.2px;--i:42;--ho:0;--sh:13.5px;--tr:-13.5px;--s:1;--a:61.56deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"203.54 231.85 199.93 233.75 153.94 161.31 157.2 158.85 203.54 231.85\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.362;--uy:0.932;--r0:79.9px;--i:41;--ho:0;--sh:15.4px;--tr:-15.4px;--s:1;--a:68.77deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"187.88 239.63 184.06 241.06 148.2 165.34 151.73 163.29 187.88 239.63\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.244;--uy:0.970;--r0:80.6px;--i:40;--ho:0;--sh:17.2px;--tr:-17.2px;--s:1;--a:75.88deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"171.48 245.38 167.51 246.33 141.91 168.66 145.67 167.07 171.48 245.38\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.123;--uy:0.992;--r0:81.3px;--i:39;--ho:0;--sh:19.1px;--tr:-19.1px;--s:1;--a:82.93deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"154.6 249.02 150.54 249.48 135.14 171.21 139.07 170.1 154.6 249.02\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.001;--uy:1.000;--r0:82.0px;--i:38;--ho:0;--sh:21.0px;--tr:-21.0px;--s:1;--a:89.94deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"137.56 250.54 133.47 250.49 127.95 172.93 131.98 172.31 137.56 250.54\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.120;--uy:0.993;--r0:82.7px;--i:37;--ho:0;--sh:22.8px;--tr:-22.8px;--s:1;--a:96.89deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"120.65 249.95 116.6 249.41 120.4 173.76 124.49 173.63 120.65 249.95\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.238;--uy:0.971;--r0:83.4px;--i:36;--ho:0;--sh:24.7px;--tr:-24.7px;--s:1;--a:103.77deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"103.99 247.33 100.04 246.3 112.75 173.66 116.82 174.04 103.99 247.33\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.352;--uy:0.936;--r0:84.1px;--i:35;--ho:0;--sh:26.5px;--tr:-26.5px;--s:1;--a:110.61deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"87.87 242.69 84.08 241.18 105.08 172.6 109.08 173.47 87.87 242.69\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.461;--uy:0.888;--r0:84.7px;--i:34;--ho:0;--sh:28.2px;--tr:-28.2px;--s:1;--a:117.44deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"72.57 236.14 68.99 234.17 97.5 170.55 101.35 171.91 72.57 236.14\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.562;--uy:0.827;--r0:85.2px;--i:33;--ho:0;--sh:29.9px;--tr:-29.9px;--s:1;--a:124.20deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"58.31 227.82 55.01 225.42 90.1 167.52 93.75 169.34 58.31 227.82\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.654;--uy:0.756;--r0:85.7px;--i:32;--ho:0;--sh:31.5px;--tr:-31.5px;--s:1;--a:130.86deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"45.31 217.88 42.33 215.1 83.01 163.52 86.41 165.78 45.31 217.88\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.738;--uy:0.675;--r0:86.1px;--i:31;--ho:0;--sh:33.0px;--tr:-33.0px;--s:1;--a:137.55deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"33.73 206.53 31.11 203.4 76.36 158.59 79.46 161.25 33.73 206.53\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.811;--uy:0.585;--r0:86.5px;--i:30;--ho:0;--sh:34.5px;--tr:-34.5px;--s:1;--a:144.20deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"23.71 193.94 21.49 190.51 70.28 152.8 73.03 155.81 23.71 193.94\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.873;--uy:0.488;--r0:86.8px;--i:29;--ho:0;--sh:35.8px;--tr:-35.8px;--s:1;--a:150.80deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"15.36 180.31 13.58 176.63 64.89 146.21 67.26 149.54 15.36 180.31\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.923;--uy:0.384;--r0:87.0px;--i:28;--ho:0;--sh:37.1px;--tr:-37.1px;--s:1;--a:157.41deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"8.8 165.85 7.48 161.98 60.31 138.92 62.25 142.51 8.8 165.85\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.961;--uy:0.276;--r0:87.1px;--i:27;--ho:0;--sh:38.3px;--tr:-38.3px;--s:1;--a:163.98deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"4.11 150.79 3.28 146.79 56.63 131.01 58.11 134.82 4.11 150.79\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.986;--uy:0.164;--r0:87.2px;--i:26;--ho:0;--sh:39.4px;--tr:-39.4px;--s:1;--a:170.56deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"1.35 135.39 1.02 131.32 53.93 122.58 54.92 126.55 1.35 135.39\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.999;--uy:0.050;--r0:87.1px;--i:25;--ho:0;--sh:40.3px;--tr:-40.3px;--s:1;--a:177.13deg;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\".52 119.92 .69 115.84 52.26 113.73 52.76 117.78 .52 119.92\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.998;--uy:-0.065;--r0:87.0px;--i:24;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"1.58 104.61 2.24 100.58 51.69 104.58 51.69 108.66 1.58 104.61\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.984;--uy:-0.180;--r0:86.8px;--i:23;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"4.49 89.63 5.64 85.71 52.25 95.35 51.75 99.4 4.49 89.63\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.956;--uy:-0.292;--r0:86.5px;--i:22;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"9.19 75.22 10.82 71.47 53.97 86.16 52.98 90.12 9.19 75.22\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.916;--uy:-0.400;--r0:86.2px;--i:21;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"15.59 61.62 17.67 58.11 56.87 77.14 55.39 80.95 15.59 61.62\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.864;--uy:-0.504;--r0:85.7px;--i:20;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"23.56 49.04 26.05 45.81 60.92 68.43 58.99 72.02 23.56 49.04\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.799;--uy:-0.601;--r0:85.2px;--i:19;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"32.92 37.65 35.8 34.74 66.09 60.17 63.73 63.5 32.92 37.65\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.723;--uy:-0.691;--r0:84.7px;--i:18;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"43.53 27.58 46.73 25.05 72.32 52.51 69.57 55.53 43.53 27.58\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.636;--uy:-0.772;--r0:84.1px;--i:17;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"55.18 18.96 58.67 16.84 79.53 45.6 76.44 48.26 55.18 18.96\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.540;--uy:-0.842;--r0:83.4px;--i:16;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"67.71 11.89 71.43 10.21 87.63 39.56 84.23 41.82 67.71 11.89\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.435;--uy:-0.901;--r0:82.8px;--i:15;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"80.91 6.46 84.81 5.26 96.52 34.51 92.86 36.33 80.91 6.46\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.323;--uy:-0.946;--r0:82.0px;--i:14;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"94.56 2.75 98.59 2.04 106.07 30.57 102.22 31.92 94.56 2.75\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.205;--uy:-0.979;--r0:81.3px;--i:13;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"108.45 .77 112.53 .57 116.17 27.81 112.18 28.68 108.45 .77\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:-0.088;--uy:-0.996;--r0:80.6px;--i:12;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><path d=\"M122.27.54s1.02.07,2.04.14c.25.02.51.03.75.05h.18s.09.02.09.02c.04,0,.34,0,.34,0,.11,0,.21.02.31.03.38.03.64.06.64.06l-.12,25.47s-.25.02-.64.05c-.1,0-.2.02-.31.02.51,0,.14,0,.25,0-.08,0-.16.02-.16.02l-.18.02c-.24.02-.49.05-.75.07-1.02.1-2.03.2-2.03.2l-.4-26.14Z\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></path></g><g style=\"opacity:var(--n-orig, 1);--ux:0.042;--uy:-0.999;--r0:79.9px;--i:11;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"136.02 1.98 140.03 2.76 137.43 26.08 133.34 25.96 136.02 1.98\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.166;--uy:-0.986;--r0:79.2px;--i:10;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"149.32 5.06 153.21 6.33 148.22 27.2 144.18 26.58 149.32 5.06\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.290;--uy:-0.957;--r0:78.5px;--i:9;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"162.03 9.73 165.72 11.48 158.9 29.68 154.97 28.56 162.03 9.73\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.409;--uy:-0.912;--r0:77.9px;--i:8;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"173.94 15.89 177.39 18.08 169.3 33.51 165.54 31.92 173.94 15.89\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.523;--uy:-0.852;--r0:77.3px;--i:7;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"184.89 23.4 188.05 25.99 179.27 38.67 175.73 36.62 184.89 23.4\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.629;--uy:-0.777;--r0:76.8px;--i:6;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"194.74 32.12 197.55 35.08 188.63 45.08 185.37 42.62 194.74 32.12\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.725;--uy:-0.689;--r0:76.4px;--i:5;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"203.36 41.88 205.79 45.16 197.22 52.67 194.28 49.83 203.36 41.88\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.809;--uy:-0.588;--r0:76.0px;--i:4;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"210.64 52.53 212.65 56.08 204.89 61.36 202.32 58.18 210.64 52.53\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.879;--uy:-0.476;--r0:75.7px;--i:3;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"216.5 63.88 218.06 67.66 211.5 71.02 209.34 67.55 216.5 63.88\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.934;--uy:-0.356;--r0:75.5px;--i:2;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"220.87 75.76 221.95 79.7 216.91 81.54 215.2 77.83 220.87 75.76\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.973;--uy:-0.230;--r0:75.4px;--i:1;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"223.7 87.97 224.29 92.01 221.02 92.76 219.78 88.87 223.7 87.97\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-orig, 1);--ux:0.995;--uy:-0.099;--r0:75.4px;--i:0;--ho:0;--sh:0px;transform-box:fill-box;transform-origin:center;animation:var(--n-in, none) var(--n-dur, 1.4s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.035s) var(--n-iter, 1) both;\"><polygon points=\"224.99 100.32 225.07 104.4 223.73 104.54 222.98 100.53 224.99 100.32\" style=\"transform-box:fill-box;transform-origin:center;animation:var(--n-pulse, none) 2.6s ease-in-out calc(var(--t0, .9s) + 3s + var(--i) * 0.11s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:0;transform-box:view-box;transform-origin:132.66px 71.72px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"134.11 71.72 134.11 -30.88 131.21 -30.88 131.21 71.72\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:1;transform-box:view-box;transform-origin:137.46px 72.01px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"138.90 72.19 146.31 11.13 143.43 10.78 136.01 71.83\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:2;transform-box:view-box;transform-origin:142.18px 72.88px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"143.60 73.22 168.15 -26.39 165.33 -27.09 140.77 72.53\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:3;transform-box:view-box;transform-origin:146.77px 74.31px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"148.13 74.82 169.94 17.32 167.22 16.29 145.41 73.79\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:4;transform-box:view-box;transform-origin:151.16px 76.28px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"152.44 76.95 200.12 -13.89 197.55 -15.24 149.87 75.60\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:5;transform-box:view-box;transform-origin:155.27px 78.77px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"156.47 79.59 191.40 28.98 189.01 27.33 154.07 77.94\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:6;transform-box:view-box;transform-origin:159.05px 81.73px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"160.14 82.69 228.18 5.90 226.00 3.97 157.96 80.76\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:7;transform-box:view-box;transform-origin:162.45px 85.13px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"163.42 86.22 209.45 45.43 207.52 43.26 161.49 84.04\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:8;transform-box:view-box;transform-origin:165.41px 88.91px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"166.24 90.11 250.68 31.82 249.03 29.43 164.59 87.71\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:9;transform-box:view-box;transform-origin:167.90px 93.02px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"168.58 94.31 223.03 65.73 221.68 63.16 167.23 91.74\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:10;transform-box:view-box;transform-origin:169.87px 97.41px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"170.39 98.77 266.32 62.38 265.29 59.66 169.36 96.05\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:11;transform-box:view-box;transform-origin:171.30px 102.00px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"171.65 103.41 231.36 88.69 230.67 85.87 170.96 100.58\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:12;transform-box:view-box;transform-origin:172.17px 106.72px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"172.35 108.17 274.20 95.80 273.85 92.91 171.99 105.28\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:13;transform-box:view-box;transform-origin:172.46px 111.52px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"172.46 112.97 233.96 112.97 233.96 110.07 172.46 110.07\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:14;transform-box:view-box;transform-origin:172.17px 116.32px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"171.99 117.76 273.85 130.13 274.20 127.24 172.35 114.87\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:15;transform-box:view-box;transform-origin:171.30px 121.04px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"170.96 122.46 230.67 137.17 231.36 134.35 171.65 119.63\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:16;transform-box:view-box;transform-origin:169.87px 125.63px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"169.36 126.99 265.29 163.38 266.32 160.66 170.39 124.27\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:17;transform-box:view-box;transform-origin:167.90px 130.02px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"167.23 131.30 221.68 159.88 223.03 157.31 168.58 128.73\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:18;transform-box:view-box;transform-origin:165.41px 134.13px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"164.59 135.33 249.03 193.61 250.68 191.22 166.24 132.93\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:19;transform-box:view-box;transform-origin:162.45px 137.91px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"161.49 139.00 207.52 179.78 209.45 177.61 163.42 136.82\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:20;transform-box:view-box;transform-origin:159.05px 141.31px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"157.96 142.28 226.00 219.07 228.18 217.14 160.14 140.35\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:21;transform-box:view-box;transform-origin:155.27px 144.27px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"154.07 145.10 189.01 195.71 191.40 194.06 156.47 143.45\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:22;transform-box:view-box;transform-origin:151.16px 146.76px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"149.87 147.44 197.55 238.28 200.12 236.93 152.44 146.09\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:23;transform-box:view-box;transform-origin:146.77px 148.73px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"145.41 149.25 167.22 206.75 169.94 205.72 148.13 148.22\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:24;transform-box:view-box;transform-origin:142.18px 150.16px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"140.77 150.51 165.33 250.13 168.15 249.43 143.60 149.82\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:25;transform-box:view-box;transform-origin:137.46px 151.03px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"136.01 151.21 143.43 212.26 146.31 211.91 138.90 150.85\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:26;transform-box:view-box;transform-origin:132.66px 151.32px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"131.21 151.32 131.21 253.92 134.11 253.92 134.11 151.32\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:27;transform-box:view-box;transform-origin:127.86px 151.03px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"126.42 150.85 119.01 211.91 121.89 212.26 129.31 151.21\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:28;transform-box:view-box;transform-origin:123.14px 150.16px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"121.72 149.82 97.17 249.43 99.99 250.13 124.55 150.51\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:29;transform-box:view-box;transform-origin:118.55px 148.73px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"117.19 148.22 95.38 205.72 98.10 206.75 119.91 149.25\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:30;transform-box:view-box;transform-origin:114.16px 146.76px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"112.88 146.09 65.20 236.93 67.77 238.28 115.45 147.44\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:31;transform-box:view-box;transform-origin:110.05px 144.27px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"108.85 143.45 73.92 194.06 76.31 195.71 111.25 145.10\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:32;transform-box:view-box;transform-origin:106.27px 141.31px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"105.18 140.35 37.14 217.14 39.32 219.07 107.36 142.28\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:33;transform-box:view-box;transform-origin:102.87px 137.91px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"101.90 136.82 55.87 177.61 57.80 179.78 103.83 139.00\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:34;transform-box:view-box;transform-origin:99.91px 134.13px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"99.08 132.93 14.64 191.22 16.29 193.61 100.73 135.33\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:35;transform-box:view-box;transform-origin:97.42px 130.02px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"96.74 128.73 42.29 157.31 43.64 159.88 98.09 131.30\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:36;transform-box:view-box;transform-origin:95.45px 125.63px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"94.93 124.27 -1.00 160.66 0.03 163.38 95.96 126.99\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:37;transform-box:view-box;transform-origin:94.02px 121.04px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"93.67 119.63 33.96 134.35 34.65 137.17 94.36 122.46\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:38;transform-box:view-box;transform-origin:93.15px 116.32px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"92.97 114.87 -8.88 127.24 -8.53 130.13 93.33 117.76\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:39;transform-box:view-box;transform-origin:92.86px 111.52px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"92.86 110.07 31.36 110.07 31.36 112.97 92.86 112.97\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:40;transform-box:view-box;transform-origin:93.15px 106.72px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"93.33 105.28 -8.53 92.91 -8.88 95.80 92.97 108.17\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:41;transform-box:view-box;transform-origin:94.02px 102.00px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"94.36 100.58 34.65 85.87 33.96 88.69 93.67 103.41\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:42;transform-box:view-box;transform-origin:95.45px 97.41px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"95.96 96.05 0.03 59.66 -1.00 62.38 94.93 98.77\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:43;transform-box:view-box;transform-origin:97.42px 93.02px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"98.09 91.74 43.64 63.16 42.29 65.73 96.74 94.31\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:44;transform-box:view-box;transform-origin:99.91px 88.91px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"100.73 87.71 16.29 29.43 14.64 31.82 99.08 90.11\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:45;transform-box:view-box;transform-origin:102.87px 85.13px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"103.83 84.04 57.80 43.26 55.87 45.43 101.90 86.22\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:46;transform-box:view-box;transform-origin:106.27px 81.73px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"107.36 80.76 39.32 3.97 37.14 5.90 105.18 82.69\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:47;transform-box:view-box;transform-origin:110.05px 78.77px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"111.25 77.94 76.31 27.33 73.92 28.98 108.85 79.59\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:48;transform-box:view-box;transform-origin:114.16px 76.28px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"115.45 75.60 67.77 -15.24 65.20 -13.89 112.88 76.95\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:49;transform-box:view-box;transform-origin:118.55px 74.31px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"119.91 73.79 98.10 16.29 95.38 17.32 117.19 74.82\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:50;transform-box:view-box;transform-origin:123.14px 72.88px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"124.55 72.53 99.99 -27.09 97.17 -26.39 121.72 73.22\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"opacity:var(--n-ring, 0);--k:51;transform-box:view-box;transform-origin:127.86px 72.01px;animation:var(--n-fill, none) var(--n-dur, 10s) ease-in-out calc(var(--t0, .9s) + var(--ring-base, 1s) + var(--k) * var(--ring-st, 0.012s)) var(--n-iter, 1) both;\"><polygon points=\"129.31 71.83 121.89 10.78 119.01 11.13 126.42 72.19\" style=\"fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g></svg></div></div></div>",
    /* 04_Business_CLOUD (Business CLOUD) */
    "RayBurst": "<div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation:rbDrift var(--drift, 0s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation:var(--rb-sway, none) var(--sway, 14s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(calc(var(--rx, 0deg) + var(--tx, 5deg))) rotateY(calc(var(--ry, 0deg) + var(--ty, 4deg)));\"><div style=\"position:absolute;inset:0;animation:rbSpin var(--spin, 110s) linear infinite;animation-direction:var(--dir, normal);\"><svg viewBox=\"0 0 177.47 177.22\" style=\"position:absolute;left:10%;top:10%;width:80%;height:80%;overflow:visible;\"><g style=\"--ux:0.000;--uy:-1.000;--i:0;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.74 88.41 96.68 .5 80.79 .5 88.74 88.41\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.342;--uy:-0.940;--i:1;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.81 88.42 126.34 8.53 111.41 3.1 88.81 88.42\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.643;--uy:-0.766;--i:2;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.86 88.46 151.46 26.22 139.29 16.01 88.86 88.46\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.866;--uy:-0.500;--i:3;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.91 88.51 169.01 51.44 161.07 37.67 88.91 88.51\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.985;--uy:-0.174;--i:4;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.93 88.57 176.89 81.13 174.13 65.48 88.93 88.57\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.985;--uy:0.174;--i:5;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.93 88.64 174.13 111.73 176.89 96.08 88.93 88.64\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.866;--uy:0.500;--i:6;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.91 88.71 161.07 139.54 169.01 125.78 88.91 88.71\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.643;--uy:0.766;--i:7;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.86 88.76 139.29 161.21 151.46 151 88.86 88.76\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.342;--uy:0.940;--i:8;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.81 88.79 111.41 174.12 126.34 168.69 88.81 88.79\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:0.000;--uy:1.000;--i:9;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.74 88.81 80.79 176.72 96.68 176.72 88.74 88.81\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:-0.342;--uy:0.940;--i:10;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.67 88.79 51.14 168.69 66.07 174.12 88.67 88.79\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:-0.643;--uy:0.766;--i:11;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.61 88.76 26.02 151 38.19 161.21 88.61 88.76\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:-0.866;--uy:0.500;--i:12;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.57 88.71 8.46 125.78 16.41 139.54 88.57 88.71\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:-0.985;--uy:0.174;--i:13;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.54 88.64 .59 96.08 3.35 111.73 88.54 88.64\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:-0.985;--uy:-0.174;--i:14;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.54 88.57 3.35 65.48 .59 81.13 88.54 88.57\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:-0.866;--uy:-0.500;--i:15;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.57 88.51 16.41 37.67 8.46 51.44 88.57 88.51\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:-0.643;--uy:-0.766;--i:16;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.61 88.46 38.19 16.01 26.02 26.22 88.61 88.46\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g><g style=\"--ux:-0.342;--uy:-0.940;--i:17;transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-in, none) var(--tri-dur, 1.5s) cubic-bezier(.16,1,.3,1) calc(var(--t0, .9s) + var(--i) * 0.075s) var(--tri-iter, 1) both;\"><polygon points=\"88.67 88.42 66.07 3.1 51.14 8.53 88.67 88.42\" style=\"transform-box:view-box;transform-origin:88.74px 88.61px;animation:var(--tri-br, none) 3.8s ease-in-out calc(var(--t0, .9s) + 2.6s + var(--i) * 0.21s) infinite alternate;fill:var(--tri-fill, none);stroke:var(--tri-stroke, currentColor);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\"></polygon></g></svg></div></div></div></div>",
    /* 05_Business_MANAGED-SERVICE (Business MANAGED SERVICE) */
    "StepStack": "<div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation:ssDrift var(--drift, 0s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(calc(var(--rx, 0deg) + 5deg)) rotateY(calc(var(--ry, 0deg) + 4deg));\"><div style=\"position:absolute;inset:0;animation:ssSpin var(--spin, 110s) linear infinite;animation-direction:var(--dir, normal);\"><svg viewBox=\"0 0 173.33 127.4\" style=\"position:absolute;left:13.72%;top:23.33%;width:72.56%;height:53.34%;overflow:visible;\"><g><g><g style=\"--sx:-46px;--sy:34px;--sr:-18deg;--ss:.58;--fx:5px;--fy:-4px;transform-box:fill-box;transform-origin:center;animation:var(--ss-g, none) var(--ss-dur, 10s) ease-in-out calc(var(--t0, .9s) + 0 * 0.22s) infinite both, var(--ss-f, none) 1.4s ease calc(var(--t0, .9s) + 0 * 0.12s) both;\"><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M.5,104.06h49.83v-49.83H.5v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M6.21,109.77h49.83v-49.83H6.21v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M11.92,115.48h49.83v-49.83H11.92v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M17.63,121.19h49.83v-49.83H17.63v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M23.34,126.9h49.83v-49.83H23.34v49.83Z\"></path><line style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" x1=\"73.17\" y1=\"126.9\" x2=\".5\" y2=\"54.23\"></line></g><g style=\"--sx:4px;--sy:-50px;--sr:14deg;--ss:1.22;--fx:-4px;--fy:5px;transform-box:fill-box;transform-origin:center;animation:var(--ss-g, none) var(--ss-dur, 10s) ease-in-out calc(var(--t0, .9s) + 1 * 0.22s) infinite both, var(--ss-f, none) 1.4s ease calc(var(--t0, .9s) + 1 * 0.12s) both;\"><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M50.33,76.92h49.83V27.09h-49.83v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M56.04,82.63h49.83v-49.83h-49.83v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M61.75,88.34h49.83v-49.83h-49.83v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M67.46,94.05h49.83v-49.83h-49.83v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M73.17,99.76h49.83v-49.83h-49.83v49.83Z\"></path><line style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" x1=\"123\" y1=\"99.76\" x2=\"50.33\" y2=\"27.09\"></line></g><g style=\"--sx:50px;--sy:30px;--sr:-10deg;--ss:.8;--fx:4px;--fy:4px;transform-box:fill-box;transform-origin:center;animation:var(--ss-g, none) var(--ss-dur, 10s) ease-in-out calc(var(--t0, .9s) + 2 * 0.22s) infinite both, var(--ss-f, none) 1.4s ease calc(var(--t0, .9s) + 2 * 0.12s) both;\"><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M100.16,50.33h49.83V.5h-49.83v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M105.87,56.04h49.83V6.21h-49.83v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M111.58,61.75h49.83V11.92h-49.83v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M117.29,67.46h49.83V17.63h-49.83v49.83Z\"></path><path style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" d=\"M123,73.17h49.83V23.34h-49.83v49.83Z\"></path><line style=\"fill:none;stroke:currentColor;stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-linejoin:miter;stroke-miterlimit:10;\" x1=\"172.83\" y1=\"73.17\" x2=\"100.16\" y2=\".5\"></line></g></g></g></svg></div></div></div>",
    /* 06_Industry (Industry) */
    "SpiralForm": "<div style=\"position:absolute;inset:0;animation:formBreath var(--drift, 15s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;animation:formSpin var(--spin, 120s) linear infinite;animation-direction:var(--dir, normal);\"><svg viewBox=\"0 0 517 503.45\" preserveAspectRatio=\"xMidYMid meet\" style=\"position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;fill:url(#__GID__);stroke:url(#__GID__);stroke-width:max(0px, calc((var(--lw-scale, 1) - 1) * 1px));vector-effect:non-scaling-stroke;\"><defs><radialGradient id=\"__GID__\" gradientUnits=\"userSpaceOnUse\" cx=\"258.50\" cy=\"251.72\" r=\"375\"><stop offset=\"0\" style=\"stop-color:var(--c-dark, #999999);\"></stop><stop offset=\"1\" style=\"stop-color:var(--c-light, #f0f0f0);\"></stop></radialGradient></defs><path d=\"M515.15,372.2c-.09-.1-.16-.21-.21-.34l-71.31-185L372.32,1.85c-.21-.55.07-1.17.61-1.38.55-.21,1.16.07,1.37.61l71.31,185,71.31,185c.21.55-.06,1.16-.61,1.38-.42.16-.88.04-1.16-.27Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.01.48c.55-.17,1.13.14,1.3.68l57.78,185.25,57.78,185.25c.14.45-.05.92-.42,1.15-.09.06-.18.1-.29.13-.41.12-.83-.03-1.08-.35-.08-.09-.14-.22-.18-.34l-57.79-185.22L372.33,1.78c-.17-.55.13-1.13.68-1.3Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.08.48c.54-.13,1.09.21,1.22.75l44.25,185.5,44.25,185.5c.1.46-.13.9-.51,1.09-.09.05-.19.08-.29.1-.4.08-.79-.1-1-.42-.07-.08-.11-.23-.15-.34l-44.27-185.44L372.33,1.71c-.13-.54.2-1.1.75-1.23Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.15.49c.54-.1,1.06.28,1.15.82l30.71,185.75,30.71,185.75c.06.46-.2.88-.6,1.03-.09.03-.19.05-.29.06-.39.03-.75-.17-.92-.5-.07-.07-.08-.24-.12-.34l-30.75-185.66L372.33,1.64c-.09-.54.27-1.06.82-1.16Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.22.49c.54-.06,1.02.34,1.08.88l17.18,185.99,17.18,185.99c.03.47-.28.87-.69.97-.1.02-.19.03-.29.03-.38,0-.71-.23-.83-.58-.06-.06-.05-.25-.09-.34l-17.24-185.88L372.34,1.57c-.06-.54.34-1.03.88-1.08Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.29.49c.54-.02.99.41,1,.95l3.65,186.24,3.65,186.24c0,.48-.36.85-.78.91-.1.01-.2.01-.3,0-.36-.05-.67-.3-.75-.65-.05-.06-.03-.27-.06-.34l-3.72-186.1-3.65-186.24c-.02-.54.41-.99.95-1.01Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.36.5c.53.02.96.48.93,1.02l-9.88,186.49-9.88,186.49c-.04.49-.43.84-.87.85-.1,0-.2-.01-.3-.04-.35-.09-.62-.37-.67-.73-.04-.05,0-.28-.02-.34l9.8-186.32L372.34,1.43c.02-.54.48-.96,1.02-.94Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.43.5c.53.06.92.55.86,1.08l-23.42,186.74-23.42,186.74c-.08.49-.51.82-.97.79-.11,0-.21-.03-.3-.07-.34-.13-.58-.44-.59-.8-.04-.04.03-.29,0-.34l23.32-186.54L372.34,1.36c.06-.54.55-.92,1.09-.86Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.5.5c.53.1.89.62.79,1.15l-36.95,186.98-36.95,186.98c-.11.5-.59.81-1.06.73-.11-.02-.21-.05-.3-.1-.33-.16-.54-.51-.51-.88-.03-.03.06-.3.04-.34l36.84-186.76L372.35,1.29c.1-.54.62-.89,1.15-.79Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.57.51c.53.14.85.69.71,1.22l-50.48,187.23-50.48,187.23c-.15.51-.66.79-1.15.67-.11-.03-.21-.08-.31-.13-.32-.2-.5-.58-.42-.96-.02-.02.08-.31.07-.34l50.36-186.97L372.35,1.22c.14-.53.69-.85,1.22-.71Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.64.51c.53.17.82.75.64,1.29l-64.01,187.48-64.01,187.48c-.18.51-.74.78-1.24.61-.12-.04-.22-.1-.31-.17-.31-.24-.46-.64-.34-1.03-.01-.02.11-.32.1-.34l63.88-187.19L372.35,1.15c.18-.53.75-.82,1.29-.64Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M373.71.51c.52.21.78.82.57,1.35l-77.54,187.72-77.54,187.72c-.22.52-.82.76-1.33.55-.12-.05-.22-.12-.31-.2-.3-.27-.42-.71-.26-1.11,0,0,.14-.33.13-.34l77.39-187.41L372.36,1.08c.22-.53.82-.78,1.35-.57Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M190.38,378.14c-.29-.31-.37-.78-.18-1.19l91.08-187.97L372.36,1.01c.26-.53.89-.75,1.42-.49.52.25.75.89.49,1.42l-91.08,187.97-91.08,187.97c-.26.53-.89.75-1.42.49-.12-.06-.23-.14-.32-.23Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M190.38,378.14c-.17-.18-.28-.43-.28-.7-.01-.59.46-1.07,1.04-1.08l162.39-2.97,162.39-2.97c.59-.01,1.07.46,1.08,1.04.01.59-.46,1.07-1.04,1.08l-162.39,2.97-162.39,2.97c-.31,0-.6-.12-.8-.34Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M505.06,340.55c.01.54-.42.98-.96.99.03.01-97.64,1.83-97.64,1.87,0,.01-34.24.65-34.24.66,0,0-16.94.32-16.94.32s-16.32.31-16.32.31c-.02.02-66.76,1.24-66.78,1.24s-65.87,1.19-65.89,1.18c-.29,0-.55-.11-.73-.31-.16-.17-.26-.4-.26-.65,0-.54.42-.98.96-.99-.02-.02,83.73-1.57,83.73-1.59,0-.02,65.11-1.22,65.12-1.24,0,0,20.71-.39,20.71-.39,0,0,42.8-.79,42.81-.8.01,0,44.78-.82,44.8-.82.01,0,40.63-.74,40.64-.73.54,0,.98.42.99.96Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M493.13,309.64c0,.49-.38.89-.87.9.06.03-88.71,1.72-88.71,1.79,0,.03-31.13.62-31.13.64,0,.01-15.41.3-15.41.31s-14.84.29-14.85.3c-.03.03-60.73,1.16-60.78,1.15s-59.93,1.07-59.96,1.04c-.26,0-.5-.11-.67-.28-.14-.15-.23-.36-.24-.59,0-.49.38-.89.87-.9-.03-.03,76.09-1.47,76.1-1.52,0-.04,59.2-1.15,59.22-1.18,0,0,18.83-.36,18.84-.37.02-.02,38.93-.74,38.95-.75.02,0,40.74-.75,40.76-.75.02,0,36.96-.67,36.98-.66.49,0,.89.38.9.87Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M481.19,278.72c0,.44-.34.81-.78.81.09.04-79.77,1.61-79.78,1.71,0,.04-28.02.58-28.03.62,0,.02-13.87.28-13.88.3s-13.37.27-13.38.28c-.05.05-54.7,1.07-54.78,1.07s-53.99.96-54.04.9c-.24,0-.45-.1-.6-.26-.13-.14-.21-.33-.21-.53,0-.44.34-.81.78-.81-.05-.05,68.45-1.37,68.46-1.44,0-.05,53.28-1.08,53.31-1.12,0-.01,16.96-.34,16.97-.35.03-.02,35.06-.68,35.09-.69.03,0,36.69-.69,36.73-.68.03,0,33.29-.6,33.32-.59.44,0,.81.34.82.78Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M469.25,247.81c0,.39-.3.72-.69.72.12.06-70.84,1.49-70.85,1.63,0,.05-24.91.55-24.93.59-.01.02-12.34.27-12.35.29s-11.89.25-11.91.27c-.07.06-48.68.98-48.78.98s-48.05.84-48.12.77c-.21,0-.4-.09-.53-.23-.11-.12-.19-.29-.19-.47,0-.39.3-.72.69-.73-.06-.07,60.82-1.27,60.82-1.36,0-.07,47.37-1.01,47.41-1.06.01-.02,15.08-.31,15.1-.32.03-.03,31.19-.62,31.23-.64.04-.01,32.65-.62,32.7-.62.04,0,29.62-.53,29.66-.51.39,0,.72.31.73.7Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M457.32,216.9c0,.34-.26.63-.6.64.15.07-61.91,1.38-61.92,1.55,0,.06-21.8.52-21.82.57-.01.03-10.81.25-10.82.27s-10.42.23-10.44.25c-.08.08-42.65.9-42.77.89s-42.11.72-42.2.63c-.18,0-.35-.08-.47-.2-.1-.11-.16-.25-.17-.41,0-.34.26-.63.61-.64-.08-.09,53.18-1.18,53.19-1.28,0-.09,41.46-.93,41.51-1,.02-.02,13.21-.28,13.23-.3.04-.04,27.32-.56,27.37-.59.05-.02,28.6-.55,28.66-.55.05,0,25.95-.46,26-.44.34,0,.63.27.64.61Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M445.38,185.98c0,.29-.22.54-.51.55.18.09-52.98,1.27-52.98,1.47,0,.08-18.69.49-18.72.55-.02.03-9.27.23-9.29.26s-8.94.22-8.96.24c-.1.09-36.63.81-36.77.8s-36.17.6-36.27.5c-.16,0-.3-.07-.4-.17-.09-.09-.14-.22-.14-.35,0-.3.23-.54.52-.55-.09-.1,45.54-1.08,45.55-1.21,0-.11,35.55-.86,35.61-.94.02-.03,11.33-.26,11.36-.28.05-.05,23.45-.51,23.51-.54.07-.02,24.55-.48,24.63-.48.06,0,22.28-.38,22.34-.36.29,0,.54.23.55.52Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M433.44,155.07c0,.25-.18.45-.43.46.21.1-44.05,1.16-44.05,1.39,0,.09-15.58.45-15.61.53-.02.04-7.74.21-7.76.25s-7.46.2-7.49.22c-.12.11-30.6.72-30.77.71s-30.23.48-30.35.36c-.13,0-.25-.06-.34-.15-.07-.08-.12-.18-.12-.3,0-.25.19-.45.43-.46-.11-.12,37.91-.98,37.92-1.13,0-.13,29.64-.79,29.71-.89.02-.03,9.46-.23,9.49-.26.06-.05,19.57-.45,19.65-.48.08-.02,20.51-.41,20.59-.41.07,0,18.61-.31,18.68-.29.25,0,.45.19.46.44Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M421.51,124.16c0,.2-.14.36-.34.37.24.12-35.11,1.04-35.12,1.31,0,.1-12.48.42-12.51.5-.02.04-6.21.2-6.23.23s-5.99.18-6.02.21c-.13.12-24.58.64-24.77.63s-24.3.36-24.43.22c-.11,0-.2-.05-.27-.12-.06-.06-.1-.15-.1-.24,0-.2.15-.36.34-.37-.12-.14,30.27-.88,30.28-1.05,0-.15,23.72-.72,23.8-.83.03-.04,7.58-.21,7.62-.24.07-.06,15.7-.39,15.79-.43.09-.03,16.46-.34,16.56-.34.08,0,14.94-.24,15.02-.21.2,0,.36.15.37.35Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M409.57,93.24c0,.15-.11.27-.25.28.27.13-26.18.93-26.19,1.23,0,.11-9.37.39-9.4.48-.03.05-4.67.18-4.7.22s-4.51.16-4.55.2c-.15.14-18.55.55-18.77.54s-18.36.24-18.5.09c-.08,0-.15-.04-.21-.09-.04-.05-.07-.11-.07-.18,0-.15.11-.27.25-.28-.14-.16,22.63-.78,22.65-.98,0-.16,17.81-.64,17.9-.77.03-.04,5.71-.18,5.75-.22.08-.07,11.83-.33,11.93-.38.1-.03,12.41-.27,12.53-.27.09,0,11.27-.17,11.36-.14.15,0,.27.12.28.26Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M397.63,62.33c0,.1-.07.18-.16.19.3.15-17.25.82-17.26,1.15,0,.13-6.26.35-6.3.46-.03.05-3.14.16-3.17.21s-3.04.14-3.08.18c-.17.16-12.52.46-12.77.45s-12.42.12-12.58-.05c-.05,0-.1-.03-.14-.06-.03-.03-.05-.07-.05-.12,0-.1.07-.19.17-.19-.15-.17,15-.68,15.01-.9,0-.18,11.9-.57,12-.71.03-.04,3.83-.16,3.87-.19.08-.08,7.96-.28,8.07-.33.11-.03,8.37-.21,8.49-.2.1,0,7.6-.1,7.7-.06.1,0,.19.08.19.18Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M385.7,31.42c0,.05-.03.09-.07.1.33.16-8.32.7-8.33,1.07,0,.14-3.15.32-3.2.44-.03.06-1.61.14-1.64.19s-1.56.13-1.61.17c-.18.17-6.5.38-6.76.36s-6.48,0-6.66-.19c-.03,0-.05-.02-.07-.04-.02-.02-.03-.04-.03-.06,0-.05.03-.1.08-.1-.17-.19,7.36-.58,7.38-.82,0-.2,5.99-.5,6.1-.65.04-.05,1.96-.13,2-.17.09-.09,4.09-.22,4.21-.27.12-.04,4.32-.14,4.46-.13.11,0,3.93-.03,4.04.01.05,0,.1.04.1.09Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M372.53,2.2c-.2-.21-.29-.49-.27-.76,0-.29.13-.55.33-.74.1-.09.22-.16.35-.22.13-.04.28-.07.43-.06.13,0,.27.04.4.09.37.18.63.59.62,1,0,.15-.04.29-.09.42-.07.13-.15.24-.25.33-.2.19-.47.29-.76.27-.28-.01-.54-.12-.74-.33Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M.28,129.42c-.1-.11-.18-.23-.23-.38-.19-.56.11-1.16.66-1.35L373.16.06c.56-.19,1.16.11,1.35.66.19.56-.11,1.16-.66,1.35L1.41,129.71c-.41.14-.85.02-1.12-.28Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M15.92,149.8c-.2-.53.07-1.13.59-1.34L373.11.11c.53-.22,1.14.04,1.36.57s-.03,1.14-.57,1.36L17.3,150.39c-.4.17-.85.08-1.15-.22-.1-.1-.18-.23-.23-.37Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M31.78,170.56c-.21-.51.03-1.1.52-1.32L373.06.15c.51-.25,1.12-.03,1.36.47s.04,1.12-.47,1.36L33.19,171.07c-.38.2-.86.14-1.17-.15-.1-.1-.19-.22-.24-.35Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M47.64,191.32c-.22-.49-.01-1.07.45-1.31L373.01.2c.48-.27,1.09-.11,1.37.37s.11,1.09-.37,1.37L49.09,191.75c-.37.24-.86.2-1.2-.09-.11-.09-.19-.21-.25-.34Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M63.5,212.08c-.23-.47-.05-1.03.38-1.3L372.95.24c.46-.3,1.07-.18,1.37.28s.18,1.07-.28,1.37L64.98,212.43c-.36.27-.87.27-1.22-.02-.11-.09-.19-.2-.26-.33Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M79.36,232.83c-.24-.45-.09-1,.31-1.28L372.9.29c.43-.33,1.05-.25,1.38.18s.25,1.05-.18,1.38L80.87,233.11c-.35.3-.87.33-1.25.04-.11-.08-.2-.19-.26-.32Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M95.22,253.59c-.24-.43-.13-.97.24-1.27L372.85.33c.41-.36,1.03-.32,1.39.08s.32,1.03-.08,1.39L96.76,253.79c-.33.33-.88.39-1.27.11-.11-.08-.2-.19-.27-.31Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M111.08,274.35c-.25-.41-.17-.94.17-1.26L372.8.38c.38-.39,1-.39,1.39-.01.38.38.39,1,.01,1.39L112.66,274.47c-.32.37-.88.45-1.3.17-.11-.08-.21-.18-.28-.29Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M126.94,295.11c-.26-.39-.21-.91.1-1.24L372.75.42c.36-.42.98-.46,1.4-.11.41.35.46.98.11,1.4l-245.71,293.44c-.31.4-.88.51-1.32.23-.12-.07-.21-.17-.29-.28Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M142.8,315.86c-.27-.37-.25-.88.03-1.23L372.7.47c.33-.44.96-.53,1.4-.2.44.33.53.96.2,1.4l-229.87,314.17c-.29.43-.89.57-1.35.3-.12-.07-.22-.16-.29-.27Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M158.66,336.62c-.27-.35-.29-.84-.04-1.21L372.65.51c.31-.47.94-.61,1.41-.3.47.3.61.94.3,1.41l-214.03,334.89c-.28.46-.89.63-1.37.36-.12-.07-.22-.15-.3-.26Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M174.52,357.38c-.28-.33-.33-.81-.11-1.2L372.6.56c.28-.5.91-.68,1.42-.4.49.28.68.91.4,1.41l-198.18,355.62c-.27.5-.89.69-1.4.43-.12-.06-.22-.15-.31-.25Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M190.38,378.14c-.29-.31-.37-.78-.18-1.19L372.55.6c.26-.53.89-.75,1.42-.49.52.25.75.89.49,1.42l-182.34,376.35c-.26.53-.89.75-1.42.49-.12-.06-.23-.14-.32-.23Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M190.38,378.14s-.04-.05-.07-.08l-95.05-124.36L.22,129.35c-.36-.47-.27-1.13.2-1.49.47-.36,1.15-.26,1.49.2l95.05,124.36,95.05,124.36c.36.47.27,1.13-.2,1.49-.44.33-1.06.28-1.43-.12Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M31.45,117.22c.43-.33,1.06-.24,1.37.18,0,0,20.59,26.9,20.6,26.9.01,0,22.21,29.02,22.22,29.02.01,0,22.37,29.24,22.38,29.25.01,0,22.04,28.82,22.05,28.83s22.53,29.48,22.54,29.49c0,.01,21.57,28.24,21.57,28.25s22.3,29.2,22.29,29.21c0,.01,20.73,27.16,20.72,27.16.33.43.24,1.04-.18,1.37-.4.31-.97.25-1.31-.11-.02-.02-.04-.05-.06-.07-.02.02-43.58-56.94-43.6-56.94-.01,0-21.41-27.98-21.42-27.99-.01,0-22.22-29.06-22.23-29.07,0,0-22.04-28.83-22.04-28.84,0-.01-22.08-28.9-22.08-28.91,0-.02-43.02-56.35-43-56.36-.33-.43-.25-1.04.18-1.37Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M62.48,106.59c.39-.3.96-.22,1.24.16.02-.01,18.74,24.44,18.76,24.44.02,0,20.22,26.38,20.24,26.38.03,0,20.36,26.59,20.38,26.6.02,0,20.06,26.21,20.07,26.23s20.5,26.82,20.51,26.84c0,.02,19.62,25.69,19.61,25.72s20.27,26.57,20.26,26.59c0,.02,18.84,24.71,18.82,24.72.3.39.22.95-.17,1.25-.37.28-.88.23-1.19-.1-.02-.02-.04-.04-.05-.06-.03.03-39.66-51.74-39.71-51.74-.02,0-19.49-25.44-19.51-25.45-.02,0-20.22-26.43-20.24-26.45-.02-.02-20.05-26.23-20.06-26.25,0-.02-20.08-26.3-20.08-26.32,0-.05-39.1-51.27-39.06-51.3-.3-.39-.22-.95.17-1.25Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M93.51,95.96c.35-.27.87-.2,1.12.15.02-.02,16.88,21.98,16.91,21.97.04-.01,18.22,23.73,18.25,23.73.04,0,18.36,23.93,18.39,23.95.03.01,18.08,23.61,18.1,23.63s18.47,24.16,18.48,24.2c.01.03,17.66,23.15,17.66,23.18s18.24,23.94,18.22,23.98c-.01.03,16.94,22.26,16.92,22.28.27.35.2.85-.15,1.12-.33.25-.79.21-1.07-.09-.02-.02-.03-.04-.05-.06-.05.05-35.74-46.54-35.81-46.54-.03,0-17.57-22.9-17.6-22.91-.03-.01-18.23-23.8-18.25-23.83-.03-.03-18.07-23.63-18.08-23.66-.01-.03-18.07-23.69-18.08-23.73,0-.07-35.17-46.2-35.12-46.25-.27-.35-.2-.85.15-1.12Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M124.54,85.33c.31-.24.77-.18,1,.13.03-.03,15.03,19.52,15.07,19.51.05-.02,16.23,21.09,16.27,21.09.05,0,16.35,21.28,16.39,21.3.04.02,16.09,21,16.13,21.03s16.43,21.5,16.45,21.55c.02.04,15.71,20.61,15.7,20.65s16.21,21.31,16.19,21.36c-.02.04,15.04,19.81,15.01,19.84.24.31.18.76-.14,1-.29.22-.71.19-.95-.08-.02-.02-.03-.03-.04-.05-.07.06-31.83-41.34-31.92-41.34-.04,0-15.65-20.36-15.68-20.38-.05-.02-16.23-21.18-16.26-21.21-.03-.04-16.08-21.03-16.09-21.07-.02-.04-16.07-21.09-16.08-21.14,0-.09-31.25-41.12-31.18-41.19-.24-.31-.18-.76.14-1Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M155.57,74.7c.27-.21.68-.16.88.11.04-.04,13.18,17.06,13.23,17.05.06-.02,14.24,18.44,14.29,18.44.06,0,14.34,18.62,14.39,18.65.05.02,14.11,18.39,14.15,18.44s14.4,18.84,14.42,18.9c.02.05,13.75,18.07,13.75,18.12s14.18,18.69,14.15,18.74c-.02.05,13.15,17.37,13.11,17.4.21.27.15.66-.12.88-.26.2-.62.16-.84-.07-.01-.01-.03-.03-.04-.05-.09.08-27.91-36.13-28.03-36.14-.05,0-13.72-17.82-13.77-17.84-.06-.02-14.23-18.55-14.27-18.59-.04-.05-14.09-18.43-14.11-18.48-.02-.05-14.07-18.49-14.08-18.55,0-.11-27.33-36.05-27.24-36.13-.21-.27-.15-.67.12-.88Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M186.6,64.07c.24-.18.58-.14.75.09.05-.04,11.32,14.6,11.39,14.58.07-.02,12.24,15.79,12.31,15.8.08,0,12.33,15.97,12.39,16,.06.03,12.13,15.79,12.18,15.84s12.37,16.18,12.4,16.25c.02.06,11.8,15.53,11.79,15.59s12.15,16.06,12.11,16.12c-.02.06,11.25,14.92,11.21,14.96.18.24.13.57-.11.75-.22.17-.53.14-.72-.06-.01-.01-.02-.02-.03-.04-.1.09-23.99-30.93-24.13-30.94-.06,0-11.8-15.28-11.86-15.31-.07-.03-12.23-15.92-12.28-15.97-.05-.06-12.11-15.83-12.12-15.89-.03-.07-12.07-15.89-12.07-15.96,0-.14-23.41-30.98-23.3-31.07-.18-.24-.13-.57.11-.75Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M217.63,53.44c.2-.15.49-.11.63.08.06-.05,9.47,12.14,9.54,12.12.08-.03,10.25,13.15,10.32,13.15.09,0,10.32,13.31,10.39,13.35.07.03,10.15,13.18,10.2,13.24s10.34,13.52,10.37,13.6c.03.07,9.84,12.98,9.84,13.06s10.12,13.43,10.08,13.5c-.03.07,9.36,12.47,9.3,12.52.15.2.11.48-.09.63-.19.14-.45.12-.6-.04,0-.01-.02-.02-.03-.03-.12.11-20.07-25.73-20.24-25.74-.07,0-9.88-12.74-9.95-12.77-.08-.03-10.23-13.29-10.29-13.35-.06-.06-10.12-13.23-10.14-13.3-.03-.08-10.07-13.28-10.07-13.37,0-.16-19.48-25.9-19.36-26.02-.15-.2-.11-.48.09-.63Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M248.67,42.81c.16-.12.39-.09.51.06.06-.06,7.62,9.68,7.7,9.65.1-.03,8.26,10.5,8.34,10.51.1,0,8.31,10.65,8.4,10.7.08.04,8.17,10.57,8.23,10.64s8.3,10.87,8.34,10.95c.03.08,7.89,10.44,7.88,10.53s8.09,10.8,8.04,10.88c-.03.08,7.46,10.02,7.4,10.08.12.16.08.38-.07.51-.15.11-.36.1-.48-.03,0,0-.02-.02-.02-.03-.14.13-16.15-20.52-16.34-20.53-.09,0-7.96-10.2-8.04-10.23-.09-.04-8.23-10.66-8.3-10.73-.07-.07-8.13-10.63-8.16-10.71-.04-.09-8.07-10.68-8.07-10.78,0-.18-15.56-20.83-15.42-20.96-.12-.16-.08-.38.08-.51Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M279.7,32.18c.12-.09.29-.07.38.04.07-.07,5.76,7.22,5.86,7.19.11-.03,6.26,7.86,6.36,7.86.11,0,6.3,8,6.4,8.05.09.04,6.18,7.96,6.26,8.04s6.27,8.21,6.31,8.3c.04.09,5.93,7.9,5.93,7.99s6.06,8.17,6.01,8.26c-.03.09,5.57,7.57,5.5,7.64.09.12.06.29-.06.38-.11.09-.27.07-.37-.02,0,0-.01-.01-.02-.02-.16.14-12.23-15.32-12.45-15.33-.1,0-6.04-7.65-6.13-7.7-.1-.04-6.24-8.03-6.31-8.11-.08-.08-6.15-8.02-6.17-8.12-.04-.1-6.07-8.08-6.07-8.18,0-.2-11.64-15.75-11.48-15.9-.09-.12-.06-.29.06-.38Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M310.73,21.55c.08-.06.2-.05.26.02.08-.07,3.91,4.76,4.01,4.73.12-.04,4.27,5.21,4.38,5.22.13,0,4.3,5.34,4.4,5.4.1.05,4.2,5.36,4.28,5.44s4.24,5.55,4.28,5.66c.04.1,3.98,5.36,3.97,5.46s4.03,5.54,3.97,5.64c-.04.1,3.67,5.13,3.59,5.2.06.08.04.2-.04.26-.08.06-.18.05-.25-.01,0,0,0,0-.01-.01-.17.16-8.31-10.12-8.55-10.13-.11,0-4.12-5.11-4.22-5.16-.11-.05-4.24-5.41-4.32-5.49-.09-.09-4.16-5.42-4.19-5.53-.05-.11-4.07-5.48-4.07-5.59,0-.23-7.71-10.68-7.54-10.84-.06-.08-.04-.2.04-.26Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M341.76,10.92s.1-.03.14,0c.09-.08,2.06,2.3,2.17,2.26.13-.04,2.28,2.57,2.39,2.57.14,0,2.29,2.69,2.4,2.75.11.05,2.22,2.75,2.31,2.84s2.21,2.89,2.25,3.01c.04.11,2.02,2.81,2.02,2.93s2,2.91,1.94,3.02c-.04.11,1.77,2.68,1.69,2.76.03.04.01.1-.03.14-.04.03-.1.03-.13,0,0,0,0,0,0,0-.19.17-4.39-4.92-4.66-4.93-.12,0-2.2-2.57-2.31-2.63-.13-.05-2.24-2.78-2.33-2.87-.09-.1-2.17-2.82-2.21-2.94-.05-.12-2.07-2.87-2.07-3,0-.25-3.79-5.61-3.6-5.78-.03-.04-.01-.1.03-.14Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M372.73,1.79c-.1-.11-.18-.22-.22-.35-.06-.13-.07-.27-.07-.41.01-.28.14-.54.35-.74.1-.09.21-.18.34-.21.14-.05.28-.08.41-.07.15,0,.28.03.41.1.25.12.46.34.56.6.05.12.07.27.06.4,0,.13-.03.28-.1.41-.05.13-.13.24-.23.34-.21.2-.48.31-.77.28-.13,0-.28-.03-.39-.09-.14-.06-.24-.15-.34-.25Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.34,502.92c-.09-.1-.17-.22-.22-.35l-70.03-186.75L.07,129.07c-.21-.55.07-1.16.62-1.37.55-.21,1.16.07,1.37.62l70.03,186.75,70.03,186.75c.21.55-.07,1.16-.62,1.37-.42.16-.87.04-1.15-.27Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M24.55,158.79c.55-.17,1.12.17,1.27.72l58.15,171.2,56.76,167.52c-.03.06,1.29,3.78,1.22,3.76.03.09.05.19.05.29,0,.38-.25.76-.65.87s-.8-.06-1.03-.38c-.08-.09-.14-.2-.19-.32l-58.15-171.19L24.8,162.66s-.92-2.67-.87-2.68c-.16-.48.11-1.03.62-1.19Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M48.41,189.88c.54-.13,1.08.26,1.17.81l46.27,155.66,45.08,152.5c-.05.13,1,3.35.87,3.32.02.08.03.16.02.24-.03.32-.25.64-.61.71s-.74-.15-.92-.48c-.07-.07-.12-.19-.15-.29l-46.27-155.64-45.43-153.44c.04-.09-.72-2.37-.63-2.39-.11-.42.14-.9.61-1.01Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M72.27,220.98c.54-.09,1.03.36,1.08.91l34.38,140.12,33.4,137.48c-.08.19.7,2.92.51,2.87.01.06.01.13,0,.19-.05.26-.26.52-.57.55-.36.03-.68-.25-.8-.59-.06-.06-.09-.17-.12-.25l-34.4-140.08-33.69-138.26c.05-.13-.52-2.08-.39-2.1-.06-.36.18-.76.6-.83Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M96.12,252.07c.54.06.99.45.98,1l22.5,124.57,21.71,122.47c-.1.25.41,2.49.15,2.42,0,.05,0,.1-.02.15-.07.19-.26.4-.54.39-.35-.02-.62-.35-.68-.7-.05-.05-.07-.15-.09-.22l-22.52-124.53-21.95-123.09c.07-.18-.33-1.78-.15-1.81,0-.29.22-.69.6-.65Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M119.98,283.16c.54.11.95.55.88,1.1l10.62,109.03,10.03,107.45c-.13.32.12,2.06-.2,1.97,0,.03-.02.07-.04.1-.09.13-.27.27-.5.23-.34-.07-.55-.44-.56-.8-.03-.04-.04-.14-.06-.19l-10.64-108.97-10.21-107.91c.09-.22-.13-1.48.09-1.52.04-.23.27-.54.59-.47Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M143.84,314.25c.55.06.9.64.79,1.19l-1.26,93.48-1.65,92.43c-.15.38-.17,1.63-.56,1.52-.02.02-.04.04-.07.06-.11.07-.28.13-.46.06-.33-.13-.49-.54-.44-.91-.02-.02-.02-.12-.03-.15l1.23-93.42,1.54-92.74c.11-.27.06-1.19.33-1.23.09-.16.31-.33.58-.3Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M167.7,345.34c.55.13.86.74.69,1.29l-13.14,77.94-13.34,77.41c-.18.44-.46,1.2-.92,1.08-.03,0-.06,0-.09,0-.13,0-.28,0-.42-.1-.31-.21-.43-.63-.33-1.02-.01-.01,0-.1,0-.12l13.11-77.86,13.28-77.57c.12-.31.26-.89.57-.94.14-.1.35-.17.58-.12Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.34,502.92c-.27-.29-.37-.73-.21-1.12l25.02-62.39,25.02-62.39c.22-.54.84-.81,1.38-.59.54.22.81.83.59,1.38l-25.02,62.39-25.02,62.39c-.22.54-.84.81-1.38.59-.15-.06-.28-.15-.38-.26Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M190.38,378.14s-.04-.05-.07-.08l-95.05-124.36L.22,129.35c-.36-.47-.27-1.13.2-1.49.47-.36,1.15-.26,1.49.2l95.05,124.36,95.05,124.36c.36.47.27,1.13-.2,1.49-.44.33-1.06.28-1.43-.12Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M8.11,148.35c.47-.35,1.15-.25,1.49.21l89.47,118.39,89.47,118.39c.35.47.26,1.14-.21,1.49-.44.33-1.05.27-1.42-.13-.03-.03-.05-.06-.07-.09l-89.47-118.39L7.9,149.84c-.35-.47-.26-1.14.21-1.49Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M15.81,168.84c.47-.35,1.15-.24,1.49.23l83.9,112.42,83.9,112.42c.35.47.25,1.14-.22,1.49-.44.32-1.05.26-1.41-.13-.03-.03-.05-.06-.08-.09l-83.9-112.42L15.58,170.33c-.35-.47-.25-1.14.22-1.49Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M23.5,189.33c.48-.34,1.15-.23,1.48.24l78.32,106.45,78.32,106.45c.34.48.24,1.14-.24,1.49-.44.32-1.04.25-1.4-.14-.03-.03-.06-.06-.08-.1l-78.32-106.45L23.26,190.82c-.34-.48-.24-1.14.24-1.49Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M31.2,209.83c.48-.34,1.15-.22,1.48.25l72.74,100.48,72.74,100.48c.34.48.23,1.14-.25,1.48-.44.31-1.04.24-1.39-.14-.03-.03-.06-.07-.09-.11l-72.74-100.48L30.94,211.31c-.34-.48-.23-1.14.25-1.48Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M38.89,230.32c.48-.33,1.15-.21,1.48.26l67.17,94.51,67.17,94.51c.34.48.22,1.14-.26,1.48-.44.31-1.03.23-1.39-.15-.03-.04-.06-.07-.09-.12l-67.17-94.51-67.17-94.51c-.34-.48-.22-1.14.26-1.48Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M46.58,250.81c.48-.33,1.15-.2,1.48.28l61.59,88.55,61.59,88.55c.33.49.21,1.15-.28,1.48-.44.3-1.03.23-1.38-.15-.04-.04-.07-.08-.1-.12l-61.59-88.55-61.59-88.55c-.33-.49-.21-1.15.28-1.48Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M54.28,271.31c.49-.33,1.15-.19,1.48.29l56.01,82.58,56.01,82.58c.33.49.2,1.15-.29,1.48-.44.29-1.02.22-1.37-.16-.04-.04-.07-.08-.1-.13l-56.01-82.58-56.01-82.58c-.33-.49-.2-1.15.29-1.48Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M162.65,446.63s-.07-.09-.11-.14l-50.43-76.61-50.43-76.61c-.32-.49-.19-1.15.3-1.47.49-.32,1.15-.18,1.47.3l50.43,76.61,50.43,76.61c.32.49.19,1.15-.3,1.47-.44.29-1.02.21-1.36-.17Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M71.77,318c.43-.28,1.01-.16,1.29.26.03-.02,21.92,33.17,21.95,33.17.03,0,22.34,33.85,22.36,33.87.01.01,11.29,17.14,11.3,17.16s11.16,16.97,11.16,16.99c0,.02,11.23,17.1,11.22,17.11,0,.01,10.46,15.94,10.45,15.96.28.43.16,1.01-.27,1.29-.39.25-.89.18-1.2-.14-.03-.04-.07-.08-.1-.12-.02.02-21.51-32.56-21.55-32.56-.03,0-22.74-34.46-22.77-34.48-.02-.03-22.65-34.4-22.64-34.44,0-.03-21.51-32.76-21.48-32.78-.28-.43-.16-1.01.27-1.29Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M81.58,344.2c.37-.24.87-.14,1.11.22.05-.05,18.86,28.39,18.92,28.4.07,0,19.22,29.03,19.27,29.08.02.03,9.7,14.73,9.71,14.76s9.58,14.59,9.57,14.62c0,.04,9.62,14.69,9.6,14.73-.01.03,8.95,13.7,8.93,13.72.24.37.14.87-.23,1.11-.33.22-.77.16-1.03-.12-.03-.03-.06-.07-.08-.1-.05.04-18.51-27.87-18.57-27.87-.07,0-19.57-29.55-19.62-29.6-.05-.05-19.45-29.56-19.45-29.63,0-.07-18.42-28.15-18.37-28.2-.24-.37-.14-.87.23-1.11Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M91.38,370.41c.31-.2.72-.12.93.18.08-.07,15.79,23.62,15.9,23.62.1,0,16.11,24.21,16.18,24.29.04.04,8.11,12.31,8.13,12.36s7.99,12.2,7.99,12.25c0,.05,8.01,12.29,7.99,12.34-.02.04,7.44,11.45,7.4,11.49.2.31.11.72-.2.93-.28.18-.64.14-.86-.1-.02-.03-.05-.05-.07-.09-.07.07-15.5-23.18-15.6-23.18-.1,0-16.4-24.65-16.47-24.73-.07-.08-16.26-24.71-16.25-24.82,0-.1-15.33-23.55-15.26-23.62-.2-.31-.11-.72.2-.93Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M101.18,396.61c.25-.16.58-.1.75.14.1-.09,12.73,18.84,12.87,18.84.14,0,13,19.4,13.09,19.5.05.05,6.53,9.89,6.55,9.96s6.41,9.82,6.41,9.88c0,.07,6.4,9.89,6.37,9.95-.02.06,5.93,9.2,5.88,9.25.16.25.09.58-.16.75-.22.15-.52.11-.69-.07-.02-.02-.04-.04-.06-.07-.1.09-12.49-18.49-12.63-18.49-.14,0-13.23-19.75-13.33-19.85-.1-.11-13.07-19.87-13.06-20.01,0-.13-12.24-18.95-12.14-19.04-.16-.25-.09-.58.16-.75Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M110.98,422.81c.19-.12.44-.08.57.1.13-.11,9.67,14.06,9.84,14.07.17,0,9.88,14.58,10,14.71.06.06,4.94,7.47,4.97,7.56s4.83,7.43,4.82,7.51c0,.09,4.79,7.49,4.75,7.57-.03.07,4.41,6.96,4.35,7.02.12.19.06.44-.13.57-.17.11-.39.09-.52-.05-.02-.02-.03-.03-.04-.05-.12.11-9.48-13.8-9.65-13.8-.17,0-10.06-14.84-10.18-14.97-.12-.13-9.87-15.02-9.87-15.2,0-.17-9.15-14.34-9.03-14.46-.12-.19-.06-.44.13-.57Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M120.78,449.01c.13-.09.3-.06.39.06.16-.14,6.61,9.28,6.81,9.29.2,0,6.77,9.77,6.91,9.92.07.08,3.35,5.06,3.39,5.16s3.24,5.05,3.24,5.15c-.01.11,3.19,5.08,3.13,5.18-.03.09,2.9,4.71,2.82,4.78.08.13.04.3-.09.38-.11.08-.26.06-.36-.03-.01-.01-.02-.02-.03-.03-.15.13-6.48-9.11-6.68-9.11-.21,0-6.9-9.94-7.03-10.09-.15-.16-6.68-10.18-6.67-10.39,0-.2-6.06-9.74-5.92-9.88-.08-.13-.04-.3.09-.38Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M130.59,475.21c.07-.05.16-.04.2.02.18-.16,3.54,4.51,3.78,4.51.24,0,3.65,4.95,3.82,5.13.08.09,1.76,2.64,1.8,2.76s1.66,2.67,1.65,2.78c-.01.12,1.58,2.68,1.52,2.79-.04.1,1.39,2.46,1.3,2.55.03.07,0,.16-.06.2-.06.04-.14.04-.19,0,0,0-.01,0-.02-.02-.17.15-3.47-4.42-3.7-4.43-.24,0-3.73-5.04-3.89-5.21-.17-.19-3.48-5.33-3.48-5.58,0-.24-2.97-5.14-2.81-5.3-.03-.07-.01-.16.06-.2Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.34,502.92c-.2-.21-.29-.49-.28-.77.01-.28.13-.55.33-.74.21-.2.49-.29.77-.28.41.01.81.29.95.69.05.14.08.28.07.41-.02.14-.03.28-.1.41-.05.13-.14.23-.25.33-.2.19-.47.3-.75.28-.28-.01-.56-.13-.74-.33Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.73,503.1c-.1-.1-.18-.23-.23-.37-.19-.55.1-1.16.65-1.36l374.43-130.9c.56-.19,1.16.1,1.36.65.19.55-.1,1.16-.65,1.36l-374.43,130.9c-.41.14-.85.02-1.13-.28Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.53,502.78c-.21-.52.04-1.11.55-1.33l333.83-130.16c.51-.24,1.12-.01,1.36.5s.01,1.12-.5,1.36l-333.83,130.16c-.39.19-.85.12-1.16-.17-.1-.1-.19-.22-.25-.36Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.56,502.82c-.22-.49-.02-1.05.44-1.3l293.23-129.42c.47-.28,1.08-.13,1.36.34s.13,1.08-.34,1.36l-293.23,129.41c-.36.24-.85.22-1.19-.06-.11-.09-.2-.21-.27-.35Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.59,502.87c-.23-.45-.08-1,.33-1.27l252.64-128.67c.43-.33,1.04-.24,1.37.19s.24,1.04-.19,1.37l-252.64,128.67c-.34.29-.85.32-1.22.05-.12-.09-.22-.2-.29-.33Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.62,502.92c-.24-.42-.13-.94.22-1.24l212.04-127.93c.39-.37,1-.36,1.37.03.37.38.36,1-.03,1.37l-212.04,127.93c-.31.34-.85.42-1.26.16-.13-.08-.23-.19-.31-.32Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.64,502.96c-.25-.38-.19-.89.11-1.21l171.44-127.19c.34-.41.96-.47,1.37-.13.41.34.47.96.13,1.37l-171.44,127.19c-.29.39-.84.52-1.29.27-.13-.08-.24-.18-.33-.3Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.67,503.01c-.26-.35-.25-.83,0-1.18l130.85-126.45c.3-.46.92-.58,1.38-.28.45.3.58.92.28,1.37l-130.85,126.45c-.27.44-.84.62-1.32.38-.14-.07-.26-.17-.35-.29Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.7,503.06c-.26-.32-.31-.78-.1-1.15l90.25-125.71c.26-.5.88-.7,1.38-.44s.7.88.44,1.38l-90.25,125.71c-.24.5-.84.72-1.35.49-.14-.06-.27-.16-.37-.28Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.73,503.1c-.27-.29-.37-.72-.21-1.12l49.65-124.97c.22-.55.84-.81,1.38-.59.54.21.81.83.59,1.38l-49.65,124.96c-.22.55-.84.81-1.38.6-.15-.06-.28-.15-.39-.26Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M190.38,378.14c-.17-.18-.28-.43-.28-.7-.01-.59.46-1.07,1.04-1.08l162.39-2.97,162.39-2.97c.59-.01,1.07.46,1.08,1.04.01.59-.46,1.07-1.04,1.08l-162.39,2.97-162.39,2.97c-.31,0-.6-.12-.8-.34Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M497.4,378.3c.02.59-.45,1.08-1.03,1.09l-154.32,3.82-154.32,3.82c-.32,0-.61-.12-.81-.34-.17-.18-.28-.43-.28-.69-.02-.59.45-1.08,1.03-1.09l154.32-3.82,154.32-3.82c.59-.02,1.08.45,1.09,1.03Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M477.8,385.14c.02.59-.44,1.08-1.02,1.1l-146.25,4.68-146.25,4.68c-.32.01-.62-.12-.82-.34-.17-.18-.27-.42-.28-.68-.02-.59.44-1.08,1.02-1.1l146.25-4.68,146.25-4.68c.58-.02,1.08.43,1.1,1.02Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M458.2,391.98c.03.59-.42,1.08-1.01,1.11l-138.19,5.53-138.19,5.53c-.33.02-.62-.11-.83-.34-.16-.18-.27-.41-.28-.67-.03-.59.42-1.08,1.01-1.11l138.19-5.53,138.19-5.53c.58-.03,1.08.42,1.11,1.01Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M438.6,398.83c.03.59-.41,1.09-1,1.12l-130.12,6.39-130.12,6.39c-.33.02-.63-.11-.84-.34-.16-.17-.27-.4-.28-.66-.03-.59.41-1.09,1-1.12l130.12-6.39,130.12-6.39c.58-.04,1.09.41,1.12,1Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M419,405.67c.04.59-.4,1.09-.99,1.13l-122.06,7.24-122.06,7.24c-.33.02-.64-.11-.85-.34-.16-.17-.26-.4-.28-.65-.04-.59.4-1.09.99-1.13l122.06-7.24,122.06-7.24c.58-.04,1.09.4,1.13.99Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M399.4,412.51c.05.58-.39,1.1-.98,1.14l-113.99,8.1-113.99,8.1c-.34.03-.65-.1-.86-.34-.16-.17-.26-.39-.28-.64-.05-.58.39-1.1.98-1.14l113.99-8.1,113.99-8.1c.58-.05,1.1.39,1.14.97Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M379.81,419.35c.05.58-.38,1.1-.96,1.15l-105.93,8.95-105.93,8.95c-.34.03-.66-.1-.87-.33-.15-.17-.26-.38-.28-.63-.05-.58.38-1.1.96-1.15l105.93-8.95,105.93-8.95c.58-.05,1.1.38,1.15.96Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M162.65,446.63c-.15-.16-.25-.38-.28-.62-.06-.58.37-1.1.95-1.16l97.86-9.81,97.86-9.81c.58-.06,1.1.37,1.16.95.06.58-.37,1.1-.95,1.16l-97.86,9.81-97.86,9.81c-.35.03-.67-.1-.89-.33Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M332.99,435.67c.05.51-.32.97-.83,1.02,0,.02-23.96,2.44-23.96,2.45,0,.03-49.19,5-49.22,5.02,0,0-12.49,1.26-12.5,1.27s-12.82,1.29-12.83,1.29c-.01,0-24.8,2.49-24.81,2.49-.02,0-24.77,2.47-24.79,2.47-.01,0-23.35,2.32-23.36,2.31-.3.03-.58-.09-.78-.29-.13-.14-.22-.33-.25-.54-.05-.51.32-.97.83-1.02-.02-.03,36.85-3.75,36.85-3.79,0-.02,19.61-2,19.61-2.02,0-.02,19.63-2,19.64-2.01,0,0,9.54-.97,9.55-.97.02-.01,28.98-2.92,29-2.92.05,0,56.8-5.65,56.82-5.6.51-.05.97.32,1.02.84Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M305.78,445.14c.04.44-.27.83-.71.88.01.03-20.53,2.13-20.53,2.16,0,.07-42.18,4.36-42.23,4.41-.01.01-10.72,1.09-10.74,1.1s-11,1.12-11.02,1.12c-.03.01-21.29,2.15-21.33,2.14-.03,0-21.27,2.11-21.31,2.1-.03-.01-20.05,1.97-20.07,1.95-.26.03-.5-.08-.67-.25-.11-.12-.19-.28-.21-.47-.05-.44.27-.83.71-.88-.04-.05,31.55-3.28,31.55-3.35,0-.03,16.81-1.76,16.83-1.79.01-.03,16.85-1.74,16.87-1.77.01-.01,8.19-.84,8.21-.85.04-.03,24.89-2.53,24.95-2.53.1,0,48.79-4.8,48.83-4.71.44-.04.83.28.88.72Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M278.57,454.62c.04.37-.23.7-.59.74.02.05-17.1,1.82-17.1,1.86,0,.1-35.17,3.73-35.25,3.8-.02.02-8.95.93-8.98.94s-9.19.94-9.22.95c-.04.02-17.79,1.8-17.84,1.8-.05,0-17.77,1.75-17.82,1.73-.04-.02-16.74,1.62-16.78,1.58-.22.02-.42-.06-.56-.21-.1-.1-.16-.24-.18-.39-.04-.37.22-.7.59-.74-.07-.08,26.25-2.81,26.25-2.91,0-.05,14.02-1.51,14.04-1.56.02-.05,14.06-1.49,14.1-1.53.02-.02,6.85-.71,6.87-.73.07-.04,20.81-2.13,20.89-2.13.15,0,40.79-3.96,40.85-3.81.37-.03.69.24.73.61Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M251.36,464.09c.03.3-.18.56-.47.59.02.07-13.66,1.51-13.67,1.57,0,.14-28.17,3.09-28.27,3.19-.02.02-7.18.76-7.21.78s-7.38.77-7.41.78c-.06.03-14.28,1.46-14.36,1.45-.07,0-14.27,1.4-14.34,1.37-.06-.03-13.44,1.27-13.49,1.22-.17.02-.34-.05-.45-.17-.08-.08-.13-.19-.14-.31-.03-.3.18-.56.47-.59-.09-.1,20.94-2.34,20.95-2.48,0-.07,11.22-1.27,11.25-1.33.03-.07,11.28-1.24,11.33-1.29.02-.02,5.5-.59,5.53-.61.09-.05,16.72-1.74,16.83-1.74.2,0,32.79-3.11,32.87-2.92.29-.03.56.19.59.49Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M224.14,473.57c.02.22-.13.42-.35.45.03.08-10.23,1.2-10.24,1.28,0,.17-21.16,2.46-21.28,2.57-.03.03-5.41.59-5.45.61s-5.57.59-5.61.61c-.07.03-10.78,1.11-10.87,1.11-.09-.01-10.77,1.04-10.86,1-.07-.03-10.14.92-10.19.86-.13.01-.25-.04-.34-.13-.06-.06-.1-.15-.11-.24-.03-.22.13-.42.34-.45-.11-.13,15.64-1.87,15.65-2.04,0-.09,8.43-1.02,8.46-1.1.04-.09,8.5-.99,8.56-1.05.03-.03,4.15-.46,4.19-.49.11-.07,12.64-1.35,12.77-1.34.26,0,24.79-2.26,24.89-2.03.22-.02.42.15.44.38Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M196.93,483.05c.02.15-.09.29-.23.31.03.1-6.8.89-6.81.98,0,.21-14.15,1.82-14.3,1.96-.04.03-3.64.42-3.69.45s-3.75.42-3.81.43c-.09.04-7.27.77-7.38.76-.1-.01-7.27.68-7.37.63-.08-.04-6.83.57-6.9.5-.09,0-.17-.03-.23-.09-.04-.04-.07-.1-.08-.16-.02-.15.08-.29.22-.31-.13-.16,10.34-1.4,10.34-1.6.01-.1,5.63-.78,5.68-.87.04-.1,5.71-.74,5.79-.81.04-.03,2.8-.34,2.84-.37.13-.08,8.55-.95,8.71-.95.31,0,16.79-1.42,16.91-1.13.15,0,.28.11.3.26Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M169.72,492.52c.01.08-.04.15-.11.17.04.12-3.37.58-3.38.69,0,.24-7.14,1.19-7.31,1.35-.04.04-1.87.25-1.93.29s-1.94.24-2,.26c-.1.04-3.77.42-3.9.42-.12-.01-3.77.32-3.89.27-.1-.05-3.53.22-3.61.13-.05,0-.09-.02-.12-.05-.02-.02-.04-.05-.04-.09-.01-.08.03-.15.1-.17-.15-.18,5.03-.93,5.04-1.16.01-.12,2.84-.53,2.89-.64.05-.12,2.93-.49,3.02-.57.04-.04,1.45-.21,1.5-.24.15-.1,4.47-.56,4.65-.55.36,0,8.79-.57,8.93-.24.08,0,.15.06.16.14Z\" vector-effect=\"non-scaling-stroke\"></path><path d=\"M140.73,503.1c-.2-.21-.3-.48-.29-.76.02-.14.04-.29.1-.41.06-.14.15-.24.25-.33.2-.19.47-.29.75-.28.42,0,.81.29.96.68.05.14.08.28.06.42-.01.28-.13.55-.33.74-.1.09-.22.16-.36.21-.12.05-.26.08-.41.07-.14-.02-.27-.04-.41-.1-.12-.06-.24-.14-.33-.24Z\" vector-effect=\"non-scaling-stroke\"></path></svg></div></div>",
    /* 07_Resources (자료실) */
    "TriVortex": "<div style=\"position:absolute;inset:0;animation:triDrift var(--drift, 15s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;\"><svg viewBox=\"0 0 541.3 468.78\" preserveAspectRatio=\"xMidYMid meet\" style=\"position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;fill:none;stroke:url(#__GID__);stroke-width:calc(var(--lw, 1px) * var(--lw-scale, 1));stroke-miterlimit:10;vector-effect:non-scaling-stroke;\"><defs><radialGradient id=\"__GID__\" gradientUnits=\"userSpaceOnUse\" cx=\"270.65\" cy=\"300\" r=\"300\"><stop offset=\"0\" style=\"stop-color:var(--c-dark, #888888);\"></stop><stop offset=\"1\" style=\"stop-color:var(--c-light, #CACACA);\"></stop></radialGradient></defs><g style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:triSpin var(--spin, 120s) linear infinite;animation-direction:var(--dir, normal);\"><path d=\"M270.65 2L1.72998 467.78H539.57L270.65 2Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 11 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M16.49 452.79L517.9 463.65L276.6 23.99L16.49 452.79Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 10 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M31.26 437.8L496.23 459.52L282.56 45.98L31.26 437.8Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 9 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M46.02 422.8L474.57 455.39L288.51 67.97L46.02 422.8Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 8 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M60.78 407.81L452.9 451.26L294.47 89.95L60.78 407.81Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 7 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M75.54 392.82L431.23 447.13L300.42 111.94L75.54 392.82Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 6 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M90.3 377.83L409.56 443L306.38 133.93L90.3 377.83Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 5 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M105.07 362.84L387.9 438.88L312.33 155.92L105.07 362.84Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 4 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M119.83 347.85L366.23 434.75L318.28 177.91L119.83 347.85Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 3 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M134.59 332.86L344.56 430.62L324.24 199.9L134.59 332.86Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 2 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M149.35 317.86L322.89 426.49L330.19 221.88L149.35 317.86Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) calc(var(--bt0, .9s) + 1 * var(--bstag, .11s)) var(--b-iter, 1) both;\"></path><path d=\"M336.15 243.87L164.11 302.87L301.23 422.36L336.15 243.87Z\" style=\"transform-box:view-box;transform-origin:270.65px 312.52px;animation:var(--b-name, triBuild) var(--bdur, .8s) cubic-bezier(.16,1,.3,1) var(--bt0, .9s) var(--b-iter, 1) both;\"></path></g></svg></div></div>",
    /* 08_Mediaroom (미디어룸) */
    "CoilForm": "<div style=\"position:absolute;inset:0;animation:coilBreath var(--drift, 15s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;animation:coilSpin var(--spin, 120s) linear infinite;animation-direction:var(--dir, normal);\"><svg viewBox=\"0 0 519.9 500\" preserveAspectRatio=\"xMidYMid meet\" style=\"position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;fill:none;stroke:url(#__GID__);stroke-width:calc(1px * var(--lw-scale, 1));vector-effect:non-scaling-stroke;\"><defs><radialGradient id=\"__GID__\" gradientUnits=\"userSpaceOnUse\" cx=\"259.95\" cy=\"250.00\" r=\"375\"><stop offset=\"0\" style=\"stop-color:var(--c-dark, #999999);\"></stop><stop offset=\"1\" style=\"stop-color:var(--c-light, #f0f0f0);\"></stop></radialGradient></defs><path d=\"M519.9,155.77v-3.98l-71.57-41.33v-60.71l-48.37-27.92-52.56,30.36L259.98,1.74l-81.73,47.17L93.52,0l-48.38,27.92v97.82L0,151.79v55.84l45.14,26.06v94.37l94.88,54.79v89.22l48.38,27.93,77.25-44.6,39.42,22.76,53.39-31.27v-45.08l89.86-51.91v-100.95l71.57-41.32v-51.86h0ZM509.55,153.78l-61.23,35.35v-70.71l61.23,35.36h0ZM437.98,51.74l-125.02,72.72-40.18-21.22,127.17-73.46,38.03,21.95h0ZM140.02,322.99l-39.6-22.85,29.9-17.26,9.7,5.6v34.51h0ZM96.97,263.64l26.45,15.26-26.45,15.27v-30.53h0ZM146.92,326.97v-147.08l38.04,21.96v147.1l-38.04-21.98h0ZM265.96,99.23l-2.53-1.12v-34.55l32.13,18.54-29.59,17.13h0ZM256.53,63.56v30.56l-26.45-15.3,26.45-15.26h0ZM351.57,296.85l-87.93,50.76v-43.74l87.93-50.92v43.89h0ZM256.74,390.4l-20.02-11.58v-10.47l20.02-11.53v33.58h0ZM247.28,298.48l9.46,5.41v43.78l-20.02-11.33v-43.9l10.56,6.04h0ZM250.85,352.26l-14.13,8.14v-16.13l14.13,7.99h0ZM260.18,297.91l-23.46-13.42v-43.88l23.24,13.41,91.61-52.94v43.89l-91.38,52.94h0ZM178.25,108.74l123.36,71.27v41.93l-38.24,22.1v-42.17l-123.14-71.19,38.02-21.94h0ZM175.85,159.23l38.02,21.95-25.47,14.68-38.03-21.95,25.47-14.69h0ZM256.47,244.05l-19.75-11.4v-4.86l19.75-11.42v27.69h0ZM351.57,156.4v36.71l-43.06,24.84v-37.9l43.06-23.65h0ZM133.33,134.67l35.63,20.58-28.93,16.71v4.8l-39.63-23.07,32.93-19.01h0ZM191.85,352.93v-151.08l28.91-16.68,35.71,20.62v2.61l-26.65,15.39v151.06l-37.97-21.91h0ZM386.25,318.05l6.8,3.92-34.58,19.96v-39.89l27.78,16.01h0ZM396.5,135.49v180.51l-38.04-21.95v-136.6l38.04-21.96h0ZM334.39,157.97l-29.29,16.08-119.95-69.29,38.02-21.95,124.56,67.83-13.35,7.33h0ZM55.49,29.91L93.52,7.96l77.82,44.93-38.02,21.95L55.49,29.91h0ZM52.04,35.88l74.38,42.94-74.38,42.93V35.88h0ZM10.35,153.78L259.98,9.7l80.5,46.46-38.03,21.96-42.48-24.51-173.32,100.04,53.37,31.11v43.9L10.35,153.78h0ZM6.9,159.75l133.12,76.87v43.89L6.9,203.65v-43.89h0ZM146.92,468.09v-81.24l38.04,21.96v81.24l-38.04-21.96h0ZM191.85,490.05v-77.26l66.9,38.63-66.9,38.63h0ZM272.55,451.42l-220.51-127.34v-86.37l38.04,21.96v42.47l173.57,100.24v-46.79l37.97-21.9v134.52l-29.07-16.79h0ZM351.57,442.94l-43.06,25.22v-138.46l43.06-24.88v138.12h0ZM441.43,345.91l-82.96,47.93v-43.95l44.93-25.93V123.58l-44.02,25.39-39.27-20.74,121.32-70.52v288.2h0ZM448.33,240.99v-43.89l64.68-37.34v43.89l-64.68,37.34h0Z\" vector-effect=\"non-scaling-stroke\"></path></svg></div></div>",
    /* 09_Company (회사소개) */
    "RadialDisc": "<div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation:discDrift var(--drift, 0s) ease-in-out infinite alternate;\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(calc(var(--rx, 0deg) + 5deg)) rotateY(calc(var(--ry, 0deg) + 4deg));\"><div style=\"position:absolute;inset:0;transform-style:preserve-3d;animation:discSpin var(--spin, 110s) linear infinite;animation-direction:var(--dir, normal);\"><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(0deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(7.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(15deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(22.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(30deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(37.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(45deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(52.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(60deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(67.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(75deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(82.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(90deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(97.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(105deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(112.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(120deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(127.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(135deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(142.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(150deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(157.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(165deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(172.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(180deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(187.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(195deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(202.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(210deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(217.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(225deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(232.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(240deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(247.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(255deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(262.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(270deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(277.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(285deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(292.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(300deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(307.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(315deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(322.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(330deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(337.5deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(345deg) translateX(25%);\"></div><div style=\"position:absolute;left:50%;top:50%;width:40%;height:0;border-top:calc(var(--lw, 2px) * var(--lw-scale, 1)) solid currentColor;transform-origin:0 50%;transform:rotate(352.5deg) translateX(25%);\"></div></div></div></div>"
  };
  var seq = 0;
  function init(scope) {
    var list = (scope || document).querySelectorAll('[data-wjh-motif]');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.getAttribute('data-wjh-built')) continue;
      var tpl = MOTIFS[el.getAttribute('data-wjh-motif')];
      if (!tpl) continue;
      el.innerHTML = tpl.replace(/__GID__/g, 'wjhGrad' + (++seq));
      el.setAttribute('data-wjh-built', '1');
    }
  }
  /* 모션 다시 재생: WJHeader.replay(헤더요소 또는 생략) */
  function replay(header) {
    var h = header || document.querySelector('.wjh-header');
    if (!h) return;
    var clone = h.cloneNode(true);
    h.parentNode.replaceChild(clone, h);
    return clone;
  }
  window.WJHeader = { init: init, replay: replay };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
})();

/* bss-cont3 / mendix-cont4 제목 — PC에서 1줄과 2줄이 한 묶음에 섞일 때만 2줄 높이로 맞춘다 */
function initBssCont3TitleHeight() {
    const groups = document.querySelectorAll(".bss-cont3, .mendix-cont4");
    if (!groups.length) return;

    const pcQuery = window.matchMedia("(min-width: 1025px)");

    const lineCount = (title) => {
        const style = getComputedStyle(title);
        const lineHeight = parseFloat(style.lineHeight);
        const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const contentHeight = title.getBoundingClientRect().height - padding;
        if (!lineHeight || contentHeight <= 0) return 0;
        return Math.round(contentHeight / lineHeight);
    };

    const sync = () => {
        const isPc = pcQuery.matches;

        groups.forEach((group) => {
            group.classList.remove("is-mixed-tit");
            if (!isPc || group.getClientRects().length === 0) return;

            const titles = group.querySelectorAll(".box-tit");
            let hasOne = false;
            let hasTwo = false;

            titles.forEach((title) => {
                const lines = lineCount(title);
                if (lines <= 1) hasOne = true;
                else hasTwo = true;
            });

            if (hasOne && hasTwo) group.classList.add("is-mixed-tit");
        });
    };

    let frame = 0;
    const requestSync = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(sync);
    };

    requestSync();
    window.addEventListener("resize", requestSync);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(requestSync);

    document.querySelectorAll(".tab-cont").forEach((tab) => {
        new MutationObserver(requestSync).observe(tab, { attributes: true, attributeFilter: ["class"] });
    });
}

/* 서브타이틀 모티브 — 화면 폭이 모티브 박스(1440px)보다 좁으면 폭에 맞춰 축소 */
(function () {
  function fit() {
    var list = document.querySelectorAll('.title > [class^="wjh-"]');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      var w = el.offsetWidth;
      if (!w) continue;
      el.style.setProperty('--wjh-scale', Math.min(1, el.parentNode.clientWidth / w));
    }
  }
  window.addEventListener('resize', fit);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fit);
  else fit();
})();
