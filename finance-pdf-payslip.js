(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AMPPayslipPDF = api;
})(globalThis, function () {
  'use strict';

  const ytd = String.raw`(?:tax\s+)?year[ -]+to[ -]+date|y\.?\s*t\.?\s*d\.?|to[ -]+date|this tax year`;
  const current = String.raw`this (?:pay period|period|month|week|pay)|current (?:pay period|period|month|week)|period total`;
  const qualifier = expression => String.raw`(?:\(\s*(?:${expression})\s*\)|(?:${expression}))`;
  const taxable = String.raw`taxable (?:gross pay|gross|pay|earnings)|gross (?:pay )?for (?:income )?tax|pay (?:subject to|for) (?:income )?tax`;
  const paye = String.raw`p\.?a\.?y\.?e\.?(?:\s+(?:income )?tax)?|income tax(?:\s*\(paye\)|\s+(?:paid|deducted))?|tax (?:paid|deducted)|tax`;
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
  const clean = value => value.normalize('NFKC').replace(/\s+/g,' ').trim();
  const valueAfter = expression => new RegExp(`^(?:${expression})(?=$|\\s|[:=])\\s*(?:[:=]\\s*)?(.*)$`, 'i');
  const withQualifier = (label, span) => valueAfter(
    `${qualifier(span)}\\s+(?:${label})|(?:${label})\\s+${qualifier(span)}`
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

  function spaceColumns(line) {
    if (!Array.isArray(line.items)||!line.items.length||line.items.some(item=>!item||typeof item.text!=='string'
      ||!Number.isFinite(item.x)||!Number.isFinite(item.width)||item.width<0)) return line.text;
    const items=line.items.slice().sort((a,b)=>a.x-b.x);
    let text='', end=null;
    for (const item of items) {
      const gap=end===null?0:item.x-end;
      if (gap>8) text=text.trimEnd()+'  '+item.text.trimStart();
      else {
        if (gap>1&&!/\s$/.test(text)&&!/^\s/.test(item.text)) text+=' ';
        text+=item.text;
      }
      end=item.x+item.width;
    }
    return text;
  }

  function parse(lines) {
    const values = {}, evidence = {}, warnings = [];
    const candidates = new Map(), unreadable = new Set();
    let table, previousPage;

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

    for (const line of lines) {
      if (!Number.isInteger(line?.page) || line.page<1 || typeof line.text!=='string') continue;
      if (line.page!==previousPage) table=null;
      previousPage=line.page;
      const source = {page:line.page,text:line.text};
      const spaced = spaceColumns(line);
      const row = clean(spaced);
      if (!row) continue;
      if (pairedHeaders[0].test(row)) { table='current-ytd'; continue; }
      if (pairedHeaders[1].test(row)) { table='ytd-current'; continue; }
      if (singleYtdHeader.test(row)) { table='ytd'; continue; }
      if (singleCurrentHeader.test(row)) { table='current'; continue; }

      // Some documents put multiple separately labelled fields on one line.
      // Keep money columns together when a whitespace gap is followed by a value.
      const chunks = [];
      for (const part of spaced.trim().split(/\t+| {2,}/).map(clean)) {
        if (!chunks.length || explicitLabels.some(([,label])=>label.test(part)) || otherFields.test(part)) chunks.push(part);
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
        if (count>1) warnings.push(label + ' was printed more than once with the same value.');
      } else if (required.includes(field)) warnings.push(label + ' was not identified. Check and enter it manually.');
    }
    if (['employer','date'].some(field=>candidates.get(field)?.size>1)) {
      warnings.unshift('This PDF may contain multiple payslips. Import one payslip at a time or enter the correct record manually.');
      return {values:{},evidence:{},warnings};
    }
    return {values,evidence,warnings};
  }

  return {parse};
});
