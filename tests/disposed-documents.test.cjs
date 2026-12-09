const test=require('node:test');
const assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite');
const load=require('./helpers/load-ts.cjs');

test('disposed documents follow owner, register and restoration, including seller receipts',async()=>{
  const db=new PGlite();
  const {listDisposedDocuments,listDisposedVaultAssets}=load('lib/disposed-documents.ts',{
    './account-documents':{ensureAccountDocumentTables:async()=>{}},
    './asset-lifecycle':{ensureAssetLifecycleSchema:async()=>{}},
    './db':{getDb:()=>db},
  });
  try {
    await db.exec(`CREATE TABLE asset_register_items(id text,user_id text,register_id text,title text,lifecycle_state text);
      CREATE TABLE asset_lifecycle_events(asset_register_item_id text,owner_user_id text,event_type text,
        transfer_status text,register_id text,asset_snapshot_json jsonb);
      CREATE TABLE account_documents(id text primary key,user_id text,title text,document_type text,file_name text,notes text,updated_at date,deleted_at date);
      CREATE TABLE account_document_asset_links(document_id text,asset_id text);
      INSERT INTO asset_register_items VALUES ('a','owner','r','Tractor','disposed'),('b','buyer','s','Buyer name','active'),('c','owner','r','Active','active');
      INSERT INTO asset_lifecycle_events VALUES ('a','owner','disposed',null,'r','{}'),('b','owner','disposed','claimed','s','{"title":"Seller name"}');
      INSERT INTO account_documents(id,user_id) VALUES ('1','owner'),('2','owner'),('3','owner'),('4','buyer'),('5','owner');
      INSERT INTO account_document_asset_links VALUES ('1','a'),('1','c'),('2','b'),('3','c'),('4','b');`);
    const {disposedDocumentPredicate}=load('lib/disposed-document-scope.ts');
    const scopedIds=async(exclusive,register='')=>(await db.query(
      `SELECT id FROM account_documents WHERE user_id=$1 AND ${disposedDocumentPredicate('$2',exclusive)} ORDER BY id`,
      ['owner',register])).rows.map(row=>row.id);
    assert.deepEqual(await scopedIds(false), ['1','2']);
    assert.deepEqual(await scopedIds(true), ['2']);
    assert.deepEqual(await scopedIds(true,'r'), []);
    assert.deepEqual((await listDisposedVaultAssets('owner','r')).map(a=>a.id), ['a']);
    assert.deepEqual((await listDisposedVaultAssets('owner','s')).map(a=>a.title), ['Seller name']);
    const docs=await listDisposedDocuments('owner');
    assert.deepEqual(docs.map(d=>d.assets),[['Tractor'],['Seller name']]);
    assert.deepEqual((await listDisposedDocuments('owner','r')).map(d=>d.id),['1']);
    await db.exec("UPDATE asset_register_items SET lifecycle_state='active' WHERE id='a'");
    assert.deepEqual(await listDisposedDocuments('owner','r','1'),[]);
    assert.deepEqual(await listDisposedDocuments('buyer'),[]);
  } finally {await db.close();}
});

test('disposal uploads retain their purpose on return to the asset and on retry', async () => {
  const db = new PGlite();
  const query = (sql, values) => values ? db.query(sql, values) : db.exec(sql).then(results => results.at(-1));
  const client = {query, release() {}};
  const vault = load('lib/account-documents.ts', {
    './db': {getDb: () => ({query, connect: async () => client})},
    './asset-register-db': {},
    './asset-history-schema': {installAssetHistoryTriggers: async () => {}},
  });
  try {
    await db.exec(`CREATE TABLE asset_register_items(id text PRIMARY KEY, user_id text, title text, kind text,
      brand_name text, model_name text, year_model int);
      INSERT INTO asset_register_items(id, user_id, title) VALUES ('tractor', 'owner', 'Tractor');`);
    const input = {assetIds: ['tractor'], fileName: 'receipt.pdf', contentType: 'application/pdf',
      byteSize: 1024, documentType: 'accounting-record', disposalReason: 'scrapped', uploadId: 'u1', requestKey: 'receipt'};
    const first = await vault.createAccountDocument('owner', input);
    const retry = await vault.createAccountDocument('owner', {...input, uploadId: 'u2'});
    assert.equal(retry.id, first.id);
    await vault.createAccountDocument('owner', {...input, uploadId: 'u3', requestKey: 'ordinary', disposalReason: undefined});
    const rows = await vault.listAccountDocuments('owner', {assetId: 'tractor'});
    assert.deepEqual(rows.filter(doc => doc.disposalReason).map(doc => [doc.id, doc.fileName, doc.disposalReason]),
      [[first.id, 'receipt.pdf', 'scrapped']]);
    assert.equal(rows.length, 2);
    assert.equal((await vault.listAccountDocuments('owner', {assetId: 'another-asset'})).length, 0);
  } finally { await db.close(); }
});
