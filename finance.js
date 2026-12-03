(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AMPFinance = api;
})(globalThis, function () {
  'use strict';

  const categories = ['Groceries','Eating out','Transport','Shopping','Bills & subscriptions','Mortgage payment','Rent received','Employment income','Maintenance','Insurance','Council tax','Service charges','Utilities','Other'];
  const empty = () => ({version:1, rows:[], payslips:[], mortgages:[], repeatReviews:[], reserves:[]});
  const fail = message => { throw new Error(message); };
  const text = (value, max) => typeof value === 'string' && value.trim() && value.length <= max;
  const normal = value => value.toLowerCase().trim().replace(/\s+/g,' ');
  const header = value => normal(value).replace(/[^a-z0-9]/g,'');
  const dateFrom = value => new Date(value + 'T12:00:00Z');
  const validDate = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)
    && Number.isFinite(dateFrom(value).getTime()) && dateFrom(value).toISOString().slice(0,10) === value;
  const pence = value => Number.isSafeInteger(value) && Math.abs(value) <= 100000000000;
  const nonnegative = value => pence(value) && value >= 0;
  const optional = (value, check) => value === null || check(value);
  const identifier = value => text(value,180) || (typeof value === 'number' && Number.isFinite(value));
  const key = (...parts) => JSON.stringify(parts);
  const fingerprintParts = row => [row.date,normal(row.description),row.amount,row.occurrence];
  const rowKey = row => key(normal(row.account), ...fingerprintParts(row));
  const statementAccount = account => /^bank statement · [0-9a-f]{6,44}$/.test(normal(account));
  const unknownStatementAccount = account => normal(account)==='bank statement';
  const taxYear = date => String(Number(date.slice(0,4)) - Number(date.slice(5) < '04-06'));
  const periodKey = row => key(normal(row.employer),row.date);
  const mortgageKey = row => key(row.propertyId,row.date);

  function validate(value) {
    if (!value || value.version !== 1) fail('Unsupported finance records');
    const lists = [
      ['rows', rowKey, r => text(r.account,60) && validDate(r.date) && text(r.description,180)
        && pence(r.amount) && r.amount !== 0 && Number.isInteger(r.occurrence) && r.occurrence > 0
        && ['personal','property'].includes(r.scope) && categories.includes(r.category)
        && (r.scope==='personal' ? r.transactionId === null : identifier(r.transactionId))],
      ['payslips', periodKey, r => text(r.employer,100) && validDate(r.date) && nonnegative(r.taxableYtd)
        && nonnegative(r.payeYtd) && optional(r.pension,nonnegative)
        && optional(r.taxCode,v=>text(v,20)) && optional(r.annualPay,nonnegative) && optional(r.annualPaye,nonnegative)
        && (r.annualPay===null||r.annualPay>=r.taxableYtd) && (r.annualPaye===null||r.annualPaye>=r.payeYtd)],
      ['mortgages', mortgageKey, r => identifier(r.propertyId) && validDate(r.date) && text(r.lender,100)
        && nonnegative(r.balance) && nonnegative(r.payment) && optional(r.rate,v=>Number.isFinite(v)&&v>=0&&v<=100)
        && optional(r.fixedEnd,validDate) && optional(r.year,v=>typeof v==='string'&&/^\d{4}$/.test(v))
        && optional(r.annualInterest,nonnegative) && (r.annualInterest===null||r.year!==null)],
      ['repeatReviews', r=>r.group, r=>text(r.group,500)&&['confirmed','dismissed'].includes(r.status)],
      ['reserves', r=>r.year, r=>typeof r.year==='string'&&/^\d{4}$/.test(r.year)&&nonnegative(r.amount)]
    ];
    for (const [name, identity, isValid] of lists) {
      if (!Array.isArray(value[name])) fail('Invalid finance ' + name);
      const seen = new Set();
      for (const row of value[name]) {
        if (!row || typeof row !== 'object' || !isValid(row)) fail('Invalid finance ' + name + ' record');
        const id = identity(row);
        if (seen.has(id)) fail('Duplicate finance ' + name + ' record');
        seen.add(id);
      }
    }
    if(value.autoAccountClaims!==undefined){
      if(!Array.isArray(value.autoAccountClaims)||value.autoAccountClaims.length>value.rows.length)fail('Invalid statement account claims');
      const originals=new Set(value.rows.filter(row=>!statementAccount(row.account)).map(rowKey));
      for(const claim of value.autoAccountClaims){
        if(!claim||typeof claim.account!=='string'||!statementAccount(claim.account)||!originals.delete(claim.legacyKey))fail('Invalid statement account claim');
      }
    }
    return value;
  }

  function csvTable(input) {
    const source = input.replace(/^\uFEFF/,'');
    if (source.includes('\u0000') || source.startsWith('%PDF')) fail('Choose a CSV file');
    const first = source.split(/\r?\n/,1)[0];
    const delimiter = first.includes(',') ? ',' : first.includes('\t') ? '\t' : ';';
    const rows = [];
    let row = [], field = '', quoted = false, closedQuote = false;
    function finishField() { row.push(field.trim()); field = ''; closedQuote = false; }
    function finishRow() {
      finishField();
      if (row.some(Boolean)) rows.push(row);
      row = [];
    }
    for (let i=0; i<source.length; i++) {
      const char=source[i];
      if (quoted) {
        if (char!=='"') field+=char;
        else if (source[i+1]==='"') {field+='"';i++;}
        else {quoted=false;closedQuote=true;}
      } else if (char===delimiter) finishField();
      else if (char==='\n'||char==='\r') {
        if (char==='\r'&&source[i+1]==='\n') i++;
        finishRow();
      } else if (char==='"' && !field.trim() && !closedQuote) {quoted=true;field='';}
      else if (closedQuote ? char!==' ' : char==='"') fail('Malformed CSV quotes');
      else if (!closedQuote) field+=char;
    }
    if (quoted) fail('An open quote was found in the CSV');
    finishRow();
    if (rows.length<2) fail('The CSV needs a header and at least one data row');
    const names = rows.shift().map(header);
    if (rows.some(r=>r.length!==names.length)) fail('Some CSV rows do not match the header');
    return {names,rows};
  }

  function parseDate(value, order='dmy') {
    if (validDate(value)) return value;
    const parts = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    const named = value.match(/^(\d{1,2})[ -]([A-Za-z]{3,9})[ ,-]+(\d{4})$/);
    if (!parts&&!named) fail('Use a valid date with a four-digit year');
    const [,,second,year] = parts||named;
    const monthNames=['january','february','march','april','may','june','july','august','september','october','november','december'];
    const name=named&&second.toLowerCase();
    const namedMonth=named?monthNames.findIndex(month=>month===name||month.slice(0,3)===name||name==='sept'&&month==='september')+1:0;
    const [day,month]=named?[named[1],String(namedMonth)] : order==='mdy'?[second,parts[1]]:[parts[1],second];
    const result = year+'-'+month.padStart(2,'0')+'-'+day.padStart(2,'0');
    if (!validDate(result)) fail('Invalid calendar date');
    return result;
  }

  function parseMoney(value) {
    const cleaned = String(value).trim().replace(/^\((.+)\)$/,'-$1').replace(/£|\bGBP\b|\s/gi,'').replace(/−/g,'-');
    if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(cleaned)) fail('Use a GBP amount with up to two decimal places');
    const result = Math.round(Number(cleaned.replaceAll(',',''))*100);
    if (!pence(result)) fail('Amount is too large');
    return result;
  }

  function statementDateOrder(rows,column) {
    let uk=true,us=true;
    const supported=(date,order)=>{
      try{parseDate(date,order);return true;}
      catch{return false;}
    };
    for(const row of rows){
      const value=row[column];
      const dmy=supported(value,'dmy'),mdy=supported(value,'mdy');
      if(!dmy&&!mdy)continue; // The import reports the invalid date with its row number.
      uk&&=dmy;
      us&&=mdy;
    }
    if(!uk&&!us)fail('This CSV contains conflicting UK and US date orders');
    return uk?'dmy':'mdy';
  }

  function suggestion(description, amount) {
    const name=normal(description);
    if (amount>0) {
      if (/\b(salary|payroll|wages)\b/.test(name)) return 'Employment income';
      if (/\brent\b/.test(name)) return 'Rent received';
      return 'Other';
    }
    if (/mortgage/.test(name)) return 'Mortgage payment';
    if (/tesco|sainsbury|aldi|lidl|waitrose|asda|morrisons|grocery|grocer/.test(name)) return 'Groceries';
    if (/restaurant|cafe|coffee|deliveroo|just eat/.test(name)) return 'Eating out';
    if (/transport|rail|train|uber|tfl|fuel/.test(name)) return 'Transport';
    if (/broadband|mobile|netflix|spotify|gym|subscription/.test(name)) return 'Bills & subscriptions';
    if (/insurance/.test(name)) return 'Insurance';
    if (/council tax/.test(name)) return 'Council tax';
    if (/water|electricity|energy|utilities/.test(name)) return 'Utilities';
    return 'Other';
  }

  function lenderMatchesDescription(lender,description) {
    const words=value=>normal(value).replace(/[^a-z0-9]+/g,' ').trim();
    const name=words(lender);
    const generic=['bank','lender','mortgage','mortgages','building society','credit','finance','loan','loans'];
    return name.length>=4&&!generic.includes(name)&&(' '+words(description)+' ').includes(' '+name+' ');
  }

  function pdfSuggestion(property,finance,row) {
    if(!Number.isSafeInteger(row.amount)||!row.amount||!text(row.description,180))return {category:'Other',propertyName:''};
    const description=normal(row.description);
    let category=suggestion(description,row.amount);
    const history=finance.rows.filter(r=>normal(r.account)===normal(row.account)&&normal(r.description)===description&&Math.sign(r.amount)===Math.sign(row.amount));
    const priorCategories=new Set(history.map(r=>r.category));
    if(category==='Other'&&priorCategories.size===1)category=[...priorCategories][0];
    if(row.amount>0&&category==='Other'&&finance.payslips.some(r=>normal(r.employer).length>=4&&normal(r.employer)===description)){
      category='Employment income';
    }
    if(row.amount>0)return {category,propertyName:''};
    const lenderMatches=property.properties.filter(p=>{
      const statement=finance.mortgages.filter(r=>String(r.propertyId)===String(p.id)).sort((a,b)=>b.date.localeCompare(a.date))[0];
      const expected=statement?.payment??Math.round(Number(p.payment)*100);
      const lender=String(statement?.lender||p.lender||'');
      return expected===Math.abs(row.amount)&&lenderMatchesDescription(lender,description);
    });
    if(category==='Other'&&lenderMatches.length)category='Mortgage payment';
    const propertyIds=new Set(history.filter(r=>r.scope==='property')
      .map(r=>property.transactions.find(t=>t.id===r.transactionId&&t.category===category)?.propertyId)
      .filter(id=>id!==undefined).map(String));
    const known=propertyIds.size===1&&history.every(r=>r.scope==='property'&&r.category===category)
      ?property.properties.find(p=>propertyIds.has(String(p.id))):null;
    const lenderMatch=lenderMatches.length===1?lenderMatches[0]:null;
    const target=known&&lenderMatch&&known!==lenderMatch?null:known||lenderMatch;
    return {category,propertyName:category==='Mortgage payment'?target?.name||'':''};
  }

  function statement(input,{account,order}) {
    if (!text(account,60)) fail('Enter a short account label');
    const {names,rows}=csvTable(input);
    if (rows.length>1000) fail('Import up to 1,000 rows at a time');
    const find = (...options)=>names.findIndex(name=>options.includes(name));
    const date=find('date','transactiondate','postingdate','bookingdate','valuedate','completeddate');
    const primaryDescription=find('description','transactiondescription','details','transactiondetails','merchant','payee','narrative','reference','memo');
    const description=primaryDescription>=0?primaryDescription:find('name','transactionnarrative','particulars','counterparty');
    const amount=find('amount','transactionamount','signedamount','amountgbp','value');
    const debit=find('debit','debitamount','moneyout','paidout','withdrawal','withdrawals','paymentout','paymentsout','outgoing');
    const credit=find('credit','creditamount','moneyin','paidin','deposit','deposits','paymentin','paymentsin','incoming');
    const direction=find('debitcredit','creditdebit','moneydirection','direction','transactiontype','type');
    const currency=find('currency','currencycode','transactioncurrency');
    if (date<0||description<0||(amount<0&&debit<0&&credit<0)) fail('CSV needs Date, Description and Amount, or Money in and Money out columns');
    const dateOrder=order==='auto'?statementDateOrder(rows,date):order;
    const counts=new Map(), imported=[];
    for (const [index,row] of rows.entries()) {
      try {
        if (currency>=0 && row[currency] && row[currency].toUpperCase()!=='GBP') fail('Only GBP statements are supported');
        const day=parseDate(row[date],dateOrder);
        const label=row[description].slice(0,180);
        if (!label) fail('Missing description');
        const inValue=credit>=0&&row[credit]?parseMoney(row[credit]):0;
        const outValue=debit>=0&&row[debit]?parseMoney(row[debit]):0;
        if(inValue&&outValue)fail('Both the money-in and money-out columns contain amounts');
        const columnValue=Math.abs(inValue)-Math.abs(outValue);
        const printed=amount>=0?row[amount]:'';
        let value=printed?parseMoney(printed):columnValue;
        const type=direction>=0?header(row[direction]):'';
        const debitType=['debit','dr','deb','moneyout','paidout','withdrawal','directdebit'].includes(type);
        const creditType=['credit','cr','cre','moneyin','paidin','deposit'].includes(type);
        if (printed&&debitType) {
          if (/^\s*(?:£\s*)?\+/.test(printed)) fail('A positive sign conflicts with the debit label');
          value=-Math.abs(value);
        }
        if (creditType&&value<0||!printed&&debitType&&value>0) fail('The amount conflicts with the transaction direction');
        if(printed&&columnValue!==0&&columnValue!==value)fail('Amount and money-in or money-out columns disagree');
        if(!printed&&!inValue&&!outValue)fail('Missing transaction amount');
        if (!pence(value)) fail('Amount is too large');
        if (!value) continue;
        const group=key(day,normal(label),value);
        const occurrence=(counts.get(group)||0)+1;
        counts.set(group,occurrence);
        imported.push({account,date:day,description:label,amount:value,occurrence,category:suggestion(label,value)});
      } catch (error) { fail('Statement row '+(index+2)+': '+error.message); }
    }
    if (!imported.length) fail('No non-zero transactions were found');
    return imported;
  }

  function matchingTransactions(property, row) {
    return property.transactions.filter(t=>t.date===row.date && t.type===(row.amount>0?'income':'expense')
      && Math.round(Number(t.amount)*100)===Math.abs(row.amount));
  }

  function statementPlacement(property,finance,row,fallback) {
    const {category,propertyName}=pdfSuggestion(property,finance,row);
    if(row.reason||!Number.isSafeInteger(row.amount)||!row.amount||!validDate(row.date)||!text(row.description,180))return {category:'',destination:''};
    const linked=new Set(finance.rows.filter(r=>r.scope==='property').map(r=>String(r.transactionId)));
    const matches=matchingTransactions(property,row).filter(r=>!linked.has(String(r.id)));
    if(category==='Employment income')return {category,destination:'personal',reason:'Incoming payroll payment'};
    const outstanding=propertyName?property.properties.filter(p=>p.name===propertyName):[];
    const knownMortgage=outstanding.length===1?outstanding[0]:null;
    const similar=finance.rows.filter(r=>normal(r.account)===normal(row.account)&&normal(r.description)===normal(row.description)&&Math.sign(r.amount)===Math.sign(row.amount));
    const preferred=new Set(similar.map(r=>{
      if(r.scope==='personal')return 'personal';
      const previous=property.transactions.find(t=>t.id===r.transactionId);
      return previous&&property.properties.some(p=>p.id===previous.propertyId)?'property:'+previous.propertyId:'';
    }));
    const prior=preferred.size===1?[...preferred][0]:'';
    const inferred=knownMortgage?'property:'+knownMortgage.id:'';
    if(prior&&inferred&&prior!==inferred)return {category,destination:''};
    const chosen=prior||inferred;
    const exact=matches.filter(r=>r.category===category&&
      (normal(r.note||'')===normal(row.description)||chosen==='property:'+r.propertyId));
    if(exact.length===1)return {category,destination:'link:'+exact[0].id,reason:'Possible match to an existing property entry'};
    if(matches.length)return {category,destination:''};
    if(chosen)return {category,destination:chosen,reason:knownMortgage?'Lender and expected payment match':'Matches a previously reviewed payment'};
    if(fallback?.startsWith('property:')&&property.properties.some(p=>'property:'+p.id===fallback)){
      return {category,destination:fallback,reason:'Uses the property selected for this statement'};
    }
    if(fallback==='personal'&&!['Mortgage payment','Rent received'].includes(category)){
      return {category,destination:'personal',reason:'Uses your Everyday spending default'};
    }
    return {category,destination:''};
  }

  function autoStatement(property,finance,draft,makeId) {
    const entries=[], byFingerprint=new Map(), exact=new Set(), reservedLinks=new Set();
    const accountClaims=new Map((finance.autoAccountClaims||[]).map(claim=>[claim.legacyKey,normal(claim.account)]));
    let unresolved=0, unassigned=0, claimsAdded=0;
    const remember=row=>{
      const identity=rowKey(row), fingerprint=key(...fingerprintParts(row));
      exact.add(identity);
      if(!byFingerprint.has(fingerprint))byFingerprint.set(fingerprint,[]);
      byFingerprint.get(fingerprint).push({identity,account:normal(row.account)});
    };
    finance.rows.forEach(remember);
    for(const candidate of draft){
      if(!candidate||candidate.reason||!text(candidate.account,60)||!validDate(candidate.date)||
        !text(candidate.description,180)||!pence(candidate.amount)||!candidate.amount||
        !Number.isInteger(candidate.occurrence)||candidate.occurrence<1){
        unresolved++;
        continue;
      }
      // The extracted source line is temporary review evidence, not a record
      // field. Keep only the transaction values on successful import.
      const {account,date,description,amount,occurrence}=candidate;
      const row={account,date,description,amount,occurrence};
      const identity=rowKey(row), previous=byFingerprint.get(key(...fingerprintParts(row)))||[];
      let duplicate=exact.has(identity);
      if(!duplicate&&statementAccount(account)){
        const identified=record=>statementAccount(record.account)?record.account:accountClaims.get(record.identity);
        const hasSame=previous.some(record=>identified(record)===normal(account));
        if(hasSame)duplicate=true;
        else if(previous.length===1&&!identified(previous[0])){
          accountClaims.set(previous[0].identity,normal(account));
          claimsAdded++;
          duplicate=true;
        }
      }
      if(!duplicate&&unknownStatementAccount(account)){
        if(previous.length===1)duplicate=true;
        else if(previous.length>1){unresolved++;continue;}
      }
      if(duplicate){entries.push({row,destination:'skip'});continue;}
      let {category,destination}=statementPlacement(property,finance,row,'review');
      if(destination.startsWith('link:')){
        if(reservedLinks.has(destination))destination='';
        else reservedLinks.add(destination);
      }
      if(!categories.includes(category)||category==='Mortgage payment'&&amount>0||
        (category==='Rent received'||category==='Employment income')&&amount<0)category='Other';
      if(category==='Employment income')destination='personal';
      if(!destination||destination==='personal'){
        if(['Mortgage payment','Rent received'].includes(category))unassigned++;
        destination='personal';
      }
      entries.push({row,destination,category});
      remember(row);
    }
    const state=claimsAdded?{...finance,autoAccountClaims:[...accountClaims].map(([legacyKey,account])=>({legacyKey,account}))}:finance;
    return {...applyStatement(property,state,entries,makeId),unresolved,unassigned,claimsAdded};
  }

  function reviewPdfRows(draft,data) {
    if (data.pdfChecked!=='on') fail('Confirm the reviewed rows against the original PDF before saving');
    const occurrences=new Map();
    return draft.map((source,index)=>{
      const destination=data['destination_'+index];
      if (!destination) fail('Choose where every PDF row goes, or skip it');
      const description=String(data['description_'+index]??'').trim();
      const date=data['date_'+index], direction=data['direction_'+index];
      let amount;
      try {
        const absolute=parseMoney(data['amount_'+index]);
        if (absolute<=0 || !['in','out'].includes(direction)) fail('Check the amount and payment direction');
        amount=direction==='out'?-absolute:absolute;
        if (!text(description,180)||!validDate(date)) fail('Check the payment date and description');
      } catch (error) {
        if (destination==='skip') return {row:source,destination,category:'Other'};
        fail('PDF row '+(index+1)+': '+error.message);
      }
      const base=key(normal(source.account),date,normal(description),amount);
      const occurrence=(occurrences.get(base)||0)+1;
      occurrences.set(base,occurrence);
      return {row:{account:source.account,date,description,amount,occurrence},destination,category:data['category_'+index]};
    });
  }

  function applyStatement(property, finance, entries, makeId) {
    const rows=finance.rows.slice(), transactions=property.transactions.slice();
    const seen=new Set(rows.map(rowKey));
    const linked=new Set(rows.filter(r=>r.scope==='property').map(r=>String(r.transactionId)));
    let added=0, skipped=0;
    for (const {row,destination,category} of entries) {
      if (destination==='skip') {skipped++;continue;}
      const identity=rowKey(row);
      if (seen.has(identity)) {skipped++;continue;}
      if (!categories.includes(category)) fail('Choose a valid spending category');
      if (category==='Employment income'&&(row.amount<=0||destination!=='personal')) fail('Save employment income as money in under Everyday spending');
      if (category==='Rent received'&&row.amount<=0) fail('Rent received must be money in');
      if (category==='Mortgage payment'&&row.amount>=0) fail('A mortgage payment must be money out');
      let transactionId=null;
      if (destination.startsWith('link:')) {
        const match=matchingTransactions(property,row).find(t=>String(t.id)===destination.slice(5));
        if (!match||linked.has(String(match.id))) fail('An existing transaction is unavailable or was selected twice');
        transactionId=match.id;
      } else if (destination.startsWith('property:')) {
        const target=property.properties.find(p=>String(p.id)===destination.slice(9));
        if (!target) fail('A selected property no longer exists');
        transactionId=makeId();
        transactions.push({id:transactionId,propertyId:target.id,type:row.amount>0?'income':'expense',category,amount:Math.abs(row.amount)/100,date:row.date,note:row.description,statementImport:true});
      } else if (destination!=='personal') fail('Review every transaction before saving');
      if (transactionId!==null) linked.add(String(transactionId));
      rows.push({...row,category,scope:transactionId===null?'personal':'property',transactionId});
      seen.add(identity);
      added++;
    }
    const next={...finance,rows};
    validate(next);
    return {finance:next,transactions,added,skipped};
  }

  function monthRange(end,count) {
    const [y,m]=end.split('-').map(Number);
    return Array.from({length:count},(_,i)=>new Date(Date.UTC(y,m-count+i,1)).toISOString().slice(0,7));
  }

  function ledger(property,finance,scope,propertyId) {
    if (scope==='banking') return finance.rows.slice();
    if (scope==='personal') return finance.rows.filter(row=>row.scope==='personal');
    const imported=new Map(finance.rows.filter(row=>row.scope==='property').map(row=>[String(row.transactionId),row]));
    return property.transactions.filter(row=>!propertyId||String(row.propertyId)===String(propertyId)).map(row=>({
      date:row.date, description:row.note||row.category||'Transaction',category:imported.get(String(row.id))?.category||row.category||'Other',
      amount:Math.round(Number(row.amount)*100)*(row.type==='income'?1:-1)
    })).filter(row=>validDate(row.date)&&pence(row.amount));
  }

  function timeline(rows,end,count) {
    const months=new Map(monthRange(end,count).map(month=>[month,{month,income:0,mortgage:0,other:0,net:0,count:0}]));
    for (const row of rows) {
      const month=months.get(row.date.slice(0,7));
      if (!month) continue;
      month.count++;
      if (row.amount>0) month.income+=row.amount;
      else if (row.category==='Mortgage payment') month.mortgage-=row.amount;
      else month.other-=row.amount;
      month.net+=row.amount;
    }
    return [...months.values()];
  }

  const merchantLabel=description=>description.replace(/\b\d{4,}\b/g,'').replace(/\s+/g,' ').trim();
  const merchantFor=description=>normal(merchantLabel(description));

  function recurringGroups(rows,end,banking) {
    const months=new Set(monthRange(end,6)), groups=new Map();
    for (const row of rows) {
      if ((!banking&&row.scope!=='personal')||row.amount>=0||!months.has(row.date.slice(0,7))) continue;
      const merchant=merchantFor(row.description);
      if (!merchant) continue;
      const group=key(normal(row.account),merchant);
      if (!groups.has(group)) groups.set(group,[]);
      groups.get(group).push(row);
    }
    return groups;
  }

  function recurringPatterns(groups) {
    const found=[];
    for (const [group,candidates] of groups) {
      const ordered=candidates.slice().sort((a,b)=>b.date.localeCompare(a.date));
      const latest=ordered[0];
      const matching=[latest];
      for (const row of ordered.slice(1)) {
        const previous=matching.at(-1);
        const distance=(dateFrom(previous.date)-dateFrom(row.date))/86400000;
        if (distance>40) break;
        if (distance>=24 && previous.date.slice(0,7)!==row.date.slice(0,7)
          && Math.abs(row.amount-latest.amount)<=Math.max(100,Math.abs(latest.amount)*.15)) matching.push(row);
      }
      if (matching.length>=3) found.push({group,description:latest.description,amount:-latest.amount,dates:matching.map(r=>r.date)});
    }
    return found.sort((a,b)=>b.amount-a.amount);
  }

  function recurring(rows,end,{banking=false}={}) {
    return recurringPatterns(recurringGroups(rows,end,banking));
  }

  function cleanBankRows(rows) {
    return rows.filter(row=>row&&!row.reason&&text(row.account,60)&&text(row.description,180)&&validDate(row.date)&&pence(row.amount)&&row.amount!==0);
  }

  function matchedTransfers(rows) {
    const groups=new Map();
    const transferLabel=/^(?:internal transfer\b|own[- ]account transfer\b|transfer between (?:my |our |your |own )?accounts\b|transfer (?:to|from) (?:my|our|your|own) (?:[a-z]+ )?account\b)/i;
    for (const row of rows) {
      if(!statementAccount(row.account)||!transferLabel.test(normal(row.description)))continue;
      const group=key(row.date,Math.abs(row.amount));
      if(!groups.has(group))groups.set(group,[]);
      groups.get(group).push(row);
    }
    const matched=new Set();
    for (const pair of groups.values()) {
      if(pair.length!==2||pair[0].amount!==-pair[1].amount||normal(pair[0].account)===normal(pair[1].account))continue;
      pair.forEach(row=>matched.add(row));
    }
    return matched;
  }

  const emptyBankTotals=()=>({income:0,outgoings:0,net:0,spending:0,transferIn:0,transferOut:0,count:0});

  function addBankAmount(totals,row,transfer) {
    totals.count++;
    totals.net+=row.amount;
    if (row.amount>0){
      totals.income+=row.amount;
      if(transfer)totals.transferIn+=row.amount;
    }else{
      totals.outgoings-=row.amount;
      if(transfer)totals.transferOut-=row.amount;
      else totals.spending-=row.amount;
    }
  }

  function analyseBankRows(allRows,period,end,reviews) {
    const matched=matchedTransfers(allRows);
    const months=new Map(period.map(month=>[month,{month,...emptyBankTotals()}]));
    const totals=emptyBankTotals(), byCategory=new Map(), byPayee=new Map(), rows=[];
    for(const row of allRows){
      const month=months.get(row.date.slice(0,7));
      if(!month)continue;
      const transfer=matched.has(row);
      addBankAmount(month,row,transfer);
      addBankAmount(totals,row,transfer);
      rows.push({...row,transfer});
      if(transfer||row.amount>0)continue;
      const category=categories.includes(row.category)?row.category:'Other';
      if(!byCategory.has(category))byCategory.set(category,{category,amount:0,count:0});
      const categoryTotals=byCategory.get(category);
      categoryTotals.amount-=row.amount;
      categoryTotals.count++;
      const merchant=merchantFor(row.description)||normal(row.description);
      if(!byPayee.has(merchant))byPayee.set(merchant,{description:merchantLabel(row.description)||row.description,amount:0,count:0,dates:[]});
      const payee=byPayee.get(merchant);
      payee.amount-=row.amount;
      payee.count++;
      payee.dates.push(row.date);
    }

    const groups=end?recurringGroups(allRows.filter(row=>!matched.has(row)),end,true):new Map();
    const patterns=new Map(recurringPatterns(groups).map(pattern=>[pattern.group,pattern]));
    const reviewStatus=new Map(reviews.map(review=>[review.group,review.status]));
    const recurringRows=[];
    for(const [group,candidates] of groups){
      const status=reviewStatus.get(group)||'possible';
      let pattern=patterns.get(group);
      if(!pattern&&status==='confirmed'){
        const ordered=[...candidates].sort((a,b)=>b.date.localeCompare(a.date));
        pattern={group,description:ordered[0].description,amount:-ordered[0].amount,dates:ordered.map(row=>row.date)};
      }
      if(pattern)recurringRows.push({...pattern,status});
    }

    const repeatStatus=new Map();
    for(const bill of recurringRows){
      if(bill.status==='dismissed')continue;
      const merchant=merchantFor(bill.description);
      if(repeatStatus.get(merchant)!=='confirmed')repeatStatus.set(merchant,bill.status);
    }
    const bySpend=(a,b)=>b.amount-a.amount;
    const payees=[...byPayee.values()].sort(bySpend);
    rows.sort((a,b)=>b.date.localeCompare(a.date));
    return {rows,months:[...months.values()],totals,categories:[...byCategory.values()].sort(bySpend),
      payees:payees.map(({description,amount,count})=>({description,amount,count})),
      repeats:payees.filter(row=>row.count>1).map(row=>({...row,dates:row.dates.sort(),recurringStatus:repeatStatus.get(merchantFor(row.description))??null})),
      recurring:recurringRows.sort(bySpend),
      coverage:{start:rows.at(-1)?.date??null,end:rows[0]?.date??null,accounts:new Set(rows.map(row=>normal(row.account))).size}};
  }

  function bankInsights(finance,end,count=1) {
    if(!validDate(end+'-01')||!Number.isSafeInteger(count)||count<1||count>120)fail('Choose a valid banking period');
    const rows=cleanBankRows(finance.rows);
    const result=analyseBankRows(rows,monthRange(end,count),end,finance.repeatReviews);
    const [previousMonth,month]=monthRange(end,2);
    const previousRows=rows.filter(row=>row.date.startsWith(previousMonth));
    const currentRows=rows.filter(row=>row.date.startsWith(month));
    const accounts=entries=>new Set(entries.map(row=>normal(row.account)));
    const previousAccounts=accounts(previousRows), currentAccounts=accounts(currentRows);
    let comparison=null;
    // Avoid comparing a month with no statement rows, or different accounts.
    if(previousAccounts.size&&previousAccounts.size===currentAccounts.size&&[...previousAccounts].every(account=>currentAccounts.has(account))){
      const matched=matchedTransfers([...previousRows,...currentRows]);
      const spendingFor=entries=>entries.reduce((sum,row)=>sum+(row.amount<0&&!matched.has(row)?-row.amount:0),0);
      const previousSpending=spendingFor(previousRows), spending=spendingFor(currentRows);
      comparison={month,previousMonth,spending,previousSpending,change:spending-previousSpending};
    }
    return {...result,comparison};
  }

  function statementInsights(rows) {
    const usable=cleanBankRows(rows);
    const period=[...new Set(usable.map(row=>row.date.slice(0,7)))].sort();
    return {...analyseBankRows(usable,period,period.at(-1),[]),comparison:null};
  }

  function documentFields(input,kind) {
    const {names,rows}=csvTable(input);
    if (rows.length!==1) fail('Use one document row at a time');
    const allowed=kind==='payslip'
      ? ['employer','date','taxableYtd','payeYtd','pension','taxCode','annualPay','annualPaye']
      : ['lender','date','balance','payment','rate','fixedEnd','year','annualInterest'];
    const values={};
    for (const field of allowed) {
      const i=names.indexOf(header(field));
      if (i>=0) values[field]=rows[0][i];
    }
    if (!values.date||!values[kind==='payslip'?'employer':'lender']) fail('Use the matching CSV template and fill in the required columns');
    values.date=parseDate(values.date);
    if (values.fixedEnd) values.fixedEnd=parseDate(values.fixedEnd);
    return values;
  }

  function upsertDocument(finance,kind,values,propertyId) {
    const money=(name,required=false)=>values[name]!==''&&values[name]!==undefined ? parseMoney(values[name]) : required?fail('Complete the required figures'):null;
    const string=(name,max)=>String(values[name]??'').trim().slice(0,max);
    const date=parseDate(values.date);
    let list, identity, record;
    if (kind==='payslip') {
      list='payslips';identity=periodKey;
      record={employer:string('employer',100),date,taxableYtd:money('taxableYtd',true),payeYtd:money('payeYtd',true),
        pension:money('pension'),taxCode:string('taxCode',20)||null,annualPay:money('annualPay'),annualPaye:money('annualPaye')};
    } else {
      list='mortgages';identity=mortgageKey;
      const rate=string('rate',20);
      record={propertyId,date,lender:string('lender',100),balance:money('balance',true),payment:money('payment',true),
        rate:rate===''?null:Number(rate),fixedEnd:values.fixedEnd?parseDate(values.fixedEnd):null,year:string('year',4)||null,annualInterest:money('annualInterest')};
    }
    const next={...finance,[list]:[...finance[list].filter(r=>identity(r)!==identity(record)),record]};
    return validate(next);
  }

  function payroll(finance,year) {
    const latest=new Map();
    for (const row of finance.payslips) {
      if (taxYear(row.date)!==year) continue;
      const employer=normal(row.employer);
      if (!latest.has(employer)||latest.get(employer).date<row.date) latest.set(employer,row);
    }
    return [...latest.values()];
  }

  return {empty,validate,categories,parseMoney,validDate,taxYear,rowKey,statement,pdfSuggestion,statementPlacement,matchingTransactions,reviewPdfRows,applyStatement,autoStatement,ledger,timeline,recurring,bankInsights,statementInsights,documentFields,upsertDocument,payroll};
});
