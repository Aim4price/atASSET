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

test('disposal and attachments commit together and a lost confirmation replays the same receipt', async () => {
  const {randomUUID} = require('node:crypto');
  const {readFileSync} = require('node:fs');
  const db = new PGlite();
  const query = (sql, values) => values ? db.query(sql, values) : db.exec(sql).then(results => results.at(-1));
  const client = {query, release() {}};
  const eventId = randomUUID(), assetId = randomUUID(), owner = 'seller';
  const uploaded = new Set();
  const dbOverride = {'./db': {getDb: () => ({query, connect: async () => client})}};
  const vault = load('lib/account-documents.ts', {...dbOverride,
    './asset-register-db': {}, './asset-history-schema': {installAssetHistoryTriggers: async () => {}}
  });
  const {disposalSaveBody} = load('lib/staged-asset-document.ts');
  const {readDisposalSubmission, withDisposalDocuments} = load('lib/disposal-attachment-save.ts', {...dbOverride,
    './account-documents': {...vault, removeUnusedAccountDocumentUpload: async (_, id) => uploaded.delete(id)},
    './asset-register-uploads': {
      MAX_DOCUMENT_VAULT_UPLOAD_BYTES: 25 * 1024 * 1024, isAllowedAssetRegisterDocument: () => true,
      createAssetRegisterUpload: async ({file}) => {
        const id = randomUUID(); uploaded.add(id);
        return {id, fileName:file.name, contentType:file.type, byteSize:file.size};
      },
    },
    './business-credits': {spendBusinessCredit: async (tx, actor, _, key) => tx.query('INSERT INTO charges VALUES ($1,$2)', [actor,key])},
  });
  const files = ['sales-invoice','contract-agreement'].map((documentType,i)=>({
    requestId:randomUUID(), file:new File(['test'], 'doc-'+i+'.pdf', {type:'application/pdf'}), documentType,
    title:'Document '+i, notes:'', expiryDate:'', category:'contract',
  }));
  const createRequest = (reason='sold') => new Request('https://example.test/api/asset-register', {
    method:'DELETE', ...disposalSaveBody({reason}, files),
  });
  const receipt = {ok:true, mode:'transfer_pending', transfer:{id:randomUUID(), transferCode:'fixture-only-code'}};
  try {
    await db.exec('CREATE TABLE asset_register_items(id uuid PRIMARY KEY,user_id text); CREATE TABLE asset_lifecycle_events(id uuid PRIMARY KEY, owner_user_id text, source_document_reference text); CREATE TABLE charges(actor text, key text UNIQUE);');
    await vault.ensureAccountDocumentTables();
    await db.exec(readFileSync('database/migrations/186-disposal-document-saves.sql','utf8'));
    await query('INSERT INTO asset_register_items VALUES($1,$2)',[assetId,owner]);
    await assert.rejects(readDisposalSubmission(createRequest('scrapped')), /document type/);
    const batch = await readDisposalSubmission(createRequest());
    assert.equal(uploaded.size, 0, 'selecting and classifying files writes nothing');
    let fail = true, attempts = 0;
    const save = async commit => {
      attempts++;
      await client.query('BEGIN');
      try {
        await client.query('INSERT INTO asset_lifecycle_events VALUES($1,$2,NULL)', [eventId,owner]);
        await commit(client, eventId, assetId, receipt);
        if (fail) throw Error('fixture failure before commit');
        await client.query('COMMIT');
        return receipt;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    };
    const count = async table => Number((await query('SELECT count(*) FROM '+table)).rows[0].count);
    await assert.rejects(withDisposalDocuments(batch,owner,{kind:'asset',id:assetId},true,save), /fixture failure/);
    for (const table of ['asset_lifecycle_events','account_documents','account_document_asset_links','disposal_document_saves','charges']) {
      assert.equal(await count(table), 0, table+' must roll back');
    }
    assert.equal(uploaded.size,0);
    fail = false;
    assert.deepEqual(await withDisposalDocuments(batch,owner,{kind:'asset',id:assetId},true,save), receipt);
    const retry = await readDisposalSubmission(createRequest());
    assert.deepEqual(await withDisposalDocuments(retry,owner,{kind:'asset',id:assetId},true,save), receipt);
    assert.equal(attempts, 2);
    assert.equal(uploaded.size, 2);
    assert.equal(await count('charges'), 2);
    assert.equal(await count('asset_lifecycle_events'), 1);
    const links = await query('SELECT d.id,d.document_type FROM account_documents d JOIN account_document_asset_links l ON l.document_id=d.id WHERE d.disposal_event_id=$1 AND l.asset_id=$2', [eventId,assetId]);
    assert.equal(links.rows.length, 2);
    assert.equal((await query('SELECT source_document_reference FROM asset_lifecycle_events')).rows[0].source_document_reference,
      links.rows.find(d=>d.document_type==='sales-invoice').id);
    assert(!(await query('SELECT response FROM disposal_document_saves')).rows[0].response.includes(receipt.transfer.transferCode));
  } finally {await db.close();}
});
