/** Circuito de la avería de energía: tablero siempre resoluble y arrastres rápidos sin cortes. */
import { describe, it, expect } from 'vitest';
import { createBurned, stepPath, dragPath, isEnd, isStart } from '../src/systems/PowerGrid.js';

const none = new Set();

describe('PowerGrid', () => {
    it('nunca quema la entrada ni la salida', () => {
        for (let i = 0; i < 200; i++) {
            const b = createBurned(10);
            expect(b.size).toBe(10);
            expect([...b].some(c => isStart(c) || isEnd(c))).toBe(false);
        }
    });

    it('paso a paso: avanza a la vecina, recorta al volver y reinicia desde otra entrada', () => {
        expect(stepPath([0], 1, none)).toEqual([0, 1]);
        expect(stepPath([0, 1, 2], 1, none)).toEqual([0, 1]);
        expect(stepPath([0, 1, 2], 24, none)).toEqual([24]);
        const path = [0, 1];
        expect(stepPath(path, 5, none)).toBe(path);
        expect(stepPath(path, 2, new Set([2]))).toBe(path);
    });

    it('arrastre: rellena lo que el puntero se saltó y se para en una quemada', () => {
        expect(dragPath([12], 15, none)).toEqual([12, 13, 14, 15]);
        expect(dragPath([12], 26, none)).toEqual([12, 13, 14, 26]);
        expect(dragPath([12], 15, new Set([14]))).toEqual([12, 13]);
    });

    it('arrastre: un salto de punta a punta no lo resuelve', () => {
        const path = [12];
        expect(dragPath(path, 23, none)).toBe(path);
    });

    it('la fila no se da la vuelta: de la columna 11 no se pasa a la 0 de abajo', () => {
        const path = [10, 11];
        expect(stepPath(path, 12, none)).toEqual([12]); // es otra entrada: empieza de nuevo, no sigue
        expect(dragPath(path, 12, none)).toBe(path);
    });
});
