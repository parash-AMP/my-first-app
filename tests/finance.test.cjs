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

test('automatic statement import keeps payroll personal, links exact property rows and assigns known mortgage',()=>{
 const portfolio=property();
 portfolio.properties[0].lender='Sample Bank';
 portfolio.properties[0].payment=800;
 portfolio.transactions[0].note='High Street rent';
 const rows=parse([
  'Date,Description,Amount',
  '2026-11-05,High Street rent,1200',
  '2026-11-08,Sample Bank monthly mortgage,-800',
  '2026-11-15,Example payroll,2050',
  '2026-11-17,Tesco,-12.34'
 ].join('\n'),'Bank statement · aabbccdd');
 rows[1].source={page:1,text:'Private document source excerpt'};
 const check={...rows[0],reason:'Amount could not be confirmed'};
 let calls=0;
 const result=F.autoStatement(portfolio,F.empty(),[...rows,check],()=> 'mortgage-auto-'+(++calls));
 assert.equal(result.added,4);
 assert.equal(result.unresolved,1);
 assert.equal(result.unassigned,0);
 assert.equal(result.transactions.length,2);
 assert.deepEqual(result.transactions[0],portfolio.transactions[0]);
 assert.deepEqual(result.finance.rows.map(row=>[row.category,row.scope,row.transactionId]),[
  ['Rent received','property','manual'],['Mortgage payment','property','mortgage-auto-1'],
  ['Employment income','personal',null],['Groceries','personal',null]
 ]);
 assert(!Object.hasOwn(result.finance.rows[1],'source'));
 const repeat=F.autoStatement({...portfolio,transactions:result.transactions},result.finance,rows,()=>{throw Error('duplicate');});
 assert.equal(repeat.added,0);
 assert.equal(repeat.skipped,4);
});

test('automatic import retains ambiguous property candidates in personal records and does not create new property transactions',()=>{
 const portfolio={properties:[
  {id:12,name:'High Street',payment:800,lender:'Sample Bank'},
  {id:13,name:'Other Street',payment:800,lender:'Sample Bank'},
  {id:14,name:'Third Street',payment:720,lender:'Bank'}
 ],transactions:[]};
 const rows=parse([
  'Date,Description,Amount',
  '2026-11-05,Sample Bank monthly mortgage,-800',
  '2026-11-06,Some online Banking transfer,-720',
  '2026-11-07,Unlinked rental rent,1200',
  '2026-11-08,Online bank mortgage,-720'
 ].join('\n'),'Bank statement');
 const result=F.autoStatement(portfolio,F.empty(),rows,()=>{throw Error('property assignment was guessed');});
 assert.equal(result.added,4);
 assert.equal(result.unassigned,3);
 assert.equal(result.transactions.length,0);
 assert(result.finance.rows.every(row=>row.scope==='personal'));
 assert.deepEqual(result.finance.rows.map(row=>row.category),['Mortgage payment','Other','Rent received','Mortgage payment']);
});

test('account claims prevent reimports without collapsing separate identified accounts or repeated transactions',()=>{
 const file='Date,Description,Amount\n2026-11-05,Grocer,-5.11';
 const [legacy]=parse(file,'Manually entered account');
 const initial=F.applyStatement(property(),F.empty(),[{row:legacy,category:legacy.category,destination:'personal'}],()=> 'unused').finance;
 const [accountA]=parse(file,'Bank statement · aabbccdd');
 const [accountB]=parse(file,'Bank statement · 11223344');
 const apply=(finance,rows)=>F.autoStatement(property(),finance,rows,()=>{throw Error('unexpected property assignment');});
 const a=apply(initial,[accountA]);
 assert.equal(a.added,0);
 assert.equal(a.skipped,1);
 assert.equal(a.claimsAdded,1);
 assert.deepEqual(a.finance.rows,initial.rows);
 const b=apply(a.finance,[accountB]);
 assert.equal(b.added,1);
 assert.equal(b.skipped,0);
 assert.equal(apply(b.finance,[accountA]).skipped,1);
 assert.equal(apply(b.finance,[accountB]).skipped,1);
 const repeated=apply(a.finance,[accountA,{...accountA,occurrence:2}]);
 assert.equal(repeated.added,1);
 assert.equal(repeated.skipped,1);
 assert.equal(repeated.finance.rows.at(-1).occurrence,2);
 const [unknown]=parse(file,'Bank statement');
 assert.equal(apply(initial,[unknown]).skipped,1);
 assert.equal(apply(b.finance,[unknown]).unresolved,1);
 assert.throws(()=>F.validate({...a.finance,autoAccountClaims:[{account:accountA.account,legacyKey:'missing'}]}),/Invalid statement account claim/);
});

test('auto date order retains UK default and switches only when a whole CSV supports US order',()=>{
 const options={account:'Bank statement',order:'auto'};
 const file='Date,Description,Amount\n';
 const uk=F.statement(file+'02/03/2026,Grocer,-10',options);
 assert.equal(uk[0].date,'2026-03-02');
 const us=F.statement(file+'02/22/2026,Grocer,-10\n02/03/2026,Grocer,-10',options);
 assert.deepEqual(us.map(row=>row.date),['2026-02-22','2026-02-03']);
 assert.throws(()=>F.statement(file+'02/22/2026,Grocer,-10\n22/02/2026,Grocer,-10',options),/conflicting UK and US/);
 assert.throws(()=>F.statement(file+'33/22/2026,Grocer,-10',options),/Statement row 2/);
});

const bankAccountA='Bank statement · aabbccdd';
const bankAccountB='Bank statement · 11223344';
const bankRow=(date,description,amount,category='Other',account=bankAccountA,extra={})=>({
 date,description,amount,category,account,occurrence:1,scope:'personal',transactionId:null,...extra
});

test('bank insights include linked statement rows once and exclude manual property entries',()=>{
 const portfolio=property();
 const rent=bankRow('2026-11-05','High Street rent',120000,'Rent received',bankAccountA,{scope:'property',transactionId:'manual'});
 const rows=[rent,bankRow('2026-11-10','Payroll',205000,'Employment income'),
  bankRow('2026-11-12','Example Grocer',-2000,'Groceries')];
 const finance={...F.empty(),rows};
 assert.deepEqual(F.ledger(portfolio,finance,'banking'),rows);
 const result=F.bankInsights(finance,'2026-11',1);
 assert.deepEqual(result.totals,{income:325000,outgoings:2000,net:323000,spending:2000,transferIn:0,transferOut:0,count:3});
 assert.deepEqual(result.categories,[{category:'Groceries',amount:2000,count:1}]);
 assert.deepEqual(result.payees,[{description:'Example Grocer',amount:2000,count:1}]);
 assert.deepEqual(result.coverage,{start:'2026-11-05',end:'2026-11-12',accounts:1});
 assert.equal(result.comparison,null);
 assert.equal(Object.hasOwn(rows[0],'transfer'),false);
});

test('only explicitly described and uniquely matched transfers across identified accounts leave spending',()=>{
 const rows=[
  bankRow('2026-11-03','Transfer to my savings account',-50000,'Other',bankAccountA),
  bankRow('2026-11-03','Transfer from my current account',50000,'Other',bankAccountB),
  bankRow('2026-11-07','Transfer to my savings account',-6000,'Other',bankAccountA),
  bankRow('2026-11-08','Transfer from my current account',6000,'Other',bankAccountB),
  bankRow('2026-11-10','Generic transfer',-4000,'Other',bankAccountA),
  bankRow('2026-11-10','Generic transfer',4000,'Other',bankAccountB),
  bankRow('2026-11-12','Internal transfer',-2000,'Other',bankAccountA),
  bankRow('2026-11-12','Internal transfer',2000,'Other',bankAccountA),
  bankRow('2026-11-13','Internal transfer',-3000,'Other',bankAccountA),
  bankRow('2026-11-13','Internal transfer',3000,'Other',bankAccountB),
  bankRow('2026-11-13','Internal transfer',3000,'Other',bankAccountB,{occurrence:2})
 ];
 const result=F.bankInsights({...F.empty(),rows},'2026-11');
 assert.equal(result.totals.income,68000);
 assert.equal(result.totals.outgoings,65000);
 assert.equal(result.totals.transferIn,50000);
 assert.equal(result.totals.transferOut,50000);
 assert.equal(result.totals.spending,15000);
 assert.equal(result.totals.net,3000);
 assert.equal(result.rows.filter(row=>row.transfer).length,2);
 assert.equal(result.categories[0].amount,15000);
});

test('repeated merchant spending is distinct from recurring bills and uses history only when available',()=>{
 const rows=[
  bankRow('2026-09-05','Home Utility',-3200,'Utilities'),
  bankRow('2026-10-05','Home Utility',-3500,'Utilities'),
  // A linked property outflow also contributes to recurring bank activity.
  bankRow('2026-11-05','Home Utility',-3400,'Utilities',bankAccountA,{scope:'property',transactionId:'existing-expense'}),
  bankRow('2026-11-12','Example Shop 1002',-1000,'Shopping'),
  bankRow('2026-11-19','Example Shop 4004',-900,'Shopping')
 ];
 const finance={...F.empty(),rows};
 const latest=F.bankInsights(finance,'2026-11');
 assert.deepEqual(latest.repeats.map(row=>[row.description,row.count,row.recurringStatus]),[['Example Shop',2,null]]);
 assert.deepEqual(latest.recurring.map(row=>[row.description,row.status]),[['Home Utility','possible']]);
 assert.deepEqual(latest.comparison,{month:'2026-11',previousMonth:'2026-10',spending:5300,previousSpending:3500,change:1800});
 const confirmed=F.bankInsights({...finance,repeatReviews:[{group:latest.recurring[0].group,status:'confirmed'}]},'2026-11',3);
 assert.equal(confirmed.recurring[0].status,'confirmed');
 assert.equal(confirmed.repeats.find(row=>row.description==='Home Utility').recurringStatus,'confirmed');
 const dismissed=F.bankInsights({...finance,repeatReviews:[{group:latest.recurring[0].group,status:'dismissed'}]},'2026-11',3);
 assert.equal(dismissed.recurring[0].status,'dismissed');
 assert.equal(dismissed.repeats.find(row=>row.description==='Home Utility').recurringStatus,null);
 assert.equal(F.bankInsights({...finance,rows:[...rows,bankRow('2026-11-21','Only one month’s account',-999,'Other',bankAccountB)]},'2026-11').comparison,null);
});

test('standalone statement insights return only supplied readable transactions and observed months',()=>{
 const rows=[bankRow('2026-09-15','Example Grocer',-1000,'Groceries'),
  bankRow('2026-11-09','Example Grocer',-600,'Groceries'),
  bankRow('2026-11-10','Example wages',200000,'Employment income'),
  bankRow('2026-11-11','Uncertain row',-9000,'Other',bankAccountA,{reason:'Unreadable'}),
  bankRow('', 'Missing date',-500)];
 const result=F.statementInsights(rows);
 assert.deepEqual(result.months.map(month=>month.month),['2026-09','2026-11']);
 assert.deepEqual(result.coverage,{start:'2026-09-15',end:'2026-11-10',accounts:1});
 assert.equal(result.totals.count,3);
 assert.equal(result.totals.income,200000);
 assert.equal(result.totals.spending,1600);
 assert.deepEqual(result.repeats.map(({count,amount,recurringStatus})=>[count,amount,recurringStatus]),[[2,1600,null]]);
 assert.deepEqual(result.recurring,[]);
 assert.equal(result.comparison,null);
 const empty=F.statementInsights([]);
 assert.deepEqual(empty.coverage,{start:null,end:null,accounts:0});
 assert.equal(empty.totals.count,0);
});
