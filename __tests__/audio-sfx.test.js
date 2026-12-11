import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/ui/juice.js', () => ({ sfx: vi.fn(), soundOn: () => true }));
const { sfx } = await import('../src/ui/juice.js');
const { audio } = await import('../src/core/Audio.js');
const { bus } = await import('../src/core/Bus.js');

describe('Efectos sintetizados', () => {
    it('la terminal teclea con ZzFX y agrupa líneas seguidas', async () => {
        await audio.init();
        bus.emit('TERMINAL_PRINT', 'a');
        bus.emit('TERMINAL_PRINT', 'b');
        expect(sfx).toHaveBeenCalledTimes(1);
        expect(sfx).toHaveBeenCalledWith('type');
    });

    it('el error crítico suena con la alarma sintetizada', () => {
        bus.emit('CRITICAL_ERROR_FEEDBACK');
        expect(sfx).toHaveBeenLastCalledWith('alarm');
    });
});
