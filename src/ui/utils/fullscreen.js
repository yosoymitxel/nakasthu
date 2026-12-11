/**
 * Utility for managing full screen mode in NAKASTHU OS.
 */

export const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
        });
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }
};

export const isFullScreen = () => {
    return !!document.fullscreenElement;
};

/** En móvil (pantalla táctil) entra a pantalla completa al empezar a jugar; en escritorio no molesta. */
export const enterFullScreenOnTouch = () => {
    if (document.fullscreenElement || !matchMedia('(pointer: coarse)').matches) return;
    if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) return;
    document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => { /* el navegador puede negarlo */ });
};
