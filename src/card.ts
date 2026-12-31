import { designs, loadImage, type Scene, type Artwork } from './artwork';
import type { Language, Messages } from './i18n';
import { bitmap, hotelCanvas, GROUND_LINE, ICONS, PIXEL } from './scene';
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

const ICON_COLORS = {
  badges: '#e09a2d', friends: '#d9544d', groups: '#2b8c8a', rooms: '#8d4a4e',
  respect: '#e09a2d', calendar: '#2b8c8a', guests: '#4b7fa8',
};

export interface CardAssets {
  avatar: HTMLImageElement | null;
  badges: HTMLImageElement[];
}

export interface CardContext {
  profile: Profile;
  assets: CardAssets;
  messages: Messages;
  language: Language;
  art: Artwork;
  scene: Scene;
  now?: Date;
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
  const [loaded] = await Promise.all([
    Promise.all(profile.badges.map((badge) => loadImage(badgeUrl(badge.code)))),
    // The sample text pulls in the font files that hold the Turkish letters.
    document.fonts.load(`600 80px ${DISPLAY}`, 'Aığşİ').catch(() => []),
    document.fonts.load(`500 32px ${BODY}`, 'Aığşİ').catch(() => []),
  ]);
  const badges = loaded.filter((badge) => badge !== null);
  onDraft?.({ avatar: null, badges });
  return { avatar: await pendingAvatar, badges };
}

const formatCounter = ({ value, atLeast }: Counter, language: Language) =>
  `${new Intl.NumberFormat(language).format(value)}${atLeast ? '+' : ''}`;

const toHours = ({ value, atLeast }: Counter): Counter => ({ value: Math.max(1, Math.floor(value / 60)), atLeast });

/** Text version of a card, for screen readers. */
export function describeCard(kind: CardKind, profile: Profile, messages: Messages, language: Language, now = new Date()): string {
  const { card, ranks } = messages;
  const { activity, counts } = profile;
  const parts = [profile.name];
  if (kind === 'stay' && activity) {
    parts.push(
      card.hours(formatCounter(toHours(activity.minutes), language)),
      `${formatCounter(activity.rooms, language)} ${card.visited}, ${formatCounter(activity.respect, language)} ${card.respect}`,
    );
  } else if (kind === 'type' && activity) {
    const type = playerType(activity);
    if (type) parts.push(messages.types[type].name, messages.types[type].line);
  } else if (kind === 'social' && counts) {
    parts.push('Habbo.' + profile.hotel, profile.motto, counts.friends + ' ' + card.friends, counts.groups + ' ' + card.groups, counts.badges + ' ' + card.badges);
  } else {
    const years = profile.memberSince && yearsSince(profile.memberSince, now);
    parts.push(years === null ? card.unknown : `${card.years(years)}, ${ranks[rankFor(years)]}`);
    parts.push(
      counts
        ? `${counts.badges} ${card.badges}, ${counts.friends} ${card.friends}, ${counts.groups} ${card.groups}`
        : card.hidden,
    );
  }
  return parts.join('. ');
}

type Pen = ReturnType<typeof createPen>;

function createPen(ctx: CanvasRenderingContext2D, design: typeof designs[Scene]) {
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
    { size, min = size, font = BODY, weight = 500, color = design.text, align = 'left' as CanvasTextAlign }: {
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

  return { design, ctx, rect, plaque, write, wrap };
}

/** Inset each quadrant slightly to avoid sampling the neighbouring scene. */
function drawPostcard({ ctx, rect, design }: Pen, { art, assets }: CardContext) {
  const top = 286;
  rect(design.ink, 0, 0, CARD_WIDTH, CARD_HEIGHT);
  if (!('col' in design)) {
    if (art.games) ctx.drawImage(art.games, 0, top, CARD_WIDTH, GROUND - top);
  } else if (art.background) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const w = art.background.naturalWidth / 2;
    const h = art.background.naturalHeight / 2;
    ctx.drawImage(art.background, design.col * w + 3, design.row * h + 3, w - 6, h - 6, 0, top, CARD_WIDTH, GROUND - top);
    ctx.imageSmoothingEnabled = false;
  }
  rect(design.trim, 0, top - 8, CARD_WIDTH, 8);
  rect(design.trim, 0, GROUND, CARD_WIDTH, 8);
  if (!assets.avatar) return;
  const x = CARD_WIDTH / 2;
  const y = GROUND - 98;
  const height = 265;
  const width = Math.round(height * assets.avatar.naturalWidth / assets.avatar.naturalHeight);
  rect('#120a1655', x - 40, y - 15, 80, 10);
  ctx.drawImage(assets.avatar, x - width / 2, y - height, width, height);
}

interface Tile {
  icon: keyof typeof ICON_COLORS;
  value: string;
  label: string;
}

function drawTiles({ ctx, plaque, write, design }: Pen, tiles: Tile[], height = 122) {
  const gap = 16;
  const width = (inner - gap * (tiles.length - 1)) / tiles.length;
  const tall = height > 122;
  tiles.forEach(({ icon, value, label }, index) => {
    const x = MARGIN + (width + gap) * index;
    const middle = 1122 + height / 2;
    const size = tall ? (tiles.length > 2 ? 7 : 9) : 5;
    plaque(design.tile, x, 1122, width, height);
    bitmap(ctx, ICONS[icon], design.dark ? design.accent : ICON_COLORS[icon], x + width - 18 - size * 8, 1140, size);
    write(value, x + 20, middle + (tall ? 14 : 7), width - 52 - size * 8, { size: tall ? 84 : 62, min: 32, weight: 800, color: design.text });
    write(label, x + 20, middle + (tall ? 58 : 43), width - 40, { size: tall ? 32 : 27, min: 22, weight: 600, color: design.text });
  });
}

function drawHeading({ ctx, plaque, write, design }: Pen, name: string, title: string, line: string, stamp: keyof typeof ICONS) {
  const width = inner - 232;
  write(name, MARGIN, 91, width, { size: 38, min: 26, weight: 650, color: design.paper });
  write(title, MARGIN, 174, width, { size: 76, min: 38, weight: 800, color: design.accent });
  write(line, MARGIN, 232, width, { size: 34, min: 24, color: design.paper });
  plaque(design.accent, 806, 52, 200, 200);
  plaque(design.ink, 815, 61, 182, 182);
  bitmap(ctx, ICONS[stamp], design.trim, 842, 96, 16);
  bitmap(ctx, ICONS[stamp], design.accent, 842, 88, 16);
}

function drawStay(pen: Pen, { profile, assets, messages, language }: CardContext) {
  const { activity } = profile;
  if (!activity) return;
  const { card } = messages;
  const hours = toHours(activity.minutes);
  const days = Math.floor(hours.value / 24);
  drawHeading(pen, profile.name, card.hours(formatCounter(hours, language)), days >= 2 ? card.days(formatCounter({ value: days, atLeast: hours.atLeast }, language)) : card.stay, 'calendar');
  drawTiles(pen, [
    { icon: 'rooms', value: formatCounter(activity.rooms, language), label: card.visited },
    { icon: 'respect', value: formatCounter(activity.respect, language), label: card.respect },
  ], 170);
  pen.write(card.source, MARGIN, 1336, inner, { size: 28, min: 22, color: pen.design.paper });
}

function drawType(pen: Pen, { profile, assets, messages }: CardContext) {
  const type = profile.activity && playerType(profile.activity);
  if (!profile.activity || !type) return;
  const { rect, plaque, write, design } = pen;
  drawHeading(pen, profile.name, messages.types[type].name, messages.types[type].line, 'badges');
  plaque(design.tile, MARGIN, 1116, inner, 242);
  const { progress } = profile.activity;
  [...PLAYER_TYPES].sort((a, b) => progress[b] - progress[a]).forEach((key, index) => {
    const y = 1134 + index * 43;
    const top = key === type;
    write(messages.types[key].name, MARGIN + 24, y + 26, 250, { size: 29, min: 22, weight: top ? 800 : 500, color: design.text });
    plaque(design.track, MARGIN + 290, y + 3, inner - 316, 28);
    const width = Math.round(((inner - 316) * progress[key]) / PIXEL) * PIXEL;
    if (width > PIXEL * 2) {
      plaque(top ? design.bar : design.secondary, MARGIN + 290, y + 3, width, 28);
      rect('#ffffff55', MARGIN + 290 + PIXEL, y + 3, width - PIXEL * 2, PIXEL);
    }
  });
}

function drawIdentity(pen: Pen, { profile, messages, language }: CardContext) {
  const { counts } = profile;
  if (!counts) return;
  drawHeading(pen, 'Habbo.' + profile.hotel, profile.name, profile.motto || messages.cards.social, 'friends');
  const number = new Intl.NumberFormat(language);
  drawTiles(pen, (['friends', 'groups', 'badges'] as const).map(icon => ({
    icon, value: number.format(counts[icon]), label: messages.card[icon],
  })), 220);
}

function drawHotel(pen: Pen, { profile, assets, messages, language, now = new Date() }: CardContext) {
  const { ctx, plaque, write, wrap } = pen;
  const { card, ranks } = messages;
  const years = profile.memberSince && yearsSince(profile.memberSince, now);

  const { design } = pen;
  ctx.drawImage(hotelCanvas(years === null ? 'curtains' : { lit: years }, card.sign), 819, 34, 173, 228);
  write(profile.name, MARGIN, 111, 720, { size: 76, min: 36, weight: 800, color: design.paper });
  if (profile.motto) write(profile.motto, MARGIN, 154, 720, { size: 32, min: 24, color: design.paper });
  write(years === null ? card.unknown : card.years(years), MARGIN, 213, 465, { size: 48, min: 28, weight: 800, color: design.accent });
  if (years !== null && profile.memberSince) {
    const date = new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(profile.memberSince);
    write(card.since(date), MARGIN, 255, 720, { size: 28, min: 22, color: design.paper });
    plaque(design.accent, 555, 172, 230, 54);
    write(ranks[rankFor(years)], 670, 209, 210, { size: 30, min: 20, weight: 800, color: design.ink, align: 'center' });
  }

  const { counts } = profile;
  if (counts) {
    const number = new Intl.NumberFormat(language);
    drawTiles(pen, (['badges', 'friends', 'groups'] as const).map((key) => (
      { icon: key, value: number.format(counts[key]), label: card[key] }
    )));
  } else {
    plaque(design.tile, MARGIN, 1130, inner, 210);
    plaque(design.bar, MARGIN + 30, 1160, 150, 150);
    bitmap(ctx, ICONS.lock, design.tile, MARGIN + 65, 1195, 10);
    const lines = wrap(card.hidden, inner - 260, `700 42px ${BODY}`);
    lines.forEach((line, index) => {
      write(line, MARGIN + 220, 1250 - (lines.length - 1) * 26 + index * 52, inner - 260, { size: 42, weight: 700, color: design.text });
    });
  }

  assets.badges.forEach((badge, index) => {
    const x = MARGIN + index * 100;
    plaque(design.tile, x, 1264, 88, 88);
    const scale = Math.min(2, 80 / badge.naturalWidth, 80 / badge.naturalHeight);
    const width = badge.naturalWidth * scale;
    const height = badge.naturalHeight * scale;
    ctx.drawImage(badge, x + 44 - width / 2, 1308 - height / 2, width, height);
  });
  if (counts) {
    const start = MARGIN + assets.badges.length * 100;
    write('Habbo.' + profile.hotel, CARD_WIDTH - MARGIN, 1318, CARD_WIDTH - MARGIN - start,
      { size: 34, min: 22, weight: 700, color: design.accent, align: 'right' });
  }
}

const PAINTERS = { hotel: drawHotel, stay: drawStay, type: drawType, social: drawIdentity };

export function drawCard(ctx: CanvasRenderingContext2D, kind: CardKind, context: CardContext) {
  const { card } = context.messages;
  const design = designs[context.scene];
  const { logo } = context.art;
  const pen = createPen(ctx, design);
  ctx.textBaseline = 'alphabetic';
  ctx.imageSmoothingEnabled = false;
  drawPostcard(pen, context);
  PAINTERS[kind](pen, context);

  if (logo) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(logo, MARGIN, 1365, 43, 43);
    ctx.imageSmoothingEnabled = false;
  }
  pen.write(card.brand, logo ? MARGIN + 56 : MARGIN, 1400, 300, { size: 32, font: DISPLAY, weight: 600, color: design.accent });
  pen.write(card.footer, CARD_WIDTH - MARGIN, 1399, 600, { size: 24, color: design.paper, align: 'right' });

  // Postcard edge
  pen.rect(design.paper, 0, 0, CARD_WIDTH, 20);
  pen.rect(design.paper, 0, CARD_HEIGHT - 20, CARD_WIDTH, 20);
  pen.rect(design.paper, 0, 0, 20, CARD_HEIGHT);
  pen.rect(design.paper, CARD_WIDTH - 20, 0, 20, CARD_HEIGHT);
}
