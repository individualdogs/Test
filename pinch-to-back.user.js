// ==UserScript==
// @name         Two-Finger Pinch to Go Back
// @name:ko      두 손가락 축소(핀치 인) 뒤로가기
// @namespace    https://github.com/userscript-pinch-back
// @version      1.0.0
// @description  Triggers browser back (history.back()) when pinching two fingers inward on touch screens.
// @description:ko 터치 화면에서 두 손가락을 안쪽으로 모으는(축소) 제스처를 하면 뒤로가기를 실행합니다.
// @match        *://*/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    // 설정값 (필요에 따라 조절 가능)
    const CONFIG = {
        minInitialDistance: 60,     // 시작 시 두 손가락 최소 거리(px)
        minShrinkPx: 75,            // 뒤로가기를 실행하기 위한 최소 축소 거리(px)
        minShrinkRatio: 0.35,       // 초기 거리 대비 축소 비율 (35% 이상 줄어들면 실행)
        cooldownMs: 800,            // 연속 실행 방지 쿨다운(ms)
        showFeedbackToast: true     // 실행 시 화면 상단에 간단한 알림 표시 여부
    };

    let initialDistance = null;
    let lastTriggeredAt = 0;
    let isPinching = false;

    function getTouchDistance(touches) {
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.hypot(dx, dy);
    }

    function showToast(message) {
        if (!CONFIG.showFeedbackToast || !document.body) return;

        const existing = document.getElementById('pinch-back-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'pinch-back-toast';
        toast.textContent = message;
        Object.assign(toast.style, {
            position: 'fixed',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'rgba(24, 24, 27, 0.88)',
            color: '#ffffff',
            padding: '8px 16px',
            borderRadius: '999px',
            fontSize: '13px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            zIndex: '2147483647',
            pointerEvents: 'none',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            transition: 'opacity 0.25s ease'
        });

        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 250);
        }, 550);
    }

    function triggerBack() {
        const now = Date.now();
        if (now - lastTriggeredAt < CONFIG.cooldownMs) return;
        lastTriggeredAt = now;

        showToast('← 뒤로가기');
        if (window.history.length > 1) {
            window.history.back();
        }
    }

    window.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
            const dist = getTouchDistance(e.touches);
            if (dist >= CONFIG.minInitialDistance) {
                initialDistance = dist;
                isPinching = true;
            }
        } else {
            initialDistance = null;
            isPinching = false;
        }
    }, { passive: true, capture: true });

    window.addEventListener('touchmove', (e) => {
        if (!isPinching || initialDistance === null || e.touches.length !== 2) return;

        const currentDistance = getTouchDistance(e.touches);
        const shrunkPx = initialDistance - currentDistance;
        const shrunkRatio = shrunkPx / initialDistance;

        if (shrunkPx >= CONFIG.minShrinkPx && shrunkRatio >= CONFIG.minShrinkRatio) {
            isPinching = false;
            initialDistance = null;
            triggerBack();
        }
    }, { passive: true, capture: true });

    window.addEventListener('touchend', (e) => {
        if (e.touches.length < 2) {
            initialDistance = null;
            isPinching = false;
        }
    }, { passive: true, capture: true });

    window.addEventListener('touchcancel', () => {
        initialDistance = null;
        isPinching = false;
    }, { passive: true, capture: true });
})();
