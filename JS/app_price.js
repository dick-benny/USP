export function usesManualCost(row) { return ['softass','packaging'].includes(String(row?.kategori||'').trim().toLowerCase().replace(/\s+/g,'')); }
export const PRICE_FIELDS = ['collection_price_prod_cost','collection_price_size','collection_price_sqm','collection_price_landed','collection_price_text','collection_price_channel'];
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
export function priceMetrics(row) {
  const result={rrp:null,b2bNet:null,b2cNet:null,totalCost:null,margin:null,euro:null};
  try {const value=priceNumber(row.collection_price_text);result.rrp=value===null?null:Math.round(value);}catch{}
  if(result.rrp!==null){result.b2bNet=result.rrp*0.4;result.b2cNet=result.rrp*0.7;}
  try {const production=productionCost(row),landed=priceNumber(row.collection_price_landed)??0;if(production!==null&&Number.isFinite(production+landed))result.totalCost=production+landed;}catch{}
  const net=row.collection_price_channel==='B2B'?result.b2bNet:result.b2cNet;
  if(net!==null&&result.totalCost!==null){
    const euro=net-result.totalCost;result.euro=Number.isFinite(euro)?euro:null;
    if(result.totalCost>0){const margin=net/result.totalCost*100-100;result.margin=Number.isFinite(margin)?margin:null;}
  }
  return result;
}
export function priceMargin(row) {return priceMetrics(row).margin;}
export function formatPriceInteger(value) {return value===null?'—':Math.round(value).toLocaleString('sv-SE',{maximumFractionDigits:0});}
export function pricePatch(row,field,value) {
  if(!PRICE_FIELDS.includes(field))throw Error('Fältet kan inte ändras.');
  if(field==='collection_price_channel'){
    if(!['B2B','B2C'].includes(value))throw Error('Välj B2B eller B2C.');
    return {[field]:value};
  }
  const next=field==='collection_price_size'?value:priceNumber(value);
  return {[field]:field==='collection_price_text'?(next===null?'':String(Math.round(next))):next};
}
