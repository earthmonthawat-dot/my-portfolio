import test from 'node:test';
import assert from 'node:assert/strict';

import { buildSession, validateLoginCredentials, validateRegistrationInput } from './auth.ts';

test('validateLoginCredentials accepts the configured admin user', () => {
  const result = validateLoginCredentials('admin', 'admin123');

  assert.equal(result.valid, true);
  assert.equal(result.user?.name, 'Admin');
});

test('validateRegistrationInput accepts valid member data', () => {
  const result = validateRegistrationInput({
    name: 'Somchai',
    email: 'somchai@example.com',
    username: 'somchai',
    password: 'password123',
  });

  assert.equal(result.valid, true);
  assert.equal(result.data?.username, 'somchai');
});

test('validateRegistrationInput rejects invalid email', () => {
  const result = validateRegistrationInput({
    name: 'Somchai',
    email: 'not-an-email',
    username: 'somchai',
    password: 'password123',
  });

  assert.equal(result.valid, false);
  assert.match(result.message ?? '', /email/i);
});

test('buildSession includes the username and login timestamp', () => {
  const session = buildSession('admin');

  assert.equal(session.username, 'admin');
  assert.equal(typeof session.loggedInAt, 'string');
  assert.ok(session.loggedInAt.length > 0);
});
