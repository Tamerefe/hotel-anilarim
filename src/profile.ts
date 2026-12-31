export const HOTELS = ['com.tr', 'com', 'com.br', 'de', 'es', 'fi', 'fr', 'it', 'nl'] as const;
export type Hotel = (typeof HOTELS)[number];

export interface Badge {
  code: string;
  name: string;
  description: string;
}

export interface Room {
  name: string;
  year: number;
  likes: number;
  capacity: number;
  thumbnail: string;
}

export interface Friend {
  name: string;
  motto: string;
  figure: string;
}

export interface Profile {
  hotel: Hotel;
  name: string;
  motto: string;
  figure: string;
  memberSince: Date | null;
  badges: Badge[];
  /** Missing when the player hides their profile. */
  counts: { badges: number; friends: number; groups: number; rooms: number } | null;
  oldestRoom: { name: string; year: number } | null;
  topRoom: Room | null;
  allBadges: Badge[];
  /** In alphabetical order. */
  friends: Friend[];
  /** Public rooms, most liked first. */
  rooms: Room[];
  /** Missing when the profile is private or the achievements could not be read. */
  activity: Activity | null;
}

/** `atLeast` marks a counter that has reached its last level, where Habbo stops counting reliably. */
export interface Counter {
  value: number;
  atLeast: boolean;
}

export const PLAYER_TYPES = ['games', 'explore', 'room_builder', 'pets', 'social'] as const;
export type PlayerType = (typeof PLAYER_TYPES)[number];

export interface Activity {
  minutes: Counter;
  rooms: Counter;
  respect: Counter;
  /** Progress from 0 to 1 for each type. */
  progress: Record<PlayerType, number>;
}

export const CARDS = ['hotel', 'stay', 'type', 'social'] as const;
export type CardKind = (typeof CARDS)[number];

export type LookupErrorCode = 'not_found' | 'busy' | 'network';

export class LookupError extends Error {
  constructor(readonly code: LookupErrorCode) {
    super(code);
  }
}

type Json = Record<string, unknown>;

const MAX_CARD_BADGES = 5;
const TIMEOUT_MS = 12_000;

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null;
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const list = (value: unknown) => (Array.isArray(value) ? value.filter(isObject) : []);

export const isHotel = (value: string): value is Hotel =>
  (HOTELS as readonly string[]).includes(value);

/** The API sends offsets as "+0000", which Safari can't parse without the colon. */
export function parseDate(value: unknown): Date | null {
  const date = new Date(text(value).replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function yearsSince(start: Date, now: Date): number {
  const years = now.getUTCFullYear() - start.getUTCFullYear();
  const anniversary = new Date(start);
  anniversary.setUTCFullYear(now.getUTCFullYear());
  return Math.max(0, now < anniversary ? years - 1 : years);
}

export type Rank = 'new' | 'regular' | 'resident' | 'veteran' | 'legend';

export function rankFor(years: number): Rank {
  if (years >= 15) return 'legend';
  if (years >= 10) return 'veteran';
  if (years >= 5) return 'resident';
  return years >= 1 ? 'regular' : 'new';
}

function findOldestRoom(rooms: Json[]): Profile['oldestRoom'] {
  const dated = rooms.flatMap((room) => {
    const created = parseDate(room.creationTime);
    return created && text(room.name) ? [{ name: text(room.name), created }] : [];
  });
  const oldest = dated.sort((a, b) => a.created.getTime() - b.created.getTime())[0];
  return oldest ? { name: oldest.name, year: oldest.created.getUTCFullYear() } : null;
}

function toRooms(rooms: Json[]): Room[] {
  const known = rooms.flatMap((room) => {
    const created = parseDate(room.creationTime);
    if (!created || !text(room.name)) return [];
    return [{
      name: text(room.name),
      year: created.getUTCFullYear(),
      likes: Number(room.rating) || 0,
      capacity: Number(room.maximumVisitors) || 0,
      thumbnail: text(room.thumbnailUrl),
    }];
  });
  return known.sort((a, b) => b.likes - a.likes);
}

const toBadges = (badges: Json[]): Badge[] =>
  badges
    .map((badge) => ({ code: text(badge.code), name: text(badge.name), description: text(badge.description) }))
    .filter((badge) => badge.code);

/** One-step achievements say little about how someone plays. */
const MIN_LEVELS = 5;
const TOP_ACHIEVEMENTS = 3;

export function toActivity(earned: Json[], catalogue: Json[]): Activity {
  const requirements = new Map(
    catalogue.map((entry) => [
      isObject(entry.achievement) ? entry.achievement.id : null,
      list(entry.levelRequirements).map((level) => Number(level.requiredScore) || 0),
    ]),
  );
  const items = earned.flatMap((entry) => {
    if (!isObject(entry.achievement)) return [];
    return [{
      name: text(entry.achievement.name),
      category: text(entry.achievement.category),
      level: Number(entry.level) || 0,
      score: Number(entry.score) || 0,
      levels: requirements.get(entry.achievement.id) ?? [],
    }];
  });

  const counter = (name: string): Counter => {
    const item = items.find((candidate) => candidate.name === name);
    if (!item) return { value: 0, atLeast: false };
    // The score can fall behind the level already reached.
    const reached = item.levels[item.level - 1] ?? 0;
    return {
      value: Math.max(item.score, reached),
      atLeast: item.levels.length > 0 && item.level >= item.levels.length,
    };
  };

  const progressOf = (type: PlayerType) => {
    const best = items
      .filter((item) => item.category === type && item.levels.length >= MIN_LEVELS)
      .map((item) => Math.min(1, item.level / item.levels.length))
      .sort((a, b) => b - a)
      .slice(0, TOP_ACHIEVEMENTS);
    return best.reduce((sum, value) => sum + value, 0) / TOP_ACHIEVEMENTS;
  };

  return {
    minutes: counter('AllTimeHotelPresence'),
    rooms: counter('RoomEntry'),
    respect: counter('RespectEarned'),
    progress: {
      games: progressOf('games'),
      explore: progressOf('explore'),
      room_builder: progressOf('room_builder'),
      pets: progressOf('pets'),
      social: progressOf('social'),
    },
  };
}

/** Null until there is something to compare. */
export function playerType(activity: Activity): PlayerType | null {
  const best = PLAYER_TYPES.reduce((a, b) => (activity.progress[b] > activity.progress[a] ? b : a));
  return activity.progress[best] > 0 ? best : null;
}

/** Cards without data are left out rather than shown empty. */
export function cardsFor(profile: Profile): CardKind[] {
  return CARDS.filter((card) => {
    if (card === 'stay') return (profile.activity?.minutes.value ?? 0) > 0;
    if (card === 'type') return profile.activity !== null && playerType(profile.activity) !== null;
    return card === 'hotel' || profile.counts !== null;
  });
}

const toFriends = (friends: Json[]): Friend[] =>
  friends
    .map((friend) => ({ name: text(friend.name), motto: text(friend.motto), figure: text(friend.figureString) }))
    .filter((friend) => friend.name)
    .sort((a, b) => a.name.localeCompare(b.name));

export function toProfile(
  hotel: Hotel, user: Json, details: Json | null, activity: Activity | null = null,
): Profile {
  const owned = toBadges(list(details?.badges));
  const selected = toBadges(list(user.selectedBadges));
  const rooms = toRooms(list(details?.rooms));
  const topRoom = rooms[0];
  return {
    hotel,
    name: text(user.name),
    motto: text(user.motto),
    figure: text(user.figureString),
    memberSince: parseDate(user.memberSince),
    badges: (selected.length > 0 ? selected : owned).slice(0, MAX_CARD_BADGES),
    allBadges: owned,
    counts: details && {
      badges: owned.length,
      friends: list(details.friends).length,
      groups: list(details.groups).length,
      rooms: list(details.rooms).length,
    },
    friends: toFriends(list(details?.friends)),
    oldestRoom: findOldestRoom(list(details?.rooms)),
    topRoom: topRoom && topRoom.likes > 0 ? topRoom : null,
    rooms,
    activity: details && activity,
  };
}

async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    body = await response.json().catch(() => null);
  } catch {
    throw new LookupError('network');
  }
  if (response.status === 404) throw new LookupError('not_found');
  if (response.status === 429) throw new LookupError('busy');
  if (!response.ok || typeof body !== 'object' || body === null) throw new LookupError('network');
  return body;
}

export async function lookUp(hotel: Hotel, name: string, signal: AbortSignal): Promise<Profile> {
  const api = `https://www.habbo.${hotel}/api/public`;
  const user = await getJson(`${api}/users?${new URLSearchParams({ name })}`, signal);
  if (!isObject(user)) throw new LookupError('network');
  if (user.profileVisible !== true) return toProfile(hotel, user, null);

  const id = encodeURIComponent(text(user.uniqueId));
  const [details, activity] = await Promise.all([
    getJson(`${api}/users/${id}/profile`, signal).catch((error: unknown) => {
      // The player can hide their profile between the two requests.
      if (error instanceof LookupError && error.code === 'not_found') return null;
      throw error;
    }),
    // The first card works without achievements, so a failure here is not fatal.
    Promise.all([
      getJson(`${api}/achievements/${id}`, signal),
      getJson(`${api}/achievements`, signal),
    ]).then(([earned, catalogue]) => toActivity(list(earned), list(catalogue))).catch(() => null),
  ]);
  return toProfile(hotel, user, isObject(details) ? details : null, activity);
}

export const headUrl = (hotel: Hotel, figure: string) =>
  `https://www.habbo.${hotel}/habbo-imaging/avatarimage?${new URLSearchParams({
    figure, size: 'm', headonly: '1', direction: '2', head_direction: '2', gesture: 'sml',
  })}`;

export const privacySettingsUrl = (hotel: Hotel) => `https://www.habbo.${hotel}/settings/privacy`;

export const avatarUrl = ({ hotel, figure }: Pick<Profile, 'hotel' | 'figure'>) =>
  `https://www.habbo.${hotel}/habbo-imaging/avatarimage?${new URLSearchParams({
    figure,
    size: 'l',
    direction: '2',
    head_direction: '3',
    gesture: 'sml',
    action: 'wav',
  })}`;

export const badgeUrl = (code: string) =>
  `https://images.habbo.com/c_images/album1584/${encodeURIComponent(code)}.gif`;

/** Shared links keep the name after "#", so it never reaches the server hosting this page. */
export const toHash = (hotel: Hotel, name: string) => `#${hotel}/${encodeURIComponent(name)}`;

export function fromHash(hash: string): { hotel: Hotel; name: string } | null {
  const [hotel = '', ...rest] = hash.replace(/^#/, '').split('/');
  try {
    const name = decodeURIComponent(rest.join('/')).trim();
    return isHotel(hotel) && name && name.length <= 32 ? { hotel, name } : null;
  } catch {
    return null;
  }
}

/** Made-up player shown before the first search. */
export const SAMPLE: Profile = {
  hotel: 'com.tr',
  name: 'LobiKedisi',
  motto: 'Havuz başında görüşürüz',
  figure: 'hr-115-45.hd-180-1.ch-210-66.lg-270-82.sh-290-80',
  memberSince: new Date('2013-07-14T12:00:00Z'),
  badges: [
    { code: 'ACH_RegistrationDuration10', name: 'Örnek rozet', description: '' },
    { code: 'ACH_GiftReceiver1', name: 'Örnek rozet', description: '' },
    { code: 'ACH_AvatarLooks1', name: 'Örnek rozet', description: '' },
  ],
  allBadges: [
    { code: 'ACH_RegistrationDuration10', name: 'Örnek rozet', description: '' },
    { code: 'ACH_GiftReceiver1', name: 'Örnek rozet', description: '' },
    { code: 'ACH_AvatarLooks1', name: 'Örnek rozet', description: '' },
  ],
  rooms: [
    { name: 'Çatı Katı Kafe', year: 2013, likes: 428, capacity: 50, thumbnail: '' },
    { name: 'Havuz Başı', year: 2016, likes: 73, capacity: 25, thumbnail: '' },
  ],
  friends: [
    { name: 'BahçeCücesi', motto: 'Örnek arkadaş', figure: 'hr-100-42.hd-180-2.ch-215-73.lg-275-64.sh-295-91' },
    { name: 'GeceVardiyası', motto: 'Örnek arkadaş', figure: 'hr-515-33.hd-600-1.ch-635-70.lg-716-66.sh-735-68' },
    { name: 'PikselUsta', motto: 'Örnek arkadaş', figure: 'hr-828-61.hd-180-3.ch-255-92.lg-280-110.sh-305-62' },
  ],
  counts: { badges: 148, friends: 63, groups: 12, rooms: 9 },
  oldestRoom: { name: 'Çatı Katı Kafe', year: 2013 },
  topRoom: { name: 'Çatı Katı Kafe', year: 2013, likes: 428, capacity: 50, thumbnail: '' },
  activity: {
    minutes: { value: 18_600, atLeast: false },
    rooms: { value: 2_140, atLeast: false },
    respect: { value: 312, atLeast: false },
    progress: { games: 0.3, explore: 0.82, room_builder: 0.64, pets: 0.45, social: 0.55 },
  },
};
