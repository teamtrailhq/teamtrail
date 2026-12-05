import assert from 'node:assert/strict';
import { test } from 'node:test';
import { thisMachineOnly } from '../src/server/thisMachineRoutes';

// Setup's Connect button changes the coding agent's own config: another paired device never may.
test('connecting an agent answers this machine only', () => {
  assert.equal(thisMachineOnly('POST', '/connect-agent'), true);
});

// Start the trail opens Terminal on this machine: another paired device never may.
test('starting a trail in Terminal answers this machine only', () => {
  assert.equal(thisMachineOnly('POST', '/start-agent'), true);
});
