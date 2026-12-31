/** Small original pixel icons. Each letter stands for a color. */
const COLORS: Record<string, string> = {
  k: '#2a1433', y: '#ffc93c', o: '#d98a1f', w: '#fff7e2', g: '#c9b89f', b: '#4cb7e0', d: '#2a7fae', r: '#e8453c', m: '#a8283c', t: '#2f8f86', n: '#17324d',
};

const ART = {
  key: ['..........kkkkk.', '.........kyyyyyk', '........kyywwyyyk', '........kywkkkyyk', '........kyk..kyok', '........kyk..kyok', '........kyykkyyok', '.......kyyyyyyok.', '......kyookkkkk..', '.....kyok........', '....kyok.........', '...kyok..........', '..kyyok..........', '.kyokyk..........', 'kyokkyyk.........', 'kyyk.kk..........', '.kkyk............', '...k.............'],
  bed: ['................kk', '...............kyk', 'kk.............kyk', 'kyk........kkkkkyk', 'kyk....kkkkbbbbbyk', 'kykkkkkbbbbbbbbbyk', 'kywwwwkbbbbbbbbdok', 'kywwwwgkbbbbbddook', 'kygggggkdddddddook', 'kyyyyyyyyyyyyyyyok', 'koooooooooooooooko', 'kykkkkkkkkkkkkkkyk', 'kyk............kyk', '.k..............k.'],
  star: ['.......kk.......', '......kyyk......', '......kyyk......', '.....kywyyk.....', 'kkkkkkywyyokkkkk', 'kyywwwwyyyyyyyok', '.kyywyyyyyyyyok.', '..kyyyyyyyyyok..', '...kyyyyyyyok...', '...kyyyyyyyok...', '..kyyyyokyyyok..', '..kyyokkkkoyok..', '.kmkkrrkkrrkkmk.', '..krrrk..krrrk..', '...krk....krk...', '....k......k....'],
  card: ['kkkkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwwwwk', 'kwttttttwwwwwwwwwk', 'kwtnnnntwnnnnnnnwk', 'kwnnnnnnwwwwwwwwwk', 'kwtwwwwtwggggggwwk', 'kwtwkwktwwwwwwwwwk', 'kwtwwwwtwgggggggwk', 'kwtyyyytwwwwwwwwwk', 'kwyyyyyywggggwwwwk', 'kwyyyyyywwwwwwwwwk', 'kwwwwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkkkkk'],
  friends: ['...kkkk....kkkk...', '..kmmmmk..knnnnk..', '..kmoomk..knoonk..', '..kokkok..kokkok..', '..kooook..kooook..', '...kook....kook...', '..krrrrk..kbbbbk..', '.krrrrrrkkbbbbbbk.', '.krrrrrrkkbbbbbbk.', '.kokrrkokkokbbkok.', '..kkrrkk..kkbbkk..', '...knnk....kmmk...', '...knnk....kmmk...', '...kkkk....kkkk...'],
  lock: ['...kkkkk...', '..kyyyyyk..', '.kyykkkyyk.', '.kyk...kyk.', '.kyk...kyk.', 'kkkkkkkkkkk', 'kywwyyyyyok', 'kywyykyyyok', 'kyyykkkyyok', 'kyyyykyyyok', 'kyyyyyyyyok', 'koooooooook', 'kkkkkkkkkkk'],
  heart: ['.kkk...kkk.', 'krrrk.krrrk', 'krwrrkrrrrk', 'krwrrrrrrmk', 'krrrrrrrrmk', '.krrrrrrmk.', '..krrrrmk..', '...krrmk...', '....kmk....', '.....k.....'],
};

export type IconName = keyof typeof ART;

export const ICONS = Object.fromEntries(
  Object.entries(ART).map(([name, rows]) => {
    const width = Math.max(...rows.map((row) => row.length));
    const pixels = rows.flatMap((row, y) =>
      [...row].map((letter, x) => (COLORS[letter] ? `<path fill="${COLORS[letter]}" d="M${x} ${y}h1v1h-1z"/>` : '')),
    );
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${rows.length}" shape-rendering="crispEdges">${pixels.join('')}</svg>`;
    return [name, `data:image/svg+xml,${encodeURIComponent(svg)}`];
  }),
) as Record<IconName, string>;
