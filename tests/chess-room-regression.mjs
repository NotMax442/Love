/**
 * Firebase RTDB security and lifecycle regression tests.
 *
 * Install in a disposable directory (not production):
 *   npm install --no-save firebase @firebase/rules-unit-testing
 * Start the RTDB emulator with a demo project, then run:
 *   FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 \
 *   CHESS_RULES_PATH=/absolute/path/to/candidate.json \
 *   node --test tests/chess-room-regression.mjs
 *
 * The candidate rules are deliberately external until approved and committed.
 * These tests exercise the rules directly, not the chess.html browser lifecycle.
 * Expected failures are release blockers; do not invert security assertions.
 */
import test, { before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, get, set, remove, runTransaction, onValue } from 'firebase/database';

const projectId = 'demo-chess-room-regression';
const room = 'ABCD23';
const base = 'roomsV2/' + room;
const rulesPath = process.env.CHESS_RULES_PATH;
if (!rulesPath || !process.env.FIREBASE_DATABASE_EMULATOR_HOST) {
  throw new Error('Set CHESS_RULES_PATH and FIREBASE_DATABASE_EMULATOR_HOST. Never target production.');
}
let env;
const seat = id => ({ id, name: id, lastSeen: Date.now() });
const session = n => 'S' + String(n).padStart(19, '0');
const db = uid => env.authenticatedContext(uid).database();
const at = (uid, path) => ref(db(uid), path);
const roomData = (status = 'waiting', variant = 'standard', both = false) => ({
  state: {
    createdAt: Date.now(), epoch: 1, status, hostId: 'white',
    players: { w: seat('white'), ...(both ? { b: seat('black') } : {}) },
    ply: 0, variant, timeControl: 'none', clock: { w: 0, b: 0, anchor: Date.now() }
  }
});
async function seed(value) {
  await env.withSecurityRulesDisabled(ctx => set(ref(ctx.database(), base), value));
}
async function readAdmin(path) {
  let value;
  await env.withSecurityRulesDisabled(async ctx => {
    value = (await get(ref(ctx.database(), path))).val();
  });
  return value;
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId, database: { rules: readFileSync(rulesPath, 'utf8') }
  });
});
beforeEach(async () => { await env.clearDatabase(); });
after(async () => { if (env) await env.cleanup(); });

test('host creates a waiting room; another user cannot overwrite it', async () => {
  await assertSucceeds(set(at('white', base), roomData()));
  await assertFails(set(at('outsider', base), roomData()));
  assert.equal((await readAdmin(base + '/state/hostId')), 'white');
});

test('concurrent guests cannot both claim the same empty seat', async () => {
  await seed(roomData());
  // Keep each client's state synchronized while the transaction runs. A cold
  // transaction can invoke its callback with null before the server responds.
  const claim = async uid => {
    const stateRef = at(uid, base + '/state');
    let stop;
    const ready = new Promise((resolve, reject) => {
      stop = onValue(stateRef, resolve, reject);
    });
    try {
      const initial = await ready;
      assert.equal(initial.val()?.players?.w?.id, 'white');
      return await runTransaction(stateRef, current => {
        if (!current || current.players.b) return;
        return { ...current, players: { ...current.players, b: seat(uid) } };
      }, { applyLocally: false });
    } finally {
      stop();
    }
  };
  const results = await Promise.allSettled([claim('guest1'), claim('guest2')]);
  for (const result of results) {
    if (result.status === 'rejected') {
      assert.match(String(result.reason), /permission_denied/i);
    }
  }
  assert.equal(results.filter(x => x.status === 'fulfilled' && x.value.committed).length, 1);
  const state = await readAdmin(base + '/state');
  assert.ok(['guest1', 'guest2'].includes(state.players.b.id));
  assert.equal(state.players.w.id, 'white');
});

test('non-player cannot mutate active game state', async () => {
  await seed(roomData('active', 'standard', true));
  await assertFails(set(at('outsider', base + '/state/status'), 'closed'));
  assert.equal(await readAdmin(base + '/state/status'), 'active');
});

test('spectator can claim and release one slot; outsider cannot release it', async () => {
  await seed(roomData('active', 'standard', true));
  const slot = base + '/spectators/0';
  await assertSucceeds(set(at('spec', slot), { _session: session(1), [session(1)]: 'spec' }));
  await assertFails(remove(at('outsider', slot + '/' + session(1))));
  await assertSucceeds(remove(at('spec', slot + '/' + session(1))));
  assert.deepEqual(await readAdmin(slot), { _session: session(1) });
});

test('spectator slot rejects multiple session children in one write', async () => {
  await seed(roomData('active', 'standard', true));
  const slot = base + '/spectators/0';
  await assertFails(set(at('spec', slot), {
    _session: session(1), [session(1)]: 'spec', [session(2)]: 'spec'
  }));
  assert.equal(await readAdmin(slot), null);
});

test('sixth slot is rejected', async () => {
  await seed(roomData('active', 'standard', true));
  for (let i = 0; i < 5; i++) {
    await assertSucceeds(set(at('spec' + i, base + '/spectators/' + i), {
      _session: session(i), [session(i)]: 'spec' + i
    }));
  }
  await assertFails(set(at('spec5', base + '/spectators/5'), { _session: session(5), [session(5)]: 'spec5' }));
});

test('private chat is readable by both players, not spectators or outsiders', async () => {
  await seed(roomData('active', 'standard', true));
  await env.withSecurityRulesDisabled(ctx => set(ref(ctx.database(), 'roomChatsV2/' + room + '/m1'), {
    sender: 'white', name: 'white', text: 'private'
  }));
  for (const uid of ['white', 'black']) await assertSucceeds(get(at(uid, 'roomChatsV2/' + room)));
  for (const uid of ['spec', 'outsider']) await assertFails(get(at(uid, 'roomChatsV2/' + room)));
});

test('room closure removes separate chat atomically or explicitly fails', async () => {
  await seed(roomData());
  await env.withSecurityRulesDisabled(ctx => set(ref(ctx.database(), 'roomChatsV2/' + room + '/m1'), {
    sender: 'white', name: 'white', text: 'private'
  }));
  // This is the intended invariant, not the current two-step client implementation.
  // The host must not be able to delete the room while leaving private chat orphaned.
  await assertFails(remove(at('white', base)));
  assert.ok(await readAdmin(base));
  assert.ok(await readAdmin('roomChatsV2/' + room));
});

test('Fog of War raw state and moves are inaccessible to spectators and outsiders', async () => {
  await seed({ ...roomData('active', 'fogofwar', true), moves: {
    m1: { by: 'black', from: 12, to: 28, epoch: 1, ply: 1 }
  }});
  for (const uid of ['spec', 'outsider']) {
    await assertFails(get(at(uid, base + '/state')));
    await assertFails(get(at(uid, base + '/moves')));
  }
});


test('unrelated authenticated user cannot enumerate rooms or read a Fog room root', async () => {
  await seed(roomData('active', 'fogofwar', true));
  await assertFails(get(at('outsider', 'roomsV2')));
  await assertFails(get(at('outsider', base)));
  await assertSucceeds(get(at('white', base + '/state')));
  await assertSucceeds(get(at('black', base + '/moves')));
});
