export function createStrategyPriceLookup({supabase}) {
  let values = new Map(), pending = null, failed = false;
  async function load() {
    if(pending)return pending;
    pending=(async()=>{
      try {
        const [categories,prices]=await Promise.all([
          supabase.from('planning_assortment_categories').select('id,name'),
          supabase.from('planning_strategy_pricing').select('category_id,interval_text')
        ]);
        if(categories.error)throw categories.error;if(prices.error)throw prices.error;
        const byId=new Map((prices.data||[]).map(row=>[row.category_id,row.interval_text]));
        values=new Map((categories.data||[]).map(row=>[row.name,byId.get(row.id)||'']));failed=false;
      }catch(error){values=new Map();failed=true;console.error('Strategy pricing:',error);}
    })();
    try{await pending;}finally{pending=null;}
  }
  function text(category){if(!category)return '—';if(failed)return 'Kunde inte hämtas';return values.get(category)||'—';}
  function createSummary(){
    const group=document.createElement('div');group.className='price-strategy-summary';group.setAttribute('aria-label','Sortiment Category och prisintervall');
    for(const name of ['Entry','Core','Premium','Hero']){
      const item=document.createElement('div');item.className='price-strategy-summary__item';
      const label=document.createElement('strong');label.textContent=name;
      const interval=document.createElement('span');
      const key=[...values.keys()].find(key=>key.trim().toLowerCase()===name.toLowerCase());
      interval.textContent=failed?'Kunde inte hämtas':key?(values.get(key)||'—'):'—';
      item.append(label,interval);group.append(item);
    }
    return group;
  }
  return {load,text,createSummary};
}
