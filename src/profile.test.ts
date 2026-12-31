import { describeCard } from './card';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MESSAGES } from './i18n';
import {
  avatarUrl, cardsFor, fromHash, lookUp, parseDate, playerType, rankFor, SAMPLE, toActivity, toHash, toProfile, yearsSince,
} from './profile';

const user = {
  uniqueId: 'hhtr-1',
  name: 'frank',
  motto: 'hi',
  figureString: 'hr-1.hd-2',
  memberSince: '2013-06-09T11:31:44.000+0000',
  profileVisible: true,
  selectedBadges: [],
};
const details = {
  badges: Array.from({ length: 7 }, (_, i) => ({ code: `B${i}`, name: `Badge ${i}` })),
  friends: [{ name: 'b' }, { name: 'a' }],
  groups: [],
  rooms: [
    { name: 'Newer', creationTime: '2016-01-01T00:00:00.000+00:00', rating: 9, maximumVisitors: 25, thumbnailUrl: 'https://x/t.png' },
    { name: 'Older', creationTime: '2014-01-01T00:00:00.000+00:00', rating: 0 },
  ],
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const levels = (...scores: number[]) => scores.map((requiredScore, index) => ({ level: index + 1, requiredScore }));
const catalogue = [
  { achievement: { id: 1 }, levelRequirements: levels(30, 60, 120, 240, 480, 960) },
  { achievement: { id: 2 }, levelRequirements: levels(5, 20, 45, 80, 4000) },
  { achievement: { id: 3 }, levelRequirements: levels(1) },
  { achievement: { id: 4 }, levelRequirements: levels(1, 2, 3, 4, 5, 6, 7, 8, 9, 10) },
];
const earned = [
  { achievement: { id: 1, name: 'AllTimeHotelPresence', category: 'identity' }, level: 5, score: 700 },
  { achievement: { id: 2, name: 'RoomEntry', category: 'explore' }, level: 5, score: 3960 },
  { achievement: { id: 3, name: 'OneStep', category: 'social' }, level: 1, score: 1 },
  { achievement: { id: 4, name: 'Goals', category: 'games' }, level: 6, score: 6 },
];
function stubApi({ achievements, catalogue: all }: { achievements: Response; catalogue: Response }) {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith('/profile')) return reply(200, details);
    if (url.endsWith('/achievements')) return all;
    return url.includes('/achievements/') ? achievements : reply(200, user);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const signal = () => new AbortController().signal;

afterEach(() => vi.unstubAllGlobals());

describe('dates', () => {
  it('reads both offset formats the API uses', () => {
    expect(parseDate('2004-06-09T11:31:44.000+0000')?.toISOString()).toBe('2004-06-09T11:31:44.000Z');
    expect(parseDate('2010-05-21T23:16:52.000+00:00')?.getUTCFullYear()).toBe(2010);
    expect(parseDate(null)).toBeNull();
  });

  it('counts only completed years', () => {
    const start = new Date('2013-06-09T12:00:00Z');
    expect(yearsSince(start, new Date('2026-06-09T11:59:00Z'))).toBe(12);
    expect(yearsSince(start, new Date('2026-06-09T12:00:00Z'))).toBe(13);
    expect(yearsSince(start, new Date('2013-06-08T12:00:00Z'))).toBe(0);
  });

  it('gives a rank at each threshold', () => {
    expect([0, 1, 4, 5, 9, 10, 14, 15].map(rankFor)).toEqual([
      'new', 'regular', 'regular', 'resident', 'resident', 'veteran', 'veteran', 'legend',
    ]);
  });
});

describe('toProfile', () => {
  it('counts details and finds the oldest room', () => {
    const profile = toProfile('com.tr', user, details);
    expect(profile.counts).toEqual({ badges: 7, friends: 2, groups: 0, rooms: 2 });
    expect(profile.oldestRoom).toEqual({ name: 'Older', year: 2014 });
    expect(profile.friends.map((friend) => friend.name)).toEqual(['a', 'b']);
    expect(profile.allBadges).toHaveLength(7);
    expect(profile.rooms.map((room) => room.name)).toEqual(['Newer', 'Older']);
    expect(profile.badges.map((badge) => badge.code)).toEqual(['B0', 'B1', 'B2', 'B3', 'B4']);
  });

  it('prefers the badges the player wears', () => {
    const worn = { ...user, selectedBadges: [{ code: 'WORN', name: 'Worn' }] };
    expect(toProfile('com', worn, details).badges).toEqual([{ code: 'WORN', name: 'Worn', description: '' }]);
  });
});

describe('activity', () => {
  const activity = toActivity(earned, catalogue);

  it('never shows less than the level already reached', () => {
    expect(activity.rooms).toEqual({ value: 4000, atLeast: true });
    expect(activity.minutes).toEqual({ value: 700, atLeast: false });
    expect(activity.respect).toEqual({ value: 0, atLeast: false });
  });

  it('picks the player type by progress and ignores one-step achievements', () => {
    expect(activity.progress.social).toBe(0);
    expect(playerType(activity)).toBe('explore');
    expect(playerType(toActivity([], catalogue))).toBeNull();
  });

  it('finds the most liked room', () => {
    expect(toProfile('com', user, details).topRoom).toEqual({
      name: 'Newer', year: 2016, likes: 9, capacity: 25, thumbnail: 'https://x/t.png',
    });
  });

  it('leaves out cards without data', () => {
    expect(cardsFor(SAMPLE)).toEqual(['hotel', 'stay', 'type', 'social']);
    expect(cardsFor(toProfile('com', user, null, activity))).toEqual(['hotel']);
    expect(cardsFor(toProfile('com', user, details, toActivity([], [])))).toEqual(['hotel', 'social']);
  });
});

describe('lookUp', () => {
  it('requests the profile from the chosen hotel', async () => {
    const fetchMock = stubApi({ achievements: reply(200, earned), catalogue: reply(200, catalogue) });
    const profile = await lookUp('com.tr', 'a&b c', signal());
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://www.habbo.com.tr/api/public/users?name=a%26b+c',
      'https://www.habbo.com.tr/api/public/users/hhtr-1/profile',
      'https://www.habbo.com.tr/api/public/achievements/hhtr-1',
      'https://www.habbo.com.tr/api/public/achievements',
    ]);
    expect(profile.counts?.friends).toBe(2);
    expect(profile.activity?.minutes.value).toBe(700);
  });

  it('still returns the profile when achievements fail', async () => {
    stubApi({ achievements: reply(503, { error: 'maintenance' }), catalogue: reply(200, catalogue) });
    const profile = await lookUp('com.tr', 'frank', signal());
    expect(profile.activity).toBeNull();
    expect(cardsFor(profile)).toEqual(['hotel', 'social']);
  });

  it('does not ask for the details of a private profile', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      reply(200, { ...user, profileVisible: false, memberSince: null }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const profile = await lookUp('com', 'frank', signal());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(profile).toMatchObject({ counts: null, memberSince: null });
  });

  it.each([
    [404, 'not_found'],
    [429, 'busy'],
    [503, 'network'],
  ])('maps status %i to %s', async (status, code) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(status, { error: 'x' })));
    await expect(lookUp('com', 'x', signal())).rejects.toMatchObject({ code });
  });

  it('reports a lost connection', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')));
    await expect(lookUp('com', 'x', signal())).rejects.toMatchObject({ code: 'network' });
  });
});

describe('links', () => {
  it('round-trips names with special characters', () => {
    expect(fromHash(toHash('com.tr', 'a/b#ş %'))).toEqual({ hotel: 'com.tr', name: 'a/b#ş %' });
  });

  it('rejects unknown hotels and broken links', () => {
    for (const hash of ['', '#', '#evil.com/x', '#com/', '#com/%', `#com/${'x'.repeat(33)}`]) {
      expect(fromHash(hash)).toBeNull();
    }
  });

  it('escapes the figure in the avatar address', () => {
    expect(avatarUrl({ hotel: 'com', figure: 'a&size=s' })).toContain('figure=a%26size%3Ds&size=l');
  });
});

it('uses the right English plural', () => {
  expect([0, 1, 2].map(MESSAGES.en.card.years)).toEqual([
    'First year in the hotel', '1 year in the hotel', '2 years in the hotel',
  ]);
});

it('keeps personal room names out of all card descriptions', () => {
  for (const language of ['tr', 'en'] as const) {
    for (const kind of cardsFor(SAMPLE)) {
      const description = describeCard(kind, SAMPLE, MESSAGES[language], language);
      for (const room of SAMPLE.rooms) expect(description).not.toContain(room.name);
    }
  }
  expect(cardsFor({ ...SAMPLE, rooms: [], topRoom: null })).toContain('social');
});
