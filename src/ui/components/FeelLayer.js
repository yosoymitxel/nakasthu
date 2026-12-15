/**
 * FEELLAYER.JS
 * Respuesta sensorial a los eventos del motor, en tres niveles (leve / medio / fuerte):
 * sacudida por trauma que decae, sello de veredicto y aviso de error. Solo capa visual:
 * no toca el estado. Se apaga con "Reducir efectos" o con prefers-reduced-motion.
 */
import { html } from '../utils/html.js';
import { bus } from '../../core/Bus.js';
import { useGameState } from '../hooks/useGameState.js';
import { state } from '../../core/State.js';
import { sfx, floatText, dismissPortrait, animate } from '../juice.js';
import { CONFIG } from '../../data/gameConfig.js';

const { useState, useEffect, useRef } = React;

const KEY = 'nakasthu_reduce_fx';
export const fxReduced = () => {
    try {
        return localStorage.getItem(KEY) === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch { return false; }
};
export const setFxReduced = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* sin almacenamiento */ } };

// Sacudida = trauma². Los golpes suman en vez de reiniciar, y decae en tiempo real.
let trauma = 0, raf = 0, last = 0, phase = 0;
const TOUCH = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;
const root = document.documentElement;
// La marca de rAF es el inicio del fotograma y puede ser anterior al performance.now() con que arrancó
// la sacudida: con fotogramas lentos (móvil cargado) el dt salía negativo y el trauma subía en vez de
// bajar, hasta 4-5 veces el tope (40 px de tablero desplazado). dt nunca negativo y trauma nunca > 1.
const step = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = Math.max(last, now);
    trauma = Math.min(1, Math.max(0, trauma - 1.8 * dt));
    phase += dt * 30;
    const s = trauma * trauma;
    const amp = TOUCH ? 0.5 : 1; // en un teléfono la pantalla es chica: medio recorrido basta
    root.style.setProperty('--shake-x', `${(9 * amp * s * Math.sin(phase * 1.7)).toFixed(2)}px`);
    root.style.setProperty('--shake-y', `${(6 * amp * s * Math.sin(phase * 2.3)).toFixed(2)}px`);
    if (trauma > 0) raf = requestAnimationFrame(step);
    else { raf = 0; root.style.removeProperty('--shake-x'); root.style.removeProperty('--shake-y'); }
};
// `cap`: tope del golpe. Lo rutinario (escanear, sentenciar) no pasa de un temblor leve aunque se repita
// muy seguido: con spam sumaba hasta 9 px y movía los botones bajo el dedo.
export const shake = (amount, cap = 1) => {
    if (fxReduced()) return;
    trauma = Math.max(trauma, Math.min(cap, trauma + amount));
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
};

const TIER = { medium: 0.5, large: 0.85 };

export const FeelLayer = () => {
    const storyPath = useGameState('storyPath') || 0;
    const errors = useGameState('judgmentErrors');
    const prevErrors = useRef(errors);
    const [stamp, setStamp] = useState(null); // { id, text, tone }
    const sect = storyPath === 1;

    const show = (text, tone, ms = 1100) => {
        const id = Date.now();
        setStamp({ id, text, tone });
        setTimeout(() => setStamp(s => (s?.id === id ? null : s)), ms);
    };

    useEffect(() => {
        // Lo rutinario (escanear, decidir) no mueve el tablero: el sello, el sonido y el retrato ya lo marcan.
        // Con cada dictamen el tablero entero temblaba y en móvil se sentía como si se cayera.
        const onScan = () => sfx('scanDone');
        const onScanStart = () => sfx('scan');
        const onDecision = ({ action }) => {
            const kill = /SACRIF/i.test(action || '');
            sfx(kill ? 'kill' : 'pass');
            dismissPortrait(document.querySelector('.mod-C_MAIN canvas.pixel-art'), kill ? 'kill' : 'pass');
            show(kill ? (sect ? 'ENTREGADO' : 'REASIGNADO') : (sect ? 'CONSAGRADO' : 'AUTORIZADO'), kill ? 'kill' : 'pass');
        };
        const onQuota = () => { shake(TIER.medium); sfx('quota'); show(sect ? 'COSECHA COMPLETA' : 'CUOTA CUMPLIDA', 'quota', 1600); };
        const onThreat = () => { shake(TIER.medium); sfx('alarm'); };
        // El eclipse cuadruplica el gasto de energía: se anuncia, no solo se tiñe
        const onEclipse = () => {
            const x = Math.round(CONFIG.ENERGY.ECLIPSE_DRAIN / CONFIG.ENERGY.TICK_DRAIN);
            shake(TIER.medium); sfx('alarm'); show(`${sect ? 'VELO CÓSMICO' : 'ECLIPSE'} · ENERGÍA ×${x}`, 'kill', 2200);
        };
        const onEmergency = () => {
            sfx('alarm');
            animate(document.querySelector('.mod-C_FOOTER'), { x: [0, -6, 6, -4, 4, 0] }, { duration: 0.4 });
        };
        const onUnlock = () => sfx('unlock');
        const onAchievement = () => sfx('achievement');
        const onSubject = () => sfx('whoosh');

        bus.on('SCAN_COMPLETED', onScan);
        bus.on('SCAN_STARTED', onScanStart);
        bus.on('EMERGENCY_START', onEmergency);
        bus.on('MODULE_UNLOCKED', onUnlock);
        bus.on('ACHIEVEMENT_UNLOCKED', onAchievement);
        bus.on('NEW_SUBJECT_DETECTED', onSubject);
        bus.on('DECISION_MADE', onDecision);
        bus.on('QUOTA_MET', onQuota);
        bus.on('PORTAL_ANOMALY', onThreat);
        bus.on('ECLIPSE_START', onEclipse);
        bus.on('RIOT_EVENT', onThreat);
        bus.on('SABOTAGE_TRIGGERED', onThreat);
        return () => {
            bus.off('SCAN_COMPLETED', onScan);
            bus.off('SCAN_STARTED', onScanStart);
            bus.off('EMERGENCY_START', onEmergency);
            bus.off('MODULE_UNLOCKED', onUnlock);
            bus.off('ACHIEVEMENT_UNLOCKED', onAchievement);
            bus.off('NEW_SUBJECT_DETECTED', onSubject);
            bus.off('DECISION_MADE', onDecision);
            bus.off('QUOTA_MET', onQuota);
            bus.off('PORTAL_ANOMALY', onThreat);
            bus.off('ECLIPSE_START', onEclipse);
            bus.off('RIOT_EVENT', onThreat);
            bus.off('SABOTAGE_TRIGGERED', onThreat);
        };
    }, [sect]);

    // Un error de juicio pisa al sello del veredicto: es lo que el jugador tiene que ver
    useEffect(() => {
        if (errors > prevErrors.current) {
            shake(TIER.large);
            sfx('error');
            show(sect ? 'JUICIO PROFANO' : 'ERROR DE JUICIO', 'error', 1500);
        }
        prevErrors.current = errors;
    }, [errors]);

    // Cambios bruscos de energía o estabilidad salen como cifra flotante junto a su barra
    const energy = useGameState('energy');
    const stability = useGameState('stability');
    const prev = useRef({ energy, stability });
    useEffect(() => {
        for (const [key, value, color] of [['energy', energy, '#fbbf24'], ['stability', stability, '#f87171']]) {
            const delta = Math.round(value - prev.current[key]);
            if (Math.abs(delta) >= 2 && state.gameStatus === 'PLAYING') {
                floatText(document.querySelector(`[data-stat="${key}"]`), `${delta > 0 ? '+' : '−'}${Math.abs(delta)}`, delta > 0 ? '#34d399' : color);
            }
            prev.current[key] = value;
        }
    }, [energy, stability]);

    if (!stamp) return null;
    return html`
        <div className="feel-stamp-wrap" aria-live="assertive">
            <div key=${stamp.id} className=${`feel-stamp ${stamp.tone} ${fxReduced() ? 'still' : ''}`}>${stamp.text}</div>
        </div>
    `;
};
