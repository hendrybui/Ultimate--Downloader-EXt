# Ultimate All-Site Image & Video Downloader

A powerful, cross-browser extension that enables users to discover, preview, and download images, videos, audio files, and documents from any webpage with ease. Built with modern web technologies and designed for seamless integration with Chrome, Firefox, Edge, and other Chromium-based browsers.

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Supported File Formats](#supported-file-formats)
- [Installation](#installation)
  - [Development Setup](#development-setup)
  - [Production Installation](#production-installation)
- [Usage Guide](#usage-guide)
  - [Popup Interface](#popup-interface)
  - [Context Menu](#context-menu)
  - [Keyboard Shortcuts](#keyboard-shortcuts)
- [Technical Architecture](#technical-architecture)
  - [Extension Structure](#extension-structure)
  - [Media Detection](#media-detection)
  - [Download Management](#download-management)
  - [State Management](#state-management)
- [Development](#development)
  - [Available Scripts](#available-scripts)
  - [Building for Distribution](#building-for-distribution)
- [Browser Compatibility](#browser-compatibility)
- [Contributing](#contributing)
- [License](#license)

---

## Project Overview

Ultimate All-Site Image & Video Downloader is a Manifest V3 browser extension that provides comprehensive media downloading capabilities. The extension operates through three main components:

1. **Popup Interface** - User-facing UI for scanning, filtering, and downloading media
2. **Background Service Worker** - Handles download operations, context menus, and inter-component communication
3. **Content Script** - Injected into web pages to detect and extract media elements

The extension leverages the Chrome Downloads API for file management and the Scripting API for dynamic content injection, ensuring robust performance across different websites.

---

## Features

### Core Functionality

- **🖼️ Smart Image Detection**
  - Automatically discovers all `<img>` elements on any webpage
  - Detects background images from CSS styles
  - Identifies images within `<picture>` elements with responsive sources
  - Extracts image dimensions and estimates file sizes

- **🎬 Comprehensive Video Detection**
  - Finds all `<video>` elements and their source files
  - Detects embedded videos from YouTube and Vimeo iframes
  - Extracts video duration when available
  - Provides thumbnail previews for streaming platforms

- **🎵 Audio File Discovery**
  - Identifies embedded audio elements on pages
  - Detects audio files linked through anchor tags
  - Supports multiple audio formats and codecs

- **📄 Document Detection**
  - Finds downloadable documents linked on pages
  - Supports Office documents, PDFs, and text files
  - Useful for research and content gathering

### User Interface Features

- **🔍 One-Click Page Scanning**
  - Instantly scans entire page content
  - Shows real-time progress feedback
  - Displays comprehensive statistics (counts by type)

- **🎛️ Advanced Filtering System**
  - Filter by media type: Images, Videos, Audio, Documents
  - Minimum file size filter (in KB)
  - Real-time list updates as filters change
  - Persistent filter preferences across sessions

- **📥 Bulk Download Operations**
  - Download all filtered media with single click
  - Individual download with preview option
  - Organized file naming with automatic folder structure
  - Progress tracking for batch operations

- **🖱️ Context Menu Integration**
  - Right-click on images to download directly
  - Right-click on videos to download directly
  - Right-click on audio to download directly
  - Right-click on links to download files
  - "Download All Media" option for entire page

- **⌨️ Keyboard Shortcuts**
  - `Alt + D` to quickly open extension popup
  - Streamlined workflow for power users

### Data Management

- **💾 Persistent Storage**
  - User preferences saved to local storage
  - Filter settings persist across browser sessions
  - Automatic restoration on extension load

- **📊 Real-Time Statistics**
  - Live count of detected media by type
  - Visual feedback for scan results
  - Empty state messaging for user guidance

---

## Supported File Formats

### Images (17 formats)

| Category | Formats |
|----------|----------|
| **Common** | JPG, JPEG, PNG, GIF, WebP, SVG, BMP, ICO |
| **Advanced** | TIFF, TIF, HEIC, HEIF, AVIF, JXL, APNG, JP2, J2K |

### Videos (16 formats)

| Category | Formats |
|----------|----------|
| **Common** | MP4, WebM, OGG, MOV, AVI, MKV, FLV |
| **Additional** | WMV, M4V, 3GP, MPG, MPEG, TS, MTS, M2TS, RM, RMVB, ASF, DIVX, XVID |

### Audio (13 formats)

| Category | Formats |
|----------|----------|
| **Common** | MP3, WAV, FLAC, AAC, OGG, M4A, WMA, OPUS |
| **Additional** | AIFF, AU, RA, AMR, AC3, DTS |

### Documents (12 formats)

| Category | Formats |
|----------|----------|
| **Office** | PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX |
| **Text** | TXT, RTF, CSV, JSON, XML, HTML, HTM |

---

## Installation

### Development Setup

#### Prerequisites

- Node.js (v14 or higher)
- npm or yarn package manager
- Git (for cloning repository)

#### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Add-web-ext-scaffold-web-ext-init-.
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Generate extension icons** (optional)
   ```bash
   npm run generate-icons
   ```
   This creates PNG icons from the SVG source using the canvas library.

4. **Load extension in development mode**

   **Chrome/Edge/Brave:**
   1. Open `chrome://extensions/` in your browser
   2. Enable "Developer mode" toggle
   3. Click "Load unpacked"
   4. Select the extension directory

   **Firefox:**
   1. Open `about:debugging` in your browser
   2. Click "This Firefox"
   3. Click "Load Temporary Add-on"
   4. Select `manifest.json` from the extension directory

### Production Installation

#### Building for Distribution

1. **Build the extension package**
   ```bash
   npm run build
   ```
   This creates a `.zip` file in the `web-ext-artifacts` directory.

2. **Validate the extension**
   ```bash
   npm run lint
   ```
   Checks for manifest compliance and common issues.

3. **Distribution Options**

   **Chrome Web Store:**
   - Create developer account at [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
   - Upload the `.zip` file
   - Complete store listing and submit for review

   **Firefox Add-ons:**
   - Create developer account at [Firefox Add-ons Developer Hub](https://addons.mozilla.org/developers/)
   - Upload the `.zip` file
   - Complete listing details and submit

   **Edge Add-ons:**
   - Create developer account at [Microsoft Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge/extension/list)
   - Upload the `.zip` file
   - Complete submission process

---

## Usage Guide

### Popup Interface

The popup interface provides a comprehensive media management experience:

#### Main Controls

```
┌─────────────────────────────────────┐
│  📥 Ultimate Downloader            │
│  Download images & videos from any site │
├─────────────────────────────────────┤
│  [🔍 Scan Page] [⬇️ Download All] │
├─────────────────────────────────────┤
│  ☑ Images  ☑ Videos  ☑ Audio  │
│  ☑ Docs     [Min Size: ___ KB]   │
├─────────────────────────────────────┤
│  5 images  2 videos  1 audio  0 docs │
├─────────────────────────────────────┤
│  [Media List]                     │
│  ┌─────────────────────────────┐   │
│  │ [🖼️] filename.jpg      │   │
│  │ IMAGE  1024x768  245KB │   │
│  │ [👁️] [⬇️] [✕]       │   │
│  └─────────────────────────────┘   │
├─────────────────────────────────────┤
│  [Clear List]        [⚙️ Settings] │
└─────────────────────────────────────┘
```

#### Workflow

1. **Scan Page**
   - Click "Scan Page" button
   - Extension injects content script into current tab
   - Content script queries DOM for media elements
   - Results returned and displayed in media list

2. **Filter Results**
   - Toggle checkboxes to show/hide media types
   - Set minimum file size to exclude small files
   - List updates automatically as filters change

3. **Download Media**
   - Click individual download button for single files
   - Click "Download All" for batch operations
   - Files saved to `Downloads/ultimate-downloader/` folder

4. **Preview Content**
   - Click eye icon to open media in new tab
   - Images open directly in browser
   - Videos/audio open in new tab for playback

### Context Menu

Right-click context menu provides quick access:

| Context | Menu Item | Action |
|---------|-------------|--------|
| **Image** | "Download Image" | Downloads image with save dialog |
| **Video** | "Download Video" | Downloads video with save dialog |
| **Audio** | "Download Audio" | Downloads audio with save dialog |
| **Link** | "Download Link" | Downloads linked file |
| **Page** | "Download All Media" | Scans and downloads all media |

### Keyboard Shortcuts

- **Alt + D**: Opens extension popup from any page
- **Escape**: Closes popup (browser default)

---

## Technical Architecture

### Extension Structure

```
ultimate-downloader/
├── manifest.json              # Extension configuration (Manifest V3)
├── popup.html                 # Popup UI structure
├── popup.css                  # Popup styling with gradient theme
├── popup.js                   # Popup logic and state management
├── background.js               # Service worker for background tasks
├── content.js                 # Content script for page scanning
├── icons/                     # Extension icons
│   ├── icon.svg              # SVG source
│   ├── icon16.png            # 16x16 toolbar icon
│   ├── icon32.png            # 32x32 toolbar icon
│   ├── icon48.png            # 48x48 extension management
│   └── icon128.png           # 128x128 store listing
├── scripts/                    # Utility scripts
│   ├── generate-icons.js     # Canvas-based icon generator
│   └── create-placeholder-icons.js  # PNG icon generator
├── package.json                # NPM configuration
├── .gitignore                 # Git ignore rules
├── LICENSE                    # MIT License
└── README.md                  # This file
```

### Media Detection

The content script implements comprehensive media detection through DOM querying:

```javascript
// Image Detection
document.querySelectorAll('img').forEach(img => {
  const url = img.src || img.dataset.src;
  // Extract metadata: dimensions, size, alt text
});

// Background Image Detection
document.querySelectorAll('[style*="background-image"]').forEach(el => {
  // Parse CSS and extract URL
});

// Video Detection
document.querySelectorAll('video').forEach(video => {
  const url = video.src || video.querySelector('source')?.src;
  // Extract metadata: duration, poster
});

// Streaming Platform Detection
document.querySelectorAll('iframe').forEach(iframe => {
  // Detect YouTube/Vimeo embeds
  // Extract video IDs and generate watch URLs
});

// Link Detection
document.querySelectorAll('a[href]').forEach(link => {
  // Check file extensions
  // Categorize by type (image, video, audio, document)
});
```

### Download Management

The background service worker handles all download operations:

```javascript
// Single File Download
chrome.downloads.download({
  url: mediaUrl,
  filename: `ultimate-downloader/${filename}`,
  saveAs: true  // Show save dialog
});

// Batch Download
for (const item of filteredItems) {
  await chrome.downloads.download({
    url: item.url,
    filename: `ultimate-downloader/${item.name}`,
    saveAs: false  // Silent download
  });
}

// Download Monitoring
chrome.downloads.onChanged.addListener((delta) => {
  if (delta.state.current === 'complete') {
    // Track completion
  }
});
```

### State Management

The extension uses Chrome Storage API for persistent settings:

```javascript
// Default Settings
{
  filterImages: true,
  filterVideos: true,
  filterAudio: true,
  filterDocuments: true,
  minSize: 0,
  downloadPath: 'ultimate-downloader'
}

// Load Settings
chrome.storage.local.get(['filterImages', 'filterVideos', ...], (result) => {
  // Restore user preferences
});

// Save Settings
chrome.storage.local.set({
  filterImages: filterImages.checked,
  // ... other settings
});
```

### Inter-Component Communication

Message passing between components:

```javascript
// Popup → Background
chrome.runtime.sendMessage({
  action: 'scanPage',
  tabId: currentTabId
});

// Background → Content Script
chrome.tabs.sendMessage(tabId, {
  action: 'downloadAllMedia'
});

// Response Handling
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scanPage') {
    handleScanPage(request.tabId).then(sendResponse);
    return true; // Keep channel open for async
  }
});
```

---

## Development

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Creates extension package (.zip) for distribution |
| `npm run lint` | Validates extension code and manifest |
| `npm run run` | Runs extension in development mode with auto-reload |
| `npm start` | Alias for `npm run run` |
| `npm run generate-icons` | Generates PNG icons from SVG source |

### Building for Distribution

The extension uses `web-ext` for packaging:

```bash
# Build with source maps
npm run build

# Build without source maps
web-ext build --source-dir=. --artifacts-dir=./dist

# Build for specific browser
web-ext build --target=firefox
```

### Development Workflow

1. Make changes to source files
2. Reload extension in browser (or use `npm run run` for auto-reload)
3. Test functionality on various websites
4. Run `npm run lint` before committing
5. Build and test package before release

---

## Browser Compatibility

| Browser | Version | Manifest | Status |
|---------|---------|-----------|--------|
| **Chrome** | 88+ | V3 | ✅ Fully Supported |
| **Edge** | 88+ | V3 | ✅ Fully Supported |
| **Firefox** | 78+ | V3 | ✅ Fully Supported |
| **Brave** | Latest | V3 | ✅ Fully Supported |
| **Opera** | 74+ | V3 | ✅ Fully Supported |
| **Vivaldi** | Latest | V3 | ✅ Fully Supported |

### API Usage

The extension uses the following Chrome Extension APIs:

- **`chrome.downloads`** - File download management
- **`chrome.storage`** - Persistent data storage
- **`chrome.scripting`** - Content script injection
- **`chrome.tabs`** - Tab and navigation control
- **`chrome.contextMenus`** - Right-click menu integration
- **`chrome.runtime`** - Inter-component messaging

---

## Contributing

We welcome contributions from the community! Please follow these guidelines:

### Getting Started

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Make your changes
4. Commit with clear messages (`git commit -m 'Add amazing feature'`)
5. Push to the branch (`git push origin feature/AmazingFeature`)
6. Open a Pull Request

### Code Style

- Use 2-space indentation
- Follow existing naming conventions
- Add comments for complex logic
- Ensure no console errors in production code
- Test on multiple browsers before submitting

### Testing

- Test on various websites (news, e-commerce, social media)
- Verify all media types are detected correctly
- Test download functionality for different file sizes
- Check filter operations work as expected
- Validate extension works in both development and production modes

### Issue Reporting

When reporting issues, please include:

- Browser version and OS
- Steps to reproduce the issue
- Expected vs actual behavior
- Screenshots or error messages
- Console logs (if applicable)

### Feature Requests

We're open to feature suggestions! Please:

- Check existing issues first
- Describe the use case clearly
- Explain how it would benefit users
- Consider implementation complexity
- Provide examples if possible

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2025 Ultimate Downloader

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense,
and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
```

---

## Acknowledgments

- Built with [web-ext](https://github.com/mozilla/web-ext) by Mozilla
- Icon design inspired by modern download interfaces
- Gradient theme based on contemporary UI trends

## Support

For issues, questions, or suggestions:
- Open an issue on the repository
- Check existing documentation first
- Provide detailed information for faster resolution

---

**Made with ❤️ for the open-source community**
