import { expect, it } from 'vitest';
import { requestCredential } from '../../src/server/credentials.js';

it('accepts only request-scoped Jenkins credentials', () => {
  expect(requestCredential({})).toBeUndefined();
  const credential = { user: 'test.person', token: 'fixture-token' };
  expect(requestCredential({ credential })).toEqual(credential);
  expect(requestCredential({})).toBeUndefined();
  for (const bad of [null, {}, {user:'',token:'t'}, {user:'a:b',token:'t'},
    {user:'a',token:'bad\nvalue'}, {user:'a',token:''}, {user:'a',token:123}]) {
    expect(requestCredential({credential:bad})).toBeUndefined();
  }
});
