/**
 * EXTRACTION.JS (MOD-12)
 * El Pozo: capa incremental al estilo de los clickers. Los extractores sacan residuo solos,
 * cuestan C_0 · r^n y duplican su rendimiento en cada hito. El residuo compra energía para
 * el núcleo, y cada extractor carga la estabilidad: extraer más pesa más.
 * Encaje en la historia: Drexler o Kamin lo presentan en el paso 6; en la ruta de la Orden
 * bombear suma fe; lo extraído empuja la balanza hacia el CAOS. Vive lo que dura la partida.
 * Regla 2.A: Vanilla JS. Habla con la UI solo por State y Bus.
 */
import { state } from '../core/State.js';
import { bus } from '../core/Bus.js';
import { CONFIG } from '../data/gameConfig.js';
import { factionSystem } from './FactionSystem.js';
import { exposeDebug } from '../utils/debug.js';

const X = CONFIG.EXTRACTION;
const R = X.COST_GROWTH;
const tierOf = (id) => X.TIERS.find(t => t.id === id);
export const emptyExtractors = () => Object.fromEntries(X.TIERS.map(t => [t.id, 0]));

/** Coste de comprar `count` unidades teniendo ya `owned` (suma geométrica). */
export const tierCost = (id, owned, count = 1) => {
    const base = tierOf(id).baseCost * R ** owned;
    return Math.ceil(base * (R ** count - 1) / (R - 1));
};

/** Cuántas unidades se pueden pagar con `budget`. */
export const maxAffordable = (id, owned, budget) => {
    const base = tierOf(id).baseCost * R ** owned;
    let n = Math.floor(Math.log(budget * (R - 1) / base + 1) / Math.log(R));
    while (n > 0 && tierCost(id, owned, n) > budget) n--; // el redondeo de tierCost manda
    return Math.max(0, n);
};

export const milestoneMultiplier = (owned) => 2 ** X.MILESTONES.filter(m => owned >= m).length;
export const nextMilestone = (owned) => X.MILESTONES.find(m => owned < m) ?? null;

export const productionRate = (ex = {}) =>
    X.TIERS.reduce((sum, t) => sum + t.rate * (ex[t.id] || 0) * milestoneMultiplier(ex[t.id] || 0), 0);

export const loadOf = (ex = {}) => X.TIERS.reduce((sum, t) => sum + t.load * (ex[t.id] || 0), 0);
export const stabilityDrain = (ex) => Math.min(X.MAX_STABILITY_DRAIN, loadOf(ex) * X.DRAIN_PER_LOAD);

export const injectionCost = (k) => Math.ceil(X.INJECT.BASE_COST * X.INJECT.GROWTH ** k);
export const pumpYield = (ex) => X.PUMP_BASE + productionRate(ex) * X.PUMP_RATE_SHARE;

class Extraction {
    constructor() {
        this.caosMarks = 0;
        this.introduced = false;
        this.init();
    }

    init() {
        bus.on('STATE_CHANGE:step', (step) => {
            state.injections = 0;
            if (step === X.INTRO_STEP) this.introduce();
        });
        bus.on('DECISION_MADE', ({ subject, action } = {}) => {
            if (action === 'sacrifice' && subject?.isCorrupt) this.add(X.CORRUPT_RESIDUE);
        });
        // Partida nueva (muerte, reinicio, menú): el pozo empieza vacío
        bus.on('SYSTEM_FORCE_RESET', () => this.reset());
        exposeDebug('__NAKASTHU_POZO__', this);
    }

    reset() {
        state.startBatch();
        state.residue = 0;
        state.residueTotal = 0;
        state.extractors = emptyExtractors();
        state.injections = 0;
        state.endBatch();
        this.caosMarks = 0;
        this.introduced = false;
    }

    /** Quien manda en la ruta presenta el pozo por el canal de comunicaciones, una vez por partida. */
    introduce() {
        if (this.introduced) return;
        this.introduced = true;
        const line = X.INTRO[state.storyPath === 1 ? 1 : 0];
        setTimeout(() => bus.emit('DIALOGUE_EMITTED', { ...line, type: 'SYSTEM' }), 2500);
    }

    add(amount) {
        if (!(amount > 0)) return;
        state.residue = (state.residue || 0) + amount;
        state.residueTotal = (state.residueTotal || 0) + amount;
        // Lo que se saca de la grieta la ensancha: empuja la balanza hacia el CAOS
        const marks = Math.floor(state.residueTotal / X.CAOS_EVERY);
        if (marks > this.caosMarks) {
            factionSystem.registerAction('CAOS', marks - this.caosMarks);
            this.caosMarks = marks;
            bus.emit('TERMINAL_PRINT', { text: '[POZO] La grieta se ensancha. La balanza se inclina hacia el CAOS.', type: 'SYSTEM' });
        }
    }

    /** Un segundo de pozo: produce residuo y cobra la carga en estabilidad. Lo llama el GameLoop. */
    tick(seconds = 1) {
        const ex = state.extractors || {};
        this.add(productionRate(ex) * seconds);
        const drain = stabilityDrain(ex) * seconds;
        if (drain > 0) state.stability = Math.max(0, state.stability - drain);
    }

    pump() {
        const gain = pumpYield(state.extractors);
        this.add(gain);
        if (state.storyPath === 1) state.faith = Math.min(100, (state.faith || 0) + X.FAITH_PER_PUMP);
        return gain;
    }

    /** Compra `count` unidades (o 'max'). Devuelve cuántas compró. */
    buy(id, count = 1) {
        if (!tierOf(id)) return 0;
        const ex = { ...emptyExtractors(), ...(state.extractors || {}) };
        const owned = ex[id];
        const residue = state.residue || 0;
        const n = count === 'max' ? maxAffordable(id, owned, residue) : count;
        if (!(n > 0)) return 0;
        const cost = tierCost(id, owned, n);
        if (cost > residue) return 0;
        const before = milestoneMultiplier(owned);
        state.startBatch();
        state.residue = residue - cost;
        state.extractors = { ...ex, [id]: owned + n };
        state.endBatch();
        if (milestoneMultiplier(owned + n) > before) bus.emit('EXTRACTION_MILESTONE', { id, owned: owned + n });
        return n;
    }

    /** Convierte residuo en energía para el núcleo. Cada inyección del turno cuesta más. */
    inject() {
        const cost = injectionCost(state.injections || 0);
        if ((state.residue || 0) < cost || state.energy >= CONFIG.ENERGY.MAX) return false;
        state.startBatch();
        state.residue -= cost;
        state.injections = (state.injections || 0) + 1;
        state.energy = Math.min(CONFIG.ENERGY.MAX, state.energy + X.INJECT.ENERGY);
        state.endBatch();
        return true;
    }
}

export const extraction = new Extraction();

const compact = new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 });
/** 1234 da «1,2 mil». Por debajo de mil, sin decimales salvo en cantidades pequeñas. */
export const formatAmount = (n) => {
    if (!Number.isFinite(n)) return '0';
    if (Math.abs(n) < 10) return (Math.floor(n * 10) / 10).toLocaleString('es-ES');
    if (Math.abs(n) < 1000) return Math.floor(n).toLocaleString('es-ES');
    return compact.format(n);
};
