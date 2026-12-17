const test=require('node:test');
const assert=require('node:assert/strict');
const {parse}=require('../rota-text.js');

const shift=(date,start,end,endDate=date)=>({date,start,end,endDate});
test('accepts UK, ISO and named dates, retaining only the personal shift times',()=>{
 for(const row of [
  'Monday 5/1/2026   07:30 - 17:00    Private location',
  '05.01.2026\t7.30\t17.00',
  '05-01-2026,0730,1700',
  '2026-01-05 Shift: 07:30–17:00',
  '5th January, 2026 7:30 am to 5 pm',
  'Mon 05-Jan-2026 7:30A.M. — 5P.M.'
 ])assert.deepEqual(parse(row),{shifts:[shift('2026-01-05','07:30','17:00')],skipped:0},row);
});

test('sorts and deduplicates repeated records while retaining distinct shifts on one day',()=>{
 const text='My rota\r\n2 Sept 2026 1pm - 5pm\r\n\r\n2 Sep 2026 08:00–12:00\n2 September 2026 13:00-17:00\n1/9/2026 12am to 12pm';
 assert.deepEqual(parse(text),{shifts:[
  shift('2026-09-01','00:00','12:00'),
  shift('2026-09-02','08:00','12:00'),
  shift('2026-09-02','13:00','17:00')
 ],skipped:1});
});

test('uses local calendar days for overnight shifts through leap day, DST and New Year',()=>{
 const text='31 Dec 2026\n20:00\n08:00\n28 Feb 2028\n8pm — 7am\n25/10/2026 23:15\n00:00';
 assert.deepEqual(parse(text),{shifts:[
  shift('2026-10-25','23:15','00:00','2026-10-26'),
  shift('2026-12-31','20:00','08:00','2027-01-01'),
  shift('2028-02-28','20:00','07:00','2028-02-29')
 ],skipped:0});
});

test('does not guess missing years, invalid dates or times, ambiguous ranges or cancelled shifts',()=>{
 const rows=[
  '02/04/26 07:00-15:00','02/04 07:00-15:00','29/02/2026 08:00-16:00',
  '31 April 2026 08:00-16:00','1 Jany 2026 08:00-16:00','2026-02-30 08:00-16:00',
  '2 Apr 2026 7-3','2 Apr 2026 07:00 - 3pm','2 Apr 2026 09:00 - 09:00',
  '2 Apr 2026 13pm - 7pm','2 Apr 2026 24:30 - 09:00','2 Apr 2026 12:60–18:30',
  '2 Apr 2026 07:00 - 12:00:50','2 Apr 2026 07:00-12:00, 13:00-15:00',
  '2 Apr 2026 07:00 to 3 Apr 2026 08:00','2 Apr 2026 07:00–12:00 CANCELLED',
  'Annual leave 2 Apr 2026 07:00-15:00','2 Apr 2026 07:00 / 15:00'
 ];
 for(const row of rows)assert.deepEqual(parse(row),{shifts:[],skipped:1},row);
});

test('never carries a date across unrelated or incomplete lines',()=>{
 const text='13/04/2026\n14/04 10:00-14:20\n15/04/2026\nCancelled\n11:00 - 15:00\n16/04/2026\n17/04/2026\n08:00 – 12:00';
 assert.deepEqual(parse(text),{shifts:[shift('2026-04-17','08:00','12:00')],skipped:6});
});

test('bounds input and counts only nonblank rows as skipped',()=>{
 assert.deepEqual(parse('  \n\t\n '),{shifts:[],skipped:0});
 assert.throws(()=>parse(null),/Paste/);
 assert.throws(()=>parse('x'.repeat(128*1024+1)),/smaller/);
});
