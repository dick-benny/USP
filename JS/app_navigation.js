import { NAV_LABELS } from './app_view_labels.js?v=453';
// Presentation/controller extraction. Existing callbacks and state transitions are preserved.
export function createNavigation({
  nav,
  tableEntries,
  TODO_TABLE,
  restoredPreLaunchConfig,
  state,
  getTableDisplayName,
  loadUnreadCountsForTable,
  render
}) {
  function createNav() {
    nav.innerHTML = '';

    tableEntries
      .filter(([tableName]) => !['RUTINER', 'STATISTICS', 'SÄLJINTRO', 'DIG PROD', TODO_TABLE, 'MEETINGS', 'RAPPORTER'].includes(tableName))
      .flatMap(entry=>entry[0]==='PRE DEV'?[entry,['COLLECTION VISION',{...entry[1],title:'Collection Vision'}]]:entry[0]==='PRE LANSERING'?[entry,['PRE LAUNCH VIEW',restoredPreLaunchConfig]]:[entry])
      .forEach(([tableName, tableConfig]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'table-nav__link';
      const navLabel = getTableDisplayName(tableName, tableConfig);

      button.textContent = NAV_LABELS[tableName] || (/marknads.?plan/i.test(navLabel) ? 'Marknads-\nplan' : navLabel);
      button.setAttribute('aria-label', navLabel);

      const selectedNav=state.activeTableName==='PRE DEV'&&state.collectionVisionSelected?'COLLECTION VISION':state.activeTableName==='PRE LANSERING'&&state.preLaunchSelected?'PRE LAUNCH VIEW':state.activeTableName;
      if (tableName === selectedNav) {
        button.classList.add('is-active');
      }

      button.addEventListener('click', () => {
        state.collectionVisionSelected=tableName==='COLLECTION VISION';
        state.preLaunchSelected=tableName==='PRE LAUNCH VIEW';
        state.activeTableName = state.collectionVisionSelected?'PRE DEV':state.preLaunchSelected?'PRE LANSERING':tableName;
        state.editingCell = null;
        state.savingCell = null;
        state.detailRowId = null;
        state.archivePanelOpen = false;
        state.notesPanelOpen = false;
        state.notesRowId = null;
        state.linksPanelOpen = false;
        state.rowTodoPanelOpen = false;
        state.rowTodoRowId = null;
        state.settingsPanelOpen = false;
        state.columnChecklistPanelOpen = false;
        state.columnChecklistActive = null;

        if (tableName !== 'MEETINGS') void loadUnreadCountsForTable(state.activeTableName);
        render();
      });

      nav.appendChild(button);
    });
  }


  return createNav;
}
