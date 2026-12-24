import { describe, it, expect } from 'vitest';
import { isTyping } from '../src/utils/inputUtils.js';

describe('isTyping', () => {
    it('un mando deslizante con el foco no apaga los atajos; un campo de texto sí', () => {
        expect(isTyping({ tagName: 'INPUT', type: 'range' })).toBe(false);
        expect(isTyping({ tagName: 'INPUT', type: 'text' })).toBe(true);
        expect(isTyping({ tagName: 'TEXTAREA' })).toBe(true);
        expect(isTyping({ tagName: 'BUTTON' })).toBe(false);
        expect(isTyping(null)).toBe(false);
    });
});
