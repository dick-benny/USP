// UI orchestration only. Atomic moves and duplicate checks remain in existing SQL RPCs.
export function createProductTransfers({ supabase, reloadTables, render }) {
  const movingRows = new Set();
  const copyingSizes = new Set();

  async function moveProductRow(row, from) {
    const key = `${from}:${row.id}`;
    if (movingRows.has(key)) return;

    const toPrice = from === 'FOLLOW UP 2';
    const destination = toPrice ? 'Collection Price' : 'Collection Follow Up 2';
    const currentName = toPrice
      ? (row.pre_lansering_namn || row.produktide || '')
      : (row.produktide || '');
    let name = window.prompt('Namn i ' + destination, currentName);
    if (name === null) return;
    name = name.trim();
    if (!name) {
      alert('Ange ett namn.');
      return;
    }

    movingRows.add(key);
    try {
      const result = await supabase.rpc('planning_move_collection_step', {
        p_source: from,
        p_id: String(row.id),
        p_name: name,
      });
      if (result.error) throw result.error;
      await reloadTables(['UTVECKLING', 'FOLLOW UP 2']);
      render();
    } catch (error) {
      alert(error.code === 'P2001' ? error.message : 'Kunde inte flytta raden: ' + error.message);
    } finally {
      movingRows.delete(key);
    }
  }

  async function createPriceSize(row) {
    if (copyingSizes.has(row.id)) return;
    copyingSizes.add(row.id);
    try {
      const result = await supabase.rpc('planning_copy_price_size', { p_id: String(row.id) });
      if (result.error) throw result.error;
      await reloadTables(['UTVECKLING']);
      render();
    } catch (error) {
      alert('Kunde inte skapa ny storlek: ' + error.message);
    } finally {
      copyingSizes.delete(row.id);
    }
  }

  return { moveProductRow, createPriceSize };
}
