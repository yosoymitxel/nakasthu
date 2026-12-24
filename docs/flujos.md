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
- **B (propuesta):** confirmar «Reiniciar Nivel»; pasar al español los rótulos que quedan (BRIEFING_INIT, POWER GRID, LOCKED_ACCESS).
- **C (propuesta):** guardar a mitad de turno; volumen gradual en lugar de sí/no; sincronizar la partida entre dispositivos.

# Flujos de los minijuegos

Cada fila M1–M12 tiene su prueba en `qa/regression/minigames.spec.mjs`, en PC y en móvil.

## Recorrido

| Minijuego | Dónde | Qué ve | Qué toca | Resultado | Error posible |
|---|---|---|---|---|---|
| Monolito | Paso 2 | La piedra y una barra | Mantiene el dedo o Espacio unos 2,5 s | 100 % y paso 3 | Soltar: la barra baja |
| Resonancia | Avería, desde el paso 4 | Dos ondas y dos mandos con muesca | Lleva cada mando a su muesca | Se cierra sola, +10 estabilidad | Desviada, baja la estabilidad |
| Válvulas O2 | Avería | Cuatro válvulas; el orden se enciende una vez | Repite el orden | O2 estable 10 s | Orden incorrecto: se vuelve a mostrar |
| Circuito | Avería | Tablero 12×6 con celdas quemadas | Arrastra o toca de IN a OUT | +15 energía | Celda quemada: se detiene ahí |
| Pozo | Desde el paso 6, Sistemas o Monitor | Residuo y extractores | Bombea, compra, inyecta | Energía a cambio de estabilidad | Sin residuo: botones apagados |
| Informes | Paso 7 | Doce informes y un reloj de 18 s | Lee o sella | Frase según lo que leyó | Se acaba el tiempo: los sella el supervisor |
| Buscador de Eidolon | Paso 10 | Campo y nombres sugeridos | Escribe o toca un nombre | Ficha | Sin coincidencias: lo dice |
| Consola de Leina | Paso 11 | Cuatro comandos y la chuleta | 1 2 3 4 o 4 3 2 1 | Uno de los dos finales | Fuera de orden: la secuencia se anula |

## Auditoría del 24/12/2026

Sobre la versión publicada (c08d929): M1 a M5, M7 y M8 con las pruebas en PC y Pixel 7; M6 con las pruebas y a mano; M10 a mano en 500×900 (el clic automático, visto en el código). M12 salió en la vuelta de validación. Fallaban diez de once.

| # | Flujo | Esperado | Real | Severidad |
|---|---|---|---|---|
| M1 | Monolito: perder el dedo o la ventana | Deja de sincronizar | Se completaba solo | Media |
| M2 | Resonancia: mover el mando | Solo cobra el reloj | Cada movimiento cobraba estabilidad: arreglarla la bajaba | Alta |
| M3 | Válvulas: ver el orden | Se muestra al mirarlas | En móvil pasaba con el jugador en Mando, y en PC detrás de la pausa: primer intento a ciegas | Alta |
| M4 | Circuito: arrastre rápido | Sigue al dedo | Se cortaba en la primera celda saltada | Alta |
| M5 | Circuito: premio | +15 una vez | Otra celda de salida en el mismo segundo pagaba de nuevo | Media |
| M6 | Paso 6: módulos siempre abiertos | Responden | Muertos mientras alguien hablaba | Alta |
| M7 | Informes: pausa | Botón a la vista y reloj quieto | Botón y menú tapados, el mensajero seguía corriendo | Alta |
| M8 | Buscador: escribir «Elara» | Busca a Elara | La «l» abría el Archivo de Lore y sacaba de la escena | Crítica |
| M9 | Consola de Leina | Comandos y pausa a la vista | Bien | — |
| M10 | Pozo | Quieto en pausa | Intro seguía bombeando en pausa, y mantenerlo era un clic automático | Media |
| M12 | Aviso de avería en móvil | Deja sentenciar | Tapaba AUTORIZAR y REASIGNAR: había que ir a repararla primero | Alta |
| — | Mandos y botones con el dedo | 32 a 40 px | 8 px los mandos de resonancia, unos 20 los botones del Pozo | Media |
| — | Rótulos | Dicen el estado | «STATUS: CRÍTICO» sin avería y «LINK_ESTABLISHED» con la red cortada | Baja |

M11: el selector de nivel de desarrollo queda en Configuración, apagado por defecto y activable.

## Fases

- **A (publicada el 24/12/2026):** todo lo de la tabla.
- **B:** el paso 6 empieza con una avería de resonancia a los dos segundos de turno, cuando nadie habla (rama `averia-paso-6`, prueba M13).
- **B (propuesta, cambia la dificultad):** en el paso 6 el circuito da +15 de energía sin avería, las veces que se quiera.
- **C (propuesta):** jugar el circuito con las flechas del teclado.
