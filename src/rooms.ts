import type { PlayerType } from './profile';
import { bands, bitmap, box, cloud, disc, GROUND_LINE, roof, SCENE_WIDTH, solidAt, wall, type Ctx, type Paint, type Shades } from './scene';

/**
 * Isometric rooms, three avatar tiles wide. Floor positions run from the back corner:
 * `a` goes down to the left and `b` goes down to the right.
 */
const BACK = { x: 108, y: 108 };
const SIZE = 96;
const WALL = 58;

const point = (a: number, b: number, z = 0) => ({ x: BACK.x + b - a, y: BACK.y + Math.floor((a + b) / 2) - z });

const solid = (ctx: Ctx, a: number, b: number, z: number, deep: number, wide: number, high: number, paint: Shades) =>
  solidAt(ctx, BACK, a, b, z, deep, wide, high, paint);

const flat = (ctx: Ctx, a: number, b: number, deep: number, wide: number, paint: Paint) => {
  const { x, y } = point(a + deep, b + wide);
  roof(ctx, paint, x, y, [0, wide], [0, deep]);
};

/** Paints part of a back wall. `u` starts at the front end of that wall. */
function onWall(ctx: Ctx, side: 'left' | 'right', from: number, up: number, width: number, height: number, paint: (u: number, v: number) => string) {
  for (let u = 0; u < width; u++) {
    const x = side === 'left' ? BACK.x - SIZE + from + u : BACK.x + SIZE - 1 - from - u;
    const base = BACK.y + SIZE / 2 - Math.floor((from + u) / 2);
    for (let v = 0; v < height; v++) box(ctx, paint(u, v), x, base - up - v - 1);
  }
}

function shell(ctx: Ctx, left: (u: number, v: number) => string, right: (u: number, v: number) => string, floor: Paint, edge: [string, string]) {
  onWall(ctx, 'left', 0, 0, SIZE, WALL, left);
  onWall(ctx, 'right', 0, 0, SIZE, WALL, right);
  flat(ctx, 0, 0, SIZE, SIZE, floor);
  const front = point(SIZE, SIZE, -6);
  wall(ctx, front.x, front.y, SIZE, 6, -1, edge[0]);
  wall(ctx, front.x, front.y, SIZE, 6, 1, edge[1]);
}

function stars(ctx: Ctx) {
  for (const [x, y] of [[10, 52], [22, 66], [34, 50], [190, 56], [203, 70], [181, 64], [8, 84], [208, 98], [58, 58], [160, 52], [12, 9], [201, 12]] as const) {
    box(ctx, '#d8e6e6', x, y);
  }
}

const WOOD: Shades = { top: '#c98a5e', left: '#a8683f', right: '#8a5133' };

function suitcase(ctx: Ctx, a: number, b: number) {
  const strap = (light: string, dark: string): Paint => (u) => (u % 14 > 3 && u % 14 < 6 ? dark : light);
  solid(ctx, a, b, 0, 10, 24, 15, { top: strap('#5cc3b2', '#ffe394'), left: strap('#3cab9f', '#e0a53a'), right: '#1f6f78' });
  const handle = point(a + 5, b + 12, 15);
  box(ctx, '#17324d', handle.x - 4, handle.y - 4, 8, 2);
  box(ctx, '#17324d', handle.x - 4, handle.y - 3, 2, 3);
  box(ctx, '#17324d', handle.x + 2, handle.y - 3, 2, 3);
}

/** A guest room at night. */
function guestRoom(ctx: Ctx) {
  bands(ctx, [[0, '#14294a'], [58, '#1b3a5e'], [100, '#28506f'], [140, '#3b6a80'], [176, '#4f8290']], GROUND_LINE);
  stars(ctx);
  const paper = (light: string, dark: string, panel: string, rail: string) => (u: number, v: number) => {
    if (v >= WALL - 2) return '#fff0d6';
    if (v < 13) return v === 12 ? rail : u % 16 === 0 ? rail : panel;
    return u % 16 < 8 ? light : dark;
  };
  shell(
    ctx, paper('#d9786c', '#cf6c62', '#8a5133', '#a8683f'), paper('#b95a57', '#ae5150', '#6f3f2c', '#8a5133'),
    (a, b) => (a % 12 === 0 ? '#9a5f3d' : (Math.floor(a / 12) + Math.floor(b / 32)) % 2 === 0 ? '#c98a5e' : '#c08055'),
    ['#8a5133', '#6f3f2c'],
  );
  onWall(ctx, 'right', 46, 20, 32, 30, (u, v) => {
    if (u < 2 || u > 29 || v < 2 || v > 27 || u === 15 || u === 16) return '#fff0d6';
    if ((u - 9) ** 2 + (v - 20) ** 2 < 14) return '#ffe394';
    if ((u * 7 + v * 5) % 41 === 0 && v > 12) return '#fff7e2';
    return v < 5 + ((Math.floor(u / 4) * 5) % 7) ? '#0f2340' : '#24507a';
  });
  onWall(ctx, 'left', 66, 30, 17, 17, (u, v) => {
    const away = (u - 8) ** 2 + (v - 8) ** 2;
    if (away > 70) return 'transparent';
    if (away > 46) return '#17324d';
    return (u === 8 && v >= 8 && v < 14) || (v === 8 && u >= 8 && u < 12) ? '#b94d4c' : '#fff7e2';
  });
  flat(ctx, 42, 14, 46, 60, (a, b) => (a < 3 || b < 3 || a > 42 || b > 56 ? '#ffe394' : (a + b) % 12 < 6 ? '#2f9690' : '#3cab9f'));

  solid(ctx, 2, 18, 0, 14, 14, 13, WOOD);
  const lamp = point(9, 25, 13);
  box(ctx, '#17324d', lamp.x - 1, lamp.y - 7, 2, 7);
  box(ctx, '#ffe394', lamp.x - 6, lamp.y - 16, 12, 9);
  box(ctx, '#fff7e2', lamp.x - 4, lamp.y - 18, 8, 6);

  solid(ctx, 2, 36, 0, 32, 54, 5, WOOD);
  solid(ctx, 2, 36, 5, 32, 54, 6, { top: '#fffaf0', left: '#e6d6bf', right: '#cbb79e' });
  solid(ctx, 2, 36, 11, 32, 36, 1, { top: (a, b) => (a % 9 === 0 || b % 9 === 0 ? '#ffd66b' : '#f2a53a'), left: '#c9791f', right: '#a96017' });
  solid(ctx, 7, 75, 11, 22, 11, 3, { top: '#ffffff', left: '#dfeaf0', right: '#bfd2dc' });
  solid(ctx, 2, 90, 0, 32, 4, 24, WOOD);
  suitcase(ctx, 66, 66);
}

function stadium(ctx: Ctx) {
  bands(ctx, [[0, '#14294a'], [58, '#1d4263'], [100, '#2b6076'], [150, '#3f8088']], GROUND_LINE);
  stars(ctx);
  const crowd = ['#f2806f', '#ffd66b', '#5cc3b2', '#fff0d6', '#8fd0e2'];
  const stand = (seat: string, step: string, board: string) => (u: number, v: number) => {
    if (v >= WALL - 2) return '#fff0d6';
    if (v < 13) return v > 10 ? '#fff0d6' : Math.floor(u / 12) % 2 === 0 ? board : '#fff0d6';
    const row = Math.floor((v - 13) / 8);
    const height = (v - 13) % 8;
    const across = (u + row * 3) % 7;
    if (across > 0 && across < 5 && height > 1 && height < 7) {
      return height > 4 ? '#5b2f3c' : crowd[(Math.floor((u + row * 3) / 7) * 3 + row * 2) % crowd.length] ?? seat;
    }
    return height === 0 ? step : seat;
  };
  shell(
    ctx, stand('#3a6a86', '#24506b', '#e8695a'), stand('#2d5872', '#1c4159', '#c4493f'),
    (a, b) => {
      if (Math.abs(b - 44) < 1 || Math.abs(Math.hypot(a - 48, b - 44) - 20) < 1) return '#e9f7df';
      return Math.floor(b / 12) % 2 === 0 ? '#62b35f' : '#55a356';
    },
    ['#8a5133', '#6f3f2c'],
  );
  const post: Shades = { top: '#ffffff', left: '#fff7e2', right: '#cbd8de' };
  const net = point(18, 86);
  wall(ctx, net.x, net.y, 56, 28, -1, (u, v) => ((u + v) % 6 === 0 || (u - v + 60) % 6 === 0 ? '#dfeaf0' : 'transparent'));
  solid(ctx, 16, 28, 0, 2, 2, 28, post);
  solid(ctx, 16, 28, 28, 2, 60, 2, post);
  solid(ctx, 16, 86, 0, 2, 2, 28, post);
  solid(ctx, 58, 72, 0, 16, 16, 15, { top: '#fff7e2', left: '#e6d6bf', right: '#cbb79e' });
  const cup = point(66, 80, 15);
  bitmap(ctx, ['1011111101', '1111111111', '1011111101', '1111111111', '0011111100', '0001111000', '0000110000', '0000110000', '0011111100', '0111111110'], '#e09a2d', cup.x - 7, cup.y - 14, 1);
  box(ctx, '#ffe394', cup.x - 4, cup.y - 14, 2, 5);
  const ball = point(84, 56, 5);
  box(ctx, '#3f8a4a', ball.x - 5, ball.y + 4, 12, 3);
  disc(ctx, ball.x, ball.y, 5, (x, y) => (Math.abs(x) + Math.abs(y) < 3 || Math.abs(x) + Math.abs(y) > 6 ? '#17324d' : x > 2 ? '#dfeaf0' : '#ffffff'));
}

function lounge(ctx: Ctx) {
  bands(ctx, [[0, '#17375c'], [58, '#21506f'], [104, '#2f6f82'], [150, '#4a9296']], GROUND_LINE);
  stars(ctx);
  const plaster = (main: string, dark: string) => (u: number, v: number) =>
    v >= WALL - 2 ? '#fff0d6' : v < 4 ? '#8a5133' : (u * 5 + v * 11) % 67 === 0 ? dark : main;
  shell(
    ctx, plaster('#f0bf72', '#e0a857'), plaster('#d9a05a', '#c98d49'),
    (a, b) => ((Math.floor(a / 16) + Math.floor(b / 16)) % 2 === 0 ? '#fff0d6' : '#7fc4bd'), ['#cbb79e', '#a8937c'],
  );
  onWall(ctx, 'left', 40, 18, 48, 32, (u, v) => {
    if (u < 2 || u > 45 || v < 2 || v > 29) return '#8a5133';
    if ((u - v - 4) % 6 < 3 && Math.abs(v - 10 - u / 4) < 1) return '#d9544d';
    const land = (u - 13) ** 2 / 70 + (v - 19) ** 2 / 40 < 1 || (u - 32) ** 2 / 60 + (v - 13) ** 2 / 50 < 1 || (u - 35) ** 2 + (v - 25) ** 2 < 8;
    return land ? '#7dbb6a' : '#8fd0e2';
  });
  // Every door leads to another room.
  for (const [from, glow, light] of [[12, '#f2806f', '#ffc4b5'], [42, '#5cc3b2', '#c5f0e6'], [70, '#ffd66b', '#fff3c4']] as const) {
    onWall(ctx, 'right', from, 0, 20, 40, (u, v) => {
      if (u < 2 || u > 17 || v > 37) return '#8a5133';
      return v < 6 + u / 2 ? light : (u + v) % 9 === 0 ? light : glow;
    });
    flat(ctx, 0, SIZE - from - 18, 10, 16, light);
  }
  solid(ctx, 40, 66, 0, 14, 14, 14, WOOD);
  const globe = point(47, 73, 25);
  box(ctx, '#e0a53a', globe.x - 1, globe.y + 9, 3, 4);
  disc(ctx, globe.x, globe.y, 10, (x, y) => {
    if ((x + 4) ** 2 + (y + 2) ** 2 < 16 || (x - 4) ** 2 + (y - 4) ** 2 < 10) return x > 4 ? '#4f9a5a' : '#7dbb6a';
    return x > 5 ? '#357f9f' : x < -4 && y < -3 ? '#a9deea' : '#4b9fbd';
  });
  suitcase(ctx, 68, 64);
}

function workshop(ctx: Ctx) {
  bands(ctx, [[0, '#2b2347'], [58, '#443560'], [104, '#6d4a74'], [150, '#a3657d']], GROUND_LINE);
  stars(ctx);
  const brick = (main: string, dark: string, joint: string) => (u: number, v: number) => {
    if (v % 6 === 0 || (u + (Math.floor(v / 6) % 2) * 7) % 14 === 0) return joint;
    return (Math.floor(u / 14) + Math.floor(v / 6)) % 3 === 0 ? dark : main;
  };
  const left = brick('#c4655b', '#b65a52', '#e0a08c');
  const right = brick('#a3504f', '#964747', '#c98a78');
  shell(
    ctx,
    (u, v) => (v >= WALL - 2 ? '#fff0d6' : u > 34 + ((v * 5) % 7) ? '#5cc3b2' : left(u, v)),
    // Fresh paint, still running down the bricks
    (u, v) => (v >= WALL - 2 ? '#fff0d6' : u > 30 && v > 14 + ((Math.floor(u / 4) * 7) % 13) ? '#33908f' : right(u, v)),
    (a, b) => (a % 32 === 0 || b % 32 === 0 ? '#a8937c' : (a * 3 + b * 7) % 53 === 0 ? '#ffd66b' : '#d9c5a8'), ['#a8937c', '#8a765f'],
  );
  onWall(ctx, 'right', 58, 0, 18, 50, (u, v) => (u < 3 || u > 14 ? '#ffd66b' : v % 9 < 3 && v > 3 ? '#e0a53a' : 'transparent'));
  const cube = (a: number, b: number, z: number, top: string, lit: string, dark: string) =>
    solid(ctx, a, b, z, 20, 20, 18, {
      top: (x, y) => (x < 2 || y < 2 || x > 17 || y > 17 ? lit : top),
      left: (u, v) => (u < 2 || v < 2 || u > 17 || v > 15 ? dark : lit),
      right: (u, v) => (u < 2 || v < 2 || u > 17 || v > 15 ? lit : dark),
    });
  cube(8, 46, 0, '#f8a08f', '#f2806f', '#c4493f');
  cube(8, 70, 0, '#ffe394', '#ffd66b', '#e0a53a');
  cube(8, 58, 18, '#8fd0e2', '#4b9fbd', '#357f9f');
  cube(34, 70, 0, '#a5e0c4', '#57b37d', '#2f8060');
  for (const [a, b, color, light] of [[70, 58, '#5cc3b2', '#a5e8dc'], [62, 76, '#f2806f', '#ffc4b5']] as const) {
    const can = point(a, b);
    box(ctx, '#a8937c', can.x - 6, can.y - 1, 15, 4);
    box(ctx, '#dfeaf0', can.x - 6, can.y - 12, 12, 13);
    box(ctx, '#a9bcc6', can.x + 2, can.y - 12, 4, 13);
    box(ctx, color, can.x - 6, can.y - 14, 12, 4);
    box(ctx, light, can.x - 4, can.y - 14, 6, 2);
    box(ctx, color, can.x - 4, can.y - 11, 2, 6);
  }
}

function garden(ctx: Ctx) {
  bands(ctx, [[0, '#17466a'], [54, '#24688a'], [84, '#4b9fbd'], [120, '#8fd0e2'], [160, '#c9ecf2']], GROUND_LINE);
  cloud(ctx, 8, 76, 1, '#ffffff', '#cfeef6');
  cloud(ctx, 176, 72, 1, '#ffffff', '#cfeef6');
  cloud(ctx, 118, 62, 1, '#e6f6fa', '#a9deea');
  const fence = (light: string, dark: string) => (u: number, v: number) => {
    const plank = u % 8;
    if (plank === 0) return v === 8 || v === 9 || v === 22 || v === 23 ? dark : 'transparent';
    const peak = 30 - Math.abs(plank - 4);
    return v > peak ? 'transparent' : plank > 5 ? dark : light;
  };
  shell(
    ctx, fence('#fffaf0', '#dfd2bd'), fence('#e6d6bf', '#c4b196'),
    (a, b) => {
      if ((a * 13 + b * 29) % 211 === 0) return '#fffaf0';
      if ((a * 17 + b * 7) % 239 === 0) return '#ffd66b';
      return (a * 7 + b * 11) % 23 === 0 ? '#4b9a53' : '#6cbc66';
    },
    ['#8a5133', '#6f3f2c'],
  );
  solid(ctx, 14, 50, 0, 32, 34, 20, {
    top: '#f2806f',
    left: (u, v) => (u > 9 && u < 25 && v < 15 - Math.abs(u - 17) / 3 ? '#5b2f3c' : v % 5 === 0 ? '#e0a53a' : '#ffd66b'),
    right: (_, v) => (v % 5 === 0 ? '#c4842a' : '#e0a53a'),
  });
  for (let step = 0; step < 8; step++) {
    solid(ctx, 12 + step * 2, 48, 20 + step * 2, 36 - step * 4, 38, 2, { top: '#f8a08f', left: '#e8695a', right: '#c4493f' });
  }
  const bowl = point(62, 84);
  box(ctx, '#4b9a53', bowl.x - 8, bowl.y + 1, 18, 3);
  box(ctx, '#357f9f', bowl.x - 8, bowl.y - 4, 16, 6);
  box(ctx, '#a9deea', bowl.x - 6, bowl.y - 6, 12, 3);
  const cat = point(80, 64);
  box(ctx, '#4b9a53', cat.x - 7, cat.y + 1, 20, 3);
  bitmap(ctx, [
    '0100010000000011', '0110110000000011', '0111110000000001', '1111111000000011', '1111111000000110', '1111111111111100',
    '0111111111111000', '0011111111111000', '0011111111111000', '0011111111111000', '0011011011011000', '0011011011011000',
  ], '#5b2f3c', cat.x - 8, cat.y - 10);
  box(ctx, '#ffe394', cat.x - 7, cat.y - 6, 2, 1);
  box(ctx, '#ffe394', cat.x - 4, cat.y - 6, 2, 1);
}

function party(ctx: Ctx) {
  bands(ctx, [[0, '#2a1f45'], [58, '#46305f'], [104, '#7a4675'], [150, '#b8637f']], GROUND_LINE);
  stars(ctx);
  const flags = ['#ffd66b', '#5cc3b2', '#f2806f', '#fff0d6'];
  const partyWall = (main: string, dark: string) => (u: number, v: number) => {
    if (v >= WALL - 2) return '#fff0d6';
    if (v < 4) return '#5b2f3c';
    const drop = 48 - Math.round(Math.sin((u / SIZE) * Math.PI) * 6);
    if (v === drop) return '#fff7e2';
    if (v < drop && drop - v < 9 && Math.abs((u % 12) - 6) < 5 - (drop - v) / 2) return flags[Math.floor(u / 12) % 4] ?? main;
    return (u + v) % 16 < 2 ? dark : main;
  };
  const tiles = ['#ffd6c9', '#ffe9a8', '#c5f0e6', '#cfe6f5'];
  shell(
    ctx, partyWall('#5b8fb9', '#5284ae'), partyWall('#44749c', '#3c6a91'),
    (a, b) => (a % 24 === 0 || b % 24 === 0 ? '#fffaf0' : tiles[(Math.floor(a / 24) * 3 + Math.floor(b / 24)) % 4] ?? '#fff'), ['#cbb79e', '#a8937c'],
  );
  const sofa: Shades = { top: '#f8a08f', left: '#e8695a', right: '#c4493f' };
  solid(ctx, 3, 24, 0, 8, 64, 26, sofa);
  solid(ctx, 11, 24, 0, 20, 7, 17, sofa);
  solid(ctx, 11, 31, 0, 20, 50, 10, { top: (_, b) => (b === 25 ? '#c4493f' : '#ffb3a2'), left: (u) => (u === 25 ? '#c4493f' : '#e8695a'), right: '#c4493f' });
  solid(ctx, 11, 81, 0, 20, 7, 17, sofa);
  solid(ctx, 62, 70, 0, 18, 18, 15, {
    top: (a, b) => (Math.abs(a - 9) < 2 || Math.abs(b - 9) < 2 ? '#ffd66b' : '#5cc3b2'),
    left: (u) => (Math.abs(u - 9) < 2 ? '#ffd66b' : '#3cab9f'), right: (u) => (Math.abs(u - 9) < 2 ? '#e0a53a' : '#1f6f78'),
  });
  const bow = point(71, 79, 15);
  box(ctx, '#ffe394', bow.x - 6, bow.y - 5, 5, 4);
  box(ctx, '#ffe394', bow.x + 1, bow.y - 5, 5, 4);
  box(ctx, '#e0a53a', bow.x - 1, bow.y - 4, 2, 4);
  for (const [x, y, color, light] of [[184, 94, '#f2806f', '#ffc4b5'], [196, 104, '#ffd66b', '#fff3c4'], [172, 106, '#5cc3b2', '#c5f0e6']] as const) {
    for (let step = 0; step < 44; step++) box(ctx, '#fff7e2', Math.round(x + ((184 - x) * step) / 44), y + 9 + step);
    disc(ctx, x, y, 8, (dx, dy) => (dx > -6 && dx < -2 && dy < -2 && dy > -6 ? light : color));
    box(ctx, color, x - 1, y + 8, 3, 2);
  }
}

/** A stage with an easel. The picture inside the frame is added on the card itself. */
export const FRAME = { x: 94, y: 62, size: 110 };

function stage(ctx: Ctx) {
  for (let x = 0; x < SCENE_WIDTH; x++) {
    const fold = [0, 1, 2, 3, 3, 2, 1, 0, 0, 0][x % 10] ?? 0;
    const shades = ['#3d1730', '#4d1d38', '#5d2440', '#6b2a47'];
    const lit = ['#7c2f3d', '#943944', '#ab464b', '#bf5552'];
    box(ctx, shades[fold] ?? '', x, 0, 1, 178);
    // Light falls on the lower part of the curtain.
    for (let y = 48; y < 178; y++) if (y > 84 || ((x * 3 + y * 5) % 8) * 5 < y - 48) box(ctx, lit[fold] ?? '', x, y);
  }
  for (let y = 172; y < GROUND_LINE; y++) {
    for (let x = 0; x < SCENE_WIDTH; x++) {
      const plank = Math.floor((x - 108) / (1 + (y - 172) / 40) / 16);
      box(ctx, y < 174 ? '#ffe394' : (y - 174) % 11 === 0 ? '#9a5f3d' : plank % 2 === 0 ? '#c98a5e' : '#bd7d53', x, y);
    }
  }
  for (const [x, y, half] of [[46, 206, 40], [149, 202, 62]] as const) {
    for (let dy = -7; dy <= 7; dy++) {
      const width = Math.round(half * Math.sqrt(1 - (dy / 8) ** 2));
      box(ctx, Math.abs(dy) > 5 ? '#d9a06b' : '#ecc086', x - width, y + dy, width * 2, 1);
    }
  }
  const { x, y, size } = FRAME;
  box(ctx, '#6f3f2c', x + 14, y + size, 5, 36);
  box(ctx, '#6f3f2c', x + size - 19, y + size, 5, 36);
  box(ctx, '#8a5133', x + size / 2 - 3, y - 11, 6, 8);
  box(ctx, '#5b2f3c', x - 3, y - 3, size + 10, size + 10);
  box(ctx, '#e0a53a', x - 5, y - 5, size + 10, size + 10);
  box(ctx, '#ffe394', x - 5, y - 5, size + 10, 2);
  box(ctx, '#ffe394', x - 5, y - 5, 2, size + 10);
  box(ctx, '#8a5133', x - 1, y - 1, size + 2, size + 2);
  // Stands in for rooms without a picture
  box(ctx, '#5cc3b2', x, y, size, size);
  box(ctx, '#3cab9f', x, y + 84, size, 26);
  box(ctx, '#fff0d6', x + 33, y + 20, 44, 68);
  box(ctx, '#b94d4c', x + 37, y + 24, 36, 64);
  box(ctx, '#d9544d', x + 41, y + 29, 28, 22);
  box(ctx, '#d9544d', x + 41, y + 57, 28, 25);
  box(ctx, '#ffe394', x + 65, y + 52, 4, 4);
  box(ctx, '#ffd66b', x + 29, y + 88, 52, 8);
}

const PLAYER_SCENES: Record<PlayerType, (ctx: Ctx) => void> = {
  games: stadium, explore: lounge, room_builder: workshop, pets: garden, social: party,
};

export function drawRoom(kind: 'stay' | 'room' | PlayerType): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: SCENE_WIDTH, height: GROUND_LINE });
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (kind === 'stay') guestRoom(ctx);
    else if (kind === 'room') stage(ctx);
    else PLAYER_SCENES[kind](ctx);
  }
  return canvas;
}
