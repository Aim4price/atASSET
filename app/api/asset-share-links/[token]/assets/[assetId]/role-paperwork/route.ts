import {sharesFinanceNote} from '../../../../../../../lib/financier-permissions';
import {coverTerms} from '../../../../../../../lib/insurance-cover-terms';
import {siteContextKeys} from '../../../../../../../lib/asset-site';
import {financeQuestionApplies} from '../../../../../../../lib/asset-finance-status';
import {NextRequest,NextResponse} from 'next/server';
import {PaperworkValidationError, actionFields,accountingEditFields,financeFigureField,isRetiredPaperworkField,validateAnswers,paperworkFields,bookFields,visibleQuestion} from '../../../../../../../lib/register-paperwork';
import {usesStraightLine} from '../../../../../../../lib/straight-line-estimate';
import {bookFiguresOnDate,readPaperwork,savePaperwork} from '../../../../../../../lib/register-paperwork-db';
import {registerShareAccess} from '../../../../../../../lib/register-share-access';
import {ExternalLeadAccessError} from '../../../../../../../lib/external-lead-access';
import {requireBusinessOrigin} from '../../../../../../../lib/business-network-api';
import {getDb} from '../../../../../../../lib/db';

export const dynamic='force-dynamic';
type Context={params:{token:string;assetId:string}};
async function handle(request:NextRequest,{params}:Context) {
  try{
    if(request.method!=='GET')requireBusinessOrigin(request);
    const action=request.nextUrl.searchParams.get('action') || '';
    const {owner,user,section,lock,lead}=await registerShareAccess(params.token,params.assetId,action);
    if(!section)return new Response(null,{status:403});
    const showFigures=section!=='finance' || lead?.details?.includeFinanceFigures!==false;
    const showNote=section!=='finance' || sharesFinanceNote(lead.details ?? {});
    const fieldVisible=(key:string)=>(showFigures || !financeFigureField(key)) && (showNote || key!=='financeNote');
    const board = section==='accounting' && action==='accountingPaperwork';
    const keys=(board ? accountingEditFields(lead.details?.roleActions) : actionFields(section,action)).filter(fieldVisible);
    const date=request.nextUrl.searchParams.get('bookDate');
    if(date!==null && request.method==='GET') {
      if(section!=='accounting' || !keys.includes('bookDate')) return new Response(null,{status:403});
      const {answers}=await readPaperwork(owner,params.assetId,section);
      const figures=await bookFiguresOnDate(owner,params.assetId,date);
      const visible=bookFields.filter(field=>visibleQuestion(field,answers));
      return NextResponse.json({figures:figures && visible.length ? Object.fromEntries(visible.map(f=>[f.key,figures[f.key]])) : null},
        {headers:{'Cache-Control':'private, no-store'}});
    }
    if(action==='history' && request.method==='GET'){
      const exportPdf=request.nextUrl.searchParams.get('format')==='pdf';
      if(exportPdf && (!['license','accounting','finance'].includes(section) || !lead?.details?.downloadReports))return new Response(null,{status:403});
      const historyFields=section==='finance' ? paperworkFields.finance.flat() : section==='accounting' ? [...paperworkFields.accounting.flat(),...bookFields] : paperworkFields.license.flat();
      const rows=await getDb().query(`SELECT r.id::text,r.recorded_at,coalesce(u.name,r.actor_id) AS name,r.answers,
        lag(r.answers) OVER (ORDER BY r.id) AS previous FROM asset_paperwork_revisions r LEFT JOIN "user" u ON u.id=r.actor_id
        WHERE owner_id=$1 AND asset_id=$2 AND section=$3 ORDER BY r.id DESC LIMIT 100`,[owner,params.assetId,section]);
      const history=rows.rows.map(row=>{
        const {previous,answers,...event}=row;
        const changes=Object.fromEntries(Object.entries(answers).filter(([key,value])=>{
          if(!fieldVisible(key) || isRetiredPaperworkField(section,key))return false;
          if(section==='license' || section==='accounting' || section==='finance') {
            const field=historyFields.find(f=>f.key===key);
            if(!field || !visibleQuestion(field,answers))return false;
          }
          if(section==='insurance' && (['requested','groupPremium','groupPremiumPeriod','coverTerms','scheduleEntryId','scheduleCoverLimits'].includes(key)))return false;
          if(['legacySecuredFacilities','bookDraft','groupLimit','sharedFacility','showBookFigures','showPaymentTerms','showSettlementQuote','financeStatusConfirmed'].includes(key))return false;
          if(['financeCurrentOutstandingExVat','balanceDate'].includes(key) && answers.sharedFacility==='Yes')return false;
          if(key==='insuredValueExVat' && answers.listing==='Under a group')return false;
          return value!==(previous?.[key] ?? '');
        }));
        if((section==='license' || section==='accounting' || section==='finance') && previous) {
          const before=Object.fromEntries(historyFields.filter(f=>Object.hasOwn(changes,f.key) && previous[f.key] && visibleQuestion(f,previous) && !(section==='finance' && previous.sharedFacility==='Yes' && ['financeCurrentOutstandingExVat','balanceDate'].includes(f.key)))
            .map(f=>[f.key,previous[f.key]]));
          return {...event,answers:changes,before};
        }
        return {...event,answers:changes};
      }).filter(event=>Object.keys(event.answers).length);
      if(exportPdf) {
        const asset=lead.share.assets.find(a=>a.assetId===params.assetId)!;
        const {licenceHistoryPdf}=await import('../../../../../../../lib/licence-history-report');
        const file=await licenceHistoryPdf(asset.title,history,request.nextUrl.searchParams,section==='finance' ? 'finance' : section==='accounting');
        const current=await registerShareAccess(params.token,params.assetId,'history');
        if(current.section!==section || !current.lead.details?.downloadReports || (section==='finance' && ((showFigures && current.lead.details?.includeFinanceFigures===false) || (showNote && !sharesFinanceNote(current.lead.details ?? {})))))return new Response(null,{status:403});
        return file;
      }
      return NextResponse.json({history},{headers:{'Cache-Control':'private, no-store'}});
    }
    if(!keys.length)return new Response(null,{status:403});
    async function projectedRecord(scope:NonNullable<typeof section>) {
      const value=await readPaperwork(owner,params.assetId,scope);
      const readOnlyKeys = scope === 'accounting' && action === 'classify' ? ['specialistTreatment'] : scope === 'insurance' ? ['coverProfile','siteProfile','siteAllowsNoBase',...(keys.includes('usualLocation') && value.answers.insuranceStatus === 'Insured' ? siteContextKeys : [])] : scope === 'finance' ? ['financeStatus','sharedFacility','pledged'] : [];
      if (scope==='accounting' && action==='books' && usesStraightLine(value.answers) && lead?.details?.roleActions?.includes('classify') &&
          (value.answers.disposition!=='Disposed' || lead.details.roleActions.includes('dispose'))) {
        readOnlyKeys.push('acquisitionDate','acquisitionCost','vatBasis');
        if (lead.details.roleActions.includes('dispose')) readOnlyKeys.push('disposition','disposalDate');
      }
      if(board) {
        if(keys.includes('depreciates') || keys.includes('bookDate') || keys.includes('inUse')) readOnlyKeys.push('treatment');
        if(keys.includes('bookDate')) readOnlyKeys.push('depreciates');
        if(keys.includes('carrying') && keys.includes('acquisitionCost') && keys.includes('life')) readOnlyKeys.push('disposition');
        if(keys.includes('treatment'))readOnlyKeys.push('specialistTreatment');
      }
      const fields=[...paperworkFields[scope].flat(),...bookFields];
      const answers=Object.fromEntries(Object.entries(value.answers).filter(([key])=>(keys.includes(key) && ((scope==='license' && key!=='licenseNote') || visibleQuestion(fields.find(field=>field.key===key)!,value.answers)) && (scope!=='finance' || financeQuestionApplies(key,value.answers.financeStatus,value.answers.sharedFacility==='Yes',value.answers)) || readOnlyKeys.includes(key) || (action==='books' && key==='treatment')) && !(value.answers.sharedFacility==='Yes' && key==='financeCurrentOutstandingExVat') && !(value.answers.listing==='Under a group' && key==='insuredValueExVat')));
      if (scope==='insurance' && answers.coverTerms) {
        const terms=coverTerms(answers.coverTerms);
        answers.coverTerms=JSON.stringify(terms.filter(term=>term.scope!=='Group'));
        answers.ownerManagedCovers=JSON.stringify(terms.filter(term=>term.scope==='Group').map(term=>term.cover));
      }
      return NextResponse.json({...value,answers,...((scope==='finance' || scope==='accounting') ? {allowedFields:keys} : {})},{headers:{'Cache-Control':'private, no-store'}});
    }
    if(request.method==='GET')return await projectedRecord(section);
    const body=await request.json();
    const answers=validateAnswers(section,body.answers);
    if(typeof body.version!=='string'||Object.keys(answers).some(key=>!keys.includes(key)))return new Response(null,{status:403});
    if(section==='finance' && action==='statement' && (!body.expected || typeof body.expected!=='object'))
      return NextResponse.json({error:'Reopen the statement balance before saving.'},{status:400});
    const expected=section==='finance' || section==='insurance' ? body.expected : undefined;
    if(expected!==undefined && (!expected || typeof expected!=='object' || Object.keys(answers).some(key=>typeof expected[key]!=='string')))
      return new Response(null,{status:400});
    const version=await savePaperwork(owner,params.assetId,user.id,section,answers,body.version,lock,action,expected,undefined,undefined,undefined,lock);
    // Dependent answers can change on save. Return the same scoped view as a fresh read.
    if(section==='finance' || section==='accounting' || (section==='license' && action==='licence'))return await projectedRecord(section);
    return NextResponse.json({version});
  }catch(error){
    if(error instanceof ExternalLeadAccessError)return NextResponse.json({error:error.message},{status:error.status});
    if(error instanceof PaperworkValidationError || error instanceof Error && error.message.startsWith('Agreement end must'))return NextResponse.json({error:error.message},{status:400});
    if(error instanceof Error && error.message.startsWith('Another user'))return NextResponse.json({error:error.message},{status:409});
    if(error instanceof Error && error.message.startsWith('Record the security release'))return NextResponse.json({error:error.message},{status:403});
    return NextResponse.json({error:'Could not complete this paperwork request. Review the fields and retry.'},{status:400});
  }
}
export const GET=handle;
export const PUT=handle;
