import test from 'node:test';
import assert from 'node:assert/strict';
import { createTiltInput } from '../src/tilt-input.ts';

function setup(t, requestPermission) {
  const points = [], statuses = [], listeners = new Set();
  const input = createTiltInput({
    requestPermission,
    angle: () => 0,
    listen(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  }, value => statuses.push(value));
  input.subscribe(point => points.push(point));
  t.after(() => input.dispose());
  return { input, points, status: () => statuses.at(-1), listeners,
    tilt: gamma => listeners.forEach(fn => fn({ beta: 40, gamma })) };
}

test('starts when visible, recalibrates on resume, and respects a manual stop', t => {
  const h = setup(t);
  assert.equal(h.listeners.size, 0);
  h.input.setPaused(false);
  h.tilt(0);
  h.tilt(10);
  assert.equal(h.status(), 'active');
  assert.ok(h.points.at(-1).x > 0);
  h.input.setPaused(true);
  assert.equal(h.listeners.size, 0);
  h.input.setPaused(false);
  h.tilt(30);
  assert.deepEqual(h.points.at(-1), { x: 0, y: 0 });
  h.input.stop();
  h.input.setPaused(true);
  h.input.setPaused(false);
  assert.equal(h.listeners.size, 0);
});

test('already authorized readings work without a permission prompt', t => {
  const h = setup(t, () => assert.fail('unexpected request'));
  h.input.setPaused(false);
  h.tilt(0);
  assert.equal(h.status(), 'active');
});

test('waits for a gesture when access is gated and handles denial', async t => {
  for (const permission of ['granted', 'denied']) {
    let calls = 0;
    const h = setup(t, async () => { calls++; return permission; });
    h.input.setPaused(false);
    h.tilt(null);
    assert.equal(h.status(), 'permission');
    assert.equal(calls, 0);
    await h.input.start();
    assert.equal(calls, 1);
    h.input.setPaused(true);
    h.input.setPaused(false);
    h.tilt(1);
    assert.equal(h.status(), permission === 'granted' ? 'active' : 'denied');
    assert.equal(h.listeners.size, permission === 'granted' ? 1 : 0);
  }
});
