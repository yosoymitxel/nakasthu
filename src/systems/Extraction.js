/**
 * EXTRACTION.JS (MOD-12)
 * El Pozo: capa incremental al estilo de los clickers. Los extractores sacan residuo solos,
 * cuestan C_0 · r^n y duplican su rendimiento en cada hito. El residuo compra energía para
 * el núcleo, y cada extractor carga la estabilidad: extraer más pesa más.
 * Regla 2.A: Vanilla JS. Habla con la UI solo por State y Bus.
 */
import { state } from '../core/State.js';
import { bus } from '../core/Bus.js';
import { CONFIG } from '../data/gameConfig.js';
import { storageGetJSON, storageSet } from '../utils/storage.js';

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

/** Lo que rinde el pozo mientras nadie mira: a media eficiencia y con tope de horas. */
export const offlineGain = (rate, elapsedMs) => {
    const secs = Math.min(Math.max(0, elapsedMs), X.OFFLINE.MAX_HOURS * 3600_000) / 1000;
    return rate * secs * X.OFFLINE.EFFICIENCY;
};

const isValidSave = (d) => d && typeof d === 'object' && Number.isFinite(d.residue) && d.extractors && typeof d.extractors === 'object';

class Extraction {
    constructor() {
        this.saveTimer = 0;
        this.init();
    }

    init() {
        this.restore();
        bus.on('STATE_CHANGE:step', () => { state.injections = 0; });
        bus.on('DECISION_MADE', ({ subject, action } = {}) => {
            if (action === 'sacrifice' && subject?.isCorrupt) this.add(X.CORRUPT_RESIDUE);
        });
        if (typeof window !== 'undefined') {
            window.addEventListener?.('pagehide', () => this.save());
            window.__NAKASTHU_POZO__ = this;
        }
    }

    /** Carga el pozo guardado y le suma lo que extrajo mientras el juego estuvo cerrado. */
    restore(now = Date.now()) {
        const saved = storageGetJSON(X.SAVE_KEY, null, isValidSave);
        if (!saved) return 0;
        const extractors = { ...emptyExtractors() };
        for (const t of X.TIERS) extractors[t.id] = Math.max(0, Math.floor(saved.extractors[t.id] || 0));
        const gain = offlineGain(productionRate(extractors), now - (saved.timestamp || now));
        state.extractors = extractors;
        state.residue = Math.max(0, saved.residue) + gain;
        state.residueTotal = Math.max(0, saved.residueTotal || 0) + gain;
        state.offlineResidue = gain;
        return gain;
    }

    save(now = Date.now()) {
        storageSet(X.SAVE_KEY, JSON.stringify({
            residue: state.residue || 0,
            residueTotal: state.residueTotal || 0,
            extractors: state.extractors || emptyExtractors(),
            timestamp: now
        }));
    }

    add(amount) {
        if (!(amount > 0)) return;
        state.residue = (state.residue || 0) + amount;
        state.residueTotal = (state.residueTotal || 0) + amount;
    }

    /** Un segundo de pozo: produce residuo y cobra la carga en estabilidad. Lo llama el GameLoop. */
    tick(seconds = 1) {
        const ex = state.extractors || {};
        this.add(productionRate(ex) * seconds);
        const drain = stabilityDrain(ex) * seconds;
        if (drain > 0) state.stability = Math.max(0, state.stability - drain);
        this.saveTimer += seconds;
        if (this.saveTimer >= 10) { this.saveTimer = 0; this.save(); }
    }

    pump() {
        const gain = pumpYield(state.extractors);
        this.add(gain);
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
        this.save();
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
