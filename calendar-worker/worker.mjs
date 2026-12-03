const origin = 'https://parash-amp.github.io';
const calendarKey = 'calendar';
const maxBytes = 512 * 1024;
const eventId = /^[a-f0-9]{64}$/;
const tokenPattern = /^[a-f0-9]{64}$/;
const encoder = new TextEncoder();
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

function validDate(value) {
  if (typeof value !== 'string' || !datePattern.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validEvent(event) {
  return event && typeof event.id === 'string' && eventId.test(event.id)
    && typeof event.title === 'string' && event.title.trim() && event.title.length <= 200
    && validDate(event.date) && (event.time === undefined || (
      typeof event.time === 'string' && timePattern.test(event.time)
      && Number.isInteger(event.duration) && event.duration >= 1 && event.duration <= 1440
    ));
}

function escapeText(value) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|[\r\n]/g, '\\n').replace(/[;,]/g, '\\$&');
}

function fold(line) {
  let bytes = 0;
  let result = '';
  for (const character of line) {
    const length = encoder.encode(character).length;
    if (bytes + length > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += character;
    bytes += length;
  }
  return result;
}

const compactTime = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function calendarText(events, publishedAt) {
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AMP//Calendar//EN','X-WR-CALNAME:AMP'];
  for (const event of events) {
    const day = event.date.replaceAll('-', '');
    const timing = event.time ? [
      'DTSTART:' + day + 'T' + event.time.replace(':', '') + '00',
      'DURATION:PT' + event.duration + 'M'
    ] : [
      'DTSTART;VALUE=DATE:' + day,
      'DTEND;VALUE=DATE:' + compactTime(new Date(Date.parse(event.date) + 86400000)).slice(0,8)
    ];
    lines.push('BEGIN:VEVENT','UID:' + event.id + '@amp-calendar',
      'DTSTAMP:' + compactTime(new Date(publishedAt)), ...timing,
      'SUMMARY:' + escapeText(event.title),'END:VEVENT');
  }
  return lines.map(fold).join('\r\n') + '\r\nEND:VCALENDAR\r\n';
}

async function matches(value, secret) {
  if (!value || !secret || !tokenPattern.test(value) || !tokenPattern.test(secret)) return false;
  const [a,b] = await Promise.all([value,secret].map(token => crypto.subtle.digest('SHA-256',encoder.encode(token))));
  let different = 0;
  for (let index = 0; index < 32; index++) different |= new Uint8Array(a)[index] ^ new Uint8Array(b)[index];
  return different === 0;
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const headers = {'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
    const reply = (status, body = null) => new Response(body, {status, headers});
    const readToken = path.match(/^\/feed\/([a-f0-9]{64})\.ics$/)?.[1];
    if (request.method === 'GET' && await matches(readToken, env.READ_TOKEN)) {
      const stored = await env.AMP_CALENDAR.get(calendarKey, 'json');
      headers['Content-Type'] = 'text/calendar; charset=utf-8';
      return reply(200, calendarText(stored?.events || [], stored?.publishedAt || 0));
    }
    if (path !== '/sync' || request.headers.get('Origin') !== origin) return reply(404);
    Object.assign(headers, {'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'PUT, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Vary':'Origin'});
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'PUT') return reply(405);
    if (!await matches(request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1], env.WRITE_TOKEN)) return reply(401);
    if (Number(request.headers.get('Content-Length')) > maxBytes || !request.body) return reply(413);
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0, body = '';
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return reply(413);
      }
      body += decoder.decode(value,{stream:true});
    }
    let incoming;
    try {incoming = JSON.parse(body + decoder.decode())} catch {return reply(400)}
    if (!Array.isArray(incoming) || incoming.length > 2000 || !incoming.every(validEvent)
      || new Set(incoming.map(event => event.id)).size !== incoming.length) return reply(400);
    const events = incoming.map(({id,title,date,time,duration}) => ({id,title,date,time,duration}));
    await env.AMP_CALENDAR.put(calendarKey, JSON.stringify({events,publishedAt:Date.now()}));
    return reply(204);
  }
};
