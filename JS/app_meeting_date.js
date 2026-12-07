import {collectionIdentity,formatLaunchDate} from './app_launch_dates.js?v=408';
export function createMeetingDate({supabase,collection,stage,onOpenCalendar}){
 if(!stage||!collection||/^(all|alla)$/i.test(collection.trim()))return null;
 const box=document.createElement('div');box.className='launch-collection-dates';box.setAttribute('aria-live','polite');
 const label=document.createElement('strong');label.textContent='Meeting';const value=document.createElement('span');box.append(label,document.createTextNode(' – '),value);
 const identity=collectionIdentity(collection);if(!identity){value.textContent='Kan inte matcha Collection';return box;}
 value.textContent='Hämtar…';
 (async()=>{try{
  const calendar=await supabase.from('planning_collection_calendar').select('id,archived').eq('year',identity.year).eq('season',identity.season).maybeSingle();if(calendar.error)throw calendar.error;
  if(!calendar.data){value.textContent='Ej angivet';return;}
  const meeting=await supabase.from('planning_collection_meetings').select('meeting_date').eq('collection_id',calendar.data.id).eq('stage',stage).maybeSingle();if(meeting.error)throw meeting.error;
  const date=meeting.data?.meeting_date;
  value.textContent=date?formatLaunchDate(date)+' '+date.slice(0,4):'Ej angivet';
  if(date && typeof onOpenCalendar==='function'){const link=document.createElement('button');link.type='button';link.className='meeting-calendar-link';link.title='Öppna mötet i Collection Calendar';link.append(label,document.createTextNode(' – '),value);box.replaceChildren(link);link.onclick=()=>onOpenCalendar({collectionId:calendar.data.id,year:date.slice(0,4),archived:calendar.data.archived===true});}
 }catch(e){value.textContent='Kunde inte hämta datum';console.warn('Meeting date:',e);}})();
 return box;
}
