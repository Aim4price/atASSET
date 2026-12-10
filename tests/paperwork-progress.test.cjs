const {test} = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-ts.cjs');
const {paperworkProgress} = load('lib/paperwork-progress.ts');
const {insuranceTile} = load('components/insurance-paperwork-overview.ts');
const {licenceTile} = load('components/licence-paperwork-overview.ts');

test('individual insurance moves from policy details to sum insured after save', () => {
  const titles = ['Insurance status','Policy schedule','Policy details','Sum insured','Cover terms','Notes','Documents'];
  const answers = {insuranceStatus:'Insured',listing:'Individually',cover:'Comprehensive motor',insuranceNote:'Saved note'};
  const context = {statusRecorded:true,documents:1,queuedDocuments:0};
  const progress = () => paperworkProgress(titles.map(title=>insuranceTile(title,answers,true,context)));
  assert.equal(progress().percent,50);
  assert.equal(progress().next.title,'Policy details');
  Object.assign(answers,{insuranceInsurerName:'Example',insurancePolicyNumber:'123'});
  assert.equal(progress().percent,75);
  assert.equal(progress().next.title,'Sum insured');
  Object.assign(answers,{scheduledAmount:'200000',vatBasis:'Including VAT'});
  assert.equal(progress().percent,100);
  assert.equal(progress().next,undefined);
});

test('licence details prompt for a new record and advance once recorded', () => {
  const context = {documents:0,queuedDocuments:0,draft:false};
  const progress = answers=>paperworkProgress(['Licence status','Licence details','Notes','Documents']
    .map(title=>licenceTile(title,'yes',true,answers,context)));
  assert.equal(progress({}).next.title,'Licence details');
  assert.equal(progress({}).percent,50);
  assert.equal(progress({licenseRegistrationNumber:'CAW 001',licenseRenewalDate:'2099-01-01'}).percent,100);
});

test('empty licence notes and documents use the optional card style', () => {
  const context = {documents:0,queuedDocuments:0,draft:false};
  const note = licenseNote => licenceTile('Notes','yes',true,{licenseNote},context);
  const documents = (count,queued) => licenceTile('Documents','yes',true,{},{...context,documents:count,queuedDocuments:queued});
  assert.equal(note('  ').state,'optional');
  assert.equal(note('Disc checked').state,'complete');
  assert.equal(documents(0,0).state,'optional');
  assert.equal(documents(0,1).state,'partial');
  assert.equal(documents(1,0).state,'complete');
});
