// Background service worker for Ultimate Downloader

// Install event
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Ultimate Downloader installed');
    // Set default settings
    chrome.storage.local.set({
      filterImages: true,
      filterVideos: true,
      filterAudio: true,
      filterDocuments: true,
      minSize: 0,
      downloadPath: 'ultimate-downloader'
    });
  } else if (details.reason === 'update') {
    console.log('Ultimate Downloader updated to version', chrome.runtime.getManifest().version);
  }
});

// Handle download events
chrome.downloads.onChanged.addListener((delta) => {
  if (delta.state && delta.state.current === 'complete') {
    console.log('Download completed:', delta);
  }
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scanPage') {
    handleScanPage(request.tabId).then(sendResponse);
    return true; // Keep message channel open for async response
  }

  if (request.action === 'downloadMedia') {
    handleDownloadMedia(request.url, request.filename).then(sendResponse);
    return true;
  }

  if (request.action === 'getSettings') {
    chrome.storage.local.get(['filterImages', 'filterVideos', 'filterAudio', 'filterDocuments', 'minSize', 'downloadPath'], (result) => {
      sendResponse(result);
    });
    return true;
  }

  if (request.action === 'saveSettings') {
    chrome.storage.local.set(request.settings, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// Handle page scan
async function handleScanPage(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: findMediaOnPage
    });
    return { success: true, media: results[0]?.result || [] };
  } catch (error) {
    console.error('Error scanning page:', error);
    return { success: false, error: error.message };
  }
}

// Handle media download
async function handleDownloadMedia(url, filename) {
  try {
    const downloadId = await chrome.downloads.download({
      url: url,
      filename: `ultimate-downloader/${filename}`,
      saveAs: false
    });
    return { success: true, downloadId };
  } catch (error) {
    console.error('Download error:', error);
    return { success: false, error: error.message };
  }
}

// Context menu for quick download
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'downloadImage',
    title: 'Download Image',
    contexts: ['image']
  });

  chrome.contextMenus.create({
    id: 'downloadVideo',
    title: 'Download Video',
    contexts: ['video']
  });

  chrome.contextMenus.create({
    id: 'downloadAudio',
    title: 'Download Audio',
    contexts: ['audio']
  });

  chrome.contextMenus.create({
    id: 'downloadLink',
    title: 'Download Link',
    contexts: ['link']
  });

  chrome.contextMenus.create({
    id: 'downloadAllMedia',
    title: 'Download All Media from Page',
    contexts: ['page']
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab) return;

  switch (info.menuItemId) {
    case 'downloadImage':
      if (info.srcUrl) {
        const filename = getFilenameFromUrl(info.srcUrl);
        await chrome.downloads.download({
          url: info.srcUrl,
          filename: `ultimate-downloader/${filename}`,
          saveAs: true
        });
      }
      break;

    case 'downloadVideo':
      if (info.srcUrl) {
        const filename = getFilenameFromUrl(info.srcUrl);
        await chrome.downloads.download({
          url: info.srcUrl,
          filename: `ultimate-downloader/${filename}`,
          saveAs: true
        });
      }
      break;

    case 'downloadAudio':
      if (info.srcUrl) {
        const filename = getFilenameFromUrl(info.srcUrl);
        await chrome.downloads.download({
          url: info.srcUrl,
          filename: `ultimate-downloader/${filename}`,
          saveAs: true
        });
      }
      break;

    case 'downloadLink':
      if (info.linkUrl) {
        const filename = getFilenameFromUrl(info.linkUrl);
        await chrome.downloads.download({
          url: info.linkUrl,
          filename: `ultimate-downloader/${filename}`,
          saveAs: true
        });
      }
      break;

    case 'downloadAllMedia':
      // Send message to content script to scan and download
      chrome.tabs.sendMessage(tab.id, { action: 'downloadAllMedia' });
      break;
  }
});

// Helper function to extract filename from URL
function getFilenameFromUrl(url) {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;
    const filename = pathname.split('/').pop();
    return filename || `download_${Date.now()}`;
  } catch {
    return `download_${Date.now()}`;
  }
}

// Function to be injected into pages (same as in popup.js)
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
  if (element.naturalWidth && element.naturalHeight) {
    return Math.round((element.naturalWidth * element.naturalHeight) / 1000);
  }
  return 0;
}

function extractYouTubeId(url) {
  const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match ? match[1] : null;
}
