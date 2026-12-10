// Builds runtime views from spec.js. Internal table keys are database contracts.
// This function runs once per application startup, before state/controllers exist.
export function configurePlanningViews({APP_CONFIG, canViewPreDesign, TODO_TABLE}) {
  // Pre Lansering is a linked view of the original row: statuses keep one source of truth.
  APP_CONFIG.tables.UTVECKLING.title = 'Collection Follow Up 1';
  APP_CONFIG.tables['PRE DEV'].title = 'Design';
  const preLaunchFields = ['po_sample_falkoping','po_sample_falkoping_slut_datum','prissattning','prissattning_slut_datum','q_test'];
  const designColumns = APP_CONFIG.tables.UTVECKLING.columns;
  APP_CONFIG.dropdowns.dropdown_assortment_category={options:[],filterEnabled:false,filterOptions:['Alla']};
  APP_CONFIG.dropdowns.dropdown_collection_size={options:[],filterEnabled:false,filterOptions:['Alla']};
  const preLaunchConfig = { id:'pre_lansering', dbTable:'utveckling', title:'Collection Price', linkedDesignView:true, columns:[
    {name:'Collection Price',field:'price_meeting',type:'status',width:'13ch',renderFromField:'price_meeting_slut_datum',dateDisplayMode:'week',statusLabel:' ',hideStatusLabel:true,mods:{align:'center',readonly:false},default:'gray'},
    {name:'Collection Price datum',field:'price_meeting_slut_datum',type:'date',hiddenInTable:true,mods:{align:'center',readonly:false},default:''},
    {...designColumns.find(c=>c.field==='collection')},
    {name:'Namn',field:'pre_lansering_namn',type:'text',key:true,width:'26ch',mods:{align:'left',displayMode:'text',readonly:false}},
    {name:'Anteckningar',field:'pre_lansering_anteckningar',type:'text',width:'24ch',mods:{align:'left',displayMode:'textarea',readonly:false}},
    {name:'Ursprung – Collection Follow Up 1',field:'produktide',type:'text',hiddenInTable:true,width:'24ch',mods:{align:'left',displayMode:'text',readonly:true}},
    {name:'LATEST ERD\nSmall Sample',field:'latest_erd_small_sample',type:'status',width:'13ch',renderFromField:'latest_erd_small_sample_slut_datum',dateDisplayMode:'week',statusLabel:' ',hideStatusLabel:true,mods:{align:'center',readonly:false},default:'gray'},
    {name:'Latest ERD small Sample datum',field:'latest_erd_small_sample_slut_datum',type:'date',hiddenInTable:true,mods:{readonly:false},default:''},
    ...designColumns.filter(c=>preLaunchFields.includes(c.field)).map(c=>({...c})),
    {name:'Lanseringsplan',field:'__launch_copy_status',type:'ui_launch_copy_status',width:'20ch',mods:{readonly:true}} 
  ]};
  const smallSampleErdColumns=preLaunchConfig.columns.filter(c=>['latest_erd_small_sample','latest_erd_small_sample_slut_datum'].includes(c.field));
  preLaunchConfig.columns=preLaunchConfig.columns.filter(c=>!smallSampleErdColumns.includes(c));
  preLaunchConfig.columns.splice(preLaunchConfig.columns.findIndex(c=>c.field==='po_sample_falkoping'),0,...smallSampleErdColumns);
  const priceColumns=preLaunchConfig.columns.filter(c=>['price_meeting','price_meeting_slut_datum'].includes(c.field));
  const notesColumn=preLaunchConfig.columns.find(c=>c.field==='pre_lansering_anteckningar');
  preLaunchConfig.columns=preLaunchConfig.columns.filter(c=>!priceColumns.includes(c)&&c!==notesColumn);
  preLaunchConfig.columns.splice(preLaunchConfig.columns.findIndex(c=>c.field==='pre_lansering_namn')+1,0,...priceColumns);
  preLaunchConfig.columns.splice(preLaunchConfig.columns.findIndex(c=>c.field==='q_test')+1,0,notesColumn);
  APP_CONFIG.tables['LANSERINGSPLAN'].columns.find(c=>c.field==='fullsize').hiddenInTable=true;
  const restoredPreLaunchConfig={...preLaunchConfig,title:'Pre Lansering',columns:preLaunchConfig.columns.map(c=>({...c,mods:{...c.mods}}))};
  restoredPreLaunchConfig.columns.forEach(c=>{if(['price_meeting','price_meeting_slut_datum','q_test'].includes(c.field))c.hiddenInTable=true;});
  const preLaunchStep=(name,field,dateField)=>[
    {name,field,type:'status',renderFromField:dateField,dateDisplayMode:'week',statusLabel:' ',hideStatusLabel:true,mods:{align:'center',readonly:false},default:'gray'},
    {name:name.replace(/\n/g,' ')+' datum',field:dateField,type:'date',hiddenInTable:true,mods:{readonly:false},default:''}
  ];
  const oldPreLaunchColumns=restoredPreLaunchConfig.columns;
  const steps=[
    ...preLaunchStep('Latest ERD\nFotoProv','latest_erd_fotoprov','latest_erd_fotoprov_slut_datum'),
    ...preLaunchStep('Fotoprov\ntill kontor','stort_sample','stort_sample_slut_datum'),
    ...oldPreLaunchColumns.filter(c=>['prissattning','prissattning_slut_datum'].includes(c.field)).map(c=>({...c,name:c.field==='prissattning'?'Shopify Spec':c.name})),
    ...oldPreLaunchColumns.filter(c=>['latest_erd_small_sample','latest_erd_small_sample_slut_datum'].includes(c.field)),
    ...oldPreLaunchColumns.filter(c=>['po_sample_falkoping','po_sample_falkoping_slut_datum'].includes(c.field)).map(c=>({...c,name:c.field==='po_sample_falkoping'?'Small Sample\nFalköping':c.name})),
    ...preLaunchStep('Latest ERD\nLager','latest_erd_lager','latest_erd_lager_slut_datum'),
    ...preLaunchStep('I lager\nFalköping','pre_lansering_lager','pre_lansering_lager_slut_datum')
  ];
  restoredPreLaunchConfig.columns=[...oldPreLaunchColumns.filter(c=>['collection','pre_lansering_namn'].includes(c.field)),...steps,...oldPreLaunchColumns.filter(c=>['pre_lansering_anteckningar','__launch_copy_status'].includes(c.field)),...oldPreLaunchColumns.filter(c=>c.hiddenInTable&&!steps.some(step=>step.field===c.field))];
  preLaunchConfig.columns.find(c=>c.field==='pre_lansering_anteckningar').field='collection_price_notes';
  preLaunchConfig.columns.forEach(column=>{column.hiddenInTable=!['collection','pre_lansering_namn','collection_price_notes'].includes(column.field);if(column.field==='pre_lansering_namn')column.name='Produkt';});
  preLaunchConfig.columns.splice(preLaunchConfig.columns.findIndex(c=>c.field==='pre_lansering_namn')+1,0,
    {name:'Sortiment Strategy',field:'collection_price_category',type:'dropdown_assortment_category',mods:{align:'left',readonly:false},default:''},
    {name:'Strategy Pricing',field:'__strategy_pricing',type:'text',mods:{align:'left',readonly:true}},
    {name:'Storlek',field:'collection_price_size',type:'dropdown_collection_size',width:'24ch',mods:{align:'left',displayMode:'select',readonly:false},default:''},
    {name:'KVM-PRIS',field:'collection_price_sqm',type:'text',mods:{align:'right',readonly:false},default:''},
    {name:'PROD COST',field:'collection_price_prod_cost',type:'text',mods:{align:'right',readonly:true}},
    {name:'Landed Cost',field:'collection_price_landed',type:'text',mods:{align:'right',readonly:false},default:0},
    {name:'Marginal',field:'__price_margin',type:'text',mods:{align:'right',readonly:true}},
    {name:'EURO',field:'__price_euro',type:'text',mods:{align:'right',readonly:true}},
    {name:'Xtra (%)',field:'collection_price_xtra',type:'text',hiddenInTable:true,mods:{align:'right',readonly:true},default:2},
    {name:'RRP',field:'collection_price_text',type:'text',width:'24ch',mods:{align:'left',displayMode:'text',readonly:false},default:''});
  preLaunchConfig.columns.splice(preLaunchConfig.columns.findIndex(c=>c.field==='collection_price_text')+1,0,{name:'Start Order',field:'__start_order',type:'text',mods:{align:'center',readonly:true}});
  for(const config of [preLaunchConfig,restoredPreLaunchConfig,APP_CONFIG.tables.LANSERINGSPLAN]) {
    if(!config.columns.some(column=>column.field==='kategori'))config.columns.push({name:'Kategori',field:'kategori',type:'dropdown_dev_kategori',hiddenInTable:true,mods:{align:'left',readonly:false},default:''});
  }
  const priceNotesIndex=preLaunchConfig.columns.findIndex(column=>column.field==='collection_price_notes');
  preLaunchConfig.columns[priceNotesIndex].hiddenInTable=true;
  preLaunchConfig.columns.splice(priceNotesIndex,0,{name:'Säljkanal',field:'collection_price_channel',type:'text',mods:{align:'center',readonly:true},default:'B2C'});
  preLaunchConfig.columns.forEach(column=>{if(['collection_price_category','__strategy_pricing'].includes(column.field))column.hiddenInTable=true;});
  APP_CONFIG.tables['PRE LANSERING'] = preLaunchConfig;
  APP_CONFIG.tables['FOLLOW UP 2']={...APP_CONFIG.tables.UTVECKLING,id:'collection_follow_up_2',dbTable:'collection_follow_up_2',title:'Collection Follow Up 2',columns:designColumns.filter(c=>!preLaunchFields.includes(c.field)).map(c=>({...c,mods:{...c.mods}}))};
  const followUp2Columns = APP_CONFIG.tables['FOLLOW UP 2'].columns;
  followUp2Columns.splice(followUp2Columns.findIndex(column => column.field === 'sample_kontor') + 1, 0,
    {...designColumns.find(column => column.field === 'q_test'), hiddenInTable: false});
  if(!APP_CONFIG.tables['PRE DEV'].columns.some(c=>c.field==='collection'))APP_CONFIG.tables['PRE DEV'].columns.unshift({...designColumns.find(c=>c.field==='collection'),default:''});
  APP_CONFIG.dropdowns.dropdown_product_drop={options:['','Drop 1','Drop 2'],filterEnabled:true,filterOptions:['Alla','Drop 1','Drop 2']};
  for(const config of [...Object.values(APP_CONFIG.tables),restoredPreLaunchConfig]){
    const index=config.columns?.findIndex(c=>c.field==='collection')??-1;
    if(index>=0&&!config.columns.some(c=>c.field==='product_drop'))config.columns.splice(index+1,0,{name:'Drop',field:'product_drop',type:'dropdown_product_drop',width:'10ch',mods:{align:'left',displayMode:'select',readonly:false},default:''});
  }
  function supplierAfterDrop(config){
    const columns=[...config.columns];const supplierIndex=columns.findIndex(c=>c.name==='Supplier');
    if(supplierIndex<0||!columns.some(c=>c.field==='product_drop'))return config;
    const [supplier]=columns.splice(supplierIndex,1);columns.splice(columns.findIndex(c=>c.field==='product_drop')+1,0,supplier);
    return {...config,columns};
  }
  for(const name of ['UTVECKLING','FOLLOW UP 2'])APP_CONFIG.tables[name]=supplierAfterDrop(APP_CONFIG.tables[name]);
  for(const name of ['UTVECKLING','FOLLOW UP 2']){
    for(const column of APP_CONFIG.tables[name].columns){
      if(['latest_erd_fotoprov','latest_erd_fotoprov_slut_datum','stort_sample','stort_sample_slut_datum'].includes(column.field))column.hiddenInTable=true;
    }
  }
  let tableEntries = Object.entries(APP_CONFIG.tables).filter(([tableName]) => (
    tableName !== 'PRE DEV' || canViewPreDesign()
  ));
  const preLaunchEntry = tableEntries.splice(tableEntries.findIndex(([name])=>name==='PRE LANSERING'),1)[0];
  tableEntries.splice(tableEntries.findIndex(([name])=>name==='UTVECKLING')+1,0,preLaunchEntry);
  const followUp2Entry=tableEntries.splice(tableEntries.findIndex(([name])=>name==='FOLLOW UP 2'),1)[0];
  tableEntries.splice(tableEntries.findIndex(([name])=>name==='UTVECKLING')+1,0,followUp2Entry);
  const marketingPlanIndex = tableEntries.findIndex(([tableName]) => tableName === 'MARKNADSPLAN');
  const marketingPlanEntry = marketingPlanIndex >= 0 ? tableEntries.splice(marketingPlanIndex, 1)[0] : null;

  const digProdIndex = tableEntries.findIndex(([tableName]) => tableName === 'DIG PROD');
  const digProdEntry = digProdIndex >= 0 ? tableEntries.splice(digProdIndex, 1)[0] : null;
  const projektIndex = tableEntries.findIndex(([tableName]) => tableName === 'PROJEKT');
  const projektEntry = projektIndex >= 0 ? tableEntries.splice(projektIndex, 1)[0] : null;

  const insertIndex = tableEntries.findIndex(
    ([tableName]) => tableName === 'SÄLJINTRO'
  );

  const orderedEntries = [
    ...(digProdEntry ? [digProdEntry] : []),
    ...(projektEntry ? [projektEntry] : []),
  ];

  if (insertIndex >= 0) {
    tableEntries.splice(insertIndex + 1, 0, ...orderedEntries);
  } else {
    tableEntries.push(...orderedEntries);
  }

  if (marketingPlanEntry) {
    const launchIndex = tableEntries.findIndex(([tableName]) => tableName === 'LANSERINGSPLAN');
    if (launchIndex >= 0) tableEntries.splice(launchIndex + 1, 0, marketingPlanEntry);
    else tableEntries.push(marketingPlanEntry);
  }

  // v332: standalone Meetings view immediately after TODO.
  const meetingsConfig = { title: 'Meetings', navTitle: 'MEETINGS', customView: true, columns: [] };
  APP_CONFIG.tables.MEETINGS = meetingsConfig;
  tableEntries = tableEntries.filter(([name]) => name !== 'MEETINGS');
  const todoNavIndex = tableEntries.findIndex(([name]) => name === TODO_TABLE);
  tableEntries.splice(todoNavIndex >= 0 ? todoNavIndex + 1 : tableEntries.length, 0, ['MEETINGS', meetingsConfig]);

  const scheduleConfig = { title: 'Schema', navTitle: 'SCHEMA', customView: true, columns: [] };
  APP_CONFIG.tables.SCHEMA = scheduleConfig;
  const scheduleIndex = tableEntries.findIndex(([name]) => name === 'MEETINGS');
  tableEntries.splice(scheduleIndex + 1, 0, ['SCHEMA', scheduleConfig]);
  const reportsConfig = { title: 'Rapporter', navTitle: 'RAPPORTER', customView: true, columns: [] };
  APP_CONFIG.tables.RAPPORTER = reportsConfig;
  tableEntries.push(['RAPPORTER', reportsConfig]);
  const strategyConfig = { title: 'Sortiment Strategy', customView: true, columns: [] };
  APP_CONFIG.tables['SORTIMENT STRATEGY'] = strategyConfig;
  const strategyAfter = tableEntries.findIndex(([name]) => name === 'PRE DEV');
  const strategyFallback = tableEntries.findIndex(([name]) => name === 'COLLECTION PLAN');
  tableEntries.splice((strategyAfter >= 0 ? strategyAfter : strategyFallback) + 1, 0, ['SORTIMENT STRATEGY', strategyConfig]);


  return {tableEntries, preLaunchConfig, restoredPreLaunchConfig, preLaunchFields, supplierAfterDrop};
}
