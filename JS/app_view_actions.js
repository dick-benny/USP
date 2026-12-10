// Presentation/controller extraction. Existing callbacks and state transitions are preserved.
export function createViewActions({
  state,
  openNewPriceProduct,
  TODO_TABLE,
  LOCAL_TODO_TABLES,
  LANSERINGSPLAN_TIME_RULES_ENABLED,
  createHeaderActionButton,
  openFloatingActionMenu,
  openLanseringsplanNewRowModal,
  openLaunchTodos,
  openArchivePanel,
  printActiveView,
  createSaljintroNewRowCategorySelect,
  openDesignNewRowModal,
  createInlineNewRow,
  getDefaultValue,
  isOwnerEnabledTable,
  getCurrentUserInitials,
  normalizeRow,
  render,
  openLocalTodoPanel,
  refreshLocalTodoButtonCount,
  openLanseringsplanTimeRulesModal,
  openSalesIntroExcelPlan,
  isMoodEnabledTable,
  createMoodToolbarButton
}) {
  function createTopActions(tableName, tableConfig) {
    const compactProductActions = ['UTVECKLING', 'FOLLOW UP 2'].includes(tableName) || (tableName === 'PRE DEV' && state.collectionVisionSelected);
    const wrap = document.createElement('div');
    wrap.className = 'view-actions';
    if(tableName==='PRE LANSERING'&&!state.preLaunchSelected){wrap.append(createHeaderActionButton('Ny Produkt',openNewPriceProduct));return wrap;}
    if(tableName==='PRE LANSERING'){const hint=document.createElement('span');hint.className='side-panel__text';hint.textContent='Lägg till via Flytta till Collection Price i Collection Follow Up 2.';wrap.append(hint);return wrap;}

    if (tableName === 'LANSERINGSPLAN') {
      const actionButton=createHeaderActionButton('ÅTGÄRD',()=>openFloatingActionMenu(actionButton,[
        {label:'Ny Produkt',action:()=>openLanseringsplanNewRowModal(tableName,tableConfig)},
        {label:'TODO',action:()=>openLaunchTodos()},
        {label:'Arkiv',action:()=>openArchivePanel()},
        {label:'Print',action:()=>printActiveView(tableName)}
      ]));
      wrap.append(actionButton);return wrap;
    }
    const designCategorySelect = null;
    const saljintroCategorySelect = tableName === 'SÄLJINTRO'
      ? createSaljintroNewRowCategorySelect()
      : null;
    const digProdCategorySelect = null;

    if (designCategorySelect) {
      wrap.appendChild(designCategorySelect);
    }

    if (saljintroCategorySelect) {
      wrap.appendChild(saljintroCategorySelect);
    }

    if (digProdCategorySelect) {
      wrap.appendChild(digProdCategorySelect);
    }

    if (tableName === 'DIG PROD') {
      if (tableName !== 'RUTINER' && !compactProductActions) {
        wrap.appendChild(createHeaderActionButton('Arkiv', openArchivePanel));
      }

      if (tableName !== 'CDMP' && !compactProductActions) {
      wrap.appendChild(createHeaderActionButton('Print', () => printActiveView(tableName)));
    }

      return wrap;
    }

    const newButton = document.createElement('button');
    newButton.type = 'button';
    newButton.className = 'secondary-button';
    newButton.textContent = compactProductActions ? 'Ny Produkt' : '+ Ny rad';

    newButton.addEventListener('click', async () => {
        if (tableName === 'UTVECKLING') {
          openDesignNewRowModal(tableName, tableConfig);
          return;
        }

        if (tableName === 'SÄLJINTRO') {
          const kategori = String(saljintroCategorySelect?.value || '').trim();
          if (!kategori) {
            alert('Välj kategori innan ny Säljintro-rad skapas.');
            saljintroCategorySelect?.focus();
            return;
          }
          await createInlineNewRow(tableName, tableConfig, { kategori });
          if (saljintroCategorySelect) saljintroCategorySelect.value = '';
          return;
        }

        if (tableName === 'LANSERINGSPLAN') {
          openLanseringsplanNewRowModal(tableName, tableConfig);
          return;
        }

        if (tableName === 'DIG PROD') {
          const kategori = String(digProdCategorySelect?.value || '').trim();
          if (!kategori) {
            alert('Välj kategori innan ny DIG PROD-rad skapas.');
            digProdCategorySelect?.focus();
            return;
          }
          await createInlineNewRow(tableName, tableConfig, { kategori });
          if (digProdCategorySelect) digProdCategorySelect.value = '';
          return;
        }

        if (tableName === 'PRE DEV') {
          await createInlineNewRow(tableName, tableConfig);
          return;
        }

        if (tableName === 'MARKNAD' || tableName === 'SÄLJ' || tableName === 'INKÖP') {
          await createInlineNewRow(tableName, tableConfig);
          return;
        }

        const draft = {};
        tableConfig.columns.forEach((column) => {
          if (column.field === 'id') return;
          draft[column.field] = getDefaultValue(tableName, column);
        });

        if (isOwnerEnabledTable(tableName)) {
          draft.owner_initials = getCurrentUserInitials();
        }

        if (tableName === 'MARKNAD' || tableName === 'SÄLJ' || tableName === 'INKÖP') {
          draft.klart_datum = new Date().toISOString().slice(0, 10);
        }

        draft.is_done = false;

        state.newRowDraft = {
          tableName,
          data: normalizeRow(tableName, tableConfig, draft),
        };
        state.linksPanelOpen = false;
        state.detailRowId = null;
        state.editingCell = null;
        state.archivePanelOpen = false;
        state.notesPanelOpen = false;
        state.notesRowId = null;
        state.rowTodoPanelOpen = false;
        state.rowTodoRowId = null;
        render();
      });

    wrap.appendChild(newButton);

    if (LOCAL_TODO_TABLES.has(tableName)) {
      const localTodoButton = createHeaderActionButton('TODO', () => { void (tableName === 'LANSERINGSPLAN' ? openLaunchTodos() : openLocalTodoPanel(tableName)); });
      wrap.appendChild(localTodoButton);
      refreshLocalTodoButtonCount(tableName, localTodoButton);
    }

    if (tableName === 'LANSERINGSPLAN' && LANSERINGSPLAN_TIME_RULES_ENABLED) {
      const timeRulesButton = document.createElement('button');
      timeRulesButton.type = 'button';
      timeRulesButton.className = 'secondary-button';
      timeRulesButton.textContent = 'Tidsregler';
      timeRulesButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        void openLanseringsplanTimeRulesModal();
      });
      wrap.appendChild(timeRulesButton);
    }

    if (tableName !== 'RUTINER' && !compactProductActions) {
      wrap.appendChild(createHeaderActionButton('Arkiv', openArchivePanel));
    }

    if (tableName === TODO_TABLE) {
      wrap.appendChild(createHeaderActionButton('Mina Todo', () => {
        state.todoMineOnly = !state.todoMineOnly;
        render();
      }, {
        className: `secondary-button${state.todoMineOnly ? ' is-active' : ''}`,
        title: 'Visa mina ansvariga och privata todo',
      }));
    }
    if (tableName === 'SÄLJINTRO') {
      wrap.appendChild(createHeaderActionButton('Excel-plan', openSalesIntroExcelPlan));
    }

    if (tableName !== 'CDMP' && !compactProductActions) {
      wrap.appendChild(createHeaderActionButton('Print', () => printActiveView(tableName)));
    }

    if (tableName !== 'UTVECKLING' && isMoodEnabledTable(tableName)) {
      wrap.appendChild(createMoodToolbarButton(tableName));
    }

    return wrap;
  }


  return createTopActions;
}
