import { PRICE_COLUMN_WIDTHS, PRELAUNCH_COLUMN_WIDTHS, followUpColumnWidths } from './app_column_layout.js?v=458';
function fitTableHeadingLabels(table){
  if(!table.isConnected)return;
  table.querySelectorAll('.column-header__label').forEach(label=>{
    label.style.fontSize='';
    const initial=parseFloat(getComputedStyle(label).fontSize)||12;
    for(let size=initial;size>=6;size-=0.5){
      label.style.fontSize=size+'px';
      const line=parseFloat(getComputedStyle(label).lineHeight)||size*1.2;
      if(label.getBoundingClientRect().height<=line*2+1&&label.scrollWidth<=label.clientWidth+1)break;
    }
  });
}
export function createRenderController(deps) {
  let headingObserver=null;
  const {
    app,
    settingsButton,
    state,
    TODO_TABLE,
    getActiveConfig,
    openSettingsMenu,
    ensureLinksButton,
    createNav,
    getCurrentDraftRow,
    getCurrentDetailRow,
    createSettingsPanel,
    createLinksPanel,
    createArchivePanel,
    createRowTodoPanel,
    createNotesPanel,
    createColumnChecklistPanel,
    createCdmpProvmattorPanel,
    createDigprodPlanPanel,
    createDetailPanel,
    getFilteredRows,
    getVisibleColumns,
    createTopActions,
    createLaunchDates,
    createMeetingDate,
    createPriceStrategySummary,
    createFilterBar,
    createCustomView,
    enhanceSortableHeaders,
    getAlignment,
    isStatusColumn,
    isOpenColumn,
    isNotesColumn,
    isTodoColumn,
    createDocumentBadge,
    createChecklistBadge,
    isVirtualModalTodoRow,
    createOpenButton,
    createNotesButton,
    createTodoButton,
    getCellKey,
    isEditableTextColumn,
    isEditableDropdownColumn,
    createEditableTextControl,
    createEditableDropdownControl,
    createStaticCellContent,
    openLaunchCommentModal,
    toggleStatusCell,
    saveStatusDateCell,
    saveDateCell,
    toggleTodoDone,
    startEditing,
  } = deps;

  function getISOWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  function formatDateSv(date) {
    const months = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    return `${date.getDate()} ${months[date.getMonth()]}`;
  }

  function getCurrentWeekSubtitle() {
    const now = new Date();
    return `V${String(getISOWeekNumber(now)).padStart(2, '0')} - ${formatDateSv(now)}`;
  }

  function isCustomViewConfig(tableConfig) {
    return !!tableConfig?.customView;
  }

  function shouldEnhanceSortableHeaders(tableName, tableConfig, renderedCustomView) {
    return !renderedCustomView && tableName !== 'PROJEKT' && !isCustomViewConfig(tableConfig);
  }

  let activeStatusWeekDatePicker = null;

  function closeStatusWeekDatePicker() {
    if (!activeStatusWeekDatePicker) return;
    const { panel, outsideHandler, keyHandler } = activeStatusWeekDatePicker;
    document.removeEventListener('pointerdown', outsideHandler, true);
    document.removeEventListener('keydown', keyHandler, true);
    if (panel?.parentNode) panel.parentNode.removeChild(panel);
    activeStatusWeekDatePicker = null;
  }

  function parseDateInputValue(value) {
    const match = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const date = new Date(year, month, day);
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
    return date;
  }

  function formatDateInputValue(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function datesAreSameDay(a, b) {
    return !!a && !!b
      && a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  function getMonthLabel(date) {
    const months = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  }

  function getCalendarStartDate(monthDate) {
    const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const mondayIndex = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - mondayIndex);
    return start;
  }

  function positionStatusWeekDatePicker(panel, anchor) {
    const rect = anchor.getBoundingClientRect();
    panel.style.left = '0px';
    panel.style.top = '0px';
    panel.style.visibility = 'hidden';
    document.body.appendChild(panel);

    const panelRect = panel.getBoundingClientRect();
    const viewportGap = 10;
    const left = Math.min(
      Math.max(viewportGap, rect.left),
      Math.max(viewportGap, window.innerWidth - panelRect.width - viewportGap)
    );
    const below = rect.bottom + 8;
    const above = rect.top - panelRect.height - 8;
    const top = below + panelRect.height <= window.innerHeight - viewportGap
      ? below
      : Math.max(viewportGap, above);

    panel.style.left = `${Math.round(left + window.scrollX)}px`;
    panel.style.top = `${Math.round(top + window.scrollY)}px`;
    panel.style.visibility = '';
  }

  function openStatusWeekDatePicker({ anchor, currentValue, tableConfig, row, column, dateField, saveDate }) {
    const saveDateFn = typeof saveDate === 'function' ? saveDate : saveStatusDateCell;
    if (!anchor || !dateField || typeof saveDateFn !== 'function') return;

    closeStatusWeekDatePicker();

    const selectedDate = parseDateInputValue(currentValue);
    const today = new Date();
    const initialDate = selectedDate || today;
    let visibleMonth = new Date(initialDate.getFullYear(), initialDate.getMonth(), 1);

    const panel = document.createElement('div');
    panel.className = 'status-week-datepicker';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Välj datum');

    const renderCalendar = () => {
      panel.innerHTML = '';

      const header = document.createElement('div');
      header.className = 'status-week-datepicker__header';

      const prevButton = document.createElement('button');
      prevButton.type = 'button';
      prevButton.className = 'status-week-datepicker__nav';
      prevButton.textContent = '‹';
      prevButton.setAttribute('aria-label', 'Föregående månad');
      prevButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
        renderCalendar();
      });

      const title = document.createElement('div');
      title.className = 'status-week-datepicker__title';
      title.textContent = getMonthLabel(visibleMonth);

      const nextButton = document.createElement('button');
      nextButton.type = 'button';
      nextButton.className = 'status-week-datepicker__nav';
      nextButton.textContent = '›';
      nextButton.setAttribute('aria-label', 'Nästa månad');
      nextButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
        renderCalendar();
      });

      header.appendChild(prevButton);
      header.appendChild(title);
      header.appendChild(nextButton);
      panel.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'status-week-datepicker__grid';

      const headings = ['V', 'M', 'T', 'O', 'T', 'F', 'L', 'S'];
      headings.forEach((heading, index) => {
        const cell = document.createElement('div');
        cell.className = index === 0
          ? 'status-week-datepicker__weekday status-week-datepicker__week-heading'
          : 'status-week-datepicker__weekday';
        cell.textContent = heading;
        grid.appendChild(cell);
      });

      const startDate = getCalendarStartDate(visibleMonth);
      for (let week = 0; week < 6; week += 1) {
        const weekStart = new Date(startDate);
        weekStart.setDate(startDate.getDate() + week * 7);

        const weekCell = document.createElement('div');
        weekCell.className = 'status-week-datepicker__week-number';
        weekCell.textContent = String(getISOWeekNumber(weekStart)).padStart(2, '0');
        grid.appendChild(weekCell);

        for (let day = 0; day < 7; day += 1) {
          const cellDate = new Date(weekStart);
          cellDate.setDate(weekStart.getDate() + day);
          const dateValue = formatDateInputValue(cellDate);

          const dayButton = document.createElement('button');
          dayButton.type = 'button';
          dayButton.className = 'status-week-datepicker__day';
          if (cellDate.getMonth() !== visibleMonth.getMonth()) dayButton.classList.add('is-outside-month');
          if (datesAreSameDay(cellDate, today)) dayButton.classList.add('is-today');
          if (datesAreSameDay(cellDate, selectedDate)) dayButton.classList.add('is-selected');
          dayButton.textContent = String(cellDate.getDate());
          dayButton.setAttribute('aria-label', dateValue);
          dayButton.addEventListener('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            closeStatusWeekDatePicker();
            await saveDateFn(tableConfig, row, column, dateValue, dateField);
          });
          grid.appendChild(dayButton);
        }
      }

      panel.appendChild(grid);

      const footer = document.createElement('div');
      footer.className = 'status-week-datepicker__footer';

      const clearButton = document.createElement('button');
      clearButton.type = 'button';
      clearButton.className = 'status-week-datepicker__footer-button';
      clearButton.textContent = 'Rensa';
      clearButton.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        closeStatusWeekDatePicker();
        await saveDateFn(tableConfig, row, column, '', dateField);
      });

      const todayButton = document.createElement('button');
      todayButton.type = 'button';
      todayButton.className = 'status-week-datepicker__footer-button';
      todayButton.textContent = 'Idag';
      todayButton.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        closeStatusWeekDatePicker();
        await saveDateFn(tableConfig, row, column, formatDateInputValue(new Date()), dateField);
      });

      footer.appendChild(clearButton);
      footer.appendChild(todayButton);
      panel.appendChild(footer);
    };

    renderCalendar();

    const outsideHandler = (event) => {
      if (panel.contains(event.target) || anchor.contains(event.target)) return;
      closeStatusWeekDatePicker();
    };

    const keyHandler = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeStatusWeekDatePicker();
      }
    };

    activeStatusWeekDatePicker = { panel, outsideHandler, keyHandler };
    positionStatusWeekDatePicker(panel, anchor);
    document.addEventListener('pointerdown', outsideHandler, true);
    document.addEventListener('keydown', keyHandler, true);
  }

  function createCustomViewFallback(tableName, tableConfig) {
    const shell = document.createElement('section');
    shell.className = 'view-card';

    const header = document.createElement('div');
    header.className = 'view-card__header';
    if(tableName==='LANSERINGSPLAN')header.classList.add('launch-plan-header');

    const titleBlock = document.createElement('div');
    titleBlock.className = 'view-card__title-block';

    const title = document.createElement('h1');
    title.className = 'view-card__title';
    title.textContent = tableConfig?.title || tableName;

    const subtitle = document.createElement('p');
    subtitle.className = 'view-card__subtitle';
    subtitle.textContent = getCurrentWeekSubtitle();

    const meetingHeading=['Collection Vision','Collection Follow Up 1','Collection Follow Up 2','Collection Price'].includes(tableConfig.title);
    if(tableName==='LANSERINGSPLAN'||meetingHeading)titleBlock.classList.add('launch-title-block');
    titleBlock.appendChild(title);
    if(tableConfig.title==='Collection Price'&&typeof createPriceStrategySummary==='function'){
      header.classList.add('collection-price-header');
      titleBlock.appendChild(createPriceStrategySummary());
    }
    if(meetingHeading && typeof createMeetingDate==='function'){const date=createMeetingDate(tableName,state.filtersByTable?.[tableName]?.collection);if(date)titleBlock.appendChild(date);}
    if(tableName==='LANSERINGSPLAN' && typeof createLaunchDates==='function') {
      const dates=createLaunchDates(state.filtersByTable?.[tableName]?.collection,state.filtersByTable?.[tableName]?.product_drop);
      if(dates)titleBlock.appendChild(dates);
    }
    if(tableName!=='LANSERINGSPLAN'&&!meetingHeading)titleBlock.appendChild(subtitle);
    header.appendChild(titleBlock);

    const body = document.createElement('div');
    body.className = 'empty-state';
    body.textContent = 'Specialvyn kunde inte laddas.';

    shell.appendChild(header);
    shell.appendChild(body);
    return shell;
  }

  function createPlaceholderView(tableName, tableConfig) {
    const shell = document.createElement('section');
    shell.className = 'view-card';

    const header = document.createElement('div');
    header.className = 'view-card__header';
    if(tableName==='LANSERINGSPLAN')header.classList.add('launch-plan-header');

    const titleBlock = document.createElement('div');
    titleBlock.className = 'view-card__title-block';

    const title = document.createElement('h1');
    title.className = 'view-card__title';
    title.textContent = tableConfig.title || tableName;

    const subtitle = document.createElement('p');
    subtitle.className = 'view-card__subtitle';
    subtitle.textContent = getCurrentWeekSubtitle();

    titleBlock.appendChild(title);
    if(tableConfig.title==='Collection Price'&&typeof createPriceStrategySummary==='function'){
      header.classList.add('collection-price-header');
      titleBlock.appendChild(createPriceStrategySummary());
    }
    if(tableName!=='LANSERINGSPLAN')titleBlock.appendChild(subtitle);
    header.appendChild(titleBlock);

    const body = document.createElement('div');
    body.className = 'empty-state';
    body.textContent = 'To Be Continued';

    shell.appendChild(header);
    shell.appendChild(body);
    return shell;
  }

  function createTable(tableName, tableConfig) {
    const rows = getFilteredRows(tableName, tableConfig);
    const visibleColumns = getVisibleColumns(tableConfig);

    const shell = document.createElement('section');
    shell.className = 'view-card';

    const header = document.createElement('div');
    header.className = 'view-card__header';
    if(tableName==='LANSERINGSPLAN')header.classList.add('launch-plan-header');

    const titleBlock = document.createElement('div');
    titleBlock.className = 'view-card__title-block';

    const title = document.createElement('h1');
    title.className = 'view-card__title';
    title.textContent = tableConfig.title;

    const subtitle = document.createElement('p');
    subtitle.className = 'view-card__subtitle';
    subtitle.textContent = getCurrentWeekSubtitle();

    const meetingHeading=['Collection Vision','Collection Follow Up 1','Collection Follow Up 2','Collection Price'].includes(tableConfig.title);
    if(tableName==='LANSERINGSPLAN'||meetingHeading)titleBlock.classList.add('launch-title-block');
    titleBlock.appendChild(title);
    if(tableConfig.title==='Collection Price'&&typeof createPriceStrategySummary==='function'){
      header.classList.add('collection-price-header');
      titleBlock.appendChild(createPriceStrategySummary());
    }
    if(meetingHeading && typeof createMeetingDate==='function'){const date=createMeetingDate(tableName,state.filtersByTable?.[tableName]?.collection);if(date)titleBlock.appendChild(date);}
    if(tableName==='LANSERINGSPLAN' && typeof createLaunchDates==='function') {
      const dates=createLaunchDates(state.filtersByTable?.[tableName]?.collection,state.filtersByTable?.[tableName]?.product_drop);
      if(dates)titleBlock.appendChild(dates);
    }
    if(tableName!=='LANSERINGSPLAN'&&!meetingHeading)titleBlock.appendChild(subtitle);
    header.appendChild(titleBlock);
    header.appendChild(createTopActions(tableName, tableConfig));

    const tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';

    const table = document.createElement('table');
    table.className = 'data-table';
    const isFollowUp=tableName==='UTVECKLING'||tableName==='FOLLOW UP 2';
    if(isFollowUp)table.classList.add('data-table--follow-up');
    const isPreLaunch=tableName==='PRE LANSERING'&&tableConfig.title==='Pre Lansering';
    if(isPreLaunch)table.classList.add('data-table--pre-launch');
    const isCollectionPrice=tableName==='PRE LANSERING'&&tableConfig.title==='Collection Price';
    if(isCollectionPrice)table.classList.add('data-table--collection-price');
    if(tableName==='PRE DEV')table.classList.add('data-table--prevision');
    if (tableName === 'FOLLOW UP 2' || tableName === 'UTVECKLING' || tableName === 'PRE LANSERING') table.classList.add('data-table--design-fit');
    if (tableName === 'LANSERINGSPLAN') {
      table.classList.add('data-table--launch-fit');
      tableWrap.classList.add('table-wrap--launch-fit');
    }
    const launchWeight = column => column.field === 'product_drop' ? 0 : column.field === 'collection' ? 0
      : column.field === 'produkt' ? 15 : column.field === 'kommentar' ? 17
      : isOpenColumn(column) || isNotesColumn(column) || isTodoColumn(column) ? 5 : 7;
    const launchTotalWeight = visibleColumns.reduce((total, column) => total + launchWeight(column), 0);

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');

    visibleColumns.forEach((column) => {
      const th = document.createElement('th');
      if (column.width) th.style.width = column.width;
      if(tableName==='PRE DEV' && column.field==='__actions__'){th.style.width='44px';th.classList.add('design-actions');th.title='Åtgärder';th.setAttribute('aria-label','Åtgärder');}
      if (tableName === 'FOLLOW UP 2' || tableName === 'UTVECKLING' || tableName === 'PRE LANSERING') {
        const widths = { product_drop: 85, collection: 130, produktide: 160, pre_lansering_namn: 200, pre_lansering_anteckningar: 170, syfte: 120, __actions__: 44 };
        th.style.width = column.field === 'beskrivning' ? '170px' : `${widths[column.field] || 100}px`;
        if (column.field === '__actions__') {
          th.classList.add('design-actions');
          th.title = 'Åtgärder';
          th.setAttribute('aria-label', 'Åtgärder');
        }
      }
      if (tableName === 'LANSERINGSPLAN') {
        th.style.width = `calc((100% - 190px) * ${launchWeight(column) / launchTotalWeight})`;
      }
      if(column.field==='collection'||column.field==='product_drop'){
        th.style.width=column.field==='collection'?'110px':'80px';th.classList.add('compact-collection-drop');
      }
      if(tableName!=='LANSERINGSPLAN'&&['utv_ide','produktide','pre_lansering_namn'].includes(column.field))th.style.width='auto';
      if(isCollectionPrice && PRICE_COLUMN_WIDTHS[column.field])th.style.width=PRICE_COLUMN_WIDTHS[column.field];
      if(isFollowUp){
        const widths=followUpColumnWidths(tableName);
        if(widths[column.field])th.style.width=widths[column.field];
      }
      if(isPreLaunch){
        if(column.type==='status')th.style.width='90px';
        if(PRELAUNCH_COLUMN_WIDTHS[column.field])th.style.width=PRELAUNCH_COLUMN_WIDTHS[column.field];
      }
      if (getAlignment(column) === 'center') th.classList.add('is-center');
      if (isStatusColumn(column)) th.classList.add('status-column');

      const headerInner = document.createElement('div');
      headerInner.className = 'column-header';

      const label = document.createElement('span');
      label.className = 'column-header__label';
      label.textContent = column.name;
      if(['latest_erd_sample','latest_erd_fotoprov','latest_erd_small_sample'].includes(column.field))label.style.whiteSpace='pre-line';
      if (['FOLLOW UP 2','UTVECKLING','PRE LANSERING','PRE DEV'].includes(tableName) && column.field === '__actions__') label.textContent = '⋯';
      headerInner.appendChild(label);

      if (!isOpenColumn(column) && !isNotesColumn(column) && !isTodoColumn(column)) {
        const checklistBadge = createChecklistBadge(tableName, column);
        if (checklistBadge) {
          headerInner.appendChild(checklistBadge);
        }

        const badge = createDocumentBadge(tableName, column);
        if (badge) {
          headerInner.appendChild(badge);
        }
      }

      th.appendChild(headerInner);
      headRow.appendChild(th);
    });

    thead.appendChild(headRow);

    const tbody = document.createElement('tbody');

    rows.forEach((row) => {
      const tr = document.createElement('tr');

      if (tableName === TODO_TABLE && !isVirtualModalTodoRow(row)) {
        tr.title = row.is_done ? 'Klicka för att öppna igen' : 'Klicka för att markera klar';
        tr.addEventListener('click', async (event) => {
          if (event.target.closest('button, a, input, select, textarea, [contenteditable="true"], [role="button"]')) return;
          if (window.getSelection()?.toString()) return;
          event.preventDefault();
          event.stopPropagation();
          await toggleTodoDone(tableName, tableConfig, row);
        }, true);
        tr.addEventListener('contextmenu', async (event) => {
          event.preventDefault();
          await toggleTodoDone(tableName, tableConfig, row);
        });
      }

      if (tableName === TODO_TABLE && row.is_done) {
        tr.classList.add('is-done');
      }

      visibleColumns.forEach((column) => {
        const td = document.createElement('td');
        if(column.field==='collection'||column.field==='product_drop')td.classList.add('compact-collection-drop');

        if (['FOLLOW UP 2','UTVECKLING','PRE LANSERING','PRE DEV'].includes(tableName) && column.field === '__actions__') td.classList.add('design-actions');

        if (getAlignment(column) === 'center') td.classList.add('is-center');

        const disabledSalesChannel = tableName === 'LANSERINGSPLAN' && (
          (column.field === 'b2b' && row?.salj_b2b === false) ||
          (column.field === 'b2c' && row?.salj_b2c === false) ||
          (column.field === 'po_lager' && row?.visa_lager === false)
        );
        if (disabledSalesChannel) {
          td.classList.add('is-channel-disabled');
          td.setAttribute('aria-label', column.field === 'po_lager' ? 'Lager avstängt' : `${column.name} ej aktiv säljkanal`);
          tr.appendChild(td);
          return;
        }
        if (isStatusColumn(column)) td.classList.add('status-cell');

        if (isOpenColumn(column)) {
          td.appendChild(createOpenButton(row));
          tr.appendChild(td);
          return;
        }

        if (isNotesColumn(column)) {
          td.appendChild(createNotesButton(row));
          tr.appendChild(td);
          return;
        }

        if (isTodoColumn(column)) {
          td.appendChild(createTodoButton(row));
          tr.appendChild(td);
          return;
        }

        if ((tableName === 'LANSERINGSPLAN' && column.field === 'kommentar') || (['UTVECKLING','FOLLOW UP 2'].includes(tableName) && column.field === 'beskrivning') || (tableName === 'PRE LANSERING' && ['pre_lansering_anteckningar','collection_price_notes'].includes(column.field))) {
          const preview = document.createElement('span');
          preview.className = 'cell-text launch-comment-preview';
          preview.textContent = String(row[column.field] ?? '') || '—';
          td.append(preview);
          if (row.id && !row.is_done && !isVirtualModalTodoRow(row)) {
            td.classList.add('is-editable');
            td.tabIndex = 0;
            td.dataset.launchCommentRow = String(row.id);
            td.setAttribute('role', 'button');
            td.setAttribute('aria-label', 'Redigera ' + column.name.toLowerCase() + ' – ' + (row.produkt || row.pre_lansering_namn || row.produktide || 'Utan produktnamn'));
            const open = () => openLaunchCommentModal(tableConfig, row, column);
            td.addEventListener('click', open);
            td.addEventListener('keydown', event => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
            });
          }
          tr.appendChild(td);
          return;
        }

        const cellKey = getCellKey(row, column);
        const isEditing = state.editingCell === cellKey;
        const isSaving = state.savingCell === cellKey;
        const isReadonlyRow = isVirtualModalTodoRow(row);
        const editableText = isEditableTextColumn(column, row) && !!row.id && !row.is_done && !isReadonlyRow;
        const editableDropdown = isEditableDropdownColumn(column) && !!row.id && !row.is_done && !isReadonlyRow;
        const statusToggle = isStatusColumn(column) && !!row.id && !row.is_done && !isReadonlyRow;
        const editable = editableText || editableDropdown || statusToggle;

        if (editable) td.classList.add('is-editable');
        if (isEditing) td.classList.add('is-editing');
        if (isSaving) td.classList.add('is-saving');

        if (isEditing && editableText) {
          td.appendChild(createEditableTextControl(tableConfig, row, column));
        } else if (isEditing && editableDropdown) {
          td.appendChild(createEditableDropdownControl(tableConfig, row, column));
        } else {
          td.appendChild(createStaticCellContent(row, column));

          const dateTriggers = Array.from(td.querySelectorAll('[data-date-field]'));
          dateTriggers.forEach((dateTrigger) => {
            const openCustomDatePicker = (event) => {
              event.preventDefault();
              event.stopPropagation();
              const dateField = String(dateTrigger.dataset.dateField || '').trim();
              if (!dateField) return;
              openStatusWeekDatePicker({
                anchor: dateTrigger,
                currentValue: dateTrigger.dataset.dateValue || row?.[dateField] || '',
                tableConfig,
                row,
                column,
                dateField,
                saveDate: saveDateCell,
              });
            };

            dateTrigger.addEventListener('pointerdown', (event) => event.stopPropagation());
            dateTrigger.addEventListener('mousedown', (event) => event.stopPropagation());
            dateTrigger.addEventListener('click', openCustomDatePicker);
            dateTrigger.addEventListener('keydown', (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                openCustomDatePicker(event);
              }
            });
          });

          if (statusToggle) {
            const statusButton = td.querySelector('.status-button');
            const dateInputs = Array.from(td.querySelectorAll('[data-status-date-field]'));

            dateInputs.forEach((dateInput) => {
              const stopStatusToggle = (event) => {
                event.stopPropagation();
              };

              const openCustomDatePicker = (event) => {
                event.preventDefault();
                event.stopPropagation();
                const dateField = String(dateInput.dataset.statusDateField || '').trim();
                if (!dateField) return;
                const anchor = dateInput.closest('.status-week-cell__date-trigger') || dateInput;
                openStatusWeekDatePicker({
                  anchor,
                  currentValue: dateInput.value,
                  tableConfig,
                  row,
                  column,
                  dateField,
                  saveDate: saveStatusDateCell,
                });
              };

              dateInput.addEventListener('pointerdown', stopStatusToggle);
              dateInput.addEventListener('mousedown', stopStatusToggle);
              dateInput.addEventListener('click', openCustomDatePicker);
              dateInput.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  openCustomDatePicker(event);
                }
              });

              dateInput.addEventListener('change', async (event) => {
                event.preventDefault();
                event.stopPropagation();
                const dateField = String(dateInput.dataset.statusDateField || '').trim();
                if (!dateField || typeof saveStatusDateCell !== 'function') return;
                await saveStatusDateCell(tableConfig, row, column, dateInput.value, dateField);
              });
            });

            const toggleHandler = async (event) => {
              if (event.target?.closest?.('[data-status-date-field], .status-week-cell__date-trigger')) {
                event.stopPropagation();
                return;
              }

              event.preventDefault();
              event.stopPropagation();
              await toggleStatusCell(tableConfig, row, column);
            };

            if (statusButton) {
              statusButton.addEventListener('click', toggleHandler);
            } else {
              td.addEventListener('click', toggleHandler);
            }
          } else if (editableText || editableDropdown) {
            td.addEventListener('click', () => startEditing(row, column));
          }
        }

        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });

    if (!rows.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = visibleColumns.length;
      td.className = 'empty-row';
      td.textContent = 'Inga rader';
      tr.appendChild(td);
      tbody.appendChild(tr);
    }

    table.appendChild(thead);
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    headingObserver?.disconnect();
    headingObserver=new ResizeObserver(()=>fitTableHeadingLabels(table));
    headingObserver.observe(table);
    requestAnimationFrame(()=>fitTableHeadingLabels(table));

    shell.appendChild(header);
    shell.appendChild(createFilterBar(tableName, tableConfig));
    shell.appendChild(tableWrap);

    if (['LANSERINGSPLAN', 'PRE DEV', 'UTVECKLING'].includes(tableName)) {
      tableWrap.classList.add('table-wrap--viewport-scroll');

      // Keep the sticky column header fully opaque while rows scroll beneath it.
      // The generic table wrapper has a small top padding; without removing it,
      // scrolled status cells can become visible in the strip above the sticky header.
      tableWrap.style.paddingTop = '0';
      tableWrap.style.background = 'var(--panel)';
      thead.style.position = 'sticky';
      thead.style.top = '0';
      thead.style.zIndex = '8';
      thead.style.background = 'var(--panel)';
      Array.from(thead.querySelectorAll('th')).forEach((th) => {
        th.style.background = 'var(--panel)';
        th.style.zIndex = '9';
      });

      requestAnimationFrame(() => {
        if (!tableWrap.isConnected) return;
        const top = Math.ceil(tableWrap.getBoundingClientRect().top);
        const bottomGap = 20;
        const availableHeight = Math.max(280, window.innerHeight - top - bottomGap);
        tableWrap.style.maxHeight = `${availableHeight}px`;
        tableWrap.style.overscrollBehavior = 'contain';
        tableWrap.style.scrollbarGutter = 'stable';
      });
    }

    return shell;
  }


  async function render() {
    const active = getActiveConfig();
    if (!active) return;

    const [tableName, tableConfig] = active;

    if (settingsButton && !settingsButton.dataset.boundSettings) {
      settingsButton.dataset.boundSettings = 'true';
      settingsButton.addEventListener('click', openSettingsMenu);
    }

    ensureLinksButton();
    createNav();
    app.innerHTML = '';

    let mainView = null;
    let renderedCustomView = false;

    if (isCustomViewConfig(tableConfig)) {
      renderedCustomView = true;
      mainView = typeof createCustomView === 'function'
        ? createCustomView(tableName, tableConfig)
        : null;

      if (!mainView) {
        mainView = createCustomViewFallback(tableName, tableConfig);
      }
    } else if (tableConfig.placeholder) {
      mainView = createPlaceholderView(tableName, tableConfig);
    } else {
      mainView = createTable(tableName, tableConfig);
    }

    app.appendChild(mainView);

    if (typeof enhanceSortableHeaders === 'function' && shouldEnhanceSortableHeaders(tableName, tableConfig, renderedCustomView)) {
      enhanceSortableHeaders();
    }

    const draftRow = getCurrentDraftRow();
    const row = getCurrentDetailRow();

    if (state.settingsPanelOpen) {
      app.appendChild(createSettingsPanel());
    } else if (state.linksPanelOpen) {
      app.appendChild(createLinksPanel());
    } else if (state.archivePanelOpen && tableName !== 'RUTINER') {
      app.appendChild(createArchivePanel());
    } else if (state.rowTodoPanelOpen) {
      app.appendChild(createRowTodoPanel());
    } else if (state.notesPanelOpen) {
      app.appendChild(createNotesPanel());
    } else if (state.columnChecklistPanelOpen) {
      const checklistPanel = createColumnChecklistPanel();
      if (checklistPanel) app.appendChild(checklistPanel);
    } else if (state.cdmpProvmattorPanelOpen) {
      const provmattorPanel = createCdmpProvmattorPanel();
      if (provmattorPanel) app.appendChild(provmattorPanel);
    } else if (state.digprodPlanPanelOpen) {
      const planPanel = createDigprodPlanPanel();
      if (planPanel) app.appendChild(planPanel);
    } else if (draftRow) {
      app.appendChild(createDetailPanel(tableName, tableConfig, draftRow, { isDraft: true }));
    } else if (row) {
      app.appendChild(createDetailPanel(tableName, tableConfig, row));
    }
  }


  return {
    createTable,
    render,
  };
}
