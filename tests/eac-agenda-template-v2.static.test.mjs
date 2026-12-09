import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src=readFileSync(new URL('../components/PublicAgendaArt.tsx',import.meta.url),'utf8');

test('Feed agenda continues to derive dates and weekdays from events',()=>{
  assert.match(src,/dayOf\(e\.inicio\)/);
  assert.match(src,/weekDay\(e\.inicio\)/);
  assert.match(src,/clock\(e\.inicio\)/);
});
test('QR is generated from the actual calendar URL',()=>{
  assert.match(src,/qr\.addData\(calendarUrl\)/);
  assert.match(src,/src=\{qrData\}/);
});
test('Monthly feed uses the committed transparent avatar and no multiply blending',()=>{
  assert.match(src,/\/assets\/eac\/eac_avatar_transparente\.png/);
  assert.doesNotMatch(src,/mixBlendMode:'multiply'/);
});
test('Monthly feed has a dedicated non-overlapping date layout',()=>{
  assert.match(src,/function DateBadge/);
  assert.match(src,/top:h\*\.08,height:h\*\.48/);
  assert.match(src,/top:h\*\.64,height:h\*\.23/);
  assert.equal((src.match(/<DateBadge /g)||[]).length,2);
});
test('Render of month uses dynamic month and year',()=>{
  assert.match(src,/month\.toUpperCase\(\)/);
  assert.match(src,/\{year\}/);
});

test('Both card layouts share the time formatter and omit repeated times',()=>{
  assert.match(src,/end&&end!==start\?start\+' às '\+end:start/);
  assert.equal((src.match(/eventTime\(e\)/g)||[]).length,2);
});

test('Public QR and share use the canonical production URL',()=>{
 const page=readFileSync(new URL('../components/PublicEacCalendar.tsx',import.meta.url),'utf8');
 assert.ok(page.includes("const calendarUrl='https://eac-painel-adm-v2.vercel.app/publico/calendario'"));
 assert.ok(page.includes('writeText(calendarUrl)'));
});
