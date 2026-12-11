/**
 * TITLESCREEN.JS
 * Ambiente de la pantalla inicial: grieta que late tras el título, brasas que suben,
 * marco de visor, registro de arranque y reloj del sector. Todo es decorado (aria-hidden):
 * los botones y el título siguen en Layout.js. Las animaciones viven en grid.css y se apagan
 * con prefers-reduced-motion.
 */
import { html } from '../utils/html.js';

const { useEffect, useState, memo } = React;

// Pseudoaleatorio fijo: las brasas no cambian de sitio en cada render
const rand = (i, k) => {
    const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
};
const EMBERS = Array.from({ length: 26 }, (_, i) => ({
    left: `${(rand(i, 1) * 100).toFixed(1)}%`,
    size: 2 + Math.round(rand(i, 2) * 3),
    delay: `${(rand(i, 3) * -14).toFixed(1)}s`,
    dur: `${(9 + rand(i, 4) * 9).toFixed(1)}s`,
    drift: `${((rand(i, 5) - 0.5) * 80).toFixed(0)}px`,
    tone: rand(i, 6) < 0.35 ? 'cyan' : 'amber'
}));

const BOOT = [
    ['ENLACE ORBITAL', 'OK', 'ok'],
    ['NÚCLEO DEL BASTIÓN', '99%', 'ok'],
    ['CUOTA DE BIOMASA', 'PENDIENTE', 'dim'],
    ['FIRMA DEL MONOLITO', 'INESTABLE', 'warn'],
    ['ZHYR_OS v2.0.4', 'EN ESPERA', 'ok']
];

const Clock = () => {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(id);
    }, []);
    return now.toLocaleTimeString('es', { hour12: false });
};

export const TitleAmbience = memo(({ active }) => html`
    <div className="title-ambience" aria-hidden="true">
        <div className="title-rift"><span></span></div>
        <div className="title-embers">
            ${EMBERS.map((e, i) => html`<i key=${i} className=${`ember ${e.tone}`} style=${{ left: e.left, width: e.size, height: e.size, animationDelay: e.delay, animationDuration: e.dur, '--drift': e.drift }}></i>`)}
        </div>
        <div className="title-scan"></div>
        <div className="title-frame"><b></b><b></b><b></b><b></b></div>
        <div className="title-readout">
            <span>SECTOR ZHYR · 14°S</span>
            <span className="title-clock">${active ? html`<${Clock} />` : '--:--:--'}</span>
        </div>
        <ol className="title-boot">
            ${BOOT.map(([label, value, tone], i) => html`
                <li key=${label} style=${{ '--i': i }}><span>${label}</span><em className=${tone}>${value}</em></li>
            `)}
        </ol>
    </div>
`);
