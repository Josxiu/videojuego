import { DREAMS, H, W } from '../config';
import { FONT_FACES } from '../fonts';
import { buildRisoTextures } from '../gfx/riso';
import { buildAnims, buildCharacterSprites } from '../gfx/sprites';
import { buildTrainSide } from '../gfx/trainSide';
import { Audio } from '../systems/audio/Audio';
import { debug } from '../systems/debug';
import { Save } from '../systems/save';

/** Arranque: fuentes, partida guardada, texturas compartidas y primera escena. */
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x14162e);
    Save.load();
    if (debug.flag('all')) {
      for (const d of DREAMS) Save.data.dreams[d].done = d !== 'celeste' && d !== 'abel';
      Save.data.started = true;
      for (const k of ['firstVisit', 'abelReveal', 'mechaConfession', 'efrainTicket', 'abelCab'])
        Save.markSeen(k);
    }
    if (debug.flag('abeldone')) Save.data.dreams.abel.done = true;
    const choice = debug.str('choice');
    if (choice === 'bajar' || choice === 'solo' || choice === 'quedarse')
      Save.data.abelChoice = choice;
    const nt = debug.num('tickets', -1);
    if (nt >= 0)
      DREAMS.forEach(
        (d, i) =>
          (Save.data.dreams[d].tickets = [0, 1, 2, 3, 4].slice(
            0,
            Math.max(0, Math.min(5, nt - i * 5)),
          )),
      );
    const ns = debug.num('secrets', -1);
    if (ns >= 0) DREAMS.forEach((d, i) => (Save.data.dreams[d].secret = i < ns));
    Audio.muted = Save.data.muted;
    const dots = this.add
      .text(W / 2, H / 2, '· · ·', { fontFamily: 'monospace', fontSize: '22px', color: '#ff5fa2' })
      .setOrigin(0.5);
    this.tweens.add({ targets: dots, alpha: 0.2, duration: 400, yoyo: true, repeat: -1 });
    void this.loadFonts().then(() => {
      buildRisoTextures(this);
      buildCharacterSprites(this);
      buildAnims(this);
      buildTrainSide(this);
      const wanted = debug.str('scene');
      if (wanted && this.scene.manager.getScene(wanted)) this.scene.start(wanted);
      else this.scene.start('Menu');
    });
  }

  private async loadFonts(): Promise<void> {
    const f = document.fonts;
    if (!f?.load) return;
    try {
      await Promise.race([
        Promise.all(FONT_FACES.map((x) => f.load(x))),
        new Promise((res) => setTimeout(res, 4000)),
      ]);
    } catch {
      // si una fuente falla seguimos con la de reserva
    }
  }
}
