/**
 * LAYOUT.JS
 * Grid 12x12 Estricta para la interfaz de Nakasthu.
 * Regla 2.C: Posicionamiento de módulos y efectos dinámicos de fase/energía.
 */
import { html } from '../utils/html.js';
import { MainLayout, ModuleWrapper } from './MainLayout.js';
import { SidebarLeft } from './SidebarLeft.js';
import { CenterCore } from './CenterCore.js';
import { SidebarRight } from './SidebarRight.js';
import { useGameState } from '../hooks/useGameState.js';
import { state } from '../../core/State.js';
import { bus } from '../../core/Bus.js';
import { moduleRegistry, MODULES } from '../../systems/ModuleRegistry.js';
import { gameSequencer } from '../../systems/GameSequencer.js';
import { STEPS_CONFIG } from '../../data/stepsConfig.js';
import { CONFIG } from '../../data/gameConfig.js';

// Importar Pantallas
import { CinematicScreen } from '../screens/cinematic/CinematicScreen.js';
import { MechanicScreen } from '../screens/mechanic/MechanicScreen.js';
import { GameplayScreen } from '../screens/gameplay/GameplayScreen.js';
import { LoreScreen } from '../screens/lore/LoreScreen.js';
import { LevelContainer } from '../containers/LevelContainer.js';
import { GameModal, useGameModal } from './GameModal.js';
import { toggleFullScreen, isFullScreen, enterFullScreenOnTouch } from '../utils/fullscreen.js';
import { calculateRank } from '../../utils/systemUtils.js';

import { LevelSelectorModal } from './LevelSelectorModal.js';
import { Backdrop3D } from './Backdrop3D.js';
import { TitleAmbience } from './TitleScreen.js';
import { FeelLayer, fxReduced, setFxReduced } from './FeelLayer.js';
import { soundOn, setSoundOn } from '../juice.js';
import { AchievementToast, AchievementsPanel } from './AchievementsUI.js';
import { persistenceManager } from '../../systems/PersistenceManager.js';
import { tutorialProposalContent, tutorialProposalFooter } from './TutorialProposal.js';
import { tutorialController } from '../../systems/TutorialController.js';
import { PauseMenu, openSettings } from './PauseMenu.js';
import { useBackGuard } from '../hooks/useBackGuard.js';
import { storageGet, storageSet } from '../../utils/storage.js';
import { isTextField } from '../../utils/inputUtils.js';

import { Icon } from '../shared/Icon.js';
const { useState, useEffect, useMemo } = React;

// Mapeo de Áreas de Grid a IDs de Módulo para el sistema de bloqueo
const AREA_TO_MODULE = CONFIG.UI.AREA_TO_MODULE;

// Cerrar por el Bus y no con setModal(null): el motor (diálogos, cola de tutoriales) espera el aviso
// y se quedaba creyendo que la ventana seguía abierta.
const closeModal = () => bus.emit('UI_MODAL_CLOSE');
const tutorialsSkipped = () => storageGet('nakasthu_skip_tutorials') === 'true';
// Herramienta de desarrollo: apagada salvo que se encienda en Configuración
const DEV_LEVELS_KEY = 'nakasthu_dev_levels';
const devLevels = () => storageGet(DEV_LEVELS_KEY) === '1';

export const Layout = () => {
    // Suscribirse a valores globales para efectos de Layout
    const phase = useGameState('phase');
    const energy = useGameState('energy');
    const stability = useGameState('stability');
    const orbitalCycle = useGameState('orbitalCycle');
    const gameStatus = useGameState('gameStatus');
    const stats = useGameState('stats');
    const processedCount = useGameState('processedCount');
    const quota = useGameState('quota');
    const judgmentErrors = useGameState('judgmentErrors');
    const maxErrors = useGameState('maxErrors');
    const runStats = useGameState('runStats') || { processed: 0, errors: 0 };
    const techniciansRecruited = useGameState('techniciansRecruited');
    const devotsRecruited = useGameState('devotsRecruited');
    const tutorialStep = useGameState('tutorialStep');
    const isTutorialActive = useGameState('isTutorialActive');
    const activeTutorialId = useGameState('activeTutorialId');
    const storyPath = useGameState('storyPath') || 0;

    // Estado local para forzar re-render al desbloquear módulos
    const [unlockedModules, setUnlockedModules] = useState(new Set(moduleRegistry.activeModules));

    const [flash, setFlash] = useState(null); // { color, duration }
    const [alarm, setAlarm] = useState(false);
    const [decisionPeak, setDecisionPeak] = useState(null); // 'SACRIFICE' | 'AUTHORIZE' | null
    const [modal, setModal] = useState(null); // { title, content }

    const [hasSeenWelcome, setHasSeenWelcome] = useState(false);
    const [deathReason, setDeathReason] = useState(null);
    const [deathDetails, setDeathDetails] = useState(null);
    const [deathStats, setDeathStats] = useState(null);
    const [deathHeader, setDeathHeader] = useState(null); // { text, color } del protocolo de colapso
    const [stableRank, setStableRank] = useState(null); // Capturar rango final para evitar parpadeo
    const [isFS, setIsFS] = useState(isFullScreen());

    const [isLevelSelectorOpen, setIsLevelSelectorOpen] = useState(false);
    const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);

    // Listener para pantalla completa
    useEffect(() => {
        const onFSChange = () => setIsFS(isFullScreen());
        document.addEventListener('fullscreenchange', onFSChange);
        return () => document.removeEventListener('fullscreenchange', onFSChange);
    }, []);

    // Listener para desbloqueo de módulos
    useEffect(() => {
        const onModuleUnlock = () => {
            // Filtrar los módulos que están realmente activos (según paso y ruta)
            const activeIds = Object.values(MODULES)
                .filter(m => moduleRegistry.isModuleActive(m.id))
                .map(m => m.id);
            setUnlockedModules(new Set(activeIds));
        };
        bus.on('MODULE_UNLOCKED', onModuleUnlock);
        bus.on('ACT_CHANGE', onModuleUnlock);

        // Ejecutar inicialmente para sincronizar estado si ya hay módulos
        onModuleUnlock();

        return () => {
            bus.off('MODULE_UNLOCKED', onModuleUnlock);
            bus.off('ACT_CHANGE', onModuleUnlock);
        };
    }, []);

    // Función helper para verificar si un módulo está activo y cumple requisitos de ruta
    const isModuleActive = (moduleId) => moduleRegistry.isModuleActive(moduleId);

    // Sistema de Pasos Narrativos
    const currentStep = useGameState('currentStep');
    const stepConfig = STEPS_CONFIG[currentStep];
    const gameModalState = useGameModal();

    // Sincronizar Sequencer al montar (Solo si ya estamos en una partida)
    useEffect(() => {
        if (gameStatus !== 'START_MENU') {
            gameSequencer.init();
        }
    }, []);

    // Lógica de bloqueo visual
    const getModuleTutorialStatus = (areaId) => {
        const storyPath = state.storyPath || 0;

        // 0. Determinar el ModuleId correcto para el área según la ruta
        let moduleId = AREA_TO_MODULE[areaId];

        // Excepción para R_MIDDLE que depende de la ruta
        if (areaId === 'R_MIDDLE') {
            moduleId = storyPath === 1 ? AREA_TO_MODULE.R_MIDDLE_SECT : AREA_TO_MODULE.R_MIDDLE_TECH;
        }

        // 1. Estado de Bloqueo Base: Si tiene un ID de módulo mapeado y no está activo -> Bloqueado
        let locked = false;

        if (moduleId) {
            // Si es un módulo registrado, verificamos su estado en el registro
            const isRegisteredModule = Object.values(MODULES).some(m => m.id === moduleId);
            if (isRegisteredModule) {
                locked = !moduleRegistry.isModuleActive(moduleId);
            } else {
                locked = false;
            }
        }

        // 2. Resaltado (Highlight) y Foco (Spotlight) durante Tutoriales
        let highlighted = false;

        if (isTutorialActive) {
            // Mapping de Tutorial ID -> Area ID
            const TUTORIAL_TO_AREA = {
                [MODULES.BIOSCAN?.tutorial || 'TUTO_BIOSCAN']: 'L_UPPER',
                [MODULES.ANALYTICS?.tutorial || 'TUTO_ANALYTICS']: 'L_LOWER',
                [MODULES.RESONANCE?.tutorial || 'TUTO_RESONANCE']: 'C_FOOTER',
                [MODULES.OPERATIONS?.tutorial || 'TUTO_OPERATIONS']: 'C_MAIN',
                [MODULES.LORE_ARCHIVE?.tutorial || 'TUTO_LORE']: 'R_UPPER',
                [MODULES.QUOTA_TRACKER?.tutorial || 'TUTO_QUOTA']: 'R_TOP',
                [MODULES.UNREST_METER?.tutorial || 'TUTO_UNREST']: 'R_BOTTOM',
                [MODULES.FACTION_SYSTEM?.tutorial || 'TUTO_FACTION']: 'R_MIDDLE',
                [MODULES.TERMINAL?.tutorial || 'TUTO_TERMINAL']: 'R_MIDDLE',
                [MODULES.PORTAL_MONITOR?.tutorial || 'TUTO_PORTAL']: 'L_BOTTOM'
            };

            // Determinar si esta área es la target del tutorial actual
            if (activeTutorialId && TUTORIAL_TO_AREA[activeTutorialId] === areaId) {
                highlighted = true;
            } else {
                // Dim/Lock todo lo que no sea el target
                // Esto crea el efecto visual de "Foco" y previene interacciones erróneas
                locked = true;
            }
        }

        return { locked, highlighted };
    };

    // Modal de Bienvenida (Omitido ahora por sistema de pasos, pero guardamos la lógica si se requiere)
    /*
    useEffect(() => {
        if (gameStatus === 'PLAYING' && !hasSeenWelcome && currentStep === 1) {
            // ... bienvenida original
        }
    }, [gameStatus, hasSeenWelcome, quota]);
    */

    // Listener para feedback de impacto
    useEffect(() => {
        const onFlash = (data) => {
            // Solo procesar flashes globales o sin target específico
            if (data.target && data.target !== 'GLOBAL') return;

            setFlash({ color: data.color || 'white', duration: data.duration || 300 });
            setTimeout(() => setFlash(null), data.duration || 300);

            // Activar alarma si el flash es rojo (indicativo de error/sacrificio)
            if (data.color === '#ef4444' || data.color === 'red') {
                setAlarm(true);
                setTimeout(() => setAlarm(false), 600);
            }
        };

        const onSacrificePeak = () => {
            setDecisionPeak('SACRIFICE');
            setTimeout(() => setDecisionPeak(null), 1500);
        };

        const onAuthorizePeak = () => {
            setDecisionPeak('AUTHORIZE');
            setTimeout(() => setDecisionPeak(null), 1500);
        };

        const onOpenModal = (data) => setModal(data);
        const onCloseModal = () => setModal(null);

        const onSystemFailure = (data) => {
            let reasonLabel = 'SISTEMA COMPROMETIDO';
            let header = { text: 'BASTIÓN COMPROMETIDO', color: 'text-red-600' };

            if (data.reason === 'ENERGY_DEPLETED') {
                reasonLabel = 'ERROR CRÍTICO: Agotamiento de Energía';
            }
            if (data.reason === 'STABILITY_COLLAPSED') {
                reasonLabel = 'SUJETO DESCONTROLADO: Inestabilidad Neural';
            }
            if (data.reason === 'EXCESSIVE_ERRORS') {
                reasonLabel = 'FALLO OPERATIVO: Exceso de Errores';
                header = { text: 'OPERADOR RELEVADO', color: 'text-red-800' };
            }

            setDeathHeader(header);
            setDeathReason(reasonLabel);
            setDeathDetails(data.details || data.text);
            setDeathStats(data.stats);
        };

        const onGameEnding = (data) => {
            const isCaos = data.faction === 'caos';
            setDeathHeader({
                text: 'PROTOCOLOS COMPLETADOS',
                color: isCaos ? 'text-purple-400' : 'text-cyan-500'
            });
            setDeathReason(`FINAL ALCANZADO: ${isCaos ? 'TRASCENDENCIA' : 'ORDEN'}`);
            setDeathDetails(data.text);
            setDeathStats(data.stats);
        };

        bus.on('TRIGGER_FLASH', onFlash);
        bus.on('SACRIFICE_PEAK', onSacrificePeak);
        bus.on('AUTHORIZE_EFFECT', onAuthorizePeak);
        bus.on('UI_MODAL_OPEN', onOpenModal);
        bus.on('UI_MODAL_CLOSE', onCloseModal);
        bus.on('SYSTEM_FAILURE', onSystemFailure);
        bus.on('GAME_ENDING', onGameEnding);
        return () => {
            bus.off('TRIGGER_FLASH', onFlash);
            bus.off('SACRIFICE_PEAK', onSacrificePeak);
            bus.off('AUTHORIZE_EFFECT', onAuthorizePeak);
            bus.off('UI_MODAL_OPEN', onOpenModal);
            bus.off('UI_MODAL_CLOSE', onCloseModal);
            bus.off('SYSTEM_FAILURE', onSystemFailure);
            bus.off('GAME_ENDING', onGameEnding);
        };
    }, []);

    // El modal de sistema (propuestas de tutorial, Configuración) bloquea al jugador:
    // el motor debe congelarse igual que con GameModal, o drena energía mientras el jugador lee.
    const hasSystemModal = Boolean(modal) && !gameModalState.visible;
    useEffect(() => {
        if (!hasSystemModal) return;
        state.isModalOpen = true;
        return () => {
            // Si GameModal tomó el relevo, él gestiona la bandera.
            if (!document.querySelector('.game-modal-overlay')) state.isModalOpen = false;
        };
    }, [hasSystemModal]);

    const isEclipse = phase === 'ECLIPSE';
    // Los avisos críticos sólo con partida en curso: no sobre el resumen de turno ni al cambiar de nivel
    const isModalOpen = useGameState('isModalOpen');
    const inPlay = gameStatus === 'PLAYING' && !isModalOpen;
    const isCriticalEnergy = inPlay && energy < 15;
    const isCriticalStability = inPlay && stability < 15;
    const isGameOver = gameStatus === 'GAME_OVER';
    const isStartMenu = gameStatus === 'START_MENU';
    // Se relee al volver al menú: el autoguardado ocurre en cada cambio de paso.
    const savedGame = useMemo(() => (isStartMenu ? persistenceManager.loadGame() : null), [isStartMenu]);

    const isLoreArchive = gameStatus === 'LORE_ARCHIVE';
    const isPaused = useGameState('isPaused');
    const stepIntro = useGameState('stepIntro');
    // Fuera del turno no hay barra ni panel de control: la pausa va en la propia pantalla
    const isStory = gameStatus === 'CINEMATIC' || gameStatus === 'MECHANIC' || (gameStatus === 'PLAYING' && !!stepIntro);
    // Cinemáticas y mecánicas piden su plano de cámara a la escena 3D
    const cineShot = useGameState('cineShot');
    const sceneShot = (!isStartMenu && !isGameOver && !isLoreArchive && stepConfig?.type !== 'gameplay') ? (cineShot || stepConfig?.shot) : null;

    const isEnding = Boolean(deathReason && deathReason.includes('FINAL'));

    // El informe final usa los totales de la partida, no los contadores del último nivel
    const reportStats = {
        processed: deathStats?.processed ?? runStats.processed ?? processedCount,
        errors: deathStats?.errors ?? runStats.errors ?? judgmentErrors,
        energy: deathStats?.energy ?? energy,
        stability: deathStats?.stability ?? stability
    };

    const rankInput = {
        ...reportStats,
        maxErrors: deathStats?.maxErrors ?? maxErrors ?? 3,
        failed: isGameOver && !isEnding
    };

    // El informe se vacía cuando la pantalla de muerte ya se desvaneció (1.5s):
    // vaciarlo al pulsar el botón hacía que cabecera y cifras cambiaran durante el fundido.
    useEffect(() => {
        if (isGameOver || !deathReason) return;
        const timer = setTimeout(() => {
            setDeathReason(null);
            setDeathDetails(null);
            setDeathStats(null);
            setDeathHeader(null);
        }, 1600);
        return () => clearTimeout(timer);
    }, [isGameOver, deathReason]);

    // Capturar el rango final para evitar parpadeo al reiniciar el nivel
    useEffect(() => {
        if (isGameOver) {
            setStableRank(calculateRank(rankInput));
        } else if (stableRank) {
            // Limpiar con retraso después de que la pantalla de muerte desaparezca (1.5s transition)
            const timer = setTimeout(() => setStableRank(null), 2000);
            return () => clearTimeout(timer);
        }
    }, [isGameOver, deathStats, deathReason]);

    // Escape y «atrás»: cierra lo que esté encima y, sin nada encima, pausa o reanuda
    const goBack = () => {
        // La ventana de sistema (Configuración, Manual) tiene prioridad: cerrarla no debe pausar.
        if (modal) return closeModal();
        if (isLevelSelectorOpen) return setIsLevelSelectorOpen(false);
        // Briefing y resumen tapan la pausa: se sale con sus botones
        if (gameModalState.visible && !gameModalState.isTutorial) return;
        // Volver a donde se abrió el archivo: desde el menú, forzar PLAYING montaba un nivel sin partida.
        if (gameStatus === 'LORE_ARCHIVE') {
            const back = state.previousGameStatus;
            state.gameStatus = back && back !== 'LORE_ARCHIVE' ? back : 'START_MENU';
            return;
        }
        if (gameStatus === 'PLAYING' || gameStatus === 'CINEMATIC' || gameStatus === 'MECHANIC') {
            const newPauseState = !state.isPaused;
            state.isPaused = newPauseState;
            bus.emit('GAME_PAUSE', { paused: newPauseState });
        }
    };
    useBackGuard(gameStatus !== 'START_MENU' || !!modal || isAchievementsOpen || isLevelSelectorOpen);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !e.repeat) goBack();
            // Escribiendo en un campo (el buscador de Eidolon), la «l» es una letra
            if (isTextField(e.target)) return;

            if (e.key.toLowerCase() === 'l' && gameStatus === 'PLAYING' && !state.isPaused && !state.focusMode) {
                state.gameStatus = 'LORE_ARCHIVE';
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [gameStatus, modal, isLevelSelectorOpen, gameModalState]);


    const rank = calculateRank(rankInput);

    // Estilo dinámico del borde del contenedor
    const gridStyle = {
        borderColor: isEclipse ? 'rgba(147, 51, 234, 0.5)' : 'rgba(120, 53, 15, 0.3)',
        boxShadow: alarm ? 'inset 0 0 40px rgba(255, 0, 0, 0.4)' : (isEclipse ? '0 0 30px rgba(147, 51, 234, 0.15)' : '0 0 15px rgba(120, 53, 15, 0.05)'),
        filter: isEclipse ? 'hue-rotate(280deg) contrast(1.1) brightness(0.8)' : isCriticalEnergy ? 'hue-rotate(-20deg) contrast(1.2)' : 'none'
    };

    // Clases dinámicas para alertas críticas
    // Sin temblor de toda la app en estado crítico: movía los botones bajo el dedo
    const criticalClass = '';
    const energyAlertClass = isCriticalEnergy ? 'shadow-[inset_0_0_100px_rgba(245,158,11,0.4)]' : '';
    const stabilityAlertClass = isCriticalStability ? 'shadow-[inset_0_0_100px_rgba(220,38,38,0.4)]' : '';

    return html`
        <div className=${`relative min-h-screen min-h-[100dvh] bg-[#0b0b0d] text-zinc-300 overflow-hidden cursor-default select-none font-mono transition-all duration-[1000ms] ${criticalClass}`}>
            
            <${Backdrop3D}
                dim=${!isStartMenu && !sceneShot}
                sect=${storyPath === 1}
                shot=${sceneShot}
            />

            <!-- Bordes de Emergencia (Degradado y Vibración) -->
            ${(isCriticalEnergy || isCriticalStability) && html`
                <div className=${`absolute inset-0 pointer-events-none z-[100] border-transparent transition-all duration-1000 animate-pulse-border-critical ${isCriticalEnergy ? 'border-amber-600/30 ' + energyAlertClass : 'border-red-600/30 ' + stabilityAlertClass}`}></div>
            `}

            <!-- VFX Perimetral Progresivo -->
            <div 
                className=${`vignette-damage ${alarm || decisionPeak ? 'active-alarm' : ''}`}
                style=${{
            zIndex: 50,
            '--vignette-opacity': decisionPeak ? 1.0 : (alarm ? 0.8 : (isEclipse ? orbitalCycle / 100 : 0)),
            boxShadow: decisionPeak === 'SACRIFICE'
                ? 'inset 0 0 150px rgba(153, 27, 27, 0.9)'
                : decisionPeak === 'AUTHORIZE'
                    ? 'inset 0 0 150px rgba(5, 150, 105, 0.8)'
                    : `inset 0 0 120px rgba(${alarm ? '153, 27, 27' : (isEclipse ? '147, 51, 234' : '0, 0, 0')}, ${alarm ? 0.6 : (isEclipse ? 0.4 : 0)})`
        }}
            >
                <div className="noise-texture"></div>
            </div>

            <!-- Overlay de Pantalla de Inicio -->
            <div className=${`start-menu ${isStartMenu ? 'active' : ''}`} inert=${isStartMenu ? undefined : ''}>
                <${TitleAmbience} active=${isStartMenu} />
                <div className="menu-stack flex flex-col items-center space-y-12">
                    <div className="text-center space-y-4">
                        <h1 className="menu-title font-bold text-zinc-100" aria-label="NAKASTHU">
                            ${'NAKASTHU'.split('').map((ch, i) => html`<span key=${i} className="menu-letter" style=${{ '--i': i }} data-ch=${ch} aria-hidden="true">${ch}</span>`)}
                        </h1>
                        <div className="menu-rule" aria-hidden="true"></div>
                        <p className="menu-sub text-[11px] text-zinc-400 tracking-[0.2em] uppercase px-4">SISTEMA DE GESTIÓN DE BIOMASA v.15.0<span className="menu-caret" aria-hidden="true">_</span></p>
                    </div>
                    
                    <div className="menu-buttons flex flex-col gap-4 w-64 max-w-[80vw]">
                        ${savedGame && html`
                            <button
                                onClick=${() => { enterFullScreenOnTouch(); gameSequencer.jumpToStep(savedGame.currentStep); }}
                                className="group relative border border-emerald-500/40 bg-emerald-950/20 px-8 py-3 hover:bg-emerald-500/20 transition-all"
                            >
                                <span className="text-emerald-400 font-mono text-sm tracking-widest uppercase">Continuar Partida</span>
                                <span className="block text-[9px] text-emerald-700 tracking-widest uppercase mt-1">${`Paso ${String(savedGame.currentStep).padStart(2, '0')} · ${STEPS_CONFIG[savedGame.currentStep]?.name || ''}`}</span>
                            </button>
                        `}
                        <button 
                            onClick=${() => {
            if (savedGame) return bus.emit('UI_MODAL_OPEN', { title: 'PARTIDA NUEVA', kind: 'NEW_GAME' });
            enterFullScreenOnTouch();
            bus.emit('GAME_START');
        }}
                            className="menu-primary group relative border border-cyan-500/40 bg-cyan-950/20 px-8 py-3 hover:bg-cyan-500/30 transition-all"
                        >
                            <span className="text-cyan-400 font-mono text-sm tracking-widest uppercase">Iniciar Juego</span>
                            <div className="absolute inset-0 border border-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity animate-pulse"></div>
                        </button>

                        <button 
                            onClick=${() => setIsLevelSelectorOpen(true)}
                            className="group relative border border-zinc-800 bg-zinc-900/10 px-8 py-3 hover:bg-zinc-800 transition-all"
                        >
                            <span className="text-zinc-500 group-hover:text-zinc-300 font-mono text-[10px] tracking-[0.2em] uppercase">Selector de Secuencias</span>
                        </button>

                        <button 
                            onClick=${() => state.gameStatus = 'LORE_ARCHIVE'}
                            className="border border-zinc-800 bg-zinc-900/60 px-8 py-2 text-zinc-400 font-mono text-xs hover:text-zinc-200 hover:border-cyan-500/30 transition-all uppercase tracking-widest"
                        >
                            Archivo de Lore
                        </button>
                        
                        <button 
                            onClick=${() => setIsAchievementsOpen(true)}
                            className="border border-zinc-800 bg-zinc-900/60 px-8 py-2 text-zinc-400 font-mono text-xs hover:text-zinc-200 hover:border-amber-500/30 transition-all uppercase tracking-widest"
                        >
                            Expediente
                        </button>

                        <button 
                            onClick=${openSettings}
                            className="border border-zinc-800 bg-zinc-900/60 px-8 py-2 text-zinc-400 font-mono text-xs hover:text-zinc-200 transition-all uppercase tracking-widest"
                        >
                            Configuración
                        </button>
                    </div>
                </div>
            </div>

            <!-- Archivo de Lore Pantalla Completa -->
            ${isLoreArchive && html`<${LoreScreen} />`}

            <!-- Protocolo de Colapso (Muerte / Final) -->
            <div className=${`death-screen ${isGameOver ? 'active' : ''}`} aria-hidden=${!isGameOver} inert=${isGameOver ? undefined : ''}>
                <div className="flex flex-col items-center space-y-8 max-w-4xl text-center px-4 overflow-y-auto max-h-screen max-h-[100dvh] py-12 custom-scrollbar">
                    <h1 className=${`font-mono text-2xl sm:text-4xl tracking-[0.15em] sm:tracking-[0.3em] uppercase font-black ${deathHeader?.color || 'text-red-600'}`}>
                        ${deathHeader?.text || 'BASTIÓN COMPROMETIDO'}
                    </h1>
                    
                    <div className="space-y-6 w-full max-w-2xl">
                        <div className=${`p-4 border bg-zinc-950/40 ${isEnding ? (deathReason.includes('TRASCENDENCIA') ? 'border-purple-900/30' : 'border-cyan-900/30') : 'border-red-900/30'}`}>
                            <p className=${`font-bold text-xl tracking-widest animate-pulse mb-2 ${isEnding ? (deathReason.includes('TRASCENDENCIA') ? 'text-purple-400' : 'text-cyan-400') : 'text-amber-500'}`}>
                                ${deathReason || 'CONEXIÓN CORTADA'}
                            </p>
                            <p className="text-zinc-400 text-[14px] leading-relaxed italic">
                                ${deathDetails || 'La integridad del sistema ha fallado irremediablemente. La biomasa residual ha sido purgada.'}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 py-6 border-y border-zinc-800/50">
                            <div className="flex flex-col items-center p-3 bg-zinc-900/40 border border-zinc-800/30">
                                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Sujetos Procesados</span>
                                <span className="text-2xl font-black text-zinc-200">${reportStats.processed}</span>
                            </div>
                            <div className="flex flex-col items-center p-3 bg-zinc-900/40 border border-zinc-800/30">
                                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Errores de Juicio</span>
                                <span className="text-2xl font-black text-red-500">${reportStats.errors}</span>
                            </div>
                            <div className="flex flex-col items-center p-3 bg-zinc-900/40 border border-zinc-800/30">
                                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Energía Final</span>
                                <span className="text-xl font-bold text-amber-400">${Math.round(reportStats.energy)}%</span>
                            </div>
                            <div className="flex flex-col items-center p-3 bg-zinc-900/40 border border-zinc-800/30">
                                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Estabilidad Final</span>
                                <span className="text-xl font-bold text-red-400">${Math.round(reportStats.stability)}%</span>
                            </div>
                            <div className="flex flex-col items-center p-3 bg-zinc-900/40 border border-zinc-800/30">
                                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Inocentes Sacrificados</span>
                                <span className="text-xl font-bold text-zinc-400">${deathStats?.innocentsSacrificed ?? stats.innocentsSacrificed}</span>
                            </div>
                            <div className="flex flex-col items-center p-3 bg-zinc-900/40 border border-zinc-800/30">
                                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Corruptos Autorizados</span>
                                <span className="text-xl font-bold text-zinc-400">${deathStats?.corruptsAuthorized ?? stats.corruptsAuthorized}</span>
                            </div>
                        </div>

                        <div className="text-center space-y-2">
                            <div className=${`text-3xl font-black tracking-widest ${stableRank?.color || rank.color}`}>RANGO: ${stableRank?.label || rank.label}</div>
                            <div className="text-[10px] text-zinc-600 uppercase tracking-[0.4em]">${stableRank?.desc || rank.desc}</div>
                        </div>
                    </div>

                    <div className="flex flex-wrap justify-center gap-3 sm:gap-6 mt-4">
                        <button 
                            onClick=${() => {
            if (isEnding) {
                // Repetir el juicio final en vez de reproducir un epílogo ya visto
                gameSequencer.jumpToStep(11);
            } else {
                gameSequencer.resetLevel();
                state.gameStatus = 'PLAYING';
            }
        }}
                            className="group relative px-6 sm:px-10 py-4 border border-red-600/50 text-red-400 font-mono text-sm hover:bg-red-900/20 transition-all uppercase tracking-[0.2em] font-bold"
                        >
                            <span className="relative z-10">${isEnding ? 'Repetir Juicio Final' : 'Reiniciar Nivel'}</span>
                            <div className="absolute inset-0 bg-red-600/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        </button>
                        <button 
                            onClick=${() => {
            bus.emit('SYSTEM_FORCE_RESET');
            state.resetState();
        }}
                            className="px-6 sm:px-10 py-4 border border-zinc-800 text-zinc-500 font-mono text-sm hover:bg-zinc-900/40 transition-all uppercase tracking-[0.2em]"
                        >
                            Ir al Inicio
                        </button>
                    </div>
                </div>
            </div>

            <!-- Renderizado Dinámico de Pantallas según Paso Narrativo -->
            <div className=${`transition-all duration-[2000ms] ${isGameOver || isStartMenu || isLoreArchive ? 'opacity-0 pointer-events-none' : ''} ${isPaused ? 'grayscale' : ''}`}>
                ${(!isGameOver && !isStartMenu && !isLoreArchive) && html`
                    <${LevelContainer} 
                        stepConfig=${stepConfig} 
                        getModuleTutorialStatus=${getModuleTutorialStatus} 
                        unlockedModules=${unlockedModules} 
                    />
                `}
            </div>

            ${isStory && !isPaused && html`
                <button className="story-pause" aria-label="Pausa" title="Pausa (Esc)" onClick=${goBack}><${Icon} name="pause" /></button>
            `}
            ${isPaused && !isLoreArchive && html`<${PauseMenu} onAchievements=${() => setIsAchievementsOpen(true)} />`}

            <${LevelSelectorModal} 
                isOpen=${isLevelSelectorOpen} 
                onClose=${() => setIsLevelSelectorOpen(false)} 
            />

            <!-- Nuevo Sistema de Modales Narrativos -->
            <${GameModal} 
                visible=${gameModalState.visible}
                mode=${gameModalState.mode}
                title=${gameModalState.title}
                content=${gameModalState.content}
                isTutorial=${gameModalState.isTutorial}
                clock=${gameModalState.clock}
                bulletin=${gameModalState.bulletin}
                stats=${state}
                onContinue=${() => {
            // El botón del modal ya emite MODAL_CLOSE y TUTORIAL_CONTINUE
        }}
            />

            <!-- Sistema de Modales Antiguo (Compatibilidad UI) -->
            ${modal && !gameModalState.visible && html`
                <div className="modal-overlay" onClick=${closeModal}>
                    <div className="bg-[#1a1a1c] border border-zinc-800 p-6 w-[500px] max-w-[94vw] max-h-[90dvh] overflow-y-auto shadow-2xl relative" onClick=${e => e.stopPropagation()}>
                        <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
                            <h2 className="text-zinc-300 font-bold tracking-widest uppercase text-sm">${modal.title}</h2>
                            <button onClick=${closeModal} aria-label="Cerrar" className="text-zinc-500 hover:text-zinc-300"><${Icon} name="close" /></button>
                        </div>
                        <div className="text-zinc-400 font-mono text-[12px] leading-relaxed my-4">
                            ${modal.kind === 'TUTORIAL_PROPOSAL' ? tutorialProposalContent(modal)
                                : modal.kind === 'NEW_GAME' ? html`<p>Tienes una partida en el paso ${String(savedGame?.currentStep).padStart(2, '0')}. Empezar de cero borra ese guardado y La lista. Se conservan los pasos abiertos, el archivo de lore y los logros.</p>`
                                : modal.content}
                            ${modal.title === 'CONFIGURACIÓN' && html`
                                <!-- Un único nodo raíz: htm devuelve un array sin keys si hay hermanos en la raíz -->
                                <div>
                                <div className="mt-6 p-4 border border-zinc-800 bg-black/40 space-y-4">
                                    <div className="flex justify-between items-center">
                                        <span className="text-zinc-500 uppercase tracking-widest text-[10px]">Visualización</span>
                                        <button 
                                            onClick=${toggleFullScreen}
                                            className="px-4 py-1 border border-cyan-900/50 text-cyan-500 text-[10px] hover:bg-cyan-500/10 transition-all uppercase tracking-widest"
                                        >
                                            ${isFS ? 'Salir Pantalla Completa' : 'Entrar Pantalla Completa'}
                                        </button>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-zinc-500 uppercase tracking-widest text-[10px]">Sacudidas y sellos</span>
                                        <button
                                            onClick=${() => { setFxReduced(!fxReduced()); setModal({ ...modal }); }}
                                            className="px-4 py-1 border border-cyan-900/50 text-cyan-500 text-[10px] hover:bg-cyan-500/10 transition-all uppercase tracking-widest"
                                        >
                                            ${fxReduced() ? 'Reducidos' : 'Completos'}
                                        </button>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-zinc-500 uppercase tracking-widest text-[10px]">Sonido</span>
                                        <button
                                            onClick=${() => { setSoundOn(!soundOn()); setModal({ ...modal }); }}
                                            className="px-4 py-1 border border-cyan-900/50 text-cyan-500 text-[10px] hover:bg-cyan-500/10 transition-all uppercase tracking-widest"
                                        >
                                            ${soundOn() ? 'Activado' : 'Silencio'}
                                        </button>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-zinc-500 uppercase tracking-widest text-[10px]">Tutoriales</span>
                                        <button
                                            onClick=${() => { if (tutorialsSkipped()) tutorialController.reactivate(); else bus.emit('TUTORIAL_SKIP_ALL'); setModal({ ...modal }); }}
                                            className="px-4 py-1 border border-cyan-900/50 text-cyan-500 text-[10px] hover:bg-cyan-500/10 transition-all uppercase tracking-widest"
                                        >
                                            ${tutorialsSkipped() ? 'Omitidos' : 'Activos'}
                                        </button>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-zinc-500 uppercase tracking-widest text-[10px]">Selector de nivel (desarrollo)</span>
                                        <button
                                            onClick=${() => { storageSet(DEV_LEVELS_KEY, devLevels() ? '0' : '1'); setModal({ ...modal }); }}
                                            aria-label=${`Selector de nivel: ${devLevels() ? 'encendido' : 'apagado'}`}
                                            className="px-4 py-1 border border-cyan-900/50 text-cyan-500 text-[10px] hover:bg-cyan-500/10 transition-all uppercase tracking-widest"
                                        >
                                            ${devLevels() ? 'Encendido' : 'Apagado'}
                                        </button>
                                    </div>
                                    <div className="flex justify-between items-center opacity-50">
                                        <span className="text-zinc-600 uppercase tracking-widest text-[10px]">Calidad_Neural</span>
                                        <span className="text-zinc-700 text-[10px]">MÁXIMA</span>
                                    </div>
                                </div>
                                
                                ${devLevels() && html`<div className="mt-6 p-4 border border-zinc-800 bg-black/40 space-y-4">
                                    <h3 className="text-zinc-500 uppercase tracking-widest text-[10px] border-b border-zinc-800 pb-2 mb-2">Ir a un nivel</h3>
                                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar">
                                        ${React.Children.toArray(Object.entries(STEPS_CONFIG).map(([id, config]) => html`
                                            <button 
                                                key=${`dev-step-${id}`}
                                                onClick=${() => {
                gameSequencer.jumpToStep(parseInt(id));
                closeModal();
            }}
                                                className="px-2 py-2 border border-zinc-800 text-zinc-500 hover:text-cyan-400 hover:border-cyan-900/50 transition-all uppercase tracking-widest text-[9px] text-left truncate"
                                            >
                                                ${id}. ${config.name}
                                            </button>
                                        `))}
                                    </div>
                                </div>`}
                                </div>
                            `}
                        </div>
                        ${modal.kind === 'TUTORIAL_PROPOSAL' ? tutorialProposalFooter(modal) : modal.kind === 'NEW_GAME' ? html`
                            <div className="flex flex-col gap-2">
                                <button onClick=${() => { closeModal(); enterFullScreenOnTouch(); gameSequencer.jumpToStep(savedGame.currentStep); }}
                                    className="w-full py-3 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 transition-all uppercase text-[11px] tracking-widest">
                                    ${`Seguir en el paso ${String(savedGame?.currentStep).padStart(2, '0')}`}
                                </button>
                                <button onClick=${() => { closeModal(); enterFullScreenOnTouch(); bus.emit('GAME_START'); }}
                                    className="w-full py-3 border border-red-900/50 text-red-400 hover:bg-red-900/10 transition-all uppercase text-[11px] tracking-widest">
                                    Empezar de cero
                                </button>
                            </div>
                        ` : modal.footer ? modal.footer : html`
                            <button 
                                onClick=${closeModal}
                                className="w-full py-2 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:bg-zinc-800 transition-all uppercase text-[12px] tracking-widest"
                            >
                                Cerrar Registro
                            </button>
                        `}
                    </div>
                </div>
            `}

            <${AchievementsPanel} isOpen=${isAchievementsOpen} onClose=${() => setIsAchievementsOpen(false)} />
            <${AchievementToast} />
            <${FeelLayer} />

            <!-- CRT Overlay Global -->
            <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,255,0.03))] bg-[length:100%_4px,3px_100%]"></div>

            <!-- Impact Flash Overlay -->
            ${flash && html`
                <div 
                    className="fixed inset-0 z-[300] pointer-events-none transition-opacity duration-75"
                    style=${{
                backgroundColor: flash.color,
                opacity: 0.3
            }}
                />
            `}
        </div>
    `;
};
