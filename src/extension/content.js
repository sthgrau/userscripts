(function() {
  'use strict';

  const VERSION = '0.1.3';

  function readData() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['channels', 'categories'], (result) => {
        if (chrome.runtime.lastError) {
          console.error('[YTCM] Storage read error:', chrome.runtime.lastError.message);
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
          console.error('[YTCM] Storage write error:', chrome.runtime.lastError.message);
          reject(chrome.runtime.lastError);
          return;
        }
        resolve();
      });
    });
  }

  async function ensureInitialized() {
    const data = await readData();
    if (!data) {
      await writeData({
        channels: {},
        categories: {
          All: { channels: [], created: new Date().toISOString() },
          Block: { channels: [], created: new Date().toISOString() }
        }
      });
      return;
    }
    let changed = false;
    if (!data.channels) { data.channels = {}; changed = true; }
    if (!data.categories) { data.categories = {}; changed = true; }
    if (!data.categories.All) { data.categories.All = { channels: [], created: new Date().toISOString() }; changed = true; }
    if (!data.categories.Block) { data.categories.Block = { channels: [], created: new Date().toISOString() }; changed = true; }
    if (changed) await writeData(data);
  }

  async function addChannel(category, channelId, handle, name) {
    const data = await readData();
    if (!data) return;

    if (!data.channels[channelId]) {
      data.channels[channelId] = { handle: handle || '', name: name || '' };
    }

    if (!data.categories[category]) {
      data.categories[category] = { channels: [], created: new Date().toISOString() };
    }

    if (!data.categories[category].channels.includes(channelId)) {
      data.categories[category].channels.push(channelId);
    }

    await writeData(data);
  }

  async function removeChannel(category, channelId) {
    const data = await readData();
    if (!data) return;

    if (data.categories[category]) {
      data.categories[category].channels = data.categories[category].channels
        .filter(id => id !== channelId);
    }

    const channelInUse = Object.values(data.categories).some(cat =>
      cat.channels.includes(channelId)
    );
    if (!channelInUse) {
      delete data.channels[channelId];
    }

    await writeData(data);
  }

  async function isBlocked(channelId) {
    const data = await readData();
    if (!data || !data.categories.Block) return false;
    return data.categories.Block.channels.includes(channelId);
  }

  async function getAllBlockedIds() {
    const data = await readData();
    if (!data || !data.categories.Block) return [];
    return data.categories.Block.channels;
  }

  async function getCategoryNames() {
    const data = await readData();
    if (!data) return [];
    return Object.keys(data.categories).filter(c => c !== 'All');
  }

  function printStartupBanner() {
    const styles = [
      'background: #1a73e8',
      'color: white',
      'padding: 8px 16px',
      'font-size: 14px',
      'font-weight: bold',
      'border-radius: 4px'
    ].join(';');
    console.log(`%c YouTube Channel Manager v${VERSION} loaded `, styles);
    console.log('[YTCM] Injected links appear directly right of channel names on YouTube pages.');
    printBookmarkletUrls();
  }

  const injectedElements = new WeakSet();
  const injectedLinks = new WeakSet();

  function extractChannelInfo(channelEl) {
    const text = channelEl.textContent.trim();
    if (!text) return null;

    const href = channelEl.getAttribute('href') || '';
    let channelId = '';
    const ucMatch = href.match(/\/channel\/(UC[\w-]+)/);
    if (ucMatch) {
      channelId = ucMatch[1];
    }

    let handle = '';
    const handleMatch = text.match(/@([\w-]+)/);
    if (handleMatch) {
      handle = '@' + handleMatch[1];
    }
    const hrefHandleMatch = href.match(/\/@([\w.-]+)/);
    if (hrefHandleMatch && !handle) {
      handle = '@' + hrefHandleMatch[1];
    }

    if (!channelId && handle) {
      channelId = handle;
    }

    return { id: channelId, handle: handle, name: text.replace(/\s*@[\w-]+/, '').trim() || text };
  }

  function findChannelElements() {
    const containers = document.querySelectorAll(
      'ytd-video-renderer, ytd-compact-video-renderer, ytd-rich-item-renderer, ytd-grid-video-renderer, yt-lockup-view-model'
    );
    const results = [];

    const channelSelectors = [
      '#meta a.yt-simple-endpoint',
      'ytd-channel-name a',
      '#channel-name a',
      'a[href*="/@"]',
      'a[href*="/channel/UC"]',
      'yt-simple-endpoint[href*="/@"]',
      'yt-simple-endpoint[href*="/channel/UC"]',
      'yt-simple-endpoint[path*="/@"]',
      'yt-simple-endpoint[path*="/channel/UC"]',
      'yt-lockup-metadata-view-model a[href*="/@"]',
      'yt-lockup-metadata-view-model a[href*="/channel/UC"]',
      'yt-lockup-metadata-view-model yt-simple-endpoint',
      'yt-content-metadata-view-model a',
      'yt-content-metadata-view-model yt-simple-endpoint'
    ].join(', ');

    containers.forEach(container => {
      if (injectedElements.has(container)) return;

      const channelLink = container.querySelector(channelSelectors);

      if (channelLink && channelLink.textContent.trim()) {
        const info = extractChannelInfo(channelLink);
        if (info && info.id) {
          results.push({
            container: container,
            channelLink: channelLink,
            channelInfo: info
          });
          injectedElements.add(container);
        }
      } else if (container.tagName === 'YT-LOCKUP-VIEW-MODEL') {
        const metaSpan = container.querySelector('yt-content-metadata-view-model div:first-child span');
        if (metaSpan && metaSpan.textContent.trim()) {
          const chText = metaSpan.textContent.trim();
          const handleMatch = chText.match(/@([\w.-]+)/);
          if (handleMatch) {
            const fakeLink = document.createElement('a');
            fakeLink.href = '/@' + handleMatch[1];
            fakeLink.textContent = chText;
            results.push({
              container: container,
              channelLink: metaSpan,
              channelInfo: { id: '@' + handleMatch[1], handle: '@' + handleMatch[1], name: chText.replace(/\s*@[\w.-]+/, '').trim() || chText }
            });
            injectedElements.add(container);
          }
        }
      }
    });

    const watchPageOwner = document.querySelectorAll(
      '#owner a.yt-simple-endpoint, #owner ytd-channel-name a'
    );
    watchPageOwner.forEach(channelLink => {
      if (injectedElements.has(channelLink)) return;

      if (channelLink.textContent.trim()) {
        const info = extractChannelInfo(channelLink);
        if (info && info.id) {
          results.push({
            container: channelLink.closest('#owner') || channelLink,
            channelLink: channelLink,
            channelInfo: info
          });
          injectedElements.add(channelLink);
        }
      }
    });

    return results;
  }

  function injectBlockLink(channelLink, channelName) {
    const link = document.createElement('span');
    link.textContent = '\u26D4';
    link.title = 'Block channel: ' + channelName;
    link.style.cssText = 'cursor:pointer;margin-left:4px;font-size:12px;user-select:none;';

    link.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();

      const info = extractChannelInfo(channelLink);
      if (!info || !info.id) {
        alert('[YTCM] Could not identify this channel. Try again.');
        return;
      }

      await addChannel('Block', info.id, info.handle, info.name);

      const container = channelLink.closest(
        'ytd-video-renderer, ytd-compact-video-renderer, ytd-rich-item-renderer, ytd-grid-video-renderer, yt-lockup-view-model, #owner'
      );
      if (container) {
        container.style.display = 'none';
      }
    });

    channelLink.parentNode.insertBefore(link, channelLink.nextSibling);
    injectedLinks.add(link);
    return link;
  }

  function injectCategorizeLink(channelLink, channelName) {
    const link = document.createElement('span');
    link.textContent = '\uD83D\uDCDC';
    link.title = 'Categorize channel: ' + channelName;
    link.style.cssText = 'cursor:pointer;margin-left:2px;font-size:12px;user-select:none;';

    link.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();

      const info = extractChannelInfo(channelLink);
      if (!info) return;

      const categories = await getCategoryNames();
      const nonBlockCategories = categories.filter(c => c !== 'Block');

      showCategoryDropdown(link, nonBlockCategories, info);
    });

    channelLink.parentNode.insertBefore(link, channelLink.nextSibling);
    injectedLinks.add(link);
    return link;
  }

  function showCategoryDropdown(anchorEl, categories, channelInfo) {
    const existing = document.querySelector('.ytcm-dropdown');
    if (existing) existing.remove();

    const dropdown = document.createElement('div');
    dropdown.className = 'ytcm-dropdown';
    dropdown.style.cssText = [
      'position:absolute',
      'background:white',
      'border:1px solid #ccc',
      'border-radius:4px',
      'box-shadow:0 2px 8px rgba(0,0,0,0.15)',
      'z-index:9999',
      'min-width:150px',
      'padding:4px 0'
    ].join(';');

    categories.forEach(cat => {
      const item = document.createElement('div');
      item.textContent = cat;
      item.style.cssText = 'padding:6px 12px;cursor:pointer;font-size:13px;color:#333;';

      item.addEventListener('mouseenter', () => { item.style.background = '#f0f0f0'; });
      item.addEventListener('mouseleave', () => { item.style.background = ''; });

      item.addEventListener('click', async (e) => {
        e.stopPropagation();
        e.preventDefault();
        await addChannel(cat, channelInfo.id, channelInfo.handle, channelInfo.name);
        dropdown.remove();
      });

      dropdown.appendChild(item);
    });

    const addItem = document.createElement('div');
    addItem.textContent = '+ Add category';
    addItem.style.cssText = 'padding:6px 12px;cursor:pointer;font-size:13px;color:#1a73e8;border-top:1px solid #eee;font-weight:600;';
    addItem.addEventListener('mouseenter', () => { addItem.style.background = '#f0f0f0'; });
    addItem.addEventListener('mouseleave', () => { addItem.style.background = ''; });
    addItem.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();
      const name = prompt('Enter new category name:');
      if (name && name.trim()) {
        const data = await readData();
        if (data) {
          if (!data.categories[name.trim()]) {
            data.categories[name.trim()] = { channels: [], created: new Date().toISOString() };
          }
          if (!data.categories[name.trim()].channels.includes(channelInfo.id)) {
            data.categories[name.trim()].channels.push(channelInfo.id);
          }
          if (!data.channels[channelInfo.id]) {
            data.channels[channelInfo.id] = { handle: channelInfo.handle || '', name: channelInfo.name || '' };
          }
          await writeData(data);
        }
        const updated = await getCategoryNames();
        showCategoryDropdown(anchorEl, updated.filter(c => c !== 'Block'), channelInfo);
      } else {
        dropdown.remove();
      }
    });
    dropdown.appendChild(addItem);

    const rect = anchorEl.getBoundingClientRect();
    dropdown.style.top = (rect.bottom + window.scrollY) + 'px';
    dropdown.style.left = (rect.left + window.scrollX) + 'px';

    document.body.appendChild(dropdown);

    const closeDropdown = (e) => {
      if (!dropdown.contains(e.target) && e.target !== anchorEl) {
        dropdown.remove();
        document.removeEventListener('click', closeDropdown);
      }
    };
    setTimeout(() => document.addEventListener('click', closeDropdown), 0);
  }

  async function reScan() {
    try {
      const blockedIds = await getAllBlockedIds();
      if (blockedIds.length === 0) return;

      const containers = document.querySelectorAll(
        'ytd-video-renderer, ytd-compact-video-renderer, ytd-rich-item-renderer, ytd-grid-video-renderer, yt-lockup-view-model'
      );

      containers.forEach(container => {
        try {
          const channelLink = container.querySelector(
            '#meta a.yt-simple-endpoint, ytd-channel-name a, #channel-name a, a[href*="/@"], a[href*="/channel/UC"]'
          );
          if (!channelLink) return;

          const href = channelLink.getAttribute('href') || '';
          const ucMatch = href.match(/\/channel\/(UC[\w-]+)/);
          const handleMatch = href.match(/\/@([\w.-]+)/);
          const linkId = ucMatch ? ucMatch[1] : (handleMatch ? '@' + handleMatch[1] : '');
          if (linkId && blockedIds.includes(linkId)) {
            container.style.display = 'none';
          }
        } catch (e) {
          console.error('[YTCM] reScan container error:', e);
        }
      });
    } catch (e) {
      console.error('[YTCM] reScan error:', e);
    }
  }

  async function injectLinks() {
    try {
      const channels = findChannelElements();

      channels.forEach(({ channelLink, channelInfo }) => {
        if (channelLink.nextSibling && injectedLinks.has(channelLink.nextSibling)) return;

        injectBlockLink(channelLink, channelInfo.name);
        injectCategorizeLink(channelLink, channelInfo.name);
      });
    } catch (e) {
      console.error('[YTCM] injectLinks error:', e);
    }
  }

  function printBookmarkletUrls() {
    const configUrl = "javascript:(function(){window.postMessage({source:'ytChannelManagerBookmarklet',action:'openConfig'},'*')})()";
    const blockUrl = "javascript:(function(){window.postMessage({source:'ytChannelManagerBookmarklet',action:'toggleBlock'},'*')})()";
    const pickerUrl = "javascript:(function(){window.postMessage({source:'ytChannelManagerBookmarklet',action:'showPicker'},'*')})()";

    console.log('[YTCM] Bookmarklet URLs (save as bookmarks):');
    console.log('[YTCM] Config:', configUrl);
    console.log('[YTCM] Block:', blockUrl);
    console.log('[YTCM] Picker:', pickerUrl);
  }

  window.addEventListener('message', async (event) => {
    try {
      if (event.data && event.data.source === 'ytChannelManagerBookmarklet') {
        const action = event.data.action;

        if (action === 'openConfig') {
          alert('Click the extension icon (puzzle piece or gear) in the toolbar to open the config popup.');
        }

        if (action === 'toggleBlock') {
          const channels = findChannelElements();
          if (channels.length === 0) {
            alert('No channels found on this page.');
            return;
          }
          const first = channels[0];
          await addChannel('Block', first.channelInfo.id, first.channelInfo.handle, first.channelInfo.name);
          const container = first.container;
          container.style.display = 'none';
          alert('Blocked: ' + first.channelInfo.name);
        }

        if (action === 'showPicker') {
          const data = await readData();
          if (!data) return;
          const cats = Object.keys(data.categories).filter(c => c !== 'Block' && c !== 'All');
          if (cats.length === 0) {
            alert('No categories found. Create one via the extension popup first.');
            return;
          }
          const picker = document.createElement('div');
          picker.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:white;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 20px rgba(0,0,0,0.2);z-index:99999;padding:16px;min-width:200px;';
          picker.innerHTML = '<h3 style="margin:0 0 12px;font-size:14px">Select Category</h3>';
          cats.forEach(cat => {
            const btn = document.createElement('button');
            btn.textContent = cat + ' (' + (data.categories[cat].channels.length || 0) + ' channels)';
            btn.style.cssText = 'display:block;width:100%;padding:8px;margin:4px 0;border:1px solid #dadce0;border-radius:4px;background:#fff;cursor:pointer;font-size:13px;text-align:left;';
            btn.addEventListener('click', () => {
              (data.categories[cat].channels || []).forEach(chId => {
                window.open('https://www.youtube.com/channel/' + chId + '/videos', '_blank');
              });
              picker.remove();
            });
            picker.appendChild(btn);
          });
          const closeBtn = document.createElement('button');
          closeBtn.textContent = 'Close';
          closeBtn.style.cssText = 'display:block;width:100%;padding:6px;margin-top:8px;border:none;border-radius:4px;background:#f1f3f4;cursor:pointer;font-size:12px;';
          closeBtn.addEventListener('click', () => picker.remove());
          picker.appendChild(closeBtn);
          document.body.appendChild(picker);
        }
      }
    } catch (e) {
      console.error('[YTCM] Bookmarklet handler error:', e);
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    try {
      if (area === 'sync' && (changes.channels || changes.categories)) {
        reScan();
        injectLinks();
      }
    } catch (e) {
      console.error('[YTCM] onChanged handler error:', e);
    }
  });

  async function init() {
    try {
      await ensureInitialized();
      printStartupBanner();
      await injectLinks();
      await reScan();

      const observer = new MutationObserver(() => {
        try {
          injectLinks();
          reScan();
        } catch (e) {
          console.error('[YTCM] MutationObserver error:', e);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    } catch (e) {
      console.error('[YTCM] init error:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
