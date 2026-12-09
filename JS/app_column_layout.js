// Existing widths, centralized without changing the table layout.
export const PRICE_COLUMN_WIDTHS = Object.freeze({collection:'6%',product_drop:'6%',pre_lansering_namn:'8%',collection_price_category:'7%',__strategy_pricing:'7%',collection_price_size:'6.5%',collection_price_sqm:'6%',collection_price_prod_cost:'6%',collection_price_landed:'6%',collection_price_markup:'6%',collection_price_xtra:'5%',collection_price_text:'7%',__start_order:'5%',collection_price_notes:'4.5%',__actions__:'4%'});
export const PRELAUNCH_COLUMN_WIDTHS = Object.freeze({collection:'110px',product_drop:'80px',__actions__:'44px',__launch_copy_status:'110px',pre_lansering_namn:'calc((100% - 974px) * 0.45)',pre_lansering_anteckningar:'calc((100% - 974px) * 0.55)'});
export function followUpColumnWidths(tableName) {
  const fixedWidth = tableName === 'FOLLOW UP 2' ? 694 : 594;
  return {q_test:'100px',collection:'110px',product_drop:'80px',syfte:'140px',latest_erd_sample:'110px',sample_kontor:'110px',__actions__:'44px',produktide:`calc((100% - ${fixedWidth}px) * 0.4)`,beskrivning:`calc((100% - ${fixedWidth}px) * 0.6)`};
}
