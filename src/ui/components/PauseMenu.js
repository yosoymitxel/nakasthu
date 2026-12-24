/**
 * PAUSEMENU.JS
 * Menú de pausa: el mismo en turno, cinemática y mecánica, con todo lo que el jugador
 * necesita sin buscarlo en los paneles (manual, archivo, ajustes, logros).
 */
import { html } from '../utils/html.js';
import { state } from '../../core/State.js';
import { bus } from '../../core/Bus.js';
import { useGameState } from '../hooks/useGameState.js';
import { gameSequencer } from '../../systems/GameSequencer.js';
import { persistenceManager } from '../../systems/PersistenceManager.js';
import { STEPS_CONFIG } from '../../data/stepsConfig.js';
import { openManual } from './ControlPanel.js';

const { useState, useEffect, useRef } = React;

const TONES = {
    amber: 'border-amber-900/30 text-amber-600 hover:bg-amber-900/10',
    emerald: 'border-emerald-900/30 text-emerald-600 hover:bg-emerald-900/10',
    red: 'border-red-900/30 text-red-500 hover:bg-red-900/10',
    zinc: 'border-zinc-800 text-zinc-400 hover:bg-zinc-900/40 hover:text-zinc-200'
};

const Item = ({ tone = 'zinc', wide = false, onClick, disabled = false, title, children }) => html`
    <button onClick=${onClick} disabled=${disabled} title=${title}
        className=${`${wide ? 'col-span-2' : ''} px-3 py-2 border transition-all uppercase tracking-widest text-[10px] disabled:opacity-40 ${TONES[tone]}`}>
        ${children}
    </button>
`;

export const openSettings = () => bus.emit('UI_MODAL_OPEN', { title: 'CONFIGURACIÓN', content: 'AJUSTES TÉCNICOS DEL NÚCLEO BASTIÓN.' });

export const PauseMenu = ({ onAchievements }) => {
    const currentStep = useGameState('currentStep');
    const talking = !!useGameState('activeDialogue');
    const [saved, setSaved] = useState(false);
    // El foco entra en la pausa: si se quedaba en el botón de detrás, Intro seguía jugando (el Pozo bombeaba)
    const box = useRef(null);
    useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
    const inShift = STEPS_CONFIG[currentStep]?.type === 'gameplay' && !state.stepIntro;
    const resume = () => { state.isPaused = false; };

    return html`
        <div className="modal-overlay">
            <div ref=${box} tabIndex="-1" className="pause-menu outline-none bg-zinc-950 border border-cyan-900/50 p-6 sm:p-10 w-[420px] max-w-[94vw] max-h-[94dvh] overflow-y-auto text-center space-y-5" role="dialog" aria-modal="true" aria-label="Pausa">
                <h2 className="text-cyan-500 font-mono text-xl tracking-[0.3em]">SISTEMA EN ESPERA</h2>
                <button onClick=${resume} className="w-full px-8 py-3 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10 transition-all uppercase tracking-[0.3em] text-xs">
                    Reanudar Conexión
                </button>

                <div className="grid grid-cols-2 gap-3 pt-5 border-t border-cyan-900/30">
                    ${inShift && html`
                        <${React.Fragment}>
                            <${Item} onClick=${openManual}>Manual<//>
                            <${Item} disabled=${talking} title=${talking ? 'Termina la charla para abrirlo' : undefined}
                                onClick=${() => { state.gameStatus = 'LORE_ARCHIVE'; }}>Archivo de Lore<//>
                        <//>
                    `}
                    <${Item} onClick=${openSettings}>Configuración<//>
                    <${Item} onClick=${onAchievements}>Expediente<//>
                    ${inShift && html`
                        <${Item} tone="amber" onClick=${() => { gameSequencer.resetLevel(); resume(); }}>Reiniciar Nivel<//>
                    `}
                    <${Item} tone="emerald" wide=${!inShift} onClick=${() => { persistenceManager.saveGame(state); setSaved(true); }}>
                        <span aria-live="polite">${saved ? `Guardado · Paso ${String(currentStep).padStart(2, '0')}` : 'Guardar Partida'}</span>
                    <//>
                    <${Item} tone="red" wide onClick=${() => { bus.emit('SYSTEM_FORCE_RESET'); state.resetState(); }}>Salir al Menú<//>
                </div>
                <p className="text-zinc-500 text-[10px] leading-relaxed">Se guarda sola al empezar cada paso. ${inShift ? 'Si sales, este turno vuelve a empezar.' : ''}</p>
            </div>
        </div>
    `;
};
