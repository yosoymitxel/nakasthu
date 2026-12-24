/**
 * OPERATIONS.JS
 * Bloque 6: MOD-04 OPERATIONS.
 * Espacio masivo dividido en COMS_LOG, ACTION_MATRIX y SENTENCE buttons.
 */
import { html } from '../utils/html.js';
import { dialogueEngine } from '../../systems/DialogueEngine.js';
import { bus } from '../../core/Bus.js';
import { state } from '../../core/State.js';
import { CONFIG } from '../../data/gameConfig.js';
import { PATH_CONFIGS } from '../../data/pathConfigs.js';
import { STEPS_CONFIG } from '../../data/stepsConfig.js';
import { useGameState } from '../hooks/useGameState.js';
import { gameSequencer } from '../../systems/GameSequencer.js';
import { PortalScene } from './PortalScene.js';
import { SubjectVisual } from './SubjectVisual.js';
import { Coms } from './Coms.js';
import { CoachHint } from './CoachHint.js';
import { FlowGuide } from './FlowGuide.js';
import { ObjectiveBar } from './ObjectiveBar.js';
import { VerdictLogButton } from './Verdicts.js';
import { SCAN_TYPES } from '../../systems/Scanner.js';
import { findLoreCharacter } from '../../data/loreCharactersConfig.js';
import { fatigueTier, fatigueFactor } from '../../utils/pressureUtils.js';

import { Icon } from '../shared/Icon.js';
import { isTextField } from '../../utils/inputUtils.js';
import { optionEnergyCost } from '../../utils/gameplayUtils.js';
const { useState, useEffect, useRef } = React;

export const Operations = () => {
    const processedCount = useGameState('processedCount');
    const quota = useGameState('quota');
    const judgmentErrors = useGameState('judgmentErrors');
    const maxErrors = useGameState('maxErrors');
    const activeDialogue = useGameState('activeDialogue');
    const tutorialStep = useGameState('tutorialStep');
    const isTutorialActive = useGameState('isTutorialActive');
    const activeTutorialId = useGameState('activeTutorialId'); // New check

    const [isTyping, setIsTyping] = useState(false);
    const [kaminOverride, setKaminOverride] = useState(false);
    const shiftHours = useGameState('shiftHours') || 0;
    const exhausted = fatigueTier(shiftHours) === 2;
    // Agotado: la primera pulsación sólo arma la decisión; la segunda, dentro de la ventana, la ejecuta
    const [armed, setArmed] = useState(null);
    const armTimer = useRef(null);
    const requiredScan = useGameState('requiredScan');
    const currentEntity = useGameState('currentEntity');
    const currentStep = useGameState('currentStep');
    const storyPath = useGameState('storyPath') || 0;
    const isSectarian = storyPath === 1;
    const pathConfig = PATH_CONFIGS[storyPath];
    const labels = pathConfig.operations;

    // Detectar si el sujeto actual es un personaje Motor del Lore
    const loreChar = currentEntity
        ? (currentEntity.isLoreCore ? currentEntity.loreCore : findLoreCharacter(currentEntity.id, currentEntity.name))
        : null;

    // Escaneo requerido hecho. Los personajes del lore tienen enlace prioritario (igual que en MechanicManager):
    // antes la UI los dejaba sin botones hasta un escaneo que el motor no pide.
    const isScanComplete = !!loreChar || !!(currentEntity && requiredScan && currentEntity.scannedTypes?.includes(requiredScan));

    const [flash, setFlash] = useState(null);

    // Atajos: A autoriza, S sacrifica, I interroga. Nunca mientras se escribe ni con un modal abierto.
    const keyActions = useRef({});
    const inboxTimers = useRef([]); // mensajes de la muñeca pendientes: se cancelan si el sujeto se va
    keyActions.current = { a: () => handleAction('AUTHORIZE'), s: () => handleAction('SACRIFICE'), i: () => handleDialogueAction('INTERROGAR') };
    useEffect(() => {
        const onKey = (e) => {
            if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTextField(e.target)) return;
            if (state.isModalOpen || state.isPaused || document.querySelector('.modal-overlay, .game-modal-overlay')) return;
            // En pantalla estrecha solo con Mando a la vista: no se sentencia a ciegas desde otra pestaña
            const tabs = document.querySelector('.mobile-tabs');
            if (tabs && getComputedStyle(tabs).display !== 'none' && document.querySelector('.main-layout-grid')?.dataset.tab !== 'mando') return;
            keyActions.current[e.key.toLowerCase()]?.();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        const onDialogue = (data) => {
            // Sincronizar estado de escritura con Coms si es necesario
            if (data.target && data.target !== 'MOD04' && data.target !== 'GLOBAL') return;
            setIsTyping(true);
            // El tiempo aquí debe ser aproximado al de Coms para deshabilitar botones
            setTimeout(() => setIsTyping(false), 2000 * fatigueFactor(state.shiftHours));
        };
        bus.on('DIALOGUE_EMITTED', onDialogue);
        return () => bus.off('DIALOGUE_EMITTED', onDialogue);
    }, []);

    // Hora de llegada del sujeto: el segundo toque de un doble toque en la sentencia caía en el aviso
    // del sujeto siguiente y saltaba solo al Escáner
    const arrivedAt = useRef(0);
    useEffect(() => {
        setArmed(null);
        clearTimeout(armTimer.current);
        arrivedAt.current = Date.now();
    }, [currentEntity?.id]);
    useEffect(() => () => clearTimeout(armTimer.current), []);

    useEffect(() => {
        const onFlash = (data) => {
            if (data.target === 'MOD04') {
                setFlash(data);
                setTimeout(() => setFlash(null), data.duration || 300);
            }
        };
        bus.on('TRIGGER_FLASH', onFlash);
        return () => bus.off('TRIGGER_FLASH', onFlash);
    }, []);

    useEffect(() => {
        const onNewSubject = (entity) => {
            // Detectar Override de Kamin (Paso 6)
            if (entity?.id === 'KAMIN' || entity?.name?.toLowerCase().includes('kamin')) {
                setKaminOverride(true);
                setTimeout(() => {
                    bus.emit('DIALOGUE_EMITTED', {
                        sender: labels.systemSender,
                        text: labels.anomalyMsg,
                        type: 'SYSTEM'
                    });
                    bus.emit('TRIGGER_FLASH', { color: '#9333ea', duration: 150, target: 'MOD04' });
                }, 500);
            }
        };

        const onScanComplete = (data) => {
            // Notificar al sistema que el escaneo ha terminado
        };


        const onDialogueStarted = (dialogue) => {
            bus.emit('DIALOGUE_EMITTED', {
                // El motor dice quién habla; la etiqueta genérica sólo si no hay nombre.
                sender: dialogue.speaker || labels.subjectSender,
                text: dialogue.text,
                type: 'SUBJECT'
            });
            // Mensajes que el personaje lleva en la muñeca (Ovid): entran después de su primera línea
            inboxTimers.current.forEach(clearTimeout);
            inboxTimers.current = (dialogue.inbox || []).map((m, i) => setTimeout(() => {
                bus.emit('DIALOGUE_EMITTED', { sender: m.from, text: m.text, type: 'SYSTEM' });
            }, 3200 + i * 1400));
        };

        const onDialogueOptionSelected = async (data) => {
            // Emitir elección del inquisidor/operador
            bus.emit('DIALOGUE_EMITTED', {
                sender: labels.operatorSender,
                // Una acción (*…*) se narra; anteponer "> " la convertía en habla.
                text: data.option.trim().startsWith('*') ? data.option : `> ${data.option}`,
                type: 'OPERATOR'
            });

            // La respuesta del sujeto ya debería venir por DIALOGUE_EMITTED desde el motor
            if (data.consequence) {
                setTimeout(() => {
                    bus.emit('DIALOGUE_EMITTED', {
                        sender: data.speaker || labels.subjectSender,
                        text: data.consequence,
                        type: 'SUBJECT'
                    });
                }, 1000);
            }
            // La pista del interrogatorio va al chat de Mando (en móvil la terminal queda en otra pestaña)
            if (data.voiceTell) {
                setTimeout(() => bus.emit('DIALOGUE_EMITTED', { sender: labels.systemSender, text: data.voiceTell, type: 'SYSTEM' }), 1100);
            }

            bus.emit('TERMINAL_PRINT', {
                text: `[${labels.systemSender}] Respuesta analizada y registrada.`,
                type: 'SYSTEM'
            });
        };

        const onDialogueEnded = () => {
            inboxTimers.current.forEach(clearTimeout);
            bus.emit('DIALOGUE_EMITTED', {
                sender: labels.systemSender,
                text: labels.linkClosedMsg,
                type: 'SYSTEM'
            });
        };

        const onSessionTerminated = () => {
            // Coms ya escucha SESSION_TERMINATED
        };

        bus.on('NEW_SUBJECT_DETECTED', onNewSubject);
        bus.on('SCAN_COMPLETED', onScanComplete);
        bus.on('SESSION_TERMINATED', onSessionTerminated);
        bus.on('DIALOGUE_STARTED', onDialogueStarted);
        bus.on('DIALOGUE_OPTION_SELECTED', onDialogueOptionSelected);
        bus.on('DIALOGUE_ENDED', onDialogueEnded);

        return () => {
            bus.off('NEW_SUBJECT_DETECTED', onNewSubject);
            bus.off('SCAN_COMPLETED', onScanComplete);
            bus.off('SESSION_TERMINATED', onSessionTerminated);
            bus.off('DIALOGUE_STARTED', onDialogueStarted);
            bus.off('DIALOGUE_OPTION_SELECTED', onDialogueOptionSelected);
            bus.off('DIALOGUE_ENDED', onDialogueEnded);
            inboxTimers.current.forEach(clearTimeout);
        };
    }, [labels]);

    const handleDialogueAction = (actionName) => {
        if (isTyping || activeDialogue) return;

        // Coste base de iniciar interrogatorio: 5 (Omitir en tutorial)
        if (state.energy < 5 && !state.isTutorialActive) {
            bus.emit('DIALOGUE_EMITTED', {
                sender: labels.systemSender,
                text: labels.energyErrorMsg,
                type: 'SYSTEM'
            });
            return;
        }

        dialogueEngine.triggerRandomDialogue();
    };

    // La primera respuesta del sujeto da un indicio de voz: se muestra para que preguntar o terminar sea una decisión
    const voiceClue = !!(currentEntity && !currentEntity.voiceRead);

    const handleEndDialogue = () => {
        dialogueEngine.closeDialogue();
    };

    const handleOptionSelect = (index) => {
        if (isTyping) return;
        const option = activeDialogue?.options[index];
        if (option?.used) return; // No permitir repetir la misma pregunta
        setPeek(null);
        dialogueEngine.selectOption(index);
    };

    // En táctil no hay hover: un toque elige la opción; mantenerla apretada la muestra entera
    // encima de la fila mientras dura el dedo (el doble toque de antes no se explicaba y costaba un paso).
    const [peek, setPeek] = useState(null);
    const [holdTip, setHoldTip] = useState(false);
    const holdTimer = useRef(null);
    const held = useRef(false);
    useEffect(() => setPeek(null), [activeDialogue]);
    const isTouch = () => !!window.matchMedia?.('(hover: none)').matches;
    // El aviso sale solo la primera vez que hay una opción cortada, hasta que el jugador la mantiene apretada.
    useEffect(() => {
        if (!activeDialogue || !isTouch()) return setHoldTip(false);
        let known = false;
        try { known = localStorage.getItem('nk_hold_read') === '1'; } catch (_) {}
        if (known) return;
        const t = setTimeout(() => {
            const cut = [...document.querySelectorAll('.opt-label')].some(l => l.scrollHeight > l.clientHeight + 1);
            setHoldTip(cut);
        }, 50);
        return () => clearTimeout(t);
    }, [activeDialogue]);
    const holdStart = (index) => {
        held.current = false;
        clearTimeout(holdTimer.current);
        holdTimer.current = setTimeout(() => {
            held.current = true;
            setPeek(index);
            setHoldTip(false);
            try { localStorage.setItem('nk_hold_read', '1'); } catch (_) {}
        }, 380);
    };
    const holdEnd = () => { clearTimeout(holdTimer.current); setPeek(null); };
    const tapOption = (index) => {
        // Soltar tras leer no elige: así se puede leer sin miedo a gastar la pregunta.
        if (held.current) { held.current = false; return; }
        handleOptionSelect(index);
    };

    const handleAction = (type) => {
        const isTutorialOverride = isTutorialActive && tutorialStep === 5;

        // Protección: No actuar si no hay sujeto
        if (!currentEntity) {
            bus.emit('DIALOGUE_EMITTED', {
                sender: labels.systemSender,
                text: labels.noSubjectMsg,
                type: 'SYSTEM'
            });
            return;
        }

        if (isTutorialActive) {
            console.log(`[OPERATIONS] handleAction - tutorialStep: ${tutorialStep}, isScanComplete: ${isScanComplete}, override: ${isTutorialOverride}`);
        }

        // Con un escaneo en curso no se sentencia: su lectura todavía puede cambiar la decisión
        if ((type === 'AUTHORIZE' || type === 'SACRIFICE') && state.activeScan) return;

        if (isTyping || (!isScanComplete && !isTutorialOverride)) {
            if (isTutorialActive && !isTutorialOverride) {
                console.warn(`[OPERATIONS] Action blocked by tutorial step: ${tutorialStep} (expected 5)`);
            }
            return;
        }

        // Override de Kamin: Solo permitir AUTHORIZE
        if (kaminOverride && type === 'SACRIFICE') {
            bus.emit('DIALOGUE_EMITTED', {
                sender: labels.systemSender,
                text: labels.overrideBlockedMsg,
                type: 'SYSTEM'
            });
            bus.emit('TRIGGER_FLASH', { color: '#9333ea', duration: 100, target: 'MOD04' });
            return;
        }

        if (exhausted && !isTutorialActive && armed !== type) {
            setArmed(type);
            clearTimeout(armTimer.current);
            armTimer.current = setTimeout(() => setArmed(null), CONFIG.FATIGUE.CONFIRM_WINDOW);
            return;
        }
        clearTimeout(armTimer.current);
        setArmed(null);

        if (type === 'SACRIFICE') bus.emit('SACRIFICE_REQUEST');
        if (type === 'AUTHORIZE') {
            // Si es Kamin, disparar efectos visuales y preparar transición
            if (kaminOverride) {
                bus.emit('TRIGGER_FLASH', { color: '#9333ea', duration: 500, target: 'MOD04' });
                state.storyPath = 1; // Forzar ruta religiosa
                setKaminOverride(false);
            }
            bus.emit('AUTHORIZE_REQUEST');
        }
    };

    // Obtener color dinámico del paso actual directamente de la config
    const stepConfig = STEPS_CONFIG?.[currentStep] || {};
    
    // Prioridad de colores:
    // 1. coreColorOverride del paso (cyan, orange, red, purple)
    // 2. Color por defecto según la ruta (Sectario: purple, Operario: cyan)
    const stepColor = stepConfig.meta?.coreColorOverride || (isSectarian ? 'purple' : 'cyan');

    const scanName = pathConfig.bioscan.scans[requiredScan] || SCAN_TYPES[requiredScan]?.name || requiredScan || '—';
    // En modo infinito la cuota no tiene fin: nada de Array.from(Infinity)
    const finiteQuota = Number.isFinite(quota);

    return html`
        <div className="flex flex-col h-full w-full bg-black/20 font-mono overflow-hidden relative border border-zinc-800/50 shadow-[inset_0_0_30px_rgba(0,0,0,0.5)]">
            
            <!-- Local Flash Overlay -->
            ${flash && html`
                <div 
                    className="absolute inset-0 z-50 pointer-events-none animate-pulse-fast"
                    style=${{ backgroundColor: flash.color, opacity: 0.3 }}
                ></div>
            `}

            <!-- Scanline Overlay Decorativo -->
            <div className="absolute inset-0 pointer-events-none z-10 opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>


            <!-- SECCIÓN SUPERIOR: VISUALIZADORES -->
            <div className=${`shrink ${activeDialogue ? 'basis-[96px]' : 'basis-[140px]'} min-h-[80px] w-full flex border-b border-zinc-800/80`}>
                <!-- Orbital: decorativo; en móvil el ancho es para sujeto y cuota (el portal vive en Sistemas). -->
                <div className=${`ops-orbital w-1/3 h-full border-r border-zinc-800/80 relative overflow-hidden flex flex-col group ${isSectarian ? 'bg-purple-950/20' : 'bg-black/40'}`}>
                    <div className=${`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${isSectarian ? 'bg-purple-500/5' : 'bg-cyan-500/5'}`}></div>
                    <${PortalScene} />
                    <div className="absolute bottom-1 left-2 text-[10px] text-zinc-500 tracking-[0.2em] uppercase font-bold pointer-events-none z-20">
                        ${labels.viewLabels.portal}
                    </div>
                    <div className=${`absolute top-0 right-0 w-8 h-8 border-t border-r pointer-events-none ${isSectarian ? 'border-purple-500/20' : 'border-cyan-500/20'}`}></div>
                </div>

                <div className=${`ops-subject w-1/3 h-full border-r border-zinc-800/80 relative overflow-hidden flex flex-col group ${isSectarian ? 'bg-indigo-950/20' : 'bg-black/40'}`}>
                    <div className=${`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${isSectarian ? 'bg-purple-500/5' : 'bg-amber-500/5'}`}></div>
                    <${SubjectVisual} />
                    <div className="absolute top-1 right-2 max-[820px]:hidden text-[9px] text-zinc-500 tracking-[0.2em] uppercase font-bold pointer-events-none z-20">
                        ${labels.viewLabels.subject}
                    </div>
                    <div className=${`absolute top-0 right-0 w-8 h-8 border-t border-r pointer-events-none ${isSectarian ? 'border-indigo-500/20' : 'border-amber-500/20'}`}></div>
                </div>

                <div className=${`ops-quota w-1/3 min-w-0 h-full flex flex-col justify-around px-3 py-2 relative overflow-hidden ${isSectarian ? 'bg-purple-950/40 shadow-[inset_0_0_20px_rgba(168,85,247,0.1)]' : 'bg-black/60'}`}>
                    <!-- Detalle de fondo para cuota -->
                    <div className=${`absolute inset-0 pointer-events-none ${isSectarian ? 'bg-[radial-gradient(rgba(168,85,247,0.05)_1px,transparent_1px)] bg-[size:10px_10px]' : 'bg-[radial-gradient(#ffffff05_1px,transparent_1px)] bg-[size:8px_8px]'}`}></div>
                    <div className="flex items-baseline justify-center gap-2 min-w-0">
                        <span title=${labels.quotaLabel} className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold truncate">
                            ${labels.quotaLabel}
                        </span>
                        <div className="flex items-center gap-3">
                            ${isSectarian && html`<span className="text-purple-900/60 text-xl"><${Icon} name="moon-stars" /></span>`}
                            <span className=${`text-xl font-black font-mono whitespace-nowrap ${isSectarian ? 'text-purple-500/80 [text-shadow:0_0_10px_rgba(168,85,247,0.3)]' : 'text-emerald-600/70'}`}>
                                <span key=${processedCount} className="feel-pop">${processedCount}</span> / ${finiteQuota ? quota : '∞'}
                            </span>
                            ${isSectarian && html`<span className="text-purple-900/60 text-xl"><${Icon} name="moon-stars" /></span>`}
                        </div>
                    </div>
                    
                    ${isSectarian ? html`
                        <!-- Visualización de Cosecha de Almas (Sectario) -->
                        <div className="flex justify-center gap-1.5 h-4 items-center">
                            ${Array.from({ length: finiteQuota ? Math.min(quota, 24) : 0 }).map((_, i) => html`
                                <div 
                                    key=${i}
                                    className=${`w-2 h-2 rotate-45 border transition-all duration-700 ${i < processedCount ? 'bg-purple-500 border-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.6)]' : 'border-purple-900/30 bg-transparent'}`}
                                ></div>
                            `)}
                        </div>
                    ` : html`
                        <!-- Barra de Cuota Estándar (Operario) -->
                        <div className="w-full bg-zinc-950 h-3 relative overflow-hidden border border-zinc-800/30">
                            <div 
                                className="h-full bg-emerald-600/40 transition-all duration-1000"
                                style=${{ width: `${finiteQuota ? Math.min((processedCount / quota) * 100, 100) : 100}%` }}
                            ></div>
                        </div>
                    `}
                    <!-- Registro y fallos en una fila: apilados no cabían en los 80 px del panel -->
                    <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1"><${VerdictLogButton} step=${currentStep} /></div>
                        <span className=${`flex-none text-[11px] max-[820px]:text-[10px] font-bold font-mono uppercase whitespace-nowrap ${judgmentErrors >= (maxErrors || 3) - 1 ? 'text-red-500 animate-pulse' : (isSectarian ? 'text-purple-900/60' : 'text-zinc-600')}`}>
                            ${labels.errorLabel}: ${judgmentErrors}/${maxErrors || 3}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Mientras alguien habla, sus líneas mandan: objetivo, guía e inducción vuelven al cerrar (en 768 px de alto no cabían) -->
            ${!activeDialogue && html`<${ObjectiveBar} isSectarian=${isSectarian} />`}
            ${!activeDialogue && html`<${FlowGuide}
                isSectarian=${isSectarian}
                hasSubject=${!!currentEntity}
                scanDone=${isScanComplete}
                estimate=${currentEntity?.corruptionEstimate}
                readings=${currentEntity?.scannedData?.corruptionHistory?.length || 0}
                scanName=${scanName}
                scanKey=${Object.keys(CONFIG.SCANNER.TYPES).indexOf(requiredScan) + 1 || null}
            />`}
            <${CoachHint} hidden=${!!activeDialogue} />

            <!-- SECCIÓN CENTRAL: CHAT / LOG (MOD-05) -->
            <${Coms} />

            <!-- SECCIÓN INFERIOR: ACTION MATRIX -->
            <div className="flex-none border-t border-zinc-800/80 bg-black/40 relative">
                <!-- DIALOGUE OPTIONS -->
                <div className="h-[72px] flex p-1 gap-1 border-b border-zinc-800/30 bg-zinc-950/20 relative">
                    ${activeDialogue && peek != null && activeDialogue.options[peek] && html`
                        <div className="opt-peek" role="tooltip">
                            <p>${activeDialogue.options[peek].text.replace(/\*/g, '').trim()}</p>
                            <span>Suelta y tócala para preguntar</span>
                        </div>
                    `}
                    ${activeDialogue && holdTip && peek == null && html`
                        <div className="opt-hold-tip" role="note">Mantén apretada una pregunta para leerla entera</div>
                    `}
                    ${activeDialogue ? html`
                        <div className="flex w-full gap-1">
                            <div className="flex-[4] min-w-0 flex gap-1">
                                ${activeDialogue.options.map((opt, idx) => html`
                                    <button 
                                        key=${idx}
                                        onClick=${() => tapOption(idx)}
                                        onPointerDown=${(e) => { if (e.pointerType !== 'mouse') holdStart(idx); }}
                                        onPointerUp=${holdEnd}
                                        onPointerLeave=${holdEnd}
                                        onPointerCancel=${holdEnd}
                                        onContextMenu=${(e) => e.preventDefault()}
                                        disabled=${isTyping || opt.used}
                                        className=${`opt-btn flex-1 min-w-0 border text-[11px] transition-all uppercase tracking-tighter font-bold p-1 leading-tight flex flex-col justify-center items-center text-center relative group overflow-hidden
                                            ${opt.used
                                                ? 'border-zinc-800 bg-zinc-900/10 text-zinc-700 cursor-not-allowed opacity-50 shadow-none'
                                        : (isSectarian 
                                            ? 'border-purple-500/30 bg-purple-950/10 hover:bg-purple-500/20 text-purple-500/80 hover:text-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.05)]'
                                                    : 'border-cyan-500/30 bg-cyan-950/10 hover:bg-cyan-500/20 text-cyan-500/80 hover:text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.05)]')}`}
                                    >
                                        <span title=${opt.text.replace(/\*/g, '')} className=${`opt-label line-clamp-2 relative z-10 ${opt.text.trim().startsWith('*') ? 'italic normal-case font-normal' : ''}`}>${opt.text.replace(/\*/g, '').trim()}</span>
                                        ${(optionEnergyCost(opt) || opt.stabilityImpact || voiceClue) ? html`<div className="text-[9px] text-zinc-500 mt-1 relative z-10 font-mono flex gap-2" aria-label=${`Coste de energía ${optionEnergyCost(opt)}, estabilidad ${opt.stabilityImpact || 0}${voiceClue ? ', da un indicio de voz' : ''}`}>
                                            ${optionEnergyCost(opt) ? html`<span><${Icon} name="zap" tone="energy" /> -${optionEnergyCost(opt)}</span>` : null}
                                            ${opt.stabilityImpact ? html`<span><${Icon} name="shield" tone=${opt.stabilityImpact > 0 ? 'ok' : 'stability'} /> ${opt.stabilityImpact > 0 ? '+' : ''}${opt.stabilityImpact}</span>` : null}
                                            ${voiceClue ? html`<span className="text-emerald-400/80"><${Icon} name="volume-2" tone="ok" /> indicio</span>` : null}
                                        </div>` : null}
                                        ${!opt.used && html`<div className=${`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${isSectarian ? 'bg-purple-500/5' : 'bg-cyan-500/5'}`}></div>`}
                                    </button>
                                `)}
                            </div>
                            <button 
                                onClick=${handleEndDialogue}
                                disabled=${isTyping}
                                className=${`flex-1 min-w-[64px] border text-[10px] transition-all uppercase tracking-tighter font-black p-1 leading-tight shadow-[0_0_10px_rgba(239,68,68,0.05)]
                                    ${isSectarian 
                                        ? 'border-red-900/50 bg-red-950/20 hover:bg-red-900/40 text-red-500'
                                        : 'border-red-500/30 bg-red-950/10 hover:bg-red-500/20 text-red-500/70 hover:text-red-400'}`}
                            >
                                <span className="block break-words">${labels.interrogateEnd}</span>
                                <span className="block text-[9px] text-zinc-500 font-mono normal-case tracking-normal mt-1">sin coste</span>
                            </button>
                        </div>
                    ` : html`
                        <${React.Fragment}>
                            <button 
                                onClick=${() => handleDialogueAction('INTERROGAR')}
                                disabled=${isTyping}
                                className=${`flex-1 min-w-[42%] px-2 leading-tight border text-[12px] transition-all uppercase tracking-tighter font-bold relative group overflow-hidden
                                    ${isSectarian 
                                        ? 'border-purple-500/30 bg-purple-950/10 hover:bg-purple-500/20 text-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.1)]' 
                                        : 'border-cyan-500/30 bg-cyan-950/10 hover:bg-cyan-500/20 text-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.1)]'}`}
                            >
                                <span className="relative z-10">${labels.interrogateBtn}</span><kbd className="key-hint">I</kbd>
                                <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            </button>
                            <div className="flex-1 min-w-0 flex items-center justify-center p-2 text-center">
                                <span className="text-[11px] text-zinc-600 uppercase italic tracking-wider font-bold">${labels.waitingSubject}</span>
                            </div>
                        <//>
                    `}
                </div>

                <!-- SENTENCE BUTTONS -->
                <div className="h-16 p-2 flex flex-col items-center justify-center bg-black/60 relative">
                    ${(isTutorialActive && activeTutorialId === 'TUTO_OPERATIONS') ? null : (isTutorialActive || !isScanComplete) ? html`
                         ${(!isTutorialActive && !isScanComplete) ? html`
                            <button onClick=${() => { if (Date.now() - arrivedAt.current < 700) return; bus.emit('UI_FOCUS_AREA', { area: 'L_UPPER', color: isSectarian ? '#a855f7' : '#f59e0b' }); }} className="absolute inset-0 w-full bg-zinc-950 flex flex-col items-center justify-center z-30 border-y border-red-500/20">
                                <div className="absolute inset-0 bg-red-500/5 animate-pulse pointer-events-none"></div>
                                <span className="text-[10px] text-red-500 font-bold tracking-[0.2em] uppercase animate-pulse text-center px-4 mb-1 z-10">
                                    ${labels.pendingValidation}
                                </span>
                                <span className="text-[9px] text-zinc-500 font-mono uppercase tracking-widest z-10">
                                    [${labels.scanRequired}: ${scanName}] <${Icon} name="chevron-right" />
                                </span>
                            </button>
                        `: null}
                    `: null}
                    
                    <div className=${`flex items-center justify-center gap-2 sm:gap-6 w-full h-full px-2 sm:px-4 ${(!isTutorialActive && !isScanComplete) ? 'invisible' : ''}`}>
                    ${loreChar ? html`
                        <button 
                            onClick=${() => handleAction('SACRIFICE')}
                            disabled=${isTyping}
                            className="flex-1 min-w-0 max-w-[210px] h-full px-1 relative group border border-amber-500/40 text-amber-400/80 bg-amber-950/20 hover:bg-amber-950/30 uppercase tracking-[0.05em] sm:tracking-[0.15em] font-black text-[10px] flex items-center justify-center gap-1 transition-all cursor-not-allowed shadow-[0_0_15px_rgba(245,158,11,0.08)]"
                            title=${loreChar.blockedSacrificeMsg}
                        >
                            <span className="text-amber-400 text-xs"><${Icon} name="lock" /></span>
                            <span className="leading-tight text-center sm:truncate">${loreChar.blockedSacrificeLabel}</span>
                            <kbd className="key-hint">S</kbd>
                        </button>
                    ` : html`
                        <button 
                            onClick=${() => handleAction('SACRIFICE')}
                            disabled=${isTyping || kaminOverride || (!isTutorialActive && !isScanComplete)}
                            className=${`flex-1 min-w-0 max-w-[200px] h-full relative group border transition-all uppercase tracking-[0.1em] sm:tracking-[0.3em] font-black text-[11px] 
                                ${kaminOverride
                                    ? 'border-purple-500/30 text-purple-500/40 animate-pulse cursor-not-allowed bg-purple-950/10'
                                    : ((isTutorialActive && activeTutorialId === 'TUTO_OPERATIONS') || (!isScanComplete ? false : true))
                                        ? isSectarian 
                                            ? 'border-indigo-500/40 text-indigo-400/70 hover:bg-indigo-500/10 hover:border-indigo-500 hover:text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.05)] hover:shadow-[0_0_20px_rgba(99,102,241,0.15)] bg-indigo-950/5 rounded-tl-xl rounded-br-sm'
                                            : 'border-red-500/40 text-red-500/70 hover:bg-red-500/10 hover:border-red-500 hover:text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.05)] hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] bg-red-950/5'
                                        : 'border-zinc-800 text-zinc-800 pointer-events-none'}`}>
                            <div className=${`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${isSectarian ? 'bg-indigo-500/5' : 'bg-red-500/5'}`}></div>
                            ${isSectarian && html`<${React.Fragment}>
                                <div className="absolute top-1 left-1 w-1.5 h-1.5 bg-indigo-500/30 rotate-45 group-hover:bg-indigo-400 transition-colors"></div>
                                <div className="absolute bottom-1 right-1 w-1.5 h-1.5 bg-indigo-500/30 rotate-45 group-hover:bg-indigo-400 transition-colors"></div>
                    <//>`}
                            ${kaminOverride
                                ? labels.overrideLabel
                                : armed === 'SACRIFICE' ? 'OTRA VEZ' : labels.rejectLabel.toUpperCase()}
                            <kbd className="key-hint">S</kbd>
                        </button>
                    `}
                    
                    <div className=${`w-px h-6 ${isSectarian ? 'bg-indigo-900/30' : 'bg-zinc-800/50'}`}></div>

                    ${loreChar ? html`
                        <button 
                            onClick=${() => handleAction('AUTHORIZE')}
                            disabled=${isTyping}
                            className=${`flex-1 min-w-0 max-w-[220px] h-full px-1 relative group border uppercase tracking-[0.05em] sm:tracking-[0.15em] font-black text-[11px] transition-all flex items-center justify-center gap-1.5 shadow-lg
                                ${loreChar.theme === 'purple' 
                                    ? 'border-purple-400 text-purple-200 bg-purple-950/40 hover:bg-purple-900/60'
                                    : loreChar.theme === 'amber'
                                        ? 'border-amber-400 text-amber-200 bg-amber-950/40 hover:bg-amber-900/60'
                                        : loreChar.theme === 'emerald'
                                            ? 'border-emerald-400 text-emerald-200 bg-emerald-950/40 hover:bg-emerald-900/60'
                                            : 'border-cyan-400 text-cyan-200 bg-cyan-950/40 hover:bg-cyan-900/60'}`}>
                            <span className="text-[12px]"><${Icon} name="shield" /></span>
                            <span className="leading-tight text-center sm:truncate">${armed === 'AUTHORIZE' ? 'OTRA VEZ' : loreChar.authorizeLabel}</span>
                            <kbd className="key-hint">A</kbd>
                        </button>
                    ` : html`
                        <button 
                            onClick=${() => handleAction('AUTHORIZE')}
                            disabled=${isTyping || (!isTutorialActive && !isScanComplete)}
                            className=${`flex-1 min-w-0 max-w-[200px] h-full relative group border transition-all uppercase tracking-[0.1em] sm:tracking-[0.3em] font-black text-[11px] 
                                ${kaminOverride
                                    ? 'border-purple-500 text-purple-400 bg-purple-900/30 hover:bg-purple-900/50 animate-pulse shadow-[0_0_20px_rgba(168,85,247,0.3)]'
                                    : ((isTutorialActive && activeTutorialId === 'TUTO_OPERATIONS') || (!isScanComplete ? false : true))
                                        ? isSectarian
                                            ? 'border-purple-500/40 text-purple-400/70 hover:bg-purple-500/10 hover:border-purple-500 hover:text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.05)] hover:shadow-[0_0_20px_rgba(168,85,247,0.15)] bg-purple-950/5 rounded-br-xl rounded-tl-sm'
                                            : (stepColor === 'orange' 
                                                ? 'border-orange-500/40 text-orange-500/70 hover:bg-orange-500/10 hover:border-orange-500 hover:text-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.05)] hover:shadow-[0_0_20px_rgba(249,115,22,0.15)] bg-orange-950/5'
                                                : stepColor === 'red'
                                                    ? 'border-red-500/40 text-red-500/70 hover:bg-red-500/10 hover:border-red-500 hover:text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.05)] hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] bg-red-950/5'
                                                    : stepColor === 'cyan'
                                                        ? 'border-cyan-500/40 text-cyan-500/70 hover:bg-cyan-500/10 hover:border-cyan-500 hover:text-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.05)] hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] bg-cyan-950/5'
                                                        : 'border-emerald-500/40 text-emerald-500/70 hover:bg-emerald-500/10 hover:border-emerald-500 hover:text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.05)] hover:shadow-[0_0_20px_rgba(16,185,129,0.15)] bg-emerald-950/5')
                                        : 'border-zinc-800 text-zinc-800 pointer-events-none'}`}>
                            <div className=${`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${isSectarian ? 'bg-purple-500/5' : 'bg-emerald-500/5'}`}></div>
                            ${isSectarian && html`<${React.Fragment}>
                                <div className="absolute top-1 left-1 w-1.5 h-1.5 border border-purple-500/30 rotate-45 group-hover:border-purple-400 transition-colors"></div>
                                <div className="absolute bottom-1 right-1 w-1.5 h-1.5 border border-purple-500/30 rotate-45 group-hover:border-purple-400 transition-colors"></div>
                    <//>`}
                            ${armed === 'AUTHORIZE' ? 'OTRA VEZ' : labels.authorizeLabel.toUpperCase()}
                            <kbd className="key-hint">A</kbd>
                        </button>
                    `}
                </div>
                </div>
            </div>
        </div>
    `;
};
