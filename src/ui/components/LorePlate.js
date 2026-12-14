/**
 * LOREPLATE.JS
 * Lámina pixel art de una entrada de lore (o de una lámina por id). Sin lámina, no pinta nada.
 */
import { html } from '../utils/html.js';
import { plateForLore, plateSrc } from '../../data/loreGallery.js';

export const LorePlate = ({ loreId, plate, className = '', locked = false }) => {
    const p = plate || plateForLore(loreId);
    if (!p) return null;
    return html`<img src=${plateSrc(p)} alt=${locked ? 'Lámina bloqueada' : p.title} width="120" height="72" loading="lazy" draggable="false"
        className=${`pixel-art block w-full h-auto ${locked ? 'grayscale brightness-[.3] blur-[1px]' : ''} ${className}`} />`;
};
