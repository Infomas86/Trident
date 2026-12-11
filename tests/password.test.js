import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePassword, isValidPassword } from '../src/lib/password.js';

test('validatePassword: tolak jika kurang dari 8 karakter', () => {
  assert.equal(isValidPassword('Ab1!567'), false);
  assert.ok(validatePassword('Ab1!567'));
});

test('validatePassword: tolak jika tanpa simbol, tanpa angka, atau tanpa huruf', () => {
  assert.equal(isValidPassword('PagarNusa12'), false);
  assert.equal(isValidPassword('PagarNusa!@'), false);
  assert.equal(isValidPassword('12345678!@'), false);
  assert.equal(isValidPassword('Pagar 123'), false); // spasi bukan simbol
});

test('validatePassword: terima kombinasi 8+ karakter huruf, angka, dan simbol', () => {
  assert.equal(validatePassword('Trisula!26'), null);
  assert.equal(isValidPassword('pn_batam9'), true);
  assert.equal(isValidPassword('Batam@2026'), true);
});
