(function (root) {
  'use strict';
  const E = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const pounds = new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
  const gbp = amount => pounds.format(amount/100);
  const monthLabel = (month,short=false) => new Intl.DateTimeFormat('en-GB',{month:'short',...(short?{}:{year:'numeric'}),timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z'));
  const button = (label,action,attributes='')=>`<button type="button" class="outline-btn" data-action="${action}" ${attributes}>${E(label)}</button>`;
  const option = (value,label,current)=>`<option value="${E(value)}" ${String(current)===String(value)?'selected':''}>${E(label)}</option>`;
  const numeric = (label,name,value,required=false,maximum=1000000000)=>`<label class="form-field">${E(label)}<input type="number" min="0" max="${maximum}" step="0.01" inputmode="decimal" name="${name}" value="${E(value)}" ${required?'required':''}></label>`;
  const field = (label,name,value,type='text',extra='')=>`<label class="form-field">${E(label)}<input name="${name}" type="${type}" value="${E(value)}" ${extra}></label>`;
  const metric = (label,amount,note)=>`<div class="card metric-card"><span class="muted-label">${E(label)}</span><div class="metric-value">${gbp(amount)}</div><div class="metric-note">${E(note)}</div></div>`;
  const line = (label,value)=>`<div class="home-line"><span>${E(label)}</span><strong>${E(value)}</strong></div>`;

  function chart(months,selected,scope) {
    const max=Math.max(1,...months.map(m=>Math.max(m.income,m.mortgage+m.other)));
    const netMax=Math.max(1,...months.map(m=>Math.abs(m.net)));
    const showIncome=scope==='property';
    const points=months.map((m,i)=>[50+100*i,50-42*m.net/netMax]);
    return `<section class="card finance-card"><h2>${showIncome?'Property cash flow':'Personal spending trend'}</h2>
      <div class="pill-row finance-legend">${showIncome?'<span><i class="finance-in"></i>Income</span>':''}<span><i class="finance-out"></i>${showIncome?'Outgoings':'Personal spending'}</span></div>
      <div class="finance-chart" style="--months:${months.length}">
      ${months.map(m=>`<button type="button" class="finance-month" aria-pressed="${m.month===selected}" data-action="financeMonth" data-value="${m.month}"
        aria-label="${E(monthLabel(m.month))}, ${m.count?gbp(m.mortgage+m.other)+' spent'+(showIncome?', '+gbp(m.income)+' received':''):'no records'}"><span class="finance-bars" aria-hidden="true">${showIncome?`<i class="finance-in" style="height:${100*m.income/max}%"></i>`:''}<i class="finance-out" style="height:${100*(m.mortgage+m.other)/max}%"></i></span><small>${monthLabel(m.month,true)}</small></button>`).join('')}</div>
      ${showIncome?`<h3 class="spacer-top">Net cash-flow trend</h3><p class="brief-note">From ${gbp(-netMax)} to ${gbp(netMax)} · zero at the centre</p>
       <svg class="finance-net-chart" viewBox="0 0 ${months.length*100} 100" preserveAspectRatio="none" role="img" aria-label="${E(months.map(m=>monthLabel(m.month)+' '+(m.count?gbp(m.net):'no records')).join(', '))}">
        <line x1="0" x2="${months.length*100}" y1="50" y2="50"></line>
        <polyline points="${points.map(point=>point.join(',')).join(' ')}"></polyline>
       </svg>`:''}</section>`;
  }

  function spending(rows,selected) {
    const categories=new Map();
    for (const row of rows) {
      if (row.amount<0&&row.date.startsWith(selected)) categories.set(row.category,(categories.get(row.category)||0)-row.amount);
    }
    const ordered=[...categories].sort((a,b)=>b[1]-a[1]);
    return `<section class="card finance-card"><h2>Where your money went</h2><p class="brief-note">${monthLabel(selected)}</p>
      ${ordered.length?ordered.map(([category,amount])=>`<div class="finance-category"><span>${E(category)}</span><strong>${gbp(amount)}</strong><div class="bar" aria-hidden="true"><div class="bar-fill" style="width:${100*amount/ordered[0][1]}%"></div></div></div>`).join(''):'<p class="insight-note">No spending recorded for this month.</p>'}</section>`;
  }

  function repeats(rows,finance,selected) {
    const statuses=new Map(finance.repeatReviews.map(r=>[r.group,r.status]));
    const candidates=root.AMPFinance.recurring(rows,selected);
    const visible=candidates.filter(r=>statuses.get(r.group)!=='dismissed');
    return `<section class="card finance-card"><div class="small-row"><h2>Repeat expenses</h2><span class="tag gray">${gbp(visible.reduce((sum,r)=>sum+r.amount,0))} latest payments</span></div>
      <p class="brief-note">Suggestions use at least three similar monthly payments. Check the dates and confirm any you recognise.</p>
      ${candidates.map(r=>`<details class="finance-repeat"><summary><strong>${E(r.description)}</strong> · ${gbp(r.amount)} · ${E(statuses.get(r.group)||'Suggested')}</summary>
        <div class="secondary-line">${r.dates.map(E).join(' · ')}</div><div class="action-area">${statuses.get(r.group)!=='confirmed'?button('Confirm repeat','financeRepeat',`data-value="confirmed" data-id="${E(r.group)}"`):''} ${statuses.get(r.group)!=='dismissed'?button('Dismiss','financeRepeat',`data-value="dismissed" data-id="${E(r.group)}"`):button('Review again','financeRepeat',`data-value="suggested" data-id="${E(r.group)}"`)}</div></details>`).join('')||'<p class="insight-note">No monthly patterns found in the six months ending here.</p>'}
      </section>`;
  }

  function documentForm(kind,values={}) {
    const date=field(kind==='payslip'?'Pay date':'Balance as of','date',values.date,'date','required');
    const poundsValue=name=>values[name]??'';
    const money=(label,name,required)=>numeric(label,name,poundsValue(name),required);
    const payFields=field('Employer or payroll label','employer',values.employer,'text','required maxlength="100"')+date
      +money('Taxable pay year to date (£)','taxableYtd',true)+money('PAYE Income Tax year to date (£)','payeYtd',true)
      +money('Pension on this payslip (£, optional)','pension')+field('Tax code (optional)','taxCode',values.taxCode,'text','maxlength="20"');
    const mortgageFields=field('Lender','lender',values.lender,'text','required maxlength="100"')+date
      +money('Statement balance (£)','balance',true)+money('Expected monthly payment (£)','payment',true)
      +numeric('Interest rate (%, optional)','rate',values.rate,false,100)+field('Fixed rate ends (optional)','fixedEnd',values.fixedEnd,'date')
      +field('Tax year starting in (for annual interest)','year',values.year,'text','inputmode="numeric" pattern="[0-9]{4}" maxlength="4"')
      +money('Eligible annual interest from lender (£, optional)','annualInterest');
    return `<p class="brief-note">${kind==='payslip'?'Confirm your taxable pay and PAYE. Use a consistent payroll label. Include a separate label for each job.':'Use figures from the lender statement. Your existing mortgage projection is kept as entered.'} ${kind==='payslip'?'Choose a PDF and AMP will fill the labelled fields it can read.':'For PDF or paper statements, enter the figures below.'}</p>
     <div class="action-area">${button('Download CSV template','financeTemplate',`data-value="${kind}"`)}
     <label class="form-field">${kind==='payslip'?'Load payslip PDF or CSV':'Load figures from CSV'}<input type="file" data-finance-document="${kind}" accept="${kind==='payslip'?'.pdf,application/pdf,':''}.csv,text/csv"></label></div>
     ${kind==='payslip'?'<div data-finance-pdf-review></div>':''}
     <div class="form-grid">${kind==='payslip'?payFields:mortgageFields}</div>
     ${kind==='payslip'?`<details class="spacer-top" ${values.annualPay!==undefined&&values.annualPay!==''||values.annualPaye!==undefined&&values.annualPaye!==''?'open':''}><summary>Optional full-year estimates</summary>
       <p class="brief-note">The payslip figures above are used for year-to-date insights.</p><div class="form-grid">${money('Expected full-year taxable pay (£)','annualPay')}${money('Expected full-year PAYE (£)','annualPaye')}</div></details>`:''}`;
  }

  function displayDocument(row) {
    if (!row) return {};
    return Object.fromEntries(Object.entries(row).map(([name,value])=>[
      name,['taxableYtd','payeYtd','pension','annualPay','annualPaye','balance','payment','annualInterest'].includes(name)&&value!==null?value/100:value??''
    ]));
  }

  function mortgagePanel(finance,propertyId) {
    const rows=finance.mortgages.filter(r=>String(r.propertyId)===String(propertyId)).sort((a,b)=>b.date.localeCompare(a.date));
    const current=rows[0];
    return `<section class="card finance-card spacer-top"><div class="small-row"><h2>Mortgage statement</h2>${button('Record statement','financeMortgage',`data-id="${E(propertyId)}"`)}</div>
    ${current?`${line('Latest statement',current.lender+' · '+current.date)}${line('Statement balance',gbp(current.balance))}${line('Expected monthly payment',gbp(current.payment))}${current.rate===null?'':line('Statement interest rate',current.rate+'%')}${current.annualInterest===null?'':line('Annual interest · '+current.year+'/'+String(Number(current.year)+1).slice(-2),gbp(current.annualInterest))}
     <details><summary>Statement history</summary>${rows.map(r=>`<div class="home-line"><span>${E(r.date)} · ${gbp(r.balance)}</span>${button('Edit','financeMortgage',`data-id="${E(propertyId)}" data-value="${r.date}"`)}</div>`).join('')}</details>`:'<p class="brief-note">Add a dated lender balance, payment and any annual interest figures.</p>'}</section>`;
  }

  function annualForecast(property,finance,tax,year) {
    const saved=tax.years[year], settings={...root.AMPTaxUI.defaults(),...saved};
    const payslips=root.AMPFinance.payroll(finance,year);
    const total=(name)=>payslips.reduce((sum,r)=>sum+r[name],0)/100;
    const employment=saved?.employment!==undefined&&saved.employment!=='' ? Number(saved.employment)
      : payslips.length&&payslips.every(r=>r.annualPay!==null) ? total('annualPay') : null;
    const paye=saved?.paye!==undefined&&saved.paye!=='' ? Number(saved.paye)
      : payslips.length&&payslips.every(r=>r.annualPaye!==null) ? total('annualPaye') : null;
    const totals=root.AMPTaxUI.totals(settings,root.AMPTaxUI.records(property,year));
    const interest=property.properties.map(p=>finance.mortgages.filter(r=>String(r.propertyId)===String(p.id)&&r.year===year&&r.annualInterest!==null).sort((a,b)=>b.date.localeCompare(a.date))[0]);
    const useLenderInterest=settings.financeMode==='records'&&!totals.financeCosts&&interest.length&&interest.every(Boolean);
    const financeCosts=useLenderInterest?interest.reduce((sum,r)=>sum+r.annualInterest,0)/100:totals.financeCosts;
    const result=employment===null?null:root.AMPTax.calculate({...settings,...totals,year,employment,paye,financeCosts});
    return {payslips,paye,employment,result,totals,saved,useLenderInterest,financeCosts,settings,employmentFromTax:saved?.employment!==undefined&&saved.employment!==''};
  }

  function taxPanel(property,finance,tax,year,scenario) {
    let summary;
    try {summary=annualForecast(property,finance,tax,year);}catch(error){
      return `<section class="card finance-card"><h2>UK Income Tax estimate</h2><p class="private-caution">${E(error.message)}</p>${button('Open UK tax calculator','openFinanceTax')}</section>`;
    }
    const {payslips,paye,employment,result,totals,saved,useLenderInterest,employmentFromTax}=summary;
    const reserve=finance.reserves.find(r=>r.year===year)?.amount;
    const reviews=[totals.pending?`${totals.pending} property transactions await tax review`:'',!saved?.standard||!saved?.complete?'Confirm scope and figures in the tax calculator':'',saved?.studentLoanReviewRequired?'Student loan excluded':'',saved?.sourceReviewRequired?'Payroll evidence needs review':''].filter(Boolean);
    const ready=result&&paye!==null&&saved?.complete&&saved?.standard&&!reviews.length;
    const projected=ready&&scenario>0?root.AMPTax.calculate({...summary.settings,...totals,year,employment,paye,financeCosts:summary.financeCosts,pensionNet:Number(summary.settings.pensionNet||0)+scenario}):null;
    const taxRows=ready?`
        ${line('Full-year taxable employment pay',gbp(employment*100))}
        ${line('Taxable rental profit before finance costs',gbp(result.taxablePropertyProfit*100))}
        ${line('Estimated finance-cost tax reduction',gbp(result.financeRelief*100))}
        ${line('Estimated Income Tax after reduction',gbp(result.incomeTax*100))}
        ${line('Less PAYE',gbp(paye*100))}
        ${line('Estimated remaining Income Tax after payments on account',gbp(result.balance*100))}
        ${reserve===undefined?'':line('Extra to set aside toward this estimate',gbp(Math.max(0,result.balance*100-reserve)))}
      `:'<p class="insight-note">Complete the tax review and enter annual employment and PAYE figures to see a reserve estimate.</p>';
    return `<section class="card finance-card"><div class="small-row"><h2>UK Income Tax estimate</h2>${button('Open UK tax calculator','openFinanceTax')}</div>
     <p class="brief-note">England · Personally owned residential rentals · ${year}/${String(Number(year)+1).slice(-2)}</p>
     <form id="financeYearForm" class="finance-filter"><label class="form-field">Tax year<select name="year">${root.AMPTax.years.map(y=>option(y,y+'/'+String(Number(y)+1).slice(-2),year)).join('')}</select></label><button class="outline-btn" type="submit">Show year</button></form>
     ${reviews.length?`<p class="private-caution">${E(reviews.join(' · '))}</p>`:''}${taxRows}
     ${employmentFromTax?'<p class="brief-note">The saved tax calculator figures take precedence over payslip forecasts.</p>':''}
     ${useLenderInterest?'<p class="brief-note">Finance uses lender interest entered for each property. Review eligibility before relying on it.</p>':''}
     <p class="brief-note">Reviewed transactions or annual totals feed this estimate. In-year records can be incomplete. Payments on account and other liabilities are shown separately in the tax calculator.</p>
     ${ready?`<details ${projected?'open':''}><summary>Compare an extra pension contribution</summary><p class="brief-note">Illustration for eligible relief-at-source contributions only. The estimate excludes pension limits and benefits.</p>
       <form id="financeScenarioForm" class="finance-filter">${numeric('Extra net contribution (£)','contribution',scenario||'',true,1000000)}<button type="submit" class="outline-btn">Compare</button></form>
       ${projected?line('Estimated additional Income Tax reduction',gbp((result.incomeTax-projected.incomeTax)*100))+line('Estimated net cash cost',gbp((scenario-result.incomeTax+projected.incomeTax)*100)):''}</details>`:''}
     <div class="action-area">${button('Set tax reserve','financeReserve')} ${button('Export accountant CSV','financeAccountant')}</div></section>
     <section class="card finance-card spacer-top"><div class="small-row"><h2>Payslips</h2>${button('Record payslip','financePayslip')}</div>
        ${payslips.length?`<div class="metric-grid finance-metrics">
          ${metric('Taxable employment pay to date',payslips.reduce((sum,r)=>sum+r.taxableYtd,0),'Latest confirmed payslip per employment')}
          ${metric('PAYE Income Tax to date',payslips.reduce((sum,r)=>sum+r.payeYtd,0),'Latest confirmed payslip per employment')}
        </div>` :''}
        ${payslips.length?payslips.map(r=>`<div class="home-line"><div><strong>${E(r.employer)}</strong><p class="brief-note">${E(r.date)} · ${gbp(r.taxableYtd)} taxable pay to date · ${gbp(r.payeYtd)} PAYE to date</p></div>${button('Edit','financePayslip',`data-value="${E(r.date)}" data-id="${E(r.employer)}"`)}</div>`).join(''):'<p class="brief-note">Record confirmed annual forecasts and year-to-date amounts from your payslips.</p>'}
        <p class="brief-note">Only the latest year-to-date figures per payroll label are used. Pension shown on a payslip is kept as evidence.</p></section>`;
  }

  function render({property,finance,tax,ui,today}) {
    const F=root.AMPFinance;
    const view=ui.financeView||'property';
    const scope=view==='personal'?'personal':'property';
    const ledger=F.ledger(property,finance,scope,scope==='property'?ui.financeProperty:'');
    const latest=ledger.reduce((max,r)=>r.date.slice(0,7)>max?r.date.slice(0,7):max,'');
    const end=ui.financeEnd||latest||today.slice(0,7);
    const months=F.timeline(ledger,end,ui.financeMonths||6);
    const selected=months.find(m=>m.month===ui.financeMonth)||months.at(-1);
    const amounts=months.reduce((a,m)=>({income:a.income+m.income,mortgage:a.mortgage+m.mortgage,other:a.other+m.other,net:a.net+m.net}),{income:0,mortgage:0,other:0,net:0});
    const range=monthLabel(months[0].month)+(months.length===1?'':' – '+monthLabel(end));
    const tabs=[['property','Property cash flow'],['personal','Everyday spending'],['tax','Tax & accountant']];
    const selectProperty=property.properties.length?`<label class="form-field">Property<select name="property">${option('','All properties',ui.financeProperty||'')}${property.properties.map(p=>option(p.id,p.name,ui.financeProperty)).join('')}</select></label>`:'';
    const rows=ledger.filter(r=>r.date.startsWith(selected.month)).sort((a,b)=>b.date.localeCompare(a.date));
    const lastMonth=`<section class="card finance-card"><h2>${monthLabel(selected.month)}</h2>${rows.length?`<p class="brief-note">${gbp(selected.income)} in · ${gbp(selected.mortgage+selected.other)} out · ${gbp(selected.net)} net</p>
       <details><summary>${rows.length} recorded transactions</summary>${rows.map(r=>line(r.date+' · '+r.description,(r.amount>0?'+':'−')+gbp(Math.abs(r.amount)))).join('')}</details>`:'<p class="brief-note">No transactions recorded for this month.</p>'}</section>`;
    return `<div class="page-intro"><div><button class="text-btn" data-action="backFinance">← Property overview</button><span class="eyebrow">PROPERTY MANAGEMENT</span><h1>Finance.</h1><p>Review statements, cash flow and your tax position.</p></div>
      ${button('Import bank statement','financeImport')}</div>
      <div class="segmented finance-tabs" role="group" aria-label="Finance view">${tabs.map(([key,label])=>`<button type="button" class="${view===key?'selected':''}" aria-pressed="${view===key}" data-action="financeTab" data-value="${key}">${label}</button>`).join('')}</div>
      ${view==='tax'?taxPanel(property,finance,tax,ui.financeYear,ui.financeScenario):`<form class="card finance-filter${scope==='property'&&selectProperty?' finance-range-with-property':''}" id="financeRangeForm">
       <label class="form-field">Ending month<input type="month" name="end" value="${E(end)}" required></label>
       <label class="form-field">Period<select name="months">${[[1,'One month'],[3,'3 months'],[6,'6 months'],[12,'12 months']].map(([n,label])=>option(n,label,ui.financeMonths||6)).join('')}</select></label>
       ${scope==='property'?selectProperty:''}<button type="submit" class="outline-btn">Apply</button></form>
       <div class="section-top"><h2>${E(range)}</h2><span class="tag gray">Recorded transactions</span></div>
       <div class="metric-grid finance-metrics">${scope==='property'?
         metric('Rent & other receipts',amounts.income,'Recorded property income')+
         metric('Mortgage payments',amounts.mortgage,'Recorded full repayments')+
         metric('Other outgoings',amounts.other,'Recorded property expenses')+
         metric('Net cash flow',amounts.net,'Before tax and unrecorded costs'):
         metric('Personal spending',amounts.other+amounts.mortgage,'Across the selected period')+
         metric('Money received',amounts.income,'Imported and kept as personal')+
         metric('Net movement',amounts.net,'Personal receipts less outgoings')}</div>
       <div class="split-grid spacer-top">${chart(months,selected.month,scope)}${scope==='personal'?spending(rows,selected.month):lastMonth}</div>
       ${scope==='personal'?`<div class="split-grid spacer-top">${repeats(ledger,finance,selected.month)}${lastMonth}</div>`:''}`}`;
  }

  const payrollLabels={employer:'Employer or payroll label',date:'Pay date',taxableYtd:'Taxable pay year to date',payeYtd:'PAYE Income Tax year to date',pension:'Pension on this payslip',taxCode:'Tax code'};

  function payslipEvidence({values,evidence,warnings}) {
    return `<section class="finance-document-review" aria-label="Payslip extraction review" aria-live="polite">
      <h3>Check the extracted payslip figures</h3>
      ${warnings.length?`<ul class="private-caution">${warnings.map(message=>`<li>${E(message)}</li>`).join('')}</ul>`:''}
      ${Object.entries(evidence).map(([name,source])=>`<div class="finance-source"><strong>${E(payrollLabels[name]||name)} · ${E(values[name])}</strong><p class="brief-note">Page ${E(source.page)} · ${E(source.text)}</p></div>`).join('')}
      <label class="tax-check"><input type="checkbox" name="pdfChecked" required><span>I checked the pay date, employer and values against my payslip.</span></label>
    </section>`;
  }

  function bankReviewSummary(pdf,ready,exceptions,duplicates) {
    const reconciliation=pdf.reconciliation;
    const totals=reconciliation?`<p class="brief-note">${gbp(reconciliation.creditTotal)} in · ${gbp(reconciliation.debitTotal)} out from extracted rows${reconciliation.canReviewBatch?' · reconciled to the statement':''}</p>`:'';
    return `<div class="finance-review-summary">
      <strong>${ready} prefilled · ${exceptions} to check · ${duplicates} previously imported</strong>
      ${totals}<p class="brief-note">The prefilled entries include their suggested destinations. Open any row to change it before saving.</p>
      ${pdf.warnings.length?`<ul class="private-caution">${pdf.warnings.map(message=>`<li>${E(message)}</li>`).join('')}</ul>`:''}
    </div>`;
  }

  function importReview(property,finance,draft,pdf=null) {
    const F=root.AMPFinance;
    const saved=new Set(finance.rows.map(F.rowKey));
    const linked=new Set(finance.rows.filter(r=>r.scope==='property').map(r=>String(r.transactionId)));
    const groups={ready:[],exceptions:[],duplicates:[]};
    const rows=draft.map((row,i)=>{
      const usable=Number.isSafeInteger(row.amount)&&row.amount!==0&&F.validDate(row.date)&&row.description;
      const duplicate=usable&&saved.has(F.rowKey(row));
      const matches=usable?F.matchingTransactions(property,row).filter(r=>!linked.has(String(r.id))):[];
      const choices=[['','Choose where this goes'],['personal','Everyday spending'],...property.properties.map(p=>['property:'+p.id,'Property: '+p.name]),...matches.map(t=>['link:'+t.id,'Match existing: '+(property.properties.find(p=>p.id===t.propertyId)?.name||'Property')+' · '+t.category]),['skip','Skip']];
      const suggested=pdf?F.pdfPlacement(property,finance,row,pdf.fallback):{category:row.category,destination:''};
      const category=suggested.category;
      const destination=pdf&&duplicate&&!row.reason?'skip':suggested.destination;
      const selectors=`<label class="form-field">Save to<select name="destination_${i}" ${matches.length?'data-finance-match':''} required>${choices.map(([k,l])=>option(k,l,destination)).join('')}</select></label>
        <label class="form-field">Category<select name="category_${i}">${pdf?option('','Choose a category',category):''}${F.categories.map(c=>option(c,c,category)).join('')}</select></label>`;
      if(!pdf)return `<div class="finance-import-row"><div><strong>${E(row.description)}</strong><p class="brief-note">${E(row.date)} · ${gbp(row.amount)}</p></div>${duplicate?'<span class="tag gray">Already imported</span>':selectors}</div>`;
      const absolute=Number.isSafeInteger(row.amount)&&row.amount!==0?Math.abs(row.amount):row.magnitude;
      const amount=Number.isSafeInteger(absolute)&&absolute>0?absolute/100:'';
      const direction=row.amount>0?'in':row.amount<0?'out':'';
      const group=destination==='skip'?'duplicates':destination&&category?'ready':'exceptions';
      const status=group==='duplicates'?'Previously imported':choices.find(([k])=>k===destination)?.[1]||'Needs review';
      const source=`<div class="finance-source"><strong>PDF row ${i+1} · Page ${E(row.source?.page||'—')}</strong>
         <p class="brief-note">${E(row.source?.text||'')}</p>
         ${row.reason?`<p class="item-meta">${E(row.reason)}</p>`:''}
         ${suggested.reason?`<p class="item-meta">${E(suggested.reason)}</p>`:''}
         ${category==='Employment income'?'<p class="item-meta">A bank deposit stays in Everyday spending. Taxable pay comes from the payslip.</p>':''}</div>`;
      groups[group].push(`<details class="finance-pdf-row" ${group==='exceptions'?'open':''}>
        <summary><span><strong>${E(row.description||'Unidentified transaction')}</strong><small>${E(row.date||'Date needs review')} · ${E(status)}${category?' · '+E(category):''}</small></span>
          <b>${amount===''?'Amount needs review':direction?gbp(row.amount):gbp(absolute)+' · check direction'}</b></summary>
        <div class="finance-import-row finance-import-pdf">${source}
        <div class="finance-pdf-fields">
          ${field('Date','date_'+i,row.date,'date')}
          ${field('Description','description_'+i,row.description,'text','maxlength="180"')}
          ${numeric('Amount (£)','amount_'+i,amount)}
          <label class="form-field">Direction<select name="direction_${i}">${[['','Check direction'],['in','Money in'],['out','Money out']].map(([k,l])=>option(k,l,direction)).join('')}</select></label>
        </div>${selectors}</div></details>`);
      return '';
    });
    if(!pdf)return `<p class="private-caution">Review where each row belongs before saving. Skip transfers or match an existing property transaction to avoid another copy.</p>
      <div class="action-area">${button('Set unreviewed rows to Everyday Spending','financeBulkPersonal')} ${button('Set unreviewed rows to Skip','financeBulkSkip')}</div>
      <div class="finance-import-rows">${rows.join('')}</div>`;
    return `${bankReviewSummary(pdf,groups.ready.length,groups.exceptions.length,groups.duplicates.length)}
      <div class="finance-import-rows">${groups.exceptions.join('')}${groups.ready.join('')}${groups.duplicates.join('')}</div>
      <label class="tax-check spacer-top"><input type="checkbox" name="pdfChecked" required><span>I checked the amounts and destinations against my statement.</span></label>`;
  }

  root.AMPFinanceUI = {render,documentForm,displayDocument,mortgagePanel,importReview,payslipEvidence,annualForecast};
})(globalThis);
