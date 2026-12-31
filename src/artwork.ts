import atlas from './postcards.webp';
import games from './games.webp';
import logo from './logo.png';

export const THEMES = ['sunset', 'bank', 'classic', 'collection', 'winter'] as const;
export type Theme = typeof THEMES[number];
export const SCENES = ['lido', 'cafe', 'club', 'zen', 'games'] as const;
export type Scene = typeof SCENES[number];

// The original four scenes share an atlas. The game room has its own image.
export const designs = {
  games: { dark: true, ink: '#21142d', paper: '#fff2d6', accent: '#ffcb44', trim: '#1be7f3', tile: '#382344', text: '#fffaee', track: '#583860', bar: '#ff4aaf', secondary: '#45e5ec' },
  lido: { col: 0, row: 0, dark: false, ink: '#083d62', paper: '#f2fcff', accent: '#ffdc65', trim: '#39cddb', tile: '#def7fb', text: '#123d58', track: '#b5dae2', bar: '#d34a57', secondary: '#19799e' },
  cafe: { col: 1, row: 0, dark: false, ink: '#65201b', paper: '#ffe5bf', accent: '#ffd58a', trim: '#d09047', tile: '#fff1db', text: '#502218', track: '#ebd1b3', bar: '#a32922', secondary: '#387462' },
  club: { col: 0, row: 1, dark: true, ink: '#180e3e', paper: '#ffeaff', accent: '#65f5ff', trim: '#ee65d5', tile: '#362067', text: '#fff4ff', track: '#543984', bar: '#ff79cf', secondary: '#67cced' },
  zen: { col: 1, row: 1, dark: false, ink: '#113f38', paper: '#fff3db', accent: '#ffcbcb', trim: '#e8979f', tile: '#edf5df', text: '#133e34', track: '#c4dac7', bar: '#c04365', secondary: '#358577' },
};

export interface Artwork {
  background: HTMLImageElement | null;
  games: HTMLImageElement | null;
  logo: HTMLImageElement | null;
}

export async function loadArtwork(): Promise<Artwork> {
  const [background, gameRoom, mark] = await Promise.all([loadImage(atlas), loadImage(games), loadImage(logo)]);
  return { background, games: gameRoom, logo: mark };
}

const IMAGE_TIMEOUT_MS = 8_000;
/** Resolves to null on failure, so a missing picture never blocks the card. */
export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => {
      // Drops the stalled request, so a second try starts a new one.
      image.src = '';
      resolve(null);
    }, IMAGE_TIMEOUT_MS);
    const finish = (result: HTMLImageElement | null) => {
      clearTimeout(timer);
      resolve(result);
    };
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    // Without this the canvas can't be saved as an image.
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.src = src;
  });
}
