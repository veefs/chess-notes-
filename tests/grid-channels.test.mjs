import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source = await readFile(new URL('../grid.js', import.meta.url), 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

test('a missing TV channel leaves its board empty without shifting later channels', async () => {
  const positions = [];
  const fetchedGames = [];
  const context = vm.createContext({
    document: { getElementById: () => ({}), querySelectorAll: () => [], querySelector: () => null },
    window: {},
    console: { log() {} },
    setInterval() {},
    Chess: function () { this.reset = () => {}; this.move = () => null; },
    Chessboard: id => ({ position: value => positions.push({ id, value }) }),
    fetch: async url => {
      if (url.endsWith('/channels')) {
        return { json: async () => ({ blitz: { gameId: 'blitz-id' }, rapid: { gameId: 'rapid-id' }, classical: { gameId: 'classical-id' } }) };
      }
      fetchedGames.push(url.split('/').at(-1));
      return { text: async () => '[White "White"]\n[Black "Black"]\n\n*' };
    },
  });
  vm.runInContext(source, context, { filename: 'grid.js' });
  await flush();
  assert.deepEqual(fetchedGames, ['blitz-id', 'rapid-id', 'classical-id']);
  assert.deepEqual(positions.map(item => item.id), ['board2', 'board3', 'board4']);
});
