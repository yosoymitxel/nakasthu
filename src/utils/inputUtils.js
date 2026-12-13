/** Pantalla táctil sin ratón: los atajos de teclado no se muestran ahí. */
export const isTouch = () => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: none)').matches;
