/**
 * Background playback during a GroupTube session.
 *
 * When the page goes to the background (switching apps or locking the screen on iPhone/iPad, minimizing
 * on mobile browsers), YouTube listens for 'visibilitychange' and pauses the video. In a GroupTube session
 * that pause is picked up by our own 'pause' handler, so the host pausing in the background pauses everyone.
 *
 * While a session is active (content.js sets data-grouptube-session on <html>), this script makes the page
 * report itself as visible and swallows visibility events, so playback keeps going in the background.
 * Outside of a session YouTube behaves exactly as before.
 *
 * It is registered in the page's MAIN world (manifest "world": "MAIN") so YouTube sees the overridden
 * document.hidden / document.visibilityState. In browsers that ignore "world" it runs in the isolated world,
 * where blocking the events still works because event dispatch is shared with the page.
 */
(function () {
    'use strict';

    if (window.__grouptubeBackgroundPlay) return;
    window.__grouptubeBackgroundPlay = true;

    function sessionActive() {
        return document.documentElement && document.documentElement.hasAttribute('data-grouptube-session');
    }

    function overrideGetter(name, visibleValue) {
        var original = Object.getOwnPropertyDescriptor(Document.prototype, name);
        if (!original || !original.get) return;
        try {
            Object.defineProperty(document, name, {
                configurable: true,
                enumerable: original.enumerable,
                get: function () {
                    return sessionActive() ? visibleValue : original.get.call(this);
                }
            });
        } catch (e) {
            // Property can't be redefined in this browser; blocking the events below still applies.
        }
    }

    overrideGetter('hidden', false);
    overrideGetter('visibilityState', 'visible');
    overrideGetter('webkitHidden', false);
    overrideGetter('webkitVisibilityState', 'visible');

    function blockWhileInSession(e) {
        if (sessionActive()) e.stopImmediatePropagation();
    }

    // Capture phase on window runs before any listener YouTube adds on document or window.
    ['visibilitychange', 'webkitvisibilitychange'].forEach(function (type) {
        window.addEventListener(type, blockWhileInSession, true);
    });
})();
