const test = require('node:test');
const assert = require('node:assert/strict');
const {parse,autoEntry,autoValues} = require('../finance-pdf-payslip.js');
const finance = require('../finance.js');

const lines = (input,page=1) => input.trim().split('\n').map(text=>({page,text}));

test('explicit fields retain evidence and distinguish UK PAYE and taxable earnings',()=>{
  const rows=lines(`
    Example payslip
    Employer: Example Services Ltd
    Pay Date: 30 November, 2026   Tax Code: 1257L W1/M1
    Gross Pay: 2,200.00
    Net Pay: 1,957.00
    Taxable Gross Pay (YTD): £15,400.00
    Year to Date PAYE Income Tax: GBP 1,127.54
    National Insurance YTD: 1,030.00
    Employer Pension YTD: 860.10
    Employee Pension This Period: 78.86
  `.replace(/^ {4}/gm,''),2);
  const {values,evidence,warnings}=parse(rows);
  assert.deepEqual(values,{
    employer:'Example Services Ltd',date:'2026-11-30',taxableYtd:'15400.00',
    payeYtd:'1127.54',pension:'78.86',taxCode:'1257L W1/M1'
  });
  assert.deepEqual(evidence.payeYtd,{page:2,text:'Year to Date PAYE Income Tax: GBP 1,127.54'});
  assert.deepEqual(warnings,[]);
  assert.equal(values.annualPay,undefined);
  assert.equal(values.annualPaye,undefined);
});

test('label/value gaps and clear two-column headers select the correct period',()=>{
  const {values,warnings}=parse(lines(`
    Employer Name    Example Services Ltd    Employee number    100009
    Date Paid    31/08/2026
    Description    Year to date    This period
    Taxable pay    £12,546.33    £3,023.88
    Gross pay    13,291.15    3,173.88
    Income tax    1,274.40    226.40
    National Insurance    615.00    123.00
    Employee pension    495.00    99.00
    Employer pension    590.00    118.00
  `.replace(/^ {4}/gm,'')));
  assert.deepEqual(values,{
    employer:'Example Services Ltd',date:'2026-08-31',taxableYtd:'12546.33',payeYtd:'1274.40',pension:'99.00'
  });
  assert.deepEqual(warnings,[]);
});

test('a single YTD block accepts only running taxable pay and PAYE totals',()=>{
  const {values,evidence,warnings}=parse(lines(`
    COMPANY NAME: Example Services Ltd
    PAYMENT DATE: 2026-09-30
    YEAR TO DATE TOTALS
    Gross pay   22,000.00
    Gross for Tax   21,000.00
    Tax deducted   3,202.00
    Employee pension   630.00
    This period
    Taxable pay   4,200.00
    PAYE   622.00
    Employee pension   126.00
  `.replace(/^ {4}/gm,''),3));
  assert.deepEqual(values,{
    employer:'Example Services Ltd', date:'2026-09-30', taxableYtd:'21000.00', payeYtd:'3202.00', pension:'126.00'
  });
  assert.equal(evidence.taxableYtd.page,3);
  assert.deepEqual(warnings,[]);
});

test('plain income tax and gross totals with ambiguous periods remain blank',()=>{
  const {values,warnings}=parse(lines(`
    Employee name: Sample Employee
    National Insurance number: ZZ 00 00 00 X
    Period ending 30/11/2026
    Gross pay: £20,300.00
    Taxable pay: £19,998.00
    Income Tax: 1,320.30
    Employee pension: 90.45
    Net pay: 1,650.00
    YTD
    Gross pay: 14,200.00
  `.replace(/^ {4}/gm,'')));
  assert.deepEqual(values,{});
  assert.equal(warnings.length,4);
});

test('wrong column counts and invalid dates or monetary values require review',()=>{
  const {values,warnings}=parse(lines(`
    Employer: Example Ltd
    Pay date: 31/02/2026
    This period    YTD
    Taxable Pay    3,498.40    4,558.20    6,000.00
    Income Tax YTD: -2.00
    Employee Pension This Period: EUR 180.02
  `.replace(/^ {4}/gm,'')));
  assert.deepEqual(values,{employer:'Example Ltd'});
  assert.equal(warnings.length,4);
  assert.match(warnings.join(' '), /year to date could not be read/);
  assert.match(warnings.join(' '), /pay period could not be read/);
});

test('YTD scope never carries across page or unknown section boundaries',()=>{
  const result=parse([
    ...lines('Employer: Example Ltd\nPay date: 30/06/2026\nYear to Date\nUnrelated section heading\nTaxable pay: 2,200.00\nYear to Date',1),
    ...lines('Taxable pay: 2,200.00\nPAYE: 99.00',2)
  ]);
  assert.deepEqual(result.values,{employer:'Example Ltd',date:'2026-06-30'});
  assert.equal(result.warnings.length,2);
});

test('repeated identical values and contradictory figures are reported',()=>{
  const result=parse(lines(`
    Employer: Example Ltd
    Pay date: 30/06/2026
    Taxable pay YTD: 5,000.00
    YTD taxable pay: 5000
    PAYE YTD: 550.00
    YTD income tax: 560.00
  `.replace(/^ {4}/gm,'')));
  assert.equal(result.values.taxableYtd,'5000.00');
  assert.equal(result.values.payeYtd,undefined);
  assert.match(result.warnings[0],/more than once/);
  assert.match(result.warnings[1],/conflicting values/);
});

test('multiple paid dates or employers never populate a mixed record',()=>{
  const result=parse([
    ...lines('Employer: Example Ltd\nPay date: 30/06/2026\nTaxable pay YTD: 5500.00\nPAYE YTD: 0.00',1),
    ...lines('Employer: Example Ltd\nPay date: 31/07/2026\nTaxable pay YTD: 5500.00\nPAYE YTD: 0.00',2)
  ]);
  assert.deepEqual(result.values,{});
  assert.deepEqual(result.evidence,{});
  assert.match(result.warnings[0],/one payslip at a time/);
});

test('wide PDF text item gaps separate explicit source labels without merging values',()=>{
  const item = (text,x,width) => ({text,x,width});
  const result=parse([
    {page:1,text:'Employer Example Ltd Pay Date 30/11/2026',items:[
      item('Employer',20,36),item('Example Ltd',95,50),item('Pay Date',255,40),item('30/11/2026',315,46)
    ]},
    {page:1,text:'Taxable pay YTD 12458.00 PAYE YTD 1588.25',items:[
      item('Taxable pay',20,50),item(' YTD',70,16),item('12458.00',114,38),
      item('PAYE YTD',255,44),item('1588.25',315,35)
    ]},
    {page:1,text:'Employer Pension 285.30',items:[
      item('Employer',20,36),item('Pension',75,35),item('285.30',130,32)
    ]}
  ]);
  assert.deepEqual(result.values,{
    employer:'Example Ltd',date:'2026-11-30',taxableYtd:'12458.00',payeYtd:'1588.25'
  });
  assert.deepEqual(result.evidence.payeYtd,{page:1,text:'Taxable pay YTD 12458.00 PAYE YTD 1588.25'});
  assert.deepEqual(result.warnings,[]);
});

const positioned=(y,...items)=>({
  page:1,text:items.map(([text])=>text).join(' '),
  items:items.map(([text,x,width])=>({text,x,y,width}))
});

test('a labelled YTD side panel is read separately from same-line deductions',()=>{
  const {values,evidence,warnings}=parse([
    ...lines('Employer: Example Ltd\nPay date: 30/11/2026'),
    positioned(150,['Payments',20,50],['Deductions',200,60],['Year to Date',380,65]),
    positioned(163,['Basic Pay',20,55],['3,450.00',130,42],['PAYE',200,30],['589.40',310,35],
      ['Taxable Gross Pay',380,98],['27,600.00',520,49]),
    positioned(176,['Pension',200,39],['97.00',310,29],['Tax Paid',380,45],['4,170.72',520,45]),
    positioned(189,['NI',200,16],['115.30',310,35],['National Insurance',380,93],['922.40',520,43]),
    positioned(240,['Taxable Pay',380,63],['3,450.00',520,42])
  ]);
  assert.deepEqual(values,{employer:'Example Ltd',date:'2026-11-30',taxableYtd:'27600.00',payeYtd:'4170.72'});
  assert.equal(evidence.payeYtd.text,'Year to Date · Tax Paid 4,170.72');
  assert.deepEqual(warnings,[]);
});

test('amounts immediately below explicit YTD headings map to their own columns',()=>{
  const {values,evidence,warnings}=parse([
    ...lines('Employer: Example Ltd\nPay date: 30/11/2026'),
    positioned(150,['Gross Pay YTD',20,80],['Taxable Pay YTD (£)',155,109],
      ['Tax paid YTD',296,71],['NI YTD',414,41],['Net Pay YTD',487,69]),
    positioned(166,['29,125.00',45,52],['27,600.00',190,55],['4,170.72',318,47],['922.40',421,36],['23,481.88',503,52])
  ]);
  assert.deepEqual(values,{employer:'Example Ltd',date:'2026-11-30',taxableYtd:'27600.00',payeYtd:'4170.72'});
  assert.equal(evidence.taxableYtd.text,'Taxable Pay YTD (£) · 27,600.00');
  assert.deepEqual(warnings,[]);
});

test('positioned layouts with misplaced or distant amounts still require review',()=>{
  const result=parse([
    ...lines('Employer: Example Ltd\nPay date: 30/11/2026'),
    positioned(150,['Taxable Pay YTD',155,98],['Gross Pay YTD',285,82],['Income Tax YTD',414,85]),
    positioned(162,['29,125.00',280,47],['0.00',464,26],['32.20',490,28]),
    positioned(203,['4,300.00',190,45])
  ]);
  assert.deepEqual(result.values,{employer:'Example Ltd',date:'2026-11-30'});
  assert.equal(result.warnings.length,2);
});

test('explicit inline YTD labels retain word gaps within a single PDF item',()=>{
  const result=parse([
    positioned(20,['Employer: Example Ltd    Pay date: 30/11/2026',20,235]),
    positioned(45,['Taxable Income to Date (£): 9000.00    PAYE Paid YTD: 450.00',20,310])
  ]);
  assert.deepEqual(result.values,{employer:'Example Ltd',date:'2026-11-30',taxableYtd:'9000.00',payeYtd:'450.00'});
});

const autoExample = () => parse(lines('Employer: Example Ltd\nPay date: 31/08/2026\nTaxable pay YTD: £9,000.10\nPAYE YTD: £0.00'));

test('an unambiguous payslip can be saved directly without annual guesses',()=>{
  const original=finance.empty(), extracted=autoExample();
  // Annual fields are never accepted from a PDF parser.
  extracted.values.annualPay='990000';
  extracted.values.annualPaye='320000';
  const decision=autoEntry(extracted,original);
  assert.deepEqual(decision,{ok:true,values:{
    employer:'Example Ltd',date:'2026-08-31',taxableYtd:'9000.10',payeYtd:'0.00'
  }});
  const saved=finance.upsertDocument(original,'payslip',decision.values);
  assert.deepEqual(saved.payslips[0],{
    employer:'Example Ltd',date:'2026-08-31',taxableYtd:900010,payeYtd:0,
    pension:null,taxCode:null,annualPay:null,annualPaye:null
  });
  assert.deepEqual(original.payslips,[]);
});

test('auto import is a no-op for a duplicate and refuses to replace an existing payroll date',()=>{
  const extracted=autoExample();
  const original=finance.upsertDocument(finance.empty(),'payslip',{
    ...extracted.values,employer:'example   ltd',pension:'32.50',taxCode:'1257L',annualPay:'48000',annualPaye:'11000'
  });
  const originalCopy=structuredClone(original);
  assert.equal(autoEntry(extracted,original).status,'duplicate');
  assert.equal(autoEntry(parse(lines('Employer: Example Ltd\nPay date: 31/08/2026\nTaxable pay YTD: £9,001.10\nPAYE YTD: £0.00')),original).status,'blocked');
  assert.equal(autoValues({...extracted.values,annualPay:'47000'},original).status,'blocked');
  assert.deepEqual(original,originalCopy);
});

test('auto import refuses missing, conflicting, mixed-page or implausible totals',()=>{
  const original=finance.empty();
  const missing=parse(lines('Employer: Example Ltd\nPay date: 31/08/2026\nGross pay YTD: 9100.10\nPAYE YTD: 100'));
  assert.match(autoEntry(missing,original).reason,/clearly identify taxable pay/i);
  const conflict=parse(lines('Employer: Example Ltd\nPay date: 31/08/2026\nTaxable pay YTD: 9100.10\nPAYE YTD: 100\nPAYE YTD: 110'));
  assert.equal(autoEntry(conflict,original).status,'blocked');
  const mixed=parse([...lines('Employer: Example Ltd\nPay date: 31/08/2026'),...lines('Taxable pay YTD: 9100.10\nPAYE YTD: 100',2)]);
  assert.match(autoEntry(mixed,original).reason,/different pages/);
  const noEvidence=autoExample();
  delete noEvidence.evidence.taxableYtd;
  assert.match(autoEntry(noEvidence,original).reason,/source evidence/);
  const impossible=parse(lines('Employer: Example Ltd\nPay date: 31/08/2026\nTaxable pay YTD: 9100.10\nPAYE YTD: 10000'));
  assert.match(autoEntry(impossible,original).reason,/higher than taxable pay/);
  assert.equal(autoEntry({...autoExample(),warnings:['Incomplete text']},original).status,'blocked');
});

test('same-value repeats are accepted and weak OCR remains blocked',()=>{
  const rows=lines('Employer: Example Ltd\nPay date: 31/08/2026\nTaxable pay YTD: £9,000.10\nPAYE YTD: £100.00\nPAYE YTD: £100.00');
  const original=finance.empty();
  assert.equal(autoEntry(parse(rows),original).ok,true);
  rows[3].weakNumbers=true;
  let extracted=parse(rows);
  assert.equal(extracted.evidence.payeYtd.weakNumbers,true);
  assert.match(autoEntry(extracted,original).reason,/scan did not clearly show/);

  const headers=positioned(150,['Taxable Pay YTD (£)',155,109],['Tax paid YTD',296,71]);
  const amounts={...positioned(166,['27,600.00',190,55],['4,170.72',318,47]),weakNumbers:true};
  extracted=parse([...lines('Employer: Example Ltd\nPay date: 31/08/2026'),headers,amounts]);
  assert.equal(extracted.evidence.taxableYtd.weakNumbers,true);
  assert.equal(autoEntry(extracted,original).status,'blocked');

  const panel=positioned(150,['Deductions',200,60],['Year to Date',380,65]);
  const taxable=positioned(163,['Taxable Gross Pay',380,98],['27,600.00',520,49]);
  const paye={...positioned(176,['Tax Paid',380,45],['4,170.72',520,45]),weakNumbers:true};
  extracted=parse([...lines('Employer: Example Ltd\nPay date: 31/08/2026'),panel,taxable,paye]);
  assert.equal(extracted.evidence.payeYtd.weakNumbers,true);
  assert.equal(autoEntry(extracted,original).status,'blocked');
});

test('a structured CSV can include explicitly supplied annual projections',()=>{
  const original=finance.empty();
  const input=finance.documentFields('Employer,Date,Taxable YTD,PAYE YTD,Annual Pay,Annual PAYE\nExample Ltd,31/08/2026,9000.10,100.00,38000.00,4500.50','payslip');
  const decision=autoValues(input,original);
  assert.deepEqual(decision,{ok:true,values:{
    employer:'Example Ltd',date:'2026-08-31',taxableYtd:'9000.10',payeYtd:'100.00',annualPay:'38000.00',annualPaye:'4500.50'
  }});
  const saved=finance.upsertDocument(original,'payslip',decision.values);
  assert.equal(saved.payslips[0].annualPay,3800000);
  assert.equal(saved.payslips[0].annualPaye,450050);
  assert.equal(autoValues(input,saved).status,'duplicate');
  assert.match(autoValues({...input,annualPay:'8000.00'},original).reason,/below the corresponding figure/);
});
