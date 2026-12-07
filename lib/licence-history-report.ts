import {licenceHistoryEntries, type PaperworkRevision} from './licence-history';
import {buildAssetSheetReportHtml} from './report-print';
import {renderReportHtmlToPdf} from './report-pdf';
import {getFallbackReportLogoUrl} from './report-logo';
import {normaliseReportPdfFileName} from './report-pdf-request';

export async function licenceHistoryPdf(title:string, history:PaperworkRevision[], params:URLSearchParams, accounting:boolean|'finance'=false) {
  const category=params.get('category') || 'All';
  const search=(params.get('search') || '').trim();
  const entries=licenceHistoryEntries(history,category,search,accounting);
  const label=accounting==='finance' ? 'Finance history' : accounting ? 'Accounting history' : 'Licence history';
  const html=buildAssetSheetReportHtml({
    logoUrl:await getFallbackReportLogoUrl(), generatedAt:new Date().toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'}),
    assetBadge:label, heroTitle:title, heroMeta:'', valueLabel:'Recorded changes', value:String(entries.length),
    valueNote:'', statusLabel:entries[0]?.time || 'No activity', facts:[], footerNote:'Newest first · Times in South Africa (SAST)',
    activity:{scope:[category,search].filter(Boolean).join(' · '), events:entries.map(entry=>({
      title:entry.title, metadata:[entry.time,entry.name].filter(Boolean).join(' · '),
      changes:entry.changes.map(c=>({label:c.label,before:c.before || '—',after:c.value})),
    }))},
  });
  const file=await renderReportHtmlToPdf(html);
  const filename=normaliseReportPdfFileName(label+' - '+title).replace(/[^\x20-\x7e]/g,'_');
  return new Response(new Uint8Array(file),{headers:{
    'Content-Type':'application/pdf', 'Content-Disposition':`attachment; filename="${filename}"`, 'Cache-Control':'private, no-store',
  }});
}
