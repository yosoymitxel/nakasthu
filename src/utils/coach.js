import { state } from '../core/State.js';
import { storageGet } from './storage.js';

// Guía en vivo del primer turno jugable (paso 4) hasta completar 2 sentencias.
export const COACH_STEP = 4;
export const COACH_KEY = 'nakasthu_coach_done';
export const isCoachActive = () =>
    state.currentStep === COACH_STEP &&
    storageGet(COACH_KEY) !== 'true' &&
    storageGet('nakasthu_skip_tutorials') !== 'true';
