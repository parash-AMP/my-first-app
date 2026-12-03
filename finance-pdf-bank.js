(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./finance.js'));
  else root.AMPFinancePdfBank = factory(root.AMPFinance);
})(globalThis, function (F) {
  'use strict';

  const monthNames = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const monthPart = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
  const datePart = '(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}|\\d{1,2}\\s+'+monthPart+'\\.?(?:[ ,]+(?:\\d{4}|\\d{2}))?)';
  const weekday = '(?:Mon(?:day)?|Tue(?:sday)?|Wed(?:nesday)?|Thu(?:rsday)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?)[.,]?\\s+';
  const startsDate = new RegExp('^((?:'+weekday+')?'+datePart+')(?=\\s|$)','i');
  const anyDate = new RegExp('\\b'+datePart+'\\b','gi');
  const moneyPart = '(?:[+-]\\s*)?(?:\\(\\s*)?(?:£\\s*)?(?:[+-]\\s*)?(?:\\d{1,3}(?:,\\d{3})+|\\d+)\\.\\d{2}(?:\\s*\\))?(?:\\s*(?:CR|DR))?';
  const entireMoney = new RegExp('^'+moneyPart+'$','i');
  const tokens = value => [...value.matchAll(new RegExp('(?:^|\\s)('+moneyPart+')(?=\\s|$)','gi'))]
    .map(match=>({text:match[1],index:match.index+match[0].indexOf(match[1])}));
  const marker = /^(?:(?:opening|starting|closing|ending|previous|running|new)\s+balance|balance\s+(?:brought|carried)\s+forward|brought\s+forward|carried\s+forward)\b/i;
  const total = /^(?:totals?\b|statement summary\b|(?:total\s+)?money\s+(?:in|out)\b)/i;
  const subtotalLabels = {
    credit:/^(?:total\s+)?(?:money\s+in|paid\s+in|payments\s+in|credits|deposits)\b/i,
    debit:/^(?:total\s+)?(?:money\s+out|paid\s+out|payments\s+out|debits|withdrawals|outgoings)\b/i
  };
  const currency = /(?:[€$]|\b(?:EUR|USD|AUD|CAD|CHF|JPY)\b)/i;
  const keywords = {
    debit:/\b(?:money\s*out|paid\s*out|debit(?:s|\s+amount)?|withdrawals?|payments\s+out)\b/gi,
    credit:/\b(?:money\s*in|paid\s*in|credit(?:s|\s+amount)?|deposits?|payments\s+in)\b/gi,
    amount:/\b(?:transaction\s+)?amount\b/gi,
    balance:/\b(?:running\s+)?balance\b/gi
  };

  function dateFor(raw, order, period) {
    const value = raw.trim().replace(new RegExp('^'+weekday,'i'),'');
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
      if(startsDate.test(text)&&tokens(text).length)continue;
      if(!/\b(?:statement period|statement dates|period from|period|from|to)\b|\s[-–—]\s/i.test(text))continue;
      const printed=[...text.matchAll(anyDate)].map(m=>m[0]);
      if(printed.length!==2)continue;
      const dates=printed.map(date=>dateFor(date,order,null));
      const day=86400000;
      if(dates[0]===null&&dates[1]!==null){
        dates[0]=dateFor(printed[0],order,[new Date(Date.parse(dates[1])-62*day).toISOString().slice(0,10),dates[1]]);
      }else if(dates[1]===null&&dates[0]!==null){
        dates[1]=dateFor(printed[1],order,[dates[0],new Date(Date.parse(dates[0])+62*day).toISOString().slice(0,10)]);
      }
      if(!dates[0]||!dates[1]||dates[0]>dates[1])continue;
      const days=(Date.parse(dates[1])-Date.parse(dates[0]))/86400000;
      if(days<=370)candidates.set(dates.join('/'),dates);
    }
    return candidates.size===1?[...candidates.values()][0]:null;
  }

  function confirmedPeriod(period) {
    if(period==null||period.start===''&&period.end==='')return null;
    const {start,end}=period;
    if(!F.validDate(start)||!F.validDate(end)||start>end||(Date.parse(end)-Date.parse(start))/86400000>370){
      throw Error('Enter a valid statement start and end date, no more than 370 days apart');
    }
    return [start,end];
  }

  function flatten(pages) {
    return pages.flatMap((page,index)=>page.lines.map((line,lineIndex)=>{
      const sourceItems=typeof line==='string'?[]:(line.items||[]).filter(item=>typeof item.text==='string'&&Number.isFinite(item.x))
        .map(item=>({...item,text:item.text.trim(),width:Number.isFinite(item.width)?item.width:0})).filter(item=>item.text).sort((a,b)=>a.x-b.x);
      // Some digital statements put a near-zero-width period after each cell
      // in the text layer. It is not part of the visible value.
      const items=sourceItems.filter(item=>item.text!=='.'||item.width>0.1);
      const printed=typeof line==='string'?line:items.length===sourceItems.length?line.text:'';
      const text=(printed||items.map(item=>item.text).join(' ')).replace(/[\u00a0\u202f]/g,' ').replace(/−/g,'-').trim();
      return {page:page.page??index+1,line:lineIndex+1,text,items,y:items[0]?.y};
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
    const columns={}, order=[];
    for(const [role,pattern] of Object.entries(keywords)){
      const matches=[...raw.matchAll(pattern)];
      if(matches.length!==1)continue;
      const match=matches[0];
      // Debit amount and credit amount are a single column heading each.
      if(role==='amount'&&/\b(?:debit|credit)\s*$/i.test(raw.slice(0,match.index)))continue;
      const hits=spans.filter(span=>span.from<match.index+match[0].length&&span.to>match.index);
      columns[role]=hits.length?(hits[0].item.x+hits.at(-1).item.x+hits.at(-1).item.width)/2:null;
      order.push({role,index:match.index});
    }
    if(!['debit','credit','amount'].some(role=>Object.hasOwn(columns,role)))return null;
    if(Object.hasOwn(columns,'amount')&&(Object.hasOwn(columns,'debit')||Object.hasOwn(columns,'credit')))return null;
    const narrative=raw.match(/\b(?:description|details|narrative|particulars|counterparty|payee|merchant)\b/i);
    const descriptionX=narrative&&spans.find(span=>span.to>narrative.index)?.item.x;
    const dateHeader=spans.find(span=>/^(?:(?:transaction|booking|posting|value)\s+)?date\b/i.test(span.item.text));
    return {columns,order:order.sort((a,b)=>a.index-b.index).map(hit=>hit.role),descriptionX,dateX:dateHeader?.item.x};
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

  function takeValues(line, layout, afterDate, candidates) {
    const positions=alignedValues(line,layout.columns);
    if(positions&&Object.keys(positions).some(role=>role!=='balance'))return positions;
    const ended=candidates.at(-1);
    if(!ended||ended.index+ended.text.length!==afterDate.length)throw Error('Could not identify the end of the transaction line');
    const {columns,order}=layout;
    const printedMoney=item=>({...amountFor(item.text),print:item.text});
    // When each heading has a value, their printed order is enough even if
    // PDF.js combined two numeric cells into one text item.
    if(candidates.length===order.length&&order.length>1){
      return Object.fromEntries(order.map((role,index)=>[role,printedMoney(candidates[index])]));
    }
    const hasBalance=order.at(-1)==='balance';
    if(candidates.length!==(hasBalance?2:1))throw Error('Could not distinguish the payment amount from other numbers');
    const parsed=printedMoney(candidates[0]);
    const debit=Object.hasOwn(columns,'debit');
    const credit=Object.hasOwn(columns,'credit');
    const role=debit!==credit&&!parsed.explicit?(debit?'debit':'credit'):'amount';
    const values={[role]:parsed};
    if(hasBalance)values.balance=printedMoney(ended);
    if(positions?.balance&&positions.balance.pence!==values.balance?.pence)throw Error('The running balance could not be placed confidently');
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

  function identifySignedRow(remainder, printed) {
    const tail=printed.at(-1);
    if(printed.length<1||printed.length>2||tail.index+tail.text.length!==remainder.length){
      throw Error('The statement layout was not recognised and this payment amount could not be isolated');
    }
    const first=printed[0];
    const label=/(?:\b(?:transaction|payment|debit|credit)\s+amount|\bamount\s+(?:paid\s+(?:in|out)|received))\s*:?$/i;
    const narrative=remainder.slice(0,first.index).trimEnd();
    const amountLabel=narrative.match(label)?.[0];
    const labelled=!!amountLabel;
    const description=narrative.replace(label,'').trim().replace(/[:|\s]+$/g,'');
    const amount=amountFor(first.text);
    if(!description||description.length>180||!amount.explicit||!amount.pence||/\bbalance\s*:?$/i.test(narrative)){
      throw Error('The statement layout was not recognised and this payment has no distinct signed amount');
    }
    if(amountLabel&&((/\b(?:debit|out)\b/i.test(amountLabel)&&amount.pence>0)||
      (/\b(?:credit|in|received)\b/i.test(amountLabel)&&amount.pence<0))){
      throw Error('The payment label disagrees with its printed sign');
    }
    const row={description,amount:amount.pence,magnitude:Math.abs(amount.pence),fallback:labelled?'labelled':'signed'};
    if(printed.length===2){
      const separator=remainder.slice(first.index+first.text.length,tail.index).trim();
      if(separator&&!/^(?:running\s+)?balance\s*:?$/i.test(separator)){
        throw Error('The signed payment could not be distinguished from the balance');
      }
      row.balance=amountFor(tail.text).pence;
    }
    return row;
  }

  const sourceFor=line=>({page:line.page,line:line.line,text:line.text.slice(0,500)});

  const near=(line,next)=>next&&line.page===next.page&&Number.isFinite(line.y)&&Number.isFinite(next.y)
    &&next.y>line.y&&next.y-line.y<=18;
  const hasAmount=values=>values&&Object.keys(values).some(role=>role!=='balance');
  const centre=item=>item.x+item.width/2;

  function stackedHeader(line,next) {
    if(!near(line,next)||!(/\bdate\b/i.test(line.text))||startsDate.test(next.text)||tokens(next.text).length)return null;
    const upper=line.items.map(item=>({...item}));
    let matched=0;
    for(const lower of next.items){
      if(!/^(?:in|out)\b/i.test(lower.text))continue;
      const candidates=upper.filter(item=>/^(?:paid|money|payments)$/i.test(item.text))
        .map(item=>({item,distance:Math.abs(centre(item)-centre(lower))})).sort((a,b)=>a.distance-b.distance);
      if(!candidates.length||candidates[0].distance>16||candidates[1]&&candidates[1].distance-candidates[0].distance<4)continue;
      const {item}=candidates[0];
      item.text+=' '+lower.text;
      matched++;
    }
    if(!matched)return null;
    return header({items:upper,text:upper.map(item=>item.text).join(' ')});
  }

  function numericContinuation(line,next,layout) {
    if(!layout||!near(line,next)||startsDate.test(next.text)||!tokens(next.text).length)return false;
    if(next.items.some(item=>!entireMoney.test(item.text.replace(/−/g,'-'))&&!/^(?:£|\+|-|−|CR|DR)$/i.test(item.text)))return false;
    try{return hasAmount(alignedValues(next,layout.columns));}
    catch{return false;}
  }

  function narrativeContinuation(line,next,layout) {
    if(!Number.isFinite(layout?.descriptionX)||!near(line,next)||startsDate.test(next.text)||tokens(next.text).length
      ||marker.test(next.text)||total.test(next.text)||/^(?:page\s+\d|continued|account\s+(?:number|summary)|sort\s+code)\b/i.test(next.text))return false;
    const left=next.items[0]?.x;
    const numericStart=Math.min(...Object.values(layout.columns).filter(Number.isFinite))-24;
    return left>=layout.descriptionX-9&&next.items.every(item=>item.x+item.width<numericStart)&&/[a-z]/i.test(next.text);
  }

  function candidate(line, rawDate, date, layout) {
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
      if(currency.test(remainder))throw Error('A non-GBP currency appears in this transaction');
      if(!layout){
        Object.assign(result,identifySignedRow(remainder,printed));
        if(!date)throw Error('The full transaction date could not be established');
        return result;
      }
      const values=takeValues(line,layout,remainder,printed);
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
      if(!date)throw Error('The full transaction date could not be established');
    }catch(error){
      if(summary)return {boundary:true,source};
      result.reason=error.message;
    }
    return result;
  }

  function verifyBalances(entries) {
    const onlyTransaction=entries.filter(entry=>!entry.boundary).length===1;
    const openingBalances=new Set(entries.filter(entry=>entry.balanceKind==='opening').map(entry=>entry.balance));
    const standaloneOpening=onlyTransaction&&openingBalances.size===1?[...openingBalances][0]:null;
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
      if(entry.boundary||entry.reason||entry.balance===undefined)return null;
      if(standaloneOpening!==null)return entry.balance-standaloneOpening;
      const prior=entries[i+step];
      if(prior?.balance===undefined||prior.reason)return null;
      if(prior.balanceKind==='closing')return null;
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
        entry.verified=true;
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
        const {source,date,description,amount,magnitude}=entry;
        unresolved.push({source,reason,...(date?{date}:{}),...(description?{description}:{}),...(amount!==undefined?{amount}:{}),
          ...(magnitude>0?{magnitude}:{})});
        continue;
      }
      const {source,date,description,amount}=entry;
      const csv=['Date,Description,Amount',date+',"'+description.replaceAll('"','""')+'",'+(amount/100).toFixed(2)].join('\n');
      const [converted]=F.statement(csv,{account,order:'dmy'});
      const key=F.rowKey(converted);
      const occurrence=(occurrences.get(key)||0)+1;
      occurrences.set(key,occurrence);
      rows.push({...converted,occurrence,source,verified:entry.verified===true});
    }
    return {rows,unresolved};
  }

  function printedSubtotal(line, totals) {
    const role=Object.keys(subtotalLabels).find(key=>subtotalLabels[key].test(line.text));
    if(!role)return false;
    const printed=tokens(line.text);
    try{
      if(printed.length===1)totals[role].add(Math.abs(amountFor(printed[0].text).pence));
    }catch{/* An invalid printed subtotal cannot verify the extracted rows. */}
    return true;
  }

  function resolveFromPrintedTotals(entries,printedCredits,printedDebits){
    if(printedCredits===null||printedDebits===null)return;
    const transactions=entries.filter(entry=>!entry.boundary);
    if(transactions.some(entry=>entry.reason))return;
    const ambiguous=transactions.filter(entry=>entry.amount===undefined);
    if(ambiguous.length!==1||!ambiguous[0].magnitude)return;
    const credits=printedCredits-transactions.reduce((sum,entry)=>sum+Math.max(0,entry.amount??0),0);
    const debits=printedDebits+transactions.reduce((sum,entry)=>sum+Math.min(0,entry.amount??0),0);
    const entry=ambiguous[0];
    if(credits===entry.magnitude&&debits===0)entry.amount=entry.magnitude;
    else if(debits===entry.magnitude&&credits===0)entry.amount=-entry.magnitude;
  }

  function checkHeaderlessRows(entries,printedCredits,printedDebits) {
    const transactions=entries.filter(entry=>!entry.boundary);
    const allAmountsKnown=transactions.length>0&&transactions.every(entry=>!entry.reason&&entry.amount!==undefined);
    const totalsMatch=allAmountsKnown&&printedCredits!==null&&printedDebits!==null
      &&transactions.reduce((sum,entry)=>sum+Math.max(0,entry.amount),0)===printedCredits
      &&transactions.reduce((sum,entry)=>sum-Math.min(0,entry.amount),0)===printedDebits;
    for(const entry of transactions){
      if(entry.fallback==='signed'&&!entry.reason&&!entry.verified&&!totalsMatch){
        entry.reason='The signed amount is readable, but the layout did not establish whether it is the payment or the balance';
      }
    }
  }

  function reconcileStatement(entries,rows,unresolved,verification,printedCredits,printedDebits,warnings) {
    const onlyBalance=kind=>{
      const values=new Set(entries.filter(entry=>entry.balanceKind===kind).map(entry=>entry.balance));
      return values.size===1?[...values][0]:null;
    };
    const openingBalance=onlyBalance('opening'), closingBalance=onlyBalance('closing');
    const creditTotal=rows.reduce((sum,row)=>sum+Math.max(0,row.amount),0);
    const debitTotal=rows.reduce((sum,row)=>sum-Math.min(0,row.amount),0);
    const netTotal=creditTotal-debitTotal;
    const verifiedRows=rows.filter(row=>row.verified).length;
    const canCheck=rows.length>0&&!unresolved.length;
    const openingClosingMatch=canCheck&&openingBalance!==null&&closingBalance!==null?netTotal===closingBalance-openingBalance:null;
    const printedTotalsMatch=canCheck&&printedCredits!==null&&printedDebits!==null?creditTotal===printedCredits&&debitTotal===printedDebits:null;
    if(openingClosingMatch===false){
      warnings.push('Extracted transactions do not add up to the difference between the printed opening and closing balances. Compare the review to the whole statement before saving.');
    }
    if(printedTotalsMatch===false)warnings.push('Extracted transactions do not match the printed money-in and money-out totals.');
    return {verifiedRows,checkedRows:verification.checks+verification.mismatches,totalRows:rows.length+unresolved.length,
      openingBalance,closingBalance,creditTotal,debitTotal,netTotal,openingClosingMatch,printedCredits,printedDebits,printedTotalsMatch,
      canReviewBatch:canCheck&&!warnings.length&&(verifiedRows===rows.length||printedTotalsMatch===true)};
  }

  function statement(pages,{account,order='dmy',period:chosenPeriod}) {
    if(typeof account!=='string'||!account.trim()||account.length>60)throw Error('Enter a short account label');
    if(!Array.isArray(pages)||!pages.length||pages.some(page=>!Array.isArray(page.lines)))throw Error('No readable statement pages were supplied');
    const lines=flatten(pages);
    if(!lines.length)throw Error('This PDF has no readable text. Export a bank CSV or use a text-based statement PDF');
    for(const {text} of lines){
      const accountCurrency=text.match(/\b(?:account\s+currency|statement\s+currency|balance\s+currency|currency\s*:)\s*:?\s*([A-Za-z]{3})\b/i)?.[1]?.toUpperCase();
      if(accountCurrency&&accountCurrency!=='GBP')throw Error('Only GBP bank statements are supported');
    }
    const suppliedPeriod=confirmedPeriod(chosenPeriod);
    const period=statementPeriod(lines,order)||suppliedPeriod;
    const entries=[];
    const totals={credit:new Set(),debit:new Set()};
    let layout=null, lastDate=null, currentPage=null, sawHeader=false;
    for(let index=0;index<lines.length;index++){
      let line=lines[index];
      if(line.page!==currentPage){currentPage=line.page;lastDate=null;}
      const stacked=stackedHeader(line,lines[index+1]);
      const parsedHeader=stacked||header(line);
      if(parsedHeader){
        if(currency.test(line.text)||stacked&&currency.test(lines[index+1].text))throw Error('Only GBP bank statements are supported');
        if(stacked)index++;
        layout=parsedHeader;sawHeader=true;lastDate=null;continue;
      }
      if(printedSubtotal(line,totals)||total.test(line.text)){lastDate=null;continue;}
      const rawDate=line.text.match(startsDate)?.[1];
      let numberLine=tokens(line.text).length>0;
      if(rawDate&&!numberLine&&Number.isFinite(layout?.dateX)&&Math.abs(line.items[0]?.x-layout.dateX)>60)continue;
      if(rawDate&&rawDate!==line.text&&!numberLine&&numericContinuation(line,lines[index+1],layout)){
        const continuation=lines[++index];
        line={...line,y:continuation.y,text:line.text+' '+continuation.text,items:[...line.items,...continuation.items]};
        numberLine=true;
      }
      if(!numberLine){
        // Some banks print the date alone above a group of transactions.
        if(rawDate===line.text&&layout)lastDate=dateFor(rawDate,order,period);
        else if(rawDate&&layout){
          lastDate=null;
          entries.push({source:sourceFor(line),date:dateFor(rawDate,order,period),reason:'A dated line has no readable transaction amount'});
        }
        continue;
      }
      if(!rawDate&&!marker.test(line.text)){
        if(!layout)continue;
        // Undated entries need numeric column evidence. Without a previous
        // date on this page, leave the date for explicit review.
        let aligned;
        try{aligned=alignedValues(line,layout.columns);}
        catch(error){entries.push({source:sourceFor(line),date:lastDate,reason:error.message});continue;}
        if(!hasAmount(aligned))continue;
      }
      const date=rawDate?dateFor(rawDate,order,period):lastDate;
      if(rawDate)lastDate=date;
      const evaluated=candidate(line,rawDate,date,layout);
      if(!evaluated.boundary&&evaluated.description){
        let previous=line;
        for(let count=0;count<3&&narrativeContinuation(previous,lines[index+1],layout);count++){
          const continuation=lines[index+1];
          if(evaluated.description.length+continuation.text.length+1>180)break;
          index++;
          evaluated.description+=' '+continuation.text;
          evaluated.source.text=(evaluated.source.text+'\n'+continuation.text).slice(0,500);
          previous=continuation;
        }
      }
      entries.push(evaluated);
      if(evaluated.boundary)lastDate=null;
    }
    const verification=verifyBalances(entries);
    const onlyValue=set=>set.size===1?[...set][0]:null;
    const printedCredits=onlyValue(totals.credit),printedDebits=onlyValue(totals.debit);
    resolveFromPrintedTotals(entries,printedCredits,printedDebits);
    checkHeaderlessRows(entries,printedCredits,printedDebits);
    const {rows,unresolved}=rowsFor(entries,account.trim());
    if(!rows.length&&!unresolved.length)throw Error('No transaction table could be read from this PDF. Try the bank’s CSV export');
    const warnings=[];
    if(!sawHeader&&!rows.length)warnings.push('The transaction headings could not be matched. Use the PDF review or your bank’s CSV export.');
    if(verification.unsorted)warnings.push('The statement order could not be established. Running balances were not used to infer amounts.');
    if(verification.mismatches)warnings.push('Some printed running balances do not reconcile. Resolve those rows before saving.');
    if(unresolved.length)warnings.push(unresolved.length+' candidate transaction'+(unresolved.length===1?' needs':'s need')+' manual review.');
    const reconciliation=reconcileStatement(entries,rows,unresolved,verification,printedCredits,printedDebits,warnings);
    if(!verification.checks&&reconciliation.printedTotalsMatch!==true)warnings.push('No transaction was verified against consecutive running balances. Compare every amount with the statement.');
    return {rows,warnings,unresolved,reconciliation};
  }

  return {statement};
});
