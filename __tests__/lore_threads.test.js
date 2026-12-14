import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { STEPS_CONFIG } from '../src/data/stepsConfig.js';
import { LIST_LAYERS } from '../src/data/missingList.js';

// Las búsquedas del lore (quién busca a quién) se cierran por marcas: toda marca que se lee
// tiene que poder ponerse jugando, y todo recurrente tiene que tener su diálogo.
const dir = join(process.cwd(), 'src', 'data', 'dialogues');
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
const dialogues = manifest.files.flatMap(f => JSON.parse(readFileSync(join(dir, f), 'utf8')).dialogues);

const sets = new Set();
const reads = new Map();
const read = (flags, where) => Object.keys(flags || {}).forEach(f => reads.set(f, [...(reads.get(f) || []), where]));
const scan = (o, where) => {
    if (Array.isArray(o)) return o.forEach(x => scan(x, where));
    if (!o || typeof o !== 'object') return;
    if (o.if) read(o.if, where);
    if (o.unless) read(o.unless, where);
    if (o.set) Object.keys(o.set).forEach(f => sets.add(f));
    if (o.onDecision) Object.values(o.onDecision).forEach(a => Object.keys(a).forEach(f => sets.add(f)));
    Object.values(o).forEach(v => scan(v, where));
};
Object.entries(STEPS_CONFIG).forEach(([s, c]) => scan(c, `paso ${s}`));
dialogues.forEach(d => scan(d, d.id));
Object.values(LIST_LAYERS).flatMap(l => l.entries).forEach(e => {
    read(e.strike?.unless, `lista ${e.id}`);
    (e.resolve || []).forEach(r => read(r.when, `búsqueda ${e.id}`));
});

describe('Hilos del lore', () => {
    it('toda marca que decide una línea, un final o un tachón se puede poner jugando', () => {
        expect(reads.size).toBeGreaterThan(10);
        const orphan = [...reads].filter(([f]) => !sets.has(f)).map(([f, w]) => `${f} <- ${w.join(', ')}`);
        expect(orphan).toEqual([]);
    });

    it('toda búsqueda que se cierra jugando usa valores declarados y dice por dónde pasa quien busca', () => {
        const bad = Object.values(LIST_LAYERS).flatMap(l => l.entries).filter(e => e.resolve).flatMap(e => [
            ...(e.hint ? [] : [`${e.id}: sin pista`]),
            ...e.resolve.flatMap(r => Object.entries(r.when).filter(([f, v]) => !(manifest.flags[f] || []).includes(v)).map(([f, v]) => `${e.id}: ${f}=${v}`))
        ]);
        expect(bad).toEqual([]);
    });

    it('todo recurrente de la cola tiene su diálogo', () => {
        const ids = new Set(dialogues.map(d => d.id));
        const missing = Object.entries(STEPS_CONFIG).flatMap(([s, c]) =>
            (c.meta?.cameos || []).flatMap(cm => cm.dialogues.filter(d => !ids.has(d)).map(d => `paso ${s}: ${d}`)));
        expect(missing).toEqual([]);
    });
});
