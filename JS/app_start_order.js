export function createStartOrder({supabase,onSaved}) {
  return async function open(row) {
    if(document.getElementById('startOrder'))return;
    const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
    const previous=document.activeElement,dialog=el('dialog',null,'cp-modal');dialog.id='startOrder';
    const form=el('form'),message=el('p');message.setAttribute('role','status');
    const table=el('table',null,'cp-launch-table'),head=el('tr');head.append(el('th','Storlek'),el('th','Antal'));table.append(head);
    const body=el('tbody');table.append(body);
    const add=el('button','Ny rad','secondary-button'),close=el('button','Stäng','secondary-button'),save=el('button','Spara','primary-button');add.type=close.type='button';save.type='submit';
    const actions=el('div',null,'cp-actions');actions.append(close,add,save);
    form.append(el('h2','Start Order – '+(row.pre_lansering_namn||row.produktide||'')),table,message,actions);dialog.append(form);document.body.append(dialog);dialog.showModal();
    let busy=false,sizes=[];
    const softAss=String(row.kategori||'').trim().toLowerCase()==='softass';
    async function loadSizes(){
      if(!softAss)return supabase.from('planning_sizes').select('name').eq('is_active',true).order('sort_order').order('name');
      const catalog=await supabase.from('planning_custom_lists').select('id,name');if(catalog.error)throw catalog.error;
      const list=(catalog.data||[]).find(item=>item.name.trim().toLowerCase().replace(/\s+/g,' ')==='storlek softass');
      if(!list)throw Error('Listan Storlek SoftAss saknas i Settings.');
      return supabase.from('planning_custom_list_values').select('name').eq('list_id',list.id).eq('is_active',true).order('sort_order').order('name');
    }
    function lock(value){busy=value;form.querySelectorAll('button,input,select').forEach(n=>n.disabled=value);}
    function dismiss(){if(busy)return;dialog.close();dialog.remove();previous?.focus();}
    close.onclick=dismiss;dialog.oncancel=e=>{e.preventDefault();dismiss();};
    function addRow(item={}){
      const tr=el('tr'),sizeCell=el('td'),quantityCell=el('td'),select=el('select',null,'detail-field__control'),quantity=el('input',null,'detail-field__control');
      select.setAttribute('aria-label','Storlek');quantity.setAttribute('aria-label','Antal');quantity.type='number';quantity.min='0';quantity.step='1';quantity.max='2147483647';quantity.value=item.quantity??'';
      for(const value of ['',...sizes]){const option=el('option',value||'Välj storlek');option.value=value;select.append(option);}
      if(item.size&&!sizes.includes(item.size)){const option=el('option',item.size+' (inaktiv)');option.value=item.size;option.disabled=true;select.append(option);}
      select.value=item.size||'';
      const remove=el('button','×','secondary-button');remove.type='button';remove.setAttribute('aria-label','Ta bort rad');remove.onclick=()=>tr.remove();
      const wrap=el('div',null,'start-order-quantity');wrap.append(quantity,remove);quantityCell.append(wrap);sizeCell.append(select);tr.append(sizeCell,quantityCell);body.append(tr);
      return select;
    }
    add.onclick=()=>addRow().focus();
    form.onsubmit=async event=>{
      event.preventDefault();if(busy)return;message.textContent='';
      const items=[],seen=new Set();
      for(const tr of body.children){const size=tr.querySelector('select').value,raw=tr.querySelector('input').value.trim();if(!size&&!raw)continue;
        const quantity=Number(raw);if(!size||!raw||!Number.isSafeInteger(quantity)||quantity<0||quantity>2147483647){message.textContent='Välj storlek och ange ett helt antal (0 eller fler) på varje rad.';return;}
        if(seen.has(size)){message.textContent='Ange varje storlek endast en gång.';return;}seen.add(size);items.push({size,quantity});
      }
      lock(true);
      try{const {data,error}=await supabase.from('utveckling').update({collection_start_order:items}).eq('id',row.id).select('id,collection_start_order').single();if(error)throw error;if(!data)throw Error('Ingen rad sparades.');row.collection_start_order=data.collection_start_order;onSaved?.(row);lock(false);dismiss();}
      catch(error){message.textContent='Kunde inte spara: '+error.message;lock(false);}
    };
    lock(true);message.textContent='Hämtar…';
    try{const [list,record]=await Promise.all([loadSizes(),supabase.from('utveckling').select('collection_start_order').eq('id',row.id).single()]);if(list.error)throw list.error;if(record.error)throw record.error;if(!dialog.isConnected)return;sizes=(list.data||[]).map(r=>r.name);if(!softAss&&!sizes.some(name=>name.toLowerCase()==='sample'))sizes.push('Sample');const items=record.data?.collection_start_order||[];items.forEach(addRow);if(!items.length&&!softAss){addRow({size:'200x300',quantity:10});addRow({size:'290x350',quantity:10});addRow({size:sizes.find(name=>name.toLowerCase()==='sample')||'Sample'});}message.textContent='';lock(false);}
    catch(error){message.textContent='Kunde inte hämta Start Order: '+error.message;lock(false);add.disabled=save.disabled=true;}
  };
}
