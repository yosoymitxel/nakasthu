/**
 * LOREGALLERY.JS (UI)
 * Galería del Archivo: láminas de lugares y objetos, y retratos de los personajes motor.
 * Una lámina se ve en cuanto entra al archivo una de sus entradas; un personaje, en cuanto
 * su nombre aparece en una entrada desbloqueada. Lo bloqueado queda en silueta.
 */
import { html } from '../../utils/html.js';
import { LORE_PLATES } from '../../../data/loreGallery.js';
import { LORE_CORE_CHARACTERS } from '../../../data/loreCharactersConfig.js';
import { LorePlate } from '../../components/LorePlate.js';
import { PixelPortrait } from '../../components/PixelPortrait.js';

const { useState } = React;

// Nombre con el que cada personaje aparece en los textos del archivo
const MENTION = { 'ORVAL D.': 'ORVAL', NAKASTHU: 'NAKASTHU' };

export const LoreGallery = ({ entries, onRead }) => {
    const [open, setOpen] = useState(null);
    const unlockedIds = new Set(entries.map((e) => e.loreId).filter(Boolean));
    const allText = entries.map((e) => e.text || '').join(' ').toUpperCase();
    const plates = LORE_PLATES.map((p) => ({ ...p, unlocked: p.lore.some((id) => unlockedIds.has(id)) }));
    const people = Object.entries(LORE_CORE_CHARACTERS).map(([key, c]) => ({ key, ...c, unlocked: allText.includes(MENTION[key] || key) }));
    const count = (list) => `${list.filter((x) => x.unlocked).length}/${list.length}`;

    return html`
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-10">
            <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mb-4 flex justify-between max-w-5xl mx-auto">
                <span>Lugares y objetos</span><span className="tabular-nums">${count(plates)}</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-5xl mx-auto">
                ${plates.map((p) => html`
                    <button key=${p.id} disabled=${!p.unlocked} onClick=${() => setOpen(p)}
                        className=${`text-left border bg-black/40 transition-colors ${p.unlocked ? 'border-zinc-800 hover:border-cyan-500/50' : 'border-zinc-900 cursor-not-allowed'}`}>
                        <${LorePlate} plate=${p} locked=${!p.unlocked} />
                        <span className=${`block px-2 py-1.5 text-[10px] uppercase tracking-widest truncate ${p.unlocked ? 'text-zinc-300' : 'text-zinc-700'}`}>${p.unlocked ? p.title : '???'}</span>
                    </button>
                `)}
            </div>
            <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mt-8 mb-4 flex justify-between max-w-5xl mx-auto">
                <span>Personas</span><span className="tabular-nums">${count(people)}</span>
            </div>
            <div className="grid grid-cols-4 md:grid-cols-8 gap-3 max-w-5xl mx-auto">
                ${people.map((c) => html`
                    <div key=${c.key} className=${`border p-1.5 ${c.unlocked ? 'border-zinc-800 bg-black/40' : 'border-zinc-900'}`} title=${c.unlocked ? c.title : ''}>
                        <div className=${c.unlocked ? '' : 'brightness-0 opacity-40'}>
                            <${PixelPortrait} seed=${c.key} subject=${{ id: c.key, species: c.species, loreCore: c }} className="w-full h-auto" />
                        </div>
                        <span className=${`block mt-1 text-[9px] uppercase tracking-wider text-center truncate ${c.unlocked ? 'text-zinc-300' : 'text-zinc-700'}`}>${c.unlocked ? c.name : '???'}</span>
                    </div>
                `)}
            </div>
            ${open && html`
                <div className="fixed inset-0 z-[700] bg-black/90 flex items-center justify-center p-4 animate-fade-in" onClick=${() => setOpen(null)}>
                    <div className="w-full max-w-3xl border border-zinc-800 bg-[#050506]" onClick=${(e) => e.stopPropagation()}>
                        <${LorePlate} plate=${open} />
                        <div className="p-4 space-y-3">
                            <h3 className="text-sm md:text-lg font-black uppercase tracking-[0.2em] text-zinc-100">${open.title}</h3>
                            <p className="text-[13px] text-zinc-400 leading-relaxed">${open.caption}</p>
                            <div className="flex flex-wrap gap-2">
                                ${entries.filter((e) => open.lore.includes(e.loreId)).map((e) => html`
                                    <button key=${e.loreId} onClick=${() => { setOpen(null); onRead(e); }}
                                        className="text-[10px] uppercase tracking-widest border border-cyan-900/60 text-cyan-500 px-2.5 py-1.5 hover:bg-cyan-950/30">
                                        Leer ${e.loreId.replace(/^LORE_/, '').replace(/_/g, ' ')}
                                    </button>
                                `)}
                                <button onClick=${() => setOpen(null)} className="ml-auto text-[10px] uppercase tracking-widest border border-zinc-800 text-zinc-400 px-2.5 py-1.5">Cerrar</button>
                            </div>
                        </div>
                    </div>
                </div>
            `}
        </div>
    `;
};
