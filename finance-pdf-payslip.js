(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AMPPayslipPDF = api;
})(globalThis, function () {
  'use strict';

  const ytd = String.raw`(?:tax\s+)?year[ -]+to[ -]+date|y\.?\s*t\.?\s*d\.?|to[ -]+date|this tax year`;
  const current = String.raw`this (?:pay period|period|month|week|pay)|current (?:pay period|period|month|week)|period total`;
  const qualifier = expression => String.raw`(?:\(\s*(?:${expression})\s*\)|(?:${expression}))`;
  const taxable = String.raw`(?:total )?taxable (?:gross pay|gross|pay|earnings|income)|gross taxable pay|gross (?:pay )?for (?:income )?tax|pay (?:subject to|for) (?:income )?tax`;
  const paye = String.raw`p\.?a\.?y\.?e\.?(?:\s+(?:income )?tax)?(?:\s+(?:paid|deducted))?|income tax(?:\s*\(paye\)|\s+(?:paid|deducted))?|tax (?:paid|deducted)|tax`;
  const employeePension = String.raw`(?:employee|your|ee) pension(?: (?:contributions?|deduction))?|pension(?: contributions?)?\s*\((?:employee|ee)\)`;
  const amount = String.raw`(?:£\s*|GBP\s+)?\+?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?(?:\s*GBP)?`;
  const oneAmount = new RegExp(`^${amount}$`, 'i');
  const twoAmounts = new RegExp(`^(${amount})\\s+(${amount})$`, 'i');
  const monthNames = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const fields = {
    employer: 'Employer or payroll label',
    date: 'Pay date',
    taxableYtd: 'Taxable pay year to date',
    payeYtd: 'PAYE Income Tax year to date',
    pension: 'Employee pension for this pay period',
    taxCode: 'Tax code'
  };
  const required = ['employer','date','taxableYtd','payeYtd'];
  const repeatNotice = ' was printed more than once with the same value.';
  const repeatWarnings = new Set(Object.values(fields).map(label=>label+repeatNotice));
  const clean = value => value.normalize('NFKC').replace(/\s+/g,' ').trim();
  const valueAfter = expression => new RegExp(`^(?:${expression})(?=$|\\s|[:=])\\s*(?:[:=]\\s*)?(.*)$`, 'i');
  const units = String.raw`(?:\s*\((?:£|GBP)\))?`;
  const withQualifier = (label, span) => valueAfter(
    `(?:${qualifier(span)}\\s+(?:${label})|(?:${label})\\s+${qualifier(span)})${units}`
  );
  const identifiers = [
    ['employer', /^(?:(?:employer name|company name|payroll employer)(?=$|\s|[:=])\s*[:=]?\s*|employer(?:\s*[:=]\s*|$))(.*)$/i],
    ['date', valueAfter('pay date|payment date|date paid|date of payment|date of pay')],
    ['taxCode', valueAfter('tax code|paye code')]
  ];
  const fixedPeriodLabels = [
    ['taxableYtd', withQualifier(taxable, ytd)],
    ['payeYtd', withQualifier(paye, ytd)],
    ['pension', withQualifier(employeePension, current)]
  ];
  const explicitLabels = [...fixedPeriodLabels,...identifiers];
  const otherFields = /^(?:employee(?: name| number| no\.?| id)?|payroll (?:number|no\.?|id)|(?:national insurance|ni) (?:number|no\.?)|tax period|pay period|period end|department|gross pay|net pay|total deductions)(?=$|\s|[:=])/i;
  const tableLabels = [
    ['taxableYtd', valueAfter(taxable)],
    ['payeYtd', valueAfter(paye)],
    ['pension', valueAfter(employeePension)]
  ];
  const unrelatedTableRows = valueAfter(String.raw`
    (?:employee |employer )?(?:national insurance(?: contributions?)?|ni[ce]?|pension(?: contributions?)?)|
    gross pay|net pay|total gross pay|total pay|total deductions|student loan(?: repayment)?|postgraduate loan|niable pay|ni pay
  `.replace(/\n\s*/g,''));
  const singleYtdHeader = new RegExp(`^${qualifier(ytd)}(?:\\s+(?:totals?|figures|summary|values))?\\s*:?$`, 'i');
  const singleCurrentHeader = new RegExp(`^${qualifier(current)}(?:\\s+(?:totals?|figures|summary|values))?\\s*:?$`, 'i');
  const pairedHeaders = [
    new RegExp(`^(?:(?:description|item|details)\\s+)?${qualifier(current)}\\s+${qualifier(ytd)}$`, 'i'),
    new RegExp(`^(?:(?:description|item|details)\\s+)?${qualifier(ytd)}\\s+${qualifier(current)}$`, 'i')
  ];
  const sideHeading = /^(?:(?:this|current) (?:period|month) )?(?:payments|earnings|deductions|pay and allowances)$/i;

  function isoDate(value) {
    const numeric = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    const written = value.match(/^(\d{1,2})(?:st|nd|rd|th)?[ -]([a-z]{3,9}),?[ -](\d{4})$/i);
    let date = value;
    if (numeric) {
      date = numeric[3]+'-'+numeric[2].padStart(2,'0')+'-'+numeric[1].padStart(2,'0');
    } else if (written) {
      const month = monthNames.indexOf(written[2].slice(0,3).toLowerCase())+1;
      if (!month) return '';
      const expanded = new Intl.DateTimeFormat('en-GB',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2026,month-1,1)));
      if (![expanded.toLowerCase(), expanded.slice(0,3).toLowerCase(), ...(month===9?['sept']:[])].includes(written[2].toLowerCase())) return '';
      date = written[3]+'-'+String(month).padStart(2,'0')+'-'+written[1].padStart(2,'0');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
    const parsed = new Date(date+'T00:00:00Z');
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10)===date ? date : '';
  }

  function fieldValue(field, value) {
    if (field==='date') return isoDate(value);
    if (field==='employer') return /\p{L}/u.test(value) && value.length<=100 ? value : '';
    if (field==='taxCode') {
      const code = value.toUpperCase();
      return /^(?:[SC]?(?:K\d{1,5}|\d{1,5}[A-Z]|BR|D[0-3]|NT|0T))(?:\s+(?:W1(?:\s*\/\s*M1)?|M1|X|NON[ -]?CUM))?$/.test(code) && code.length<=20 ? code : '';
    }
    if (!oneAmount.test(value)) return '';
    const pounds = Number(value.replace(/£|GBP|\s|,/gi,''));
    return Number.isFinite(pounds) && pounds>=0 && pounds<=1e9 ? pounds.toFixed(2) : '';
  }

  function positionedColumns(line) {
    if (!Array.isArray(line.items)||!line.items.length||line.items.some(item=>!item||typeof item.text!=='string'
      ||!Number.isFinite(item.x)||!Number.isFinite(item.width)||item.width<0)) return [];
    const items=line.items.slice().sort((a,b)=>a.x-b.x);
    const columns=[];
    for (const item of items) {
      const previous=columns.at(-1);
      const gap=previous?item.x-previous.right:Infinity;
      if (gap>8) columns.push({text:item.text,x:item.x,right:item.x+item.width,y:item.y});
      else {
        if (gap>1&&!/\s$/.test(previous.text)&&!/^\s/.test(item.text)) previous.text+=' ';
        previous.text+=item.text;
        previous.right=Math.max(previous.right,item.x+item.width);
      }
    }
    return columns.map(part=>({...part,text:part.text.trim()})).filter(part=>part.text);
  }

  function panelBounds(columns) {
    const headings=columns.filter(column=>singleYtdHeader.test(clean(column.text))||sideHeading.test(clean(column.text)));
    const totals=headings.filter(column=>singleYtdHeader.test(clean(column.text)));
    if(totals.length!==1||headings.length<2)return null;
    const header=totals[0];
    if(!Number.isFinite(header.y))return null;
    const right=headings[headings.indexOf(header)+1]?.x??Infinity;
    return {text:header.text,left:header.x-3,right:right-3,lastY:header.y};
  }

  function sourceEvidence(line,text=line.text,otherLine) {
    const source={page:line.page,text};
    if (line.weakNumbers||otherLine?.weakNumbers) source.weakNumbers=true;
    return source;
  }

  function tableAmountsBelow(line,columns,next) {
    if(next?.page!==line.page)return [];
    const below=positionedColumns(next);
    return columns.flatMap((label,index)=>{
      const match=fixedPeriodLabels.find(([,pattern])=>clean(label.text).match(pattern)?.[1]==='');
      if(!match||!Number.isFinite(label.y))return [];
      const right=Math.min((columns[index+1]?.x??Infinity)-3,label.right+16);
      const inColumn=below.filter(column=>column.x>=label.x-3&&column.right<=right
        &&column.y>label.y&&column.y-label.y<=24);
      const raw=inColumn.length===1?clean(inColumn[0].text):'';
      if(!fieldValue(match[0],raw))return [];
      return [{field:match[0],raw,source:sourceEvidence(line,label.text+' · '+raw,next)}];
    });
  }

  function parse(lines) {
    const values = {}, evidence = {}, warnings = [];
    const candidates = new Map(), unreadable = new Set();
    let table, panel, previousPage;

    function collect(field, source, raw) {
      if (!raw) return;
      const value = fieldValue(field,raw);
      if (!value) { unreadable.add(field); return; }
      if (!candidates.has(field)) candidates.set(field,new Map());
      const variants = candidates.get(field);
      const identity = field==='employer' ? value.toLowerCase() : value;
      const existing=variants.get(identity);
      if (existing) existing.count++;
      else variants.set(identity,{value,source,count:1});
    }

    for (const [index,line] of lines.entries()) {
      if (!Number.isInteger(line?.page) || line.page<1 || typeof line.text!=='string') continue;
      if (line.page!==previousPage) table=panel=null;
      previousPage=line.page;
      const source = sourceEvidence(line);
      const columns = positionedColumns(line);
      const spaced = columns.length?columns.map(column=>column.text).join('  '):line.text;
      const row = clean(spaced);
      if (!row) continue;
      const identifiedPanel=panelBounds(columns);
      if(identifiedPanel){panel=identifiedPanel;table=null;continue;}
      if (pairedHeaders[0].test(row)) { table='current-ytd'; panel=null; continue; }
      if (pairedHeaders[1].test(row)) { table='ytd-current'; panel=null; continue; }
      if (singleYtdHeader.test(row)) { table='ytd'; panel=null; continue; }
      if (singleCurrentHeader.test(row)) { table='current'; panel=null; continue; }

      for (const match of tableAmountsBelow(line,columns,lines[index+1])) collect(match.field,match.source,match.raw);
      if(panel){
        const rowY=columns[0]?.y;
        if(!Number.isFinite(rowY)||rowY-panel.lastY>28)panel=null;
      }
      if(panel){
        const text=clean(columns.filter(column=>column.x>=panel.left&&column.right<=panel.right).map(column=>column.text).join(' '));
        const match=tableLabels.find(([,pattern])=>pattern.test(text));
        if(match&&match[0]!=='pension'&&!fixedPeriodLabels.some(([,pattern])=>pattern.test(text))){
          collect(match[0],sourceEvidence(line,panel.text+' · '+text),text.match(match[1])[1]);
        }
        if(match||unrelatedTableRows.test(text))panel.lastY=columns[0].y;
        else if(text)panel=null;
      }

      // Some documents put multiple separately labelled fields on one line.
      // Keep money columns together when a whitespace gap is followed by a value.
      const chunks = [];
      for (const part of spaced.trim().split(/\t+| {2,}/).map(clean)) {
        if (!chunks.length || explicitLabels.some(([,label])=>label.test(part))
          || otherFields.test(part) || unrelatedTableRows.test(part)) chunks.push(part);
        else {
          const index=chunks.length-1;
          const employerValue=/^employer$/i.test(chunks[index])&&!/^(?:pension|tax|national insurance|ni)\b/i.test(part);
          chunks[index] += (employerValue?': ':' ')+part;
        }
      }
      let handled = false;
      for (const chunk of chunks) {
        for (const [field,label] of explicitLabels) {
          const match=chunk.match(label);
          if (!match) continue;
          collect(field,source,match[1]);
          handled=true;
          break;
        }
      }
      if (handled) continue;
      if (!table) continue;
      const match = tableLabels.map(([name,label])=>[name,row.match(label)]).find(([,candidate])=>candidate);
      if (!match) {
        if (!unrelatedTableRows.test(row)) table=null;
        continue;
      }

      const [field,valueMatch]=match, pension=field==='pension';
      const raw=valueMatch[1];
      if (table==='current-ytd'||table==='ytd-current') {
        const amounts=raw.match(twoAmounts);
        const currentIndex=table==='current-ytd'?1:2;
        const index=pension?currentIndex:3-currentIndex;
        if (amounts) collect(field,source,amounts[index]);
        else if(raw) unreadable.add(field);
      } else if ((table==='current')===pension) collect(field,source,raw);
    }

    for (const [field,label] of Object.entries(fields)) {
      const variants=candidates.get(field);
      if (variants?.size>1) warnings.push(label + ' appears with conflicting values. Enter the correct figure from the PDF.');
      else if (unreadable.has(field)) warnings.push(label + ' could not be read reliably. Check and enter it manually.');
      else if (variants?.size===1) {
        const [{value,source,count}]=variants.values();
        values[field]=value;
        evidence[field]=source;
        if (count>1) warnings.push(label + repeatNotice);
      } else if (required.includes(field)) warnings.push(label + ' was not identified. Check and enter it manually.');
    }
    if (['employer','date'].some(field=>candidates.get(field)?.size>1)) {
      warnings.unshift('This PDF may contain multiple payslips. Import one payslip at a time or enter the correct record manually.');
      return {values:{},evidence:{},warnings};
    }
    return {values,evidence,warnings};
  }

  const blocked = reason => ({ok:false,status:'blocked',reason});
  const pennies = value => Math.round(Number(value)*100);
  const employerKey = value => value.toLowerCase().trim().replace(/\s+/g,' ');

  function autoValues(input,finance) {
    const values={};
    const labels={...fields,annualPay:'Expected annual taxable pay',annualPaye:'Expected annual PAYE Income Tax'};
    for (const [field,label] of Object.entries(labels)) {
      const raw=input?.[field];
      if (raw===undefined||raw===null||raw==='') {
        if (required.includes(field)) return blocked('The document did not clearly identify '+label.toLowerCase()+'.');
        continue;
      }
      const value=typeof raw==='string'?fieldValue(field,clean(raw)):'';
      if (!value) return blocked('The document did not provide a valid value for '+label.toLowerCase()+'.');
      values[field]=value;
    }
    if (pennies(values.payeYtd)>pennies(values.taxableYtd)) {
      return blocked('PAYE to date is higher than taxable pay to date. Check that the document contains the correct totals.');
    }
    for (const [annual,ytd] of [['annualPay','taxableYtd'],['annualPaye','payeYtd']]) {
      if (values[annual]!==undefined&&pennies(values[annual])<pennies(values[ytd])) {
        return blocked(labels[annual]+' is below the corresponding figure to date.');
      }
    }

    const existing=finance.payslips.find(row=>row.date===values.date&&employerKey(row.employer)===employerKey(values.employer));
    if (!existing) return {ok:true,values};
    const moneyFields=['taxableYtd','payeYtd','pension','annualPay','annualPaye'];
    const identical=moneyFields.every(field=>values[field]===undefined||existing[field]===pennies(values[field]))
      && (values.taxCode===undefined||existing.taxCode===values.taxCode);
    if (identical) return {ok:false,status:'duplicate',reason:'This payslip is already saved.'};
    return blocked('A payslip for this employer and pay date already has different figures. The saved payslip has been retained.');
  }

  function autoEntry(extracted,finance,{uncertainScan=false}={}) {
    const {values:printed={},evidence={},warnings=[]}=extracted||{};
    const values={};
    const pages=new Set();
    for (const field of Object.keys(fields)) {
      if (!Object.hasOwn(printed,field)) {
        if (required.includes(field)) return blocked('The PDF did not clearly identify '+fields[field].toLowerCase()+'.');
        continue;
      }
      const source=evidence[field];
      if (!Number.isInteger(source?.page)||source.page<1||typeof source.text!=='string'||!source.text.trim()) {
        return blocked('The PDF did not provide clear source evidence for '+fields[field].toLowerCase()+'.');
      }
      if (source.weakNumbers||uncertainScan) {
        return blocked('The scan did not clearly show '+fields[field].toLowerCase()+'. Try the original or a sharper copy.');
      }
      values[field]=printed[field];
      pages.add(source.page);
    }
    if (pages.size!==1) return blocked('The figures came from different pages. Use a PDF with one complete payslip on one page.');
    if (warnings.some(warning=>!repeatWarnings.has(warning))) return blocked('The PDF contains figures that could not be verified.');
    return autoValues(values,finance);
  }

  return {parse,autoEntry,autoValues};
});
