export function usesManualCost(row) { return ['softass','packaging'].includes(String(row?.kategori||'').trim().toLowerCase()); }
export const PRICE_FIELDS = ['collection_price_xtra','collection_price_prod_cost','collection_price_size','collection_price_sqm','collection_price_landed','collection_price_markup','collection_price_text'];
export function priceNumber(value, signed = false) {
  const text = String(value ?? '').trim().replace(/\s/g,'').replace(/%$/, '').replace(',', '.');
  if (!text) return null;
  if (!(signed ? /^-?\d+(?:\.\d+)?$/ : /^\d+(?:\.\d+)?$/).test(text)) throw Error('Ange ett positivt tal, exempelvis 100 eller 100,50.');
  const number = Number(text);
  if (!Number.isFinite(number)) throw Error('Talet är för stort.');
  return number;
}
export function priceArea(size) {
  const match = String(size || '').match(/^\s*(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(?:cm)?\s*$/i);
  return match ? Number(match[1].replace(',','.')) * Number(match[2].replace(',','.')) / 10000 : null;
}
export function productionCost(row) {
  if(usesManualCost(row)){try{return priceNumber(row.collection_price_prod_cost);}catch{return null;}}
  const area = priceArea(row.collection_price_size);
  try { const sqm = priceNumber(row.collection_price_sqm); const value = area && sqm !== null ? area * sqm : null; return Number.isFinite(value) ? value : null; } catch { return null; }
}
export function pricePatch(row, field, value) {
  let next = field === 'collection_price_size' ? value : priceNumber(value, field === 'collection_price_markup');
  if(field==='collection_price_xtra'&&next===null)next=2;
  if (field === 'collection_price_markup' && next !== null && next < -200) throw Error('MARKUP får inte vara lägre än -200 %.');
  const patch = {[field]: field === 'collection_price_text' ? (next === null ? '' : String(next)) : next};
  const updated = {...row, ...patch};
  const area = priceArea(updated.collection_price_size);
  const read = key => { try { return priceNumber(updated[key], key === 'collection_price_markup'); } catch { return null; } };
  const sqm = read('collection_price_sqm'), markup = read('collection_price_markup'), rrp = read('collection_price_text');
  const landed = read('collection_price_landed') ?? 0;
  const production = productionCost(updated);
  const cost = production === null ? null : production + landed;
  const xtra = read('collection_price_xtra') ?? 2;
  const extraFactor = 1 + xtra / 100;
  const round = number => { if (!Number.isFinite(number)) throw Error('Beräkningen ger ett för stort tal.'); return Math.round(number * 100) / 100; };
  if (field === 'collection_price_text') {
    if (rrp !== null && cost > 0) patch.collection_price_markup = round((rrp / (cost * extraFactor) - 2) * 100);
  } else if (cost !== null && markup !== null) {
    patch.collection_price_text = String(round(cost * (2 + markup / 100) * extraFactor));
  } else if (cost > 0 && rrp !== null && field !== 'collection_price_markup') {
    patch.collection_price_markup = round((rrp / (cost * extraFactor) - 2) * 100);
  }
  return patch;
}
