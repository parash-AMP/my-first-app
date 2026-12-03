// Validate Finance records from older backups so they can still be restored intact.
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

  return {empty,validate};
});
