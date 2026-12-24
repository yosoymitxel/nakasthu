/**
 * POWERGRID.JS
 * Circuito de la avería de energía: un tablero de 12×6 con celdas quemadas; se une la columna IN con la OUT.
 * Regla 2.A: Vanilla JS puro. Funciones sin estado; la vista guarda el camino.
 */
export const COLS = 12;
export const ROWS = 6;
const SIZE = COLS * ROWS;
const MAX_JUMP = 4; // celdas que un arrastre puede saltarse entre dos eventos del puntero

export const isStart = (i) => i % COLS === 0;
export const isEnd = (i) => i % COLS === COLS - 1;

const solvable = (burned) => {
    const seen = new Set();
    const queue = Array.from({ length: ROWS }, (_, r) => r * COLS);
    while (queue.length) {
        const i = queue.pop();
        if (i < 0 || i >= SIZE || seen.has(i) || burned.has(i)) continue;
        if (isEnd(i)) return true;
        seen.add(i);
        queue.push(i - COLS, i + COLS, i + 1);
        if (!isStart(i)) queue.push(i - 1);
    }
    return false;
};

/** Celdas quemadas al azar, nunca en IN ni en OUT. Un tablero sin salida se vuelve a tirar. */
export const createBurned = (count) => {
    const burned = new Set();
    while (burned.size < count) {
        const i = Math.floor(Math.random() * SIZE);
        if (!isStart(i) && !isEnd(i)) burned.add(i);
    }
    return solvable(burned) ? burned : createBurned(count);
};

/** Un paso a una celda vecina. Volver sobre el camino lo recorta; otra celda de IN lo empieza de nuevo. */
export const stepPath = (path, idx, burned) => {
    const last = path[path.length - 1];
    if (idx === last || burned.has(idx)) return path;
    const dr = Math.abs(Math.floor(last / COLS) - Math.floor(idx / COLS)), dc = Math.abs(last % COLS - idx % COLS);
    if (dr + dc !== 1) return isStart(idx) ? [idx] : path;
    const back = path.indexOf(idx);
    return back === -1 ? [...path, idx] : path.slice(0, back + 1);
};

/**
 * Arrastre: el puntero rápido se salta celdas entre dos eventos. Se rellenan en línea, primero por el eje largo,
 * hasta llegar o topar con una quemada. Un salto largo no se rellena: sería resolverlo de un tirón.
 */
export const dragPath = (path, idx, burned) => {
    let next = path;
    for (let guard = 0; guard < MAX_JUMP; guard++) {
        const last = next[next.length - 1];
        if (last === idx || isEnd(last)) return next;
        const dr = Math.floor(idx / COLS) - Math.floor(last / COLS), dc = idx % COLS - last % COLS;
        if (guard === 0 && Math.abs(dr) + Math.abs(dc) > MAX_JUMP) return stepPath(path, idx, burned);
        const step = Math.abs(dc) >= Math.abs(dr) ? Math.sign(dc) : Math.sign(dr) * COLS;
        const moved = stepPath(next, last + step, burned);
        if (moved === next) return next;
        next = moved;
    }
    return next;
};
