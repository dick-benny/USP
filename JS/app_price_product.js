export function createPriceProductDialog({supabase,getOptions,getDefaults,onCreated,getFilters}) {
 return function open(){
  if(document.getElementById('newPriceProduct'))return;
  const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  const dialog=el('dialog');dialog.id='newPriceProduct';dialog.className='cp-modal';const form=el('form');form.append(el('h2','Ny Produkt – Collection Price'));
  function field(label,options){const wrap=el('label');wrap.className='detail-field';const control=el(options?'select':'input');control.className='detail-field__control';control.required=true;if(options){for(const value of ['',...options]){const opt=el('option',value||'Välj');opt.value=value;control.append(opt);}}wrap.append(el('span',label),control);form.append(wrap);return control;}
  const name=field('Produkt');name.maxLength=200;
  const collection=field('Collection',getOptions('dropdown_design_collection'));
  const drop=field('Drop',['Drop 1','Drop 2']);drop.required=false;
  const category=field('Kategori',getOptions('dropdown_dev_kategori'));
  const filters=getFilters();for(const [control,key] of [[collection,'collection'],[drop,'product_drop'],[category,'kategori']])if([...control.options].some(o=>o.value===filters?.[key]))control.value=filters[key];
  const message=el('p');message.setAttribute('role','status');const actions=el('div');actions.className='cp-actions';const close=el('button','Stäng');close.type='button';close.className='secondary-button';const save=el('button','Spara');save.type='submit';save.className='primary-button';actions.append(close,save);form.append(message,actions);dialog.append(form);document.body.append(dialog);dialog.showModal();name.focus();let busy=false;
  const dismiss=()=>{if(busy)return;dialog.close();dialog.remove();};close.onclick=dismiss;dialog.oncancel=e=>{e.preventDefault();dismiss();};
  form.onsubmit=async event=>{event.preventDefault();if(busy)return;const product=name.value.trim();if(!product){name.focus();return;}
   if(!getOptions('dropdown_design_collection').includes(collection.value)||!getOptions('dropdown_dev_kategori').includes(category.value)){message.textContent='Välj aktiv Collection och Kategori.';return;}
   busy=true;form.querySelectorAll('input,select,button').forEach(n=>n.disabled=true);message.textContent='';
   try{const payload={...getDefaults(),produktide:product,pre_lansering_namn:product,collection:collection.value,product_drop:drop.value,kategori:category.value,visa_pre_lansering:true,follow_up_completed:true,is_done:false};
    const {data,error}=await supabase.from('utveckling').insert(payload).select('*').single();if(error)throw error;if(!data)throw Error('Ingen produkt sparades.');busy=false;dismiss();onCreated(data);
   }catch(error){message.textContent='Kunde inte skapa produkt: '+error.message;busy=false;form.querySelectorAll('input,select,button').forEach(n=>n.disabled=false);}
  };
 };
}
