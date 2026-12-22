# Analytics Event Catalog

This document is the source of truth for TokenTint analytics event names and payload boundaries.

## Naming rules

- `web_` is reserved for the public website and is sent to Mixpanel.
- `ext_` is reserved for the Chrome extension. Extension events are sent through the first-party website endpoint to Mixpanel when the Mixpanel token is configured.
- Event names use lowercase `snake_case`.
- Do not send colors, project names, page content, browsing history, email addresses, order IDs, activation tokens, or raw URLs as event properties.
- Event properties must describe the action, not the user's content.
- Autocapture and session replay remain disabled.

## Shared properties

| Property | Website | Extension | Notes |
|---|---:|---:|---|
| `platform` | Yes | Yes | `website` or `extension` |
| `product` | Yes | Yes | Always `tokentint` |
| `environment` | Yes | Yes | `production` or `development` |
| `locale` | Yes | Yes | Language only, e.g. `en`, `zh-CN` |
| `app_version` | No | Yes | Extension manifest version only; never user identifiers |
| `$os` | No | Yes | Parsed operating system family, e.g. `Windows`, `macOS`, `Linux` |
| `$browser` | No | Yes | Browser family; currently `Chrome` |
| `$browser_version` | No | Yes | Major browser version only |
| `$device` | No | Yes | Coarse device category; currently `Chrome Extension` |
| `ip` | No | Server-side only | Public client IP used by Mixpanel for approximate geolocation; not shown as a custom property |

## Website events: `web_`

Status: active when `NEXT_PUBLIC_MIXPANEL_TOKEN` is configured and analytics is not disabled.

| Event | Trigger | Properties | Data boundary |
|---|---|---|---|
| `web_page_view` | A public route is viewed | `page_name`, `page_path`, `locale` | Path name only; no query payload or page content |
| `web_cta_click` | An internal CTA is clicked | `cta_id`, `location`, `target_type`, `page_name`, `locale` | CTA label/location only |
| `web_store_click` | Chrome Web Store link is clicked | `store`, `location`, `page_name`, `locale` | Store destination category only |
| `web_language_switch` | Visitor switches language | `from_locale`, `to_locale`, `page_name` | Language codes only |
| `web_external_click` | Mailto or external link is clicked | `destination`, `link_type`, `page_name`, `locale` | Destination category only; do not send email address or full URL |
| `web_faq_expand` | An FAQ answer is opened | `faq_id`, `faq_section` | Current implementation uses the question text as `faq_id`; review before introducing sensitive or user-generated FAQ text |

### Website implementation locations

- Event names: `website/src/lib/analytics-events.ts`
- Mixpanel client: `website/src/lib/analytics.ts`
- Global page/click tracking: `website/src/components/AnalyticsProvider.tsx`
- Language switch tracking: `website/src/components/LanguageToggle.tsx`
- FAQ tracking: `website/src/components/FAQAccordion.tsx`

## Extension events: `ext_`

Status: active when the website analytics token is configured. These events are intentionally limited to feature outcomes and coarse UI actions.

| Event | Trigger | Allowed properties | Explicitly exclude |
|---|---|---|---|
| `ext_popup_open` | Popup opens | `app_version`, `locale` | Active tab URL, page title, browsing history |
| `ext_pick_success` | User successfully picks a color | `format`, `app_version`, `locale` | HEX/RGB/HSL value, page content, URL |
| `ext_pick_error` | User-initiated picking fails | `error_code`, `app_version`, `locale` | Error payloads containing page data |
| `ext_extract_success` | User completes page extraction | `color_count_bucket`, `app_version`, `locale` | Extracted colors, page URL, DOM/CSS content |
| `ext_extract_error` | User-initiated extraction fails | `error_code`, `app_version`, `locale` | Page content, stack traces, URLs |
| `ext_copy_color` | A color format is copied | `format`, `app_version`, `locale` | Copied color value |
| `ext_add_to_project` | A picked color is added to a project | `project_count_bucket`, `app_version`, `locale` | Project name, color value |
| `ext_export` | An export is completed | `format`, `tier`, `app_version`, `locale` | Export content, project name |
| `ext_project_action` | Project is created, renamed, switched, or deleted | `action`, `project_count_bucket`, `tier`, `app_version`, `locale` | Project name, project ID |
| `ext_upgrade_click` | User clicks an upgrade entry point | `location`, `app_version`, `locale` | License token, email, active tab data |
| `ext_license_verify` | License verification completes | `result`, `app_version`, `locale` | Activation token, email, server response body |
| `ext_license_restore` | Reserved for a future user-initiated license restore UI | `result`, `app_version`, `locale` | Email, activation token, server response body |

### Extension implementation boundaries

1. The extension event client uses a single allowlisted event map.
2. The extension analytics endpoint is separate from license endpoints.
3. Analytics is not included in license request payloads.
4. The endpoint forwards only allowlisted properties and disables Mixpanel IP collection.
5. Analytics failures never block picking, extraction, export, licensing, or settings.

## Current state summary

| Surface | Prefix | Events emitted now | Destination |
|---|---|---:|---|
| Public website | `web_` | 6 | Mixpanel, only when configured |
| Chrome extension | `ext_` | 11 | First-party website proxy to Mixpanel, only when configured |

