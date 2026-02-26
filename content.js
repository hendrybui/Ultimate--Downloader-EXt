/**
 * Content Script for Media Downloader Extension
 * Discovers media, renders UI, handles selection and downloads
 */

// Configuration constants
const MAX_DISPLAY_ITEMS = 150; // Limit displayed items for performance
const MIN_IMAGE_SIZE = 100; // Minimum width/height for images in pixels

// Pattern to exclude favicon/icon URLs from scan results
const ICON_EXCLUSION_PATTERN = /\/(favicon|icon[-_\d]*|sprite[-_\d]*)\.(ico|png|gif|svg)(\?|#|$)/i;

let mediaList = [];
let selectedIndices = new Set();
let downloadProgress = {}; // url -> {status, received, total}
let filterText = '';
let filterType = 'all'; // 'all', 'image', 'video'
let currentTheme = 'light';

/**
 * Extract file extension from URL
 */
function getUrlExtension(url) {
  if (!url) return '';
  const clean = url.split('?')[0].split('#')[0];
  const parts = clean.split('.');
  const ext = parts.pop().toLowerCase();
  return (ext && ext.length <= 5 && /^[a-z0-9_-]+$/i.test(ext)) ? ext : '';
}

/**
 * Extract hostname from URL for metadata display
 */
function getUrlDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch (e) {
    return '';
  }
}

/**
 * Check whether a URL looks like an icon/favicon that should be excluded
 */
function isIconUrl(url) {
  return ICON_EXCLUSION_PATTERN.test(url);
}

/**
 * 1. Gather media elements
 */
function collectMedia() {
  // Collect <img> elements, including data-src lazy-loaded images
  const imgElements = Array.from(document.querySelectorAll('img, [data-src]'));
  const imgs = imgElements
    .filter(el => {
      const url = el.currentSrc || el.src || el.dataset.src || '';
      if (!url.startsWith('http')) return false;
      if (isIconUrl(url)) return false;
      // For rendered <img>, check natural dimensions
      if (el.tagName === 'IMG' && el.naturalWidth > 0) {
        return el.naturalWidth >= MIN_IMAGE_SIZE && el.naturalHeight >= MIN_IMAGE_SIZE;
      }
      // For data-src elements, include them (dimensions unknown until loaded)
      return Boolean(el.dataset.src);
    })
    .map(el => {
      const url = el.currentSrc || el.src || el.dataset.src || '';
      return {
        url,
        type: 'image',
        title: el.alt || el.title || '',
        width: el.naturalWidth || 0,
        height: el.naturalHeight || 0,
        ext: getUrlExtension(url),
        domain: getUrlDomain(url),
      };
    });

  // Collect <video> elements
  const videos = Array.from(document.querySelectorAll('video'))
    .map(v => {
      const source = v.querySelector('source[src]');
      const url = v.src || (source ? source.src : null);
      return { element: v, url };
    })
    .filter(item => item.url && item.url.startsWith('http'))
    .map(item => ({
      url: item.url,
      type: 'video',
      title: item.element.title || '',
      width: item.element.videoWidth || 0,
      height: item.element.videoHeight || 0,
      ext: getUrlExtension(item.url) || 'mp4',
      domain: getUrlDomain(item.url),
    }));

  // Remove duplicates by URL
  const seen = new Set();
  const all = [...imgs, ...videos].filter(item => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });

  return all;
}

/**
 * 2. MutationObserver for lazy-loaded media
 */
let observer = null;
let observerTimeout = null;

function startObserver() {
  if (observer) return;
  
  observer = new MutationObserver(() => {
    // Debounce updates
    clearTimeout(observerTimeout);
    observerTimeout = setTimeout(() => {
      const newMedia = collectMedia();
      if (newMedia.length !== mediaList.length) {
        mediaList = newMedia;
        renderGallery();
      }
    }, 500);
  });
  
  observer.observe(document.body, { 
    childList: true, 
    subtree: true,
    attributes: true,
    attributeFilter: ['src', 'srcset']
  });
}

/**
 * Apply theme to the root element
 */
function applyTheme(theme) {
  currentTheme = theme;
  const root = document.getElementById('media-downloader-root');
  if (root) {
    root.dataset.theme = theme;
  }
}

/**
 * 3. Create and inject UI container
 */
function createUI() {
  // Check if UI already exists
  if (document.getElementById('media-downloader-root')) return;

  const root = document.createElement('div');
  root.id = 'media-downloader-root';
  root.dataset.theme = currentTheme;

  // Create header
  const header = document.createElement('div');
  header.className = 'md-header';

  const title = document.createElement('h3');
  title.textContent = 'Media Downloader';
  header.appendChild(title);

  const headerActions = document.createElement('div');
  headerActions.className = 'md-header-actions';

  const themeBtn = document.createElement('button');
  themeBtn.className = 'md-theme-toggle';
  themeBtn.title = 'Toggle theme';
  themeBtn.setAttribute('aria-label', 'Toggle theme');
  const themeIcon = document.createElement('span');
  themeIcon.setAttribute('aria-hidden', 'true');
  themeIcon.textContent = currentTheme === 'dark' ? '☀' : '🌙';
  themeBtn.appendChild(themeIcon);
  headerActions.appendChild(themeBtn);

  const closeBtn = document.createElement('button');
  closeBtn.className = 'md-close';
  closeBtn.title = 'Close';
  closeBtn.textContent = '×';
  headerActions.appendChild(closeBtn);

  header.appendChild(headerActions);
  root.appendChild(header);

  // Create filter bar (search + type tabs)
  const filterBar = document.createElement('div');
  filterBar.className = 'md-filter-bar';

  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.className = 'md-search';
  searchInput.placeholder = 'Filter by name or URL…';
  filterBar.appendChild(searchInput);

  const typeTabs = document.createElement('div');
  const tabLabels = { all: 'All', image: 'Images', video: 'Videos' };
  typeTabs.className = 'md-type-tabs';
  ['all', 'image', 'video'].forEach(t => {
    const tab = document.createElement('button');
    tab.className = 'md-tab' + (t === filterType ? ' md-tab-active' : '');
    tab.dataset.type = t;
    tab.textContent = tabLabels[t];
    typeTabs.appendChild(tab);
  });
  filterBar.appendChild(typeTabs);

  root.appendChild(filterBar);

  // Create controls
  const controls = document.createElement('div');
  controls.className = 'md-controls';

  const selectAllBtn = document.createElement('button');
  selectAllBtn.className = 'md-select-all';
  selectAllBtn.textContent = 'Select All';
  controls.appendChild(selectAllBtn);

  const deselectAllBtn = document.createElement('button');
  deselectAllBtn.className = 'md-deselect-all';
  deselectAllBtn.textContent = 'Deselect All';
  controls.appendChild(deselectAllBtn);

  const downloadBtn = document.createElement('button');
  downloadBtn.className = 'md-download';
  downloadBtn.textContent = 'Download Selected (0)';
  downloadBtn.disabled = true;
  controls.appendChild(downloadBtn);

  const countSpan = document.createElement('span');
  countSpan.className = 'md-count';
  countSpan.textContent = '0 items found';
  controls.appendChild(countSpan);

  root.appendChild(controls);

  // Create gallery
  const gallery = document.createElement('div');
  gallery.className = 'md-gallery';
  root.appendChild(gallery);

  document.body.appendChild(root);

  // Event listeners
  closeBtn.addEventListener('click', () => {
    root.style.display = 'none';
  });

  themeBtn.addEventListener('click', () => {
    const next = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    themeIcon.textContent = next === 'dark' ? '☀' : '🌙';
    browser.storage.sync.set({ uiTheme: next });
  });

  searchInput.addEventListener('input', () => {
    filterText = searchInput.value.trim().toLowerCase();
    renderGallery();
  });

  typeTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.md-tab');
    if (!tab) return;
    filterType = tab.dataset.type;
    typeTabs.querySelectorAll('.md-tab').forEach(t => {
      t.classList.toggle('md-tab-active', t === tab);
    });
    renderGallery();
  });

  selectAllBtn.addEventListener('click', () => {
    const visible = getFilteredList();
    visible.forEach(({ index }) => selectedIndices.add(index));
    renderGallery();
  });

  deselectAllBtn.addEventListener('click', () => {
    selectedIndices.clear();
    renderGallery();
  });

  downloadBtn.addEventListener('click', () => {
    initiateDownload();
  });

  // Make draggable
  makeDraggable(root, header);

  return root;
}

/**
 * Return media items that match the current filter settings, with original indices
 */
function getFilteredList() {
  return mediaList
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (filterText) {
        const haystack = (item.url + ' ' + item.title).toLowerCase();
        if (!haystack.includes(filterText)) return false;
      }
      return true;
    })
    .slice(0, MAX_DISPLAY_ITEMS);
}

/**
 * Make element draggable
 */
function makeDraggable(element, handle) {
  let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
  
  handle.onmousedown = dragMouseDown;

  function dragMouseDown(e) {
    e.preventDefault();
    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    document.onmousemove = elementDrag;
  }

  function elementDrag(e) {
    e.preventDefault();
    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    element.style.top = (element.offsetTop - pos2) + "px";
    element.style.left = (element.offsetLeft - pos1) + "px";
  }

  function closeDragElement() {
    document.onmouseup = null;
    document.onmousemove = null;
  }
}

/**
 * 4. Render gallery
 */
function renderGallery() {
  const root = document.getElementById('media-downloader-root');
  if (!root) return;

  const gallery = root.querySelector('.md-gallery');
  const countSpan = root.querySelector('.md-count');
  const downloadBtn = root.querySelector('.md-download');

  const filteredList = getFilteredList();
  const totalCount = mediaList.filter(item => {
    if (filterType !== 'all' && item.type !== filterType) return false;
    return true;
  }).length;

  countSpan.textContent = `${totalCount} item${totalCount !== 1 ? 's' : ''}${filteredList.length < totalCount ? ` (showing ${filteredList.length})` : ''}`;
  downloadBtn.textContent = `Download Selected (${selectedIndices.size})`;
  downloadBtn.disabled = selectedIndices.size === 0;

  // Clear gallery properly to avoid memory leaks
  while (gallery.firstChild) {
    gallery.removeChild(gallery.firstChild);
  }

  filteredList.forEach(({ item, index }) => {
    const card = document.createElement('div');
    card.className = 'md-card';
    if (selectedIndices.has(index)) {
      card.classList.add('md-selected');
    }

    // Check if download in progress
    const progress = downloadProgress[item.url];
    if (progress) {
      card.classList.add(`md-${progress.status}`);
    }

    // Preview section
    const preview = document.createElement('div');
    preview.className = 'md-preview';

    if (item.type === 'image') {
      const img = document.createElement('img');
      img.src = item.url;
      img.loading = 'lazy';
      img.alt = item.title;
      preview.appendChild(img);
    } else {
      const video = document.createElement('video');
      video.src = item.url;
      video.muted = true;
      video.loop = true;
      video.preload = 'metadata';
      preview.appendChild(video);
    }

    // Metadata overlay (shown on hover)
    const overlay = document.createElement('div');
    overlay.className = 'md-overlay';

    const extBadge = document.createElement('span');
    extBadge.className = 'md-ext-badge';
    extBadge.textContent = (item.ext || item.type).toUpperCase();
    overlay.appendChild(extBadge);

    if (item.width && item.height) {
      const dimSpan = document.createElement('span');
      dimSpan.className = 'md-dim';
      dimSpan.textContent = `${item.width}×${item.height}`;
      overlay.appendChild(dimSpan);
    }

    preview.appendChild(overlay);
    card.appendChild(preview);

    // Info row
    const info = document.createElement('div');
    info.className = 'md-info';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'md-checkbox';
    checkbox.dataset.index = index;
    checkbox.checked = selectedIndices.has(index);
    info.appendChild(checkbox);

    const typeBadge = document.createElement('span');
    typeBadge.className = 'md-type md-type-' + item.type;
    typeBadge.textContent = item.type;
    info.appendChild(typeBadge);

    if (item.domain) {
      const domainSpan = document.createElement('span');
      domainSpan.className = 'md-title';
      domainSpan.textContent = item.title || item.domain;
      domainSpan.title = item.url;
      info.appendChild(domainSpan);
    } else if (item.title) {
      const titleSpan = document.createElement('span');
      titleSpan.className = 'md-title';
      titleSpan.textContent = item.title;
      info.appendChild(titleSpan);
    }

    card.appendChild(info);

    // Progress bar if downloading
    if (progress) {
      const progressBar = document.createElement('div');
      progressBar.className = 'md-progress-bar';

      const progressFill = document.createElement('div');
      progressFill.className = 'md-progress-fill';
      const percentage = progress.total ? Math.round(progress.received / progress.total * 100) : 0;
      progressFill.style.width = `${percentage}%`;
      progressBar.appendChild(progressFill);
      card.appendChild(progressBar);

      const statusDiv = document.createElement('div');
      statusDiv.className = 'md-status';
      statusDiv.textContent = progress.status;
      card.appendChild(statusDiv);
    }

    // Checkbox handler
    checkbox.addEventListener('change', (e) => {
      e.stopPropagation();
      if (checkbox.checked) {
        selectedIndices.add(index);
      } else {
        selectedIndices.delete(index);
      }
      renderGallery();
    });

    // Card click to toggle selection
    card.addEventListener('click', (e) => {
      if (e.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
        checkbox.dispatchEvent(new Event('change'));
      }
    });

    gallery.appendChild(card);
  });
}

/**
 * 5. Initiate download
 */
function initiateDownload() {
  const selected = Array.from(selectedIndices)
    .filter(i => i < mediaList.length)
    .map(i => mediaList[i]);

  if (selected.length === 0) return;

  // Initialize progress tracking
  selected.forEach(item => {
    downloadProgress[item.url] = { status: 'pending', received: 0, total: 0 };
  });

  renderGallery();

  // Send to background
  browser.runtime.sendMessage({ 
    cmd: 'download', 
    items: selected 
  });
}

/**
 * 6. Receive progress updates from background
 */
browser.runtime.onMessage.addListener(msg => {
  if (msg.cmd === 'progress') {
    updateProgressBar(msg);
  }
});

function updateProgressBar(msg) {
  if (!msg.url) return;

  downloadProgress[msg.url] = {
    status: msg.status,
    received: msg.received || 0,
    total: msg.total || 0,
    error: msg.error
  };

  renderGallery();

  // Remove from progress after completion/error
  if (msg.status === 'complete' || msg.status === 'error') {
    setTimeout(() => {
      delete downloadProgress[msg.url];
      renderGallery();
    }, 3000);
  }
}

/**
 * Initialize extension
 */
async function init() {
  // Load theme preference before building UI
  const prefs = await browser.storage.sync.get({ uiTheme: 'light' });
  currentTheme = prefs.uiTheme;

  // Collect initial media
  mediaList = collectMedia();

  // Create UI
  createUI();
  renderGallery();

  // Start observer for dynamic content
  startObserver();
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Add keyboard shortcut to toggle UI (Ctrl+Shift+M)
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key === 'M') {
    const root = document.getElementById('media-downloader-root');
    if (root) {
      root.style.display = root.style.display === 'none' ? 'block' : 'none';
    }
  }
});
