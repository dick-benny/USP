export const LIST_TYPES = {
  dropdown_assortment_category: 'assortment_categories',
  dropdown_collection_size: 'sizes',
  dropdown_dev_syfte: 'suppliers',
  dropdown_pre_dev_kategori: 'suppliers',
  dropdown_design_collection: 'collections',
  dropdown_todo_kategori: 'todo_categories',
};

export function editorOptions(dropdown, current = '', isDraft = false) {
  const active = dropdown.options || [];
  if (!dropdown.managedList) return active.map(value => ({ value, disabled: false }));
  const values = [...active];
  if (!isDraft && !values.includes(current)) values.unshift(current);
  if (!values.includes('')) values.unshift('');
  return values.map(value => ({ value, disabled: !!value && !active.includes(value) }));
}

export function createListsController({ supabase, APP_CONFIG, state, isAdmin, render }) {
  let rows = { suppliers: [], collections: [], todo_categories: [], sizes: [], assortment_categories: [] };
  let errorMessage = '';
  let busy = false;
  let pending;let listDialog=null;let dialogKind=null;
  const listLabels={suppliers:'Supplier',todo_categories:'TODO / Kategori',sizes:'Storlek',assortment_categories:'Sortiment category'};
  function refresh(){render();if(listDialog?.isConnected){const content=listDialog.querySelector('.list-modal-content');content.replaceChildren(panel(dialogKind));}}
  function open(kind){if(!isAdmin()||!listLabels[kind])return;listDialog?.remove();dialogKind=kind;const previous=document.activeElement;listDialog=document.createElement('dialog');listDialog.className='cp-modal';listDialog.style.width='min(850px,94vw)';const close=document.createElement('button');close.type='button';close.className='secondary-button';close.textContent='Stäng';const dismiss=()=>{if(busy)return;listDialog.close();listDialog.remove();listDialog=null;previous?.focus();};close.onclick=dismiss;listDialog.oncancel=e=>{e.preventDefault();dismiss();};const content=document.createElement('div');content.className='list-modal-content';content.append(panel(kind));listDialog.append(close,content);document.body.append(listDialog);listDialog.showModal();}

  function apply() {
    for (const [type, kind] of Object.entries(LIST_TYPES)) {
      const config = APP_CONFIG.dropdowns[type];
      config.managedList = kind;
      config.options = rows[kind].filter(r => r.is_active).map(r => r.name);
      config.filterOptions = ['Alla', ...config.options];
      if (kind === 'collections' && state.marketingPlanFilters && !config.options.includes(state.marketingPlanFilters.collection)) {
        state.marketingPlanFilters.collection = 'ALL';
      }
      for (const [tableName, table] of Object.entries(APP_CONFIG.tables)) {
        for (const column of table.columns || []) {
          const filters = state.filtersByTable[tableName];
          if (column.type === type && filters && !config.filterOptions.includes(filters[column.field])) {
            filters[column.field] = 'Alla';
          }
        }
      }
    }
  }
  apply(); // Fail closed: never restore hardcoded choices when the database is unavailable.
  async function load() {
    if (pending) return pending;
    pending = (async () => {
      try {
        const result = await Promise.all(['suppliers', 'collections', 'todo_categories', 'sizes', 'assortment_categories'].map(async kind => {
          if(kind==='collections'){
            const {data,error}=await supabase.from('planning_collection_calendar').select('id,year,season,archived').order('year').order('season');if(error)throw error;
            return [kind,[...new Map((data||[]).filter(r=>r.archived!==true).sort((a,b)=>Number(a.year)-Number(b.year)||(a.season==='SPRING'?0:1)-(b.season==='SPRING'?0:1)).map(r=>{const name=String(r.year).slice(-2)+' '+(r.season==='SPRING'?'Spring':'Fall');return [name,{id:r.id,name,is_active:true}];})).values()]];
          }
          const { data, error } = await supabase.from(`planning_${kind}`).select('id,name,sort_order,is_active')
            .order('sort_order').order('name');
          if (error) throw error;
          return [kind, data || []];
        }));
        rows = Object.fromEntries(result);
        errorMessage = '';
      } catch (error) {
        rows = { suppliers: [], collections: [], todo_categories: [], sizes: [], assortment_categories: [] };
        errorMessage = 'Listorna kunde inte hämtas. Kontrollera anslutningen och att SQL för v333, v346, v413 och v438 har körts.';
        console.error('Planning lists:', error);
      }
      apply();
      return !errorMessage;
    })();
    try { return await pending; } finally { pending = null; }
  }
  async function mutate(kind, item, patch) {
    if (!isAdmin() || busy || !listLabels[kind]) return;
    if (patch.name !== undefined) {
      patch.name = patch.name.trim();
      if(kind==='collections'){const m=patch.name.match(/^(?:collection\s+)?(\d{4}|\d{2})[\s–—-]+(spring|fall)$/i);if(!m)return alert('Ange Collection som exempelvis 27 Spring eller 27 Fall. Drop väljs på produktraden.');patch.name=m[1].slice(-2)+' '+(m[2].toLowerCase()==='spring'?'Spring':'Fall');}
      if (!patch.name || patch.name.length > 120) return alert('Ange ett namn med 1–120 tecken.');
      if (['all', 'alla'].includes(patch.name.toLowerCase())) return alert('All och Alla är reserverade för filter.');
    }
    busy = true;
    refresh();
    try {
      const query = supabase.from(`planning_${kind}`);
      const { data, error } = item
        ? await query.update(patch).eq('id', item.id).select('id')
        : await query.insert(patch).select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('Ingen ändring sparades. Kontrollera adminbehörigheten.');
      await load();
    } catch (error) {
      alert(error.code === '23505' ? 'Namnet finns redan, även bland inaktiva värden.' : `Kunde inte spara: ${error.message}`);
    } finally { busy = false; refresh(); }
  }
  function panel(selectedKind) {
    const root = document.createElement('section');
    root.className = 'detail-card planning-lists';
    if (!isAdmin()) { root.textContent = 'Endast admin kan hantera listorna.'; return root; }
    const title = document.createElement('h3');
    title.textContent = listLabels[selectedKind] || 'Listor';
    const help = document.createElement('p');
    help.textContent = 'Namnbyte gäller framtida val. Befintliga rader behåller sina sparade värden. Lägre ordningsnummer visas först.';
    root.append(title, help);
    if (errorMessage) {
      const error = document.createElement('p'); error.setAttribute('role', 'alert'); error.textContent = errorMessage;
      const retry = document.createElement('button'); retry.textContent = 'Försök igen'; retry.type = 'button';
      retry.onclick = async () => { await load(); refresh(); };
      root.append(error, retry);
    }
    for (const [kind, label] of [['suppliers', 'Supplier'], ['todo_categories', 'TODO / Kategori'], ['sizes', 'Storlek'], ['assortment_categories', 'Sortiment category']]) {
      if(selectedKind && kind!==selectedKind)continue;
      const heading = document.createElement('h4'); heading.textContent = label; root.append(heading);
      for (const item of [...rows[kind], null]) {
        const form = document.createElement('form'); form.className = 'planning-lists__row';
        const name = document.createElement('input'); name.value = item?.name || ''; name.required = true; name.maxLength = 120;
        name.placeholder = `Ny ${label}`; name.setAttribute('aria-label', `${label} namn`);
        const order = document.createElement('input'); order.type = 'number'; order.step = '1'; order.min = '-2147483648'; order.max = '2147483647';
        order.value = item?.sort_order ?? Math.min(2147483647, Math.max(0, ...rows[kind].map(r => r.sort_order)) + 10);
        order.required = true; order.setAttribute('aria-label', `${label} ordning`);
        const save = document.createElement('button'); save.className = 'secondary-button'; save.type = 'submit'; save.textContent = item ? 'Spara' : 'Lägg till';
        if(item && !item.is_active)form.classList.add('is-inactive');
        form.append(name, order, save);
        if (item) {
          const toggle = document.createElement('button'); toggle.className = 'secondary-button'; toggle.type = 'button';
          toggle.textContent = item.is_active ? 'Inaktivera' : 'Aktivera';
          toggle.onclick = () => mutate(kind, item, { is_active: !item.is_active }); form.append(toggle);
        }
        form.onsubmit = event => {
          event.preventDefault();
          const sort_order = Number(order.value);
          if (!Number.isInteger(sort_order)) return;
          void mutate(kind, item, { name: name.value, sort_order });
        };
        form.querySelectorAll('input,button').forEach(el => { el.disabled = busy || !!errorMessage; });
        root.append(form);
      }
    }
    return root;
  }
  return { load, panel, open, getError: () => errorMessage };
}

