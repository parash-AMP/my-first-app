const assert=require('node:assert/strict');
const test=require('node:test');
const F=require('../finance.js');
const bank=require('../finance-pdf-bank.js');
const options={account:'Main GBP',order:'dmy'};
const page=(...lines)=>[{page:1,lines}];
function at(...columns){
 const items=columns.map(([text,x])=>({text,x,width:Math.min(text.length*5,90)}));
 return {text:items.map(item=>item.text).join(' '),items};
}
const heading=at(['Date',20],['Details',99],['Paid out',300],['Paid in',380],['Balance',465]);
const general=at(['Date',20],['Description',99],['Amount (GBP)',340],['Balance (GBP)',465]);

test('positioned debit and credit columns are reconciled without treating balance as payment',()=>{
 const result=bank.statement(page(heading,
  at(['Opening balance',99],['123.45',468]),
  at(['05/11/2026',20],['Example Grocer',99],['12.34',305],['111.11',467]),
  at(['06/11/2026',20],['Employer salary',99],['1,000.00',377],['1,111.11',464]),
  at(['Closing balance',99],['1,111.11',464])),options);
 assert.deepEqual(result.rows.map(r=>[r.date,r.description,r.amount]),[
  ['2026-11-05','Example Grocer',-1234],['2026-11-06','Employer salary',100000]
 ]);
 assert.equal(result.rows[0].source.page,1);
 assert.match(result.rows[0].source.text,/111\.11/);
 assert.deepEqual(result.warnings,[]);
 assert.deepEqual(result.unresolved,[]);
});

test('running balances prove unsigned amounts in either chronological direction',()=>{
 const ascending=bank.statement(page(general,
  at(['Opening balance',100],['100.00',470]),
  at(['2026-11-04',20],['Market',100],['15.00',345],['85.00',470]),
  at(['2026-11-05',20],['Refund',100],['7.50',345],['92.50',470])),options);
 const descending=bank.statement(page(general,
  at(['2026-11-05',20],['Refund',100],['7.50',345],['92.50',470]),
  at(['2026-11-04',20],['Market',100],['15.00',345],['85.00',470]),
  at(['Opening balance',100],['100.00',470])),options);
 assert.deepEqual(ascending.rows.map(r=>r.amount),[-1500,750]);
 assert.deepEqual(descending.rows.map(r=>r.amount),[750,-1500]);
});

test('fails closed when direction is unclear or the balance does not reconcile',()=>{
 const result=bank.statement(page(general,
  at(['2026-11-01',20],['Unknown direction',99],['9.00',345],['100.00',470]),
  at(['2026-11-02',20],['Printed conflict',99],['-5.00',345],['110.00',470]),
  at(['2026-11-03',20],['Explicit debit',99],['-3.00',345],['107.00',470])),options);
 assert.deepEqual(result.rows.map(r=>r.amount),[-300]);
 assert.equal(result.unresolved.length,2);
 assert.match(result.unresolved[0].reason,/paid in or paid out/);
 assert.match(result.unresolved[1].reason,/does not reconcile/);
 assert.match(result.warnings.join(' '),/do not reconcile/);
});

test('an explicit period resolves dates across New Year, never silently choosing an unknown year',()=>{
 const result=bank.statement(page('Statement period: 20 December 2025 to 19 January 2026',heading,
  at(['28 Dec',20],['Cafe',99],['9.00',305]),
  at(['2 Jan',20],['Station',99],['11.18',305])),options);
 assert.deepEqual(result.rows.map(r=>r.date),['2025-12-28','2026-01-02']);
 const ambiguous=bank.statement(page(heading,at(['28 Dec',20],['Cafe',99],['9.00',305])),options);
 assert.equal(ambiguous.rows.length,0);
 assert.equal(ambiguous.unresolved.length,1);
 assert.match(ambiguous.unresolved[0].reason,/full transaction date/);
});

test('preserves repeated payments and matches equivalent CSV row identities',()=>{
 const result=bank.statement(page('Date Description Amount',
  '2026-11-01 Gym -10.00','2026-11-01 Gym -10.00','2026-11-02 Payroll 99.00 CR'),options);
 assert.deepEqual(result.rows.map(row=>[row.amount,row.occurrence]),[[-1000,1],[-1000,2],[9900,1]]);
 const csv=F.statement('Date,Description,Amount\n2026-11-01,Gym,-10.00\n2026-11-01,Gym,-10.00\n2026-11-02,Payroll,99.00',options);
 assert.deepEqual(result.rows.map(F.rowKey),csv.map(F.rowKey));
});

test('no-position debit and credit columns cannot guess an unsigned sum',()=>{
 const result=bank.statement(page('Date Description Money In Money Out','2026-11-02 Direction unknown 4.10'),options);
 assert.equal(result.rows.length,0);
 assert.match(result.unresolved[0].reason,/paid in or paid out/);
});

test('rejects image-only and account currency mismatches and preserves unreadable source rows',()=>{
 assert.throws(()=>bank.statement(page(),options),/no readable text/);
 assert.throws(()=>bank.statement(page('Date Description Amount USD','2026-11-01 Example -10.00'),options),/GBP/);
 const result=bank.statement(page('Date Description Amount GBP','2026-11-01 Foreign transaction 10.00 EUR','2026-11-02 Local card -5.00'),options);
 assert.equal(result.rows.length,1);
 assert.deepEqual(result.unresolved.map(row=>row.source.text),['2026-11-01 Foreign transaction 10.00 EUR']);
});

test('same-date continuation requires printable column evidence',()=>{
 const result=bank.statement([
  {page:1,lines:[heading,at(['05/11/2026',20],['Example Grocer',99],['12.34',305]),at(['Example Cafe',99],['5.40',305])]},
  {page:2,lines:[heading,at(['06/11/2026',20],['Example transport',99],['4.20',305])]}
 ],options);
 assert.deepEqual(result.rows.map(r=>[r.date,r.amount,r.source.page]),[
  ['2026-11-05',-1234,1],['2026-11-05',-540,1],['2026-11-06',-420,2]
 ]);
});

test('transaction columns without a preceding date remain visible for review with location',()=>{
 const result=bank.statement([{page:2,lines:[heading,at(['Example Cafe',99],['5.40',305])]}],options);
 assert.equal(result.rows.length,0);
 assert.equal(result.unresolved.length,1);
 assert.deepEqual(result.unresolved[0].source,{page:2,line:2,text:'Example Cafe 5.40'});
 assert.match(result.unresolved[0].reason,/full transaction date/);
});

test('explicit account currency and inconsistent opening and closing totals are caught',()=>{
 assert.throws(()=>bank.statement(page('Account currency: CHF',heading,at(['05/11/2026',20],['Example',99],['5.00',305])),options),/GBP/);
 const result=bank.statement(page(heading,
  at(['Opening balance',99],['100.00',468]),
  at(['05/11/2026',20],['Example Grocer',99],['5.00',305]),
  at(['Closing balance',99],['80.00',468])),options);
 assert.equal(result.rows.length,1);
 assert.match(result.warnings.join(' '),/do not add up/);
});

test('uses explicit statement ending year for abbreviated UK dates and preserves an unresolved amount',()=>{
 const result=bank.statement(page('Statement period: 1 November – 30 November 2026','Date Description Amount',
   'Thu 5 Nov Unknown direction 4.10'),options);
 assert.equal(result.rows.length,0);
 assert.equal(result.unresolved[0].date,'2026-11-05');
 assert.equal(result.unresolved[0].magnitude,410);
 assert.equal(result.unresolved[0].amount,undefined);
});

test('the printed debit and credit order can identify amounts when every column is present',()=>{
 const result=bank.statement(page('Date Details Paid in Paid out Balance',
   '2026-11-01 Salary 1,000.00 0.00 1,000.00','2026-11-02 Mortgage 0.00 200.00 800.00'),options);
 assert.deepEqual(result.rows.map(row=>row.amount),[100000,-20000]);
 assert.equal(result.reconciliation.verifiedRows,1);
 assert.equal(result.reconciliation.canReviewBatch,false);
 assert.deepEqual(result.unresolved,[]);
});

test('a separate positioned balance cell does not hide a text-combined transaction amount',()=>{
 const result=bank.statement(page(general,
   at(['Opening balance',99],['123.45',468]),
   at(['05/11/2026',20],['Internet transfer 12.34',99],['111.11',467])),options);
 assert.deepEqual(result.rows.map(row=>[row.description,row.amount,row.verified]),[['Internet transfer',-1234,true]]);
 assert.equal(result.reconciliation.canReviewBatch,true);
});

function positioned(y,...columns){
 const row=at(...columns);
 row.items.forEach(item=>{item.y=y;});
 return row;
}

test('joins wrapped descriptions and amounts only from nearby positioned cells',()=>{
 const result=bank.statement(page(heading,
   positioned(20,['Opening balance',99],['100.00',468]),
   positioned(40,['05/11/2026',20],['Example',99]),
   positioned(52,['5.00',305],['95.00',468]),
   positioned(64,['Grocer store',99]),
   positioned(80,['06/11/2026',20],['Example cafe',99],['7.00',305],['88.00',468])),options);
 assert.deepEqual(result.rows.map(row=>[row.description,row.amount]),[['Example Grocer store',-500],['Example cafe',-700]]);
 assert.match(result.rows[0].source.text,/Grocer store/);
 assert.equal(result.reconciliation.canReviewBatch,true);
 assert.equal(result.reconciliation.verifiedRows,2);
});

test('uses both printed subtotals to resolve a single unsigned amount and checks batch coverage',()=>{
 const lines=['Total money in £1,000.00','Total money out £200.00',
   'Date Description Amount','2026-11-01 Payroll 1,000.00','2026-11-02 Mortgage -200.00'];
 const result=bank.statement(page(...lines),options);
 assert.deepEqual(result.rows.map(row=>row.amount),[100000,-20000]);
 assert.equal(result.reconciliation.verifiedRows,0);
 assert.equal(result.reconciliation.canReviewBatch,true);
 assert.equal(result.reconciliation.printedTotalsMatch,true);
 assert.equal(result.reconciliation.creditTotal,100000);
 assert.equal(result.reconciliation.debitTotal,20000);
 assert.equal(result.reconciliation.netTotal,80000);
 assert.equal(result.reconciliation.printedCredits,100000);
 assert.equal(result.reconciliation.printedDebits,20000);

 const mismatched=bank.statement(page('Total money in £1,001.00',...lines.slice(1,3),
   '2026-11-01 Payroll +1,000.00','2026-11-02 Mortgage -200.00'),options);
 assert.equal(mismatched.reconciliation.canReviewBatch,false);
 assert.equal(mismatched.reconciliation.printedTotalsMatch,false);
 assert.match(mismatched.warnings.join(' '),/do not match/);
});

test('pairs stacked Paid In and Paid Out headings by column position',()=>{
 const result=bank.statement(page(
   positioned(10,['Date',20],['Transaction details',99],['Paid',300],['Paid',380],['Balance',465]),
   positioned(20,['Out £',300],['In £',380]),
   positioned(32,['2026-11-04',20],['Grocer',99],['8.50',305],['91.50',468]),
   positioned(45,['2026-11-05',20],['Employer payroll',99],['100.00',377],['191.50',464])),options);
 assert.deepEqual(result.rows.map(row=>row.amount),[-850,10000]);
 assert.equal(result.reconciliation.verifiedRows,1);
 assert.deepEqual(result.unresolved,[]);
});

test('a confirmed shared period resolves abbreviated years without forcing an incorrect date',()=>{
 const lines=page(heading,
   at(['30 Dec 25',20],['Grocer',99],['7.20',305]),
   at(['3 Jan',20],['Coffee',99],['4.40',305]));
 const result=bank.statement(lines,{...options,period:{start:'2025-12-15',end:'2026-01-14'}});
 assert.deepEqual(result.rows.map(r=>r.date),['2025-12-30','2026-01-03']);
 const wrong=bank.statement(lines,{...options,period:{start:'2026-01-01',end:'2026-01-14'}});
 assert.equal(wrong.rows.length,1);
 assert.match(wrong.unresolved[0].reason,/full transaction date/);
 assert.throws(()=>bank.statement(lines,{...options,period:{start:'2026-01-01',end:''}}),/start and end date/);

 const ambiguous=bank.statement(page(heading,at(['30 Dec',20],['Cafe',99],['6.75',305])),{
   ...options,period:{start:'2025-12-30',end:'2026-12-30'}
 });
 assert.equal(ambiguous.rows.length,0);
 assert.equal(ambiguous.unresolved[0].amount,-675);
});

test('headerless signed amounts are accepted only when a reliable anchor identifies them as payments',()=>{
 const result=bank.statement(page(
   'Opening balance £200.00',
   '2026-11-01 Grocer -10.00 190.00',
   '2026-11-02 Employer wages 90.00 CR 280.00'),options);
 assert.deepEqual(result.rows.map(r=>[r.description,r.amount,r.verified]),[['Grocer',-1000,true],['Employer wages',9000,true]]);
 assert.equal(result.reconciliation.canReviewBatch,true);

 const isolated=bank.statement(page(
   '2026-11-01 Unlabelled figure -10.00',
   '2026-11-02 Grocer transaction amount -20.00',
   '2026-11-03 Merchant debit amount +12.00',
   '2026-11-04 This figure is a running balance +100.00'),options);
 assert.deepEqual(isolated.rows.map(r=>r.amount),[-2000]);
 assert.equal(isolated.unresolved[0].amount,-1000);
 assert.match(isolated.unresolved[0].reason,/the payment or the balance/);
 assert.match(isolated.unresolved[1].reason,/payment label disagrees/);
 assert.equal(isolated.unresolved[2].amount,undefined);
});

test('headerless signed rows reconcile to both independent printed subtotals',()=>{
 const result=bank.statement(page(
   'Total payments in £1,200.00','Total payments out £75.00',
   '2026-11-10 Employer payroll 1,200.00 CR',
   '2026-11-11 Groceries 75.00 DR'),options);
 assert.deepEqual(result.rows.map(r=>r.amount),[120000,-7500]);
 assert.equal(result.reconciliation.printedTotalsMatch,true);
 assert.equal(result.reconciliation.canReviewBatch,true);

 const mismatch=bank.statement(page(
   'Total payments in £1,200.00','Total payments out £76.00',
   '2026-11-10 Employer payroll 1,200.00 CR',
   '2026-11-11 Groceries 75.00 DR'),options);
 assert.deepEqual(mismatch.rows,[]);
 assert.equal(mismatch.unresolved.length,2);
});

test('ignores tiny text-layer separators and dates outside the bank transaction columns',()=>{
 const withMarkers=(...cells)=>{
   const row=at(...cells);
   return {
     text:row.items.map(item=>item.text+'.').join(' '),
     items:row.items.flatMap(item=>[item,{text:'.',x:item.x+item.width,width:0.014}])
   };
 };
 const result=bank.statement(page(
   withMarkers(['Date',20],['Details',99],['Paid out',300],['Paid in',380],['Balance',465]),
   withMarkers(['Opening balance',99],['100.00',468]),
   withMarkers(['05/11/2026',20],['Example Grocer',99],['5.00',305],['95.00',468]),
   withMarkers(['06/11/2026',20],['Example employer payroll',99],['20.00',380],['115.00',468]),
   withMarkers(['30/11/2026',310],['Statement issued on this date',400])),options);
 assert.deepEqual(result.rows.map(row=>[row.description,row.amount]),[['Example Grocer',-500],['Example employer payroll',2000]]);
 assert.equal(result.reconciliation.verifiedRows,2);
 assert.deepEqual(result.unresolved,[]);
});
