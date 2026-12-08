export function createDesignDiary({ supabase, getCurrentUserInitials, onChange }) {
  return async function open({ viewName = 'PRE DEV', title = 'Design', collection = '', product = '' } = {}) {
    document.getElementById('designDiary')?.remove();
    const el = (tag, text) => { const node = document.createElement(tag); if (text) node.textContent = text; return node; };
    const dialog = el('dialog');
    dialog.id = 'designDiary';
    dialog.className = 'cp-modal design-todo-modal';
    let busy = false;
    let rows = [];
    const message = el('p');
    message.setAttribute('role', 'status');
    const close = el('button', 'Stäng');
    const clear = el('button', 'Töm TODO');
    const add = el('button', 'Ny ToDo');
    for (const button of [close, clear, add]) { button.type = 'button'; button.className = 'secondary-button'; }
    const header = el('div'); header.className = 'design-diary-header';
    const actions = el('div'); actions.className = 'design-diary-actions';
    actions.append(close, clear); header.append(el('h2', `${title} – TODO`), actions);
    const columns = el('div'); columns.className = 'design-todo-columns';
    const todo = el('section'); const done = el('section');
    todo.className = done.className = 'design-todo-column';
    const todoHeading = el('h3', 'ToDo'); const doneHeading = el('h3', 'Done');
    const todoHeader = el('div'); todoHeader.className = 'design-todo-column-header'; todoHeader.append(todoHeading, add);
    const todoList = el('div'); const doneList = el('div');
    todoList.className = doneList.className = 'design-todo-list';
    const form = el('form'); form.className = 'design-todo-new'; form.hidden = true;
    const input = el('textarea'); input.rows = 2; input.placeholder = 'Skriv en ny ToDo'; input.setAttribute('aria-label', 'Ny ToDo');
    const save = el('button', 'Spara'); save.type = 'submit'; save.className = 'primary-button';
    const cancel = el('button', 'Avbryt'); cancel.type = 'button'; cancel.className = 'secondary-button';
    const formActions = el('div'); formActions.append(save, cancel); form.append(input, formActions);
    todo.append(todoHeader, form, todoList); done.append(doneHeading, doneList); columns.append(todo, done);
    dialog.append(header, message, columns); document.body.append(dialog); dialog.showModal();
    const dismiss = () => { if (!busy) { dialog.close(); dialog.remove(); } };
    close.onclick = dismiss;
    dialog.oncancel = event => { event.preventDefault(); dismiss(); };
    function lock(value) {
      busy = value;
      dialog.querySelectorAll('button, textarea').forEach(control => { control.disabled = value; });
    }
    function draw() {
      todoList.replaceChildren(); doneList.replaceChildren();
      const finished = rows.filter(row => row.is_done).length;
      todoHeading.textContent = `ToDo (${rows.length - finished})`; doneHeading.textContent = `Done (${finished})`;
      for (const row of rows) {
        const button = el('button'); button.type = 'button';
        button.className = `design-todo-row${row.is_done ? ' is-done' : ''}`;
        button.title = row.is_done ? 'Flytta till ToDo' : 'Markera som klar';
        button.setAttribute('aria-label', `${button.title}: ${row.beskrivning || ''}`);
        if (row.product || row.collection) { const product = el('span', [row.collection, row.product].filter(Boolean).join(' / ')); product.className = 'design-todo-product'; button.append(product); }
        button.append(el('span', row.beskrivning || ''));
        button.onclick = () => toggle(row);
        (row.is_done ? doneList : todoList).append(button);
      }
      if (!todoList.children.length) todoList.append(el('p', 'Inga ToDo.'));
      if (!doneList.children.length) doneList.append(el('p', 'Inga klara ToDo.'));
    }
    async function load() {
      const { data, error } = await supabase.from('planning_view_todos').select('*').eq('view_name', viewName).order('created_at', { ascending: false }).order('id', { ascending: false });
      if (error) throw error;
      rows = data || []; draw();
    }
    async function toggle(row) {
      if (busy) return;
      lock(true); message.textContent = '';
      try {
        const { data, error } = await supabase.from('planning_view_todos').update({ is_done: !row.is_done }).eq('id', row.id).eq('view_name', viewName).select('id');
        if (error) throw error;
        if (!data?.length) throw Error('Raden kunde inte uppdateras.');
        row.is_done = !row.is_done; draw(); onChange?.();
      } catch (error) { message.textContent = 'Kunde inte flytta ToDo: ' + error.message; }
      finally { lock(false); }
    }
    add.onclick = () => { if (busy) return; form.hidden = false; input.focus(); };
    cancel.onclick = () => { form.hidden = true; input.value = ''; add.focus(); };
    input.onkeydown = event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit(); }
    };
    form.onsubmit = async event => {
      event.preventDefault(); if (busy) return;
      const text = input.value.trim(); if (!text) { input.focus(); return; }
      lock(true); message.textContent = '';
      try {
        const { data, error } = await supabase.from('planning_view_todos').insert({ view_name: viewName, scope_type: product ? 'product' : 'view', ...(product ? { collection: collection || null, product } : {}), beskrivning: text, is_done: false, created_by: getCurrentUserInitials() || null }).select('*');
        if (error) throw error;
        if (!data?.length) throw Error('ToDo kunde inte sparas.');
        rows.unshift(...data); input.value = ''; form.hidden = true; draw(); onChange?.();
      } catch (error) { message.textContent = 'Kunde inte spara ToDo: ' + error.message; }
      finally { lock(false); (form.hidden ? add : input).focus(); }
    };
    clear.onclick = async () => {
      if (busy || !confirm(`Ta bort ALLA rader i både ToDo och Done för ${title} permanent?`)) return;
      lock(true); message.textContent = '';
      try {
        const { error } = await supabase.from('planning_view_todos').delete().eq('view_name', viewName);
        if (error) throw error;
        await load(); onChange?.();
      } catch (error) { message.textContent = 'Kunde inte tömma TODO: ' + error.message; }
      finally { lock(false); }
    };
    lock(true);
    try { await load(); } catch (error) { message.textContent = 'Kunde inte hämta TODO: ' + error.message; }
    finally { lock(false); add.focus(); }
  };
}
