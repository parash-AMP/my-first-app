/* Add document-derived hints without replacing records saved on this device. */
(function(root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.AMPEnrichment = factory(root);
})(typeof window === 'undefined' ? globalThis : window, function(env) {
  'use strict';
  const RECOVERY_KEY = 'amp-before-enrichment-v1';
  const baselines = new WeakMap();
  const clone = value => JSON.parse(JSON.stringify(value));
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const empty = value => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
  const numeric = ['employment','paye','paidOnAccount','annualRent','annualFinance','lossBroughtForward','financeBroughtForward','pensionNet','giftAidNet','travelActual','travelEstimate'];
  const modes = ['rentMode','financeMode'];
  const evidenceKey = item => JSON.stringify([item.sourceUrl,item.title,item.date,item.valueText]);
  function assert(condition, message) { if (!condition) throw new Error(message); }
  function reviewEvidence(item) {
    return {...clone(item), status:'review', note:[item.note, 'Existing inputs kept; review this source before applying any change.'].filter(Boolean).join(' ')};
  }

  // This narrow format cannot be applied with the destructive full-restore control.
  const MORTGAGE_FORMAT = 'amp-mortgage-details-v1';
  const dateValid = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
    !Number.isNaN(Date.parse(x+'T00:00:00Z')) && new Date(x+'T00:00:00Z').toISOString().slice(0,10) === x;
  const amountValid = x => typeof x === 'number' && Number.isFinite(x) && x >= 0;
  const normalizeLender = x => String(x??'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^birminghammidshires$/,'bmsolutions');
  function mergeMortgageDetails(current, incoming) {
    assert(incoming?.format===MORTGAGE_FORMAT && Array.isArray(incoming.properties) &&
      incoming.properties.length > 0 && incoming.properties.length <= 100, 'Invalid mortgage details file');
    const seen = new Set(), selected = [];
    for (const row of incoming.properties) {
      assert(object(row) && typeof row.id==='string' && row.id.length > 0 && row.id.length <= 100 &&
        !seen.has(row.id) && typeof row.lender==='string' && row.lender.trim() && row.lender.length<=100 &&
        object(row.model), 'Invalid mortgage details or duplicate property');
      seen.add(row.id);
      const clean = {id:row.id,lender:row.lender,model:{}}, m = row.model;
      for (const key of ['rate','baseBalance','monthlyPayment']) {
        if (m[key]===undefined) continue;
        assert(amountValid(m[key]) && (key!=='rate'||m[key]<=100), 'Invalid mortgage amount or rate');
        clean.model[key]=m[key];
      }
      for (const key of ['baseDate','fixedEnd']) {
        if (m[key]===undefined) continue;
        assert(dateValid(m[key]) && (key!=='baseDate'||Date.parse(m[key])<=Date.now()), 'Invalid mortgage date');
        clean.model[key]=m[key];
      }
      assert((m.baseDate!==undefined)===(m.baseBalance!==undefined), 'Provide the statement date and balance together');
      if(row.valuation!==undefined){
        const v=row.valuation, types=['detached','semi-detached','terraced','flat'];
        assert(object(v) && (v.propertyType===undefined||types.includes(v.propertyType)) &&
          (v.value===undefined)===(v.date===undefined), 'Invalid valuation details');
        clean.valuation={};
        if(v.propertyType!==undefined)clean.valuation.propertyType=v.propertyType;
        if(v.value!==undefined){
          assert(amountValid(v.value) && v.value>0 && dateValid(v.date) && Date.parse(v.date)<=Date.now() &&
            typeof v.label==='string' && v.label.trim() && v.label.length<=140, 'Provide a dated valuation reference');
          clean.valuation.reference={value:v.value,date:v.date,label:v.label};
          try{
            const u=new URL(v.url);
            if(u.protocol==='https:' && u.hostname==='mail.google.com')clean.valuation.reference.url=u.href;
          }catch{}
        }
      }
      if (object(row.documentEvidence)) {
        const x=row.documentEvidence;
        const limited=y=>typeof y==='string'?y.slice(0,1200):'';
        clean.documentEvidence={summary:limited(x.summary),warning:limited(x.warning),sources:[]};
        if (Array.isArray(x.sources)) for(const source of x.sources.slice(0,10)) {
          try {
            if(!object(source))continue;
            const u=new URL(source.url);
            if(u.protocol==='https:' && u.hostname==='mail.google.com')
              clean.documentEvidence.sources.push({url:u.href,date:limited(source.date).slice(0,100)});
          } catch {}
        }
      }
      selected.push(clean);
    }
    return mergeMissing(current,{property:{properties:selected},tax:{years:{}}},true);
  }

  function mergeMissing(current, validatedBackup, mortgageOnly=false) {
    assert(object(current?.property) && Array.isArray(current.property.properties) && object(current?.tax) && object(current.tax.years), 'Current device records could not be read');
    assert(Array.isArray(validatedBackup?.property?.properties) && object(validatedBackup?.tax?.years), 'Invalid enrichment backup');
    const property = clone(current.property), tax = clone(current.tax);
    const report = {propertiesMatched:0,propertiesSkipped:0,propertyFieldsFilled:0,taxYearsAdded:0,taxFieldsFilled:0,sourceReferencesAdded:0,reviewFlagsSet:0,propertyChanged:false,taxChanged:false};
    for (const donor of validatedBackup.property.properties) {
      const target = property.properties.find(record => record.id === donor.id);
      if (!target) { report.propertiesSkipped++; continue; }
      if(mortgageOnly && !empty(target.lender) && normalizeLender(target.lender)!==normalizeLender(donor.lender)){
        report.propertiesSkipped++;continue;
      }
      report.propertiesMatched++;
      for (const key of ['address','lender']) {
        if (empty(target[key]) && !empty(donor[key])) { target[key] = clone(donor[key]); report.propertyFieldsFilled++; }
      }
      for (const key of ['rate','fixedEnd']) {
        if ((object(target.model) || empty(target.model)) && empty(target.model?.[key]) && !empty(donor.model?.[key])) {
          if (!object(target.model)) target.model = {};
          target.model[key] = clone(donor.model[key]); report.propertyFieldsFilled++;
          if (key === 'rate' && target.model.rateNeedsConfirmation !== true) {
            target.model.rateNeedsConfirmation = true; report.reviewFlagsSet++;
          }
        }
      }
      if(mortgageOnly && (object(target.model)||empty(target.model))){
        const existing=target.model||{}, incoming=donor.model;
        // Never graft a snapshot onto a different date, balance or mortgage rate.
        const agrees=(key, numeric=false)=>empty(existing[key]) || incoming[key]===undefined ||
          (numeric ? Number(existing[key])===incoming[key] : existing[key]===incoming[key]);
        const sameLoan=agrees('rate',true)&&agrees('fixedEnd');
        const sameSnapshot=agrees('baseDate')&&agrees('baseBalance',true);
        const fields=[];
        if(sameLoan && sameSnapshot && incoming.baseDate!==undefined)fields.push('baseDate','baseBalance');
        if(sameLoan && sameSnapshot && incoming.monthlyPayment!==undefined)fields.push('monthlyPayment');
        let added=false;
        for(const key of fields)if(empty(existing[key])){
          if(!object(target.model))target.model={};
          target.model[key]=incoming[key];
          report.propertyFieldsFilled++;
          added=true;
        }
        if(added && target.model.rateNeedsConfirmation!==true){
          target.model.rateNeedsConfirmation=true;
          report.reviewFlagsSet++;
        }
      }
      if(mortgageOnly && donor.valuation && (object(target.model)||empty(target.model))){
        const v=donor.valuation, ref=v.reference;
        const add=(key,value)=>{
          if(value===undefined || !empty(target.model?.[key]))return;
          if(!object(target.model))target.model={};
          target.model[key]=value;
          report.propertyFieldsFilled++;
        };
        if(ref && empty(target.valuationReference)){
          target.valuationReference=clone(ref);
          report.propertyFieldsFilled++;
        }
        // A statement value and its date belong together. Leave conflicting existing figures alone.
        if(ref && (empty(target.model?.baseValue)||Number(target.model.baseValue)===ref.value) &&
          (empty(target.model?.valueDate)||target.model.valueDate===ref.date)){
          add('baseValue',ref.value);add('valueDate',ref.date);
        }
        add('propertyType',v.propertyType);
      }
      if ((empty(target.documentEvidence) || (Array.isArray(target.documentEvidence) && target.documentEvidence.length === 0)) && !empty(donor.documentEvidence)) {
        const incoming = donor.documentEvidence;
        if (!Array.isArray(incoming) || incoming.length) { target.documentEvidence = clone(incoming); report.propertyFieldsFilled++; }
      }
    }
    for (const [key, donor] of Object.entries(validatedBackup.tax.years)) {
      assert(/^\d{4}$/.test(key) && object(donor), 'Invalid enrichment tax year');
      if (!Object.prototype.hasOwnProperty.call(tax.years,key)) {
        const added = clone(donor);
        // Classifications made on another device are never trusted for this device's records.
        added.transactions = {};
        added.complete = false; added.standard = false;
        if (Array.isArray(added.sourceEvidence)) {
          const seen = new Set();
          added.sourceEvidence = added.sourceEvidence.filter(item => {
            assert(object(item), 'Invalid source reference');
            const fingerprint = evidenceKey(item); if (seen.has(fingerprint)) return false; seen.add(fingerprint); return true;
          }).map(reviewEvidence);
          report.sourceReferencesAdded += added.sourceEvidence.length;
        }
        tax.years[key] = added; report.taxYearsAdded++; continue;
      }
      const target = tax.years[key];
      assert(object(target), 'Existing tax year could not be read');
      let annualCandidateCopied = false;
      for (const field of [...numeric,...modes]) {
        if (empty(target[field]) && !empty(donor[field])) {
          target[field] = clone(donor[field]); report.taxFieldsFilled++;
          if (['employment','paye','annualRent','annualFinance'].includes(field)) annualCandidateCopied = true;
        }
      }
      if (annualCandidateCopied && donor.sourceReviewRequired === true && target.sourceReviewRequired !== true) {
        target.sourceReviewRequired = true; report.reviewFlagsSet++;
      }
      if (donor.studentLoanReviewRequired === true && target.studentLoanReviewRequired !== true) {
        target.studentLoanReviewRequired = true; report.reviewFlagsSet++;
      }
      if (Array.isArray(donor.sourceEvidence) && donor.sourceEvidence.length) {
        assert(target.sourceEvidence === undefined || target.sourceEvidence === null || Array.isArray(target.sourceEvidence), 'Existing source references could not be read');
        if (!Array.isArray(target.sourceEvidence)) target.sourceEvidence = [];
        const seen = new Set(target.sourceEvidence.map(evidenceKey));
        for (const item of donor.sourceEvidence) {
          assert(object(item), 'Invalid source reference');
          const fingerprint = evidenceKey(item); if (seen.has(fingerprint)) continue;
          target.sourceEvidence.push(reviewEvidence(item)); seen.add(fingerprint); report.sourceReferencesAdded++;
        }
      }
    }
    report.propertyChanged = JSON.stringify(property) !== JSON.stringify(current.property);
    report.taxChanged = JSON.stringify(tax) !== JSON.stringify(current.tax);
    const result = {property,tax,report};
    baselines.set(result,{property:JSON.stringify(current.property),tax:JSON.stringify(current.tax)});
    return result;
  }

  function persistMissing(result, {storageKeys}) {
    const baseline = baselines.get(result);
    assert(baseline && object(storageKeys) && typeof storageKeys.property === 'string' && typeof storageKeys.tax === 'string' &&
      storageKeys.property !== storageKeys.tax && storageKeys.property !== RECOVERY_KEY && storageKeys.tax !== RECOVERY_KEY, 'Invalid enrichment save');
    const changed = ['property','tax'].filter(key => JSON.stringify(result[key]) !== baseline[key]);
    if (!changed.length) return {changed:false,writtenKeys:[],report:result.report};
    const raw = Object.fromEntries(['property','tax'].map(name => [name,env.localStorage.getItem(storageKeys[name])]));
    function checkBaseline() {
      for (const name of ['property','tax']) {
        const currentRaw = env.localStorage.getItem(storageKeys[name]);
        let comparable;
        if (currentRaw === null) comparable = JSON.stringify(name === 'property' ? {properties:[],transactions:[]} : {version:1,years:{}});
        else { try { comparable = JSON.stringify(JSON.parse(currentRaw)); } catch (_) { throw new Error('Current device data cannot be read. No enrichment was saved.'); } }
        assert(comparable === baseline[name] && currentRaw === raw[name], 'Device data changed since the import was prepared. Reopen the import to preserve newer edits.');
      }
    }
    checkBaseline();
    if (env.localStorage.getItem(RECOVERY_KEY) === null) {
      const recovery = JSON.stringify({format:'amp-enrichment-recovery-v1',createdAt:new Date().toISOString(),storageKeys:{...storageKeys},property:raw.property,tax:raw.tax});
      try {
        env.localStorage.setItem(RECOVERY_KEY,recovery);
        assert(env.localStorage.getItem(RECOVERY_KEY) === recovery, 'Recovery verification failed');
      } catch (_) { throw new Error('Could not save the original-device recovery copy. No enrichment was saved.'); }
    }
    checkBaseline();
    try {
      for (const name of changed) {
        const value = JSON.stringify(result[name]);
        env.localStorage.setItem(storageKeys[name],value);
        assert(env.localStorage.getItem(storageKeys[name]) === value, 'Saved enrichment could not be verified');
      }
    } catch (_) {
      let rollbackFailed = false;
      for (const name of ['property','tax']) {
        try { if (raw[name] === null) env.localStorage.removeItem(storageKeys[name]); else env.localStorage.setItem(storageKeys[name],raw[name]); }
        catch (_) { rollbackFailed = true; }
      }
      throw new Error(rollbackFailed ? 'Save failed and storage could not be fully recovered. Keep this browser data and recover from the original-device copy.' : 'Save failed. Your previous device records were retained.');
    }
    return {changed:true,writtenKeys:changed.map(name => storageKeys[name]),report:result.report};
  }
  return Object.freeze({mergeMissing,mergeMortgageDetails,persistMissing,recoveryKey:RECOVERY_KEY,mortgageFormat:MORTGAGE_FORMAT});
});
