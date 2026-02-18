// Content script for Ultimate Downloader
// Runs in the context of web pages to detect and interact with media

console.log('Ultimate Downloader content script loaded');

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scanPage') {
    const media = findMediaOnPage();
    sendResponse({ success: true, media });
  }

  if (request.action === 'downloadAllMedia') {
    downloadAllMedia().then(sendResponse);
    return true; // Keep message channel open for async response
  }

  if (request.action === 'getMediaInfo') {
    const media = findMediaOnPage();
    sendResponse({ success: true, media });
  }
});

// Find all media on the current page
function findMediaOnPage() {
  const media = [];
  const seenUrls = new Set();

  // Find images
  document.querySelectorAll('img').forEach(img => {
    const url = img.src || img.dataset.src || img.getAttribute('data-lazy-src');
    if (url && !seenUrls.has(url) && isValidUrl(url)) {
      seenUrls.add(url);
      media.push({
        type: 'image',
        url: url,
        name: getFileName(url),
        size: estimateSize(img),
        width: img.naturalWidth,
        height: img.naturalHeight,
        alt: img.alt || ''
      });
    }
  });

  // Find background images
  document.querySelectorAll('[style*="background-image"]').forEach(el => {
    const style = el.style.backgroundImage;
    const match = style.match(/url\(['"]?([^'"]+)['"]?\)/);
    if (match && match[1] && !seenUrls.has(match[1]) && isValidUrl(match[1])) {
      seenUrls.add(match[1]);
      media.push({
        type: 'image',
        url: match[1],
        name: getFileName(match[1]),
        size: 0,
        isBackground: true
      });
    }
  });

  // Find picture elements
  document.querySelectorAll('picture source').forEach(source => {
    const url = source.srcset || source.dataset.srcset;
    if (url) {
      const urls = url.split(',').map(u => u.trim().split(' ')[0]);
      urls.forEach(u => {
        if (u && !seenUrls.has(u) && isValidUrl(u)) {
          seenUrls.add(u);
          media.push({
            type: 'image',
            url: u,
            name: getFileName(u),
            size: 0
          });
        }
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
        duration: video.duration,
        poster: video.poster
      });
    }
  });

  // Find video elements from iframes (YouTube, Vimeo, etc.)
  document.querySelectorAll('iframe').forEach(iframe => {
    const src = iframe.src;
    
    // YouTube
    if (src && (src.includes('youtube.com') || src.includes('youtu.be'))) {
      const videoId = extractYouTubeId(src);
      if (videoId && !seenUrls.has(videoId)) {
        seenUrls.add(videoId);
        media.push({
          type: 'video',
          url: `https://www.youtube.com/watch?v=${videoId}`,
          name: `YouTube Video - ${videoId}`,
          size: 0,
          isYouTube: true,
          thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
        });
      }
    }

    // Vimeo
    if (src && src.includes('vimeo.com')) {
      const videoId = extractVimeoId(src);
      if (videoId && !seenUrls.has(videoId)) {
        seenUrls.add(videoId);
        media.push({
          type: 'video',
          url: src,
          name: `Vimeo Video - ${videoId}`,
          size: 0,
          isVimeo: true
        });
      }
    }
  });

  // Find links to media files
  document.querySelectorAll('a[href]').forEach(link => {
    const href = link.href;
    const extension = href.split('.').pop().toLowerCase();
    
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'tiff', 'tif', 'heic', 'heif', 'avif', 'jxl', 'apng', 'jp2', 'j2k'];
    const videoExtensions = ['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv', 'flv', 'wmv', 'm4v', '3gp', 'mpg', 'mpeg', 'ts', 'mts', 'm2ts', 'rm', 'rmvb', 'asf', 'divx', 'xvid'];
    const audioExtensions = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma', 'opus', 'aiff', 'au', 'ra', 'amr', 'ac3', 'dts'];
    const documentExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf', 'odt', 'ods', 'odp', 'csv', 'json', 'xml', 'html', 'htm'];

    if (imageExtensions.includes(extension) && !seenUrls.has(href)) {
      seenUrls.add(href);
      media.push({
        type: 'image',
        url: href,
        name: getFileName(href),
        size: 0,
        isLink: true,
        format: extension.toUpperCase()
      });
    }

    if (videoExtensions.includes(extension) && !seenUrls.has(href)) {
      seenUrls.add(href);
      media.push({
        type: 'video',
        url: href,
        name: getFileName(href),
        size: 0,
        isLink: true,
        format: extension.toUpperCase()
      });
    }

    if (audioExtensions.includes(extension) && !seenUrls.has(href)) {
      seenUrls.add(href);
      media.push({
        type: 'audio',
        url: href,
        name: getFileName(href),
        size: 0,
        isLink: true,
        format: extension.toUpperCase()
      });
    }

    if (documentExtensions.includes(extension) && !seenUrls.has(href)) {
      seenUrls.add(href);
      media.push({
        type: 'document',
        url: href,
        name: getFileName(href),
        size: 0,
        isLink: true,
        format: extension.toUpperCase()
      });
    }
  });

  return media;
}

// Download all media found on the page
async function downloadAllMedia() {
  const media = findMediaOnPage();
  let downloaded = 0;
  let failed = 0;

  for (const item of media) {
    if (item.isYouTube || item.isVimeo) {
      // Open in new tab for streaming videos
      chrome.runtime.sendMessage({
        action: 'openTab',
        url: item.url
      });
    } else {
      try {
        await chrome.runtime.sendMessage({
          action: 'downloadMedia',
          url: item.url,
          filename: item.name
        });
        downloaded++;
      } catch (error) {
        console.error('Failed to download:', item.url, error);
        failed++;
      }
    }
  }

  return { success: true, downloaded, failed, total: media.length };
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
  if (element.naturalWidth && element.naturalHeight) {
    return Math.round((element.naturalWidth * element.naturalHeight) / 1000);
  }
  if (element.videoWidth && element.videoHeight) {
    return Math.round((element.videoWidth * element.videoHeight) / 1000);
  }
  return 0;
}

function extractYouTubeId(url) {
  const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match ? match[1] : null;
}

function extractVimeoId(url) {
  const match = url.match(/vimeo\.com\/(\d+)/);
  return match ? match[1] : null;
}

// Observe DOM changes for dynamically loaded content
const observer = new MutationObserver((mutations) => {
  let hasNewContent = false;
  
  mutations.forEach((mutation) => {
    if (mutation.addedNodes.length > 0) {
      hasNewContent = true;
    }
  });

  if (hasNewContent) {
    // Notify background script that new content might be available
    chrome.runtime.sendMessage({
      action: 'contentChanged',
      url: window.location.href
    });
  }
});

// Start observing the document
observer.observe(document.body, {
  childList: true,
  subtree: true
});

// Add keyboard shortcut listener
document.addEventListener('keydown', (e) => {
  // Alt + D to trigger download
  if (e.altKey && e.key === 'd') {
    e.preventDefault();
    chrome.runtime.sendMessage({
      action: 'openPopup'
    });
  }
});

// Log when page is fully loaded
window.addEventListener('load', () => {
  console.log('Ultimate Downloader: Page fully loaded, ready to scan');
});
