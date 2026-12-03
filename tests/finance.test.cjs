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

test('PDF review requires confirmation and validates edited direction, dates and destinations',()=>{
 const draft=[
  {account:'Main',date:'2026-11-09',description:'Salary',amount:200000,occurrence:1},
  {account:'Main',date:'2026-11-09',description:'Mortgage',amount:null,occurrence:1},
  {account:'Main',date:'',description:'',amount:null,occurrence:1}
 ];
 const fields={
  pdfChecked:'on',
  destination_0:'personal',date_0:'2026-11-09',description_0:'Salary',amount_0:'2000',direction_0:'in',category_0:'Employment income',
  destination_1:'property:12',date_1:'2026-11-09',description_1:'Mortgage',amount_1:'800',direction_1:'out',category_1:'Mortgage payment',
  destination_2:'skip'
 };
 assert.throws(()=>F.reviewPdfRows(draft,{...fields,pdfChecked:''}),/Confirm/);
 assert.throws(()=>F.reviewPdfRows(draft,{...fields,direction_1:''}),/PDF row 2/);
 assert.throws(()=>F.reviewPdfRows(draft,{...fields,date_1:'2026-11-31'}),/PDF row 2/);
 const entries=F.reviewPdfRows(draft,fields);
 const result=F.applyStatement(property(),F.empty(),entries,()=>'mortgage-pdf');
 assert.equal(result.added,2);
 assert.equal(result.skipped,1);
 assert.equal(result.finance.rows[0].category,'Employment income');
 assert.equal(result.transactions[1].amount,800);
 assert.throws(()=>F.applyStatement(property(),F.empty(),[{...entries[0],destination:'property:12'}],()=> 'x'),/Everyday spending/);
 assert.throws(()=>F.applyStatement(property(),F.empty(),[{...entries[1],row:{...entries[1].row,amount:80000}}],()=> 'x'),/money out/);
});

test('statement suggestions use recorded lender and payroll evidence without choosing a destination',()=>{
 const portfolio={properties:[{id:12,name:'High Street',payment:800,lender:'Example Bank'}],transactions:[]};
 const finance=F.upsertDocument(F.empty(),'payslip',{employer:'Example Employer',date:'2026-11-30',taxableYtd:'15000',payeYtd:'1000'});
 const makeRow=(description,amount)=>({account:'Main',description,amount});
 assert.deepEqual(F.pdfSuggestion(portfolio,finance,makeRow('EXAMPLE BANK DIRECT DEBIT',-80000)),{category:'Mortgage payment',propertyName:'High Street'});
 assert.deepEqual(F.pdfSuggestion(portfolio,finance,makeRow('EXAMPLE EMPLOYER',200000)),{category:'Employment income',propertyName:''});
 assert.deepEqual(F.pdfSuggestion(portfolio,finance,makeRow('EXAMPLE BANK DIRECT DEBIT',-82500)),{category:'Other',propertyName:''});
 portfolio.properties.push({id:13,name:'Other House',payment:800,lender:'Example Bank'});
 assert.deepEqual(F.pdfSuggestion(portfolio,finance,makeRow('EXAMPLE BANK DIRECT DEBIT',-80000)),{category:'Mortgage payment',propertyName:''});
});

test('PDF placement prefills an unambiguous mortgage, payroll and the selected fallback only',()=>{
 const portfolio={properties:[{id:12,name:'High Street',lender:'Example Bank',payment:800}],transactions:[]};
 const finance=F.empty();
 const row=(description,amount)=>({account:'Main',date:'2026-11-18',description,amount});
 assert.equal(F.statementPlacement(portfolio,finance,row('EXAMPLE BANK DIRECT DEBIT',-80000),'personal').destination,'property:12');
 assert.equal(F.statementPlacement(portfolio,finance,row('PAYROLL SALARY',240000),'property:12').destination,'personal');
 assert.equal(F.statementPlacement(portfolio,finance,row('Grocer',-2250),'personal').destination,'personal');
 assert.equal(F.statementPlacement(portfolio,finance,row('Grocer',-2250),'review').destination,'');
 assert.equal(F.statementPlacement(portfolio,finance,{...row('PAYROLL SALARY',240000),reason:'Check scan'},'personal').destination,'');
 portfolio.properties.push({id:13,name:'Second home',lender:'Example Bank',payment:800});
 assert.equal(F.statementPlacement(portfolio,finance,row('EXAMPLE BANK DIRECT DEBIT',-80000),'personal').destination,'');
 portfolio.transactions.push({id:'tx',propertyId:12,date:'2026-11-18',type:'expense',category:'Mortgage payment',amount:800,note:'Example Bank Direct Debit'});
 assert.equal(F.statementPlacement(portfolio,finance,row('EXAMPLE BANK DIRECT DEBIT',-80000),'personal').destination,'link:tx');
});

test('structured bank exports handle UK named dates, Value headings and explicit debit or credit',()=>{
 const csv=[
  'Date,Transaction Type,Name,Value,Balance',
  '05 November 2026,CR,Payroll salary,2400.00,3100.00',
  '06 Nov 2026,Direct Debit,Example Mortgage,800.00,2300.00',
  '07-Nov-2026,DEB,Grocer,-25.00,2275.00'
 ].join('\n');
 const rows=parse(csv);
 assert.deepEqual(rows.map(({date,amount,category})=>[date,amount,category]),[
  ['2026-11-05',240000,'Employment income'],
  ['2026-11-06',-80000,'Mortgage payment'],
  ['2026-11-07',-2500,'Groceries']
 ]);
 assert.throws(()=>parse('Date,Description,Amount,Direction\n2026-11-01,Example,-12,Credit'),/conflicts/);
 assert.throws(()=>parse('Date,Description,Amount,Debit,Credit\n2026-11-01,Example,-12,4,8'),/Both/);
 assert.throws(()=>parse('Date,Description,Amount,Debit\n2026-11-01,Example,-12,14'),/disagree/);
});
