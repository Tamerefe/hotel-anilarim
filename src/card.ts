import type { Language, Messages } from './i18n';
import { drawRoom, FRAME } from './rooms';
import { bitmap, drawScene, GROUND_LINE, ICONS, PIXEL, SCENE_WIDTH } from './scene';
import {
  avatarUrl, badgeUrl, PLAYER_TYPES, playerType, rankFor, yearsSince, type CardKind, type Counter, type Profile,
} from './profile';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1440;

const DISPLAY = '"Pixelify Sans Variable", monospace';
const BODY = '"Figtree Variable", sans-serif';
const IMAGE_TIMEOUT_MS = 8_000;
const GROUND = GROUND_LINE * PIXEL;
const MARGIN = 72;
const inner = CARD_WIDTH - MARGIN * 2;

const INK = '#17324d';
const LIGHT = '#fff3dc';
const GLOW = '#ffe394';

const ICON_COLORS = {
  badges: '#e09a2d', friends: '#d9544d', groups: '#2b8c8a', rooms: '#8d4a4e',
  respect: '#e09a2d', calendar: '#2b8c8a', guests: '#4b7fa8',
};

export interface CardAssets {
  avatar: HTMLImageElement | null;
  badges: HTMLImageElement[];
  room: HTMLImageElement | null;
}

export interface CardContext {
  profile: Profile;
  assets: CardAssets;
  messages: Messages;
  language: Language;
  now?: Date;
}

/** Resolves to null on failure, so a missing picture never blocks the card. */
function loadImage(src: string): Promise<HTMLImageElement | null> {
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

/**
 * A copy cached for another site address is refused by the browser, and asking again
 * returns the same copy. This replaces it.
 */
const refresh = (url: string) =>
  fetch(url, { cache: 'reload', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS) })
    .then((response) => response.blob())
    .catch(() => null);

/**
 * Habbo's avatar service is sometimes slow. `onDraft` receives everything else first,
 * so the card can appear while the avatar is still on its way.
 */
export async function loadAssets(profile: Profile, onDraft?: (draft: CardAssets) => void): Promise<CardAssets> {
  const url = avatarUrl(profile);
  const pendingAvatar = profile.figure
    ? loadImage(url).then((image) => image ?? refresh(url).then(() => loadImage(url)))
    : Promise.resolve(null);
  const [loaded, room] = await Promise.all([
    Promise.all(profile.badges.map((badge) => loadImage(badgeUrl(badge.code)))),
    profile.topRoom?.thumbnail ? loadImage(profile.topRoom.thumbnail) : null,
    // The sample text pulls in the font files that hold the Turkish letters.
    document.fonts.load(`600 80px ${DISPLAY}`, 'Aığşİ').catch(() => []),
    document.fonts.load(`500 32px ${BODY}`, 'Aığşİ').catch(() => []),
  ]);
  const badges = loaded.filter((badge) => badge !== null);
  onDraft?.({ avatar: null, badges, room });
  return { avatar: await pendingAvatar, badges, room };
}

const formatCounter = ({ value, atLeast }: Counter, language: Language) =>
  `${new Intl.NumberFormat(language).format(value)}${atLeast ? '+' : ''}`;

const toHours = ({ value, atLeast }: Counter): Counter => ({ value: Math.max(1, Math.floor(value / 60)), atLeast });

/** Text version of a card, for screen readers. */
export function describeCard(kind: CardKind, profile: Profile, messages: Messages, language: Language, now = new Date()): string {
  const { card, ranks } = messages;
  const { activity, topRoom, counts } = profile;
  const parts = [profile.name];
  if (kind === 'stay' && activity) {
    parts.push(
      card.hours(formatCounter(toHours(activity.minutes), language)),
      `${formatCounter(activity.rooms, language)} ${card.visited}, ${formatCounter(activity.respect, language)} ${card.respect}`,
    );
  } else if (kind === 'type' && activity) {
    const type = playerType(activity);
    if (type) parts.push(messages.types[type].name, messages.types[type].line);
  } else if (kind === 'room' && topRoom) {
    parts.push(`${card.topRoom}: ${topRoom.name}`, `${topRoom.likes} ${card.likes}, ${topRoom.year}`);
  } else {
    const years = profile.memberSince && yearsSince(profile.memberSince, now);
    parts.push(years === null ? card.unknown : `${card.years(years)}, ${ranks[rankFor(years)]}`);
    parts.push(
      counts
        ? `${counts.badges} ${card.badges}, ${counts.friends} ${card.friends}, ${counts.groups} ${card.groups}, ${counts.rooms} ${card.rooms}`
        : card.hidden,
    );
  }
  return parts.join('. ');
}

type Pen = ReturnType<typeof createPen>;

function createPen(ctx: CanvasRenderingContext2D) {
  const rect = (color: string, x: number, y: number, width: number, height: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };

  /** A panel with stepped pixel corners. */
  const plaque = (color: string, x: number, y: number, width: number, height: number) => {
    rect(color, x + PIXEL, y, width - PIXEL * 2, height);
    rect(color, x, y + PIXEL, width, height - PIXEL * 2);
  };

  /** Shrinks the text to fit, then cuts it if it is still too long. */
  const write = (
    value: string, x: number, y: number, maxWidth: number,
    { size, min = size, font = BODY, weight = 500, color = INK, align = 'left' as CanvasTextAlign }: {
      size: number; min?: number; font?: string; weight?: number; color?: string; align?: CanvasTextAlign;
    },
  ) => {
    let fitted = size;
    const setFont = () => (ctx.font = `${weight} ${fitted}px ${font}`);
    setFont();
    while (fitted > min && ctx.measureText(value).width > maxWidth) {
      fitted -= 2;
      setFont();
    }
    let shown = value;
    if (ctx.measureText(shown).width > maxWidth) {
      const letters = [...value];
      while (letters.length > 0 && ctx.measureText(`${letters.join('')}…`).width > maxWidth) letters.pop();
      shown = `${letters.join('')}…`;
    }
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(shown, x, y);
  };

  const wrap = (value: string, maxWidth: number, font: string) => {
    ctx.font = font;
    const lines: string[] = [];
    for (const word of value.split(' ')) {
      const last = lines.at(-1);
      if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= maxWidth) {
        lines[lines.length - 1] = `${last} ${word}`;
      } else {
        lines.push(word);
      }
    }
    return lines;
  };

  return { ctx, rect, plaque, write, wrap };
}

/** Stands the guest at a scene position given in scene pixels. */
function drawAvatar({ ctx, rect }: Pen, { avatar }: CardAssets, x: number, bottom: number, shadow = '#a96d67') {
  if (!avatar) return;
  const center = x * PIXEL;
  const ground = bottom * PIXEL;
  rect(shadow, center - 90, ground - 35, 190, 20);
  rect(shadow, center - 70, ground - 40, 150, 30);
  const scale = 2.5;
  const width = avatar.naturalWidth * scale;
  const height = avatar.naturalHeight * scale;
  ctx.drawImage(avatar, center - width / 2, ground - height, width, height);
}

function drawDesk({ rect }: Pen) {
  rect(INK, 0, GROUND, CARD_WIDTH, CARD_HEIGHT - GROUND);
  rect('#8d4a4e', 0, GROUND, CARD_WIDTH, 15);
  rect('#e8a77f', 0, GROUND, CARD_WIDTH, 5);
}

interface Tile {
  icon: keyof typeof ICON_COLORS;
  value: string;
  label: string;
}

function drawTiles({ ctx, plaque, write }: Pen, tiles: Tile[], height = 122) {
  const gap = 16;
  const width = (inner - gap * (tiles.length - 1)) / tiles.length;
  const tall = height > 122;
  tiles.forEach(({ icon, value, label }, index) => {
    const x = MARGIN + (width + gap) * index;
    const middle = 1122 + height / 2;
    const size = tall ? (tiles.length > 2 ? 7 : 9) : 5;
    plaque(LIGHT, x, 1122, width, height);
    bitmap(ctx, ICONS[icon], ICON_COLORS[icon], x + width - 18 - size * 8, 1140, size);
    write(value, x + 20, middle + (tall ? 14 : 7), width - 52 - size * 8, { size: tall ? 84 : 62, min: 32, weight: 800, color: INK });
    write(label, x + 20, middle + (tall ? 58 : 43), width - 40, { size: tall ? 32 : 27, min: 22, weight: 600, color: INK });
  });
}

function drawHeading({ write }: Pen, name: string, title: string, line: string) {
  write(name, MARGIN, 88, inner, { size: 34, weight: 600, color: LIGHT });
  write(title, MARGIN, 164, inner, { size: 80, min: 46, weight: 800, color: GLOW });
  write(line, MARGIN, 214, inner, { size: 34, min: 26, color: LIGHT });
}

function drawStay(pen: Pen, { profile, assets, messages, language }: CardContext) {
  const { activity } = profile;
  if (!activity) return;
  const { card } = messages;
  const hours = toHours(activity.minutes);
  const days = Math.floor(hours.value / 24);
  pen.ctx.drawImage(drawRoom('stay'), 0, 0, SCENE_WIDTH * PIXEL, GROUND);
  drawHeading(pen, profile.name, card.hours(formatCounter(hours, language)), days >= 2 ? card.days(formatCounter({ value: days, atLeast: hours.atLeast }, language)) : card.stay);
  drawAvatar(pen, assets, 64, 170, '#1f6f78');
  drawDesk(pen);
  drawTiles(pen, [
    { icon: 'rooms', value: formatCounter(activity.rooms, language), label: card.visited },
    { icon: 'respect', value: formatCounter(activity.respect, language), label: card.respect },
  ], 170);
  pen.write(card.source, MARGIN, 1336, inner, { size: 28, min: 22, color: LIGHT });
}

const TYPE_SHADOWS = { games: '#3f8a4a', explore: '#a8937c', room_builder: '#a8937c', pets: '#4b9a53', social: '#b98f9c' };

function drawType(pen: Pen, { profile, assets, messages }: CardContext) {
  const type = profile.activity && playerType(profile.activity);
  if (!profile.activity || !type) return;
  const { rect, plaque, write } = pen;
  pen.ctx.drawImage(drawRoom(type), 0, 0, SCENE_WIDTH * PIXEL, GROUND);
  drawHeading(pen, profile.name, messages.types[type].name, messages.types[type].line);
  drawAvatar(pen, assets, 64, 172, TYPE_SHADOWS[type]);
  drawDesk(pen);
  plaque(LIGHT, MARGIN, 1116, inner, 242);
  const { progress } = profile.activity;
  [...PLAYER_TYPES].sort((a, b) => progress[b] - progress[a]).forEach((key, index) => {
    const y = 1134 + index * 43;
    const top = key === type;
    write(messages.types[key].name, MARGIN + 24, y + 26, 250, { size: 29, min: 22, weight: top ? 800 : 500, color: INK });
    plaque('#e6d6bf', MARGIN + 290, y + 3, inner - 316, 28);
    const width = Math.round(((inner - 316) * progress[key]) / PIXEL) * PIXEL;
    if (width > PIXEL * 2) {
      plaque(top ? '#e8695a' : '#4b9fbd', MARGIN + 290, y + 3, width, 28);
      rect(top ? '#ffb3a2' : '#8fd0e2', MARGIN + 290 + PIXEL, y + 3, width - PIXEL * 2, PIXEL);
    }
  });
}

function drawTopRoom(pen: Pen, { profile, assets, messages, language }: CardContext) {
  const { topRoom } = profile;
  if (!topRoom) return;
  const { card } = messages;
  const number = new Intl.NumberFormat(language);
  pen.ctx.drawImage(drawRoom('room'), 0, 0, SCENE_WIDTH * PIXEL, GROUND);
  if (assets.room) {
    const size = FRAME.size * PIXEL;
    pen.rect(INK, FRAME.x * PIXEL, FRAME.y * PIXEL, size, size);
    pen.ctx.drawImage(assets.room, FRAME.x * PIXEL, FRAME.y * PIXEL, size, size);
  }
  drawHeading(pen, profile.name, topRoom.name, card.topRoom);
  drawAvatar(pen, assets, 46, GROUND_LINE - 6, '#b97b4c');
  drawDesk(pen);
  const tiles: Tile[] = [
    { icon: 'friends', value: number.format(topRoom.likes), label: card.likes },
    { icon: 'calendar', value: String(topRoom.year), label: card.opened },
  ];
  if (topRoom.capacity > 0) tiles.push({ icon: 'guests', value: number.format(topRoom.capacity), label: card.capacity });
  drawTiles(pen, tiles, 220);
}

function drawHotel(pen: Pen, { profile, assets, messages, language, now = new Date() }: CardContext) {
  const { ctx, plaque, write, wrap } = pen;
  const { card, ranks } = messages;
  const years = profile.memberSince && yearsSince(profile.memberSince, now);

  // Scene, with one lit window for each year
  const scene = drawScene(years === null ? 'curtains' : { lit: years }, card.sign);
  ctx.drawImage(scene, 0, 0, SCENE_WIDTH * PIXEL, GROUND);

  // Name and time in the hotel. The pixel font is avoided here: its "2" reads as an "8".
  write(profile.name, MARGIN, 140, inner, { size: 104, min: 56, weight: 800, color: LIGHT });
  if (profile.motto) write(profile.motto, MARGIN, 198, 620, { size: 34, min: 28, color: LIGHT });
  let y = 282;
  for (const line of wrap(years === null ? card.unknown : card.years(years), 390, `800 56px ${BODY}`)) {
    write(line, MARGIN, y, 390, { size: 56, min: 36, weight: 800, color: GLOW });
    y += 56;
  }
  if (years !== null && profile.memberSince) {
    const date = new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(profile.memberSince);
    write(card.since(date), MARGIN, y - 10, 320, { size: 26, min: 20, color: LIGHT });
    const rank = ranks[rankFor(years)];
    ctx.font = `800 30px ${BODY}`;
    plaque('#e8695a', MARGIN, y + 14, Math.ceil(ctx.measureText(rank).width) + 40, 54);
    write(rank, MARGIN + 20, y + 51, 280, { size: 30, weight: 800, color: '#2b1220' });
  }

  drawAvatar(pen, assets, 52, GROUND_LINE - 1);
  drawDesk(pen);

  const { counts } = profile;
  if (counts) {
    const number = new Intl.NumberFormat(language);
    drawTiles(pen, (['badges', 'friends', 'groups', 'rooms'] as const).map((key) => (
      { icon: key, value: number.format(counts[key]), label: card[key] }
    )));
  } else {
    plaque(LIGHT, MARGIN, 1130, inner, 210);
    plaque('#e8695a', MARGIN + 30, 1160, 150, 150);
    bitmap(ctx, ICONS.lock, LIGHT, MARGIN + 65, 1195, 10);
    const lines = wrap(card.hidden, inner - 260, `700 42px ${BODY}`);
    lines.forEach((line, index) => {
      write(line, MARGIN + 220, 1250 - (lines.length - 1) * 26 + index * 52, inner - 260, { size: 42, weight: 700, color: INK });
    });
  }

  assets.badges.forEach((badge, index) => {
    const x = MARGIN + index * 100;
    plaque('#2a4a68', x, 1264, 88, 88);
    const scale = Math.min(2, 80 / badge.naturalWidth, 80 / badge.naturalHeight);
    const width = badge.naturalWidth * scale;
    const height = badge.naturalHeight * scale;
    ctx.drawImage(badge, x + 44 - width / 2, 1308 - height / 2, width, height);
  });
  if (profile.oldestRoom) {
    const start = assets.badges.length > 0 ? MARGIN + assets.badges.length * 100 + 14 : MARGIN;
    const width = CARD_WIDTH - MARGIN - start;
    const lines = wrap(card.room(profile.oldestRoom.name, profile.oldestRoom.year), width, `500 28px ${BODY}`);
    // Everything past the first line goes on the second, where it is cut with an ellipsis.
    const shown = lines.length > 1 ? [lines[0] ?? '', lines.slice(1).join(' ')] : lines;
    shown.forEach((line, index) => {
      write(line, start, (shown.length > 1 ? 1300 : 1318) + index * 36, width, { size: 28, color: LIGHT });
    });
  }
}

const PAINTERS = { hotel: drawHotel, stay: drawStay, type: drawType, room: drawTopRoom };

export function drawCard(ctx: CanvasRenderingContext2D, kind: CardKind, context: CardContext) {
  const { card } = context.messages;
  const pen = createPen(ctx);
  ctx.textBaseline = 'alphabetic';
  ctx.imageSmoothingEnabled = false;
  PAINTERS[kind](pen, context);

  pen.write(card.brand, MARGIN, 1400, 300, { size: 32, font: DISPLAY, weight: 600, color: GLOW });
  pen.write(card.footer, CARD_WIDTH - MARGIN, 1399, 600, { size: 24, color: '#b9d0dc', align: 'right' });

  // Postcard edge
  pen.rect(LIGHT, 0, 0, CARD_WIDTH, 20);
  pen.rect(LIGHT, 0, CARD_HEIGHT - 20, CARD_WIDTH, 20);
  pen.rect(LIGHT, 0, 0, 20, CARD_HEIGHT);
  pen.rect(LIGHT, CARD_WIDTH - 20, 0, 20, CARD_HEIGHT);
}
