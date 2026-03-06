// SGTM Inspector - Background Service Worker
// Intercepts and stores Server-Side GTM requests

const GOOGLE_DOMAINS = [
  'google-analytics.com',
  'analytics.google.com',
  'googletagmanager.com',
  'google.com',
  'google.co.jp',
  'google.co.uk',
  // Add more Google domains as needed
];

const DEFAULT_ENDPOINTS = [
  '/g/collect',
  '/mp/collect',
  '/j/collect'
];

// Storage for captured requests (per tab)
let capturedRequests = {};

// Check if URL is a Server-Side GTM endpoint
function isSSGTMRequest(url) {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    const pathname = urlObj.pathname;
    
    // Skip if it's a Google domain (that's client-side, not SS)
    const isGoogleDomain = GOOGLE_DOMAINS.some(domain => 
      hostname === domain || hostname.endsWith('.' + domain)
    );
    
    if (isGoogleDomain) {
      return false;
    }
    
    // Check if pathname matches known endpoints
    const isKnownEndpoint = DEFAULT_ENDPOINTS.some(endpoint => 
      pathname.includes(endpoint)
    );
    
    return isKnownEndpoint;
  } catch (e) {
    return false;
  }
}

// Parse GA4 Measurement Protocol payload
function parseGA4Payload(url) {
  try {
    const urlObj = new URL(url);
    const params = new URLSearchParams(urlObj.search);
    
    const parsed = {
      endpoint: urlObj.pathname,
      host: urlObj.hostname,
      timestamp: Date.now(),
      raw: url,
      params: {}
    };
    
    // Common GA4 parameters
    const paramMapping = {
      'v': 'protocol_version',
      'tid': 'measurement_id',
      'gtm': 'gtm_hash',
      'cid': 'client_id',
      'sid': 'session_id',
      'en': 'event_name',
      'ep': 'event_params',
      'up': 'user_properties',
      'dl': 'document_location',
      'dr': 'document_referrer',
      'dt': 'document_title',
      'ul': 'user_language',
      'sr': 'screen_resolution',
      '_p': 'page_id',
      '_s': 'session_hit_count',
      '_ss': 'session_start',
      '_fv': 'first_visit',
      '_nsi': 'new_session_id',
      '_ee': 'external_event',
      'seg': 'session_engaged',
      'tfd': 'time_from_document'
    };
    
    // Extract all parameters
    for (const [key, value] of params) {
      const friendlyName = paramMapping[key] || key;
      parsed.params[friendlyName] = decodeURIComponent(value);
    }
    
    // Extract event name for easy display
    parsed.eventName = parsed.params.event_name || parsed.params.en || 'unknown';
    
    return parsed;
  } catch (e) {
    return {
      error: e.message,
      raw: url
    };
  }
}

// Listen for web requests
chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    if (isSSGTMRequest(details.url)) {
      const parsed = parseGA4Payload(details.url);
      parsed.tabId = details.tabId;
      parsed.requestId = details.requestId;
      
      // Initialize array for this tab if needed
      if (!capturedRequests[details.tabId]) {
        capturedRequests[details.tabId] = [];
      }
      
      // Store request (keep last 100 per tab)
      capturedRequests[details.tabId].push(parsed);
      if (capturedRequests[details.tabId].length > 100) {
        capturedRequests[details.tabId].shift();
      }
      
      // Update badge
      chrome.action.setBadgeText({
        text: String(capturedRequests[details.tabId].length),
        tabId: details.tabId
      });
      chrome.action.setBadgeBackgroundColor({
        color: '#4285f4',
        tabId: details.tabId
      });
      
      // Notify popup if open
      chrome.runtime.sendMessage({
        type: 'NEW_REQUEST',
        data: parsed
      }).catch(() => {
        // Popup not open, ignore
      });
    }
  },
  { urls: ['<all_urls>'] },
  ['requestBody']
);

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_REQUESTS') {
    const tabId = message.tabId;
    sendResponse({
      requests: capturedRequests[tabId] || []
    });
    return true;
  }
  
  if (message.type === 'CLEAR_REQUESTS') {
    const tabId = message.tabId;
    capturedRequests[tabId] = [];
    chrome.action.setBadgeText({
      text: '',
      tabId: tabId
    });
    sendResponse({ success: true });
    return true;
  }
  
  if (message.type === 'GET_ALL_REQUESTS') {
    sendResponse({
      requests: capturedRequests
    });
    return true;
  }
});

// Clean up when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  delete capturedRequests[tabId];
});

console.log('SGTM Inspector: Background service worker started');
