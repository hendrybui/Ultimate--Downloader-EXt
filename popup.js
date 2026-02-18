// State management
let mediaItems = [];
let currentTabId = null;

// DOM Elements
const scanBtn = document.getElementById('scanBtn');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const clearBtn = document.getElementById('clearBtn');
const settingsBtn = document.getElementById('settingsBtn');
const mediaList = document.getElementById('mediaList');
const imageCount = document.getElementById('imageCount');
const videoCount = document.getElementById('videoCount');
const audioCount = document.getElementById('audioCount');
const documentCount = document.getElementById('documentCount');
const filterImages = document.getElementById('filterImages');
const filterVideos = document.getElementById('filterVideos');
const filterAudio = document.getElementById('filterAudio');
const filterDocuments = document.getElementById('filterDocuments');
const minSize = document.getElementById('minSize');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await getCurrentTab();
  loadSettings();
  renderMediaList();
  setupEventListeners();
});

// Get current active tab
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    currentTabId = tab.id;
  }
}

// Setup event listeners
function setupEventListeners() {
  scanBtn.addEventListener('click', scanPage);
  downloadAllBtn.addEventListener('click', downloadAll);
  clearBtn.addEventListener('click', clearList);
  settingsBtn.addEventListener('click', openSettings);
  filterImages.addEventListener('change', renderMediaList);
  filterVideos.addEventListener('change', renderMediaList);
  filterAudio.addEventListener('change', renderMediaList);
  filterDocuments.addEventListener('change', renderMediaList);
  minSize.addEventListener('input', renderMediaList);
}

// Scan page for media
async function scanPage() {
  if (!currentTabId) return;

  scanBtn.disabled = true;
  scanBtn.innerHTML = '<span class="btn-icon">⏳</span> Scanning...';

  try {
    // Inject content script to find media
    const results = await chrome.scripting.executeScript({
      target: { tabId: currentTabId },
      func: findMediaOnPage
    });

    if (results && results[0]) {
      mediaItems = results[0].result;
      updateStats();
      renderMediaList();
      downloadAllBtn.disabled = mediaItems.length === 0;
    }
  } catch (error) {
    console.error('Error scanning page:', error);
    showError('Failed to scan page. Please try again.');
  } finally {
    scanBtn.disabled = false;
    scanBtn.innerHTML = '<span class="btn-icon">🔍</span> Scan Page';
  }
}

// Function to be injected into the page
function findMediaOnPage() {
  const media = [];
  const seenUrls = new Set();

  // Find images
  document.querySelectorAll('img').forEach(img => {
    const url = img.src || img.dataset.src;
    if (url && !seenUrls.has(url) && isValidUrl(url)) {
      seenUrls.add(url);
      media.push({
        type: 'image',
        url: url,
        name: getFileName(url),
        size: estimateSize(img),
        width: img.naturalWidth,
        height: img.naturalHeight
      });
    }
  });

  // Find videos
  document.querySelectorAll('video').forEach(video => {
    const url = video.src || video.querySelector('source')?.src;
    if (url && !seenUrls.has(url) && isValidUrl(url)) {
      seenUrls.add(url);
      media.push({
        type: 'video',
        url: url,
        name: getFileName(url),
        size: estimateSize(video),
        duration: video.duration
      });
    }
  });

  // Find video elements from iframes (YouTube, etc.)
  document.querySelectorAll('iframe').forEach(iframe => {
    const src = iframe.src;
    if (src && (src.includes('youtube.com') || src.includes('youtu.be'))) {
      const videoId = extractYouTubeId(src);
      if (videoId && !seenUrls.has(videoId)) {
        seenUrls.add(videoId);
        media.push({
          type: 'video',
          url: `https://www.youtube.com/watch?v=${videoId}`,
          name: `YouTube Video - ${videoId}`,
          size: 0,
          isYouTube: true
        });
      }
    }
  });

  return media;
}

// Helper functions
function isValidUrl(url) {
  try {
    new URL(url);
    return url.startsWith('http://') || url.startsWith('https://');
  } catch {
    return false;
  }
}

function getFileName(url) {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;
    const filename = pathname.split('/').pop();
    return filename || 'unnamed';
  } catch {
    return 'unnamed';
  }
}

function estimateSize(element) {
  // Rough estimation based on dimensions
  if (element.naturalWidth && element.naturalHeight) {
    return Math.round((element.naturalWidth * element.naturalHeight) / 1000);
  }
  return 0;
}

function extractYouTubeId(url) {
  const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match ? match[1] : null;
}

// Update statistics
function updateStats() {
  const images = mediaItems.filter(item => item.type === 'image');
  const videos = mediaItems.filter(item => item.type === 'video');
  const audios = mediaItems.filter(item => item.type === 'audio');
  const documents = mediaItems.filter(item => item.type === 'document');
  imageCount.textContent = `${images.length} images`;
  videoCount.textContent = `${videos.length} videos`;
  audioCount.textContent = `${audios.length} audio`;
  documentCount.textContent = `${documents.length} docs`;
}

// Render media list
function renderMediaList() {
  const showImages = filterImages.checked;
  const showVideos = filterVideos.checked;
  const showAudio = filterAudio.checked;
  const showDocuments = filterDocuments.checked;
  const minSizeKB = parseInt(minSize.value) || 0;

  const filteredItems = mediaItems.filter(item => {
    if (item.type === 'image' && !showImages) return false;
    if (item.type === 'video' && !showVideos) return false;
    if (item.type === 'audio' && !showAudio) return false;
    if (item.type === 'document' && !showDocuments) return false;
    if (item.size < minSizeKB * 1024) return false;
    return true;
  });

  if (filteredItems.length === 0) {
    mediaList.innerHTML = `
      <div class="empty-state">
        <p>${mediaItems.length === 0 ? 'Click "Scan Page" to find downloadable media' : 'No media matches your filters'}</p>
      </div>
    `;
    return;
  }

  mediaList.innerHTML = filteredItems.map((item, index) => {
    // Get appropriate preview icon based on media type
    let previewIcon = '';
    if (item.type === 'image') {
      previewIcon = item.url;
    } else if (item.type === 'video') {
      previewIcon = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 50 50%22><rect fill=%22%23ddd%22 width=%2250%22 height=%2250%22/><text x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2220%22>🎬</text></svg>';
    } else if (item.type === 'audio') {
      previewIcon = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 50 50%22><rect fill=%22%23ddd%22 width=%2250%22 height=%2250%22/><text x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2220%22>🎵</text></svg>';
    } else if (item.type === 'document') {
      previewIcon = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 50 50%22><rect fill=%22%23ddd%22 width=%2250%22 height=%2250%22/><text x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2220%22>📄</text></svg>';
    }

    return `
    <div class="media-item" data-index="${index}">
      <img src="${previewIcon}" 
           alt="${item.name}" 
           class="media-preview"
           onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 50 50%22><rect fill=%22%23ddd%22 width=%2250%22 height=%2250%22/><text x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2220%22>📷</text></svg>'">
      <div class="media-info">
        <div class="media-name" title="${item.name}">${item.name}</div>
        <div class="media-meta">
          <span class="media-type ${item.type}">${item.format || item.type.toUpperCase()}</span>
          ${item.size > 0 ? `<span>${formatSize(item.size)}</span>` : ''}
          ${item.width ? `<span>${item.width}x${item.height}</span>` : ''}
          ${item.duration ? `<span>${Math.round(item.duration)}s</span>` : ''}
        </div>
      </div>
      <div class="media-actions">
        <button class="media-action-btn preview" onclick="previewMedia(${index})" title="Preview">👁️</button>
        <button class="media-action-btn download" onclick="downloadMedia(${index})" title="Download">⬇️</button>
        <button class="media-action-btn remove" onclick="removeMedia(${index})" title="Remove">✕</button>
      </div>
    </div>
  `;
  }).join('');
}

// Format file size
function formatSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Download single media
async function downloadMedia(index) {
  const item = mediaItems[index];
  if (!item) return;

  try {
    if (item.isYouTube) {
      chrome.tabs.create({ url: item.url });
      return;
    }

    const filename = item.name || `download_${Date.now()}`;
    await chrome.downloads.download({
      url: item.url,
      filename: `ultimate-downloader/${filename}`,
      saveAs: true
    });
  } catch (error) {
    console.error('Download error:', error);
    showError('Failed to download. The file might be protected.');
  }
}

// Download all media
async function downloadAll() {
  const showImages = filterImages.checked;
  const showVideos = filterVideos.checked;
  const showAudio = filterAudio.checked;
  const showDocuments = filterDocuments.checked;
  const minSizeKB = parseInt(minSize.value) || 0;

  const filteredItems = mediaItems.filter(item => {
    if (item.type === 'image' && !showImages) return false;
    if (item.type === 'video' && !showVideos) return false;
    if (item.type === 'audio' && !showAudio) return false;
    if (item.type === 'document' && !showDocuments) return false;
    if (item.size < minSizeKB * 1024) return false;
    return true;
  });

  for (const item of filteredItems) {
    if (item.isYouTube || item.isVimeo) {
      chrome.tabs.create({ url: item.url });
    } else {
      try {
        await chrome.downloads.download({
          url: item.url,
          filename: `ultimate-downloader/${item.name || `download_${Date.now()}`}`,
          saveAs: false
        });
      } catch (error) {
        console.error('Download error:', error);
      }
    }
  }
}

// Preview media
function previewMedia(index) {
  const item = mediaItems[index];
  if (!item) return;

  if (item.type === 'image') {
    chrome.tabs.create({ url: item.url });
  } else {
    chrome.tabs.create({ url: item.url });
  }
}

// Remove media from list
function removeMedia(index) {
  mediaItems.splice(index, 1);
  updateStats();
  renderMediaList();
  downloadAllBtn.disabled = mediaItems.length === 0;
}

// Clear all media
function clearList() {
  mediaItems = [];
  updateStats();
  renderMediaList();
  downloadAllBtn.disabled = true;
}

// Show error message
function showError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.textContent = message;
  errorDiv.style.cssText = `
    position: fixed;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    background: #f44336;
    color: white;
    padding: 10px 20px;
    border-radius: 8px;
    z-index: 1000;
    animation: slideDown 0.3s ease;
  `;
  document.body.appendChild(errorDiv);

  setTimeout(() => {
    errorDiv.style.animation = 'slideUp 0.3s ease';
    setTimeout(() => errorDiv.remove(), 300);
  }, 3000);
}

// Open settings
function openSettings() {
  chrome.tabs.create({ url: 'chrome://extensions' });
}

// Load settings from storage
function loadSettings() {
  chrome.storage.local.get(['filterImages', 'filterVideos', 'filterAudio', 'filterDocuments', 'minSize'], (result) => {
    if (result.filterImages !== undefined) filterImages.checked = result.filterImages;
    if (result.filterVideos !== undefined) filterVideos.checked = result.filterVideos;
    if (result.filterAudio !== undefined) filterAudio.checked = result.filterAudio;
    if (result.filterDocuments !== undefined) filterDocuments.checked = result.filterDocuments;
    if (result.minSize !== undefined) minSize.value = result.minSize;
  });
}

// Save settings
function saveSettings() {
  chrome.storage.local.set({
    filterImages: filterImages.checked,
    filterVideos: filterVideos.checked,
    filterAudio: filterAudio.checked,
    filterDocuments: filterDocuments.checked,
    minSize: minSize.value
  });
}

// Save settings on change
filterImages.addEventListener('change', saveSettings);
filterVideos.addEventListener('change', saveSettings);
filterAudio.addEventListener('change', saveSettings);
filterDocuments.addEventListener('change', saveSettings);
minSize.addEventListener('change', saveSettings);
