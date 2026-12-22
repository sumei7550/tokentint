import { NextResponse } from 'next/server';

const MIXPANEL_ENDPOINT = 'https://api.mixpanel.com/track';
const ALLOWED_EVENTS = new Set([
  'ext_popup_open',
  'ext_pick_success',
  'ext_pick_error',
  'ext_extract_success',
  'ext_extract_error',
  'ext_copy_color',
  'ext_add_to_project',
  'ext_export',
  'ext_project_action',
  'ext_upgrade_click',
  'ext_license_verify'
]);
const ALLOWED_PROPERTIES = new Set([
  'app_version',
  'locale',
  'environment',
  'platform',
  'product',
  'tier',
  'format',
  'result',
  'error_code',
  'color_count_bucket',
  'project_count_bucket',
  'location',
  'action',
  '$os',
  '$browser',
  '$browser_version',
  '$device'
]);

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };
}

function getClientIp(request: Request): string | null {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const candidate = forwardedFor?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')?.trim()
    || request.headers.get('cf-connecting-ip')?.trim();

  if (!candidate || candidate === '127.0.0.1' || candidate === '::1') return null;
  if (!/^[0-9a-fA-F:.]+$/.test(candidate)) return null;
  return candidate;
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function POST(request: Request) {
  let body: { event?: unknown; distinct_id?: unknown; properties?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400, headers: corsHeaders() });
  }

  if (typeof body.event !== 'string' || !ALLOWED_EVENTS.has(body.event)) {
    return NextResponse.json({ error: 'Unsupported event' }, { status: 400, headers: corsHeaders() });
  }
  if (typeof body.distinct_id !== 'string' || body.distinct_id.length < 10 || body.distinct_id.length > 100) {
    return NextResponse.json({ error: 'Invalid anonymous id' }, { status: 400, headers: corsHeaders() });
  }

  const sourceProperties = body.properties && typeof body.properties === 'object'
    ? body.properties as Record<string, unknown>
    : {};
  const properties: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(sourceProperties)) {
    if (!ALLOWED_PROPERTIES.has(key)) continue;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      properties[key] = value;
    }
  }

  const token = process.env.MIXPANEL_TOKEN || process.env.NEXT_PUBLIC_MIXPANEL_TOKEN;
  if (!token) return new NextResponse(null, { status: 204, headers: corsHeaders() });
  const clientIp = getClientIp(request);

  try {
    const encoded = Buffer.from(JSON.stringify({
      event: body.event,
      properties: {
        token,
        distinct_id: body.distinct_id,
        ip: clientIp || '0',
        ...properties
      }
    })).toString('base64');
    const response = await fetch(MIXPANEL_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ data: encoded }),
      cache: 'no-store'
    });
    if (!response.ok) return new NextResponse(null, { status: 204, headers: corsHeaders() });
  } catch {
    return new NextResponse(null, { status: 204, headers: corsHeaders() });
  }

  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}
