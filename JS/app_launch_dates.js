export function collectionIdentity(value) {
  const match=String(value||'').trim().match(/^(?:collection\s+)?(\d{4}|\d{2})[\s–—-]+(spring|fall)(?:[\s–—-]+drop\s*([12]))?$/i);
  return match?{year:Number(match[1])+(match[1].length===2?2000:0),season:match[2].toUpperCase(),drop:match[3]?Number(match[3]):null}:null;
}
export function formatLaunchDate(value) {
  if(!value)return 'Ej angivet';
  const match=String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!match)return 'Ej angivet';
  const date=new Date(Number(match[1]),Number(match[2])-1,Number(match[3]),12);
  return date.toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'});
}
export function createLaunchDates({supabase,collection,drop}) {
  if(!collection || /^(all|alla)$/i.test(collection.trim()))return null;
  const box=document.createElement('div');box.className='launch-collection-dates';
  const line=document.createElement('p');box.append(line);
  const identity=collectionIdentity(collection);
  if(identity && drop!==undefined)identity.drop=/^Drop [12]$/.test(drop)?Number(drop.slice(-1)):null;
  if(!identity){line.textContent='Lansering – Kan inte matcha vald Collection';return box;}
  line.textContent='B2B-datum: Hämtar… · B2C-datum: Hämtar…';
  const show=row=>{line.replaceChildren();['B2B','B2C'].forEach(channel=>{
    const drops=identity.drop?[identity.drop]:[1,2];
    const dates=drops.map(drop=>{
      const field=channel==='B2B'?`drop${drop}_b2b_date`:`drop${drop}_date`;
      return (identity.drop?'':`Drop ${drop}: `)+formatLaunchDate(row?.[field]);
    }).join(' · ');
    const item=document.createElement('span');item.className='launch-channel-date';const label=document.createElement('strong');label.textContent=channel+'-datum';item.append(label,document.createTextNode(' '+dates));line.append(item);
  });};
  (async()=>{try{const {data,error}=await supabase.from('planning_collection_calendar').select('drop1_date,drop2_date,drop1_b2b_date,drop2_b2b_date').eq('year',identity.year).eq('season',identity.season).maybeSingle();if(error)throw error;show(data);}catch(error){line.textContent='Lansering – Kunde inte hämta datum';console.warn('Collection launch dates:',error);}})();
  return box;
}
