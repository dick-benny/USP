import {collectionIdentity} from './app_launch_dates.js?v=408';
export function createLaunchDateButton({supabase,collection,drop}) {
 const button=document.createElement('button');button.type='button';button.className='secondary-button launch-dates-button';button.textContent='Lanseringsdatum';
 button.onclick=async()=>{
  if(!collection||/^(all|alla)$/i.test(collection.trim())){alert('Du måste välja Collection för att kunna se lanseringsdatum.');return;}
  const identity=collectionIdentity(collection);if(!identity){alert('Kunde inte matcha den valda kollektionen.');return;}
  const selectedDrop=/^Drop ([12])$/.exec(String(drop||''));
  button.disabled=true;
  try{
   const {data,error}=await supabase.from('planning_collection_calendar').select('drop1_date,drop2_date,drop1_b2b_date,drop2_b2b_date').eq('year',identity.year).eq('season',identity.season).maybeSingle();
   if(error)throw error;
   const fields=[['drop1_date','Drop 1 B2C'],['drop1_b2b_date','Drop 1 B2B'],['drop2_date','Drop 2 B2C'],['drop2_b2b_date','Drop 2 B2B']].filter(([,label])=>!selectedDrop||label.startsWith('Drop '+selectedDrop[1]+' '));
   if(!data||!fields.some(([key])=>data[key])){alert(selectedDrop?'Det finns inte några lanseringsdatum satta för vald Drop i den valda kollektionen.':'Det finns inte några lanseringsdatum satta för den valda kollektionen.');return;}
   const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
   const dialog=el('dialog');dialog.className='cp-modal';const heading=el('h2','Lanseringsdatum – '+identity.year+' '+identity.season),table=el('table');table.className='cp-launch-table';const head=el('tr');head.append(el('th','Drop'),el('th','Datum'));table.append(head);
   for(const [key,label] of fields){const tr=el('tr');tr.append(el('th',label),el('td',data[key]||'Ej angivet'));table.append(tr);}
   const close=el('button','Stäng');close.type='button';close.className='secondary-button';const dismiss=()=>{dialog.close();dialog.remove();button.focus();};close.onclick=dismiss;dialog.oncancel=e=>{e.preventDefault();dismiss();};const actions=el('div');actions.className='cp-actions';actions.append(close);dialog.append(heading,table,actions);document.body.append(dialog);dialog.showModal();close.focus();
  }catch(error){alert('Kunde inte hämta lanseringsdatum: '+error.message);}finally{button.disabled=false;}
 };
 return button;
}
