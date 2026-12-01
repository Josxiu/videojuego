import { DreamReme } from './reme/DreamReme';
import { DreamSamu } from './samu/DreamSamu';
import { DreamMarisol } from './marisol/DreamMarisol';
import { DreamJairo } from './jairo/DreamJairo';
import { DreamChepe } from './chepe/DreamChepe';
import { DreamEfrain } from './efrain/DreamEfrain';
import { DreamAbel } from './abel/DreamAbel';
import { DreamCeleste } from './celeste/DreamCeleste';

/** Registro de las escenas de sueño, en el orden del tren. */
export const DREAM_SCENES: (typeof Phaser.Scene)[] = [
  DreamReme,
  DreamSamu,
  DreamMarisol,
  DreamJairo,
  DreamChepe,
  DreamEfrain,
  DreamAbel,
  DreamCeleste,
];
