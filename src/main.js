// Safe wrappers for Tauri APIs (mobile WebViews may initialize window.__TAURI__ asynchronously)
const getTauri = () => window.__TAURI__;

const invoke = (...args) => {
  const tauri = getTauri();
  if (tauri && tauri.core) {
    return tauri.core.invoke(...args);
  }
  console.warn('Tauri invoke called before window.__TAURI__.core is ready.');
  return Promise.reject(new Error('Tauri is not ready'));
};

const listen = (...args) => {
  const tauri = getTauri();
  if (tauri && tauri.event) {
    return tauri.event.listen(...args);
  }
  console.warn('Tauri listen called before window.__TAURI__.event is ready.');
  return Promise.reject(new Error('Tauri is not ready'));
};

const DEFAULT_SETTINGS = {
  minimize_to_tray: false,
  refresh_interval: 30,
  disable_notifications: false,
  close_to_tray: true,
};

// App State
let servers = [];
let selectedServerAddr = null;
let settings = { ...DEFAULT_SETTINGS };
const serverDetailsMap = new Map(); // addr -> QueryResult
const serverUpdatedAtMap = new Map(); // addr -> Date
let pendingDeleteAddr = null;
let isRefreshingAll = false;
let toastTimer = null;

// DOM References
const appEl = document.getElementById('app');
const topBarEl = document.getElementById('top-bar');
const workspaceEl = document.getElementById('workspace-main');
const settingsViewEl = document.getElementById('settings-view');

const onlineSummaryPillEl = document.getElementById('online-summary-pill');
const onlineSummaryTextEl = document.getElementById('online-summary-text');
const serverListEl = document.getElementById('server-list');
const serverCountTextEl = document.getElementById('server-count-text');
const mobilePollHintEl = document.getElementById('mobile-poll-hint');

const emptyDetailsEl = document.getElementById('empty-details');
const serverDetailsEl = document.getElementById('server-details');
const mobileDetailDotEl = document.getElementById('mobile-detail-dot');
const mobileDetailTitleEl = document.getElementById('mobile-detail-title');

const detailNameEl = document.getElementById('detail-server-name');
const detailStatusBadgeEl = document.getElementById('detail-status-badge');
const detailStatusTextEl = document.getElementById('detail-status-text');
const detailHostnameEl = document.getElementById('detail-hostname');
const detailAddrEl = document.getElementById('detail-server-addr');
const copyAddrBtn = document.getElementById('copy-addr-btn');
const copyAddrLabelEl = document.getElementById('copy-addr-label');

const detailPingValEl = document.getElementById('detail-ping-val');
const detailPingDescEl = document.getElementById('detail-ping-desc');
const detailMapValEl = document.getElementById('detail-map-val');
const detailMapDescEl = document.getElementById('detail-map-desc');
const detailPlayersValEl = document.getElementById('detail-players-val');
const detailCapacityPctEl = document.getElementById('detail-capacity-pct');
const detailCapacityFillEl = document.getElementById('detail-capacity-fill');
const playersCountBadgeEl = document.getElementById('players-count-badge');
const playersListBodyEl = document.getElementById('players-list-body');
const mobileLastUpdatedEl = document.getElementById('mobile-last-updated');

const statusTextEl = document.getElementById('status-text');
const pollSummaryTextEl = document.getElementById('poll-summary-text');

// Buttons & Forms
const refreshAllBtn = document.getElementById('refresh-all-btn');
const openSettingsBtn = document.getElementById('open-settings-btn');
const addServerBtn = document.getElementById('add-server-btn');
const mobileFabAddBtn = document.getElementById('mobile-fab-add');

const refreshSingleBtn = document.getElementById('refresh-btn');
const deleteBtn = document.getElementById('delete-btn');
const mobileBackBtn = document.getElementById('mobile-back-btn');
const mobileBottomRefreshBtn = document.getElementById('mobile-bottom-refresh-btn');

const tabServersBtn = document.getElementById('tab-servers-btn');
const tabSettingsBtn = document.getElementById('tab-settings-btn');

// Settings DOM
const settingsBackBtn = document.getElementById('settings-back-btn');
const cancelSettingsBtn = document.getElementById('cancel-settings-btn');
const restoreDefaultsBtn = document.getElementById('restore-defaults-btn');
const settingsForm = document.getElementById('settings-form');
const enableNotifyInput = document.getElementById('enable-notify-input');
const notifyDescEl = document.getElementById('notify-desc');
const minimizeStartupInput = document.getElementById('minimize-startup-input');
const closeTrayInput = document.getElementById('close-tray-input');

// Modals
const addModalEl = document.getElementById('add-modal');
const closeAddModalBtn = document.getElementById('close-add-modal');
const cancelAddBtn = document.getElementById('cancel-add-btn');
const addServerForm = document.getElementById('add-server-form');
const serverNameInput = document.getElementById('server-name-input');
const serverAddrInput = document.getElementById('server-addr-input');

const confirmModalEl = document.getElementById('confirm-modal');
const closeConfirmModalBtn = document.getElementById('close-confirm-modal');
const cancelConfirmBtn = document.getElementById('cancel-confirm-btn');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
const confirmModalDescEl = document.getElementById('confirm-modal-desc');

const toastEl = document.getElementById('toast');

const mobileMediaQuery = window.matchMedia('(max-width: 767px)');
const isMobileViewport = () => mobileMediaQuery.matches;

// Keep layout consistent if the user resizes across desktop/mobile breakpoint
mobileMediaQuery.addEventListener('change', (e) => {
  if (!e.matches) {
    closeOpenSwipeRow();
    // Switched to desktop: restore topBar/workspace if not in desktop settings
    if (appEl.dataset.tab === 'settings') {
      openDesktopSettings();
    } else {
      closeDesktopSettings();
    }
    if (!selectedServerAddr && servers.length > 0) {
      selectServer(servers[0].addr, { pushHistory: false, fetchNow: false });
    }
  } else {
    // Switched to mobile: ensure topBar/workspace aren't hidden by desktop settings classes
    topBarEl.classList.remove('hidden');
    workspaceEl.classList.remove('hidden');
    if (settingsViewEl.classList.contains('hidden')) {
      switchMobileTab('servers');
    } else {
      switchMobileTab('settings');
    }
  }
});

// Init
window.addEventListener('DOMContentLoaded', async () => {
  window.history.replaceState({ view: 'list', tab: 'servers' }, '');
  setupEventListeners();
  await loadSettings();
  await loadServers();
  await setupTauriEventListeners();
});

// History navigation for mobile drill-down & Android hardware back button
window.addEventListener('popstate', (event) => {
  const state = event.state || { view: 'list', tab: 'servers' };
  if (state.view === 'details' && state.addr) {
    selectedServerAddr = state.addr;
    appEl.dataset.view = 'details';
    updateDetailsPanel(selectedServerAddr);
  } else {
    appEl.dataset.view = 'list';
    if (isMobileViewport()) {
      selectedServerAddr = null;
      syncActiveServerCard();
    }
  }
});

function setupEventListeners() {
  // Add Server modal triggers
  const openAddModal = () => {
    serverNameInput.value = '';
    serverAddrInput.value = '';
    addModalEl.classList.remove('hidden');
    requestAnimationFrame(() => serverNameInput.focus());
  };

  addServerBtn.addEventListener('click', openAddModal);
  mobileFabAddBtn.addEventListener('click', openAddModal);

  const closeAddModal = () => addModalEl.classList.add('hidden');
  closeAddModalBtn.addEventListener('click', closeAddModal);
  cancelAddBtn.addEventListener('click', closeAddModal);
  addModalEl.addEventListener('click', (e) => {
    if (e.target === addModalEl) closeAddModal();
  });

  addServerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = serverNameInput.value.trim();
    const addr = serverAddrInput.value.trim();
    if (!name || !addr) return;

    try {
      setStatus(`正在添加 ${name}...`);
      await invoke('add_server', { name, addr });
      closeAddModal();
      setStatus(`已添加服务器 ${name}`);
      showToast(`已添加「${name}」`);
      await loadServers();
    } catch (err) {
      setStatus(`添加失败: ${err}`, true);
      showToast(`添加失败: ${err}`);
    }
  });

  // Delete confirmation modal
  const closeConfirmModal = () => {
    pendingDeleteAddr = null;
    confirmModalEl.classList.add('hidden');
  };
  closeConfirmModalBtn.addEventListener('click', closeConfirmModal);
  cancelConfirmBtn.addEventListener('click', closeConfirmModal);
  confirmModalEl.addEventListener('click', (e) => {
    if (e.target === confirmModalEl) closeConfirmModal();
  });

  confirmDeleteBtn.addEventListener('click', async () => {
    if (!pendingDeleteAddr) return;
    const addrToDelete = pendingDeleteAddr;
    const srv = servers.find((s) => s.addr === addrToDelete);
    closeConfirmModal();

    try {
      setStatus(`正在移除 ${srv ? srv.name : addrToDelete}...`);
      await invoke('delete_server', { addr: addrToDelete });
      serverDetailsMap.delete(addrToDelete);
      serverUpdatedAtMap.delete(addrToDelete);

      if (selectedServerAddr === addrToDelete) {
        selectedServerAddr = null;
        serverDetailsEl.classList.add('hidden');
        emptyDetailsEl.classList.remove('hidden');
        if (isMobileViewport() && appEl.dataset.view === 'details') {
          window.history.back();
        }
      }

      setStatus('服务器已移除');
      showToast('服务器已移除');
      await loadServers();
    } catch (err) {
      setStatus(`移除失败: ${err}`, true);
      showToast(`移除失败: ${err}`);
    }
  });

  // Desktop & Mobile Settings navigation
  openSettingsBtn.addEventListener('click', () => {
    populateSettingsForm(settings);
    openDesktopSettings();
  });

  settingsBackBtn.addEventListener('click', closeDesktopSettings);
  cancelSettingsBtn.addEventListener('click', closeDesktopSettings);

  tabServersBtn.addEventListener('click', () => switchMobileTab('servers'));
  tabSettingsBtn.addEventListener('click', () => {
    populateSettingsForm(settings);
    switchMobileTab('settings');
  });

  restoreDefaultsBtn.addEventListener('click', () => {
    populateSettingsForm(DEFAULT_SETTINGS);
    showToast('已填入默认配置，点击保存生效');
  });

  document.getElementsByName('refresh-interval').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      syncNotifyAvailability(parseInt(e.target.value, 10));
    });
  });

  settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const interval = getSelectedInterval();
    const newSettings = {
      minimize_to_tray: minimizeStartupInput.checked,
      refresh_interval: interval,
      disable_notifications: interval === 0 ? true : !enableNotifyInput.checked,
      close_to_tray: closeTrayInput.checked,
    };

    try {
      setStatus('正在保存设置...');
      await invoke('save_settings', { settings: newSettings });
      settings = newSettings;
      updatePollSummaryText();
      setStatus('偏好设置已保存');
      showToast('设置已保存');
      if (!isMobileViewport()) {
        closeDesktopSettings();
      }
    } catch (err) {
      setStatus(`保存设置失败: ${err}`, true);
      showToast(`保存失败: ${err}`);
    }
  });

  // Refresh & Detail Actions
  refreshAllBtn.addEventListener('click', refreshAllServers);
  refreshSingleBtn.addEventListener('click', () => {
    if (selectedServerAddr) refreshSingleServer(selectedServerAddr, true);
  });
  mobileBottomRefreshBtn.addEventListener('click', () => {
    if (selectedServerAddr) refreshSingleServer(selectedServerAddr, true);
  });

  deleteBtn.addEventListener('click', () => {
    if (!selectedServerAddr) return;
    const srv = servers.find((s) => s.addr === selectedServerAddr);
    if (srv) requestDeleteServer(srv);
  });

  serverListEl.addEventListener('scroll', closeOpenSwipeRow, { passive: true });

  mobileBackBtn.addEventListener('click', () => {
    window.history.back();
  });

  copyAddrBtn.addEventListener('click', async () => {
    if (!selectedServerAddr) return;
    await copyText(selectedServerAddr);
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!addModalEl.classList.contains('hidden')) {
        closeAddModal();
      } else if (!confirmModalEl.classList.contains('hidden')) {
        closeConfirmModal();
      } else if (!isMobileViewport() && !settingsViewEl.classList.contains('hidden')) {
        closeDesktopSettings();
      }
    }
  });
}

function openDesktopSettings() {
  topBarEl.classList.add('hidden');
  workspaceEl.classList.add('hidden');
  settingsViewEl.classList.remove('hidden');
}

function closeDesktopSettings() {
  settingsViewEl.classList.add('hidden');
  topBarEl.classList.remove('hidden');
  workspaceEl.classList.remove('hidden');
}

function switchMobileTab(tab) {
  appEl.dataset.tab = tab;
  tabServersBtn.classList.toggle('active', tab === 'servers');
  tabSettingsBtn.classList.toggle('active', tab === 'settings');
  if (tab === 'settings') {
    settingsViewEl.classList.remove('hidden');
  } else {
    settingsViewEl.classList.add('hidden');
  }
}

function populateSettingsForm(cfg) {
  minimizeStartupInput.checked = Boolean(cfg.minimize_to_tray);
  closeTrayInput.checked = Boolean(cfg.close_to_tray);

  const radios = document.getElementsByName('refresh-interval');
  let matched = false;
  radios.forEach((radio) => {
    if (parseInt(radio.value, 10) === Number(cfg.refresh_interval)) {
      radio.checked = true;
      matched = true;
    }
  });
  if (!matched && radios.length > 0) {
    // Fall back to 30s if custom interval exists
    for (const radio of radios) {
      if (radio.value === '30') radio.checked = true;
    }
  }

  enableNotifyInput.checked = !cfg.disable_notifications;
  syncNotifyAvailability(Number(cfg.refresh_interval));
}

function syncNotifyAvailability(interval) {
  if (interval === 0) {
    enableNotifyInput.checked = false;
    enableNotifyInput.disabled = true;
    notifyDescEl.textContent = '请先开启后台自动刷新以启用新玩家通知';
  } else {
    enableNotifyInput.disabled = false;
    notifyDescEl.textContent = '后台刷新检测到新玩家加入时发送系统通知';
  }
}

function getSelectedInterval() {
  for (const radio of document.getElementsByName('refresh-interval')) {
    if (radio.checked) return parseInt(radio.value, 10);
  }
  return 30;
}

// Listen for background polling events from Rust
async function setupTauriEventListeners() {
  try {
    await listen('server-status-updated', (event) => {
      const { addr, result } = event.payload;
      serverDetailsMap.set(addr, result);
      serverUpdatedAtMap.set(addr, new Date());

      updateServerListItemUI(addr, result);
      updateOnlineSummary();

      if (selectedServerAddr === addr) {
        updateDetailsPanel(addr);
        setStatus('后台自动刷新完成');
      }
    });
  } catch (err) {
    console.warn('Failed to attach Tauri event listener:', err);
  }
}

async function loadSettings() {
  try {
    settings = await invoke('get_settings');
    updatePollSummaryText();
  } catch (err) {
    console.error('Failed to load settings:', err);
  }
}

async function loadServers() {
  try {
    servers = await invoke('get_servers');
    renderServerList();
    updateOnlineSummary();

    if (!isMobileViewport() && servers.length > 0) {
      const stillExists = servers.some((s) => s.addr === selectedServerAddr);
      if (!stillExists) {
        selectServer(servers[0].addr, { pushHistory: false, fetchNow: false });
      }
    } else if (servers.length === 0) {
      selectedServerAddr = null;
      serverDetailsEl.classList.add('hidden');
      emptyDetailsEl.classList.remove('hidden');
    }

    await refreshAllServers();
  } catch (err) {
    setStatus(`加载服务器列表失败: ${err}`, true);
  }
}

async function refreshAllServers() {
  if (isRefreshingAll || servers.length === 0) return;
  isRefreshingAll = true;
  refreshAllBtn.disabled = true;
  refreshAllBtn.classList.add('is-spinning');
  setStatus('正在刷新全部服务器...');

  try {
    await Promise.all(servers.map((srv) => refreshSingleServer(srv.addr, false)));
    setStatus('全部服务器状态已更新');
  } finally {
    isRefreshingAll = false;
    refreshAllBtn.disabled = false;
    refreshAllBtn.classList.remove('is-spinning');
  }
}

async function refreshSingleServer(addr, showFeedback = true) {
  const isCurrent = selectedServerAddr === addr;
  if (showFeedback && isCurrent) {
    setStatus('正在查询服务器状态...');
    setSingleRefreshLoading(true);
  }

  try {
    const result = await invoke('query_server', { addr });
    serverDetailsMap.set(addr, result);
    serverUpdatedAtMap.set(addr, new Date());

    updateServerListItemUI(addr, result);
    updateOnlineSummary();

    if (selectedServerAddr === addr) {
      updateDetailsPanel(addr);
      if (showFeedback) {
        setStatus(result.is_online ? '服务器状态已更新' : '服务器无响应');
      }
    }
  } catch (err) {
    console.error(`Query failed for ${addr}:`, err);
    if (showFeedback && selectedServerAddr === addr) {
      setStatus(`查询失败: ${err}`, true);
    }
  } finally {
    if (showFeedback && selectedServerAddr === addr) {
      setSingleRefreshLoading(false);
    }
  }
}

function setSingleRefreshLoading(loading) {
  refreshSingleBtn.disabled = loading;
  mobileBottomRefreshBtn.disabled = loading;
  refreshSingleBtn.classList.toggle('is-spinning', loading);
}

const SWIPE_ACTION_WIDTH = 78;
let openSwipeRow = null;

function closeOpenSwipeRow() {
  if (!openSwipeRow) return;
  const item = openSwipeRow.querySelector('.server-item');
  openSwipeRow.classList.remove('is-open', 'is-swiping');
  if (item) {
    item.style.transform = '';
  }
  openSwipeRow = null;
}

function requestDeleteServer(srv) {
  if (!srv) return;
  pendingDeleteAddr = srv.addr;
  confirmModalDescEl.textContent = `确定要移除服务器「${srv.name}」(${srv.addr}) 吗？此操作无法撤销。`;
  confirmModalEl.classList.remove('hidden');
}

function renderServerList() {
  openSwipeRow = null;
  serverListEl.innerHTML = '';
  serverCountTextEl.textContent = `共 ${servers.length} 台服务器`;

  if (servers.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'list-empty-state';
    const title = document.createElement('p');
    title.textContent = '暂无服务器';
    const hint = document.createElement('span');
    hint.className = 'muted-hint';
    hint.textContent = isMobileViewport() ? '点击右下角 + 添加服务器' : '点击右上角「添加服务器」开始监控';
    empty.append(title, hint);
    serverListEl.appendChild(empty);
    return;
  }

  servers.forEach((srv) => {
    const row = document.createElement('div');
    row.className = 'server-swipe-row';

    // Hidden delete button revealed on mobile left-swipe
    const deleteActionBtn = document.createElement('button');
    deleteActionBtn.type = 'button';
    deleteActionBtn.className = 'swipe-delete-action';
    deleteActionBtn.setAttribute('aria-label', `删除 ${srv.name}`);
    deleteActionBtn.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg><span>删除</span>';
    deleteActionBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeOpenSwipeRow();
      requestDeleteServer(srv);
    });

    const item = document.createElement('div');
    item.className = 'server-item';
    item.dataset.addr = srv.addr;
    if (selectedServerAddr === srv.addr) {
      item.classList.add('active');
    }

    // Row 1: dot + name | ping/status
    const topRow = document.createElement('div');
    topRow.className = 'server-item-top';

    const nameGroup = document.createElement('div');
    nameGroup.className = 'server-name-group';

    const dot = document.createElement('span');
    dot.className = 'status-dot offline';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'server-name';
    nameSpan.textContent = srv.name;
    nameSpan.title = srv.name;

    nameGroup.append(dot, nameSpan);

    const pingSpan = document.createElement('span');
    pingSpan.className = 'server-ping';

    topRow.append(nameGroup, pingSpan);

    // Row 2: map · players | mobile chevron
    const metaRow = document.createElement('div');
    metaRow.className = 'server-item-meta';

    const mapPlayersSpan = document.createElement('span');
    mapPlayersSpan.className = 'server-map-players';

    const chevron = document.createElement('span');
    chevron.className = 'roster-chevron';
    chevron.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>';

    metaRow.append(mapPlayersSpan, chevron);

    // Row 3: monospaced address
    const addrDiv = document.createElement('div');
    addrDiv.className = 'server-item-addr';
    addrDiv.textContent = srv.addr;

    item.append(topRow, metaRow, addrDiv);
    applyCardData(item, serverDetailsMap.get(srv.addr));

    attachSwipeBehavior(row, item, srv);

    row.append(deleteActionBtn, item);
    serverListEl.appendChild(row);
  });
}

function attachSwipeBehavior(row, item, srv) {
  let startX = 0;
  let startY = 0;
  let baseOffset = 0;
  let currentOffset = 0;
  let gestureLock = null; // null | 'horizontal' | 'vertical'
  let suppressClick = false;

  item.addEventListener('touchstart', (e) => {
    if (!isMobileViewport() || e.touches.length !== 1) return;

    if (openSwipeRow && openSwipeRow !== row) {
      closeOpenSwipeRow();
    }

    const touch = e.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
    baseOffset = row.classList.contains('is-open') ? -SWIPE_ACTION_WIDTH : 0;
    currentOffset = baseOffset;
    gestureLock = null;
    suppressClick = false;
  }, { passive: true });

  item.addEventListener('touchmove', (e) => {
    if (!isMobileViewport() || e.touches.length !== 1 || gestureLock === 'vertical') return;

    const touch = e.touches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    if (!gestureLock) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        gestureLock = 'vertical';
        return;
      }
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        gestureLock = 'horizontal';
        row.classList.add('is-swiping');
      } else {
        return;
      }
    }

    e.preventDefault();
    suppressClick = true;

    const rawOffset = baseOffset + dx;
    currentOffset = Math.max(-SWIPE_ACTION_WIDTH, Math.min(0, rawOffset));
    item.style.transform = `translateX(${currentOffset}px)`;
  }, { passive: false });

  const finishSwipe = () => {
    if (gestureLock !== 'horizontal') return;
    row.classList.remove('is-swiping');

    if (currentOffset <= -SWIPE_ACTION_WIDTH / 2) {
      row.classList.add('is-open');
      item.style.transform = `translateX(-${SWIPE_ACTION_WIDTH}px)`;
      openSwipeRow = row;
    } else {
      row.classList.remove('is-open');
      item.style.transform = '';
      if (openSwipeRow === row) openSwipeRow = null;
    }
    gestureLock = null;
  };

  item.addEventListener('touchend', finishSwipe, { passive: true });
  item.addEventListener('touchcancel', finishSwipe, { passive: true });

  item.addEventListener('click', () => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (row.classList.contains('is-open')) {
      closeOpenSwipeRow();
      return;
    }
    if (openSwipeRow && openSwipeRow !== row) {
      closeOpenSwipeRow();
      return;
    }
    selectServer(srv.addr, { pushHistory: isMobileViewport(), fetchNow: true });
  });
}

function updateServerListItemUI(addr, result) {
  const items = serverListEl.querySelectorAll('.server-item');
  for (const item of items) {
    if (item.dataset.addr === addr) {
      applyCardData(item, result);
      break;
    }
  }
}

function applyCardData(item, result) {
  const dot = item.querySelector('.status-dot');
  const pingSpan = item.querySelector('.server-ping');
  const mapPlayersSpan = item.querySelector('.server-map-players');

  if (!result) {
    item.classList.remove('is-offline');
    dot.className = 'status-dot offline';
    pingSpan.className = 'server-ping';
    pingSpan.textContent = '查询中';
    mapPlayersSpan.textContent = '等待响应...';
    return;
  }

  if (result.is_online) {
    item.classList.remove('is-offline');
    dot.className = 'status-dot online';
    const pingVal = Number(result.ping) || 0;
    pingSpan.textContent = `${pingVal} ms`;
    pingSpan.className = `server-ping ${getPingClass(pingVal)}`;

    const map = result.server_info && result.server_info.map_name ? result.server_info.map_name : '-';
    const max = result.server_info ? result.server_info.max_clients : 0;
    const count = Array.isArray(result.players) ? result.players.length : 0;
    mapPlayersSpan.textContent = `${map} · ${count}/${max} 人`;
  } else {
    item.classList.add('is-offline');
    dot.className = 'status-dot error';
    pingSpan.textContent = '离线';
    pingSpan.className = 'server-ping ping-offline';
    mapPlayersSpan.textContent = result.error ? '连接超时' : '无法连接';
  }
}

function selectServer(addr, { pushHistory = true, fetchNow = true } = {}) {
  selectedServerAddr = addr;
  syncActiveServerCard();

  emptyDetailsEl.classList.add('hidden');
  serverDetailsEl.classList.remove('hidden');

  if (pushHistory) {
    window.history.pushState({ view: 'details', addr }, '');
  }

  if (isMobileViewport()) {
    appEl.dataset.view = 'details';
  }

  updateDetailsPanel(addr);

  if (fetchNow) {
    refreshSingleServer(addr, true);
  }
}

function syncActiveServerCard() {
  const items = serverListEl.querySelectorAll('.server-item');
  items.forEach((item) => {
    item.classList.toggle('active', item.dataset.addr === selectedServerAddr);
  });
}

function updateDetailsPanel(addr) {
  const srv = servers.find((s) => s.addr === addr);
  if (!srv) return;

  detailNameEl.textContent = srv.name;
  mobileDetailTitleEl.textContent = srv.name;
  detailAddrEl.textContent = srv.addr;

  const result = serverDetailsMap.get(addr);
  const updatedAt = serverUpdatedAtMap.get(addr);

  if (!result) {
    mobileDetailDotEl.className = 'status-dot offline';
    detailStatusBadgeEl.className = 'inline-state-pill';
    detailStatusTextEl.textContent = '查询中';
    detailHostnameEl.textContent = '正在获取服务器信息...';
    detailPingValEl.textContent = '--';
    detailPingValEl.className = 'metric-value mono-num';
    detailPingDescEl.textContent = '等待响应';
    detailMapValEl.textContent = '-';
    detailMapDescEl.textContent = 'Quake 2 地图';
    detailPlayersValEl.textContent = '- / -';
    detailCapacityPctEl.textContent = '0%';
    detailCapacityFillEl.style.width = '0%';
    playersCountBadgeEl.textContent = '0';
    renderEmptyPlayersRow('正在获取玩家列表...');
    mobileLastUpdatedEl.textContent = '正在查询...';
    return;
  }

  if (result.is_online) {
    const info = result.server_info || {};
    const hostname = info.hostname || srv.name;
    const mapName = info.map_name || '-';
    const maxClients = Number(info.max_clients) || 0;
    const players = Array.isArray(result.players) ? result.players : [];
    const pingVal = Number(result.ping) || 0;
    const pct = maxClients > 0 ? Math.min(100, Math.round((players.length / maxClients) * 100)) : 0;

    mobileDetailDotEl.className = 'status-dot online';
    detailStatusBadgeEl.className = 'inline-state-pill online';
    detailStatusTextEl.textContent = '在线';
    detailHostnameEl.textContent = hostname;

    detailPingValEl.textContent = `${pingVal} ms`;
    detailPingValEl.className = `metric-value mono-num ${getPingClass(pingVal)}`;
    detailPingDescEl.textContent = getPingLabel(pingVal);

    detailMapValEl.textContent = mapName;
    detailMapDescEl.textContent = '当前运行地图';

    detailPlayersValEl.textContent = `${players.length} / ${maxClients}`;
    detailCapacityPctEl.textContent = `${pct}%`;
    detailCapacityFillEl.style.width = `${pct}%`;

    playersCountBadgeEl.textContent = String(players.length);
    renderPlayersTable(players);
  } else {
    mobileDetailDotEl.className = 'status-dot error';
    detailStatusBadgeEl.className = 'inline-state-pill offline';
    detailStatusTextEl.textContent = '离线';
    detailHostnameEl.textContent = result.error || '服务器无响应或连接超时';

    detailPingValEl.textContent = '--';
    detailPingValEl.className = 'metric-value mono-num ping-offline';
    detailPingDescEl.textContent = '连接不可用';

    detailMapValEl.textContent = '-';
    detailMapDescEl.textContent = '未获取到地图';

    detailPlayersValEl.textContent = '0 / 0';
    detailCapacityPctEl.textContent = '0%';
    detailCapacityFillEl.style.width = '0%';

    playersCountBadgeEl.textContent = '0';
    renderEmptyPlayersRow('服务器当前处于离线状态');
  }

  if (updatedAt) {
    mobileLastUpdatedEl.textContent = `上次更新 ${formatTime(updatedAt)}`;
  }
}

function renderPlayersTable(players) {
  playersListBodyEl.innerHTML = '';

  if (players.length === 0) {
    renderEmptyPlayersRow('暂无玩家在线');
    return;
  }

  const sorted = [...players].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));

  sorted.forEach((player, idx) => {
    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    const nameWrap = document.createElement('span');
    nameWrap.className = 'player-name-cell';
    if (idx === 0 && sorted.length > 0) {
      const leaderDot = document.createElement('span');
      leaderDot.className = 'leader-dot';
      leaderDot.title = '当前榜首';
      nameWrap.appendChild(leaderDot);
    }
    const nameText = document.createElement('span');
    nameText.textContent = player.name;
    nameWrap.appendChild(nameText);
    tdName.appendChild(nameWrap);

    const tdScore = document.createElement('td');
    tdScore.className = 'cell-score';
    tdScore.textContent = String(player.score ?? '0');

    const tdPing = document.createElement('td');
    tdPing.className = 'cell-ping';
    const pingVal = parseInt(player.ping, 10) || 0;
    const pingSpan = document.createElement('span');
    pingSpan.className = getPingClass(pingVal);
    pingSpan.textContent = `${pingVal} ms`;
    tdPing.appendChild(pingSpan);

    tr.append(tdName, tdScore, tdPing);
    playersListBodyEl.appendChild(tr);
  });
}

function renderEmptyPlayersRow(message) {
  playersListBodyEl.innerHTML = '';
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = 3;
  td.className = 'table-empty';
  td.textContent = message;
  tr.appendChild(td);
  playersListBodyEl.appendChild(tr);
}

function updateOnlineSummary() {
  let onlineCount = 0;
  servers.forEach((srv) => {
    const res = serverDetailsMap.get(srv.addr);
    if (res && res.is_online) onlineCount += 1;
  });

  onlineSummaryTextEl.textContent = `${onlineCount} 在线`;
  onlineSummaryPillEl.classList.toggle('offline', onlineCount === 0);
}

function updatePollSummaryText() {
  const interval = Number(settings.refresh_interval) || 0;
  if (interval === 0) {
    pollSummaryTextEl.textContent = '自动刷新已关闭 · 手动查询模式';
    mobilePollHintEl.textContent = '自动刷新已关闭';
  } else {
    const notifyLabel = settings.disable_notifications ? '上线通知已关闭' : '新玩家上线通知已开启';
    pollSummaryTextEl.textContent = `每 ${interval} 秒自动刷新 · ${notifyLabel}`;
    mobilePollHintEl.textContent = `每 ${interval} 秒自动刷新`;
  }
}

function getPingClass(ping) {
  if (ping < 50) return 'ping-low';
  if (ping < 150) return 'ping-medium';
  return 'ping-high';
}

function getPingLabel(ping) {
  if (ping < 50) return '极佳响应';
  if (ping < 120) return '延迟良好';
  return '延迟偏高';
}

function formatTime(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

async function copyText(text) {
  let copied = false;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }

  if (!copied) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
  }

  if (copied) {
    copyAddrBtn.classList.add('copied');
    copyAddrLabelEl.textContent = '已复制';
    showToast(`已复制 ${text}`);
    setTimeout(() => {
      copyAddrBtn.classList.remove('copied');
      copyAddrLabelEl.textContent = '复制';
    }, 1600);
  } else {
    showToast('复制失败，请手动选中地址复制');
  }
}

function setStatus(text, isError = false) {
  statusTextEl.textContent = text;
  statusTextEl.classList.toggle('error', isError);
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2200);
}
