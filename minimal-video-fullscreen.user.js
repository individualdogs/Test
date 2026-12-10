// ==UserScript==
// @name         미니멀 동영상 @ 버튼 (연보라 + 항상 소리)
// @namespace    http://tampermonkey.net/
// @version      1.3
// @description  동영상 감지, 자동 음소거 해제, 여백 제거, 연보라색 @ 미니멀 버튼
// @match        *://*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const STYLE_ID = 'tm-lavender-at-style';
    const BTN_CLASS = 'tm-at-btn';
    const CLEAN_ATTR = 'data-tm-clean';
    const BOUND_ATTR = 'data-tm-bound';

    const isFs = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .${BTN_CLASS} {
                position: fixed;
                z-index: 2147483647;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 34px;
                height: 34px;
                padding: 0 10px;
                font-size: 14px;
                font-weight: 700;
                line-height: 1;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                color: #f5f3ff;
                background: linear-gradient(135deg, rgba(167, 139, 250, 0.48), rgba(124, 58, 237, 0.42));
                border: 1px solid rgba(221, 214, 254, 0.45);
                border-radius: 999px;
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
                box-shadow: 0 6px 18px rgba(109, 40, 217, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.28);
                cursor: pointer;
                opacity: 0.62;
                transition: opacity 0.16s ease, background 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;
                user-select: none;
                -webkit-tap-highlight-color: transparent;
            }
            .${BTN_CLASS}:hover,
            .${BTN_CLASS}:focus-visible {
                opacity: 1;
                background: linear-gradient(135deg, rgba(196, 181, 253, 0.72), rgba(139, 92, 246, 0.68));
                border-color: rgba(237, 233, 254, 0.75);
                box-shadow: 0 8px 22px rgba(124, 58, 237, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.35);
                transform: translateY(-1px);
            }
            .${BTN_CLASS}:active {
                transform: scale(0.94);
            }
            .tm-video-clean {
                position: fixed !important;
                inset: 0 !important;
                width: 100vw !important;
                height: 100vh !important;
                max-width: none !important;
                max-height: none !important;
                margin: 0 !important;
                padding: 0 !important;
                border-radius: 0 !important;
                object-fit: contain !important;
                background: #000 !important;
                z-index: 2147483646 !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    function unmute(video) {
        if (!video) return;
        try {
            video.defaultMuted = false;
            video.removeAttribute('muted');
            video.muted = false;
            if (video.volume === 0) video.volume = 1;
        } catch (_) {}
    }

    function toggleMargins(video, enable) {
        let el = video.parentElement;
        let depth = 0;
        while (el && el !== document.body && el !== document.documentElement && depth < 5) {
            if (enable) {
                if (!el.hasAttribute(CLEAN_ATTR)) {
                    el.dataset.tmStyle = el.getAttribute('style') || '';
                    el.setAttribute(CLEAN_ATTR, '1');
                }
                el.style.margin = '0';
                el.style.padding = '0';
                el.style.maxWidth = '100%';
                el.style.width = '100%';
                el.style.borderRadius = '0';
            } else if (el.hasAttribute(CLEAN_ATTR)) {
                const prev = el.dataset.tmStyle;
                prev ? el.setAttribute('style', prev) : el.removeAttribute('style');
                el.removeAttribute(CLEAN_ATTR);
                delete el.dataset.tmStyle;
            }
            el = el.parentElement;
            depth++;
        }
    }

    async function toggleFullscreen(video, btn) {
        unmute(video);
        if (video.paused) video.play().catch(() => {});

        if (!isFs()) {
            toggleMargins(video, true);
            video.classList.add('tm-video-clean');
            try {
                await (video.requestFullscreen ? video.requestFullscreen() : video.webkitRequestFullscreen?.());
            } catch (_) {}
        } else {
            try {
                await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen?.());
            } catch (_) {}
            video.classList.remove('tm-video-clean');
            toggleMargins(video, false);
        }
        syncBtn(video, btn);
    }

    function syncBtn(video, btn) {
        const rect = video.getBoundingClientRect();
        const visible = rect.width > 120 && rect.height > 80 &&
            rect.bottom > 0 && rect.right > 0 &&
            rect.top < window.innerHeight && rect.left < window.innerWidth;

        if (!visible) {
            btn.style.display = 'none';
            return;
        }

        btn.textContent = isFs() ? '✕' : '@';
        btn.style.display = 'inline-flex';
        btn.style.top = `${Math.min(window.innerHeight - 44, Math.max(10, rect.bottom - 44))}px`;
        btn.style.left = `${Math.min(window.innerWidth - 44, Math.max(10, rect.right - 44))}px`;
    }

    function bindVideo(video) {
        if (!video || video.hasAttribute(BOUND_ATTR)) return;
        video.setAttribute(BOUND_ATTR, '1');
        unmute(video);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = BTN_CLASS;
        btn.title = '음소거 해제 + 여백 제거 전체화면';
        document.body.appendChild(btn);

        const update = () => syncBtn(video, btn);
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFullscreen(video, btn);
        });

        ['play', 'loadedmetadata', 'volumechange'].forEach((ev) => {
            video.addEventListener(ev, () => {
                if (video.muted) unmute(video);
                update();
            });
        });

        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update, { passive: true });
        if ('ResizeObserver' in window) new ResizeObserver(update).observe(video);

        const onFs = () => {
            if (!isFs()) {
                video.classList.remove('tm-video-clean');
                toggleMargins(video, false);
            }
            update();
        };
        document.addEventListener('fullscreenchange', onFs);
        document.addEventListener('webkitfullscreenchange', onFs);

        update();
    }

    function scan(root = document) {
        root.querySelectorAll?.('video').forEach(bindVideo);
    }

    function init() {
        injectStyles();
        scan(document);

        const unlock = () => {
            document.querySelectorAll('video').forEach((v) => {
                unmute(v);
                if (v.paused && !v.ended) v.play().catch(() => {});
            });
        };
        document.addEventListener('pointerdown', unlock, { passive: true });
        document.addEventListener('keydown', unlock, { passive: true });

        new MutationObserver((mutations) => {
            for (const m of mutations) {
                if (m.type === 'attributes' && m.target?.tagName === 'VIDEO') {
                    unmute(m.target);
                }
                for (const node of m.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    if (node.tagName === 'VIDEO') bindVideo(node);
                    else scan(node);
                }
            }
        }).observe(document.body || document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['muted']
        });
    }

    init();
})();
