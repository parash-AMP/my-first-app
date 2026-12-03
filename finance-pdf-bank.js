(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./finance.js'));
  else root.AMPFinancePdfBank = factory(root.AMPFinance);
})(globalThis, function (F) {
  'use strict';

  const monthNames = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const monthPart = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
  const datePart = '(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}|\\d{1,2}\\s+'+monthPart+'\\.?(?:[ ,]+(?:\\d{4}|\\d{2}))?)';
  const startsDate = new RegExp('^('+datePart+')(?=\\s|$)','i');
  const anyDate = new RegExp('\\b'+datePart+'\\b','gi');
  const moneyPart = '(?:[+-]\\s*)?(?:\\(\\s*)?(?:£\\s*)?(?:[+-]\\s*)?(?:\\d{1,3}(?:,\\d{3})+|\\d+)\\.\\d{2}(?:\\s*\\))?(?:\\s*(?:CR|DR))?';
  const entireMoney = new RegExp('^'+moneyPart+'$','i');
  const tokens = value => [...value.matchAll(new RegExp('(?:^|\\s)('+moneyPart+')(?=\\s|$)','gi'))]
    .map(match=>({text:match[1],index:match.index+match[0].indexOf(match[1])}));
  const marker = /^(?:(?:opening|starting|closing|ending|previous|running|new)\s+balance|balance\s+(?:brought|carried)\s+forward|brought\s+forward|carried\s+forward)\b/i;
  const total = /^(?:totals?\b|statement summary\b|(?:total\s+)?money\s+(?:in|out)\b)/i;
  const currency = /(?:[€$]|\b(?:EUR|USD|AUD|CAD|CHF|JPY)\b)/i;
  const keywords = {
    debit:/\b(?:money\s*out|paid\s*out|debit(?:s|\s+amount)?|withdrawals?|payments\s+out)\b/gi,
    credit:/\b(?:money\s*in|paid\s*in|credit(?:s|\s+amount)?|deposits?|payments\s+in)\b/gi,
    amount:/\b(?:transaction\s+)?amount\b/gi,
    balance:/\b(?:running\s+)?balance\b/gi
  };

  function dateFor(raw, order, period) {
    const value = raw.trim();
    if (F.validDate(value)) return value;
    const date = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})$/);
    const named = value.match(new RegExp('^(\\d{1,2})\\s+('+monthPart+')\\.?(?:[ ,]+(\\d{4}|\\d{2}))?$','i'));
    if (!date&&!named) return null;
    const day = date&&order==='mdy'?date[2]:(date||named)[1];
    const month = date ? Number(order==='mdy'?date[1]:date[2]) : monthNames.indexOf(named[2].slice(0,3).toLowerCase())+1;
    const year = (date||named)[3];
    const suffix = '-'+String(month).padStart(2,'0')+'-'+day.padStart(2,'0');
    if (year?.length===4) return F.validDate(year+suffix)?year+suffix:null;
    if (!period) return null;
    const matches=[];
    for(let candidate=Number(period[0].slice(0,4));candidate<=Number(period[1].slice(0,4));candidate++){
      const y=String(candidate);
      if(year&&y.slice(-2)!==year)continue;
      const result=y+suffix;
      if(F.validDate(result)&&result>=period[0]&&result<=period[1])matches.push(result);
    }
    return matches.length===1?matches[0]:null;
  }

  function statementPeriod(lines, order) {
    const candidates=new Map();
    for(const {text} of lines){
      if(!/\b(?:statement period|statement dates|period from|period|from|to)\b|\s[-–—]\s/i.test(text))continue;
      const dates=[...text.matchAll(anyDate)].map(m=>dateFor(m[0],order,null));
      if(dates.length!==2||!dates[0]||!dates[1]||dates[0]>dates[1])continue;
      const days=(Date.parse(dates[1])-Date.parse(dates[0]))/86400000;
      if(days<=370)candidates.set(dates.join('/'),dates);
    }
    return candidates.size===1?[...candidates.values()][0]:null;
  }

  function flatten(pages) {
    return pages.flatMap((page,index)=>page.lines.map((line,lineIndex)=>{
      const items=typeof line==='string'?[]:(line.items||[]).filter(item=>typeof item.text==='string'&&Number.isFinite(item.x))
        .map(item=>({...item,text:item.text.trim(),width:Number.isFinite(item.width)?item.width:0})).filter(item=>item.text).sort((a,b)=>a.x-b.x);
      const text=(typeof line==='string'?line:line.text||items.map(item=>item.text).join(' ')).replace(/[\u00a0\u202f]/g,' ').replace(/−/g,'-').trim();
      return {page:page.page??index+1,line:lineIndex+1,text,items};
    })).filter(line=>line.text);
  }

  function header(line) {
    if(!/\bdate\b/i.test(line.text)||!/\b(?:description|transaction|details|narrative|particulars|counterparty|payee|merchant)\b/i.test(line.text))return null;
    if(startsDate.test(line.text))return null;
    let offset=0;
    const spans=line.items.map(item=>{
      const from=offset;
      offset+=item.text.length+1;
      return {from,to:offset-1,item};
    });
    const raw=spans.length?spans.map(span=>span.item.text).join(' '):line.text;
    const columns={};
    for(const [role,pattern] of Object.entries(keywords)){
      const matches=[...raw.matchAll(pattern)];
      if(matches.length!==1)continue;
      const match=matches[0];
      // Debit amount and credit amount are a single column heading each.
      if(role==='amount'&&/\b(?:debit|credit)\s*$/i.test(raw.slice(0,match.index)))continue;
      const hits=spans.filter(span=>span.from<match.index+match[0].length&&span.to>match.index);
      columns[role]=hits.length?(hits[0].item.x+hits.at(-1).item.x+hits.at(-1).item.width)/2:null;
    }
    if(!['debit','credit','amount'].some(role=>Object.hasOwn(columns,role)))return null;
    if(Object.hasOwn(columns,'amount')&&(Object.hasOwn(columns,'debit')||Object.hasOwn(columns,'credit')))return null;
    return columns;
  }

  function amountFor(raw) {
    const value=raw.trim().replace(/−/g,'-');
    const suffix=value.match(/\s*(CR|DR)$/i)?.[1]?.toUpperCase();
    const number=value.replace(/\s*(?:CR|DR)$/i,'').replace(/\s/g,'').replace(/^£([+-])/,'$1£');
    const pence=F.parseMoney(number);
    const sign=suffix==='DR'?-1:suffix==='CR'?1:null;
    const explicit=/^[+-]|^\(/.test(number);
    if(sign&&explicit&&Math.sign(pence)!==sign&&pence!==0)throw Error('Conflicting signs on the printed amount');
    return {pence:sign?Math.abs(pence)*sign:pence,explicit:!!sign||explicit};
  }

  function alignedValues(line, columns) {
    const known=Object.entries(columns).filter(([,x])=>x!==null).sort((a,b)=>a[1]-b[1]);
    if(!known.length||!line.items.length||new Set(known.map(([,x])=>x)).size!==known.length)return null;
    const values={};
    for(const [index,item] of line.items.entries()){
      const next=line.items[index+1];
      const previous=line.items[index-1];
      const debitCredit=next&&/^(CR|DR)$/i.test(next.text)&&next.x-(item.x+item.width)<=12?next.text:'';
      const sign=previous&&/^[+-]$/.test(previous.text.replace(/−/g,'-'))&&item.x-(previous.x+previous.width)<=12?previous.text:'';
      const value=(sign+item.text+(debitCredit?' '+debitCredit:'')).replace(/−/g,'-');
      if(!entireMoney.test(value))continue;
      const x=item.x+item.width/2;
      const scores=known.map(([role,position])=>({role,distance:Math.abs(position-x)})).sort((a,b)=>a.distance-b.distance);
      const best=scores[0];
      if(best.distance>42)continue;
      if(scores[1]&&scores[1].distance-best.distance<4)throw Error('Amount falls between transaction columns');
      if(values[best.role])throw Error('More than one amount is in a transaction column');
      values[best.role]={...amountFor(value),print:value};
    }
    return Object.keys(values).length?values:null;
  }

  function takeValues(line, columns, afterDate, candidates) {
    const positions=columns&&alignedValues(line,columns);
    if(positions)return positions;
    const ended=candidates.at(-1);
    if(!ended||ended.index+ended.text.length!==afterDate.length)throw Error('Could not identify the end of the transaction line');
    if(!columns)throw Error('Transaction columns were not recognised');
    const hasBalance=Object.hasOwn(columns,'balance');
    if(candidates.length!==(hasBalance?2:1))throw Error('Could not distinguish the payment amount from other numbers');
    const parsed=amountFor(candidates[0].text);
    const values={amount:{...parsed,print:candidates[0].text}};
    if(hasBalance)values.balance={...amountFor(ended.text),print:ended.text};
    if(!hasBalance&&!parsed.explicit){
      const debit=Object.hasOwn(columns,'debit');
      const credit=Object.hasOwn(columns,'credit');
      if(debit!==credit) {values[debit?'debit':'credit']=values.amount;delete values.amount;}
    }
    return values;
  }

  function descriptionFor(remainder, values, candidates) {
    const transactionValues=new Map();
    const compact=value=>value.replace(/−/g,'-').replace(/[£\s]/g,'').toUpperCase();
    const numbers=Object.values(values);
    for(const value of numbers){
      const print=compact(value.print);
      transactionValues.set(print,(transactionValues.get(print)||0)+1);
    }
    // Remove the debit/credit and balance tail together, without interpreting a date
    // or other number that appears within the printed narrative itself.
    let cursor=remainder.length;
    for(let count=0;count<numbers.length;count++){
      const match=candidates.find(item=>item.index+item.text.length===cursor);
      const print=match&&compact(match.text);
      if(!match||!transactionValues.get(print))throw Error('The printed numbers could not all be matched to the transaction columns');
      transactionValues.set(print,transactionValues.get(print)-1);
      cursor=remainder.slice(0,match.index).trimEnd().length;
    }
    const description=remainder.slice(0,cursor).trim().replace(/^[|\s]+|[|\s]+$/g,'');
    if(!description||entireMoney.test(description)||description===remainder&&candidates.length)throw Error('The transaction description could not be separated from its amounts');
    if(description.length>180)throw Error('Review the transaction description, which is longer than AMP can store');
    return description;
  }

  const sourceFor=line=>({page:line.page,line:line.line,text:line.text.slice(0,500)});

  function candidate(line, rawDate, date, columns) {
    const source=sourceFor(line);
    const remainder=rawDate?line.text.slice(rawDate.length).trim():line.text;
    const printed=tokens(remainder);
    const summary=marker.test(remainder);
    const balanceKind=/^(?:opening|starting)\s+balance\b/i.test(remainder)?'opening'
      : /^(?:closing|ending)\s+balance\b/i.test(remainder)?'closing':null;
    const result={source,date};
    try{
      if(summary){
        if(printed.length!==1)return {boundary:true,source};
        return {boundary:true,source,balanceKind,balance:amountFor(printed[0].text).pence};
      }
      if(!date)throw Error('The full transaction date could not be established');
      if(currency.test(remainder))throw Error('A non-GBP currency appears in this transaction');
      if(!columns)throw Error('Transaction columns were not recognised');
      const values=takeValues(line,columns,remainder,printed);
      result.balance=values.balance?.pence;
      result.description=descriptionFor(remainder,values,printed);
      const entries=['debit','credit','amount'].filter(role=>values[role]&&values[role].pence!==0);
      if(entries.length!==1)throw Error('A single non-zero transaction amount could not be established');
      const role=entries[0], value=values[role];
      if((role==='debit'&&value.pence>0&&value.explicit)||(role==='credit'&&value.pence<0))throw Error('The amount sign conflicts with the printed column');
      result.magnitude=Math.abs(value.pence);
      if(role==='debit')result.amount=-result.magnitude;
      else if(role==='credit')result.amount=result.magnitude;
      else if(value.explicit)result.amount=value.pence;
    }catch(error){
      if(summary)return {boundary:true,source};
      result.reason=error.message;
    }
    return result;
  }

  function verifyBalances(entries) {
    const dated=entries.filter(e=>e.date&&!e.boundary);
    let ascending=false, descending=false;
    for(let index=1;index<dated.length;index++){
      const a=dated[index-1].date,b=dated[index].date;
      if(a<b)ascending=true;
      if(a>b)descending=true;
    }
    if(ascending&&descending)return {checks:0,mismatches:0,unsorted:true};
    // If every row is the same date, try both orders against explicit signs
    // before interpreting any unsigned amount by its running balance.
    const strategies=ascending?[-1]:descending?[1]:[-1,1];
    const alternatives=strategies.map(step=>entries.map((entry,i)=>{
      const prior=entries[i+step];
      if(entry.boundary||entry.reason||entry.balance===undefined||prior?.balance===undefined||prior.reason)return null;
      return entry.balance-prior.balance;
    }));
    const mismatch=(entry,difference)=>difference!==null&&(Math.abs(difference)!==entry.magnitude||entry.amount!==undefined&&entry.amount!==difference);
    const scores=alternatives.map(list=>list.reduce((n,difference,i)=>n+Number(mismatch(entries[i],difference)),0));
    const min=Math.min(...scores);
    const remaining=alternatives.filter((_,i)=>scores[i]===min);
    let checks=0,mismatches=0;
    for(const [index,entry] of entries.entries()){
      const delta=remaining[0][index];
      if(delta===null||!remaining.every(list=>list[index]===delta)){
        // If both plausible orderings disagree, explicit withdrawal/deposit
        // columns stay usable, but a conflict under both must be reviewed.
        if(remaining.every(list=>mismatch(entry,list[index]))){
          entry.reason='Transaction does not reconcile to the printed running balance';
          mismatches++;
        }
        continue;
      }
      if(mismatch(entry,delta)){
        entry.reason='Transaction does not reconcile to the printed running balance';
        mismatches++;
      }else{
        entry.amount=delta;
        checks++;
      }
    }
    return {checks,mismatches,unsorted:false};
  }

  function rowsFor(entries,account) {
    const occurrences=new Map();
    const rows=[],unresolved=[];
    for(const entry of entries){
      if(entry.boundary)continue;
      const reason=entry.reason||(!entry.amount?'Could not tell whether the amount was paid in or paid out':null);
      if(reason){
        const {source,date,description,amount}=entry;
        unresolved.push({source,reason,...(date?{date}:{}),...(description?{description}:{}),...(amount!==undefined?{amount}:{})});
        continue;
      }
      const {source,date,description,amount}=entry;
      const csv=['Date,Description,Amount',date+',"'+description.replaceAll('"','""')+'",'+(amount/100).toFixed(2)].join('\n');
      const [converted]=F.statement(csv,{account,order:'dmy'});
      const key=F.rowKey(converted);
      const occurrence=(occurrences.get(key)||0)+1;
      occurrences.set(key,occurrence);
      rows.push({...converted,occurrence,source});
    }
    return {rows,unresolved};
  }

  function checkStatementTotal(entries,rows,unresolved,warnings) {
    const opening=entries.filter(entry=>entry.balanceKind==='opening');
    const closing=entries.filter(entry=>entry.balanceKind==='closing');
    if(opening.length!==1||closing.length!==1||!rows.length||unresolved.length)return;
    const total=rows.reduce((sum,row)=>sum+row.amount,0);
    if(total!==closing[0].balance-opening[0].balance){
      warnings.push('Extracted transactions do not add up to the difference between the printed opening and closing balances. Compare the review to the whole statement before saving.');
    }
  }

  function statement(pages,{account,order='dmy'}) {
    if(typeof account!=='string'||!account.trim()||account.length>60)throw Error('Enter a short account label');
    if(!Array.isArray(pages)||!pages.length||pages.some(page=>!Array.isArray(page.lines)))throw Error('No readable statement pages were supplied');
    const lines=flatten(pages);
    if(!lines.length)throw Error('This PDF has no readable text. Export a bank CSV or use a text-based statement PDF');
    for(const {text} of lines){
      const accountCurrency=text.match(/\b(?:account\s+currency|statement\s+currency|balance\s+currency|currency\s*:)\s*:?\s*([A-Za-z]{3})\b/i)?.[1]?.toUpperCase();
      if(accountCurrency&&accountCurrency!=='GBP')throw Error('Only GBP bank statements are supported');
    }
    const period=statementPeriod(lines,order);
    const entries=[];
    let columns=null, lastDate=null, currentPage=null, sawHeader=false;
    for(const line of lines){
      if(line.page!==currentPage){currentPage=line.page;lastDate=null;}
      const parsedHeader=header(line);
      if(parsedHeader){
        if(currency.test(line.text))throw Error('Only GBP bank statements are supported');
        columns=parsedHeader;sawHeader=true;lastDate=null;continue;
      }
      if(total.test(line.text)){lastDate=null;continue;}
      const rawDate=line.text.match(startsDate)?.[1];
      const numberLine=tokens(line.text).length>0;
      if(!numberLine){
        // Some banks print the date alone above a group of transactions.
        if(rawDate===line.text&&columns)lastDate=dateFor(rawDate,order,period);
        else if(rawDate&&columns){
          lastDate=null;
          entries.push({source:sourceFor(line),date:dateFor(rawDate,order,period),reason:'A dated line has no readable transaction amount'});
        }
        continue;
      }
      if(!rawDate&&!marker.test(line.text)){
        if(!columns)continue;
        // Undated entries need numeric column evidence. Without a previous
        // date on this page, leave the date for explicit review.
        let aligned;
        try{aligned=alignedValues(line,columns);}
        catch(error){entries.push({source:sourceFor(line),date:lastDate,reason:error.message});continue;}
        if(!aligned||!Object.keys(aligned).some(role=>role!=='balance'))continue;
      }
      const date=rawDate?dateFor(rawDate,order,period):lastDate;
      if(rawDate)lastDate=date;
      const evaluated=candidate(line,rawDate,date,columns);
      entries.push(evaluated);
      if(evaluated.boundary)lastDate=null;
    }
    const verification=verifyBalances(entries);
    const {rows,unresolved}=rowsFor(entries,account.trim());
    if(!rows.length&&!unresolved.length)throw Error('No transaction table could be read from this PDF. Try the bank’s CSV export');
    const warnings=[];
    if(!sawHeader)warnings.push('No recognised bank transaction header. No rows were imported automatically.');
    if(!verification.checks)warnings.push('No transaction was verified against consecutive running balances. Compare every amount with the statement.');
    if(verification.unsorted)warnings.push('The statement order could not be established. Running balances were not used to infer amounts.');
    if(verification.mismatches)warnings.push('Some printed running balances do not reconcile. Resolve those rows before saving.');
    if(unresolved.length)warnings.push(unresolved.length+' candidate transaction'+(unresolved.length===1?' needs':'s need')+' manual review.');
    checkStatementTotal(entries,rows,unresolved,warnings);
    return {rows,warnings,unresolved};
  }

  return {statement};
});
