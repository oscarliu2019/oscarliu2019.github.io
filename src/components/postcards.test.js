import { packs, token, unpack, nextPack } from './postcards';

test('each theme has three questions and round-trips both invitation and reply', () => {
  packs.forEach((pack, id) => {
    expect(pack).toHaveLength(5);
    pack.slice(1, 4).forEach((q) => expect(q.split('|').filter(Boolean)).toHaveLength(4));
    expect(unpack(token(id, '002'))).toEqual({ id, a: '002', b: '' });
    expect(unpack(token(id, '002', '210'))).toEqual({ id, a: '002', b: '210' });
  });
});

test('incomplete, unknown and invalid cards are not opened', () => {
  for (const hash of [
    '#post',
    '#post/z.010',
    '#post/3.000.321',
    '#post/0.00',
    '#post/1.111.22',
    '#post/1.012.extra',
  ]) {
    expect(unpack(hash)).toBeNull();
  }
});

test('suggests unseen themes first, then returns to the daily theme', () => {
  const date = new Date(2026, 11, 13);
  const daily = nextPack([], date);
  const all = packs.map((_, id) => ({ id }));
  expect(nextPack([{ id: daily }], date)).not.toEqual(daily);
  expect(
    nextPack(
      all.filter((x) => x.id !== 2),
      date,
    ),
  ).toEqual(2);
  expect(nextPack(all, date)).toEqual(daily);
});
