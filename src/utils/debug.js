/**
 * Ganchos de depuración en `window` solo en desarrollo o pruebas automáticas:
 * en la web publicada y en el APK no se puede tocar el estado desde la consola.
 * Forzar con ?debug en la URL.
 */
export const DEBUG_EXPOSED = typeof window !== 'undefined' && (
    window.navigator?.webdriver === true
    || /[?&]debug\b/.test(window.location?.search || '')
    || ['localhost', '127.0.0.1'].includes(window.location?.hostname)
);

export const exposeDebug = (name, value) => {
    if (DEBUG_EXPOSED) window[name] = value;
};
