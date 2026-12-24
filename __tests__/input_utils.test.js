import { describe, it, expect } from 'vitest';
import { isTextField } from '../src/utils/inputUtils.js';

describe('isTextField', () => {
    it('un mando deslizante con el foco no apaga los atajos; un campo de texto sí', () => {
        expect(isTextField({ tagName: 'INPUT', type: 'range' })).toBe(false);
        expect(isTextField({ tagName: 'INPUT', type: 'text' })).toBe(true);
        expect(isTextField({ tagName: 'TEXTAREA' })).toBe(true);
        expect(isTextField({ tagName: 'BUTTON' })).toBe(false);
        expect(isTextField(null)).toBe(false);
    });
});
