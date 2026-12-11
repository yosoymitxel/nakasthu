import { describe, it, expect, beforeEach } from 'vitest';
import { state } from '../src/core/State.js';
import { bus } from '../src/core/Bus.js';
import { CONFIG } from '../src/data/gameConfig.js';
import {
    extraction, tierCost, maxAffordable, milestoneMultiplier, productionRate,
    stabilityDrain, injectionCost, offlineGain, formatAmount, emptyExtractors
} from '../src/systems/Extraction.js';

const X = CONFIG.EXTRACTION;

describe('Pozo de extracción', () => {
    beforeEach(() => {
        localStorage.clear();
        state.residue = 0;
        state.residueTotal = 0;
        state.extractors = emptyExtractors();
        state.injections = 0;
        state.energy = 50;
        state.stability = 100;
    });

    it('el coste crece a 1,15 por unidad y la compra en bloque suma la serie', () => {
        expect(tierCost('sonda', 0)).toBe(15);
        expect(tierCost('sonda', 1)).toBe(Math.ceil(15 * 1.15));
        const ten = tierCost('sonda', 0, 10);
        expect(ten).toBe(Math.ceil(15 * (1.15 ** 10 - 1) / 0.15));
    });

    it('maxAffordable nunca supera el presupuesto', () => {
        for (const budget of [0, 14, 15, 100, 5000, 1e6]) {
            const n = maxAffordable('bobina', 3, budget);
            if (n > 0) expect(tierCost('bobina', 3, n)).toBeLessThanOrEqual(budget);
            expect(tierCost('bobina', 3, n + 1)).toBeGreaterThan(budget);
        }
    });

    it('cada hito duplica lo que rinde ese extractor', () => {
        expect(milestoneMultiplier(9)).toBe(1);
        expect(milestoneMultiplier(10)).toBe(2);
        expect(milestoneMultiplier(25)).toBe(4);
        expect(productionRate({ sonda: 10 })).toBeCloseTo(0.2 * 10 * 2);
    });

    it('comprar descuenta residuo y sube el contador; sin fondos no compra', () => {
        state.residue = 100;
        expect(extraction.buy('sonda', 1)).toBe(1);
        expect(state.residue).toBe(85);
        expect(state.extractors.sonda).toBe(1);
        expect(extraction.buy('sifon', 1)).toBe(0);
        expect(state.extractors.sifon).toBe(0);
    });

    it('el hito avisa por el bus', () => {
        state.residue = 1e6;
        const seen = [];
        const h = (d) => seen.push(d);
        bus.on('EXTRACTION_MILESTONE', h);
        extraction.buy('sonda', 10);
        bus.off('EXTRACTION_MILESTONE', h);
        expect(seen).toEqual([{ id: 'sonda', owned: 10 }]);
    });

    it('el tick produce residuo y la carga resta estabilidad, con tope', () => {
        state.extractors = { sonda: 0, bobina: 5, sifon: 0 };
        extraction.tick(1);
        expect(state.residue).toBeCloseTo(7.5);
        expect(state.stability).toBeCloseTo(100 - 20 * X.DRAIN_PER_LOAD);
        expect(stabilityDrain({ sifon: 1000 })).toBe(X.MAX_STABILITY_DRAIN);
    });

    it('inyectar da energía y encarece la siguiente; con el núcleo lleno no hace nada', () => {
        state.residue = 1000;
        expect(extraction.inject()).toBe(true);
        expect(state.energy).toBe(60);
        expect(state.residue).toBe(1000 - injectionCost(0));
        expect(injectionCost(1)).toBeGreaterThan(injectionCost(0));
        state.energy = CONFIG.ENERGY.MAX;
        expect(extraction.inject()).toBe(false);
    });

    it('un corrupto sacrificado deja residuo; un inocente no', () => {
        bus.emit('DECISION_MADE', { subject: { isCorrupt: true }, action: 'sacrifice' });
        expect(state.residue).toBe(X.CORRUPT_RESIDUE);
        bus.emit('DECISION_MADE', { subject: { isCorrupt: false }, action: 'sacrifice' });
        expect(state.residue).toBe(X.CORRUPT_RESIDUE);
    });

    it('con el juego cerrado rinde a media eficiencia y con tope de horas', () => {
        expect(offlineGain(2, 60_000)).toBeCloseTo(2 * 60 * X.OFFLINE.EFFICIENCY);
        expect(offlineGain(1, 48 * 3600_000)).toBeCloseTo(X.OFFLINE.MAX_HOURS * 3600 * X.OFFLINE.EFFICIENCY);
        state.extractors = { sonda: 0, bobina: 2, sifon: 0 };
        state.residue = 10;
        extraction.save(1_000_000);
        const gain = extraction.restore(1_000_000 + 100_000);
        expect(gain).toBeCloseTo(3 * 100 * X.OFFLINE.EFFICIENCY);
        expect(state.residue).toBeCloseTo(10 + gain);
        expect(state.offlineResidue).toBeCloseTo(gain);
    });

    it('un guardado corrupto se ignora', () => {
        localStorage.setItem(X.SAVE_KEY, '{"residue":"mucho"}');
        expect(extraction.restore()).toBe(0);
    });

    it('el reinicio de partida no vacía el pozo', () => {
        state.residue = 321;
        state.extractors = { sonda: 4, bobina: 1, sifon: 0 };
        state.resetState();
        expect(state.residue).toBe(321);
        expect(state.extractors.sonda).toBe(4);
    });

    it('formatea cifras grandes en compacto', () => {
        expect(formatAmount(3.47)).toBe('3,4');
        expect(formatAmount(512.9)).toBe('512');
        expect(formatAmount(12500)).toMatch(/12,5/);
    });
});
