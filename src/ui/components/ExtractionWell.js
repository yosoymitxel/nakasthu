/**
 * EXTRACTIONWELL.JS (Pozo)
 * Vista del Pozo de extracción: bombeo manual, extractores con coste exponencial,
 * hitos que duplican y la inyección de energía al núcleo. La lógica vive en Extraction.js.
 */
import { html } from '../utils/html.js';
import { bus } from '../../core/Bus.js';
import { CONFIG } from '../../data/gameConfig.js';
import { useGameState } from '../hooks/useGameState.js';
import { Icon } from '../shared/Icon.js';
import { sfx, floatText, animate } from '../juice.js';
import {
    extraction, tierCost, maxAffordable, productionRate, stabilityDrain, injectionCost,
    nextMilestone, milestoneMultiplier, formatAmount
} from '../../systems/Extraction.js';

const { useState, useEffect, useRef, memo } = React;
const X = CONFIG.EXTRACTION;
const MODES = [1, 10, 'max'];

// Ruta técnica en ámbar; la de la Orden en púrpura, como el resto de su interfaz.
const TONES = {
    tech: {
        count: 'text-amber-400', bar: 'bg-amber-600/70', big: 'text-amber-400', hex: '#fbbf24',
        buy: 'border-amber-600/60 text-amber-300 hover:bg-amber-900/30',
        pump: 'border-amber-700/60 bg-amber-950/30 text-amber-300 hover:bg-amber-900/40 active:bg-amber-800/40',
        inject: 'border-amber-500/70 text-amber-200 hover:bg-amber-900/40'
    },
    sect: {
        count: 'text-purple-400', bar: 'bg-purple-600/70', big: 'text-purple-300', hex: '#c084fc',
        buy: 'border-purple-600/60 text-purple-300 hover:bg-purple-900/30',
        pump: 'border-purple-700/60 bg-purple-950/30 text-purple-300 hover:bg-purple-900/40 active:bg-purple-800/40',
        inject: 'border-purple-500/70 text-purple-200 hover:bg-purple-900/40'
    }
};

/** La grieta: anillos que respiran y un líquido que sube con lo que hay en el pozo. */
const Rift = ({ color, level }) => {
    const h = Math.round(4 + level * 26);
    return html`
        <svg viewBox="0 0 64 40" className="w-20 h-12" aria-hidden="true">
            <ellipse cx="32" cy="20" rx="30" ry="17" fill="none" stroke=${color} strokeOpacity="0.25" />
            <ellipse className="rift-ring" cx="32" cy="20" rx="24" ry="13" fill="none" stroke=${color} strokeWidth="1.2" />
            <ellipse className="rift-ring r2" cx="32" cy="20" rx="17" ry="9" fill="none" stroke=${color} strokeWidth="1" />
            <ellipse className="rift-ring r3" cx="32" cy="20" rx="10" ry="5" fill="none" stroke=${color} strokeWidth="0.8" />
            <clipPath id="rift-clip"><ellipse cx="32" cy="20" rx="30" ry="17" /></clipPath>
            <rect className="rift-level" x="0" y=${38 - h} width="64" height=${h} fill=${color} fillOpacity="0.28" clipPath="url(#rift-clip)" />
            <path d="M30 6 L33 14 L29 20 L34 27 L31 35" fill="none" stroke="#e4e4e7" strokeOpacity="0.7" strokeWidth="0.8" />
        </svg>
    `;
};

const TierRow = ({ tier, owned, residue, mode, sect, tone, onBuy }) => {
    const n = mode === 'max' ? Math.max(1, maxAffordable(tier.id, owned, residue)) : mode;
    const cost = tierCost(tier.id, owned, n);
    const can = cost <= residue;
    const next = nextMilestone(owned);
    const prev = X.MILESTONES.filter(m => m <= owned).pop() || 0;
    const progress = next ? (owned - prev) / (next - prev) : 1;
    const mult = milestoneMultiplier(owned);
    return html`
        <li className="grid grid-cols-[1fr_auto] items-center gap-x-2 py-1.5 border-b border-zinc-800/70 last:border-0">
            <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                    <span className="text-[11px] font-bold text-zinc-200 uppercase tracking-wider">${sect ? tier.sectarianName : tier.name}</span>
                    <span key=${owned} className=${`feel-pop text-[11px] font-black tabular-nums ${tone.count}`}>${owned}</span>
                    ${mult > 1 && html`<span className="text-[9px] text-emerald-400 font-bold">×${mult}</span>`}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="h-1 flex-1 bg-zinc-900 overflow-hidden" title=${next ? `Con ${next} rinde el doble` : 'Todos los hitos'}>
                        <div className=${`h-full transition-[width] duration-300 ${tone.bar}`} style=${{ width: `${Math.round(progress * 100)}%` }}></div>
                    </div>
                    <span className="text-[9px] text-zinc-500 tabular-nums whitespace-nowrap">
                        ${next ? `${owned}/${next}` : 'máx'} · ${formatAmount(tier.rate * mult)}/s c/u
                    </span>
                </div>
            </div>
            <button
                className=${`min-w-[4.5rem] px-2 py-1 border text-[10px] font-bold tabular-nums transition-colors ${can ? tone.buy : 'border-zinc-800 text-zinc-600 cursor-not-allowed'}`}
                disabled=${!can}
                onClick=${(e) => onBuy(tier.id, mode, e.currentTarget)}
                aria-label=${`Comprar ${n} ${tier.name} por ${cost} de residuo`}
            >
                +${n} · ${formatAmount(cost)}
            </button>
        </li>
    `;
};

export const ExtractionWell = memo(() => {
    const residue = useGameState('residue') || 0;
    const extractors = useGameState('extractors') || {};
    const injections = useGameState('injections') || 0;
    const energy = useGameState('energy');
    const sect = useGameState('storyPath') === 1;
    const tone = TONES[sect ? 'sect' : 'tech'];
    const [mode, setMode] = useState(1);
    const pumpRef = useRef(null);
    const wellRef = useRef(null);

    const rate = productionRate(extractors);
    const drain = stabilityDrain(extractors);
    const injectCost = injectionCost(injections);
    const canInject = residue >= injectCost && energy < CONFIG.ENERGY.MAX;

    useEffect(() => {
        const onMilestone = () => {
            sfx('achievement');
            animate(wellRef.current, { filter: ['brightness(1)', 'brightness(1.8)', 'brightness(1)'] }, { duration: 0.5 });
        };
        bus.on('EXTRACTION_MILESTONE', onMilestone);
        return () => bus.off('EXTRACTION_MILESTONE', onMilestone);
    }, []);

    const pump = () => {
        const gain = extraction.pump();
        sfx('pump');
        floatText(pumpRef.current, `+${formatAmount(gain)}`, tone.hex);
        animate(wellRef.current, { scale: [1, 0.97, 1] }, { duration: 0.18 });
    };
    const buy = (id, m, el) => {
        const n = extraction.buy(id, m);
        if (n > 0) { sfx('scanDone'); floatText(el, `+${n}`, tone.hex); }
        else sfx('error');
    };
    const inject = (e) => {
        const el = e.currentTarget;
        if (extraction.inject()) { sfx('pass'); floatText(el, `+${X.INJECT.ENERGY} energía`, tone.hex); }
        else sfx('error');
    };

    return html`
        <div className="flex flex-col h-full w-full p-3 gap-2 font-mono bg-black/40 overflow-y-auto" data-testid="extraction-well">
            <div className="flex items-stretch gap-2">
                <button
                    ref=${pumpRef}
                    onClick=${pump}
                    onKeyDown=${(e) => { if (e.repeat) e.preventDefault(); }}
                    className=${`shrink-0 w-24 py-1.5 flex flex-col items-center justify-center border ${tone.pump}`}
                    aria-label="Bombear el pozo"
                >
                    <${Rift} color=${tone.hex} level=${Math.min(1, Math.log10(residue + 1) / 5)} />
                    <span className="text-[9px] font-black tracking-widest mt-1">BOMBEAR</span>
                </button>
                <div ref=${wellRef} className="flex-1 min-w-0 flex flex-col justify-center">
                    <span className="text-[9px] text-zinc-500 uppercase tracking-widest">${sect ? 'Ofrendas del pozo' : 'Residuo del pozo'}</span>
                    <span className=${`text-2xl font-black leading-none tabular-nums ${tone.big}`}>${formatAmount(residue)}</span>
                    <span className="text-[10px] text-zinc-400 tabular-nums mt-0.5">
                        +${formatAmount(rate)}/s
                        ${drain > 0 && html`<span className="text-red-400 ml-1.5">−${drain.toLocaleString('es-ES', { maximumFractionDigits: 2 })} estabilidad/s</span>`}
                    </span>
                </div>
            </div>

            <div className="flex items-center justify-between">
                <span className="text-[9px] text-zinc-500 uppercase tracking-widest">${sect ? 'Instrumentos' : 'Extractores'}</span>
                <div className="flex border border-zinc-800" role="group" aria-label="Cantidad a comprar">
                    ${MODES.map(m => html`
                        <button key=${m} onClick=${() => setMode(m)} aria-pressed=${mode === m}
                            className=${`px-1.5 py-0.5 text-[9px] font-bold ${mode === m ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}>
                            ${m === 'max' ? 'MÁX' : `×${m}`}
                        </button>
                    `)}
                </div>
            </div>

            <ul className="flex flex-col">
                ${X.TIERS.map(t => html`<${TierRow} key=${t.id} tier=${t} owned=${extractors[t.id] || 0} residue=${residue} mode=${mode} sect=${sect} tone=${tone} onBuy=${buy} />`)}
            </ul>

            <button
                onClick=${inject}
                disabled=${!canInject}
                className=${`mt-auto flex items-center justify-between gap-2 px-2 py-1.5 border text-[10px] font-bold uppercase tracking-wider ${canInject ? tone.inject : 'border-zinc-800 text-zinc-600 cursor-not-allowed'}`}
            >
                <span className="flex items-center gap-1.5"><${Icon} name="zap" tone=${canInject ? 'energy' : 'muted'} /> ${sect ? 'Verter en el altar' : 'Inyectar al núcleo'} +${X.INJECT.ENERGY}</span>
                <span className="tabular-nums">${formatAmount(injectCost)}</span>
            </button>
        </div>
    `;
});
