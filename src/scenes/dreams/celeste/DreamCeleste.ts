import { DEPTH, FONT, H, W, txt, type DreamId } from '../../../config';
import { addTexture, css, fbm, jitter, makeCanvas, noise2D, rng } from '../../../gfx/canvas';
import {
  CELESTE_PAL,
  PEOPLE,
  celeste,
  drawOil,
  figureTexture,
  person,
  type PersonId,
  type Prim,
} from '../../../gfx/figure';
import { T, fmt } from '../../../i18n';
import { Audio } from '../../../systems/audio/Audio';
import type { TrackId } from '../../../systems/audio/tracks';
import { debug } from '../../../systems/debug';
import { THEMES } from '../../../systems/dialogue';
import { Juice } from '../../../systems/juice';
import { Save } from '../../../systems/save';
import { hint, toast } from '../../../systems/ui';
import { DreamScene } from '../../DreamScene';

const GROUND = 486;
const GRAV = 1700;
const COACH_W = 300;
/** Celeste corre sobre el techo: siempre hacia el siguiente tren. */
const RUN = 90;

interface TrainCar {
  x: number;
  y: number;
  w: number;
  vx: number;
  /** Velocidad base y fase de la oscilación: los huecos respiran pero no se alejan. */
  base: number;
  phase: number;
  img: Phaser.GameObjects.Image;
  contrary?: boolean;
  helper?: { id: PersonId; used: boolean; img: Phaser.GameObjects.Image };
}

interface Pick {
  x: number;
  y: number;
  /** Vagón al que va pegado (los tiquetes viajan con su tren). */
  car?: TrainCar;
  dx: number;
  bob: number;
  kind: 'town' | 'gold';
  i: number;
  obj: Phaser.GameObjects.Image;
  taken: boolean;
}

/** Sueño 8 — Andén al Amanecer (óleo empastado · siempre el siguiente tren). */
export class DreamCeleste extends DreamScene {
  readonly dream: DreamId = 'celeste';
  readonly theme = THEMES.oil;
  readonly card = { bg: 0x2a1f3a, ink: '#fff4dc', accent: '#ffc861', font: FONT.oil };
  readonly music: TrackId = 'celeste';

  private p = { x: 200, y: 300, vx: 0, vy: 0, on: null as TrainCar | null };
  private lastCar: TrainCar | null = null;
  private cars: TrainCar[] = [];
  private picks: Pick[] = [];
  private cel!: Phaser.GameObjects.Image;
  private sky!: Phaser.GameObjects.TileSprite;
  private hills!: Phaser.GameObjects.TileSprite;
  private fields!: Phaser.GameObjects.TileSprite;
  private groundImg!: Phaser.GameObjects.TileSprite;
  private dawn!: Phaser.GameObjects.Rectangle;
  private follow!: Phaser.GameObjects.Zone;
  private holding = false;
  private jumpHeld = 0;
  private tinCount = 0;
  private tinText!: Phaser.GameObjects.Text;
  private lastSafe: TrainCar | null = null;
  private missIdx = 0;
  private people: {
    x: number;
    obj: Phaser.GameObjects.Image;
    label: Phaser.GameObjects.Text;
    said: boolean;
    line: string;
  }[] = [];
  private secretDone = false;
  private auto = false;
  private landed = false;
  private idleOnLucero = 0;
  private hinted = false;
  private worldObjs: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('DreamCeleste');
  }

  private get C() {
    return T.dreams.celeste;
  }

  protected build(): void {
    this.auto = debug.flag('auto');
    this.secretDone = false;
    this.tinCount = 0;
    this.makeTextures();
    this.sky = this.add
      .tileSprite(0, 0, W, 330, 'oil-sky')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(0);
    this.hills = this.add
      .tileSprite(0, 210, W, 200, 'oil-hills')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(1);
    this.fields = this.add
      .tileSprite(0, 330, W, 170, 'oil-fields')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(2);
    this.groundImg = this.add
      .tileSprite(0, GROUND, W, H - GROUND, 'oil-ground')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(3);
    this.dawn = this.add
      .rectangle(0, 0, W, H, 0x2a1050, 0.45)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(4);
    this.cel = this.add.image(0, 0, 'oil-cel').setOrigin(0.5, 1).setDepth(20);
    this.follow = this.add.zone(0, H / 2, 2, 2);
    this.cameras.main.startFollow(this.follow, true, 0.1, 0.1, -180, 0);
    this.tinText = this.add
      .text(24, 58, '', txt(18, '#ffc861', FONT.oil, { stroke: '#2a1f3a', strokeThickness: 4 }))
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    this.input.on('pointerdown', () => (this.holding = true));
    this.input.on('pointerup', () => (this.holding = false));
    this.input.keyboard?.on('keydown-SPACE', () => (this.holding = true));
    this.input.keyboard?.on('keyup-SPACE', () => (this.holding = false));
  }

  private makeTextures(): void {
    if (this.textures.exists('oil-sky')) return;
    const strokes = (
      key: string,
      w: number,
      h: number,
      color: (x: number, y: number) => number,
      n: number,
      len: number,
      width: number,
      seed: number,
      flowScale = 160,
      alphaBg = true,
    ) => {
      const [c, ctx] = makeCanvas(w, h);
      const r = rng(seed);
      const nz = noise2D(seed);
      if (alphaBg) {
        ctx.fillStyle = css(color(w / 2, h / 2));
        ctx.fillRect(0, 0, w, h);
      }
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const x = r() * w;
        const y = r() * h;
        // flujo en remolino, periódico en x para que el mosaico no tenga costura
        const t = x / w;
        const a1 = fbm(nz, x / flowScale, y / flowScale, 3);
        const a2 = fbm(nz, (x - w) / flowScale, y / flowScale, 3);
        const ang = (a1 * (1 - t) + a2 * t) * Math.PI * 4;
        const L = len * (0.6 + r() * 0.8);
        ctx.strokeStyle = css(jitter(color(x, y), 22, r));
        ctx.lineWidth = width * (0.6 + r() * 0.8);
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(ang) * L, y - Math.sin(ang) * L);
        ctx.quadraticCurveTo(x, y, x + Math.cos(ang + 0.3) * L, y + Math.sin(ang + 0.3) * L);
        ctx.stroke();
      }
      addTexture(this, key, c);
    };
    const skyCol = (_x: number, y: number) => {
      const t = y / 330;
      if (t < 0.3) return 0x5a4a9a;
      if (t < 0.55) return 0xd86a8a;
      if (t < 0.8) return 0xf2a060;
      return 0xffd27a;
    };
    strokes('oil-sky', 1024, 330, skyCol, 9000, 9, 5, 3);
    // sol empastado
    const sun = this.textures.get('oil-sky').getSourceImage() as HTMLCanvasElement;
    const sctx = sun.getContext('2d')!;
    const r = rng(9);
    for (let k = 0; k < 600; k++) {
      const a = r() * Math.PI * 2;
      const d = r() * 46;
      sctx.strokeStyle = css(jitter(d < 30 ? 0xfff0a0 : 0xffc040, 20, r));
      sctx.lineWidth = 4;
      sctx.beginPath();
      const x = 700 + Math.cos(a) * d;
      const y = 250 + Math.sin(a) * d;
      sctx.moveTo(x, y);
      sctx.lineTo(x + Math.cos(a + 1.6) * 7, y + Math.sin(a + 1.6) * 7);
      sctx.stroke();
    }
    (this.textures.get('oil-sky') as Phaser.Textures.CanvasTexture).refresh();
    strokes(
      'oil-hills',
      1024,
      200,
      (x, y) => {
        const top =
          70 + Math.sin((x / 1024) * Math.PI * 4) * 30 + Math.sin((x / 1024) * Math.PI * 10) * 10;
        if (y < top) return 0x000000;
        return y < top + 20 ? 0xf2f0ff : y < 140 ? 0x6a5aa8 : 0x4a6a9a;
      },
      5000,
      7,
      5,
      5,
      90,
      false,
    );
    // quitar el «cielo negro» de los cerros (transparente)
    const hc = this.textures.get('oil-hills').getSourceImage() as HTMLCanvasElement;
    const hctx = hc.getContext('2d')!;
    const img = hctx.getImageData(0, 0, hc.width, hc.height);
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i] < 40 && img.data[i + 1] < 40 && img.data[i + 2] < 40) img.data[i + 3] = 0;
    }
    hctx.putImageData(img, 0, 0);
    (this.textures.get('oil-hills') as Phaser.Textures.CanvasTexture).refresh();
    strokes(
      'oil-fields',
      1024,
      170,
      (_x, y) => (y < 60 ? 0x3a8a4a : y < 120 ? 0x5aa850 : 0x8ab840),
      5000,
      8,
      6,
      7,
      70,
    );
    strokes('oil-ground', 512, 60, (_x, y) => (y < 14 ? 0xb0a090 : 0x6a5040), 1600, 7, 5, 8, 50);
    // vagones pintados
    const coach = (key: string, base: number, w = COACH_W) => {
      const [c, ctx] = makeCanvas(w, 96);
      const rr = rng(base & 0xff);
      ctx.fillStyle = css(base);
      ctx.beginPath();
      ctx.roundRect(2, 8, w - 4, 76, 12);
      ctx.fill();
      ctx.lineCap = 'round';
      for (let i = 0; i < 700; i++) {
        const x = 6 + rr() * (w - 12);
        const y = 12 + rr() * 68;
        ctx.strokeStyle = css(jitter(base, 30, rr));
        ctx.lineWidth = 3 + rr() * 3;
        ctx.beginPath();
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y + (rr() - 0.5) * 3);
        ctx.stroke();
      }
      for (let k = 0; k < Math.floor(w / 46); k++) {
        ctx.fillStyle = css(jitter(0xffe08a, 25, rr));
        ctx.fillRect(18 + k * 46, 26, 26, 22);
      }
      ctx.fillStyle = css(0x2a1f3a);
      for (const wx of [40, w - 40]) {
        ctx.beginPath();
        ctx.arc(wx, 88, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = css(0x2a1f3a);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(2, 8, w - 4, 76, 12);
      ctx.stroke();
      addTexture(this, key, c);
    };
    coach('oil-car-0', 0xc84a3a);
    coach('oil-car-1', 0x3a6ab0);
    coach('oil-car-2', 0xd8a040);
    coach('oil-car-3', 0x5a8a5a);
    coach('oil-lucero', 0x1f7a5a, 340);
    // tiquetes
    const tk = (key: string, col: number) => {
      const [c, ctx] = makeCanvas(36, 24);
      ctx.fillStyle = css(col);
      ctx.fillRect(2, 2, 32, 20);
      ctx.fillStyle = css(0xc8283c);
      ctx.fillRect(2, 2, 32, 5);
      ctx.strokeStyle = css(0x2a1f3a);
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 32, 20);
      addTexture(this, key, c);
    };
    tk('oil-town', 0xf6ead0);
    tk('oil-gold', 0xffd36b);
    // figuras al óleo
    const fig = (
      key: string,
      prims: ReturnType<typeof celeste>,
      pal: typeof CELESTE_PAL,
      sc = 1.2,
    ) =>
      figureTexture(this, key, prims, sc, (ctx, o) => drawOil(ctx, prims, { ...o, pal }, 5), pal);
    fig('oil-cel', celeste(0, true), CELESTE_PAL);
    for (const id of [
      'reme',
      'samu',
      'marisol',
      'jairo',
      'chepe',
      'efrain',
      'carmenza',
      'daniela',
    ] as PersonId[]) {
      fig(`oil-${id}`, person(id), PEOPLE[id].pal);
    }
    // Tigre, el perro que se quedó en Yondó
    const dog: Prim[] = [
      { k: 'line', pts: [-12, -18, -12, -2], w: 4, role: 'coatDark' },
      { k: 'line', pts: [10, -18, 10, -2], w: 4, role: 'coatDark' },
      { k: 'line', pts: [-18, -24, -28, -36], w: 4, role: 'coat' },
      { k: 'ell', x: 0, y: -24, rx: 18, ry: 9, role: 'coat' },
      { k: 'ell', x: 18, y: -34, rx: 8, ry: 7, role: 'coat' },
      { k: 'ell', x: 14, y: -40, rx: 3, ry: 5, role: 'coatDark' },
      { k: 'ell', x: 21, y: -35, rx: 1.3, ry: 1.3, role: 'eye' },
    ];
    fig('oil-tigre', dog, { coat: 0xc8843a, coatDark: 0x7a4a1a, eye: 0x1a0f0a });
    // la mamá de Celeste: el pelo y la ropa de ella, otra edad
    fig('oil-ma', person('daniela'), {
      ...PEOPLE.daniela.pal,
      coat: 0xd86a3a,
      coatDark: 0xa04a2a,
      a: 0xd86a3a,
      pants: 0x3a3050,
      hair: 0x2a1a14,
    });
  }

  // ---------------- Actos ----------------

  protected startAct(n: number): void {
    void this.loadAct(n);
  }

  private clearWorld(): void {
    for (const c of this.cars) {
      c.img.destroy();
      c.helper?.img.destroy();
    }
    for (const k of this.picks) k.obj.destroy();
    for (const pp of this.people) {
      pp.obj.destroy();
      pp.label.destroy();
    }
    for (const o of this.worldObjs) o.destroy();
    this.cars = [];
    this.picks = [];
    this.people = [];
    this.worldObjs = [];
  }

  private async loadAct(n: number): Promise<void> {
    this.clearWorld();
    this.landed = false;
    this.idleOnLucero = 0;
    this.hinted = false;
    if (n === 2) await this.say(this.C.act2Lines);
    if (n === 3) await this.say(this.C.act3Lines);
    this.tweens.add({
      targets: this.dawn,
      fillAlpha: n === 1 ? 0.45 : n === 2 ? 0.25 : 0.05,
      duration: 1500,
    });
    if (n === 3) this.buildLucero();
    else this.buildTrains(n);
    const first = this.cars[0];
    this.p = { x: first.x + 80, y: first.y, vx: 0, vy: 0, on: first };
    this.lastSafe = first;
    if (n === 1) hint(this, this.C.hintJump, 5000, '#fff4dc');
    this.refreshTin();
  }

  private buildTrains(n: number): void {
    const rr = rng(n * 17 + (this.madrugada ? 5 : 0));
    let x = 60;
    const fast = this.madrugada ? 1.35 : 1;
    const count = 12;
    const helpers = (['reme', 'samu', 'marisol', 'jairo', 'chepe', 'efrain'] as PersonId[]).filter(
      (id) => Save.dream(id as DreamId).tickets.length >= 5,
    );
    let townIdx = n === 1 ? 0 : 11;
    for (let k = 0; k < count; k++) {
      const w = COACH_W;
      const y = 300 + rr() * 110;
      // Acto II: los trenes casi no se mueven; se mueven los andenes (el fondo)
      const base = (n === 1 ? 70 : 22) * fast;
      const img = this.add
        .image(x, y, `oil-car-${k % 4}`)
        .setOrigin(0, 0.083)
        .setDepth(10);
      const car: TrainCar = { x, y, w, vx: base, base, phase: rr() * Math.PI * 2, img };
      this.cars.push(car);
      // tiquetes de la lata (Acto I) y dorados
      if (n === 1 && townIdx < 11 && k > 0) {
        this.addPick(x + w / 2, y - 60, 'town', townIdx++, car);
      }
      if ((n === 1 && (k === 4 || k === 8 || k === 11)) || (n === 2 && (k === 5 || k === 11))) {
        const gi = n === 1 ? [0, 1, 2][[4, 8, 11].indexOf(k)] : [3, 4][[5, 11].indexOf(k)];
        this.addPick(x - 50, y - 150, 'gold', gi, car);
      }
      if (n === 2 && helpers.length && k % 3 === 1) {
        const id = helpers[Math.floor(k / 3) % helpers.length];
        const himg = this.add
          .image(x + 30, y, `oil-${id}`)
          .setOrigin(0.5, 1)
          .setDepth(11);
        car.helper = { id, used: false, img: himg };
      }
      x += w + (this.madrugada ? 80 : 50) + rr() * 55;
    }
    // el tren que va al revés (secreto)
    if (n === 1) {
      const img = this.add
        .image(2600, 250, 'oil-car-1')
        .setOrigin(0, 0.083)
        .setDepth(9)
        .setTint(0xd8c0ff);
      this.cars.push({
        x: 2600,
        y: 250,
        w: COACH_W,
        vx: -60,
        base: -60,
        phase: 0,
        img,
        contrary: true,
      });
    }
    // Acto II: la gente que Celeste dejó, en los andenes
    if (n === 2) {
      const ids = ['tigre', 'daniela', 'marisol', 'ma'];
      this.C.people.forEach((pp, i) => {
        const px = 900 + i * 1200;
        const obj = this.add
          .image(px, GROUND + 4, `oil-${ids[i]}`)
          .setOrigin(0.5, 1)
          .setDepth(8)
          .setScale(0.9);
        const label = this.add
          .text(
            px,
            GROUND + 14,
            pp.name,
            txt(14, '#fff4dc', FONT.oil, { stroke: '#2a1f3a', strokeThickness: 4 }),
          )
          .setOrigin(0.5, 0)
          .setDepth(8);
        this.people.push({ x: px, obj, label, said: false, line: pp.line });
      });
    }
    const real = this.cars.filter((c) => !c.contrary);
    this.lastCar = real[real.length - 1] ?? null;
  }

  private buildLucero(): void {
    // El Lucero: cinco coches con todos adentro, y el andén de Santa Marta abajo
    const vx = this.madrugada ? 150 : 110;
    for (let k = 0; k < 5; k++) {
      const x = 60 + k * 350;
      const img = this.add.image(x, 340, 'oil-lucero').setOrigin(0, 0.083).setDepth(10);
      this.cars.push({ x, y: 340, w: 340, vx, base: vx, phase: 0, img });
    }
    const ids: PersonId[] = ['reme', 'samu', 'marisol', 'jairo', 'chepe', 'efrain'];
    ids.forEach((id, i) => {
      const im = this.add.image(0, 0, `oil-${id}`).setScale(0.45).setDepth(11);
      im.setData('car', Math.floor(i / 1.3));
      im.setData('off', 60 + (i % 2) * 160);
      this.worldObjs.push(im);
    });
    const sign = this.add
      .text(
        900,
        GROUND - 70,
        'SANTA MARTA',
        txt(30, '#2a1f3a', FONT.oil, { backgroundColor: '#ffe7a0', padding: { x: 10, y: 4 } }),
      )
      .setDepth(6);
    this.worldObjs.push(sign);
  }

  private addPick(x: number, y: number, kind: Pick['kind'], i: number, car?: TrainCar): void {
    const obj = this.add.image(x, y, kind === 'town' ? 'oil-town' : 'oil-gold').setDepth(12);
    if (kind === 'gold' && this.hasTicket(i)) obj.setAlpha(0.5);
    this.picks.push({
      x,
      y,
      kind,
      i,
      obj,
      taken: false,
      car,
      dx: car ? x - car.x : 0,
      bob: i * 0.7,
    });
  }

  private refreshTin(): void {
    this.tinText.setText(this.act === 1 ? fmt(this.C.tin, { n: this.tinCount }) : '');
  }

  // ---------------- Bucle ----------------

  update(_t: number, dtMs: number): void {
    if (this.paused) return;
    const dt = Math.min(1 / 30, dtMs / 1000);
    // los trenes se mueven siempre
    const t = this.time.now / 1000;
    for (const c of this.cars) {
      if (this.act === 3 && this.landed) c.base += dt * 60;
      c.vx = c.contrary || this.act === 3 ? c.base : c.base + Math.sin(t * 0.9 + c.phase) * 20;
      c.x += c.vx * dt;
      c.img.setPosition(c.x, c.y);
      if (c.helper) c.helper.img.setPosition(c.x + 40, c.y);
    }
    for (const k of this.picks) {
      if (k.taken || !k.car) continue;
      k.obj.setPosition(k.car.x + k.dx, k.y + Math.sin(t * 3 + k.bob) * 6);
    }
    for (const o of this.worldObjs) {
      const ci = o.getData('car');
      if (ci === undefined) continue;
      const car = this.cars[ci];
      if (car)
        (o as Phaser.GameObjects.Image).setPosition(
          car.x + (o.getData('off') as number),
          car.y + 44,
        );
    }
    if (this.canPlay() && !this.landed && this.act > 0) {
      if (this.auto) this.autoPlay();
      this.step(dt);
    }
    this.render();
  }

  private step(dt: number): void {
    const p = this.p;
    // salto (mantener = más alto)
    if (this.holding && p.on) {
      p.vy = -640;
      p.vx = p.on.vx + RUN + 60;
      p.on = null;
      this.jumpHeld = 0.22;
      Audio.sfx('whoosh', 1.4);
    }
    if (p.on) {
      // en el Acto III Celeste se queda quieta en el techo del Lucero (la decisión es suya)
      p.x += (p.on.vx + (this.act === 3 ? 0 : RUN)) * dt;
      p.y = p.on.y;
      p.vy = 0;
      if (p.x < p.on.x - 6 || p.x > p.on.x + p.on.w + 6) {
        p.vx = p.on.vx + (this.act === 3 ? 0 : RUN);
        p.on = null;
      }
    } else {
      const g = this.holding && this.jumpHeld > 0 && p.vy < 0 ? GRAV * 0.45 : GRAV;
      this.jumpHeld -= dt;
      p.vy += g * dt;
      p.x += p.vx * dt;
      const prevY = p.y;
      p.y += p.vy * dt;
      // aterrizar en un techo
      if (p.vy > 0) {
        for (const c of this.cars) {
          if (p.x >= c.x && p.x <= c.x + c.w && prevY <= c.y && p.y >= c.y) {
            p.y = c.y;
            p.on = c;
            p.vy = 0;
            Audio.drum('clack', 0.4);
            if (!c.contrary) this.lastSafe = c;
            if (c.contrary && !this.secretDone) {
              this.secretDone = true;
              void this.foundSecret();
            }
            break;
          }
        }
      }
    }
    // recoger
    for (const k of this.picks) {
      if (k.taken || Math.hypot(k.obj.x - p.x, k.obj.y - (p.y - 50)) > 44) continue;
      k.taken = true;
      this.tweens.add({ targets: k.obj, scale: 1.8, alpha: 0, duration: 300 });
      if (k.kind === 'gold') this.foundTicket(k.i, k.obj.x - this.cameras.main.scrollX, k.obj.y);
      else {
        this.tinCount++;
        this.refreshTin();
        Audio.note('marimba', ['G5', 'A5', 'B5', 'D6', 'E6'][this.tinCount % 5], 0.4);
        toast(this, this.C.towns[k.i], '#fff4dc', 116);
      }
    }
    // la gente en los andenes (Acto II)
    for (const pp of this.people) {
      if (!pp.said && Math.abs(pp.x - p.x) < 140) {
        pp.said = true;
        toast(this, `${pp.label.text}: «${pp.line}»`, '#ffe7a0', 150);
        for (let i = 0; i < 5; i++) this.time.delayedCall(i * 80, () => Audio.voice('narra'));
      }
    }
    // el piso
    if (p.y > GROUND) {
      if (this.act === 3) {
        void this.landOff();
        return;
      }
      this.fall();
      return;
    }
    // Acto III: si se queda arriba del Lucero mucho rato, Mecha avisa
    if (this.act === 3 && p.on) {
      this.idleOnLucero += dt;
      if (this.idleOnLucero > 10 && !this.hinted) {
        this.hinted = true;
        void this.say(this.C.offHint);
      }
    }
    if (this.act < 3 && p.on && p.on === this.lastCar) {
      this.landed = true;
      Audio.sfx('success');
      this.time.delayedCall(500, () => this.startActWithBanner(this.act + 1));
    }
  }

  private fall(): void {
    const p = this.p;
    // un pasajero cercano la ataja (Acto II, si se juntaron sus cinco tiquetes)
    const helperCar = this.cars.find(
      (c) => c.helper && !c.helper.used && Math.abs(c.x - p.x) < 420,
    );
    if (this.act === 2 && helperCar?.helper) {
      helperCar.helper.used = true;
      toast(
        this,
        this.C.helpers[helperCar.helper.id as keyof typeof T.dreams.celeste.helpers],
        '#ffe7a0',
        150,
      );
      Audio.sfx('pickup');
      p.x = helperCar.x + 120;
      p.y = helperCar.y;
      p.on = helperCar;
      p.vy = 0;
      return;
    }
    Audio.sfx('fail');
    Juice.shake(this, 0.006, 160);
    toast(this, this.C.missed[this.missIdx++ % this.C.missed.length], '#ffc861', 130);
    const s = this.lastSafe ?? this.cars[0];
    p.x = s.x + Math.min(s.w - 40, 60);
    p.y = s.y;
    p.vy = 0;
    p.on = s;
  }

  private async landOff(): Promise<void> {
    this.landed = true;
    this.p.y = GROUND;
    this.p.vy = 0;
    Audio.sfx('thud');
    Juice.vibrate(30);
    Audio.level(2);
    // el cuadro se termina de pintar alrededor de ella
    this.tweens.add({ targets: this.dawn, fillAlpha: 0, duration: 2000 });
    for (let i = 0; i < 40; i++) {
      this.time.delayedCall(i * 40, () => {
        const a = Math.random() * Math.PI * 2;
        const d = 40 + Math.random() * 300;
        const col = [0xffd27a, 0xf2a060, 0xd86a8a, 0x5aa850][i % 4];
        const s = this.add
          .rectangle(this.p.x + Math.cos(a) * d, this.p.y - 60 + Math.sin(a) * d * 0.5, 18, 6, col)
          .setAngle(Math.random() * 180)
          .setDepth(19);
        Juice.pop(this, s);
      });
    }
    await new Promise((r) => this.time.delayedCall(1800, r));
    await this.say(this.C.land);
    await this.complete();
  }

  private render(): void {
    const cam = this.cameras.main;
    this.follow.setPosition(this.p.x, H / 2);
    this.sky.tilePositionX = cam.scrollX * 0.04 + this.time.now * 0.003;
    this.hills.tilePositionX = cam.scrollX * 0.15;
    this.fields.tilePositionX = cam.scrollX * (this.act === 2 ? 0.9 : 0.4);
    this.groundImg.tilePositionX = cam.scrollX * (this.act === 2 ? 1.3 : 1);
    for (const pp of this.people) {
      // en el Acto II los andenes se mueven: la gente se desliza
      pp.obj.x -= this.act === 2 ? 0.6 : 0;
      pp.label.x = pp.obj.x;
      pp.x = pp.obj.x;
    }
    this.cel.setPosition(this.p.x, this.p.y);
    this.cel.setRotation(this.p.on ? 0 : Phaser.Math.Clamp(this.p.vy / 3000, -0.25, 0.25));
  }

  // ---------------- Modo de prueba ----------------

  private autoPlay(): void {
    const p = this.p;
    if (this.act === 3) {
      this.holding = !!p.on && p.x > this.cars[this.cars.length - 1].x + 120;
      return;
    }
    if (!p.on) {
      // mantener mientras sube (salto largo)
      this.holding = p.vy < 0;
      return;
    }
    // saltar cerca del borde si el siguiente techo está a tiro
    const next = this.cars.filter((c) => !c.contrary && c.x > p.on!.x).sort((a, b) => a.x - b.x)[0];
    const edge = p.on.x + p.on.w;
    this.holding = !!next && edge - p.x < 14;
  }
}
