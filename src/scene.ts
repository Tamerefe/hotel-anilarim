/**
 * Original pixel art, drawn in code. One scene pixel becomes PIXEL canvas pixels,
 * which matches the pixel size of the avatar standing in the scene.
 */
export const PIXEL = 5;
export const SCENE_WIDTH = 216;
export const GROUND_LINE = 217;

export type Ctx = CanvasRenderingContext2D;
/** One color, or a color for each position on the surface. */
export type Paint = string | ((u: number, v: number) => string);
type Windows = { lit: number } | 'curtains';

const HORIZON = 164;
const CORNER = { x: 130, y: 204 };
const LEFT = 48;
const RIGHT = 72;
const LOBBY = 20;
const FLOOR = 14;
const FLOORS = 6;
const CORNICE = 5;
const HEIGHT = LOBBY + FLOOR * FLOORS + CORNICE - 1;
const BAY = 24;
const DOOR = { from: 27, to: 45 };

const LETTERS: Record<string, string[]> = {
  O: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'],
  T: ['11111', '11111', '00110', '00110', '00110', '00110', '00110'],
  E: ['11111', '11000', '11000', '11110', '11000', '11000', '11111'],
  L: ['11000', '11000', '11000', '11000', '11000', '11000', '11111'],
  H: ['11011', '11011', '11011', '11111', '11011', '11011', '11011'],
};

export const ICONS = {
  badges: ['00011000', '00011000', '11111111', '01111110', '00111100', '01111110', '01100110', '11000011'],
  friends: ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000', '00000000'],
  groups: ['00110110', '00110110', '00000000', '01110111', '11111111', '11111111', '11111111', '00000000'],
  rooms: ['01111110', '01111110', '01111110', '01111110', '01111010', '01111110', '01111110', '11111111'],
  respect: ['00011000', '00011000', '00011100', '11011111', '11011111', '11011111', '11011110', '11011100'],
  calendar: ['01000010', '11111111', '11111111', '10000001', '10110101', '10000001', '10101101', '11111111'],
  guests: ['00111100', '00111100', '00111100', '00011000', '01111110', '11111111', '11111111', '11111111'],
  lock: ['00111100', '01100110', '01100110', '11111111', '11100111', '11100111', '11111111', '11111111'],
};

export function box(ctx: Ctx, color: string, x: number, y: number, width = 1, height = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), width, height);
}

export function bitmap(ctx: Ctx, rows: string[], color: string, x: number, y: number, size = 1) {
  rows.forEach((row, line) =>
    [...row].forEach((bit, column) => {
      if (bit === '1') box(ctx, color, x + column * size, y + line * size, size, size);
    }),
  );
}

/** Paints a wall running back from a front corner. `u` goes along the wall and `v` goes up. */
export function wall(
  ctx: Ctx, x: number, y: number, width: number, height: number, side: -1 | 1,
  paint: Paint,
) {
  for (let u = 0; u < width; u++) {
    const column = side < 0 ? x - 1 - u : x + u;
    const base = y - Math.floor(u / 2);
    for (let v = 0; v < height; v++) box(ctx, typeof paint === 'string' ? paint : paint(u, v), column, base - v - 1);
  }
}

/** Paints a flat roof, or any part of it, behind the same front corner. */
export function roof(ctx: Ctx, paint: Paint, x: number, y: number, left: [number, number], right: [number, number]) {
  for (let a = left[0]; a < left[1]; a++) {
    for (let b = right[0]; b < right[1]; b++) {
      // Positions count from the back corner, like the floor of a room.
      const color = typeof paint === 'string' ? paint : paint(right[1] - 1 - b, left[1] - 1 - a);
      box(ctx, color, x - a + b - 1, y - Math.floor((a + b) / 2) - 1, 2, 1);
    }
  }
}

export type Shades = { top: Paint; left: Paint; right: Paint };

/** A box standing on an isometric floor whose back corner is at `origin`. */
export function solidAt(
  ctx: Ctx, origin: { x: number; y: number }, a: number, b: number, z: number,
  deep: number, wide: number, high: number, paint: Shades,
) {
  const x = origin.x + b + wide - a - deep;
  const y = origin.y + Math.floor((a + deep + b + wide) / 2) - z;
  wall(ctx, x, y, wide, high, -1, paint.left);
  wall(ctx, x, y, deep, high, 1, paint.right);
  roof(ctx, paint.top, x, y - high, [0, wide], [0, deep]);
}

export function disc(ctx: Ctx, x: number, y: number, radius: number, colorAt: (dx: number, dy: number) => string) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= radius * radius + 1) box(ctx, colorAt(dx, dy), x + dx, y + dy);
    }
  }
}

export function cloud(ctx: Ctx, x: number, y: number, size: number, top: string, under: string) {
  box(ctx, under, x, y + 3 * size, 22 * size, 2 * size);
  box(ctx, top, x + 2 * size, y + 2 * size, 17 * size, 2 * size);
  box(ctx, top, x + 5 * size, y, 8 * size, 2 * size);
  box(ctx, top, x, y + 3 * size, 18 * size, size);
}

/** Fills the scene down to `bottom`, blending each color into the next with a dither pattern. */
export function bands(ctx: Ctx, colors: [number, string][], bottom: number, width = SCENE_WIDTH) {
  const dither = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  colors.forEach(([start, color], index) => {
    box(ctx, color, 0, start, width, (colors[index + 1]?.[0] ?? bottom) - start);
    const previous = colors[index - 1]?.[1];
    if (!previous) return;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < width; x++) {
        if ((dither[y % 4]?.[x % 4] ?? 0) / 2 >= y + 0.5) box(ctx, previous, x, start + y);
      }
    }
  });
}

function sky(ctx: Ctx) {
  bands(ctx, [
    [0, '#17375c'], [38, '#214a70'], [66, '#38607f'], [88, '#80738f'], [102, '#c47b86'],
    [116, '#ec8a77'], [130, '#f9aa79'], [144, '#ffca8c'], [156, '#ffe0a6'],
  ], HORIZON);
  for (const [x, y] of [[9, 8], [88, 7], [127, 12], [203, 9], [186, 27], [111, 44], [207, 47], [98, 60], [8, 68], [170, 6]] as const) {
    box(ctx, '#d8e6e6', x, y);
  }
  for (const [x, y] of [[199, 30], [163, 13]] as const) {
    box(ctx, '#fff3dc', x - 1, y, 3, 1);
    box(ctx, '#fff3dc', x, y - 1, 1, 3);
  }

  const [sunX, sunY, radius] = [48, 150, 38];
  for (let dy = -radius; dy < HORIZON - sunY; dy++) {
    const half = Math.round(Math.sqrt(radius ** 2 - dy ** 2));
    // Thin gaps low on the sun, like haze over the city
    const haze = dy > -4 && dy % 6 === 0;
    if (!haze) box(ctx, dy < -14 ? '#fff0bd' : '#ffe394', sunX - half, sunY + dy, half * 2, 1);
  }
  cloud(ctx, 4, 100, 1, '#f7b3a0', '#d98d90');
  cloud(ctx, 58, 116, 1, '#ffd0a8', '#f3a184');
  cloud(ctx, 192, 84, 1, '#d79aa0', '#a87c93');
}

function city(ctx: Ctx) {
  for (const [x, width, height] of [[0, 14, 34], [14, 11, 22], [25, 16, 42], [41, 9, 27], [50, 20, 20], [70, 13, 37], [198, 18, 48]] as const) {
    box(ctx, '#c9797f', x, HORIZON - height, width, height);
    box(ctx, '#dd9089', x, HORIZON - height, 2, height);
  }
  for (const [x, width, height] of [[0, 9, 16], [9, 18, 25], [27, 10, 13], [37, 17, 19], [54, 12, 28], [66, 18, 14], [204, 12, 26]] as const) {
    box(ctx, '#8d5a72', x, HORIZON - height, width, height);
    for (let y = HORIZON - height + 3; y < HORIZON - 3; y += 5) {
      for (let column = x + 2; column < x + width - 2; column += 4) {
        if ((column * 7 + y * 3) % 5 < 2) box(ctx, '#ffd48c', column, y, 1, 2);
      }
    }
  }
}

function plaza(ctx: Ctx) {
  for (let y = HORIZON; y < GROUND_LINE; y++) {
    for (let x = 0; x < SCENE_WIDTH; x++) {
      const a = Math.floor((x + y * 2) / 20);
      const b = Math.floor((x - y * 2) / 20);
      const seam = (x + y * 2) % 20 < 1 || (((x - y * 2) % 20) + 20) % 20 < 1;
      box(ctx, seam ? '#b87a6c' : (a + b) % 2 === 0 ? '#e3ab88' : '#d99c7d', x, y);
    }
  }
  // Hedge along the back of the square
  for (let x = 0; x < SCENE_WIDTH; x++) {
    const bump = [2, 1, 0, 0, 1, 2, 1, 0, 1][x % 9] ?? 0;
    box(ctx, '#23605a', x, HORIZON - 7 + bump, 1, 11 - bump);
    box(ctx, '#3f8a6d', x, HORIZON - 7 + bump, 1, x % 3 === 0 ? 4 : 2);
  }
}

function windowColor(u: number, v: number, index: number, windows: Windows, shade: boolean): string {
  const frame = u === 0 || u === 11 || v === 0 || v === 8;
  if (frame) return shade ? '#cfb7a0' : '#fff0d6';
  if (windows === 'curtains') return u % 3 === 0 ? '#b94d4c' : v > 6 ? '#ffd48c' : '#e2705f';
  if (index >= windows.lit) return u + v === 9 || u + v === 10 ? '#2d6673' : '#123c4d';
  if (u === 5 || u === 6) return '#e2a650';
  // A few guests have left something on the sill.
  if (index % 7 === 2 && u > 6 && u < 10 && v < 4) return v < 2 ? '#b94d4c' : '#3f8a6d';
  return v > 5 ? '#fff6cf' : '#ffdb7d';
}

function hotel(ctx: Ctx, windows: Windows, sign: string, shadow = true) {
  const { x, y } = CORNER;
  // Long evening shadow on the paving
  for (let step = 0; shadow && step < 14; step++) {
    box(ctx, '#a96d67', x - LEFT - 1 + step * 2, y - LEFT / 2 + step, LEFT + RIGHT - step, 1);
  }
  for (const side of [-1, 1] as const) {
    const shade = side > 0;
    const width = shade ? RIGHT : LEFT;
    wall(ctx, x, y, width, HEIGHT, side, (u, v) => {
      if (v >= HEIGHT - CORNICE) return v === HEIGHT - 1 ? '#fff7e2' : shade ? '#d9c0a3' : '#fff0d6';
      if (v === HEIGHT - CORNICE - 1) return shade ? '#0e4552' : '#1b6f73';
      if (u === 0) return '#6fc7b8';
      if (v >= LOBBY) {
        const level = Math.floor((v - LOBBY) / FLOOR);
        const height = (v - LOBBY) % FLOOR;
        const bay = Math.floor(u / BAY);
        const across = u % BAY;
        // Windows fill floor by floor, from left to right.
        const index = level * 5 + (shade ? 2 + bay : 1 - bay);
        if (across >= 6 && across < 18 && height >= 1 && height < 10) {
          return windowColor(across - 6, height - 1, index, windows, shade);
        }
        if (height === 0 && across >= 5 && across < 19) return shade ? '#0e4552' : '#1b6f73';
        if (height === FLOOR - 1) return shade ? '#19606a' : '#2f9690';
        return shade ? '#1f6f78' : '#3cab9f';
      }
      if (v >= LOBBY - 3) return shade ? '#d9c0a3' : '#fff0d6';
      if (shade && u >= DOOR.from && u < DOOR.to && v < 15) {
        const across = u - DOOR.from;
        if (across === 0 || across === 17 || across === 8 || across === 9 || v === 14) return '#5b2f3c';
        if ((across === 7 || across === 10) && v > 5 && v < 9) return '#fff7e2';
        return v > 9 ? '#fff6cf' : '#ffdb7d';
      }
      const pane = u % BAY;
      if (pane > 3 && pane < 21 && v > 3 && v < 14 && !(shade && u >= BAY && u < BAY * 2)) {
        if (pane === 12) return '#5b2f3c';
        return v > 10 ? '#fff0bd' : '#f7c06a';
      }
      if (v < 2) return shade ? '#5b2f3c' : '#8d4a4e';
      return (v % 4 === 0 || (u + (Math.floor(v / 4) % 2) * 4) % 8 === 0) === shade ? '#a3504f' : '#c4655b';
    });
  }

  const top = y - HEIGHT;
  roof(ctx, '#fff0d6', x, top, [0, LEFT], [0, RIGHT]);
  roof(ctx, '#4d3350', x, top, [3, LEFT - 2], [3, RIGHT - 2]);
  roof(ctx, '#74495f', x, top, [3, LEFT - 4], [3, RIGHT - 4]);
  roof(ctx, '#fff7e2', x, top, [17, 41], [14, 58]);
  roof(ctx, '#2f9fb0', x, top, [19, 39], [16, 56]);
  roof(ctx, '#8fe0dc', x, top, [24, 25], [20, 38]);
  roof(ctx, '#8fe0dc', x, top, [31, 32], [32, 50]);

  // Rooftop letters follow the right-hand edge.
  const start = Math.floor((RIGHT - (sign.length * 13 - 3)) / 2);
  const letter = (dx: number, dy: number, color: string) =>
    [...sign].forEach((character, position) =>
      LETTERS[character]?.forEach((row, line) =>
        [...row].forEach((bit, column) => {
          if (bit !== '1') return;
          for (const half of [0, 1]) {
            const u = start + position * 13 + column * 2 + half;
            box(ctx, color, x + u + dx, top - Math.floor(u / 2) - 18 + line * 2 + dy, 1, 2);
          }
        }),
      ),
    );
  for (let u = start + 2; u < RIGHT - 4; u += 13) box(ctx, '#5b2f3c', x + u + 2, top - Math.floor(u / 2) - 6, 1, 7);
  letter(2, 1, '#7c2f3d');
  letter(1, 0, '#b94d4c');
  letter(0, 0, '#ffe394');

  // Carpet and awning come straight out from the door.
  for (let u = DOOR.from + 2; u < DOOR.to - 2; u++) {
    for (let out = 0; out < 26; out++) {
      const edge = u < DOOR.from + 4 || u > DOOR.to - 5;
      box(ctx, edge ? '#ffd48c' : '#c94f4c', x + u + out, y - Math.floor(u / 2) + Math.floor(out / 2), 1, 2);
    }
  }
  for (let out = 0; out < 9; out++) {
    for (let u = DOOR.from - 3; u < DOOR.to + 3; u++) {
      const color = Math.floor((u - DOOR.from + 3) / 4) % 2 === 0 ? '#e8695a' : '#fff0d6';
      const rise = y - Math.floor(u / 2) - 20 + out;
      box(ctx, color, x + u + out, rise, 1, 2);
      if (out === 8) box(ctx, color === '#fff0d6' ? '#d9c0a3' : '#b94d4c', x + u + out, rise + 2, 1, 2);
    }
  }
  for (const [px, py] of [[x + 25, y - 6], [x + 55, y - 21]] as const) {
    box(ctx, '#5b2f3c', px, py + 1, 8, 6);
    box(ctx, '#8d4a4e', px, py + 1, 3, 6);
    box(ctx, '#23605a', px - 1, py - 8, 10, 9);
    box(ctx, '#23605a', px + 1, py - 10, 6, 2);
    box(ctx, '#4f9f76', px, py - 8, 4, 6);
    box(ctx, '#4f9f76', px + 2, py - 10, 3, 2);
  }
}

function lamp(ctx: Ctx, x: number, y: number) {
  box(ctx, '#a96d67', x - 1, y, 12, 2);
  box(ctx, '#17324d', x - 2, y - 3, 6, 4);
  box(ctx, '#17324d', x, y - 44, 2, 42);
  box(ctx, '#17324d', x - 4, y - 47, 10, 2);
  box(ctx, '#17324d', x - 2, y - 57, 6, 2);
  box(ctx, '#ffe394', x - 3, y - 55, 8, 8);
  box(ctx, '#fff7e2', x - 2, y - 54, 3, 5);
}

/** Draws the evening scene at its small, unscaled size. */
export function drawScene(windows: Windows, sign: string): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: SCENE_WIDTH, height: GROUND_LINE });
  const ctx = canvas.getContext('2d');
  if (ctx) {
    sky(ctx);
    city(ctx);
    plaza(ctx);
    hotel(ctx, windows, sign);
    lamp(ctx, 98, 213);
  }
  return canvas;
}

/** The hotel on its own, for the summary on the page. */
export function hotelCanvas(windows: Windows, sign: string) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 134, height: 176 });
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.translate(-80, -34);
  hotel(ctx, windows, sign, false);
  return canvas;
}

export function drawHotelSprite(windows: Windows, sign: string): string {
  return hotelCanvas(windows, sign).toDataURL();
}
