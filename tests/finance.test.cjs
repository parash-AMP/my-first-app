const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('../finance.js');

const parse=(text,account='Main')=>F.statement(text,{account,order:'dmy'});
const statements=[
 'Date,Description,Money In,Money Out,Currency',
 '05/09/2026,"Broadband, UK",,32.00,GBP',
 '05/10/2026,"Broadband, UK",,32.00,GBP',
 '05/11/2026,"Broadband, UK",,32.00,GBP',
 '05/11/2026,High Street rent,"1,200.00",,GBP',
 '09/11/2026,Home mortgage,,825.01,GBP',
 '09/11/2026,Grocer,,5.11,GBP',
 '09/11/2026,Grocer,,5.11,GBP'
].join('\r\n');
const property=()=>({properties:[{id:12,name:'High Street'}],transactions:[
 {id:'manual',propertyId:12,date:'2026-11-05',type:'income',category:'Rent received',amount:1200,legacy:'unchanged'}
]});

test('statement review separates personal rows and links manual property records without double counting',()=>{
 const original=property();
 const draft=parse(statements);
 const rows=draft.map(row=>({row,category:row.category,destination:
  row.amount>0?'link:manual':row.description==='Home mortgage'?'property:12':'personal'}));
 const result=F.applyStatement(original,F.empty(),rows,()=>'mortgage-1');
 assert.equal(result.added,7);
 assert.deepEqual(result.transactions[0],original.transactions[0]);
 assert.equal(original.transactions.length,1);
 assert.equal(result.transactions[1].amount,825.01);
 assert.equal(result.transactions[1].propertyId,12);
 assert.equal(result.finance.rows.filter(row=>row.scope==='personal').length,5);
 const configured={...original,transactions:result.transactions};
 assert.deepEqual(F.timeline(F.ledger(configured,result.finance,'property','12'),'2026-11',1),[
  {month:'2026-11',income:120000,mortgage:82501,other:0,net:37499,count:2}
 ]);
 const repeat=F.recurring(result.finance.rows,'2026-11');
 assert.equal(repeat.length,1);
 assert.equal(repeat[0].description,'Broadband, UK');
 assert.equal(repeat[0].amount,3200);
 const reimport=F.applyStatement(configured,result.finance,rows,()=>{throw Error('duplicate');});
 assert.equal(reimport.added,0);
 assert.equal(reimport.skipped,7);
 assert.deepEqual(reimport.transactions,result.transactions);
});

test('CSV rejects ambiguous or malformed financial values instead of silently dropping rows',()=>{
 assert.throws(()=>parse('Date,Description,Amount\n31/02/2026,Groceries,-10.00'),/calendar date/);
 assert.throws(()=>parse('Date,Description,Amount,Currency\n01/02/2026,Groceries,-10,EUR'),/GBP/);
 assert.throws(()=>parse('Date,Description,Amount\n01/02/2026,"Groceries,-10'),/open quote/);
 assert.throws(()=>parse('Date,Description,Amount\n01/02/2026,Groceries,5.011'),/decimal places/);
 assert.equal(parse('Date,Description,Amount\n2026-11-01,Groceries,(10.15)')[0].amount,-1015);
 assert.equal(F.statement('Date,Description,Amount\n11/02/2026,Groceries,-1',{account:'Main',order:'mdy'})[0].date,'2026-11-02');
});

test('latest taxable pay and PAYE are selected per employer and UK tax year',()=>{
 let finance=F.empty();
 const add=(employer,date,taxableYtd,payeYtd)=>{finance=F.upsertDocument(finance,'payslip',{employer,date,taxableYtd,payeYtd});};
 add('Job A','2026-04-05','12000','400');
 add('Job A','2026-05-30','5000','200');
 add('job a','2026-06-30','7500','300');
 add('Job B','2026-06-30','1000','100');
 assert.equal(F.taxYear('2026-04-05'),'2025');
 assert.equal(F.taxYear('2026-04-06'),'2026');
 assert.equal(F.payroll(finance,'2026').reduce((sum,r)=>sum+r.taxableYtd,0),850000);
 assert.equal(F.payroll(finance,'2026').reduce((sum,r)=>sum+r.payeYtd,0),40000);
 assert.throws(()=>F.upsertDocument(finance,'payslip',{employer:'Job A',date:'2026-06-30',taxableYtd:'7500',payeYtd:'300',annualPay:'5000'}),/Invalid finance payslips/);
 const mortgage=F.documentFields('Lender,Date,Balance,Payment,Rate,Year,AnnualInterest\nBank,30/11/2026,150000,800,4.2,2026,6000','mortgage');
 finance=F.upsertDocument(finance,'mortgage',mortgage,12);
 assert.equal(finance.mortgages[0].annualInterest,600000);
 assert.equal(finance.mortgages[0].propertyId,12);
});
