/**
 * USEBACKGUARD.JS
 * «Atrás» del navegador y del teléfono hace lo mismo que Escape en vez de sacar al jugador.
 * `active`: hay algo que cerrar o pausar. Sin nada (menú inicial), atrás sale de verdad.
 * El APK llama a `window.__nakasthuBack` (android-src/MainActivity.java).
 */
const { useEffect, useRef } = React;

export const useBackGuard = (active) => {
    const isActive = useRef(active);
    isActive.current = active;
    const armed = useRef(false);

    // Una sola entrada extra en el historial mientras haya algo de lo que volver
    const arm = () => {
        if (armed.current) return;
        window.history.pushState({ nakasthu: true }, '');
        armed.current = true;
    };

    // Como tecla y no como llamada: así también cierra los paneles que escuchan Escape por su cuenta
    const back = () => {
        if (!isActive.current) return false;
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return true;
    };

    useEffect(() => {
        const onPop = () => {
            if (!armed.current) return;
            armed.current = false;
            if (back()) arm();
            else window.history.back();
        };
        window.__nakasthuBack = back;
        window.addEventListener('popstate', onPop);
        return () => { window.removeEventListener('popstate', onPop); delete window.__nakasthuBack; };
    }, []);

    useEffect(() => { if (active) arm(); }, [active]);
};
