// ==UserScript==
// @name         YouTube Channel Manager
// @namespace    https://github.com/
// @version      0.1.1
// @description  Manage YouTube channels with categories, blocking, and organized lists
// @match        https://www.youtube.com/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_notification
// @grant        GM_openInTab
// @grant        GM_registerMenuCommand
// ==/UserScript==

(function () {
  'use strict';

  const DATA_KEY = 'yt_cm_data';
  const META_KEY = 'yt_cm_meta';

  /* ==================== STORAGE MODULE ==================== */

  function getDefaultData() {
    return { categories: ['Block'], lists: { Block: [] }, version: 1 };
  }

  function loadData() {
    try {
      const raw = GM_getValue(DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {
      console.warn('ytcm: Failed to load data:', e);
    }
    return getDefaultData();
  }

  function saveData(data) {
    try {
      GM_setValue(DATA_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('ytcm: Failed to save data:', e);
    }
  }

  function loadMeta() {
    try {
      const raw = GM_getValue(META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {
      console.warn('ytcm: Failed to load meta:', e);
    }
    return { lastOpened: '', debug: false };
  }

  function saveMeta(meta) {
    try {
      GM_setValue(META_KEY, JSON.stringify(meta));
    } catch (e) {
      console.warn('ytcm: Failed to save meta:', e);
    }
  }

  /* ==================== DATA MODEL HELPERS ==================== */

  function createChannelRecord(id, handle, name) {
    if (!id || typeof id !== 'string') throw new Error('Channel ID is required');
    if (!handle || typeof handle !== 'string') throw new Error('Channel handle is required');
    if (!name || typeof name !== 'string') throw new Error('Channel name is required');
    if (!handle.startsWith('@')) throw new Error('Handle must start with @');
    return { id, handle, name };
  }

  function deduplicateChannels(channels) {
    const seen = new Set();
    return channels.filter(function (ch) {
      if (seen.has(ch.id)) return false;
      seen.add(ch.id);
      return true;
    });
  }

  function isChannelInList(list, channelId) {
    return list.some(function (ch) { return ch.id === channelId; });
  }

  function isChannelInAnyOtherList(lists, channelId, excludeCategory) {
    return Object.keys(lists).some(function (cat) {
      if (cat === excludeCategory) return false;
      return isChannelInList(lists[cat], channelId);
    });
  }

  /* ==================== "ALL" LIST COMPUTATION ==================== */

  function computeAllList(data) {
    var all = [];
    Object.keys(data.lists).forEach(function (cat) {
      if (cat === 'Block') return;
      all = all.concat(data.lists[cat]);
    });
    return deduplicateChannels(all);
  }

  /* ==================== DEBUG LOGGING ==================== */

  function debugLog() {
    var meta = loadMeta();
    if (!meta.debug) return;
    try {
      Function.prototype.apply.call(console.debug, console, arguments);
    } catch (e) {}
  }

  /* ==================== CSS INJECTION ==================== */

  function injectStyles() {
    var style = document.getElementById('ytcm-styles');
    if (style) return;
    style = document.createElement('style');
    style.id = 'ytcm-styles';
    style.textContent =
      '.ytcm-overlay{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:9999;display:flex;align-items:center;justify-content:center;}' +
      '.ytcm-container{background:#fff;color:#1a1a1a;border-radius:8px;width:800px;max-width:90vw;max-height:85vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.3);}' +
      '.ytcm-header{padding:16px 20px;border-bottom:1px solid #e0e0e0;display:flex;justify-content:space-between;align-items:center;flex-shrink:0;}' +
      '.ytcm-header h2{margin:0;font-size:18px;font-weight:600;}' +
      '.ytcm-close-btn{background:none;border:none;font-size:22px;cursor:pointer;color:#888;padding:4px 8px;border-radius:4px;line-height:1;}' +
      '.ytcm-close-btn:hover{background:#f0f0f0;color:#333;}' +
      '.ytcm-tabs{display:flex;border-bottom:1px solid #e0e0e0;overflow-x:auto;flex-shrink:0;}' +
      '.ytcm-tab{padding:10px 18px;cursor:pointer;border-bottom:2px solid transparent;white-space:nowrap;font-size:14px;color:#555;user-select:none;}' +
      '.ytcm-tab:hover{background:#f5f5f5;color:#111;}' +
      '.ytcm-tab-active{border-bottom-color:#065fd4;color:#065fd4;font-weight:600;}' +
      '.ytcm-content{flex:1;overflow-y:auto;padding:20px;}' +
      '.ytcm-section-title{font-size:14px;font-weight:600;margin:0 0 12px;color:#333;}' +
      '.ytcm-table{width:100%;border-collapse:collapse;font-size:13px;}' +
      '.ytcm-table th,.ytcm-table td{padding:8px 12px;text-align:left;border-bottom:1px solid #eee;}' +
      '.ytcm-table th{cursor:pointer;user-select:none;color:#555;font-weight:600;white-space:nowrap;}' +
      '.ytcm-table th:hover{background:#f5f5f5;}' +
      '.ytcm-sort-asc::after{content:" \\25B2";font-size:10px;}' +
      '.ytcm-sort-desc::after{content:" \\25BC";font-size:10px;}' +
      '.ytcm-del-btn{background:none;border:1px solid #ddd;border-radius:4px;cursor:pointer;color:#c00;font-size:14px;padding:2px 8px;line-height:1.4;}' +
      '.ytcm-del-btn:hover{background:#ffeaea;border-color:#c00;}' +
      '.ytcm-form-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:16px;padding-top:16px;border-top:1px solid #eee;}' +
      '.ytcm-form-row label{font-size:13px;color:#555;}' +
      '.ytcm-input{padding:6px 10px;border:1px solid #ccc;border-radius:4px;font-size:13px;outline:none;}' +
      '.ytcm-input:focus{border-color:#065fd4;box-shadow:0 0 0 2px rgba(6,95,212,0.15);}' +
      '.ytcm-btn{padding:6px 14px;border:none;border-radius:4px;cursor:pointer;font-size:13px;font-weight:500;}' +
      '.ytcm-btn-primary{background:#065fd4;color:#fff;}' +
      '.ytcm-btn-primary:hover{background:#0552b8;}' +
      '.ytcm-btn-danger{background:#c00;color:#fff;}' +
      '.ytcm-btn-danger:hover{background:#a00;}' +
      '.ytcm-btn-secondary{background:#e0e0e0;color:#333;}' +
      '.ytcm-btn-secondary:hover{background:#ccc;}' +
      '.ytcm-cat-list{list-style:none;margin:0;padding:0;}' +
      '.ytcm-cat-item{display:flex;align-items:center;padding:8px 4px;border-bottom:1px solid #f0f0f0;}' +
      '.ytcm-cat-item label{margin-left:8px;cursor:pointer;font-size:14px;}' +
      '.ytcm-cat-item input[type=checkbox]{cursor:pointer;}' +
      '.ytcm-empty{padding:24px;text-align:center;color:#999;font-size:14px;}' +
      '.ytcm-block-link,.ytcm-categorize-link{cursor:pointer;display:inline-block;margin-left:4px;font-size:13px;text-decoration:none;line-height:1;padding:1px 2px;border-radius:3px;}' +
      '.ytcm-block-link:hover,.ytcm-categorize-link:hover{background:rgba(0,0,0,0.06);}' +
      '.ytcm-popup{position:fixed;background:#fff;color:#1a1a1a;border:1px solid #ddd;border-radius:6px;padding:6px 0;box-shadow:0 4px 16px rgba(0,0,0,0.2);z-index:10000;max-height:320px;overflow-y:auto;min-width:160px;}' +
      '.ytcm-popup-item{padding:8px 16px;cursor:pointer;font-size:13px;white-space:nowrap;}' +
      '.ytcm-popup-item:hover{background:#f0f0f0;}' +
      '.ytcm-popup-divider{border-top:1px solid #eee;margin:4px 0;}' +
      '.ytcm-popup-input{width:160px;margin:8px 12px;padding:6px 10px;border:1px solid #ccc;border-radius:4px;font-size:13px;outline:none;display:block;}' +
      '.ytcm-popup-input:focus{border-color:#065fd4;}' +
      '.ytcm-popup-actions{display:flex;gap:6px;justify-content:flex-end;padding:4px 12px 8px;}' +
      '.ytcm-picker-list{list-style:none;margin:0;padding:0;}' +
      '.ytcm-picker-item{padding:10px 20px;cursor:pointer;font-size:15px;border-bottom:1px solid #f0f0f0;}' +
      '.ytcm-picker-item:hover{background:#f5f5f5;}' +
      '.ytcm-picker-item:last-child{border-bottom:none;}' +
      '.ytcm-btn-bar{display:flex;gap:8px;margin-top:16px;}';
    document.head.appendChild(style);
  }

  /* ==================== US1 - BLOCK CHANNELS ==================== */

  function extractChannelInfoFromLink(linkEl) {
    var name = (linkEl.textContent || '').trim();
    var href = (linkEl.getAttribute('href') || '').trim();
    var id = '';
    var handle = '';

    if (href.startsWith('/channel/UC')) {
      id = href.replace('/channel/', '');
    }

    if (href.startsWith('/@')) {
      handle = '@' + href.substring(2);
    } else if (id) {
      handle = '@' + id;
    }

    var renderer = linkEl.closest(
      'ytd-video-renderer, ytd-rich-item-renderer, ytd-compact-video-renderer, ytd-reel-video-renderer'
    );
    if (renderer && !id) {
      var chLink = renderer.querySelector('ytd-channel-name a');
      if (chLink) {
        var chHref = (chLink.getAttribute('href') || '').trim();
        if (chHref.startsWith('/channel/UC')) {
          id = chHref.replace('/channel/', '');
        }
      }
    }

    if (!handle && id) {
      handle = '@' + id;
    }

    if (!id && handle) {
      id = handle.substring(1);
    }

    return { id: id, handle: handle, name: name };
  }

  function handleBlockClick(linkEl) {
    try {
      var info = extractChannelInfoFromLink(linkEl);
      if (!info.handle) {
        console.warn('ytcm: Could not extract channel handle');
        return;
      }

      var record = createChannelRecord(info.id, info.handle, info.name);
      var data = loadData();

      if (!data.categories.includes('Block')) {
        data.categories.push('Block');
      }
      if (!data.lists['Block']) {
        data.lists['Block'] = [];
      }

      if (isChannelInList(data.lists['Block'], record.id)) {
        debugLog('Channel already blocked:', record.name);
        return;
      }

      data.lists['Block'].push(record);
      saveData(data);
      debugLog('Blocked channel:', record.name);

      var renderer = linkEl.closest(
        'ytd-video-renderer, ytd-rich-item-renderer, ytd-compact-video-renderer, ytd-reel-video-renderer'
      );
      if (renderer) {
        renderer.style.display = 'none';
      }
    } catch (e) {
      console.warn('ytcm: Failed to block channel:', e);
    }
  }

  function injectBlockLink(linkEl) {
    if (linkEl.classList.contains('ytcm-processed')) return;
    linkEl.classList.add('ytcm-processed');

    var blockLink = document.createElement('a');
    blockLink.className = 'ytcm-block-link';
    blockLink.textContent = '\u26D4';
    blockLink.href = '#';
    blockLink.title = 'Block this channel';
    blockLink.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      handleBlockClick(linkEl);
    });

    linkEl.parentNode.insertBefore(blockLink, linkEl.nextSibling);
  }

  function scanAndInjectBlockLinks() {
    try {
      var links = document.querySelectorAll(
        '#meta a.yt-simple-endpoint.style-scope.yt-formatted-string'
      );
      links.forEach(function (link) {
        if (link.classList.contains('ytcm-processed')) return;
        if (!link.textContent.trim()) return;
        injectBlockLink(link);
      });
    } catch (e) {
      debugLog('scanAndInjectBlockLinks error:', e);
    }
  }

  function hideBlockedVideos() {
    try {
      var data = loadData();
      var blocked = data.lists['Block'] || [];
      if (blocked.length === 0) return;

      var renderers = document.querySelectorAll(
        'ytd-video-renderer, ytd-rich-item-renderer, ytd-compact-video-renderer, ytd-reel-video-renderer'
      );
      renderers.forEach(function (renderer) {
        if (renderer.style.display === 'none') return;

        var channelLink = renderer.querySelector(
          '#meta a.yt-simple-endpoint.style-scope.yt-formatted-string'
        );
        if (!channelLink) return;

        var href = (channelLink.getAttribute('href') || '').trim();
        var name = (channelLink.textContent || '').trim();
        var handle = href.startsWith('/@') ? '@' + href.substring(2) : '';

        var isBlocked = blocked.some(function (b) {
          return b.handle === handle || b.name === name;
        });

        if (isBlocked) {
          renderer.style.display = 'none';
        }
      });
    } catch (e) {
      debugLog('hideBlockedVideos error:', e);
    }
  }

  /* ==================== US4 - YOUTUBE CATEGORIZATION ==================== */

  function extractWatchPageChannelInfo() {
    var id = '';
    var handle = '';
    var name = '';

    var handleEl = document.querySelector('#channel-handle yt-formatted-string');
    if (handleEl) {
      handle = (handleEl.textContent || '').trim();
    }

    if (!name) {
      var nameEl = document.querySelector(
        '#attributed-channel-name a, ytd-video-owner-renderer #channel-name a, #owner ytd-channel-name a'
      );
      if (nameEl) {
        name = (nameEl.textContent || '').trim();
      }
    }

    if (!handle && name) {
      handle = '@' + name.replace(/\s+/g, '');
    }

    if (!id) {
      var chLink = document.querySelector(
        '#attributed-channel-name a, ytd-video-owner-renderer #channel-name a, #owner ytd-channel-name a'
      );
      if (chLink) {
        var href = (chLink.getAttribute('href') || '').trim();
        if (href.startsWith('/channel/UC')) {
          id = href.replace('/channel/', '');
        }
      }
    }

    if (!id && handle) {
      id = handle.substring(1);
    }

    return { id: id, handle: handle, name: name };
  }

  function showCategorizePopup(channelInfo, anchorEl) {
    var existing = document.querySelector('.ytcm-popup');
    if (existing) existing.remove();

    var data = loadData();
    var categories = data.categories
      .filter(function (c) { return c !== 'All' && c !== 'Block'; })
      .sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });

    var rect = anchorEl.getBoundingClientRect();

    var popup = document.createElement('div');
    popup.className = 'ytcm-popup';
    popup.style.top = (rect.bottom + 4) + 'px';
    popup.style.left = rect.left + 'px';

    categories.forEach(function (cat) {
      var item = document.createElement('div');
      item.className = 'ytcm-popup-item';
      item.textContent = cat;
      item.addEventListener('click', function () {
        try {
          var record = createChannelRecord(channelInfo.id, channelInfo.handle, channelInfo.name);
          var d = loadData();
          if (!d.lists[cat]) d.lists[cat] = [];
          if (isChannelInList(d.lists[cat], record.id)) {
            popup.remove();
            return;
          }
          d.lists[cat].push(record);
          if (cat !== 'All') {
            var all = computeAllList(d);
            d.lists['All'] = all;
            if (!d.categories.includes('All')) {
              d.categories.push('All');
            }
          }
          saveData(d);
          debugLog('Added', record.name, 'to', cat);
          popup.remove();
        } catch (e) {
          console.warn('ytcm: Failed to add channel to category:', e);
        }
      });
      popup.appendChild(item);
    });

    var divider = document.createElement('div');
    divider.className = 'ytcm-popup-divider';
    popup.appendChild(divider);

    var addNew = document.createElement('div');
    addNew.className = 'ytcm-popup-item';
    addNew.textContent = '+ Add new';
    addNew.style.fontWeight = '600';
    addNew.style.color = '#065fd4';
    addNew.addEventListener('click', function () {
      showNewCategoryPopup(channelInfo, popup);
    });
    popup.appendChild(addNew);

    document.body.appendChild(popup);

    var closeHandler = function (ev) {
      if (!popup.contains(ev.target) && ev.target !== anchorEl) {
        popup.remove();
        document.removeEventListener('click', closeHandler);
      }
    };
    setTimeout(function () {
      document.addEventListener('click', closeHandler);
    }, 0);
  }

  function showNewCategoryPopup(channelInfo, parentPopup) {
    var existing = document.querySelector('.ytcm-inline-popup');
    if (existing) existing.remove();

    var container = document.createElement('div');
    container.className = 'ytcm-popup ytcm-inline-popup';
    container.style.top = parentPopup.style.top;
    container.style.left = (parseInt(parentPopup.style.left, 10) + 170) + 'px';

    var input = document.createElement('input');
    input.className = 'ytcm-popup-input';
    input.type = 'text';
    input.placeholder = 'Category name';
    container.appendChild(input);

    var actions = document.createElement('div');
    actions.className = 'ytcm-popup-actions';

    var cancelBtn = document.createElement('button');
    cancelBtn.className = 'ytcm-btn ytcm-btn-secondary';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', function () { container.remove(); });
    actions.appendChild(cancelBtn);

    var saveBtn = document.createElement('button');
    saveBtn.className = 'ytcm-btn ytcm-btn-primary';
    saveBtn.textContent = 'Save';
    saveBtn.addEventListener('click', function () {
      var catName = input.value.trim();
      if (!catName) return;
      var data = loadData();
      if (data.categories.indexOf(catName) !== -1) {
        alert('Category "' + catName + '" already exists.');
        return;
      }
      try {
        var record = createChannelRecord(channelInfo.id, channelInfo.handle, channelInfo.name);
        data.categories.push(catName);
        data.lists[catName] = [record];
        var all = computeAllList(data);
        data.lists['All'] = all;
        if (!data.categories.includes('All')) {
          data.categories.push('All');
        }
        saveData(data);
        debugLog('Created category', catName, 'and added', record.name);
        container.remove();
        parentPopup.remove();
      } catch (e) {
        console.warn('ytcm: Failed to create category:', e);
      }
    });
    actions.appendChild(saveBtn);

    container.appendChild(actions);
    document.body.appendChild(container);
    input.focus();

    var closeHandler = function (ev) {
      if (!container.contains(ev.target)) {
        container.remove();
        document.removeEventListener('click', closeHandler);
      }
    };
    setTimeout(function () { document.addEventListener('click', closeHandler); }, 0);
  }

  function setupCategorization() {
    try {
      if (window.location.pathname !== '/watch') return;

      var channelEl = document.querySelector(
        '#attributed-channel-name a, ytd-video-owner-renderer #channel-name a, #owner ytd-channel-name a'
      );
      if (!channelEl) return;
      if (channelEl.classList.contains('ytcm-processed-cat')) return;
      channelEl.classList.add('ytcm-processed-cat');

      var blockLink = document.createElement('a');
      blockLink.className = 'ytcm-block-link';
      blockLink.textContent = '\u26D4';
      blockLink.href = '#';
      blockLink.title = 'Block this channel';
      blockLink.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        handleBlockClick(channelEl);
      });
      channelEl.parentNode.insertBefore(blockLink, channelEl.nextSibling);

      var catLink = document.createElement('a');
      catLink.className = 'ytcm-categorize-link';
      catLink.textContent = '\uD83D\uDCDC';
      catLink.href = '#';
      catLink.title = 'Categorize this channel';
      catLink.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var info = extractWatchPageChannelInfo();
        if (!info.handle && !info.name) {
          console.warn('ytcm: Could not extract channel info');
          return;
        }
        showCategorizePopup(info, catLink);
      });
      channelEl.parentNode.insertBefore(catLink, blockLink.nextSibling);
    } catch (e) {
      debugLog('setupCategorization error:', e);
    }
  }

  /* ==================== US2 - CONFIGURATION SCREEN ==================== */

  var configOverlay = null;
  var activeTab = null;
  var sortStates = {};

  function showConfigScreen() {
    if (configOverlay) {
      configOverlay.style.display = 'flex';
      return;
    }

    var meta = loadMeta();
    meta.lastOpened = new Date().toISOString();
    saveMeta(meta);

    buildConfigScreen();
  }

  function hideConfigScreen() {
    if (configOverlay) {
      configOverlay.style.display = 'none';
    }
  }

  function closeConfigScreen() {
    if (configOverlay) {
      configOverlay.remove();
      configOverlay = null;
      activeTab = null;
      sortStates = {};
    }
  }

  function buildConfigScreen() {
    configOverlay = document.createElement('div');
    configOverlay.className = 'ytcm-overlay';

    var container = document.createElement('div');
    container.className = 'ytcm-container';

    var header = document.createElement('div');
    header.className = 'ytcm-header';

    var heading = document.createElement('h2');
    heading.textContent = 'YouTube Channel Manager';
    header.appendChild(heading);

    var closeBtn = document.createElement('button');
    closeBtn.className = 'ytcm-close-btn';
    closeBtn.textContent = '\u2715';
    closeBtn.title = 'Close';
    closeBtn.addEventListener('click', closeConfigScreen);
    header.appendChild(closeBtn);

    container.appendChild(header);

    var tabBar = document.createElement('div');
    tabBar.className = 'ytcm-tabs';
    container.appendChild(tabBar);

    var content = document.createElement('div');
    content.className = 'ytcm-content';
    container.appendChild(content);

    configOverlay.appendChild(container);
    document.body.appendChild(configOverlay);

    renderTabs(tabBar, content);
  }

  function renderTabs(tabBar, content) {
    tabBar.textContent = '';
    content.textContent = '';

    var data = loadData();
    var categories = data.categories
      .filter(function (c) { return c !== 'All'; })
      .sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });

    var tabs = ['Categories'].concat(categories);

    var tabContentMap = {};

    tabs.forEach(function (tabName) {
      var tab = document.createElement('div');
      tab.className = 'ytcm-tab';
      tab.textContent = tabName;
      tab.addEventListener('click', function () {
        setActiveTab(tabName, tabBar, content, tabs, tabContentMap);
      });
      tabBar.appendChild(tab);

      var contentDiv = document.createElement('div');
      contentDiv.style.display = 'none';
      content.appendChild(contentDiv);
      tabContentMap[tabName] = contentDiv;
    });

    if (tabs.length > 0) {
      setActiveTab(tabs[0], tabBar, content, tabs, tabContentMap);
    }
  }

  function setActiveTab(tabName, tabBar, content, tabs, tabContentMap) {
    activeTab = tabName;

    var tabEls = tabBar.querySelectorAll('.ytcm-tab');
    tabEls.forEach(function (el) {
      el.classList.remove('ytcm-tab-active');
      if (el.textContent === tabName) {
        el.classList.add('ytcm-tab-active');
      }
    });

    Object.keys(tabContentMap).forEach(function (key) {
      tabContentMap[key].style.display = 'none';
    });

    var target = tabContentMap[tabName];
    if (target) {
      target.style.display = 'block';
      target.textContent = '';
      if (tabName === 'Categories') {
        renderCategoriesTab(target, tabBar, content, tabs, tabContentMap);
      } else {
        renderManagedListTab(target, tabName, tabBar, content, tabs, tabContentMap);
      }
    }
  }

  function rebuildConfigUI() {
    if (!configOverlay) return;
    var container = configOverlay.querySelector('.ytcm-container');
    if (!container) return;

    var tabBar = container.querySelector('.ytcm-tabs');
    var content = container.querySelector('.ytcm-content');
    if (!tabBar || !content) return;

    tabBar.textContent = '';
    content.textContent = '';
    sortStates = {};

    renderTabs(tabBar, content);
  }

  /* ---------- Categories Tab ---------- */

  function renderCategoriesTab(target, tabBar, content, tabs, tabContentMap) {
    var data = loadData();
    var categories = data.categories
      .filter(function (c) { return c !== 'All'; })
      .sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });

    var title = document.createElement('div');
    title.className = 'ytcm-section-title';
    title.textContent = 'Categories';
    target.appendChild(title);

    if (categories.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'ytcm-empty';
      empty.textContent = 'No categories yet. Click "Add" to create one.';
      target.appendChild(empty);
    } else {
      var list = document.createElement('ul');
      list.className = 'ytcm-cat-list';

      categories.forEach(function (cat) {
        var item = document.createElement('li');
        item.className = 'ytcm-cat-item';

        var checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = cat;
        checkbox.className = 'ytcm-cat-checkbox';

        var label = document.createElement('label');
        label.textContent = cat;

        item.appendChild(checkbox);
        item.appendChild(label);
        list.appendChild(item);
      });

      target.appendChild(list);
    }

    var btnBar = document.createElement('div');
    btnBar.className = 'ytcm-btn-bar';

    var addBtn = document.createElement('button');
    addBtn.className = 'ytcm-btn ytcm-btn-primary';
    addBtn.textContent = 'Add';
    addBtn.addEventListener('click', function () {
      var catName = prompt('Enter category name:');
      if (!catName) return;
      catName = catName.trim();
      if (!catName) return;
      var d = loadData();
      if (d.categories.indexOf(catName) !== -1) {
        alert('Category "' + catName + '" already exists.');
        return;
      }
      d.categories.push(catName);
      d.lists[catName] = [];
      saveData(d);
      debugLog('Created category:', catName);
      rebuildConfigUI();
    });
    btnBar.appendChild(addBtn);

    var delBtn = document.createElement('button');
    delBtn.className = 'ytcm-btn ytcm-btn-danger';
    delBtn.textContent = 'Delete Selected';
    delBtn.addEventListener('click', function () {
      var checkboxes = target.querySelectorAll('.ytcm-cat-checkbox:checked');
      var toDelete = [];
      checkboxes.forEach(function (cb) { toDelete.push(cb.value); });
      if (toDelete.length === 0) {
        alert('Select categories to delete.');
        return;
      }
      deleteCategories(toDelete, tabBar, content, tabs, tabContentMap);
    });
    btnBar.appendChild(delBtn);

    target.appendChild(btnBar);

    if (categories.length > 0) {
      target.appendChild(document.createElement('br'));
      var note = document.createElement('div');
      note.style.cssText = 'font-size:12px;color:#888;margin-top:4px;';
      note.textContent = 'Tip: Select categories and click "Delete Selected" to remove them. Block list deletion requires confirmation.';
      target.appendChild(note);
    }
  }

  function deleteCategories(toDelete, tabBar, content, tabs, tabContentMap) {
    var hasBlock = toDelete.indexOf('Block') !== -1;

    if (hasBlock) {
      var nonBlock = toDelete.filter(function (c) { return c !== 'Block'; });
      if (nonBlock.length > 0) {
        performCategoryDeletion(nonBlock, tabBar, content, tabs, tabContentMap);
      }
      performBlockDeletion(tabBar, content, tabs, tabContentMap);
    } else {
      performCategoryDeletion(toDelete, tabBar, content, tabs, tabContentMap);
    }
  }

  function performCategoryDeletion(cats, tabBar, content, tabs, tabContentMap) {
    var data = loadData();
    cats.forEach(function (cat) {
      var channels = data.lists[cat] || [];
      channels.forEach(function (ch) {
        if (!isChannelInAnyOtherList(data.lists, ch.id, cat)) {
          if (data.lists['All']) {
            data.lists['All'] = data.lists['All'].filter(function (c) { return c.id !== ch.id; });
          }
        }
      });
      data.categories = data.categories.filter(function (c) { return c !== cat; });
      delete data.lists[cat];
    });
    saveData(data);
    rebuildConfigUI();
  }

  var pendingBlockDelete = null;

  function performBlockDeletion(tabBar, content, tabs, tabContentMap) {
    if (pendingBlockDelete) {
      clearTimeout(pendingBlockDelete);
      pendingBlockDelete = null;
    }

    try {
      GM_notification({
        title: 'Block List Deleted',
        text: 'Block list will be permanently deleted in 5 seconds. Click to undo.',
        timeout: 5000,
        onclick: undoBlockDelete
      });
    } catch (e) {
      console.warn('ytcm: GM_notification failed, deleting immediately:', e);
      var data = loadData();
      data.categories = data.categories.filter(function (c) { return c !== 'Block'; });
      delete data.lists['Block'];
      saveData(data);
      rebuildConfigUI();
      return;
    }

    pendingBlockDelete = setTimeout(function () {
      var data = loadData();
      data.categories = data.categories.filter(function (c) { return c !== 'Block'; });
      delete data.lists['Block'];
      saveData(data);
      pendingBlockDelete = null;
      rebuildConfigUI();
      try {
        GM_notification('Block list permanently deleted.');
      } catch (e) {}
    }, 5000);
  }

  function undoBlockDelete() {
    if (pendingBlockDelete) {
      clearTimeout(pendingBlockDelete);
      pendingBlockDelete = null;
      try {
        GM_notification('Block list deletion cancelled.');
      } catch (e) {}
    }
  }

  /* ---------- ManagedList Tab ---------- */

  function renderManagedListTab(target, category, tabBar, content, tabs, tabContentMap) {
    var data = loadData();
    var channels = data.lists[category] || [];

    var title = document.createElement('div');
    title.className = 'ytcm-section-title';
    title.textContent = category + ' (' + channels.length + ' channels)';
    target.appendChild(title);

    if (channels.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'ytcm-empty';
      empty.textContent = 'No channels in this list. Add one using the form below.';
      target.appendChild(empty);
    } else {
      var table = document.createElement('table');
      table.className = 'ytcm-table';

      var thead = document.createElement('thead');
      var headerRow = document.createElement('tr');

      var columns = [
        { key: 'name', label: 'Name' },
        { key: 'handle', label: 'Handle' },
        { key: 'id', label: 'ID' }
      ];

      columns.forEach(function (col) {
        var th = document.createElement('th');
        th.textContent = col.label;
        th.dataset.column = col.key;
        th.addEventListener('click', function () {
          toggleSort(category, col.key);
          renderManagedListTab(target, category, tabBar, content, tabs, tabContentMap);
        });
        var state = sortStates[category];
        if (state && state.column === col.key) {
          th.className = state.asc ? 'ytcm-sort-asc' : 'ytcm-sort-desc';
        }
        headerRow.appendChild(th);
      });

      var thDel = document.createElement('th');
      thDel.textContent = '';
      headerRow.appendChild(thDel);

      thead.appendChild(headerRow);
      table.appendChild(thead);

      var tbody = document.createElement('tbody');

      var sorted = sortChannels(channels, category);
      sorted.forEach(function (ch) {
        var row = document.createElement('tr');

        var nameCell = document.createElement('td');
        nameCell.textContent = ch.name;
        row.appendChild(nameCell);

        var handleCell = document.createElement('td');
        handleCell.textContent = ch.handle;
        row.appendChild(handleCell);

        var idCell = document.createElement('td');
        idCell.textContent = ch.id.length > 8 ? ch.id.slice(-8) : ch.id;
        row.appendChild(idCell);

        var delCell = document.createElement('td');
        var delBtn = document.createElement('button');
        delBtn.className = 'ytcm-del-btn';
        delBtn.textContent = '\u00D7';
        delBtn.title = 'Remove from list';
        delBtn.addEventListener('click', function () {
          deleteChannelFromList(category, ch.id);
        });
        delCell.appendChild(delBtn);
        row.appendChild(delCell);

        tbody.appendChild(row);
      });

      table.appendChild(tbody);
      target.appendChild(table);
    }

    var form = document.createElement('div');
    form.className = 'ytcm-form-row';

    var idInput = document.createElement('input');
    idInput.className = 'ytcm-input';
    idInput.type = 'text';
    idInput.placeholder = 'Channel ID (UC...)';
    idInput.style.width = '170px';
    form.appendChild(idInput);

    var handleInput = document.createElement('input');
    handleInput.className = 'ytcm-input';
    handleInput.type = 'text';
    handleInput.placeholder = '@handle';
    handleInput.style.width = '120px';
    form.appendChild(handleInput);

    var nameInput = document.createElement('input');
    nameInput.className = 'ytcm-input';
    nameInput.type = 'text';
    nameInput.placeholder = 'Channel name';
    nameInput.style.width = '160px';
    form.appendChild(nameInput);

    var addBtn = document.createElement('button');
    addBtn.className = 'ytcm-btn ytcm-btn-primary';
    addBtn.textContent = 'Add';
    addBtn.addEventListener('click', function () {
      addChannelToList(category, idInput.value.trim(), handleInput.value.trim(), nameInput.value.trim());
      idInput.value = '';
      handleInput.value = '';
      nameInput.value = '';
    });
    form.appendChild(addBtn);

    target.appendChild(form);
  }

  function sortChannels(channels, category) {
    var state = sortStates[category];
    if (!state) return channels.slice();

    var sorted = channels.slice().sort(function (a, b) {
      var aVal = (a[state.column] || '').toLowerCase();
      var bVal = (b[state.column] || '').toLowerCase();
      if (aVal < bVal) return -1;
      if (aVal > bVal) return 1;
      return 0;
    });

    if (!state.asc) {
      sorted.reverse();
    }

    return sorted;
  }

  function toggleSort(category, column) {
    var state = sortStates[category];
    if (!state || state.column !== column) {
      sortStates[category] = { column: column, asc: true };
    } else {
      state.asc = !state.asc;
    }
  }

  function addChannelToList(category, id, handle, name) {
    if (!id || !handle || !name) {
      alert('All fields are required.');
      return;
    }
    if (!handle.startsWith('@')) {
      alert('Handle must start with @.');
      return;
    }

    try {
      var record = createChannelRecord(id, handle, name);
      var data = loadData();

      if (isChannelInList(data.lists[category] || [], record.id)) {
        alert('Channel already exists in this list.');
        return;
      }

      if (!data.lists[category]) {
        data.lists[category] = [];
      }
      data.lists[category].push(record);

      if (category !== 'All') {
        var all = computeAllList(data);
        data.lists['All'] = all;
        if (!data.categories.includes('All')) {
          data.categories.push('All');
        }
      }

      saveData(data);
      debugLog('Added channel', record.name, 'to', category);
      rebuildConfigUI();
    } catch (e) {
      alert('Error: ' + e.message);
      console.warn('ytcm: Failed to add channel:', e);
    }
  }

  function deleteChannelFromList(category, channelId) {
    if (!confirm('Remove this channel from "' + category + '"?')) return;

    var data = loadData();
    var list = data.lists[category] || [];
    data.lists[category] = list.filter(function (ch) { return ch.id !== channelId; });

    if (!isChannelInAnyOtherList(data.lists, channelId, category)) {
      if (data.lists['All']) {
        data.lists['All'] = data.lists['All'].filter(function (ch) { return ch.id !== channelId; });
      }
    }

    saveData(data);
    debugLog('Removed channel', channelId, 'from', category);
    rebuildConfigUI();
  }

  /* ==================== US3 - BOOKMARKLETS ==================== */

  function showChannelPicker() {
    var existing = document.querySelector('.ytcm-picker-overlay');
    if (existing) return;

    var data = loadData();
    var categories = data.categories
      .filter(function (c) { return c !== 'All' && c !== 'Block'; })
      .sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });

    var overlay = document.createElement('div');
    overlay.className = 'ytcm-overlay ytcm-picker-overlay';

    var container = document.createElement('div');
    container.className = 'ytcm-container';
    container.style.width = '400px';

    var header = document.createElement('div');
    header.className = 'ytcm-header';

    var heading = document.createElement('h2');
    heading.textContent = 'Open Channel List';
    header.appendChild(heading);

    var closeBtn = document.createElement('button');
    closeBtn.className = 'ytcm-close-btn';
    closeBtn.textContent = '\u2715';
    closeBtn.title = 'Close';
    closeBtn.addEventListener('click', function () { overlay.remove(); });
    header.appendChild(closeBtn);

    container.appendChild(header);

    if (categories.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'ytcm-empty';
      empty.textContent = 'No categories available.';
      container.appendChild(empty);
    } else {
      var list = document.createElement('ul');
      list.className = 'ytcm-picker-list';

      categories.forEach(function (cat) {
        var item = document.createElement('li');
        item.className = 'ytcm-picker-item';
        var count = (data.lists[cat] || []).length;
        item.textContent = cat + ' (' + count + ')';
        item.addEventListener('click', function (e) {
          overlay.remove();
          openCategoryChannels(cat, e);
        });
        list.appendChild(item);
      });

      container.appendChild(list);
    }

    var footer = document.createElement('div');
    footer.style.cssText = 'padding:10px 20px;border-top:1px solid #eee;font-size:12px;color:#888;';
    footer.textContent = 'Click: open tabs | Shift: custom window | Ctrl+Shift: private window';
    container.appendChild(footer);

    overlay.appendChild(container);
    document.body.appendChild(overlay);
  }

  function openCategoryChannels(category, event) {
    var data = loadData();
    var channels = data.lists[category] || [];
    var shiftKey = event.shiftKey;
    var ctrlShift = (event.ctrlKey || event.metaKey) && event.shiftKey;

    channels.forEach(function (ch) {
      var url = 'https://www.youtube.com/' + ch.handle;
      try {
        if (ctrlShift) {
          window.open(url, '_blank', 'private,width=1024,height=768,scrollbars=yes,resizable=yes');
        } else if (shiftKey) {
          window.open(url, '_blank', 'width=1024,height=768,scrollbars=yes,resizable=yes');
        } else {
          window.open(url, '_blank');
        }
      } catch (e) {
        console.warn('ytcm: Failed to open channel URL:', e);
      }
    });
  }

  function setupBookmarklets() {
    try {
      window.__ytChannelManager = {
        openConfig: showConfigScreen,
        openChannelPicker: showChannelPicker
      };
    } catch (e) {
      console.warn('ytcm: Failed to setup bookmarklets:', e);
    }
  }

  /* ==================== CONFIG BUTTON IN YOUTUBE HEADER ==================== */

  function injectConfigButton() {
    var btn = document.getElementById('ytcm-config-btn');
    if (btn) return;

    var container = document.querySelector('#masthead yt-logo') || document.querySelector('#masthead #logo');
    if (!container) {
      setTimeout(injectConfigButton, 1000);
      return;
    }

    btn = document.createElement('a');
    btn.id = 'ytcm-config-btn';
    btn.textContent = '\u2699';
    btn.href = '#';
    btn.title = 'YouTube Channel Manager';
    btn.style.cssText = 'cursor:pointer;font-size:20px;margin-left:12px;text-decoration:none;display:inline-flex;align-items:center;';
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      showConfigScreen();
    });

    container.parentNode.appendChild(btn);
  }

  /* ==================== MUTATION OBSERVER ==================== */

  var observer = null;

  function setupMutationObserver() {
    var target = document.querySelector('ytd-app') || document.querySelector('#contents');
    if (!target) {
      setTimeout(setupMutationObserver, 1000);
      return;
    }

    var timeout = null;
    observer = new MutationObserver(function () {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(function () {
        try {
          scanAndInjectBlockLinks();
          hideBlockedVideos();
          if (window.location.pathname === '/watch') {
            setupCategorization();
          }
        } catch (e) {
          console.warn('ytcm: Mutation handler error:', e);
        }
      }, 300);
    });

    observer.observe(target, { childList: true, subtree: true });
    debugLog('MutationObserver started on', target.tagName);
  }

  /* ==================== GM MENU COMMAND ==================== */

  try {
    GM_registerMenuCommand('Open Channel Manager', showConfigScreen);
  } catch (e) {
    console.warn('ytcm: Failed to register menu command:', e);
  }

  /* ==================== INITIALIZATION ==================== */

  function init() {
    injectStyles();
    injectConfigButton();
    setupMutationObserver();

    setTimeout(function () {
      try {
        scanAndInjectBlockLinks();
        hideBlockedVideos();
        if (window.location.pathname === '/watch') {
          setupCategorization();
        }
      } catch (e) {
        console.warn('ytcm: Initial scan error:', e);
      }
    }, 1500);

    setupBookmarklets();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
