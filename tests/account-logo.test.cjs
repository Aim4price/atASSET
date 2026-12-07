const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const load = require('./helpers/load-ts.cjs');

test('quick logo uploads preserve profile details and sync the owner register only when the logo changes', async t => {
  const db = await PGlite.create();
  t.after(() => db.close());
  await db.exec('CREATE TABLE "user"(id text PRIMARY KEY, email text)');
  const pool = { query: (sql, params) => params ? db.query(sql, params) : db.exec(sql).then(rows => rows.at(-1)) };
  const registerWrites = [];
  const profile = load('lib/account-profile.ts', {
    './db': { getDb: () => pool },
    './asset-registers': {
      getOrCreatePrimaryAssetRegister: async () => ({ id: 'primary' }),
      updateAssetRegisterLogo: async input => registerWrites.push(input),
    },
    './auth-session': {},
    './auth': {},
  });
  await profile.ensureAccountProfileColumns();
  await db.exec(`INSERT INTO account_profiles(user_id, business_name, account_type, account_subtype, phone) VALUES
    ('owner', 'Test farm', 'owner', 'farmer', '12345'), ('dealer', 'Workshop', 'dealer', 'machinery-dealer', '67890')`);
  const logoUrl = 'data:image/png;base64,YQ==';
  await profile.saveAccountLogo('owner', logoUrl);
  await profile.saveAccountLogo('owner', logoUrl);
  await profile.saveAccountLogo('dealer', logoUrl);
  const { rows } = await db.query('SELECT user_id, business_name, phone, logo_url FROM account_profiles ORDER BY user_id');
  assert.deepEqual(rows, [
    { user_id: 'dealer', business_name: 'Workshop', phone: '67890', logo_url: logoUrl },
    { user_id: 'owner', business_name: 'Test farm', phone: '12345', logo_url: logoUrl },
  ]);
  assert.deepEqual(registerWrites, [{ userId: 'owner', registerId: 'primary', logoUrls: [logoUrl], showLogosOnRegister: true }]);
});
