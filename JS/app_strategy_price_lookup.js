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
  return {load,text};
}
