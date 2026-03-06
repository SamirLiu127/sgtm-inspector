# 🔍 SGTM Inspector

A Chrome extension to inspect Server-Side Google Tag Manager (SGTM) requests sent from your browser.

## Features

- ✅ Auto-detect requests to `/g/collect`, `/mp/collect`, `/j/collect` on non-Google domains
- ✅ Parse GA4 Measurement Protocol parameters with friendly names
- ✅ Real-time request capture with badge counter
- ✅ Detailed parameter inspection
- ✅ Export requests as JSON
- ✅ Works with any SS GTM provider (Stape, Addingwell, Cloud Run, custom)

## Installation

### From Source (Developer Mode)

1. Clone this repository:
   ```bash
   git clone https://github.com/SamirLiu127/sgtm-inspector.git
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" (toggle in top right)

4. Click "Load unpacked" and select the `sgtm-inspector` folder

5. The extension icon will appear in your toolbar

## Usage

1. Navigate to any website using Server-Side GTM
2. Click the SGTM Inspector icon in your toolbar
3. The extension will show all SS GTM requests captured from the page
4. Click on any request to see detailed parameters
5. Use "Export" to download all requests as JSON

## How It Works

The extension monitors all network requests and filters for:
- Endpoints: `/g/collect`, `/mp/collect`, `/j/collect`
- Non-Google domains (to exclude client-side GA4)

This means it captures requests going to your Server-Side GTM container, not the standard Google Analytics endpoints.

## Supported Providers

Works with any Server-Side GTM setup:
- [Stape.io](https://stape.io)
- [Addingwell](https://addingwell.com)
- Google Cloud Run
- Custom infrastructure

## Parameter Reference

| Code | Friendly Name | Description |
|------|---------------|-------------|
| `tid` | measurement_id | GA4 Measurement ID |
| `cid` | client_id | Client ID |
| `sid` | session_id | Session ID |
| `en` | event_name | Event name |
| `dl` | document_location | Page URL |
| `dt` | document_title | Page title |
| `_ss` | session_start | Session start flag |
| `_fv` | first_visit | First visit flag |

## Development

```bash
# Clone the repo
git clone https://github.com/SamirLiu127/sgtm-inspector.git
cd sgtm-inspector

# Load in Chrome as unpacked extension
# Make changes and reload extension to test
```

## Roadmap

- [ ] Custom endpoint configuration
- [ ] Facebook CAPI payload support
- [ ] Request filtering/search
- [ ] Dark mode
- [ ] Firefox support

## License

MIT

## Author

Samir Liu ([@SamirLiu127](https://github.com/SamirLiu127))
