export function createStrategyPricing({supabase}) {
  return async function openStrategyPricing() {
    if (document.getElementById('strategyPricing')) return;
    const el=(tag,text,className)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(className)node.className=className;return node;};
    const previous=document.activeElement, dialog=el('dialog',null,'cp-modal');dialog.id='strategyPricing';
    const form=el('form'), title=el('h2','Strategy pricing'), message=el('p');message.setAttribute('role','status');
    const table=el('table',null,'cp-launch-table'), head=el('tr');head.append(el('th','Category'),el('th','Intervall'));table.append(head);
    const actions=el('div',null,'cp-actions'), close=el('button','Stäng','secondary-button'), save=el('button','Spara','primary-button');
    close.type='button';save.type='submit';save.disabled=true;actions.append(close,save);form.append(title,table,message,actions);dialog.append(form);document.body.append(dialog);dialog.showModal();
    let busy=false;const inputs=[];
    const dismiss=()=>{if(busy)return;dialog.close();dialog.remove();previous?.focus();};close.onclick=dismiss;dialog.oncancel=e=>{e.preventDefault();dismiss();};
    function lock(value){busy=value;close.disabled=value;save.disabled=value||!inputs.length;inputs.forEach(({input})=>input.disabled=value);}
    form.onsubmit=async event=>{
      event.preventDefault();if(busy||!inputs.length)return;lock(true);message.textContent='';
      try {
        const payload=inputs.map(({id,input})=>({category_id:id,interval_text:input.value.trim()}));
        const {data,error}=await supabase.from('planning_strategy_pricing').upsert(payload,{onConflict:'category_id'}).select('category_id');
        if(error)throw error;if(data?.length!==payload.length)throw Error('Alla intervall kunde inte sparas.');
        lock(false);dismiss();
      }catch(error){message.textContent='Kunde inte spara: '+error.message;lock(false);}
    };
    message.textContent='Hämtar…';
    try {
      const [categories,prices]=await Promise.all([
        supabase.from('planning_assortment_categories').select('id,name').eq('is_active',true).order('sort_order').order('name'),
        supabase.from('planning_strategy_pricing').select('category_id,interval_text')
      ]);
      if(categories.error)throw categories.error;if(prices.error)throw prices.error;if(!dialog.isConnected)return;
      const values=new Map((prices.data||[]).map(row=>[row.category_id,row.interval_text]));
      for(const row of categories.data||[]){const tr=el('tr'),label=el('th',row.name),cell=el('td'),input=el('input',null,'detail-field__control');label.scope='row';input.type='text';input.maxLength=500;input.value=values.get(row.id)||'';input.setAttribute('aria-label',row.name+' intervall');cell.append(input);tr.append(label,cell);table.append(tr);inputs.push({id:row.id,input});}
      message.textContent=inputs.length?'':'Inga aktiva kategorier. Lägg till dem i Settings → Sortiment category.';save.disabled=!inputs.length;inputs[0]?.input.focus();
    }catch(error){message.textContent='Kunde inte hämta Strategy pricing: '+error.message;}
  };
}
