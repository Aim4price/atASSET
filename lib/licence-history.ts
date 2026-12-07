import {paperworkFields,bookFields,actionFields, type Answers} from './register-paperwork';
import {licenceDisplayDate} from './licence-summary';

export type PaperworkRevision = {id:string; recorded_at:string | Date; name:string; answers:Answers; before?:Answers};
export const licenceHistoryFilters = ['All', 'Licence status', 'Licence details', 'Notes'] as const;
export type LicenceHistoryFilter = typeof licenceHistoryFilters[number];
export const accountingHistoryFilters = ['All','Accounting details','Depreciation','Book figures','Disposal','Notes'] as const;
const accountingGroups:Record<string,string> = Object.fromEntries(
  [['accountingDetails','Accounting details'],['depreciation','Depreciation'],['bookFigures','Book figures'],['disposal','Disposal']]
    .flatMap(([action,group])=>actionFields('accounting',action).map(key=>[key,key==='note' ? 'Notes' : group])));

const timeFormat = new Intl.DateTimeFormat('en-ZA', {
  timeZone:'Africa/Johannesburg', day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit',
});

export function licenceHistoryEntries(revisions: PaperworkRevision[], category: string, search: string, accounting=false) {
  const fields = accounting ? [...paperworkFields.accounting.flat(),...bookFields] : paperworkFields.license.flat();
  const kind = accounting ? 'Accounting' : 'Licence';
  const query = search.trim().toLowerCase();
  return revisions.flatMap(entry => {
    const changes = fields.filter(field=>Object.hasOwn(entry.answers,field.key)).flatMap(field=>{
      const group = accounting ? accountingGroups[field.key] : field.key==='licenseStatus' ? 'Licence status' : field.key==='licenseNote' ? 'Notes' : 'Licence details';
      if (category!=='All' && category!==group) return [];
      const format = (value:string) => value && field.type==='date' ? licenceDisplayDate(value) : value;
      const value = format(entry.answers[field.key]) || 'Cleared';
      const before = entry.before?.[field.key] ? format(entry.before[field.key]) : undefined;
      return [{group, label:field.label, value, before}];
    });
    if (!changes.length) return [];
    const groups = [...new Set(changes.map(change=>change.group))];
    const title = groups.length>1 ? kind+' paperwork updated' :
      groups[0]==='Notes' ? kind+' note updated' : groups[0]+' updated';
    const date = new Date(entry.recorded_at);
    const time = timeFormat.format(date);
    if (query && ![title,time,entry.name,...changes.flatMap(c=>[c.label,c.before,c.value])].join(' ').toLowerCase().includes(query)) return [];
    return [{id:entry.id, title, groups, changes, time, iso:date.toISOString(), name:entry.name}];
  });
}
