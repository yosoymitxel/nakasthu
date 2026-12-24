/** Pantalla táctil sin ratón: los atajos de teclado no se muestran ahí. */
export const isTouch = () => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: none)').matches;

/** ¿El foco está donde se escribe? Los mandos deslizantes no cuentan: tras ajustar uno, los atajos deben seguir vivos. */
export const isTextField = (el) => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type !== 'range'));
