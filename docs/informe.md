# Informe — *Trasnocho*

*Trasnocho* es un juego nuevo hecho con el brief del plan maestro, sobre la rama
`ccr-7a1acd59-omfchx` (creada desde `claude/game-polish-graphics-story-7iqqls`, como
pide el brief, sin tocar las demás ramas). De *Duermevela* solo se conservó la
configuración de herramientas.

---

## 1. Qué se hizo

### Historia y diálogos
- **Premisa con algo en juego**: el último tren nocturno Bogotá–Santa Marta se queda
  atrapado en un túnel a las 2:47 porque el maquinista no quiere llegar. Si amanece con
  el tren adentro, nadie despierta. Es una de las premisas de la lluvia de ideas del plan
  («Tren nocturno»), con reloj, antagonista y una razón por la que todos van hacia algo
  difícil.
- **Antagonista con motivos**: Abel, 38 años manejando El Lucero. En el entierro de su
  esposa iba manejando, su hija no le habla y al final de este viaje no hay vuelta. Cree
  que le ahorra un dolor a los pasajeros y le ofrece a Celeste lo que ella más quiere: un
  viaje que no termina. Es su espejo: él nunca se baja, ella nunca se queda.
- **Una guía que quiere algo**: Mecha, la farola, le dio a Abel su vidrio rojo porque a
  ella también la desguazan al amanecer; lo confiesa al final del Acto II.
- **Voces distintas**: cada personaje tiene muletilla, un tema que no toca y una forma
  de esquivar (tabla en `docs/biblia.md`), con habla regional colombiana: boyacense,
  chocoano en Bogotá, rolo, caleño, santandereano, momposino, paisa, costeño. Cada
  personaje tiene además su timbre de voz sintetizado (Jairo habla con el zumbido fijo
  de un electrolaringe).
- **Tres actos del tren** que cambian el hub (raíces y agua del túnel, anuncios del
  altavoz, luz fría, amanecer al salir) y **cuatro finales** según la elección ante Abel,
  los tiquetes y los secretos.

### Los ocho sueños
Cada uno con tres actos, una sorpresa, una ruptura de su propia regla, un secreto, cinco
tiquetes y variante Madrugada. Detalle por sueño en `docs/suenos/` y en los mensajes de
commit (un commit por sueño).

| Sueño | Técnica | Regla → ruptura |
|---|---|---|
| La Finca de los Puntos | Puntillismo (dos capas de puntos, lupa como máscara) | Mirar → encontrar por el oído |
| La Maleta de Plastilina | Plastilina en stop motion | Todo tiene que caber → abrir la maleta |
| Planos para un Puente | Cianotipia con física de canica | Camino perfecto → puente de borradores |
| Salsa en la Sexta | Neón | Nunca tocar el piso → tocarlo |
| La Chiva de la Suerte | Pintura de chiva, pinball | Mantener la bola viva → dejarla caer |
| El Río de Plata | Filigrana de plata | Todo río va para abajo → remar río arriba |
| La Maqueta | 3D en tiempo real (three.js) | El tren nunca para → frenar |
| Andén al Amanecer | Óleo empastado | Siempre el siguiente tren → bajarse |

Además, la risografía del tren, el menú, la intro y los finales. Son nueve técnicas
nuevas: ninguna de las prohibidas por el brief ni de las de *Duermevela*.

### Sensación de juego
Tarjetas de título por técnica, banners de acto, sello de llegada, sacudidas, destellos,
vibración en el celular, partículas, «hervor» de stop motion a 12 cuadros, neones que
parpadean, música por capas que crece con cada acto (doce pistas originales sobre ritmos
colombianos: bambuco, carranga, currulao, salsa, cumbia, cumbia ribereña) y opción de
«menos sacudidas».

### Rejugabilidad
- 40 tiquetes viejos con fecha, ruta y recuerdo, que llenan la libreta de la revisora.
- En el sueño final, los pasajeros de los que juntaste los cinco tiquetes ayudan a
  Celeste: los coleccionables cambian el clímax, no solo el final.
- 8 secretos, 8 variantes Madrugada (con sello dorado en la libreta) y 4 finales.

### Forma de trabajo y verificación
- Biblia, fichas y registro de decisiones escritos antes de programar (21 decisiones).
- Tras cada sueño: lint, tests, build y una partida con el navegador automatizado
  (modo `?auto` que juega el sueño solo) con capturas revisadas. Los bots encontraron
  errores reales: un valle del plano 3 donde la canica se quedaba atascada, y trenes del
  sueño final que se alejaban para siempre.
- 35 tests unitarios: integridad de textos, guardado, finales, solucionador de maletas,
  simulación de cada plano de la canica (con fatiga) y grafo de vías.
- `npm run test:smoke`: las 12 escenas en WebGL y en Canvas, el lienzo en un celular
  horizontal, la elección ante Abel y los cuatro finales.

---

## 2. Qué quedó flojo

1. **La duración no está medida con personas.** Estimo entre 45 y 70 minutos para una
   primera partida (los bots tardan de 1 a 3 minutos por sueño y una persona tarda más),
   cerca del piso del rango pedido (60–90). Con Madrugada y coleccionables sube, pero no
   lo he verificado.
2. **La dificultad está ajustada por bots, no por gente.** Los rompecabezas tienen
   solución garantizada por tests, pero si son divertidos, frustrantes o triviales
   (sobre todo el columpio de Jairo, el pinball de Chepe y los saltos del sueño final)
   solo se sabe mirando jugar a alguien.
3. **Los personajes casi no se animan.** Las figuras de primitivas sostienen la silueta
   en todas las técnicas, pero en varios sueños Celeste y los pasajeros son imágenes
   quietas, y la Celeste al óleo queda algo empastada. No hay expresiones faciales.
4. **La música se repite.** Las pistas son bucles de 24 a 64 pasos; en un sueño largo se
   nota. La síntesis no tiene la calidez de instrumentos grabados.
5. **Teclado desigual.** El brief pide un dedo y eso se cumple, pero la maleta de Samu y
   los planos de Marisol necesitan ratón en PC; no tienen control completo por teclado.
6. **El diálogo regional necesita una lectura humana.** Está escrito con cuidado para no
   caricaturizar, pero el «sumercé», el voseo caleño o el «ajá» costeño los tiene que
   revisar alguien de cada región, en voz alta, como dice el plan.
7. **El 3D es pesado para celulares viejos.** three.js agrega unos 190 kB comprimidos
   (se cargan solo al entrar a la maqueta) y la escena usa sombras. Hay vista 2D de
   respaldo si no hay WebGL, pero no medí el rendimiento en un teléfono de gama baja.
8. **La resolución es fija (960×540).** En pantallas muy anchas quedan franjas; en
   celulares pequeños el texto de interfaz de 14–16 px queda chico.
9. **La publicación depende de la configuración del repositorio.** El flujo de Pages
   publica desde esta rama; si el entorno `github-pages` solo permite otras ramas, hay
   que autorizarla en Settings → Environments.

---

## 3. Qué llevar a una versión comercial en Godot

1. **El estilo en shaders, no en texturas.** Cada técnica como material de
   `CanvasItem` sobre arte limpio: puntillismo como posproceso con máscara (la lupa es
   un uniforme), cianotipia como mapa de tono a azul de Prusia con grano, neón con
   *bloom* del `WorldEnvironment`, filigrana como contorno metálico con brillo, óleo con
   filtro Kuwahara y pinceladas orientadas por el flujo de la imagen, plastilina con
   *normal maps* y saltos de cuadro. Así se dibuja a cada personaje una sola vez, como
   recomienda el plan, y el shader le pone la técnica.
2. **Animación por huesos.** Una ilustración por personaje, recortada por partes y
   animada con `Skeleton2D`: Celeste necesita caminar, saltar, picar el tiquete y
   reaccionar en cada sueño.
3. **La maqueta en 3D nativo.** `GridMap` para las vías, luz de lámpara con sombras
   suaves, profundidad de campo de foto de maqueta (*tilt-shift*) y el tren como cuerpo
   con física de vagones. Es el mejor material para el tráiler.
4. **Música grabada con músicos colombianos.** Tiple y requinto para Reme, marimba de
   chonta y cununos para Samu, una orquesta de salsa para Jairo, gaitas y tambora para
   Efraín, y el tema del tren como hilo. Mantener el sistema de capas que crecen por acto
   con `AudioStreamInteractive`, y voces grabadas para las líneas clave (Abel, Mecha).
5. **Diálogo en Dialogic con revisión regional**, localización a inglés y portugués
   desde el inicio (las claves ya están separadas por sueño) y lectura en voz alta con
   hablantes de cada región.
6. **Pruebas con gente antes de pulir.** Medir dónde se atoran en cada sueño (el plan
   pide tres personas por prototipo), ajustar la duración a 2–3 horas sumando un sueño
   corto por coche de día (el tren en la estación) y recortar lo que no divierta.
7. **Accesibilidad**: reasignación de controles, modo sin tiempo para las variantes,
   subtítulos para los sonidos del Acto III de Reme (ya tiene indicador visual), tamaño
   de texto ajustable y alto contraste por técnica.
8. **Página de Steam con el gancho visual**: «la misma revisora en ocho técnicas» en
   videos cortos, demo con el Acto I del tren (Reme, Samu y Marisol) para el Next Fest,
   y logros ligados a tiquetes, secretos y madrugadas.
