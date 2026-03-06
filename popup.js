// SGTM Inspector - Popup Script

let currentTabId = null;
let requests = [];

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
  // Get current tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTabId = tab.id;
  
  // Load existing requests
  await loadRequests();
  
  // Set up event listeners
  document.getElementById('clearBtn').addEventListener('click', clearRequests);
  document.getElementById('exportBtn').addEventListener('click', exportRequests);
  document.getElementById('backBtn').addEventListener('click', showList);
  
  // Listen for new requests
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'NEW_REQUEST' && message.data.tabId === currentTabId) {
      requests.push(message.data);
      renderRequests();
    }
  });
});

// Load requests from background
async function loadRequests() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'GET_REQUESTS', tabId: currentTabId },
      (response) => {
        requests = response?.requests || [];
        renderRequests();
        resolve();
      }
    );
  });
}

// Render request list
function renderRequests() {
  const listEl = document.getElementById('requestList');
  const countEl = document.getElementById('requestCount');
  const endpointEl = document.getElementById('endpointInfo');
  
  countEl.textContent = `${requests.length} request${requests.length !== 1 ? 's' : ''}`;
  
  // Get unique endpoints
  const endpoints = [...new Set(requests.map(r => r.host))];
  endpointEl.textContent = endpoints.length > 0 ? `→ ${endpoints.join(', ')}` : '';
  
  if (requests.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <p>No Server-Side GTM requests detected yet.</p>
        <p class="hint">Requests to <code>/g/collect</code> or <code>/mp/collect</code> on non-Google domains will appear here.</p>
      </div>
    `;
    return;
  }
  
  // Render requests (newest first)
  listEl.innerHTML = requests
    .slice()
    .reverse()
    .map((req, idx) => {
      const realIdx = requests.length - 1 - idx;
      const time = new Date(req.timestamp).toLocaleTimeString();
      const eventName = req.eventName || 'unknown';
      const measurementId = req.params?.measurement_id || req.params?.tid || '-';
      
      return `
        <div class="request-item" data-index="${realIdx}">
          <div class="request-main">
            <span class="event-name">${escapeHtml(eventName)}</span>
            <span class="measurement-id">${escapeHtml(measurementId)}</span>
          </div>
          <div class="request-meta">
            <span class="host">${escapeHtml(req.host)}</span>
            <span class="time">${time}</span>
          </div>
        </div>
      `;
    })
    .join('');
  
  // Add click listeners
  listEl.querySelectorAll('.request-item').forEach(item => {
    item.addEventListener('click', () => {
      const idx = parseInt(item.dataset.index);
      showDetail(requests[idx]);
    });
  });
}

// Show request detail
function showDetail(request) {
  document.getElementById('requestList').classList.add('hidden');
  document.getElementById('requestDetail').classList.remove('hidden');
  document.getElementById('detailTitle').textContent = request.eventName || 'Request Details';
  
  const contentEl = document.getElementById('detailContent');
  
  // Build detail view
  let html = `
    <div class="detail-section">
      <h3>Overview</h3>
      <table class="detail-table">
        <tr><td>Event Name</td><td>${escapeHtml(request.eventName || '-')}</td></tr>
        <tr><td>Host</td><td>${escapeHtml(request.host)}</td></tr>
        <tr><td>Endpoint</td><td>${escapeHtml(request.endpoint)}</td></tr>
        <tr><td>Time</td><td>${new Date(request.timestamp).toLocaleString()}</td></tr>
      </table>
    </div>
    
    <div class="detail-section">
      <h3>Parameters</h3>
      <table class="detail-table">
  `;
  
  // Sort parameters for consistent display
  const sortedParams = Object.entries(request.params || {}).sort((a, b) => a[0].localeCompare(b[0]));
  
  for (const [key, value] of sortedParams) {
    html += `<tr><td>${escapeHtml(key)}</td><td class="value">${escapeHtml(String(value))}</td></tr>`;
  }
  
  html += `
      </table>
    </div>
    
    <div class="detail-section">
      <h3>Raw URL</h3>
      <div class="raw-url">${escapeHtml(request.raw)}</div>
    </div>
  `;
  
  contentEl.innerHTML = html;
}

// Show list view
function showList() {
  document.getElementById('requestList').classList.remove('hidden');
  document.getElementById('requestDetail').classList.add('hidden');
}

// Clear requests
async function clearRequests() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'CLEAR_REQUESTS', tabId: currentTabId },
      () => {
        requests = [];
        renderRequests();
        showList();
        resolve();
      }
    );
  });
}

// Export requests as JSON
function exportRequests() {
  if (requests.length === 0) {
    alert('No requests to export');
    return;
  }
  
  const data = {
    exported_at: new Date().toISOString(),
    tab_url: '', // Will be filled
    requests: requests
  };
  
  // Get current tab URL
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    data.tab_url = tabs[0]?.url || '';
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `sgtm-requests-${Date.now()}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
  });
}

// Escape HTML to prevent XSS
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
