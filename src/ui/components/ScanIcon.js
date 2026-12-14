/**
 * SCANICON.JS
 * Icono pixel art del escaneo que generó un registro del Archivo. Sin tipo reconocido, no pinta nada.
 */
import { html } from '../utils/html.js';
import { scanTypeOf, scanIconSrc } from '../../data/scanIcons.js';

export const ScanIcon = ({ entry, className = '' }) => {
    const type = scanTypeOf(entry);
    if (!type) return null;
    return html`<img src=${scanIconSrc(type)} alt="" width="24" height="24" loading="lazy" draggable="false"
        className=${`pixel-art block shrink-0 ${className}`} />`;
};
