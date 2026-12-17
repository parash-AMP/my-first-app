const test=require('node:test');
const assert=require('node:assert/strict');
const {parse}=require('../rota-ical.js');
const calendar=(...items)=>['BEGIN:VCALENDAR','VERSION:2.0',...items,'END:VCALENDAR'].join('\r\n');
const event=(...fields)=>['BEGIN:VEVENT',...fields,'END:VEVENT'].join('\r\n');
const day=event('DTSTART:20260601T080000','DTEND:20260601T170000');
const expected={date:'2026-06-01',start:'08:00',endDate:'2026-06-01',end:'17:00'};

test('projects times alone, unfolds lines, ignores alarms and timezone definitions, sorts and deduplicates',()=>{
  const feed=calendar(
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE','TZID:Europe/London','BEGIN:DAYLIGHT','RRULE:FREQ=YEARLY','END:DAYLIGHT','END:VTIMEZONE',
    event('UID:private','SUMMARY:Sensitive','LOCATION:Secret','DESCRIPTION:Personal',
      'DTSTART;TZID="GMT Standard Time":20260601T21\r\n 3000','DTEND;TZID=Europe/London:20260602T070000',
      'BEGIN:VALARM','DURATION:PT15M','END:VALARM'),
    day,day,event('DTSTART:20260601T070000Z','DURATION:PT9H')
  );
  assert.deepEqual(parse('\uFEFF'+feed+'\r\n'),{shifts:[expected,
    {date:'2026-06-01',start:'21:30',endDate:'2026-06-02',end:'07:00'}],skipped:0});
});

test('uses UK dates and times all year, including midnight rollover and both clock changes',()=>{
  const result=parse(calendar(
    event('DTSTART:20260101T090000Z','DTEND:20260101T120000Z'),
    event('DTSTART;TZID=UTC:20260531T230000','DURATION:PT8H30M'),
    event('DTSTART;TZID=Europe/London:20260329T003000','DURATION:PT120M'),
    event('DTSTART:20261025T003000','DURATION:PT10800S')
  ));
  assert.deepEqual(result.shifts,[
    {date:'2026-01-01',start:'09:00',endDate:'2026-01-01',end:'12:00'},
    {date:'2026-03-29',start:'00:30',endDate:'2026-03-29',end:'03:30'},
    {date:'2026-06-01',start:'00:00',endDate:'2026-06-01',end:'08:30'},
    {date:'2026-10-25',start:'00:30',endDate:'2026-10-25',end:'02:30'}
  ]);
});

test('separates an empty snapshot or cancellation from an all-day entry',()=>{
  const cancelled=event('UID:private','STATUS:CANCELLED');
  assert.deepEqual(parse(calendar()),{shifts:[],skipped:0});
  assert.deepEqual(parse(calendar(cancelled)),{shifts:[],skipped:0});
  assert.deepEqual(parse(calendar(cancelled,event('DTSTART;VALUE=DATE:20260605','DTEND;VALUE=DATE:20260606'),day)),
    {shifts:[expected],skipped:1});
});

test('stale UID revisions never bring back cancelled shifts',()=>{
  const shift=(seq,time)=>event('UID:same','SEQUENCE:'+seq,'DTSTART:20260601T'+time+'0000','DTEND:20260601T170000');
  const removed=event('UID:same','SEQUENCE:2','STATUS:CANCELLED');
  for(const items of [[shift(1,'09'),removed],[removed,shift(1,'09')],[removed,shift(2,'08')]]){
    assert.deepEqual(parse(calendar(...items)),{shifts:[],skipped:0});
  }
  assert.deepEqual(parse(calendar(shift(3,'08'),removed)),{shifts:[expected],skipped:0});
  assert.deepEqual(parse(calendar(shift(3,'08'),shift(1,'09'))),{shifts:[expected],skipped:0});
  const stamp=(item,n)=>item.replace('UID:same','UID:same\r\nDTSTAMP:2026050'+n+'T091000Z');
  assert.deepEqual(parse(calendar(stamp(removed,2),stamp(shift(2,'08'),1))),{shifts:[],skipped:0});
  assert.deepEqual(parse(calendar(stamp(shift(2,'08'),2),stamp(removed,1))),{shifts:[expected],skipped:0});
  assert.deepEqual(parse(calendar(removed,stamp(shift(2,'08'),1))),{shifts:[],skipped:0});
});

test('rejects bad envelopes, login pages, partial snapshots and oversized input',()=>{
  for(const input of [null,'','BEGIN:VCALENDAR\r\nEND:VCALENDAR','<html>Sign in</html>',calendar(day).slice(0,-3),calendar(day,calendar()),
    calendar('BEGIN:VEVENT'),calendar('END:VEVENT'),calendar('BEGIN:VEVENT','END:VTODO'),calendar('BEGIN:VTODO','END:VTODO'),
    calendar('METHOD:CANCEL',day),calendar(day,'no colon'),calendar('SUMMARY:'+'x'.repeat(1024*1024)),
    calendar(...Array(2001).fill(day))]){
    assert.throws(()=>parse(input),/calendar/i);
  }
});

test('rejects a whole snapshot on bad timed shifts, recurrence or unknown zones without exposing raw input',()=>{
  const start='DTSTART:20260601T080000',end='DTEND:20260601T170000';
  const badEvents=[
    [start], [end], [start,start,end], [start,end,'DURATION:PT8H'], [start,'DURATION:PT0M'],
    [start,'DURATION:PT99999999H'],[start,'DTEND:20260601T070000'], [start,'DTEND:20260602T180000'],
    ['DTSTART:20260230T090000',end], ['DTSTART:20260601T246000',end], ['DTSTART:20260329T013000','DURATION:PT4H'],
    ['DTSTART;VALUE=DATE:20260230'],['DTSTART;VALUE=DATE:20260601',end],['DTSTART;TZID=America/New_York:20260601T080000',end],
    ...['RRULE','RDATE','EXDATE','RECURRENCE-ID'].map(key=>[start,end,key+':private'])
  ];
  for(const fields of badEvents){
    assert.throws(()=>parse(calendar(day,event('UID:private',...fields))),error=>
      !/private|New_York/.test(error.message)&&/calendar|shift|rota/i.test(error.message));
  }
});
