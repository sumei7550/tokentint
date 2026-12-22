# Privacy Data Map

## Overview

This document maps all data collection, storage, and transmission in TokenTint for privacy compliance (GDPR, CCPA, Chrome Web Store requirements).

## Data Collection Summary

| Category | Data Collected | Purpose | Storage | Transmission |
|----------|----------------|---------|---------|--------------|
| User Content | Colors, project names | Feature functionality | Local browser | None |
| Purchase Data | Email address | License delivery | Server (transient) | Creem (payment processor) |
| License Data | Activation token | Pro feature unlock | Local browser | Server (verify only) |
| Website Analytics | Page, CTA, Store, language, FAQ interaction events | Understand website usage and improve conversion flow | Mixpanel | Mixpanel |
| Extension Analytics | Anonymous feature outcome and coarse UI events | Improve extension features | Local anonymous ID + Mixpanel | First-party proxy, then Mixpanel |

## Detailed Data Inventory

### Extension Data (Local Storage)

**Location:** `chrome.storage.local` (browser profile directory)

**Data Collected:**

1. **Color History**
   - What: Hex color values, timestamps
   - Why: Show recent picks
   - Retention: Last 20 colors, user can clear
   - Access: Extension only

2. **Project Palettes**
   - What: Project names, color values, IDs, timestamps
   - Why: Organize colors
   - Retention: Until user deletes
   - Access: Extension only

3. **Settings**
   - What: Theme preference, default format, locale
   - Why: User preferences
   - Retention: Until user clears data
   - Access: Extension only

4. **Entitlement**
   - What: Pro status, activation token, activation timestamp
   - Why: Unlock Pro features
   - Retention: Until user clears data
   - Access: Extension only

**User Control (current UI):**
- Clear history: History → Clear
- Add and remove colors from project palettes
- Pro: create, rename, switch, and delete project palettes
- Browser-level extension data removal: Chrome → Extensions → TokenTint → Clear data

Backup controls exist in storage utilities but are not exposed in the current
popup; they must not be represented as available user controls until UI is added.

**No sync:** Data is NOT synced to Chrome account

### Website Data (Server-Side)

**Location:** Next.js API routes (Vercel serverless)

**Data Collected:**

1. **Purchase Email**
   - What: Email address provided at checkout
   - Why: Send activation token
   - Retention: Transient (not stored in database)
   - Access: API route, Creem webhook
   - Transmission: To Creem (payment processor)

2. **Order ID**
   - What: Creem order identifier
   - Why: Generate activation token
   - Retention: Transient (in-memory dedup cache, 1 hour)
   - Access: Webhook handler
   - Transmission: Received from Creem

**No database:** We do NOT store:
- User accounts
- Email addresses (long-term)
- Payment details (handled by Creem)
- Tracking cookies for the extension

### Network Requests

**From Extension:**

1. **License Activation**
   - Endpoint: `POST /api/license/verify`
   - Data sent: Activation token
   - Data received: Verification result
   - Frequency: Once per activation
   - Required: Pro features

2. **License Restore**
   - Endpoint: `POST /api/license/restore`
   - Data sent: Email address
   - Data received: Activation token (if found)
   - Frequency: User-initiated only
   - Required: Restore purchase

**From Website:**

1. **Checkout**
   - Endpoint: `POST /api/checkout`
   - Data sent: Email address
   - Data received: Creem checkout URL
   - Frequency: Once per purchase
   - Required: Purchase Pro

2. **Webhook** (Server-to-Server)
   - Endpoint: `POST /api/webhook`
   - Data sent: Order event (from Creem)
   - Data received: None
   - Frequency: Once per order
   - Required: License generation

## Third-Party Services

### Creem (Payment Processor)

**Purpose:** Payment processing  
**Data Shared:** Email, payment information  
**Privacy Policy:** https://creem.io/privacy  
**Our Control:** Minimal (payment processor)

**User Agreement:**
- User enters payment info on Creem's domain
- Creem handles PCI compliance
- We receive webhook notification only

### Vercel (Hosting)

**Purpose:** Website hosting  
**Data Shared:** HTTP requests (IP, user agent)  
**Privacy Policy:** https://vercel.com/legal/privacy-policy  
**Our Control:** Infrastructure only

**No Analytics:**
- Vercel Analytics: NOT enabled
- Vercel Speed Insights: NOT enabled

### Chrome Web Store

**Purpose:** Extension distribution  
**Data Shared:** Installation count (aggregate)  
**Privacy Policy:** https://policies.google.com/privacy  
**Our Control:** Distribution platform

## Website Analytics

The website uses Mixpanel for limited first-party product analytics.

The complete event naming and payload contract is maintained in [ANALYTICS_EVENT_CATALOG.md](ANALYTICS_EVENT_CATALOG.md). Website events use the `web_` prefix and extension events use the `ext_` prefix.

Tracked website events use the `web_` prefix, including:
- `web_page_view`
- `web_cta_click`
- `web_store_click`
- `web_language_switch`
- `web_external_click`
- `web_faq_expand`

Analytics does not intentionally send extension colors, project palettes, page content, browsing history, email addresses, order IDs, activation tokens, or payment details.

The website sends only explicitly defined `web_` events. Autocapture and session replay are disabled. Visitors can contact support to request that future analytics processing stop.

The Chrome extension sends only explicitly defined `ext_` events through the first-party `/api/analytics/extension` endpoint when the Mixpanel token is configured. It stores a random anonymous identifier in `chrome.storage.local` to group events and sends coarse device metadata (operating system family, Chrome major version, and extension device category); it does not derive this identifier or metadata from account, license, browsing, or color data. In production, the first-party proxy may forward the request's public client IP to Mixpanel for approximate city and country fields; local loopback requests use `ip=0` and remain without geolocation. The IP is used only for Mixpanel geolocation processing and is not included as a visible custom event property. Analytics failures are ignored and never block extension features.

## Permissions Justification

### chrome.storage
**Why:** Store colors, projects, settings locally  
**Data Access:** Extension data only (isolated)  
**User Benefit:** Offline functionality, fast access

### activeTab
**Why:** Extract colors from current page (Pro)  
**Data Access:** Only when user clicks "Extract" button  
**User Benefit:** Page color extraction

### scripting
**Why:** Execute color extraction script  
**Data Access:** Only on user-initiated action  
**User Benefit:** Access computed styles

## Data Retention

| Data Type | Retention |
|-----------|-----------|
| Colors/Projects | Until user deletes |
| Settings | Until user clears |
| Entitlement | Until user clears |
| Purchase email | Not stored (transient) |
| Order ID | 1 hour (in-memory) |
| Webhook events | Not stored |

## User Rights (GDPR/CCPA)

### Right to Access
User can export all data:
- Settings → Export Data
- Downloads JSON with all colors, projects, settings

### Right to Deletion
User can delete all data:
- Settings → Clear All Data
- Removes everything from chrome.storage.local

### Right to Portability
Export format is JSON (machine-readable)

### Right to Erasure
No account = no data on servers to erase

## Chrome Web Store Privacy Disclosure

**Required fields:**

1. **Do you collect personal or sensitive user data?**
   - NO (for Free features)
   - YES (email for Pro purchase only)

2. **What data do you collect?**
   - Email address (Pro purchase only)

3. **How is this data used?**
   - Send license activation token
   - License restoration

4. **Is this data shared with third parties?**
   - YES (Creem for payment processing)

5. **Is data collected for advertising?**
   - NO

6. **Is data sold?**
   - NO

## Security Measures

### Extension
- No secrets in code
- License stored encrypted in token
- Local storage only (no sync)
- No eval() or unsafe practices

### Website
- HTTPS only
- Webhook signature verification
- Token encryption (AES-256-GCM)
- Environment variables for secrets
- No SQL (stateless, no SQL injection)

## Compliance Summary

### GDPR Compliance
- ✅ Minimal data collection
- ✅ Clear purpose for each data point
- ✅ User control (export, delete)
- ✅ Website tracking is limited to documented events
- ✅ Data portability (JSON export)
- ✅ Privacy policy available

### CCPA Compliance
- ✅ No sale of personal information
- ✅ Transparency about data collection
- ✅ User can delete data
- ✅ Opt-in for data collection (purchase is opt-in)

### Chrome Web Store Compliance
- ✅ Single purpose extension
- ✅ Minimal permissions
- ✅ Permissions justified
- ✅ Privacy policy linked
- ✅ No obfuscated code
- ✅ No remote code loading

## Contact for Privacy

**Privacy questions:** support@tokentint.xyz

**Data deletion requests:** support@tokentint.xyz

**Privacy policy:** https://www.tokentint.xyz/privacy

## Changes to Data Practices

We will update this document and notify users if:
- New data types collected
- New third-party services added
- Data retention policies change
- New permissions required

Changes will be communicated via:
1. Extension update notes
2. Website privacy policy update
3. Email (for Pro users only)
