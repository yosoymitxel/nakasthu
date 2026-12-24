# Flujos del jugador

**Objetivo:** que alguien sin instrucciones llegue del menú al FIN, y que pueda parar, salir y volver sin perder nada ni buscar botones.

Referencias: *Metal Gear Solid V* pausa también en las escenas, con seguir y saltar ([manual de Konami](https://us-support.konami.com/hc/en-us/articles/4633468643479-Pause-Menu)). Cada flujo F1–F11 tiene su prueba en `qa/regression/flows.spec.mjs`.

## Tareas principales

| Tarea | Qué ve | Qué toca | Resultado | Error posible |
|---|---|---|---|---|
| Empezar | Menú | Iniciar Juego | Cinemática 01 | Con partida guardada: avisa antes de borrarla (F5) |
| Seguir | «Continuar Partida · Paso N» | Ese botón | Briefing del paso N | Guardado corrupto: no se ofrece |
| Jugar un turno | Guía escanear → interrogar → sentenciar | Los tres pasos, en cualquier orden permitido | Siguiente sujeto | Energía agotada, avería, exceso de errores |
| Cerrar el turno | Resumen con rango | Continuar / Reiniciar día (F1) | Paso siguiente / mismo paso desde cero | — |
| Parar y salir | Pausa siempre visible (F3, F4) | Manual, archivo, ajustes, guardar, salir | Menú | Al salir, el turno en curso vuelve a empezar (lo dice la pausa) |

## Auditoría del 24/12/2026

Recorrido en la web publicada (773c0a8) a 500×900 y 1440×900. «Código» = visto en el código, confirmado después por la prueba.

| # | Flujo | Esperado | Real | Severidad | Cómo se vio |
|---|---|---|---|---|---|
| F1 | Reiniciar día en el resumen | Repite el paso | El botón fallaba y no hacía nada | Crítica | Código |
| F2 | Escanear mientras el sujeto habla | El aviso «se requiere escaneo» lleva a un escáner que funciona | Escáner apagado hasta tocar TERMINAR; con teclado sí andaba | Alta | Navegador |
| F3 | Pausar una cinemática o el monolito | Pausa y salida | Ni botón ni Escape: solo recargar | Alta | Navegador |
| F4 | Manual, sonido y archivo durante la partida | En la pausa | Manual en un botón «M», apagado durante cada charla; sonido solo en el menú inicial | Alta | Navegador |
| F5 | Iniciar Juego con partida guardada | Aviso | Pisaba el guardado sin decir nada | Alta | Navegador |
| F6 | Rejugar un paso viejo | «Continuar» sigue en el último | «Continuar» retrocedía | Media | Código |
| F7 | Atrás en el celular | Pausa | Salía del juego | Alta | Código |
| F8 | Escape en el selector | Se cierra | No pasaba nada; la X no tenía nombre | Baja | Navegador |
| F9 | Cambiar de pestaña tras decidir | Se queda donde tocaste | El siguiente sujeto te devolvía a Mando | Media | Navegador |
| F10 | Volver a ver los tutoriales | Un ajuste | «Omitir todo» era para siempre | Media | Código |
| F11 | Guardar Partida | Confirmación | Se cerraba la pausa sin decir nada | Media | Navegador |
| — | Logros «Enlace neural» y «Sin preguntas» | Por interrogar / no interrogar | Contaba que el sujeto hablara solo: uno se regalaba y el otro casi no salía | Media | Navegador |
| — | «Reiniciar Juego» en la pausa | Empezar de cero | Hacía lo mismo que «Salir al Menú» | Baja | Navegador |
| — | Barras «System_Power» y «Neural_Integrity» | Energía y Estabilidad, como en los textos | En inglés | Baja | Navegador |
| — | Botones con el dedo | 44 px | Unos 26 px en menú y pausa | Media | Navegador |

## Fases

- **A (publicada el 24/12/2026):** todo lo de la tabla.
- **B (propuesta):** quitar de Configuración el «Selector de Nivel [DEV]», que abre los 13 pasos a cualquiera; confirmar «Reiniciar Nivel»; pasar al español los rótulos que quedan (BRIEFING_INIT, POWER GRID, LOCKED_ACCESS); que el protocolo O2 no diga «CRÍTICO» sin avería.
- **C (propuesta):** guardar a mitad de turno; volumen gradual en lugar de sí/no; sincronizar la partida entre dispositivos.
