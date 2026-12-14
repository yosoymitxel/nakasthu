/**
 * La sacudida del tablero no puede pasar de su tope (9 px) aunque los fotogramas lleguen con marcas
 * de tiempo anteriores al golpe, como pasa en móviles cargados: antes el trauma crecía sin control.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

let frames = [];
const realRaf = globalThis.requestAnimationFrame;
let shake;

beforeAll(async () => {
    globalThis.React = { useState: () => [null, () => {}], useEffect: () => {}, useRef: (v) => ({ current: v }) };
    globalThis.requestAnimationFrame = (cb) => { frames.push(cb); return frames.length; };
    ({ shake } = await import('../src/ui/components/FeelLayer.js'));
});
afterAll(() => { globalThis.requestAnimationFrame = realRaf; });

const px = (name) => Math.abs(parseFloat(document.documentElement.style.getPropertyValue(name) || '0'));

describe('Sacudida', () => {
    it('no supera 9 px con fotogramas de marca atrasada', () => {
        const t0 = performance.now();
        shake(0.85);
        let max = 0;
        // Cada fotograma llega 300 ms "antes" del anterior: el dt negativo era lo que inflaba el trauma
        for (let i = 0; i < 40 && frames.length; i++) {
            const cb = frames.shift();
            cb(t0 - 300 * (i + 1));
            if (i % 5 === 0) shake(0.85);
            max = Math.max(max, px('--shake-x'));
        }
        expect(max).toBeLessThanOrEqual(9);
    });
});
