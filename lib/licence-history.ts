import {paperworkFields, type Answers} from './register-paperwork';
import {licenceDisplayDate} from './licence-summary';

export type PaperworkRevision = {id:string; recorded_at:string | Date; name:string; answers:Answers; before?:Answers};
export const licenceHistoryFilters = ['All', 'Licence status', 'Licence details', 'Notes'] as const;
export type LicenceHistoryFilter = typeof licenceHistoryFilters[number];
const fields = paperworkFields.license.flat();
const timeFormat = new Intl.DateTimeFormat('en-ZA', {
  timeZone:'Africa/Johannesburg', day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit',
});

export function licenceHistoryEntries(revisions: PaperworkRevision[], category: string, search: string) {
  const query = search.trim().toLowerCase();
  return revisions.flatMap(entry => {
    const changes = fields.filter(field=>Object.hasOwn(entry.answers,field.key)).flatMap(field=>{
      const group = field.key==='licenseStatus' ? 'Licence status' : field.key==='licenseNote' ? 'Notes' : 'Licence details';
      if (category!=='All' && category!==group) return [];
      const format = (value:string) => value && field.type==='date' ? licenceDisplayDate(value) : value;
      const value = format(entry.answers[field.key]) || 'Cleared';
      const before = entry.before?.[field.key] ? format(entry.before[field.key]) : undefined;
      return [{group, label:field.label, value, before}];
    });
    if (!changes.length) return [];
    const groups = [...new Set(changes.map(change=>change.group))];
    const title = groups.length>1 ? 'Licence paperwork updated' :
      groups[0]==='Notes' ? 'Licence note updated' : groups[0]+' updated';
    const date = new Date(entry.recorded_at);
    const time = timeFormat.format(date);
    if (query && ![title,time,entry.name,...changes.flatMap(c=>[c.label,c.before,c.value])].join(' ').toLowerCase().includes(query)) return [];
    return [{id:entry.id, title, groups, changes, time, iso:date.toISOString(), name:entry.name}];
  });
}
