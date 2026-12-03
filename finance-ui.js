(function (root) {
  'use strict';
  const E = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const pounds = new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
  const days = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const gbp = amount => pounds.format(amount/100);
  const monthLabel = (month,short=false) => new Intl.DateTimeFormat('en-GB',{month:'short',...(short?{}:{year:'numeric'}),timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z'));
  const dayLabel = date => days.format(new Date(date+'T12:00:00Z'));
  const button = (label,action,attributes='')=>`<button type="button" class="outline-btn" data-action="${action}" ${attributes}>${E(label)}</button>`;
  const option = (value,label,current)=>`<option value="${E(value)}" ${String(current)===String(value)?'selected':''}>${E(label)}</option>`;
  const numeric = (label,name,value,required=false,maximum=1000000000)=>`<label class="form-field">${E(label)}<input type="number" min="0" max="${maximum}" step="0.01" inputmode="decimal" name="${name}" value="${E(value)}" ${required?'required':''}></label>`;
  const field = (label,name,value,type='text',extra='')=>`<label class="form-field">${E(label)}<input name="${name}" type="${type}" value="${E(value)}" ${extra}></label>`;
  const metric = (label,amount,note)=>`<div class="card metric-card"><span class="muted-label">${E(label)}</span><div class="metric-value">${gbp(amount)}</div><div class="metric-note">${E(note)}</div></div>`;
  const line = (label,value)=>`<div class="home-line"><span>${E(label)}</span><strong>${E(value)}</strong></div>`;

  function upload(kind,label,ui) {
    return `<label class="outline-btn finance-upload">${E(label)}
      <input class="finance-upload-input" type="file" data-finance-auto="${kind}" accept=".pdf,application/pdf,.csv,text/csv" ${ui.financeImportBusy?'disabled':''}>
    </label>`;
  }

  function uploadStatus(kind,ui) {
    return `<p class="brief-note finance-upload-status" role="status" data-finance-import-status="${kind}">${E(ui.financeImportStatus?.[kind]||'')}</p>`;
  }

  function chart(months,selected,banking) {
    const outgoing = month => month.outgoings??month.mortgage+month.other;
    const max=Math.max(1,...months.map(m=>Math.max(m.income,outgoing(m))));
    const netMax=Math.max(1,...months.map(m=>Math.abs(m.net)));
    const points=months.map((m,i)=>m.count?[50+100*i,50-42*m.net/netMax]:null);
    const segments=points.map((point,i)=>point?`${points[i-1]?'L':'M'}${point.join(' ')}`:'').join(' ');
    return `<section class="card finance-card"><h2>${banking?'Bank statement trends':'Property cash flow'}</h2>
      <div class="pill-row finance-legend"><span><i class="finance-in"></i>${banking?'Money in':'Income'}</span><span><i class="finance-out"></i>${banking?'Money out':'Outgoings'}</span></div>
      <div class="finance-chart" style="--months:${months.length}">
      ${months.map(m=>`<button type="button" class="finance-month" aria-pressed="${m.month===selected}" data-action="financeMonth" data-value="${m.month}"
        aria-label="${E(monthLabel(m.month))}, ${m.count?gbp(m.income)+' in, '+gbp(outgoing(m))+' out, '+gbp(m.net)+' net':'no records'}"><span class="finance-bars" aria-hidden="true"><i class="finance-in" style="height:${100*m.income/max}%"></i><i class="finance-out" style="height:${100*outgoing(m)/max}%"></i></span><small>${monthLabel(m.month,true)}</small></button>`).join('')}</div>
      ${points.some(Boolean)?`<h3 class="spacer-top">${banking?'Net movement trend':'Net cash-flow trend'}</h3><p class="brief-note">Zero at the centre · scale ${gbp(-netMax)} to ${gbp(netMax)}</p>
       <svg class="finance-net-chart" viewBox="0 0 ${months.length*100} 100" preserveAspectRatio="none" role="img" aria-label="${E(months.map(m=>monthLabel(m.month)+' '+(m.count?gbp(m.net):'no records')).join(', '))}">
        <line x1="0" x2="${months.length*100}" y1="50" y2="50"></line>
        <path d="${segments}"></path>
        ${points.filter(Boolean).map(([x,y])=>`<line class="finance-net-point" x1="${x}" y1="${y}" x2="${x}" y2="${y}"></line>`).join('')}
       </svg>`:''}</section>`;
  }

  function spending({categories,comparison},selected) {
    const largest=Math.max(1,...categories.map(item=>item.amount));
    const delta=comparison?.change;
    return `<section class="card finance-card"><h2>Where your money went</h2><p class="brief-note">${monthLabel(selected)}</p>
      ${categories.length?categories.map(({category,amount})=>`<div class="finance-category"><span>${E(category)}</span><strong>${gbp(amount)}</strong><div class="bar" aria-hidden="true"><div class="bar-fill" style="width:${100*amount/largest}%"></div></div></div>`).join(''):'<p class="insight-note">No spending recorded for this month.</p>'}
      ${comparison?`<p class="brief-note spacer-top">${delta?`${gbp(Math.abs(delta))} ${delta>0?'more':'less'} spent than ${monthLabel(comparison.previousMonth)}`:`Same spending as ${monthLabel(comparison.previousMonth)}`}.</p>`:''}</section>`;
  }

  function repeatExpenses({repeats,recurring},selected) {
    return `<section class="card finance-card"><h2>Repeat expenses</h2>
      ${repeats.length?`<h3>Repeated purchases · ${monthLabel(selected)}</h3>${repeats.map(item=>`<details class="finance-repeat">
        <summary><strong>${E(item.description)}</strong> · ${item.count} payments · ${gbp(item.amount)}</summary>
        <div class="secondary-line">${item.dates.map(dayLabel).join(' · ')}</div></details>`).join('')}`:''}
      ${recurring.length?`<h3 class="${repeats.length?'spacer-top':''}">Possible monthly payments</h3>
        ${recurring.map(r=>`<details class="finance-repeat"><summary><strong>${E(r.description)}</strong> · ${gbp(r.amount)} · ${r.status==='confirmed'?'Confirmed':r.status==='dismissed'?'Dismissed':'Possible'}</summary>
          <div class="secondary-line">${r.dates.map(dayLabel).join(' · ')}</div><div class="action-area">${r.status==='dismissed'?button('Review again','financeRepeat',`data-value="suggested" data-id="${E(r.group)}"`):`
          ${r.status==='confirmed'?'':button('Confirm repeat','financeRepeat',`data-value="confirmed" data-id="${E(r.group)}"`)} ${button('Dismiss','financeRepeat',`data-value="dismissed" data-id="${E(r.group)}"`)}`}</div></details>`).join('')}`:''}
      ${!repeats.length&&!recurring.length?'<p class="insight-note">No repeated payments or monthly patterns found.</p>':''}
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
    return `<p class="brief-note">${kind==='payslip'?'Use your taxable pay and PAYE from the payslip. Include a separate payroll label for each job.':'Use figures from the lender statement. Your existing mortgage projection is kept as entered. For PDF or paper statements, enter the figures below.'}</p>
     ${kind==='mortgage'?`<div class="action-area">${button('Download CSV template','financeTemplate','data-value="mortgage"')}
       <label class="form-field">Load figures from CSV<input type="file" data-finance-document="mortgage" accept=".csv,text/csv"></label></div>`:''}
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

  function taxPanel(property,finance,tax,ui) {
    const {financeYear:year,financeScenario:scenario}=ui;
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
     <section class="card finance-card spacer-top"><div class="small-row finance-payslip-heading"><h2>Payslips</h2><div class="action-area finance-payslip-actions">
        ${upload('payslip','Upload payslip',ui)} ${button('Enter manually','financePayslip')}
      </div></div>
        ${uploadStatus('payslip',ui)}
        ${payslips.length?`<div class="metric-grid finance-metrics">
          ${metric('Taxable employment pay to date',payslips.reduce((sum,r)=>sum+r.taxableYtd,0),'Latest confirmed payslip per employment')}
          ${metric('PAYE Income Tax to date',payslips.reduce((sum,r)=>sum+r.payeYtd,0),'Latest confirmed payslip per employment')}
        </div>` :''}
        ${payslips.length?payslips.map(r=>`<div class="home-line"><div><strong>${E(r.employer)}</strong><p class="brief-note">${E(r.date)} · ${gbp(r.taxableYtd)} taxable pay to date · ${gbp(r.payeYtd)} PAYE to date</p></div>${button('Edit','financePayslip',`data-value="${E(r.date)}" data-id="${E(r.employer)}"`)}</div>`).join(''):'<p class="brief-note">Upload a payslip PDF or CSV to add year-to-date pay and tax.</p>'}
        <p class="brief-note">Only the latest year-to-date figures per payroll label are used. Pension shown on a payslip is kept as evidence.</p></section>`;
  }

  function statementOverview(statement) {
    if(!statement?.rows?.length)return '';
    const {coverage,totals,payees,categories,repeats}=root.AMPFinance.statementInsights(statement.rows);
    if(!totals.count||!coverage?.start||!coverage.end)return '';
    const dates=coverage.start===coverage.end?dayLabel(coverage.start):dayLabel(coverage.start)+' – '+dayLabel(coverage.end);
    const top=payees[0];
    return `<section class="card finance-card finance-statement" data-finance-statement>
      <h2>Latest statement</h2><p class="brief-note">${E(dates)} · ${totals.count} transactions read${statement.unreadable?` · ${statement.unreadable} unreadable`:''}</p>
      <dl class="finance-statement-amounts">
        <div><dt>Money in</dt><dd>${gbp(totals.income)}</dd></div>
        <div><dt>Money out</dt><dd>${gbp(totals.outgoings)}</dd></div>
        <div><dt>Net movement</dt><dd>${gbp(totals.net)}</dd></div>
      </dl>
      ${top?`<details><summary>Statement spending details</summary>
        ${line('Largest payee · '+top.description,gbp(top.amount))}
        <h3 class="spacer-top">Top spending categories</h3>
        ${categories.slice(0,3).map(item=>line(item.category,gbp(item.amount))).join('')}
        ${repeats.length?`<h3 class="spacer-top">Repeat payees</h3>
        ${repeats.slice(0,3).map(item=>line(item.description+' · '+item.count+' payments',gbp(item.amount))).join('')}`:''}
      </details>`:''}
    </section>`;
  }

  function transactionsPanel(rows,month,banking) {
    const outgoing=month.outgoings??month.mortgage+month.other;
    const rowLabel=row=>dayLabel(row.date)+' · '+row.description+(banking&&row.transfer?' · Transfer':'');
    return `<section class="card finance-card"><h2>${monthLabel(month.month)}</h2>${rows.length?
      `<p class="brief-note">${gbp(month.income)} in · ${gbp(outgoing)} out · ${gbp(month.net)} net</p>
       <details><summary>${rows.length} recorded transactions</summary>${rows.map(row=>line(rowLabel(row),(row.amount>0?'+':'−')+gbp(Math.abs(row.amount)))).join('')}</details>`
      :'<p class="brief-note">No transactions recorded for this month.</p>'}</section>`;
  }

  function rangeForm(property,ui,end,banking) {
    const selectProperty=!banking&&property.properties.length?`<label class="form-field">Property<select name="property">${option('','All properties',ui.financeProperty||'')}${property.properties.map(p=>option(p.id,p.name,ui.financeProperty)).join('')}</select></label>`:'';
    return `<form class="card finance-filter${selectProperty?' finance-range-with-property':''}" id="financeRangeForm">
      <label class="form-field">Ending month<input type="month" name="end" value="${E(end)}" required></label>
      <label class="form-field">Period<select name="months">${[[1,'One month'],[3,'3 months'],[6,'6 months'],[12,'12 months']].map(([n,label])=>option(n,label,ui.financeMonths||6)).join('')}</select></label>
      ${selectProperty}<button type="submit" class="outline-btn">Apply</button></form>`;
  }

  function cashFlowPanel(property,finance,ui,today,banking) {
    const F=root.AMPFinance;
    const ledger=F.ledger(property,finance,banking?'banking':'property',banking?'':ui.financeProperty);
    const latest=ledger.reduce((max,r)=>r.date.slice(0,7)>max?r.date.slice(0,7):max,'');
    const end=ui.financeEnd||latest||today.slice(0,7);
    const count=ui.financeMonths||6;
    const insight=banking?F.bankInsights(finance,end,count):null;
    const months=insight?.months||F.timeline(ledger,end,count);
    const selected=months.find(month=>month.month===ui.financeMonth)||months.at(-1);
    const range=monthLabel(months[0].month)+(months.length===1?'':' – '+monthLabel(end));
    const focus=banking?(count===1?insight:F.bankInsights(finance,selected.month,1)):null;
    const rows=focus?.rows||ledger.filter(r=>r.date.startsWith(selected.month)).sort((a,b)=>b.date.localeCompare(a.date));
    const totals=insight?.totals||months.reduce((sum,m)=>({
      income:sum.income+m.income,mortgage:sum.mortgage+m.mortgage,other:sum.other+m.other,net:sum.net+m.net
    }),{income:0,mortgage:0,other:0,net:0});
    const metrics=banking?
      metric('Money in',totals.income,'Through your imported statements')+
      metric('Money out',totals.outgoings,totals.transferOut?gbp(totals.spending)+' spent excluding transfers':'Through your imported statements')+
      metric('Net movement',totals.net,'Money in less money out'):
      metric('Rent & other receipts',totals.income,'Recorded property income')+
      metric('Mortgage payments',totals.mortgage,'Recorded full repayments')+
      metric('Other outgoings',totals.other,'Recorded property expenses')+
      metric('Net cash flow',totals.net,'Before tax and unrecorded costs');
    const transactions=transactionsPanel(rows,selected,banking);
    return `${banking?statementOverview(ui.financeStatement):''}${rangeForm(property,ui,end,banking)}
      <div class="section-top"><h2>${E(range)}</h2><span class="tag gray">${banking?'Imported transactions':'Recorded transactions'}</span></div>
      <div class="metric-grid finance-metrics">${metrics}</div>
      <div class="split-grid spacer-top">${chart(months,selected.month,banking)}${banking?spending(focus,selected.month):transactions}</div>
      ${banking?`<div class="split-grid spacer-top">${repeatExpenses(focus,selected.month)}${transactions}</div>`:''}`;
  }

  function render({property,finance,tax,ui,today}) {
    const view=ui.financeView||'personal';
    const tabs=[['personal','Banking insights'],['property','Property cash flow'],['tax','Tax & accountant']];
    return `<div class="page-intro finance-intro"><div><button class="text-btn" data-action="backFinance">← Property overview</button><span class="eyebrow">PROPERTY MANAGEMENT</span><h1>Finance.</h1><p>Review statements, cash flow and your tax position.</p></div>
      <div class="finance-bank-upload">${upload('bank','Import bank statement',ui)}${uploadStatus('bank',ui)}</div></div>
      <div class="segmented finance-tabs" role="group" aria-label="Finance view">${tabs.map(([key,label])=>`<button type="button" class="${view===key?'selected':''}" aria-pressed="${view===key}" data-action="financeTab" data-value="${key}">${label}</button>`).join('')}</div>
      ${view==='tax'?taxPanel(property,finance,tax,ui):cashFlowPanel(property,finance,ui,today,view==='personal')}`;
  }

  root.AMPFinanceUI = {render,documentForm,displayDocument,mortgagePanel,annualForecast};
})(globalThis);
