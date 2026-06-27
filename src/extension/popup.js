(function() {
  'use strict';

  let state = { channels: {}, categories: {} };
  let undoTimeout = null;
  let currentView = 'opener';

  function showError(msg) {
    const el = document.getElementById('errorBanner');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 4000);
  }

  function hideError() {
    const el = document.getElementById('errorBanner');
    if (el) el.style.display = 'none';
  }

  function readData() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['channels', 'categories'], (result) => {
        if (chrome.runtime.lastError) {
          showError('Storage read failed: ' + chrome.runtime.lastError.message);
          resolve(null);
          return;
        }
        resolve(result);
      });
    });
  }

  function writeData(data) {
    return new Promise((resolve, reject) => {
      chrome.storage.sync.set(data, () => {
        if (chrome.runtime.lastError) {
          const msg = chrome.runtime.lastError.message;
          showError('Storage write failed: ' + msg + '. Data was not saved.');
          reject(chrome.runtime.lastError);
          return;
        }
        resolve();
      });
    });
  }

  async function loadState() {
    const data = await readData();
    if (data && data.channels && data.categories) {
      state = { channels: data.channels, categories: data.categories };
    } else {
      state = { channels: {}, categories: {} };
    }
  }

  async function saveState() {
    await writeData({ channels: state.channels, categories: state.categories });
  }

  function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getNonBuiltinCategories() {
    return Object.keys(state.categories).filter(c => c !== 'All' && c !== 'Block');
  }

  function getAllNonBlockCategories() {
    return Object.keys(state.categories).filter(c => c !== 'Block');
  }

  function getSortedChannels(category) {
    const cat = state.categories[category];
    if (!cat) return [];
    const ids = cat.channels || [];
    return ids.map(id => {
      const ch = state.channels[id] || {};
      return { id: id, handle: ch.handle || '', name: ch.name || '' };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }

  function computeAllChannels() {
    const allIds = new Set();
    Object.keys(state.categories).forEach(cat => {
      if (cat === 'Block') return;
      (state.categories[cat].channels || []).forEach(id => allIds.add(id));
    });
    return Array.from(allIds).map(id => {
      const ch = state.channels[id] || {};
      return { id: id, handle: ch.handle || '', name: ch.name || '' };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }

  function getChannelUrl(ch) {
    if (ch.id.startsWith('UC')) {
      return 'https://www.youtube.com/channel/' + ch.id + '/videos';
    }
    return 'https://www.youtube.com/' + ch.id + '/videos';
  }

  function getCategoriesForOpener() {
    const cats = [];
    const allChs = computeAllChannels();
    cats.push({ name: 'All', count: allChs.length, isBuiltin: true });
    if (state.categories.Block) {
      cats.push({ name: 'Block', count: (state.categories.Block.channels || []).length, isBuiltin: true });
    }
    getNonBuiltinCategories().forEach(c => {
      cats.push({ name: c, count: (state.categories[c].channels || []).length, isBuiltin: false });
    });
    return cats;
  }

  function getIconForCategory(name) {
    if (name === 'Block') return '\u26D4';
    if (name === 'All') return '\uD83D\uDCC1';
    return '\uD83D\uDCC2';
  }

  function render() {
    if (currentView === 'manage') {
      renderManagementView();
    } else {
      renderOpenerView();
    }
  }

  function renderOpenerView() {
    const container = document.getElementById('tabContents');
    hideError();
    container.classList.add('active');

    const cats = getCategoriesForOpener();

    let html = '<div class="view-header">';
    html += '<span class="view-title">\uD83D\uDCDC Channel Opener</span>';
    html += '<span>';
    html += '<button class="btn btn-sm" id="switchToManage">\u2699\uFE0F Manage</button>';
    html += '<button class="btn btn-sm" id="closeOpener" style="margin-left:4px">Close</button>';
    html += '</span>';
    html += '</div>';

    html += '<div class="legend">';
    html += 'Click \u2192 new tabs &nbsp;|&nbsp; Shift+Click \u2192 new window &nbsp;|&nbsp; Ctrl+Shift \u2192 incognito';
    html += '</div>';

    html += '<div class="opener-list">';
    cats.forEach(c => {
      html += '<div class="opener-item" data-cat="' + escHtml(c.name) + '">';
      html += '<span class="opener-label">' + getIconForCategory(c.name) + ' ' + escHtml(c.name) + '</span>';
      html += '<span class="count-badge">' + c.count + '</span>';
      html += '</div>';
    });
    html += '</div>';

    html += '<p style="color:#888;font-size:10px;margin-top:8px;text-align:center">Channel count = total channels in category</p>';

    container.innerHTML = html;

    container.querySelectorAll('.opener-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const catName = item.dataset.cat;
        let channels;
        if (catName === 'All') {
          channels = computeAllChannels();
        } else {
          channels = getSortedChannels(catName);
        }
        if (channels.length === 0) {
          alert('No channels in "' + catName + '".');
          return;
        }
        const urls = channels.map(ch => getChannelUrl(ch));

        if (e.shiftKey && e.ctrlKey) {
          chrome.windows.create({ url: urls, incognito: true, focused: true });
        } else if (e.shiftKey) {
          chrome.windows.create({ url: urls, focused: true });
        } else {
          urls.forEach((url) => {
            chrome.tabs.create({ url: url, active: false });
          });
        }
      });
    });

    document.getElementById('switchToManage').addEventListener('click', () => {
      currentView = 'manage';
      renderManagementView();
    });
    document.getElementById('closeOpener').addEventListener('click', () => {
      window.close();
    });
  }

  function renderManagementView() {
    const container = document.getElementById('tabContents');
    hideError();
    container.classList.add('active');

    let html = '<div class="view-header">';
    html += '<button class="btn btn-sm" id="switchToOpener">\u2190 Opener</button>';
    html += '<span class="view-title">\u2699\uFE0F Manage Categories</span>';
    html += '</div>';

    html += '<div id="manageTabs" class="tabs" style="border-bottom:1px solid #ddd;margin-bottom:8px">';
    const cats = getNonBuiltinCategories();
    html += '<div class="tab active" data-tab="categories">Categories</div>';
    if (state.categories.Block) {
      html += '<div class="tab" data-tab="Block">Block</div>';
    }
    cats.forEach(c => {
      html += '<div class="tab" data-tab="' + escHtml(c) + '">' + escHtml(c) + '</div>';
    });
    html += '</div>';

    html += '<div id="manageTabContents"></div>';

    container.innerHTML = html;

    document.getElementById('switchToOpener').addEventListener('click', () => {
      currentView = 'opener';
      renderOpenerView();
    });

    const manageTabs = document.getElementById('manageTabs');
    manageTabs.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        manageTabs.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        renderManageTabContent(tab.dataset.tab);
      });
    });

    renderManageTabContent('categories');
  }

  function renderManageTabContent(tabName) {
    const container = document.getElementById('manageTabContents');
    hideError();

    if (tabName === 'categories') {
      renderCategoriesTab(container);
    } else {
      renderManagedListTab(container, tabName);
    }
  }

  function renderCategoriesTab(container) {
    const cats = getNonBuiltinCategories();
    const allChannels = computeAllChannels();

    let html = '<div class="toolbar">';
    html += '<button class="btn btn-primary" id="addCatBtn">+ Add Category</button>';
    html += '<button class="btn btn-danger" id="delCatBtn">Delete Selected</button>';
    html += '</div>';

    html += '<ul class="category-list">';
    cats.forEach(c => {
      const count = (state.categories[c].channels || []).length;
      html += '<li data-cat="' + escHtml(c) + '">' + escHtml(c) + ' <span style="color:#888;font-size:11px">(' + count + ')</span></li>';
    });
    html += '</ul>';

    if (state.categories.Block) {
      const blockCount = (state.categories.Block.channels || []).length;
      html += '<div class="toolbar" style="margin-top:8px">';
      html += '<button class="btn btn-danger btn-sm" id="delBlockBtn">Delete Block List (' + blockCount + ' channels)</button>';
      html += '</div>';
    }

    html += '<h3 style="margin-top:12px;font-size:13px">All Channels (' + allChannels.length + ')</h3>';
    html += renderTable(allChannels);

    container.innerHTML = html;

    container.querySelectorAll('.category-list li').forEach(li => {
      li.addEventListener('click', () => {
        li.classList.toggle('selected');
      });
    });

    document.getElementById('addCatBtn').addEventListener('click', () => {
      const name = prompt('Enter category name:');
      if (!name || !name.trim()) return;
      addCategory(name.trim());
    });

    document.getElementById('delCatBtn').addEventListener('click', () => {
      const selected = container.querySelectorAll('.category-list li.selected');
      if (selected.length === 0) { alert('Select categories to delete.'); return; }
      selected.forEach(li => deleteCategory(li.dataset.cat));
    });

    const delBlockBtn = document.getElementById('delBlockBtn');
    if (delBlockBtn) {
      delBlockBtn.addEventListener('click', () => deleteBlockCategory());
    }
  }

  const sortState = { column: 'name', direction: 'asc' };

  function getSortedChannelsWithSort(catName) {
    const channels = getSortedChannels(catName);
    channels.sort((a, b) => {
      let va = (a[sortState.column] || '').toLowerCase();
      let vb = (b[sortState.column] || '').toLowerCase();
      if (sortState.direction === 'desc') { let t = va; va = vb; vb = t; }
      return va.localeCompare(vb);
    });
    return channels;
  }

  function renderManagedListTab(container, catName) {
    const channels = getSortedChannelsWithSort(catName);

    let html = '<div class="toolbar">';
    html += '<button class="btn btn-danger btn-sm" id="rmvBtn">Remove Selected</button>';
    html += '</div>';

    html += renderTable(channels);

    html += '<div class="add-form">';
    html += '<input type="text" id="chId" placeholder="Channel ID, @handle, or YouTube URL" style="min-width:220px">';
    html += '<button type="button" class="btn btn-primary btn-sm" id="addChBtn">Add</button>';
    html += '</div>';
    html += '<p style="color:#888;font-size:11px;margin-top:4px">Enter UC ID, @handle, or full channel/video URL.</p>';

    container.innerHTML = html;

    container.querySelectorAll('th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.sort;
        if (sortState.column === col) {
          sortState.direction = sortState.direction === 'asc' ? 'desc' : 'asc';
        } else {
          sortState.column = col;
          sortState.direction = 'asc';
        }
        renderManageTabContent(catName);
      });
    });

    document.getElementById('rmvBtn').addEventListener('click', () => {
      const checked = container.querySelectorAll('.chk:checked');
      checked.forEach(cb => {
        const channelId = cb.dataset.id;
        removeChannel(catName, channelId);
      });
    });

    document.getElementById('addChBtn').addEventListener('click', () => {
      const raw = document.getElementById('chId').value.trim();
      if (!raw) { alert('Enter a channel ID, @handle, or URL.'); return; }
      let id = raw;
      let handle = '';
      let name = '';
      const urlMatch = raw.match(/(?:youtube\.com\/(?:channel\/|@|c\/))?([\w@.-]+)/);
      const extracted = urlMatch ? urlMatch[1] : raw;
      if (extracted.startsWith('@')) {
        handle = extracted;
        name = extracted.slice(1);
        id = handle;
      } else if (extracted.startsWith('UC')) {
        id = extracted;
        const nameMatch = raw.match(/youtube\.com\/channel\/UC[\w-]+/);
        if (!nameMatch) {
          const qsMatch = raw.match(/[?&]name=([^&]+)/);
          if (qsMatch) name = decodeURIComponent(qsMatch[1]);
        }
      } else if (extracted.includes('/')) {
        const parts = extracted.split('/');
        id = parts[parts.length - 1];
      } else {
        id = extracted;
      }
      addChannelToList(catName, id, handle, name);
    });
  }

  function renderTable(channels) {
    if (channels.length === 0) return '<p style="color:#888;margin-top:8px">No channels.</p>';

    let html = '<table><thead><tr>';
    html += '<th style="width:24px"></th>';
    html += '<th data-sort="name">Name</th>';
    html += '<th data-sort="handle">Handle</th>';
    html += '<th data-sort="id">ID</th>';
    html += '</tr></thead><tbody>';

    channels.forEach(ch => {
      const shortId = ch.id.length > 12 ? ch.id.slice(0, 10) + '...' : ch.id;
      html += '<tr>';
      html += '<td><input type="checkbox" class="chk" data-id="' + escHtml(ch.id) + '"></td>';
      html += '<td>' + escHtml(ch.name) + '</td>';
      html += '<td>' + escHtml(ch.handle) + '</td>';
      html += '<td style="font-family:monospace;font-size:11px;color:#666" title="' + escHtml(ch.id) + '">' + escHtml(shortId) + '</td>';
      html += '</tr>';
    });

    html += '</tbody></table>';
    return html;
  }

  async function addCategory(name) {
    await loadState();
    if (state.categories[name]) {
      alert('Category "' + name + '" already exists.');
      return;
    }
    state.categories[name] = { channels: [], created: new Date().toISOString() };
    await saveState();
    renderManagementView();
  }

  async function deleteCategory(name) {
    if (name === 'All' || name === 'Block') return;
    await loadState();
    delete state.categories[name];
    await saveState();
    renderManagementView();
  }

  async function addChannelToList(category, channelId, handle, name) {
    await loadState();
    if (!state.channels[channelId]) {
      state.channels[channelId] = { handle: handle || '', name: name || '' };
    }
    if (!state.categories[category]) {
      state.categories[category] = { channels: [], created: new Date().toISOString() };
    }
    if (!state.categories[category].channels.includes(channelId)) {
      state.categories[category].channels.push(channelId);
    }
    await saveState();
    renderManagementView();
  }

  async function removeChannel(category, channelId) {
    await loadState();
    if (state.categories[category]) {
      state.categories[category].channels = state.categories[category].channels
        .filter(id => id !== channelId);
    }
    const inUse = Object.values(state.categories).some(cat => cat.channels.includes(channelId));
    if (!inUse) {
      delete state.channels[channelId];
    }
    await saveState();
    renderManagementView();
  }

  async function deleteBlockCategory() {
    if (undoTimeout) {
      clearTimeout(undoTimeout);
      undoTimeout = null;
    }

    const bar = document.getElementById('undoBar') || (() => {
      const el = document.createElement('div');
      el.id = 'undoBar';
      el.className = 'undo-bar';
      const tabsContainer = document.getElementById('tabContents');
      tabsContainer.parentNode.insertBefore(el, tabsContainer);
      return el;
    })();

    bar.style.display = 'flex';
    bar.innerHTML = 'Block list will be deleted in 5s... <button class="btn btn-sm btn-primary" id="undoBlockBtn">Undo</button>';

    document.getElementById('undoBlockBtn').addEventListener('click', () => {
      clearTimeout(undoTimeout);
      undoTimeout = null;
      bar.style.display = 'none';
    });

    undoTimeout = setTimeout(async () => {
      undoTimeout = null;
      bar.style.display = 'none';
      await loadState();
      const blockChannels = state.categories.Block ? state.categories.Block.channels : [];
      blockChannels.forEach(id => {
        const inUse = Object.values(state.categories).some(cat =>
          cat !== state.categories.Block && cat.channels.includes(id)
        );
        if (!inUse) delete state.channels[id];
      });
      delete state.categories.Block;
      await saveState();
      renderManagementView();
    }, 5000);
  }

  async function init() {
    await loadState();
    if (!state.categories.All) {
      state.categories.All = { channels: [], created: new Date().toISOString() };
    }
    if (!state.categories.Block) {
      state.categories.Block = { channels: [], created: new Date().toISOString() };
    }
    render();
  }

  init();
})();
