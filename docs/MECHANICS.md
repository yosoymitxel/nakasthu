# MECÁNICAS DE JUEGO: PROYECTO NAKASTHU

## RESUMEN
Simulador de gestión de un portal dimensional donde el jugador actúa como operador de "El Bastión". Debe equilibrar recursos técnicos (Nakasthu) y sociales (Fe/Política) mientras inspecciona sujetos para el ascenso o el sacrificio.

## 1. SISTEMAS PRINCIPALES

### A. MOTOR DE LÓGICA POLIMÓRFICA (MechanicManager)
Centraliza el comportamiento de los roles del jugador (Técnico vs. Religioso) en un solo motor.
- **Ruta Técnico/Operador:** Enfocado en eficiencia, utilidad técnica y filtración química.
- **Ruta Religioso/Líder:** Enfocado en devoción, sincronía espiritual y consagración.
- **Mecánicas Únicas:** El sistema permite inyectar nuevas mecánicas (SYNC, DECISION, etc.) mediante configuración JSON sin alterar el núcleo.

### B. MOTOR NAKASTHU (Gestión de Recursos)
El núcleo del juego. Simula la estabilidad física del portal.
- **Input:** Cristales de Nakasthu (obtenidos por sacrificios).
- **Variable Crítica:** `Stability` (0-100%).
- **Mecánica de Resonancia (Osciloscopio):**
    - El jugador debe alinear su onda de frecuencia con la onda objetivo del Monolito.
    - **Visualización:** Gráfico de ondas en tiempo real (MOD-06).
    - **Control:** Sliders de frecuencia y fase.
    - **Impacto:** La desincronía drena estabilidad; la sincronía perfecta la recupera.

### C. BIO-ESCANER (Inspección & Filtrado)
Módulo MOD-01 para la inspección de sujetos.
- **Tipos de Escaneo:** Térmico, Neural, Nakara, Biométrico y Resonancia.
- **Bloqueo de Acción:** No se puede autorizar o sacrificar sin haber realizado el escaneo requerido por el sistema en ese momento.
- **Detección de Corrupción:** El jugador debe identificar sujetos corruptos basándose en los resultados de los escaneos y diálogos.

### D. TERMINAL DE COMANDOS (CLI)
Interfaz de línea de comandos para operaciones avanzadas.
- **Acciones:** Notificaciones de sistema, alertas de error y logs de procesamiento.
- **Integración:** El terminal responde a las acciones del jugador con feedback narrativo y técnico detallado.

## 2. ECONOMÍA DEL JUEGO
| Recurso | Se gana con... | Se gasta en... | Consecuencia de Agotamiento |
| :--- | :--- | :--- | :--- |
| **Energía** | Sacrificios corruptos | Autorizaciones / Escaneos | Apagado del sistema (Game Over) |
| **Estabilidad**| Sincronía / Decisiones correctas | Desincronía / Errores | Colapso neural (Game Over) |
| **Paz Social** | Decisiones morales | Incidentes / Sabotajes | Disturbios / Motín |
| **Cuota** | Procesar sujetos | Tiempo (Ticks) | Fracaso de misión |

### Lo que pesa entre turnos (`src/utils/pressureUtils.js`)
- **Horas de turno** (`state.shiftHours`, `CONFIG.FATIGUE`): cada turno jugable suma `meta.shiftHours` (4: 10, 6: 14, 8: 12, 10: 16) y una hora por cada 90 s jugados (tope +4). No se reinician con el paso; el selector y «Continuar» parten de la suma base. Desde 24 h la energía del turno empieza 10 más abajo; desde 36 h los mensajes de Coms tardan el doble y AUTORIZAR/REASIGNAR piden dos pulsaciones («OTRA VEZ»). Se ven en la barra de objetivo («TURNO 38 H») y en el resumen de turno.
- **Paso 6** (`meta.timeMultiplier`): la energía se gasta 1,5 veces más rápido.
- **Paso 10** (`meta.massAdmission`): consagrar no gasta energía. `meta.siege`: cada 3 sujetos, un parte del cerco en Coms; los cinco primeros suben la cuota en 1 y acortan la espera entre sujetos. Los recurrentes con `returned` salen del portal: escáneres nominales, ninguna decisión es error, su primera línea siempre dice lo mismo con otras palabras. El resumen cuenta «Devueltos: N. Describieron un lugar: 0».
- **Registro: Kamin** (`src/data/kaminRegister.js`, panel MOD-08 y terminal): un escalón por técnica, con los fieles de cada momento; se escribe solo al llegar a su paso o a su posición de la cola. En el paso 10 cada parte del cerco suma sus llegadas.
- Balance: `__tests__/balance_step4.test.js` simula cada turno con toda la presión (≥ 70 % de turnos ganados).

### El Pozo de extracción (`src/systems/Extraction.js`, vista `ExtractionWell.js`)

Capa incremental al estilo de los clickers, en una pestaña del panel de disturbios (R_BOTTOM). Valores en `CONFIG.EXTRACTION`.

- **Residuo**: lo da el bombeo manual (1 + 5 % de lo que rinde el pozo por segundo), cada corrupto sacrificado (+25) y los extractores, solos, en cada tick.
- **Extractores**: Sonda (0,2/s), Bobina (1,5/s) y Sifón (10/s); en la ruta sectaria Cánula, Relicario y Cáliz. Cada uno cuesta `C_0 · 1,15^n`; se compran de a 1, de a 10 o el máximo que alcance.
- **Hitos**: con 10, 25, 50 y 100 unidades, ese extractor rinde el doble.
- **Carga**: cada extractor pesa sobre la estabilidad (Sonda 1, Bobina 4, Sifón 15 puntos; 0,001 de estabilidad por segundo y punto, como mucho 0,06/s). Extraer más cuesta.
- **Inyección**: +10 de energía por `40 · 1,35^k` de residuo, donde k son las inyecciones del paso; el cambio de paso lo reinicia.
- **Historia**: al llegar al paso 6, Orval Drexler (ruta técnica) o Kamin (ruta de la Orden) lo presentan por Coms, una vez por partida.
- **Ruta de la Orden**: interfaz en púrpura, Ofrendas en vez de Residuo, y cada bombeo suma 0,5 de fe.
- **Balanza**: cada 1000 de residuo extraído en la partida suma un punto al CAOS en `FactionSystem`. Extraer ensancha la grieta.
- **Duración**: el pozo dura la partida. Sobrevive a los saltos de paso y se vacía con una partida nueva (`SYSTEM_FORCE_RESET`). Solo produce mientras se juega; no hay ganancia con el juego cerrado.

## 3. SINGLE SOURCE OF TRUTH (Arquitectura)
Todas las constantes de balance (tiempos, costes, probabilidades) están centralizadas en `gameConfig.js`. Los componentes de UI son "tontos" y solo representan el estado gestionado por el Core y los Services.
