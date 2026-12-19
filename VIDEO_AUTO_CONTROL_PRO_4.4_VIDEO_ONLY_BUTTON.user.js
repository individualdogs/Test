// ==UserScript==
// @name         VIDEO AUTO CONTROL PRO 4.4 VIDEO-ONLY BUTTON
// @namespace    video.auto.control.pro
// @version      4.4.0
// @description  Auto mute, fullscreen control with refined lavender glass button
// @match        *://*/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
    'use strict';

    if (window.__VACP40__) return;
    window.__VACP40__ = true;

    let fsVideo = null;
    let button = null;

    const watched = new WeakSet();

    const videos = () =>
        [...document.querySelectorAll('video')]
        .filter(v => v.isConnected);

    function fullscreenElement() {
        return document.fullscreenElement ||
               document.webkitFullscreenElement ||
               null;
    }

    function currentFullscreenVideo() {
        const el = fullscreenElement();

        if (el?.tagName === 'VIDEO') return el;

        return el?.querySelector?.('video') || fsVideo;
    }

    function unmute(v) {
        if (!v) return;

        v.muted = false;
        v.defaultMuted = false;
        v.removeAttribute('muted');
        v.volume = 1;
    }

    function mute(v) {
        if (v) v.muted = true;
    }

    function play(v) {
        if (!v) return;

        const result = v.play();
        if (result?.catch) result.catch(() => {});
    }

    function apply() {
        const list = videos();
        const active = currentFullscreenVideo();

        if (active?.isConnected) {
            fsVideo = active;
            unmute(active);

            list.forEach(v => {
                if (v !== active) mute(v);
            });
            return;
        }

        fsVideo = null;

        if (list.length === 1) {
            unmute(list[0]);
        } else {
            list.forEach(mute);
        }
    }

    async function enterFullscreen(v) {
        if (!v) return;

        fsVideo = v;
        unmute(v);

        try {
            if (v.webkitEnterFullscreen) {
                v.webkitEnterFullscreen();
            } else if (v.requestFullscreen) {
                await v.requestFullscreen();
            } else if (v.webkitRequestFullscreen) {
                await v.webkitRequestFullscreen();
            } else {
                return;
            }

            play(v);
        } catch (e) {
            // Fullscreen permission may require direct user interaction.
        }

        apply();
    }

    function createButton() {
        if (button || !document.body) return;

        button = document.createElement('button');
        button.type = 'button';
        button.innerHTML = '<span style="display:block;transform:translateX(1px);font-size:8px;line-height:1;">▶</span>';
        button.setAttribute('aria-label', '동영상 전체화면 재생');

        Object.assign(button.style, {
            position: 'fixed',
            right: '16px',
            bottom: '90px',
            width: '20px',
            height: '20px',
            boxSizing: 'border-box',
            border: '1px solid rgba(255,255,255,.58)',
            borderRadius: '50%',
            background: 'linear-gradient(145deg, rgba(232,218,255,.40), rgba(157,119,239,.40))',
            color: 'rgba(255,255,255,.98)',
            fontSize: '8px',
            fontWeight: '700',
            boxShadow: '0 3px 12px rgba(91,54,153,.20), inset 0 1px 2px rgba(255,255,255,.55)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            opacity: '1',
            zIndex: '2147483647',
            padding: '0',
            margin: '0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            outline: 'none',
            WebkitTapHighlightColor: 'transparent',
            transition: 'transform .16s ease, filter .16s ease'
        });

        button.addEventListener('touchstart', () => {
            button.style.transform = 'scale(.92)';
            button.style.filter = 'brightness(1.12)';
        }, { passive: true });

        const releaseButton = () => {
            button.style.transform = 'scale(1)';
            button.style.filter = 'none';
        };
        button.addEventListener('touchend', releaseButton, { passive: true });
        button.addEventListener('touchcancel', releaseButton, { passive: true });
        button.addEventListener('pointerdown', () => {
            button.style.transform = 'scale(.92)';
            button.style.filter = 'brightness(1.12)';
        });
        button.addEventListener('pointerup', releaseButton);
        button.addEventListener('pointercancel', releaseButton);

        button.addEventListener('click', () => {
            const list = videos();

            let target = currentFullscreenVideo();

            if (!target || !target.isConnected) {
                target = list.find(v => !v.paused) || list[0];
            }

            if (target) enterFullscreen(target);
        });

        document.body.appendChild(button);
    }

    function attach(v) {
        if (watched.has(v)) return;
        watched.add(v);

        v.addEventListener('play', apply);
        v.addEventListener('loadedmetadata', apply);

        v.addEventListener('webkitbeginfullscreen', () => {
            fsVideo = v;
            unmute(v);
            play(v);
            apply();
        });

        v.addEventListener('webkitendfullscreen', () => {
            fsVideo = null;
            apply();
        });

        v.addEventListener('dblclick', () => {
            if (!fullscreenElement()) {
                enterFullscreen(v);
            }
        }, true);
    }

    function scan() {
        const list = videos();

        list.forEach(attach);
        createButton();

        // 재생 아이콘은 페이지에서 동영상이 감지된 경우에만 표시
        if (button) {
            button.style.display = list.length > 0 ? 'flex' : 'none';
        }

        apply();
    }

    function fullscreenChanged() {
        fsVideo = currentFullscreenVideo();

        if (fsVideo?.isConnected) {
            unmute(fsVideo);
            play(fsVideo);
        }

        apply();
    }

    document.addEventListener('fullscreenchange', fullscreenChanged, true);
    document.addEventListener('webkitfullscreenchange', fullscreenChanged, true);

    function start() {
        if (!document.documentElement) return;

        new MutationObserver(scan).observe(
            document.documentElement,
            { childList: true, subtree: true }
        );

        scan();
        setInterval(scan, 1200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
})();
