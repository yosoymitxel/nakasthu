/**
 * MISSINGLISTVIEW.JS
 * LA LISTA (MissingList.js): vista corta en el panel del archivo y la lista entera, capa por capa.
 */
import { html } from '../utils/html.js';
import { LIST_LAYERS } from '../../data/missingList.js';
import { Modal } from './Verdicts.js';

// Pista de quien busca, del libro: las partidas guardadas no la llevan.
const HINTS = Object.fromEntries(Object.values(LIST_LAYERS).flatMap(l => l.entries).filter(b => b.hint).map(b => [b.id, b.hint]));

/** Estado de una búsqueda que se cierra jugando: pendiente (con pista), en curso o resuelta. */
const Search = ({ e }) => {
    if (e.resolved) return html`
        <span className=${`ml-state ${e.resolved.closed ? 'done' : 'open'}`}>${e.resolved.closed ? 'Resuelta' : 'En curso'}</span>
        <span className="ml-res">${e.resolved.note}</span>`;
    if (!HINTS[e.id] || e.gone || e.struck) return null;
    return html`
        <span className="ml-state open">Pendiente</span>
        <span className="ml-res">${HINTS[e.id]}</span>`;
};

const Row = ({ e, short }) => html`
    <li className=${`ml-row ${e.struck ? 'struck' : ''} ${e.gone ? 'gone' : ''} ${e.mine ? 'mine' : ''}`}>
        <span className="ml-name">${e.name}</span>
        ${e.tag && html`<span className="ml-tag">${e.tag}</span>`}
        <${Search} e=${e} />
        ${!short && e.who && html`<span className="ml-who">${e.who}</span>`}
        ${e.note && html`<span className="ml-note">${e.note}</span>`}
        ${e.struck && e.strikeNote && html`<span className="ml-strike">${e.strikeNote}</span>`}
    </li>
`;

/** Lo último que se ha escrito: arriba lo más reciente. */
export const MissingListPreview = ({ list, onOpen }) => html`
    <div className="flex flex-col h-full min-h-0">
        <ul className="ml-list flex-1 min-h-0 overflow-y-auto custom-scrollbar">
            ${list.slice(-8).reverse().map(e => html`<${Row} key=${e.id} e=${e} short />`)}
        </ul>
        <button className="ml-open" onClick=${onOpen}>Leer la lista entera</button>
    </div>
`;

const searchCount = (list) => {
    const mine = list.filter(e => HINTS[e.id]);
    return { total: mine.length, done: mine.filter(e => e.resolved?.closed).length };
};

export const MissingListModal = ({ list, onClose }) => {
    const { total, done } = searchCount(list);
    return html`
    <${Modal} label="La lista · quién busca a quién" onClose=${onClose}>
        ${total > 0 && html`<p className="ml-searches">Búsquedas que pasan por tu consola: <b>${done} de ${total}</b> resueltas. Se cierran con lo que decides con quien busca.</p>`}
        ${Object.entries(LIST_LAYERS).map(([step, layer]) => {
            const rows = list.filter(e => e.step === Number(step));
            if (!rows.length) return null;
            const book = rows.filter(e => !e.mine), mine = rows.filter(e => e.mine);
            return html`
                <section key=${step} className="ml-layer">
                    <h3 className="ml-where">${layer.where}</h3>
                    ${layer.kamin && html`<p className="ml-kamin">${layer.kamin}</p>`}
                    <ul className="ml-list">${book.map(e => html`<${Row} key=${e.id} e=${e} />`)}</ul>
                    ${mine.length > 0 && html`
                        <h4 className="ml-sub">De tu consola · ${mine.length}</h4>
                        <ul className="ml-list">${mine.map(e => html`<${Row} key=${e.id} e=${e} />`)}</ul>
                    `}
                </section>
            `;
        })}
    <//>
`;
};
