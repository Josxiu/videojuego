# 🚂 Trasnocho

*El último tren de la noche.*

Es la última corrida del Lucero, el tren nocturno de pasajeros entre Bogotá y Santa
Marta. A las 2:47 de la madrugada, dentro del túnel de La Sierpe, el reloj se detiene:
el maquinista no quiere que el viaje termine, porque esta vez no hay vuelta y tendría
que bajarse en la ciudad donde vive la hija que no le habla.

La única persona despierta es **Celeste**, revisora por una noche, diecinueve años y
once pueblos en una lata de galletas. Con la ponchadora y **Mecha**, la farola del
furgón que habla y esconde algo, entra al sueño de cada pasajero picándole el tiquete.
Cada sueño está dibujado con lo que su dueño tiene a la mano, y su mecánica es lo que
le pasa.

Juego nuevo, hecho siguiendo el brief del plan maestro. No continúa *Duermevela*: la
historia, los personajes, las técnicas y las mecánicas son otras.

## Los sueños

| # | Sueño | De quién | Técnica | Mecánica (y su ruptura) |
|---|---|---|---|---|
| 1 | **La Finca de los Puntos** | Doña Reme, 79, se está quedando ciega | Puntillismo | Buscar con una lupa; al final, buscar por el oído |
| 2 | **La Maleta de Plastilina** | Samu, 9, va a conocer a su papá | Plastilina en stop motion | Empacar poliominós; al final, abrir los broches |
| 3 | **Planos para un Puente** | Marisol, ingeniera, teme a una grieta | Cianotipia | Trazar el camino de una canica; al final, un puente de borradores |
| 4 | **Salsa en la Sexta** | Jairo, sonero sin laringe | Neón de salsoteca | Columpiarse sin tocar el piso; al final, tocarlo |
| 5 | **La Chiva de la Suerte** | Chepe, se jugó la matrícula de su hija | Pintura de chiva | Pinball; al final, dejar caer la bola |
| 6 | **El Río de Plata** | Don Efraín, filigranero con alzhéimer | Filigrana de plata | Bajar el río; al final, remar contra la corriente |
| 7 | **La Maqueta** | Abel, el maquinista | 3D (three.js) | Cambiar agujas para que el tren nunca pare; al final, frenar |
| 8 | **Andén al Amanecer** | Celeste | Óleo empastado | Saltar siempre al siguiente tren; al final, bajarse |

El tren (hub), el menú, la intro y el final están en **risografía**. Ninguna técnica
repite las de *Duermevela* ni las prohibidas por el brief.

Cada sueño tiene **tres actos**, una sorpresa en el segundo y un final que rompe su
propia regla; **cinco tiquetes viejos** (recuerdos de su dueño que llenan la libreta),
un **secreto** y una **variante Madrugada** más difícil. El final depende de lo que
elijas ante Abel, de cuántos tiquetes juntaste y de cuántos secretos encontraste: hay
cuatro (*Vía muerta*, *Cada quien a lo suyo*, *Andén lleno* y *Trasnocho*).

## Jugar

En el navegador, en PC y en celular (en horizontal). Todo se juega con **un dedo**:

- **Celular**: tocar, mantener y arrastrar según el sueño; el juego lo indica al
  empezar cada uno.
- **PC**: el ratón hace lo mismo que el dedo. Además: flechas o A/D para caminar en el
  tren, espacio o Enter para interactuar y saltar el diálogo, Esc o P para pausar,
  1/2/3 para las agujas de la maqueta, espacio para frenar o remar.

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # lint + tests + build
npm test             # tests unitarios (Vitest)
npm run test:smoke   # Playwright: todas las escenas (WebGL y Canvas), la elección y los 4 finales
```

### Parámetros de depuración (URL)

`?scene=DreamJairo&skip&act=2&madrugada&auto`

- `scene`: escena de arranque · `skip`: sin tarjeta ni diálogo de entrada · `act`: acto inicial
- `madrugada`: variante difícil · `auto`: el sueño se juega solo (lo usan las pruebas)
- `all`, `abeldone`, `choice=bajar|solo|quedarse`, `tickets=N`, `secrets=N`: fijan el estado de
  la partida para probar el tren, la elección y los finales · `canvas`: fuerza el renderer Canvas

### Cómo está hecho

- **Phaser 3 + TypeScript + Vite**, sin backend; guardado en `localStorage`.
- **Todo el arte por código**: personajes como figuras de primitivas que cada técnica dibuja
  a su manera (`src/gfx/figure.ts`), texturas generadas en lienzos fuera de pantalla.
- **El sueño en 3D** usa three.js, cargado aparte solo al entrar a la maqueta, en un lienzo
  debajo del de Phaser; si no hay WebGL, la maqueta se ve en 2D desde arriba.
- **Música y efectos por código**: secuenciador de Web Audio con instrumentos colombianos
  sintetizados (tiple, marimba de chonta, gaita, acordeón, guacharaca, tambora, salsa).
- **Textos** en español en `src/i18n/es/`, separados del código y verificados por tests
  (máximo dos líneas por globo).
- **Contenido verificado**: los tests resuelven cada maleta de Samu, simulan la canica en cada
  plano de Marisol y recorren el grafo de vías de la maqueta.

### Documentos

- `docs/biblia.md`: historia, mundo, personajes, voces, actos y finales.
- `docs/suenos/`: una ficha de una página por sueño.
- `docs/decisiones.md`: cada decisión creativa y técnica con su porqué.
- `docs/informe.md`: qué se hizo, qué quedó flojo e ideas para una versión comercial en Godot.

### Publicación

`.github/workflows/deploy.yml` compila y publica en **GitHub Pages** en cada push a esta rama
(Settings → Pages → Source: **GitHub Actions**). La versión anterior, *Duermevela*, queda en
`/duermevela/`.

Tipografías libres (SIL OFL) instaladas desde npm (`@fontsource`).
