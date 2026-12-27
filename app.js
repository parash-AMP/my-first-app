(()=>{'use strict';
const AMP_KEY='amp-personal-space-v1', PROPERTY_KEY='property-manager-v1', TAX_KEY='amp-tax-v1', TAX_RECOVERY_KEY='amp-before-tax-v1';
const $=(q,root=document)=>root.querySelector(q);
const $$=(q,root=document)=>Array.from(root.querySelectorAll(q));
const iconPaths={appsGrid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/>',building:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-4h4v4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',folder:'<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',plus:'<path d="M12 5v14M5 12h14"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',upRight:'<path d="M7 17 17 7M7 7h10v10"/>',chevronR:'<path d="m9 18 6-6-6-6"/>',chevronL:'<path d="m15 18-6-6 6-6"/>',check:'<path d="m5 12 4 4L19 6"/>',checkCircle:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',settings:'<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.7 5.7l2.1 2.1m8.4 8.4 2.1 2.1M18.3 5.7l-2.1 2.1m-8.4 8.4-2.1 2.1"/><circle cx="12" cy="12" r="4"/>',close:'<path d="M18 6 6 18M6 6l12 12"/>',edit:'<path d="m16 4 4 4-12 12H4v-4zM14 6l4 4"/>',trash:'<path d="M4 7h16M10 4h4m-8 3 1 14h10l1-14M10 11v6m4-6v6"/>',archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4"/>',upload:'<path d="M12 17V5m-5 5 5-5 5 5M5 17v4h14v-4"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4 4l2 2m12 12 2 2M2 12h2m16 0h2M4 20l2-2M18 6l2-2"/>',moon:'<path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 9 9 0 1 0 20.5 14z"/>',chart:'<path d="M4 20V4M4 20h17M8 16l4-5 3 2 5-7"/>',wallet:'<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 10h18M15 15h3M7 6V4h12"/>',file:'<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h7"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',flag:'<path d="M5 21V4m0 1q4-3 8 0t7 0v11q-3 3-7 0t-8 0"/>',trophy:'<path d="M8 4h8v7a4 4 0 0 1-8 0zM8 6H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 15v4m-5 2h10"/>',link:'<path d="M10 13a5 5 0 0 0 7.2 0l2-2a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7.2 0l-2 2a5 5 0 0 0 7 7l2-2"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0v5l-2 3h16l-2-3zm-8 11a2 2 0 0 0 4 0"/>',repeat:'<path d="M7 7h13l-3-3m3 3-3 3M17 17H4l3 3m-3-3 3-3"/>',filter:'<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',sparkle:'<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>',note:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',paperclip:'<path d="m20 11-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.2-8.2"/>',rotate:'<path d="M3 12a9 9 0 1 0 3-7l-3 3M3 3v5h5"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',house:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/>',fire:'<path d="M12 22c5 0 8-3.4 8-8 0-4-2-6-5-9 0 4-2 5-3 6-1-3-1-6-3-9C7 6 4 9 4 14c0 4.6 3 8 8 8"/>',trend:'<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',external:'<path d="M13 4h7v7M20 4l-9 9M20 14v6H4V4h6"/>',list:'<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',moveUp:'<path d="m6 14 6-6 6 6"/>',moveDown:'<path d="m6 10 6 6 6-6"/>',calendarCheck:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m5 5 2 2 4-4"/>'};
const I=(name,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]||iconPaths.info}</svg>`;
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0}).format(Number.isFinite(Number(n))?Number(n):0);
const num=n=>Number.isFinite(Number(n))?Math.max(0,Number(n)):0;
const iso=d=>{let y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`};
const today=()=>iso(new Date()), parseDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!isNaN(new Date(s+'T12:00:00').getTime())?new Date(s+'T12:00:00'):null;
const formatDate=(s,opts={day:'numeric',month:'short',year:'numeric'})=>{const d=parseDate(s);return d?new Intl.DateTimeFormat('en-GB',opts).format(d):'Not set'};
const uid=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const addDays=(date,n)=>{let d=new Date(date);d.setDate(d.getDate()+n);return d};
const startMonth=(d)=>new Date(d.getFullYear(),d.getMonth(),1,12);
const shiftMonth=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,1,12);
const weekStart=d=>{let o=new Date(d);o.setDate(d.getDate()-(d.getDay()+6)%7);return o};
const percent=(a,b)=>b>0?Math.round(a/b*100):0;
const pageNames={home:'Dashboard',property:'Property',discipline:'Discipline',admin:'Life Admin',goals:'Goals',apps:'Apps'};
const pageIcons={home:'home',property:'building',discipline:'calendarCheck',admin:'folder',goals:'target',apps:'appsGrid'};
const defaultHabits=()=>[{id:'gym',name:'Gym',color:'#32835f'},{id:'portfolio',name:'Portfolio',color:'#6d9bd8'},{id:'journal',name:'Journal',color:'#ad8bd0'},{id:'screen',name:'<4h screen time',color:'#d4a667'}];
const freshApp=()=>({version:1,habits:defaultHabits(),checks:{},goals:[],cases:[]});
let app=freshApp(),property={properties:[],transactions:[]},tax={version:1,years:{}},loadErrors=[];
function load(){
 loadErrors=[];
 try{const raw=localStorage.getItem(AMP_KEY);if(raw!==null){const s=JSON.parse(raw);if(!s||typeof s!=='object'||!Array.isArray(s.habits)||!Array.isArray(s.goals)||!Array.isArray(s.cases)||!s.checks||typeof s.checks!=='object'||Array.isArray(s.checks))throw Error('Invalid AMP data');app={...s}}}catch(e){loadErrors.push('habits, goals or Life Admin')}
 try{const raw=localStorage.getItem(PROPERTY_KEY);if(raw!==null){const s=JSON.parse(raw);if(!s||!Array.isArray(s.properties)||!Array.isArray(s.transactions))throw Error('Invalid property data');property={...s}}}catch(e){loadErrors.push('property')}
}
load();
try{const t=JSON.parse(localStorage.getItem(TAX_KEY)||'null');if(t?.version===1&&t.years&&typeof t.years==='object'&&!Array.isArray(t.years))tax=t}catch(e){}
function save(){
 if(ui.restoreBusy){toast('Wait for the current backup operation to finish.');return false}
 if(loadErrors.length){toast('Saving stopped: existing '+loadErrors.join(' and ')+' data could not be read. Keep this browser data and seek recovery help.');return false}
 let oldApp,oldProperty;
 try{oldApp=localStorage.getItem(AMP_KEY);oldProperty=localStorage.getItem(PROPERTY_KEY);localStorage.setItem(AMP_KEY,JSON.stringify(app));localStorage.setItem(PROPERTY_KEY,JSON.stringify(property));scheduleCalendar();scheduleGoalPush();return true}
 catch(e){let rolledBack=true;try{if(oldApp!==undefined){if(oldApp===null)localStorage.removeItem(AMP_KEY);else localStorage.setItem(AMP_KEY,oldApp)}if(oldProperty!==undefined){if(oldProperty===null)localStorage.removeItem(PROPERTY_KEY);else localStorage.setItem(PROPERTY_KEY,oldProperty)}}catch(err){rolledBack=false}toast(rolledBack?'Could not save. Previous stored records were retained.':'Could not save or fully recover storage. Keep this browser data and seek recovery help.');return false}
}
const ui={page:'home',selectedDate:today(),calendarAnchor:startMonth(new Date()),calendarView:'month',goalId:null,goalTab:'journey',caseId:null,caseFilter:'active',propertyId:null,modal:null,taxOpen:false,taxYear:'2026',taxDirty:false};
let toastTimer;
function toast(msg){let el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)}
// Optional profile and photographs never rewrite the financial or habit records.
let profile=AMPProfile.defaults(),profileError='',profileBusy=false,photoRenderVersion=0;
const photoUrls=new Set();
function loadProfile(raw=AMPProfile.getRaw()){try{profile=raw===null?AMPProfile.defaults():AMPProfile.validate(JSON.parse(raw));profileError=''}catch(e){profile=AMPProfile.defaults();profileError='Saved profile could not be read. It has been kept unchanged.'}}
loadProfile();
function profileInitials(){return (profile.displayName||'You').trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}
function profilePhotoId(target){return target.kind==='avatar'?profile.avatarPhotoId:profile.propertyPhotos[AMPProfile.propertyKey(target.propertyId)]||''}
function photoImage(id,alt,cls=''){return id?`<img class="${E(cls)}" data-photo-id="${E(id)}" alt="${E(alt)}" hidden>`:''}
function avatarMarkup(cls=''){return `<span class="profile-avatar ${E(cls)}"><span aria-hidden="true">${E(profileInitials())}</span>${photoImage(profile.avatarPhotoId,'Your profile photo')}</span>`}
function propertyPhotoView(p){const id=profilePhotoId({kind:'property',propertyId:p.id});return id?`<figure class="property-photo-card">${photoImage(id,p.name+' property photo')}<figcaption><span>${E(p.name)}</span><div class="pill-row"><button type="button" class="outline-btn mini-btn" data-action="choosePropertyPhoto" data-id="${E(p.id)}">Change photo</button><button type="button" class="outline-btn mini-btn" data-action="removePropertyPhoto" data-id="${E(p.id)}">Remove photo</button></div></figcaption></figure>`:''}
async function renderPhotos(){
 const version=++photoRenderVersion;for(const url of photoUrls)URL.revokeObjectURL(url);photoUrls.clear();
 await Promise.all($$('[data-photo-id]').map(async el=>{try{const photo=await AMPProfile.getPhoto(el.dataset.photoId);if(version!==photoRenderVersion||!el.isConnected)return;if(!photo?.blob)throw Error('Photo unavailable');const url=URL.createObjectURL(photo.blob);photoUrls.add(url);el.src=url;el.hidden=false;el.onerror=()=>{el.hidden=true;el.parentElement?.classList.add('photo-unavailable')};}catch(e){if(version===photoRenderVersion&&el.isConnected){el.hidden=true;el.parentElement?.classList.add('photo-unavailable')}}}));
}
function setPhotoBusy(busy){profileBusy=busy;for(const el of $$('[data-action="chooseAvatar"],[data-action="removeAvatar"],[data-action="choosePropertyPhoto"],[data-action="removePropertyPhoto"],#modalForm[data-form="profile"] button[type="submit"]'))el.disabled=busy}
function choosePhoto(target){if(profileBusy||ui.restoreBusy)return;if(profileError)return toast('Your profile could not be read. Export a backup and seek recovery help before editing.');ui.photoTarget=target;$('#photoFile').click()}
function refreshProfileModal(){if(ui.modal?.kind!=='profile')return;const draft=Object.fromEntries(['displayName','status'].map(name=>[name,$('#modalForm [name="'+name+'"]')?.value]));modalForm('profile');for(const [name,value] of Object.entries(draft))if(value!==undefined)$('#modalForm [name="'+name+'"]').value=value}
function discardUnusedPhoto(id){if(!id||profile.avatarPhotoId===id||Object.values(profile.propertyPhotos).includes(id))return Promise.resolve();return AMPProfile.removePhoto(id)}
function saveProfileDetails(form){
 if(profileBusy||ui.restoreBusy)return toast('Wait for your photo or restore to finish saving.');
 try{if(profileError)throw Error(profileError);const values=new FormData(form),displayName=String(values.get('displayName')||'').trim().slice(0,60),status=String(values.get('status')||'').trim().slice(0,160);profile=AMPProfile.save({...profile,displayName,status},{expectedRaw:ui.profileExpectedRaw});closeModal();render();toast('Profile saved. Your other records are unchanged.')}catch(e){toast('Profile was not saved: '+e.message)}
}
async function importPhoto(file,target){
 if(!file||!target)return;if(profileBusy||ui.restoreBusy)return;if(profileError)return toast('Your profile could not be read; no photo was changed.');
 const expectedRaw=localStorage.getItem(AMPProfile.storageKey);let created,metadataSaved=false;
 setPhotoBusy(true);toast('Preparing your photo…');
 try{
  if(target.kind==='property'&&!property.properties.some(p=>String(p.id)===String(target.propertyId)))throw Error('This property is no longer available.');
  profile=AMPProfile.load();const previousId=profilePhotoId(target);created=await AMPProfile.savePhoto(file,target);
  if(target.kind==='property'&&!property.properties.some(p=>String(p.id)===String(target.propertyId)))throw Error('This property is no longer available.');
  const next={...profile,propertyPhotos:{...profile.propertyPhotos}};
  if(target.kind==='avatar')next.avatarPhotoId=created.id;else next.propertyPhotos[AMPProfile.propertyKey(target.propertyId)]=created.id;
  profile=AMPProfile.save(next,{expectedRaw});metadataSaved=true;
  ui.profileExpectedRaw=localStorage.getItem(AMPProfile.storageKey);
  if(previousId)discardUnusedPhoto(previousId).catch(()=>{});
  render();refreshProfileModal();toast('Photo saved on this device.');
 }catch(e){if(created&&!metadataSaved)await AMPProfile.removePhoto(created.id).catch(()=>{});toast('Photo was not changed: '+e.message)}finally{setPhotoBusy(false)}
}
async function removeProfilePhoto(target){
 if(profileBusy||profileError||ui.restoreBusy)return;
 try{const expectedRaw=localStorage.getItem(AMPProfile.storageKey);profile=AMPProfile.load();const previousId=profilePhotoId(target);if(!previousId)return;const next={...profile,propertyPhotos:{...profile.propertyPhotos}};if(target.kind==='avatar')next.avatarPhotoId='';else delete next.propertyPhotos[AMPProfile.propertyKey(target.propertyId)];profile=AMPProfile.save(next,{expectedRaw});ui.profileExpectedRaw=localStorage.getItem(AMPProfile.storageKey);await discardUnusedPhoto(previousId).catch(()=>{});render();refreshProfileModal();toast('Photo removed. Your records are unchanged.')}catch(e){toast('Could not remove photo: '+e.message)}
}
let achievements=AMPAchievements.defaults(),achievementsError='';
function loadAchievements(){try{achievements=AMPAchievements.load();achievementsError=''}catch(e){achievements=AMPAchievements.defaults();achievementsError=e.message}}
function reconcileAchievements({celebrate=false}={}){
 try{
  const raw=localStorage.getItem(AMPAchievements.storageKey);achievements=raw===null?AMPAchievements.defaults():AMPAchievements.validate(JSON.parse(raw));achievementsError='';
  const result=AMPAchievements.evaluate({habits:app.habits,checks:app.checks,achievements,today:today()});
  if(!result.newBadges.length)return false;
  achievements=AMPAchievements.save(result.achievements,{expectedRaw:raw});
  if(celebrate)showAchievementUnlock(result.newBadges);return true;
 }catch(e){achievementsError=e.message;if(celebrate)toast('Your habit is saved, but the badge could not be saved. '+e.message);return false}
}
function badgeMedal(earned=true){return `<span class="badge-medal ${earned?'earned':'locked'}" aria-hidden="true">${I(earned?'trophy':'lock')}<b>7</b></span>`}
function profileStatusLevel(){return new Set(achievements.badges.map(b=>b.habitId)).size}
function statusBadgeView(){const level=profileStatusLevel();return `<div class="status-badge"><span class="status-level" aria-hidden="true">${I('sparkle')}<b>${level}</b></span><div><span class="eyebrow">YOUR HABIT STATUS</span><h3>${level?'Level '+level:'Your first level awaits'}</h3><p>${level?`${level} different habit${level===1?'':'s'} with a consistency badge`:'Earn a seven-day badge to reach Level 1.'}</p><small>Each new habit you earn a badge for raises your level. Repeat badges earn points.</small></div></div>`}
function saveBadgePoints(form,id){
 if(ui.restoreBusy||profileBusy)return toast('Wait for the current photo or backup to finish.');
 try{
  const rawPoints=new FormData(form).get('points'),points=Number(rawPoints);if(rawPoints===null||String(rawPoints).trim()===''||!Number.isInteger(points)||points<0||points>1000)throw Error('Choose a whole number from 0 to 1,000.');
  const raw=localStorage.getItem(AMPAchievements.storageKey),current=raw===null?AMPAchievements.defaults():AMPAchievements.validate(JSON.parse(raw));
  if(!app.habits.some(h=>String(h.id)===String(id))&&!current.badges.some(b=>String(b.habitId)===String(id)))throw Error('This habit is no longer available.');
  const next={...current,pointValues:{...(current.pointValues||{}),[String(id)]:points}};
  achievements=AMPAchievements.save(next,{expectedRaw:raw});achievementsError='';closeModal();render();toast('Badge points updated. All reviews now use your new value.');
 }catch(e){toast('Points were not changed: '+e.message)}
}
function disciplineReviewRange(mode=ui.disciplineReviewMode||'week',anchor=ui.disciplineReviewDate||today()){
 const date=parseDate(anchor)||new Date(),start=mode==='month'?startMonth(date):weekStart(date),end=mode==='month'?addDays(shiftMonth(start,1),-1):addDays(start,6);return {start:iso(start),end:iso(end)};
}
function disciplinePointsView(){
 const mode=ui.disciplineReviewMode||'week',anchor=ui.disciplineReviewDate||today(),range=disciplineReviewRange(mode,anchor);
 const review=AMPAchievements.review({habits:app.habits,checks:app.checks,achievements,...range,today:today(),pointsMode:'badge'});
 return `<section class="discipline-review"><div class="section-top"><div><h2>Your ${mode==='month'?'monthly':'weekly'} review.</h2><p class="brief-note">${E(formatDate(range.start))} – ${E(formatDate(range.end))}</p></div></div><form id="disciplineReviewForm" class="card review-controls">${choose('Review period','period',[['week','Week'],['month','Month']],mode)}${field('Choose a date in that period','reviewDate','date',anchor,`required max="${today()}"`)}<button class="outline-btn" type="submit">Show review</button></form><div class="review-summary"><div class="card"><span class="muted-label">BADGE POINTS</span><strong>${review.totalPoints}</strong><small>Using your current allocations</small></div><div class="card"><span class="muted-label">BADGES UNLOCKED</span><strong>${review.badges.length}</strong><small>Earned in this ${mode}</small></div></div><div class="card"><p class="brief-note">Points are earned when a consistency badge unlocks. Choose a value for each task based on its difficulty. Changing it recalculates every review, including earlier badges. Default: 10 points per badge.</p><div class="badge-point-list">${review.byHabit.map(row=>`<div class="badge-point-row"><div><strong>${E(row.habitName)}</strong><small>${review.badges.filter(b=>String(b.habitId)===String(row.habitId)).length} badge${review.badges.filter(b=>String(b.habitId)===String(row.habitId)).length===1?'':'s'} × ${row.pointValue} points</small></div><strong>${row.points} pts</strong><button class="outline-btn mini-btn" type="button" data-action="badgePoints" data-id="${E(row.habitId)}" aria-label="Set badge points for ${E(row.habitName)}">Set points</button></div>`).join('')||'<p class="brief-note">Add a habit to choose its badge points.</p>'}</div></div></section>`;
}
function handleReviewSubmit(event){
 const form=event.target;if(form.id!=='disciplineReviewForm')return false;event.preventDefault();const values=new FormData(form),mode=values.get('period'),date=values.get('reviewDate');if(!['week','month'].includes(mode)||!parseDate(date)||date>today()){toast('Choose a valid date up to today.');return true}ui.disciplineReviewMode=mode;ui.disciplineReviewDate=date;render();return true;
}
function profileBadgesView(){const recent=achievements.badges.slice().sort((a,b)=>b.earnedOn.localeCompare(a.earnedOn)).slice(0,12);return `<section class="profile-badges">${statusBadgeView()}<div class="section-top"><h3>Your badges</h3><span class="muted-label">${achievements.badges.length} EARNED</span></div>${recent.length?`<div class="badge-gallery">${recent.map(b=>`<div class="earned-badge">${badgeMedal()}<div><strong>${E(app.habits.find(h=>String(h.id)===String(b.habitId))?.name||b.habitName)}</strong><span>7-day consistency · ${AMPAchievements.pointValue(achievements,b.habitId)} points</span><small>Earned ${E(formatDate(b.earnedOn))}</small></div></div>`).join('')}</div>${achievements.badges.length>12?'<p class="brief-note">Showing your 12 most recent badges. Use Discipline reviews for earlier periods.</p>':''}`:`<p class="brief-note">Complete any habit for seven consecutive days to earn its first badge. Each habit has its own reward.</p>`}${achievementsError?'<p class="brief-note">Saved badges could not be read. They have been kept for recovery.</p>':''}</section>`}
function disciplineBadgesView(){
 const progress=AMPAchievements.evaluate({habits:app.habits,checks:app.checks,achievements,today:today()}).progress;
 return `<div class="section-top"><div><h2>A little consistency. A lasting badge.</h2><p class="brief-note">Unlock a new points badge for every seven consecutive days. Earned badges stay with you.</p></div><button class="light-btn mini-btn" data-action="profile">Your badges</button></div>${statusBadgeView()}<div class="habit-badges">${progress.map(item=>{const badges=achievements.badges.filter(b=>String(b.habitId)===String(item.habitId));return `<article class="habit-badge ${badges.length?'is-earned':''}">${badgeMedal(!!badges.length)}<div class="habit-badge-copy"><h3>${E(item.habitName)}</h3><p>${badges.length?`${badges.length} badge${badges.length===1?'':'s'} earned · `:''}${item.nextAwardCount} of 7 days toward your next badge</p><div class="badge-progress" role="progressbar" aria-label="${E(item.habitName)} next seven-day badge progress" aria-valuemin="0" aria-valuemax="7" aria-valuenow="${item.nextAwardCount}"><span style="width:${item.nextAwardCount/7*100}%"></span></div><small>${item.currentStreak?`${item.currentStreak}-day current streak`:'Your next check-in is the first step'} · ${AMPAchievements.pointValue(achievements,item.habitId)} points per badge</small></div></article>`}).join('')||'<div class="card"><p class="brief-note">Add a habit to start earning badges.</p></div>'}</div>${achievementsError?'<p class="brief-note">Badges are temporarily unavailable. Your habit records are still saved.</p>':''}`;
}
function showAchievementUnlock(badges){
 const dialog=$('#achievementDialog');dialog.innerHTML=`<div class="achievement-unlock">${badgeMedal()}<span class="eyebrow">ACHIEVEMENT UNLOCKED</span><h2>Seven days.<br>You showed up.</h2><p>${badges.map(b=>E(b.habitName)).join(' · ')}</p><span class="tag">7-day consistency · Level ${profileStatusLevel()}</span><p class="brief-note">${badges.reduce((total,b)=>total+AMPAchievements.pointValue(achievements,b.habitId),0)} points added to your reviews. Your badge is saved in your profile.</p><button class="action-btn" data-action="closeAchievement" type="button">Keep going ${I('arrow')}</button></div>`;if(!dialog.open)dialog.showModal();
}
loadAchievements();reconcileAchievements();
function header(){const now=new Date();$('#todayDate').textContent=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'}).format(now);$('#breadcrumb').textContent='AMP / '+ui.page.toUpperCase();$('#topTitle').textContent=pageNames[ui.page]||'Dashboard';$('#settingsIcon').innerHTML=I('settings');$('#profileButton').innerHTML=avatarMarkup('profile-avatar-small');const nav=Object.keys(pageNames);$('#desktopNav').innerHTML=nav.map(p=>`<button class="side-item ${ui.page===p?'active':''}" data-page="${p}" ${ui.page===p?'aria-current="page"':''}>${I(pageIcons[p])}<span>${pageNames[p]}</span></button>`).join('');$('#mobileNav').innerHTML=nav.map(p=>`<button class="nav-item ${ui.page===p?'active':''}" data-page="${p}" ${ui.page===p?'aria-current="page"':''}>${I(pageIcons[p])}<span>${p==='home'?'Home':p==='discipline'?'Habits':p==='admin'?'Admin':pageNames[p]}</span></button>`).join('')}
function go(p){if(ui.restoreBusy)return toast('Wait for the current backup operation to finish.');if(ui.taxDirty&&!confirm('Leave without saving your tax changes?'))return;ui.taxDirty=false;ui.taxOpen=false;ui.page=pageNames[p]?p:'home';ui.caseId=null;ui.goalId=null;ui.propertyId=null;history.replaceState(null,'','#'+ui.page);render();window.scrollTo({top:0,behavior:'smooth'})}
let homeDayRendered='';
function render(){window.AMPSectionOrder?.beforeRender();header();if(ui.page==='home')homeDayRendered=today();let html=ui.page==='home'?homeView():ui.page==='property'?propertyView():ui.page==='discipline'?disciplineView():ui.page==='admin'?adminView():ui.page==='apps'?appsView():goalsView();$('#main').innerHTML=`<div class="page">${loadErrors.length?`<p class="private-caution">Some existing ${E(loadErrors.join(" and "))} data could not be read. Saving is blocked to protect it. Keep this browser data and seek recovery help.</p>`:""}${html}${wealthFooterNote()}<div id="wealthRibbon" class="wealth-ribbon" hidden></div></div>`;window.AMPSectionOrder?.mount($('#main > .page'),ui.page);if(ui.page==='admin'&&ui.caseId)renderAttachments(ui.caseId);renderPhotos();renderWealthRibbon()}
// The glass tab bar can render an inert root view without committing navigation.
window.AMPGlassPreview = page => {
 const state={...ui,caseId:null,goalId:null,propertyId:null,taxOpen:false};
 let content;
 switch(page){
  case 'home': content=homeView();break;
  case 'property': content=propertyView(state);break;
  case 'discipline': content=disciplineView();break;
  case 'admin': content=adminView(state);break;
  case 'goals': content=goalsView(state);break;
  case 'apps': content=appsView();break;
  default: return '';
 }
 const road=wealthRibbonMarkup(page);
 return (window.AMPSectionOrder?.preview(content,page)??content)+wealthFooterNote()+(road?`<div class="wealth-ribbon">${road}</div>`:'');
};
// This goal includes property equity and retained earnings the owner enters, not gross pay.
const WEALTH_TARGET=1000000, WEALTH_MAX_INPUT=1000000000;
const wealthAmount=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=WEALTH_MAX_INPUT;
const wealthValid=entry=>entry===undefined || (entry && typeof entry==='object' && !Array.isArray(entry) &&
  ['annualSalary','paySavings'].every(key=>entry[key]===undefined||entry[key]===null||wealthAmount(entry[key])));
function wealthSnapshot(){
 if(loadErrors.length||!wealthValid(app.wealthRoad))return null;
 const totals=propertyStats(),settings=app.wealthRoad||{};
 const paySavings=settings.paySavings??0;
 const worth=totals.equity+paySavings;
 if(!Number.isFinite(worth))return null;
 const progress=Math.min(100,Math.max(0,worth/WEALTH_TARGET*100));
 return {annualSalary:settings.annualSalary??null,paySavings:settings.paySavings??null,propertyEquity:totals.equity,
   worth,progress,left:Math.max(0,WEALTH_TARGET-worth)};
}
function wealthRibbonMarkup(page){
 const s=wealthSnapshot();if(!s)return '';
 const pages=['home','property','discipline','admin','goals'], index=pages.indexOf(page);
 if(index<0)return '';
 const step=WEALTH_TARGET/pages.length, floor=index*step, ceiling=(index+1)*step;
 const percentText=s.progress===100?'100%':s.progress>0&&s.progress<.1?'<0.1%':(Math.floor(s.progress*10)/10).toFixed(1).replace(/\.0$/,'')+'%';
 const fill=Math.min(100,Math.max(0,Math.floor((s.worth-floor)/step*10000)/100));
 const short=x=>x===WEALTH_TARGET?'£1m':x===0?'£0':'£'+(x/1000)+'k';
 const range=short(floor)+'–'+short(ceiling);
 const label=money(s.worth)+' tracked towards £1 million; this page shows '+range;
 const edge=index===0?'start':index===pages.length-1?'end':'middle';
 return `<button type="button" class="wealth-ribbon-button" data-action="wealthRoad" aria-label="Road to £1 Million: ${E(label)}. View or update."><span><span class="wealth-ribbon-title">Road to £1 Million</span><small class="wealth-ribbon-range">${index+1}/${pages.length} · ${E(range)}</small></span><span class="wealth-ribbon-value">${E(money(s.worth))} <span aria-hidden="true">·</span> ${E(percentText)}</span></button><div class="wealth-ribbon-track" data-wealth-edge="${edge}" role="progressbar" aria-label="Net-worth goal, section ${index+1} of ${pages.length}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${fill}" aria-valuetext="${E(label)}"><span style="width:${fill}%"></span></div>`;
}
const wealthFooterNote=()=>'<p class="footer-note">AMP · Made for your own rhythm. Data is stored in this browser, not in your GitHub repository.</p>';
function renderWealthRibbon(){
 const strip=$('#wealthRibbon');if(!strip)return;
 const markup=wealthRibbonMarkup(ui.page);
 if(strip.wealthRibbonContent!==markup){strip.innerHTML=markup;strip.wealthRibbonContent=markup;}
 strip.hidden=!markup;
}
function saveWealthRoad(values){
 if(loadErrors.length||!wealthValid(app.wealthRoad))throw Error('Existing records could not be read. Nothing was saved.');
 if(!wealthValid(values))throw Error('Enter a valid amount of £0 or more.');
 const raw=localStorage.getItem(AMP_KEY), current=raw===null?app:JSON.parse(raw);
 if(raw!==null&&JSON.stringify(current)!==JSON.stringify(app))throw Error('Records changed in another tab. Reopen AMP and retry.');
 if(!wealthValid(current.wealthRoad))throw Error('Existing goal settings could not be read.');
 const next={...current,wealthRoad:{...(current.wealthRoad||{}),...values}};
 if(localStorage.getItem(AMP_KEY)!==raw)throw Error('Records changed. Please retry.');
 localStorage.setItem(AMP_KEY,JSON.stringify(next));
 app=next;
}
function submitWealthRoad(data){
 const amount=value=>value===''?null:Number(value);
 try{
  saveWealthRoad({annualSalary:amount(data.annualSalary),paySavings:amount(data.paySavings)});
  closeModal();renderWealthRibbon();toast('Net-worth settings saved on this device.');
 }catch(e){toast('Net-worth settings not saved: '+e.message);}
}
const metric=(label,value,note='',ic='chart',icClass='')=>`<div class="card metric-card"><div class="round-icon ${icClass}">${I(ic)}</div><span class="muted-label">${E(label)}</span><div class="metric-value">${E(value)}</div>${note?`<div class="metric-note">${E(note)}</div>`:''}</div>`;
const cta=(label,act,extra='')=>`<button class="action-btn" data-action="${act}" ${extra}>${I('plus')} ${E(label)}</button>`;
// Planner data is optional and is only created when a task is saved.
function plannerTasks(state=app){return Array.isArray(state.tasks)?state.tasks:[]}
function plannerDay(){return ui.plannerDate||today()}
function plannerTaskValid(t){return !!t&&typeof t.id==='string'&&t.id.length>0&&typeof t.title==='string'&&t.title.trim().length>0&&t.title.length<=120&&typeof t.date==='string'&&parseDate(t.date)&&iso(parseDate(t.date))===t.date&&typeof t.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)&&Number.isInteger(t.duration)&&t.duration>=0&&t.duration<=1440&&typeof t.done==='boolean'}
function plannerListValid(state){return !Object.prototype.hasOwnProperty.call(state,'tasks')||(Array.isArray(state.tasks)&&state.tasks.every(plannerTaskValid)&&new Set(state.tasks.map(t=>t.id)).size===state.tasks.length)}
function plannerDuration(minutes){const hours=Math.floor(minutes/60),rest=minutes%60;return [hours&&hours+' h',rest&&rest+' m'].filter(Boolean).join(' ')||'0 m'}
function plannerView(){
 if(!plannerListValid(app))return '<section class="card planner-card"><h2>Planned today</h2><p class="private-caution">Saved tasks could not be read. Editing has been disabled to protect them.</p></section>';
 const day=plannerDay(),isToday=day===today();
 const rows=plannerTasks().filter(t=>t.date===day).sort((a,b)=>a.time.localeCompare(b.time)||a.id.localeCompare(b.id));
 const done=rows.filter(t=>t.done).length,total=rows.length,duration=rows.reduce((sum,t)=>sum+t.duration,0),goals=app.goals.filter(g=>!g.archived).length;
 return `<section class="card planner-card" aria-label="Daily planner">
 <div class="planner-heading"><h2>${I('calendarCheck')} ${isToday?'Planned today':'Planned tasks'}</h2><div class="planner-progress"><span>${done} / ${total} done</span><div class="planner-track" role="progressbar" aria-label="Task completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent(done,total)}"><span style="width:${percent(done,total)}%"></span></div></div></div>
 <div class="planner-date-row"><button class="planner-nav" data-action="plannerDay" data-dir="-1" aria-label="Previous day">${I('chevronL')}</button><span>${E(formatDate(day,{weekday:'short',day:'numeric',month:'short'}))}</span><button class="planner-nav" data-action="plannerDay" data-dir="1" aria-label="Next day">${I('chevronR')}</button>${isToday?'':'<button class="planner-today" data-action="plannerToday">Today</button>'}</div>
 <button class="planner-add" data-action="addPlannerTask">${I('plus')} Add a task…</button>
 <div class="planner-list">${rows.length?rows.map(t=>`<div class="planner-row ${t.done?'is-done':''}"><span class="planner-time">${E(t.time)}</span><span class="planner-node" aria-hidden="true"></span><button class="planner-check" data-action="togglePlannerTask" data-id="${E(t.id)}" aria-label="${t.done?'Mark incomplete':'Complete'} ${E(t.title)}" aria-pressed="${t.done}">${t.done?I('check'):''}</button><div class="planner-task-title">${E(t.title)}${t.duration?`<small>${E(plannerDuration(t.duration))}</small>`:''}</div><button class="planner-edit" data-action="editPlannerTask" data-id="${E(t.id)}" aria-label="Edit ${E(t.title)}">${I('edit')}</button></div>`).join(''):'<p class="planner-empty">Nothing planned yet. Add a task to get started.</p>'}</div></section>
 <section class="card planner-glance" aria-label="Daily overview"><h2>${isToday?'Today at a glance':'Day at a glance'}</h2><div class="planner-stats"><div>${I('checkCircle')}<strong>${done} / ${total}</strong><small>Tasks done</small></div><div>${I('clock')}<strong>${E(plannerDuration(duration))}</strong><small>Planned time</small></div><div>${I('target')}<strong>${goals}</strong><small>Active goals</small></div></div></section>`;
}
function plannerWrite(change,message){
 if(ui.restoreBusy||loadErrors.length){toast('Saving stopped to protect existing data.');return false}
 try{
  const raw=localStorage.getItem(AMP_KEY),current=raw===null?app:JSON.parse(raw);
  if(!current||!Array.isArray(current.habits)||!Array.isArray(current.goals)||!Array.isArray(current.cases)||!current.checks||typeof current.checks!=='object'||Array.isArray(current.checks)||!plannerListValid(current))throw Error('Existing records could not be read. No changes made.');
  if(raw!==null&&JSON.stringify(current)!==JSON.stringify(app)){load();render();toast('Records changed in another tab. Please retry your task.');return false}
  const next={...current,tasks:change(plannerTasks(current).map(t=>({...t})))};
  if(!plannerListValid(next))throw Error('Invalid task. No changes made.');
  if(localStorage.getItem(AMP_KEY)!==raw)throw Error('Records changed. Please retry.');
  localStorage.setItem(AMP_KEY,JSON.stringify(next));
  app=next;
  scheduleCalendar();
 }catch(e){toast('Task not saved: '+e.message);return false}
 if(message)toast(message);
 return true;
}
function plannerSubmit(data,id){
 const title=String(data.taskTitle||'').trim(),date=String(data.taskDate||''),time=String(data.taskTime||''),duration=Number(data.taskDuration||0);
 const item={id:id||uid(),title,date,time,duration,done:false};
 if(!plannerTaskValid(item)){toast('Enter a valid task, date, time and duration.');return}
 const ok=plannerWrite(tasks=>{
  if(!id){tasks.push(item);return tasks}
  const i=tasks.findIndex(t=>t.id===id);
  if(i<0)throw Error('Task no longer exists.');
  tasks[i]={...tasks[i],title,date,time,duration};
  return tasks;
 },id?'Task updated':'Task added');
 if(ok){ui.plannerDate=date===today()?null:date;closeModal();render()}
}

// Difference in displayed calendar dates, not elapsed 24-hour periods (DST safe).
function coachDaysLate(day,due){
 return Math.round((Date.parse(day+'T00:00:00Z')-Date.parse(due+'T00:00:00Z'))/86400000);
}
// Tailor the next move to labels already saved on this device, not to external data.
function coachSpecificMove(...labels){
 const text=labels.filter(x=>typeof x==='string').join(' ');
 if(/\b(portfolio|evidence entr(?:y|ies)|competenc(?:y|ies)|qualification)\b/i.test(text))return 'Open the portfolio. Pick one missing piece of evidence, write the first three bullets, and give yourself five minutes to start.';
 if(/\b(gym|strength training|weight training|workouts?|lifting)\b/i.test(text))return 'Count the sessions you actually logged this month. Put the next realistic session in your planner with a start time. Don’t cram missed sessions.';
 if(/\b(cash reserve|emergency fund|savings|saving target|savings target)\b/i.test(text))return 'Open your savings record. Write down the balance after earmarked bills, compare it with your target, and pick a date to review the gap.';
 return '';
}
function withSpecificMove(result,move){return move?{...result,next:move}:result}
// Rotate by local calendar day, without a stored seed or network request.
const coachStart='2026-12-14';
function coachPick(day, options){
 const offset=coachDaysLate(day,coachStart);
 return options[((offset%options.length)+options.length)%options.length];
}
const coachQuotes=[
 'Be so consistent that the scoreboard does the talking.',
 'Attention goes to the announcement. Respect stays with the finish.',
 'Don’t ask to be ranked higher. Put up numbers they have to reckon with.',
 'Make your old personal best your new baseline.',
 'Work before the room is watching. Give them something worth watching later.',
 'A title gets you in the room. Results decide if you stay.',
 'Give your best hours to the work that changes your position.',
 'A good month earns attention. Repeating it earns a reputation.',
 'Stop auditioning for respect. Stack proof.',
 'When the standard goes up, your calendar should change before your bio does.',
 'Don’t protect the image. Protect the work that earns it.',
 'A lead is a responsibility, not a victory lap.',
 'You don’t need a louder promise. You need a better scoreboard.',
 'Make the work speak first. Let the status show up last.'
];
function overdueCoach(item,day){
 const days=coachDaysLate(day,item.date), name='“'+item.title+'”';
 const age=name+' is '+days+' day'+(days===1?'':'s')+' overdue. ';
 if(days>=7)return {callout:age+'Keeping it open without a plan is not working. '+coachPick(day,[
  'You set the fucking target. Are you doing the work or just talking about it? Put one real result on the board today.',
  'An old deadline isn’t a plan. Cross out the version you keep dodging. What can you actually finish today?',
  'You don’t get points for refusing to quit on paper. Do the damn first step, or make the call to drop it.',
  'If someone inspected the work right now, what would they see? Build one piece you can actually show.',
  'What have you been putting ahead of it? Make the trade-off explicit instead of pretending everything is a priority.',
  'Stop bullshitting yourself with a fresh date and the same setup. Protect the first five minutes or cut the task.',
  'This is where your standards show. Commit to a smaller result and finish it, or stop claiming it’s on the plan.'
 ]),next:'Set a five-minute timer. Start the smallest real step on '+name+' today, or make an explicit decision to change the plan.'};
 if(days>=4)return {callout:age+'The current plan isn’t getting this done. '+coachPick(day,[
  'Don’t run a losing play again. Make the action smaller or cut it.',
  'Name the bottleneck. Fix that before you spend another day waiting for momentum.',
  'Stop measuring how long it’s been on the list. Decide what piece could be finished today.',
  'If the time slot keeps failing, change the time slot. Don’t put the same plan back on the board.',
  'Hold the target steady if it still matters. Shrink the first step until you can actually start.',
  'Pick one thing you need to remove from your path, then make the first move.',
  'It’s either a priority or it isn’t. Look at your calendar and settle the argument.'
 ]),next:'Block five minutes today for the smallest useful part of '+name+'.'};
 if(days>=2)return {callout:age+'Don’t roll it forward unchanged. '+coachPick(day,[
  'Name the blocker and deal with it.',
  'Put it before something optional today and see if that changes the result.',
  'Write down the first action you can do without waiting on anyone else.',
  'A new date is useless if you carry over the same obstacle. Deal with the obstacle first.',
  'If the job is too big for the gap you have, cut it into one workable piece.',
  'Make the starting point obvious enough that you can get to it without another planning session.',
  'Set one clear finish line for today. Not the whole thing, just the next piece you can prove is done.'
 ]),next:'Start '+name+' for five minutes at your next free slot. If blocked, name what you need.'};
 return {callout:age+'Make a fresh plan. '+coachPick(day,[
  'Putting it off isn’t a decision.',
  'Pick a time you can actually protect, not the first empty slot you see.',
  'Set out what you’ll need before the next start time.',
  'Decide what finishing the first piece looks like before you begin.',
  'Check whether it still earns a place on today’s list.',
  'Put the first two minutes on the calendar. Starting is the thing you need to make easier.',
  'Change one thing about how you’ll start, not just when.'
 ]),next:'If '+name+' still matters, start it for five minutes or choose a new time.'};
}
function habitCoach(habits,checks,now){
 const tracked=habits.filter(h=>h&&typeof h.name==='string'&&h.name.trim()&&h.id!=null);
 if(!tracked.length)return {text:'No habits on the board. Choose one standard you can actually keep.'};
 const checked=(date,h)=>checks[date]?.[h.id]===true;
 const day=iso(now),done=tracked.filter(h=>checked(day,h));
 const count=done.length+' of '+tracked.length+' habits checked in today.';
 if(done.length===tracked.length)return {text:count+' You kept the commitments you logged. That’s the standard. Match it tomorrow.'};
 const recent=Array.from({length:7},(_,i)=>iso(addDays(now,-i-1)));
 const open=tracked.filter(h=>!checked(day,h)).map(h=>({h,gap:recent.findIndex(d=>checked(d,h))}));
 open.sort((a,b)=>b.gap-a.gap);
 const {h,gap}=open[0],name='“'+h.name+'”';
 const audit=gap>=4?name+' has '+gap+' days without a check-in since the last one. You put it on the list because it matters. What are you waiting for? Prove it with one real rep, not another promise.':
  gap>=2?name+' has '+gap+' days without a check-in. More promises won’t fix it. Change when or where you start.':
  gap===1?name+' wasn’t checked in yesterday. Stop leaving today to chance.':
  name+' isn’t checked in today. The scoreboard doesn’t count intentions.';
 return {text:count+' '+audit,next:coachSpecificMove(h.name)||'Pick a safe, doable version of '+name+' and tie it to something you already do today. Then execute. Log it only when it’s done.'};
}
function goalCoach(active,upcoming,day){
 const open=active.filter(g=>typeof g.name==='string'&&g.name.trim()&&(!g.steps.length||g.steps.some(s=>s?.done===false)));
 const target=open.map(g=>({g,due:validCoachDate(g.due)?g.due:''}))
  .sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))[0];
 const first=upcoming[0];
 if(!target&&!first)return {text:'No open goal target. If you want a result, define what counts as done.'};
 const g=first&&(!target||!target.due||first.date&&first.date<=target.due)?first.g:target.g;
 const step=upcoming.find(x=>x.g===g), due=validCoachDate(g.due)?g.due:'';
 const name='“'+g.name+'”', done=g.steps.filter(s=>s?.done===true).length;
 const days=due?coachDaysLate(day,due):null;
 const date=days===null?' No goal target date set.':days>0?' Target is '+days+' day'+(days===1?'':'s')+' past due.':days===0?' Target is due today.':' '+(-days)+' day'+(days===-1?'':'s')+' until the target.';
 const status=days>0?' Deadline missed. The gap between what you planned and what you logged isn’t closing by itself. Name the blocker. Pick one checkpoint. Give it a start time.':!step?' No checkpoint, no execution. Turn the target into one measurable action.':' Next checkpoint: “'+step.s.name+'”.';
 return {text:name+': '+done+' of '+g.steps.length+' checkpoints complete.'+date+status,next:(step&&coachSpecificMove(step.s.name,g.name))||(step?'Take five minutes at your next real opening to start “'+step.s.name+'”.':'Write one measurable checkpoint for '+name+' and give it a date.'),urgent:days!==null&&days>=0};
}
function validCoachDate(date){return typeof date==='string'&&parseDate(date)&&iso(parseDate(date))===date}
// Daily Coach is a read-only view of existing tasks, habits and goal checkpoints.
function dailyCoachModel(tasks,goals,habits,checks,now){
 const day=iso(now),quote=coachPick(day,coachQuotes);
 const clock=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const forDay=tasks.filter(t=>t.date===day);
 const done=forDay.filter(t=>t.done===true);
 const open=forDay.filter(t=>t.done===false).sort((a,b)=>a.time.localeCompare(b.time));
 const late=open.filter(t=>t.time<clock);
 const active=goals.filter(g=>g&&g.archived!==true&&Array.isArray(g.steps));
 const steps=active.flatMap(g=>g.steps.filter(s=>s&&typeof s.name==='string'&&s.name.trim()).map(s=>({s,g})));
 const logged=steps.filter(({s})=>{
  if(s.done!==true||typeof s.completedAt!=='string')return false;
  const at=new Date(s.completedAt);return !Number.isNaN(at.getTime())&&at<=now&&iso(at)===day;
 });
 const upcoming=steps.filter(({s})=>s.done===false).map(({s,g})=>{
  const date=[s.due,g.due].filter(validCoachDate).sort()[0]||'';
  return {s,g,date};
 }).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
 const first=upcoming[0], goalDue=first&&first.date===day;
 const habit=habitCoach(habits,checks,now),goal=goalCoach(active,upcoming,day);
 const oldest=tasks.filter(t=>t.date<day&&!t.done).map(t=>({date:t.date,title:t.title,time:t.time}))
  .concat(upcoming.filter(x=>x.date&&x.date<day).map(x=>({date:x.date,title:x.s.name,time:'',goal:x.g.name})))
  .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time))[0];
 const taskCount=done.length+' of '+forDay.length+' tasks on today’s plan are checked off.';
 let win=done.length?taskCount+' You followed through on “'+done[0].title+'”.':forDay.length?taskCount:'Nothing is scheduled for today yet.';
 if(logged.length)win+=' Goal progress: you marked “'+logged[0].s.name+'” complete'+(logged.length>1?' plus '+(logged.length-1)+' more checkpoint'+(logged.length===2?'':'s'):'')+'.';
 if(oldest)return {day,win,habit,goal,quote,...withSpecificMove(overdueCoach(oldest,day),coachSpecificMove(oldest.title,oldest.goal))};
 const callout=late.length?late.length+(late.length===1?' task is':' tasks are')+' past the scheduled start and still open. '+coachPick(day,[
  'Pick one to act on; move the rest if the plan changed.',
  'Use the time you still have. Don’t spend it arguing with the time you missed.',
  'A missed start is a signal. Move the slot or remove the obstacle before it happens again.',
  'Rescue one task instead of rushing the lot.',
  'Pick the one that still changes the outcome. The rest can wait for an honest new time.',
  'Forget the perfect schedule. What useful piece fits in the next real gap?',
  'Don’t call the day a write-off. Close one loop while there’s still time.'
 ]):goalDue?'A goal deadline is today and “'+first.s.name+'” is still open. '+coachPick(day,[
  'Define the smallest piece you can put your name on today.',
  'Protect the next opening and put it ahead of optional work.',
  'If the target won’t fit today, make the trade-off explicit. Don’t let the deadline decide for you.',
  'Audit what’s left. Start on the part that controls the outcome.',
  'Pick a result you can finish and show. Not another hour of getting ready.',
  'Get the first useful piece out of your head and onto the page.',
  'Make your next action so specific you can tell whether you did it.'
 ]):open.length?coachPick(day,[
  'Your next slot has a job. Get what you need ready now so you can start on time.',
  'Put your first planned task ahead of the first distraction you know will show up.',
  'There’s a start time on the board. Arrive ready, not still deciding what to do.',
  'Protect the next start time. Do the next task before adding another.',
  'Set one visible finish line for the next task. Give yourself something to count.',
  'If your next slot slips, reset it on purpose. Don’t let it disappear into the day.',
  'Stop adding to the plan. Make the first committed slot count.'
 ]):forDay.length?coachPick(day,[
  'You cleared today’s list. Keep a little margin instead of filling it to look busy.',
  'The list is clear. If you want to keep momentum, set up tomorrow’s first move.',
  'Done and logged. Notice what made it work before you repeat the day.',
  'You closed the loop. Check whether the next goal step has a start time.',
  'Take the win. A finished day doesn’t need a bonus sprint to count.',
  'You finished what you planned. Keep that standard without chasing extra boxes.',
  'The list is clear. Leave your next start easier than you found it.'
 ]):coachPick(day,[
  'Nothing is scheduled yet. Put your best available slot behind one thing that matters.',
  'An empty plan isn’t a failed day. Give one meaningful action a time.',
  'Don’t wait until the day is crowded. Claim one slot for the work you’d otherwise put off.',
  'Pick a real finish line, not a day full of busywork.',
  'Set one job for the next free slot and keep it small enough to finish.',
  'Give today one measurable win. Decide what it is before the phone gets a vote.',
  'Leave the calendar lighter if you need to. But decide what would make today count.'
 ]);
 let next;
 if(late.length)next=coachSpecificMove(late[0].title)||'If you have five minutes now, start “'+late[0].title+'”. If not, pick a new time.';
 else if(goalDue)next=coachSpecificMove(first.s.name,first.g.name)||'If you get a clear five-minute slot today, make a start on “'+first.s.name+'” for “'+first.g.name+'”.';
 else if(open.length)next='At '+open[0].time+', open what you need and start “'+open[0].title+'” for five minutes.';
 else if(goal.urgent)next=goal.next;
 else if(habit.next)next=habit.next;
 else if(goal.next)next=goal.next;
 else {
  const prompts=[
   'Pick one small step and put it on the planner at a time you can keep.',
   'Name the one thing that would make tomorrow easier. Give it five minutes today.',
   'Tie one small task to something you already do, like finishing lunch.',
   'Make the first step so small you can begin it in two minutes.',
   'Pick one task, name what might get in the way, and plan around it.',
   'Block one short slot for something that matters before the day fills up.',
   'Decide what “done” looks like for one small action and give it a start time.'
  ];
  next=prompts[now.getDay()];
 }
 return {day,win,habit,goal,quote,callout,next};
}
function dailyCoachView(now=new Date()){
 if(loadErrors.includes('habits, goals or Life Admin')||!plannerListValid(app))return '<p class="private-caution">Saved progress could not be read. Coaching is paused; your records were left unchanged by the coach.</p>';
 const m=dailyCoachModel(plannerTasks(),app.goals,app.habits,app.checks,now);
 const firstName=profile.displayName?.trim().split(/\s+/)[0]||'';
 return `<div class="planner-heading"><h2>${I('target')} Daily coach</h2><time class="brief-note" datetime="${m.day}">${E(formatDate(m.day,{weekday:'short',day:'numeric',month:'short'}))}</time></div>
 <blockquote class="coach-quote"><span>Competitive edge</span><p>“${E(m.quote)}”</p></blockquote>
 <p style="margin:12px 0 0;overflow-wrap:anywhere"><strong>Credit earned:</strong> ${E(m.win)}</p>
 <p style="margin:8px 0 0;overflow-wrap:anywhere"><strong>Straight talk:</strong> ${E((firstName?firstName+', ':'')+m.callout)}</p>
 <p style="margin:8px 0 0;overflow-wrap:anywhere"><strong>Habit score:</strong> ${E(m.habit.text)}</p>
 <p style="margin:8px 0 0;overflow-wrap:anywhere"><strong>Goal target:</strong> ${E(m.goal.text)}</p>
 <p style="margin:8px 0 0;overflow-wrap:anywhere"><strong>Attack plan:</strong> ${E(m.next)}</p>
 <p class="brief-note" style="margin:12px 0 0">New assessment at local midnight while AMP is active, or when you reopen it. Coaching stays on this device.</p>`;
}
function refreshDailyCoach(){
 if(document.hidden)return;
 renderWealthRibbon();
 if(ui.page!=='home')return;
 const at=new Date(),day=iso(at);
 if(homeDayRendered!==day&&!ui.modal&&!ui.restoreBusy&&!$('#achievementDialog').open){
  render();
 }
 const card=$('#dailyCoach');if(!card)return;
 const content=dailyCoachView(at);
 if(card.ampCoachContent!==content){card.ampCoachContent=content;card.innerHTML=content;}
}
let coachMidnightTimer;
function armCoachMidnight(){
 clearTimeout(coachMidnightTimer);
 const now=new Date(),midnight=new Date(now);
 midnight.setHours(24,0,0,0);
 coachMidnightTimer=setTimeout(()=>{
  refreshDailyCoach();
  armCoachMidnight();
 },Math.max(1,midnight-now));
}
function resumeDailyCoach(){
 refreshDailyCoach();
 armCoachMidnight();
}
function appsView(){return `<div class="page-intro"><div><span class="eyebrow">LAUNCHER</span><h1>Apps</h1><p>Open your apps from here.</p></div></div>
<div class="amp-app-grid" aria-label="App shortcuts">
<a class="amp-app-tile" href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer" aria-label="Open YouTube">
<span class="amp-app-icon amp-app-youtube" aria-hidden="true"><svg viewBox="0 0 48 48" width="42" height="42"><rect x="5" y="10" width="38" height="28" rx="8" fill="#ff0033"/><path d="M20 17.5 32 24l-12 6.5Z" fill="#fff"/></svg></span><span>YouTube</span></a>
<a class="amp-app-tile" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Open Instagram">
<span class="amp-app-icon amp-app-instagram" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="white" stroke-width="3.3"><rect x="8" y="8" width="32" height="32" rx="10"/><circle cx="24" cy="24" r="7.5"/><circle cx="34" cy="14" r="2" fill="white" stroke="none"/></svg></span><span>Instagram</span></a>
</div>`}
function homeView(){const p=propertyStats(),todayChecks=checkCount(today()),adminAction=app.cases.filter(c=>c.status==='action').length,pending=app.cases.filter(c=>c.status==='waiting').length,goalDone=app.goals.filter(g=>g.steps&&g.steps.length&&g.steps.every(s=>s.done)).length,goalsN=app.goals.length;const modules=[{key:'property',name:'Property',desc:property.properties.length?`${property.properties.length} properties · ${money(p.equity)} estimated equity`:'Manage your properties and finances',ic:'building',icClass:'cream'},{key:'discipline',name:'Discipline',desc:`${todayChecks}/${app.habits.length} habits checked today`,ic:'calendarCheck',icClass:'blue'},{key:'admin',name:'Life Admin',desc:`${adminAction} need action · ${pending} waiting`,ic:'folder',icClass:'purple'},{key:'goals',name:'Goals',desc:`${goalDone} of ${goalsN} journeys completed`,ic:'target',icClass:'rose'}];const cases=app.cases.filter(c=>c.status==='action'||c.status==='scheduled').sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')).slice(0,3);return `<section class="welcome-hero"><div><span class="eyebrow">YOUR PERSONAL COMMAND CENTRE</span><h1>${profile.displayName?`Welcome home,<br>${E(profile.displayName)}.`:`Everything moving.<br>One place.`}</h1>${profile.status?`<p class="profile-status">${E(profile.status)}</p>`:''}<p>Your properties, habits, life admin and personal journeys — organised around you.</p><button class="hero-profile-link" data-action="profile">${I('edit')} ${profile.displayName||profile.avatarPhotoId?'Edit profile':'Make it yours'}</button>${profileError?'<p class="profile-read-error">Your saved profile could not be read. It has been kept for recovery.</p>':''}</div>${profile.avatarPhotoId?`<button class="hero-avatar-button" data-action="profile" aria-label="Edit your profile">${avatarMarkup('profile-avatar-hero')}</button>`:`<div class="hero-decoration" aria-hidden="true"><span></span></div>`}</section><div class="amp-order-block" data-amp-order="flight" data-order-label="AMP Flight"><section class="card planner-card" aria-label="AMP Flight"><div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 14px"><div><span class="eyebrow">QUICK GAME</span><h2 style="margin:3px 0 4px">AMP Flight</h2><p class="brief-note" style="margin:0">Tap to fly. Dodge the pipes. Beat your best.</p></div><button class="outline-btn" type="button" data-action="openFlight">${I('target')} Play AMP Flight</button></div></section></div><div class="amp-order-block" data-amp-order="planner" data-order-label="Daily planner">${plannerView()}</div><div class="amp-order-block" data-amp-order="coach" data-order-label="Daily coach"><section class="card planner-card" id="dailyCoach" aria-label="Daily coach">${dailyCoachView()}</section></div><div class="amp-order-block" data-amp-order="workspace" data-order-label="Your workspace"><div class="section-top"><div><h2>Your workspace</h2><p class="brief-note">Four spaces. One seamless system.</p></div></div><div class="module-grid">${modules.map(m=>`<button class="module-card" data-page="${m.key}"><span class="arrow-corner">${I('upRight')}</span><span class="round-icon ${m.icClass}">${I(m.ic)}</span><span><span class="card-title">${m.name}</span><span class="card-desc" style="display:block">${E(m.desc)}</span></span></button>`).join('')}</div></div><div class="amp-order-block" data-amp-order="glance" data-order-label="At a glance"><div class="section-top"><h2>At a glance</h2><span class="muted-label">LIVE FROM YOUR DATA</span></div><div class="metric-grid">${metric('PROPERTY EQUITY',property.properties.length?money(p.equity):'—','Estimated value less debt','building','cream')}${metric('HABITS TODAY',`${todayChecks}/${app.habits.length}`,'Daily check-ins','calendarCheck','blue')}${metric('OPEN ADMIN',String(adminAction),'Cases needing action','folder','purple')}${metric('GOALS ACTIVE',String(app.goals.filter(g=>!g.archived).length),'Journeys you created','target','rose')}</div></div><div class="amp-order-block" data-amp-order="radar" data-order-label="Next on your radar"><div class="section-top"><h2>Next on your radar</h2><button class="section-link" data-page="admin">View Life Admin ${I('arrow')}</button></div><div class="home-bottom"><div class="card"><div class="small-row"><h3 style="margin:0">Admin queue</h3><span class="tag ${adminAction?'amber':'gray'}">${adminAction} to do</span></div>${cases.length?cases.map(c=>`<button class="home-line" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;text-align:left;cursor:pointer" data-action="openCase" data-id="${E(c.id)}"><div><strong class="item-title">${E(c.title)}</strong><div class="line-sub">${E(c.nextAction||'Open case for details')}</div></div><span class="line-right">${c.due?formatDate(c.due,{day:'numeric',month:'short'}):I('chevronR')}</span></button>`).join(''):`<div class="empty-state" style="padding:27px 8px">${I('checkCircle')}<h3>All clear for now</h3><p>Your next admin actions will appear here.</p></div>`}</div><div class="card"><div class="small-row"><h3 style="margin:0">Keep the momentum</h3><span class="tag">${todayChecks} ticks</span></div><div class="home-line"><div><strong class="item-title">Daily discipline</strong><div class="line-sub">Check your habits for today</div></div><button class="icon-btn" data-page="discipline" aria-label="Open discipline">${I('chevronR')}</button></div><div class="home-line"><div><strong class="item-title">Goal journeys</strong><div class="line-sub">Move a checkpoint forward</div></div><button class="icon-btn" data-page="goals" aria-label="Open goals">${I('chevronR')}</button></div></div></div></div>`}
// PROPERTY: reads/writes the same property-manager-v1 storage used by the original app.
function monthsBetween(a,b){let n=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(b.getDate()<a.getDate())n--;return Math.max(0,n)}
function mortgageEstimate(p){const m=p.model||{},d=parseDate(m.baseDate);if(m.rateNeedsConfirmation)return {balance:num(p.mortgage),estimated:false};if(!d||m.baseBalance===''||m.baseBalance===undefined||m.rate===''||m.rate===undefined||m.monthlyPayment===''||m.monthlyPayment===undefined)return {balance:num(p.mortgage),estimated:false};let bal=num(m.baseBalance),r=num(m.rate)/1200,pay=num(m.monthlyPayment)+num(m.overpayment);for(let i=0,n=Math.min(1200,monthsBetween(d,new Date()));i<n&&bal>0;i++)bal=Math.max(0,bal*(1+r)-pay);return{balance:bal,estimated:true}}
function valueEstimate(p){const m=p.model||{},d=parseDate(m.valueDate),g=Number(m.growth);if(!d||m.baseValue===''||m.baseValue===undefined||m.growth===''||m.growth===undefined||!Number.isFinite(g))return{value:num(p.value),estimated:false};const years=(new Date()-d)/(365.2425*864e5);return{value:num(m.baseValue)*Math.pow(1+g/100,years),estimated:true}}
function propertyStats(){const vals=property.properties.map(p=>({p,m:mortgageEstimate(p),v:valueEstimate(p)}));const value=vals.reduce((a,x)=>a+x.v.value,0),debt=vals.reduce((a,x)=>a+x.m.balance,0),rent=vals.reduce((a,x)=>a+num(x.p.rent),0),monthlyMortgage=vals.reduce((a,x)=>a+num(x.p.payment),0),month=today().slice(0,7),expense=property.transactions.filter(t=>t.type==='expense'&&t.date.slice(0,7)===month&&!(t.statementImport&&t.category==='Mortgage payment')).reduce((a,t)=>a+num(t.amount),0);return{value,debt,rent,monthlyMortgage,expense,cash:rent-monthlyMortgage-expense,equity:value-debt,ltv:value?debt/value*100:0,vals}}
function propertyView(state=ui){if(state.taxOpen)return AMPTaxUI.render({tax,property,year:state.taxYear});const s=propertyStats();if(state.propertyId){const p=property.properties.find(p=>p.id===state.propertyId);if(p)return propertyDetail(p,s);state.propertyId=null}return `<div class="page-intro"><div><span class="eyebrow">PROPERTY MANAGEMENT</span><h1>Portfolio overview.</h1><p>Keep your homes, mortgage projections and real transactions in one place.</p></div>${cta('Add property','newProperty')}</div><div class="amp-order-block" data-amp-order="totals" data-order-label="Portfolio totals"><div class="metric-grid">${metric('TOTAL VALUE',money(s.value),'Valuation estimate','house','cream')}${metric('MORTGAGE DEBT',money(s.debt),'Projected where configured','wallet','blue')}${metric('MONTHLY RENT',money(s.rent),'Scheduled income','trend','purple')}${metric('MONTHLY CASH FLOW',money(s.cash),'Before tax and unrecorded costs','chart')}</div></div><div class="amp-order-block" data-amp-order="properties" data-order-label="Your properties"><div class="section-top"><h2>Your properties</h2><span class="muted-label">${property.properties.length} PROPERTIES</span></div><div class="card">${property.properties.length?property.properties.map(p=>{const v=valueEstimate(p),m=mortgageEstimate(p);return `<div class="property-row"><div class="property-summary">${profilePhotoId({kind:'property',propertyId:p.id})?`<span class="property-thumbnail">${photoImage(profilePhotoId({kind:'property',propertyId:p.id}),p.name+' property photo')}</span>`:''}<div><strong>${E(p.name)}</strong><div class="secondary-line">${money(v.value)} estimated value · ${money(m.balance)} mortgage<br>${money(p.rent)} rent / month · ${money(p.payment)} mortgage payment</div><div class="pill-row spacer-top"><span class="tag ${v.estimated?'':'gray'}">${v.estimated?'Projected':'Recorded value'}</span><span class="tag gray">${money(v.value-m.balance)} equity</span></div></div></div><button class="outline-btn mini-btn" data-action="openProperty" data-id="${E(p.id)}">Open ${I('chevronR')}</button></div>`}).join(''):`<div class="empty-state"><div class="round-icon cream">${I('building')}</div><h3>Start with your first property</h3><p>Add properties and figures whenever you're ready. Nothing is prefilled with personal information.</p>${cta('Add your first property','newProperty')}</div>`}</div></div><div class="amp-order-block" data-amp-order="outlook" data-order-label="Portfolio outlook"><div class="section-top"><h2>Portfolio outlook</h2><span class="tag gray">Estimates</span></div><div class="metric-grid">${metric('ESTIMATED EQUITY',money(s.equity),'Value less debt','trend')}${metric('PORTFOLIO LTV',s.value?s.ltv.toFixed(1)+'%':'—','Loan to value','chart','blue')}${metric('MORTGAGE COVERAGE',`${s.vals.filter(x=>x.m.estimated).length}/${s.vals.length}`,'Projection-ready','calendar','purple')}${metric('EXPENSES THIS MONTH',money(s.expense),'Recorded expenses only','wallet','cream')}</div></div><div class="amp-order-block" data-amp-order="transactions" data-order-label="Recent transactions"><div class="section-top"><h2>Recent transactions</h2><button class="light-btn mini-btn" data-action="newTransaction">${I('plus')} Add transaction</button></div><div class="card">${transactionsTable(property.transactions.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,8))}</div></div><div class="amp-order-block" data-amp-order="tools" data-order-label="Tools and records"><div class="section-top"><h2>Tools & records</h2></div><div class="card"><p class="brief-note">Market value uses your own baseline plus an optional growth assumption; it is not a live property valuation. Mortgage projections assume your entered interest rate and payments remain unchanged.</p><div class="action-area"><button class="action-btn" data-action="openTax">${I('wallet')} UK tax calculator</button><a class="outline-btn" href="https://landregistry.data.gov.uk/app/ukhpi" target="_blank" rel="noopener noreferrer">${I('external')} UK House Price Index</a><a class="outline-btn" href="https://www.gov.uk/search-house-prices" target="_blank" rel="noopener noreferrer">${I('external')} Sold prices</a></div><p class="insight-note">Cash flow = scheduled rent − mortgage payments − expenses recorded this month; it excludes tax, vacancies and unrecorded costs.</p></div></div>`}
function transactionsTable(ts){if(!ts.length)return `<div class="empty-state"><div class="round-icon">${I('wallet')}</div><h3>No transactions recorded</h3><p>Track rent and property spending as they occur.</p></div>`;return `<div class="scroll-x"><table class="data-table"><thead><tr><th>Date</th><th>Category / Property</th><th>Amount</th><th></th></tr></thead><tbody>${ts.map(t=>`<tr><td class="nowrap">${E(formatDate(t.date,{day:'numeric',month:'short'}))}</td><td><strong>${E(t.category)}</strong><div class="item-meta">${E(property.properties.find(x=>x.id===t.propertyId)?.name||'Removed property')}${t.note?' · '+E(t.note):''}</div></td><td style="color:${t.type==='income'?'#26845c':'#bc6b57'}" class="nowrap">${t.type==='income'?'+':'−'}${money(t.amount)}</td><td><button class="icon-btn mini-btn" data-action="deleteTransaction" data-id="${E(t.id)}" aria-label="Delete transaction" style="width:32px;height:32px">${I('trash')}</button></td></tr>`).join('')}</tbody></table></div>`}
const propertyTypeLabels={detached:'Detached','semi-detached':'Semi-detached',terraced:'Terraced',flat:'Flat / maisonette'};
function validValuationReference(ref){
 return ref&&typeof ref.label==='string'&&typeof ref.value==='number'&&Number.isFinite(ref.value)&&ref.value>0&&validCoachDate(ref.date);
}
function mortgageValuationRows(p){
 const m=p.model||{},v=p.valuationReference;
 const present=x=>x!==undefined&&x!==null&&String(x).trim()!=='';
 const amt=x=>present(x)?money(x):'Not set';
 const dated=x=>validCoachDate(x)?formatDate(x):'Not set';
 const row=(key,value)=>`<div class="home-line"><span class="brief-note">${key}</span><strong>${E(value)}</strong></div>`;
 let extra=row('Mortgage reference balance',amt(m.baseBalance))+row('Mortgage reference date',dated(m.baseDate))+
  row('Repayment used in projection',amt(m.monthlyPayment))+row('Valuation baseline',amt(m.baseValue))+
  row('Valuation baseline date',dated(m.valueDate))+row('Annual growth assumption',present(m.growth)?m.growth+'%':'Not set')+
  row('Property type',propertyTypeLabels[m.propertyType]||'Not set');
 if(validValuationReference(v)) extra+=row(v.label,money(v.value)+' · '+formatDate(v.date));
 return extra;
}
function propertyDetail(p,s){const m=mortgageEstimate(p),v=valueEstimate(p),model=p.model||{},tx=property.transactions.filter(t=>t.propertyId===p.id).sort((a,b)=>b.date.localeCompare(a.date));const expiry=model.fixedEnd?formatDate(model.fixedEnd):'Not set';return `<div class="page-intro"><div><button class="text-btn" data-action="backProperty">${I('chevronL')} All properties</button><span class="eyebrow">YOUR PROPERTY</span><h1>${E(p.name)}</h1><p>Recorded figures, estimated equity and activity.</p></div><div class="property-heading-actions"><button class="outline-btn" data-action="editProperty" data-id="${E(p.id)}">${I('edit')} Edit</button><button class="outline-btn" data-action="choosePropertyPhoto" data-id="${E(p.id)}">${profilePhotoId({kind:'property',propertyId:p.id})?'Change photo':'Add photo'}</button></div></div>${propertyPhotoView(p)}<div class="metric-grid">${metric('VALUE',money(v.value),v.estimated?'Projected':'Recorded baseline','house','cream')}${metric('MORTGAGE',money(m.balance),m.estimated?'Projected':'Recorded balance','wallet','blue')}${metric('EQUITY',money(v.value-m.balance),'Estimated','trend')}${metric('LTV',v.value?(m.balance/v.value*100).toFixed(1)+'%':'—','Loan to value','chart','purple')}</div><div class="split-grid spacer-top"><div class="card"><div class="small-row"><h3>Mortgage & valuation</h3><button class="light-btn mini-btn" data-action="propertyModel" data-id="${E(p.id)}">${I('edit')} Edit projections</button></div><div class="home-line"><span class="brief-note">Lender</span><strong>${E(p.lender||'Not set')}</strong></div><div class="home-line"><span class="brief-note">Interest rate setting</span><strong>${model.rate!==undefined&&model.rate!==''?E(model.rate)+'%':'Not set'}</strong></div><div class="home-line"><span class="brief-note">Monthly mortgage payment</span><strong>${money(p.payment)}</strong></div><div class="home-line"><span class="brief-note">Monthly rent</span><strong>${money(p.rent)}</strong></div><div class="home-line"><span class="brief-note">Regular overpayment</span><strong>${model.overpayment===undefined||model.overpayment===null||model.overpayment===''?'Not set':money(model.overpayment)}</strong></div><div class="home-line"><span class="brief-note">Fixed rate ends</span><strong>${E(expiry)}</strong></div>${mortgageValuationRows(p)}<p class="insight-note" style="margin-top:16px">Your projections are indicative, not lender-confirmed balances or property valuations. ${model.rateNeedsConfirmation===true?'Review the imported figures under Edit projections and save to enable the estimate.':''}</p></div><div class="card"><h3>Connected Life Admin</h3><p class="brief-note">When something needs chasing — tenant correspondence, a bill, an insurance claim — create an admin case linked to this property.</p><button class="action-btn" data-action="propertyToCase" data-id="${E(p.id)}">${I('plus')} New admin case</button><div class="divider"></div><button class="danger-btn mini-btn" data-action="deleteProperty" data-id="${E(p.id)}">${I('trash')} Delete property</button></div></div>${propertyEvidenceView(p)}<div class="section-top"><h2>Transactions</h2><button class="light-btn mini-btn" data-action="newTransaction" data-id="${E(p.id)}">${I('plus')} Add transaction</button></div><div class="card">${transactionsTable(tx)}</div>`}
function propertyEvidenceView(p){
 const info=p.documentEvidence;if(!info||typeof info!=='object')return '';
 const sources=Array.isArray(info.sources)?info.sources:[];
 const links=sources.map(r=>{try{const u=new URL(r.url);return u.protocol==='https:'&&u.hostname==='mail.google.com'?`<a class="plain-link" href="${E(u.href)}" target="_blank" rel="noopener noreferrer">${E(r.date||'Source email')}</a>`:''}catch(e){return ''}}).join(' · ');
 return `<div class="section-top"><h2>Document references</h2></div><div class="card"><p class="brief-note">${E(info.summary||'Mortgage terms found in documents. Check that they still apply.')}</p>${info.warning?`<p class="private-caution">${E(info.warning)}</p>`:''}<p class="brief-note">Your previously entered balance and repayment have been kept. The projection uses a dated balance and lender terms. Review imported figures before enabling it. Mortgage repayments are not automatically treated as tax-deductible interest.</p><div class="action-area">${links}</div></div>`;
}
// DISCIPLINE: defaults to month view, users can explore week / 6-month / year.
const rotaLabels=Object.freeze({long:'Long day',late:'Late',core:'Core',support:'Support',flex:'Core Flex',training:'Study',leave:'Leave',off:'Off'});
const rotaColours={long:'#c9f469',late:'#abd4ff',core:'#a6ead3',support:'#ffd399',flex:'#ffd399',training:'#ffc4d8',leave:'#d7c5ff',off:'#b9c0c6'};
function validateRotaFile(raw){
 const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 const time=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
 if(raw?.format!=='amp-rota-v1'||!validDate(raw.checkedOn)||!Array.isArray(raw.days)||raw.days.length<1||raw.days.length>366)throw Error('Not a valid AMP rota file.');
 const dates=new Set();
 const days=raw.days.map(day=>{
  if(!validDate(day?.date)||dates.has(day.date)||!Array.isArray(day.entries)||!day.entries.length||day.entries.length>8)throw Error('Invalid or duplicate rota day.');
  dates.add(day.date);
  const entries=day.entries.map(item=>{
   if(!item||!Object.prototype.hasOwnProperty.call(rotaLabels,item.kind))throw Error('An entry has an unknown shift type.');
   if(item.kind==='off'||item.kind==='leave'){
    if(day.entries.length!==1)throw Error('Leave and days off must be in a separate day.');
    return {kind:item.kind};
   }
   if(!time(item.start)||!time(item.end)||item.start===item.end||!['','Hospital','Hub'].includes(item.site||''))throw Error('An entry has invalid times or site.');
   return {kind:item.kind,start:item.start,end:item.end,site:item.site||''};
  });
  return {date:day.date,entries};
 }).sort((a,b)=>a.date.localeCompare(b.date));
 if((Date.parse(days.at(-1).date)-Date.parse(days[0].date))/864e5+1!==days.length)throw Error('The rota file skips a date. Ask for a complete copy.');
 return {checkedOn:raw.checkedOn,days};
}
function mergeRotaDays(previous,batch){
 const updated={...previous};
 for(const d of batch.days)updated[d.date]={checkedOn:batch.checkedOn,entries:d.entries};
 return updated;
}
function rotaDay(date){const d=app.workRota?.[date];return d&&Array.isArray(d.entries)?d:null}
function rotaBadge(date){
 const day=rotaDay(date);if(!day)return '';
 const type=day.entries[0]?.kind;
 return '<span style="font-size:9px;font-weight:750;line-height:1.1;color:'+(rotaColours[type]||'#b9c0c6')+'">'+(day.entries.length>1?'Split':E(rotaLabels[type]||'Rota'))+'</span>';
}
function rotaDayDetail(date){
 const d=rotaDay(date);if(!d)return '';
 return `<div class="info-pop" style="margin:0 0 12px"><strong>Work rota</strong>${d.entries.map(a=>`<div style="margin-top:5px"><strong style="color:${rotaColours[a.kind]||'#b9c0c6'}">${E(rotaLabels[a.kind]||'Rota')}${a.site?' · '+E(a.site):''}</strong>${a.start?' · '+E(a.start)+'–'+E(a.end)+(a.end<a.start?' next day':''):''}</div>`).join('')}<div class="brief-note" style="margin-top:6px">Checked ${E(formatDate(d.checkedOn))} · not live</div></div>`;
}
async function chooseRotaFile(){
 const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
 input.onchange=async()=>{const file=input.files?.[0];if(!file)return;try{
  if(file.size>256*1024)throw Error('Rota file is too large.');
  const batch=validateRotaFile(JSON.parse(await file.text()));
  modalForm('rotaPreview',{batch});
 }catch(e){toast(e instanceof SyntaxError?'This is not a readable rota file.':e.message)}};
 input.click();
}
function applyRotaFile(){
 const batch=ui.modal?.kind==='rotaPreview'?ui.modal.batch:null;if(!batch)return;
 const before=app.workRota;
 app.workRota=mergeRotaDays(before,batch);
 if(!save()){if(before===undefined)delete app.workRota;else app.workRota=before;return}
 closeModal();ui.page='discipline';
 const cur=today();const date=batch.days.some(d=>d.date===cur)?cur:batch.days[0].date;
 ui.selectedDate=date;ui.calendarAnchor=startMonth(parseDate(date));ui.calendarView='month';render();
 toast(batch.days.length+' rota dates imported. Habits unchanged.');
}
function dayChecks(d){const v=app.checks[d];return v&&typeof v==='object'?v:{}}
function checkCount(d){const values=dayChecks(d);return app.habits.reduce((n,h)=>n+(values[h.id]?1:0),0)}
function monthDays(d){const first=startMonth(d),start=weekStart(first),last=new Date(d.getFullYear(),d.getMonth()+1,0,12),count=Math.ceil(((last-start)/864e5+1)/7)*7;return Array.from({length:Math.max(35,count)},(_,i)=>addDays(start,i))}
function disciplineView(){const anchor=ui.calendarAnchor,view=ui.calendarView,selected=ui.selectedDate;let dates=Object.keys(app.checks).filter(d=>d.startsWith(today().slice(0,7))),monthTicks=dates.reduce((n,d)=>n+checkCount(d),0),activeDays=dates.filter(d=>checkCount(d)>0).length;let todayN=checkCount(today());const title=view==='week'?`Week of ${formatDate(iso(weekStart(parseDate(selected)||new Date())),{day:'numeric',month:'short',year:'numeric'})}`:view==='year'?String(anchor.getFullYear()):view==='six'?`${new Intl.DateTimeFormat('en-GB',{month:'short',year:'numeric'}).format(anchor)} — ${new Intl.DateTimeFormat('en-GB',{month:'short',year:'numeric'}).format(shiftMonth(anchor,5))}`:new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric'}).format(anchor);return `<div class="page-intro"><div><span class="eyebrow">DISCIPLINE CALENDAR</span><h1>Show up. Repeat.</h1><p>Your own daily habits, without the noise. Every tick counts.</p></div><div class="action-area"><button class="outline-btn" data-action="importWorkRota">${I('calendar')} Import rota</button><a class="outline-btn" href="https://www.smistaffcare.co.uk/ipp/login" target="_blank" rel="noopener noreferrer">${I('external')} Open Staff.Care</a><button class="outline-btn" data-action="manageHabits">${I('settings')} Habits</button></div></div><div class="amp-order-block" data-amp-order="totals" data-order-label="Habit totals"><div class="metric-grid">${metric('TODAY',`${todayN}/${app.habits.length}`,'Habits completed','checkCircle')}${metric('THIS MONTH',String(monthTicks),'Total check-ins','fire','cream')}${metric('ACTIVE DAYS',String(activeDays),'Days with at least one tick','calendar','blue')}${metric('HABITS',String(app.habits.length),'All fully editable','list','purple')}</div></div><div class="amp-order-block" data-amp-order="calendar" data-order-label="Calendar"><div class="card spacer-top"><div class="calendar-toolbar"><div class="calendar-nav"><button class="icon-btn" data-action="prevPeriod" aria-label="Previous period">${I('chevronL')}</button><button class="icon-btn" data-action="nextPeriod" aria-label="Next period">${I('chevronR')}</button><button class="text-btn" data-action="todayCalendar">Today</button></div><div class="month-title">${E(title)}</div></div><div class="segmented" role="group" aria-label="Calendar zoom">${[['week','Week'],['month','Month'],['six','6 Months'],['year','Year']].map(([key,l])=>`<button data-action="calendarView" data-value="${key}" class="${view===key?'selected':''}">${l}</button>`).join('')}</div><div class="divider"></div>${view==='month'||view==='week'?calendarLarge(view==='month'?monthDays(anchor):Array.from({length:7},(_,i)=>addDays(weekStart(parseDate(selected)||new Date()),i)),anchor):calendarOverview(view,anchor)}</div></div><div class="amp-order-block" data-amp-order="day" data-order-label="Selected day">${view==='month'||view==='week'?disciplineDayPanel(selected):`<div class="info-pop spacer-top">Tap a day in the mini calendars to open its month and mark the habits you completed.</div>`}</div><div class="amp-order-block" data-amp-order="badges" data-order-label="Badges">${disciplineBadgesView()}</div><div class="amp-order-block" data-amp-order="review" data-order-label="Discipline review">${disciplinePointsView()}</div><div class="amp-order-block" data-amp-order="habits" data-order-label="Habit settings"><div class="section-top"><h2>Make it yours</h2><button class="light-btn mini-btn" data-action="addHabit">${I('plus')} Add habit</button></div><div class="card"><p class="brief-note" style="margin-bottom:17px">Add, rename or remove habits at any time. Your calendar keeps going indefinitely, and your month view always opens first.</p><div class="pill-row">${app.habits.map(h=>`<span class="tag gray" style="gap:8px"><span class="dot" style="background:${E(h.color||'#399575')}"></span>${E(h.name)}</span>`).join('')||'<span class="muted">No habits yet</span>'}</div></div></div>`}
function calendarLarge(days,anchor){return `<div class="calendar-grid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div class="week-label">${d}</div>`).join('')}${days.map(d=>{let date=iso(d),n=checkCount(date),isToday=date===today(),isSel=date===ui.selectedDate,outside=d.getMonth()!==anchor.getMonth()&&ui.calendarView==='month';return `<button class="cal-day ${isToday?'today':''} ${isSel?'selected':''} ${outside?'outside':''}" data-action="selectDay" data-date="${date}" aria-label="${E(formatDate(date))}: ${n} habits completed${rotaDay(date)?', '+E(rotaDay(date).entries.map(e=>rotaLabels[e.kind]||'Rota').join(' and ')):''}"><span class="cal-number">${d.getDate()}</span><span class="day-dots">${app.habits.slice(0,8).map(h=>`<b class="${dayChecks(date)[h.id]?'':'missed'}"></b>`).join('')}</span>${rotaBadge(date)}${n?`<span class="day-count">${n}/${app.habits.length}</span>`:'<span></span>'}</button>`}).join('')}</div>`}
function disciplineDayPanel(date){return `<section class="habit-day-panel"><div class="small-row"><div><span class="eyebrow" style="margin:0 0 6px">DAY DETAIL</span><h3 style="margin:0">${E(formatDate(date,{weekday:'long',day:'numeric',month:'long'}))}</h3></div><span class="tag">${checkCount(date)}/${app.habits.length} done</span></div><div class="divider"></div>${rotaDayDetail(date)}${app.habits.length?app.habits.map(h=>{let checked=!!dayChecks(date)[h.id];return `<div class="habit-row"><span class="round-icon" style="background:${E(h.color||'#24825e')}1c;color:${E(h.color||'#24825e')};height:34px;width:34px;border-radius:11px">${I('checkCircle')}</span><span class="habit-name">${E(h.name)}</span><button class="habit-toggle ${checked?'active':''}" data-action="toggleHabit" data-date="${date}" data-id="${E(h.id)}" aria-label="${checked?'Uncheck':'Check'} ${E(h.name)} for ${E(date)}" aria-pressed="${checked}">${I(checked?'check':'plus')}</button></div>`}).join(''):`<div class="empty-state"><h3>Add your first habit</h3><p>Your calendar is ready whenever you are.</p><button class="action-btn" data-action="addHabit">${I('plus')} Add habit</button></div>`}</section>`}
function miniMonth(d){const days=monthDays(d),name=new Intl.DateTimeFormat('en-GB',{month:'short',year:'numeric'}).format(d);return `<div class="mini-month"><h3>${E(name)}</h3><div class="mini-days">${days.map(day=>{const same=day.getMonth()===d.getMonth(),date=iso(day),n=checkCount(date),lv=app.habits.length?Math.ceil(n/app.habits.length*4):0;return same?`<button class="mini-day level${lv}" data-action="miniSelectDay" data-date="${date}" title="${E(formatDate(date))} · ${n}/${app.habits.length} habits" aria-label="${E(formatDate(date))}, ${n} completed"></button>`:'<span class="mini-day blank"></span>'}).join('')}</div></div>`}
function calendarOverview(view,anchor){const start=view==='year'?new Date(anchor.getFullYear(),0,1,12):startMonth(anchor),amount=view==='year'?12:6;return `<div class="heatmap-grid">${Array.from({length:amount},(_,i)=>miniMonth(shiftMonth(start,i))).join('')}</div>`}
// LIFE ADMIN: simple, calm case management. Stored locally, not synced to any external organisation.
const caseStatuses={action:'Action required',waiting:'Waiting for reply',scheduled:'Scheduled',resolved:'Resolved'};
const caseCategories=['Banking','Property','Utilities','Vehicle','Government','Insurance','Subscriptions','Work','Other'];
const caseTag=s=>s==='action'?'red':s==='waiting'?'amber':s==='scheduled'?'blue':'gray';
function adminView(state=ui){if(state.caseId){const c=app.cases.find(c=>c.id===state.caseId);if(c)return caseDetail(c);state.caseId=null}const todo=app.cases.filter(c=>c.status==='action').length,waiting=app.cases.filter(c=>c.status==='waiting').length,resolved=app.cases.filter(c=>c.status==='resolved').length;let items=app.cases.filter(c=>state.caseFilter==='active'?c.status!=='resolved':state.caseFilter==='all'?true:c.status===state.caseFilter).sort((a,b)=>{if(a.status==='resolved'&&b.status!=='resolved')return 1;if(b.status==='resolved'&&a.status!=='resolved')return -1;return String(a.due||'9999').localeCompare(String(b.due||'9999'))});return `<div class="page-intro"><div><span class="eyebrow">LIFE ADMIN</span><h1>Clear your mind.</h1><p>One reliable home for open cases, follow-ups and documents.</p></div>${cta('New case','newCase')}</div><div class="amp-order-block" data-amp-order="stats" data-order-label="Case totals"><div class="case-stats">${metric('TO ACT',String(todo),'Need attention','bell','rose')}${metric('WAITING',String(waiting),'With someone else','clock','cream')}${metric('RESOLVED',String(resolved),'Peace of mind','checkCircle')}</div></div><div class="amp-order-block" data-amp-order="cases" data-order-label="Your cases"><div class="section-top"><h2>Your cases</h2><span class="muted-label">${items.length} SHOWING</span></div><div class="case-filter-row">${[['active','Active'],['action','To do'],['waiting','Waiting'],['scheduled','Scheduled'],['resolved','Archive'],['all','All']].map(([key,label])=>`<button class="filter-chip ${state.caseFilter===key?'active':''}" data-action="caseFilter" data-value="${key}">${label}</button>`).join('')}</div><div class="item-list">${items.length?items.map(c=>caseCard(c)).join(''):`<div class="card empty-state"><div class="round-icon purple">${I('folder')}</div><h3>${state.caseFilter==='active'?'Everything is under control.':'No cases in this section'}</h3><p>New issues can be captured in seconds, then filed until they need you again.</p>${state.caseFilter==='active'?cta('Create a case','newCase'):''}</div>`}</div></div><div class="amp-order-block" data-amp-order="guide" data-order-label="How this helps"><div class="section-top"><h2>How this helps</h2></div><div class="card"><div class="home-line"><div><strong class="item-title">Action required</strong><div class="line-sub">Only the things you can act on now</div></div><span class="tag red">To do</span></div><div class="home-line"><div><strong class="item-title">Waiting room</strong><div class="line-sub">Set a follow-up date and get it off your mind</div></div><span class="tag amber">Waiting</span></div><div class="home-line"><div><strong class="item-title">Resolved archive</strong><div class="line-sub">Keep the complete history without clutter</div></div><span class="tag gray">Done</span></div></div></div>`}
function caseCard(c){const linked=property.properties.find(p=>p.id===c.propertyId),overdue=c.due&&c.due<today()&&c.status!=='resolved';return `<button class="item-card" style="width:100%;text-align:left" data-action="openCase" data-id="${E(c.id)}"><div class="small-row"><span class="tag ${caseTag(c.status)}">${E(caseStatuses[c.status]||'Open')}</span>${c.due?`<span class="tag ${overdue?'red':'gray'}">${overdue?'Overdue · ':''}${E(formatDate(c.due,{day:'numeric',month:'short'}))}</span>`:I('chevronR')}</div><div class="item-title" style="margin-top:12px">${E(c.title)}</div><div class="item-meta">${E(c.category||'Other')}${linked?' · '+E(linked.name):''}</div>${c.nextAction?`<p class="brief-note" style="margin:13px 0 0">${I('arrow')} ${E(c.nextAction)}</p>`:''}</button>`}
function caseDetail(c){const prop=property.properties.find(p=>p.id===c.propertyId),logs=Array.isArray(c.history)?[...c.history].reverse():[];return `<div class="case-detail"><div class="page-intro"><div><button class="text-btn" data-action="backCases">${I('chevronL')} All cases</button><span class="eyebrow">${E(c.category||'LIFE ADMIN')}</span><h1>${E(c.title)}</h1><div class="pill-row"><span class="tag ${caseTag(c.status)}">${E(caseStatuses[c.status]||'Active')}</span>${prop?`<button class="text-btn mini-btn" data-action="caseToProperty" data-id="${E(prop.id)}">${I('link')} ${E(prop.name)}</button>`:''}</div></div><button class="outline-btn" data-action="editCase" data-id="${E(c.id)}">${I('edit')} Edit case</button></div><div class="split-grid"><div><div class="card case-banner"><span class="muted-label">YOUR NEXT ACTION</span><h3>${E(c.nextAction||'No next action set')}</h3><p>${c.due?'Follow up: '+E(formatDate(c.due)):'Add a follow-up date whenever useful.'}</p><div class="action-area"><button class="light-btn mini-btn" data-action="editCase" data-id="${E(c.id)}">${I('edit')} Update</button>${c.due?`<button class="outline-btn mini-btn" data-action="exportIcs" data-id="${E(c.id)}">${I('calendar')} Add to calendar</button>`:''}</div></div><div class="section-top"><h2>Case timeline</h2><button class="light-btn mini-btn" data-action="addCaseUpdate" data-id="${E(c.id)}">${I('plus')} Add update</button></div><div class="card">${logs.length?logs.map((h,i)=>`<div class="timeline-entry"><div class="timeline-rail"><span class="timeline-dot">${I('note')}</span>${i<logs.length-1?'<span class="timeline-line"></span>':''}</div><div class="timeline-content"><strong>${E(h.title||'Update')}</strong><p>${E(h.body||'')}</p><small>${E(formatDate((h.date||'').slice(0,10)))}</small></div></div>`).join(''):`<div class="empty-state"><h3>No updates yet</h3><p>Add a note after a call, email or decision. You'll always know what happened.</p></div>`}</div></div><div><div class="card"><h3>Case information</h3><div class="home-line"><span class="brief-note">Status</span><strong>${E(caseStatuses[c.status]||'Open')}</strong></div><div class="home-line"><span class="brief-note">Organisation</span><strong>${E(c.organisation||'—')}</strong></div><div class="home-line"><span class="brief-note">Reference</span><strong style="overflow-wrap:anywhere">${E(c.reference||'—')}</strong></div><div class="home-line"><span class="brief-note">Due / follow-up</span><strong>${c.due?E(formatDate(c.due)):'—'}</strong></div><div class="home-line"><span class="brief-note">Property</span><strong>${E(prop?.name||'None linked')}</strong></div>${c.description?`<div class="divider"></div><h3>Background</h3><p class="brief-note">${E(c.description)}</p>`:''}<div class="action-area">${c.status!=='resolved'?`<button class="action-btn mini-btn" data-action="markCaseResolved" data-id="${E(c.id)}">${I('check')} Resolve</button>`:`<button class="light-btn mini-btn" data-action="reopenCase" data-id="${E(c.id)}">${I('rotate')} Reopen</button>`}<button class="danger-btn mini-btn" data-action="deleteCase" data-id="${E(c.id)}">${I('trash')} Delete</button></div></div><div class="card spacer-top"><div class="small-row"><h3 style="margin:0">Documents</h3><button class="light-btn mini-btn" data-action="attachDoc" data-id="${E(c.id)}">${I('paperclip')} Attach</button></div><p class="brief-note" style="margin:10px 0">Store small letters, screenshots and PDFs with this case on this device.</p><div id="attachmentList"><span class="muted">Loading attachments…</span></div><p class="insight-note" style="margin-top:12px">Files live in your browser's local storage and are included when you export an AMP backup.</p></div></div></div></div>`}
// GOALS: fully user-created journeys. Every checkpoint carries equal weight.

 // A goal pack is deliberately separate from a full backup: only new journeys are appended.
 function parseGoalPack(input){
  if(!input||input.format!=='amp-goals-v1'||!Array.isArray(input.goals)||!input.goals.length||input.goals.length>50)throw Error('Choose a valid AMP goal pack, not a full backup.');
  const ids=new Set(),names=new Set();
  const str=(v,max,required=false)=>{if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error('Invalid goal pack text.');return v.trim()};
  const ident=v=>{const id=str(v,100,true);if(!/^[a-zA-Z0-9_-]+$/.test(id)||ids.has(id))throw Error('Invalid or duplicate checkpoint ID.');ids.add(id);return id};
  const date=v=>{if(v==='')return '';if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!parseDate(v)||iso(parseDate(v))!==v)throw Error('Invalid goal pack date.');return v};
  return input.goals.map(g=>{
   if(!g||!Array.isArray(g.steps)||!g.steps.length||g.steps.length>100)throw Error('Invalid goal checkpoints.');
   const id=ident(g.id),name=str(g.name,100,true),key=name.toLowerCase();if(names.has(key))throw Error('Duplicate journey name.');names.add(key);
   return {id,name,description:str(g.description??'',1200),due:date(g.due??''),related:['none','property','discipline','admin'].includes(g.related)?g.related:'none',archived:false,createdAt:today(),steps:g.steps.map(s=>{if(!s||typeof s!=='object')throw Error('Invalid checkpoint.');return {id:ident(s.id),name:str(s.name,130,true),due:date(s.due??''),note:str(s.note??'',1200),done:false}})};
  });
 }
 function mergeNewJourneys(current,goals){
  if(!current||typeof current!=='object'||!Array.isArray(current.goals)||!Array.isArray(current.habits)||!Array.isArray(current.cases)||!current.checks||typeof current.checks!=='object'||Array.isArray(current.checks))throw Error('Existing AMP records could not be read.');
  const existingIds=new Set(current.goals.map(g=>g.id)),existingNames=new Set(current.goals.map(g=>String(g.name||'').trim().toLowerCase()));
  const additions=goals.filter(g=>!existingIds.has(g.id)&&!existingNames.has(g.name.trim().toLowerCase()));
  return {next:{...current,goals:[...current.goals,...additions]},additions};
 }
 async function importGoalJourneys(file){
  if(!file)return;if(profileBusy||ui.restoreBusy)return toast('Wait for the current backup operation to finish.');
  if(file.size>1024*1024)return toast('Goal pack is too large.');
  ui.restoreBusy=true;
  try{
   if(loadErrors.length)throw Error('Existing records could not be read. No changes were made.');
   const goals=parseGoalPack(JSON.parse(await file.text()));
   const raw=localStorage.getItem(AMP_KEY),current=raw===null?app:JSON.parse(raw);
   const {next,additions}=mergeNewJourneys(current,goals);
   if(!additions.length)return toast('These journeys are already present. Nothing changed.');
   if(!confirm('Add '+additions.length+' new goal journeys only?\n\n'+additions.map(g=>g.name).join('\n')+'\n\nExisting journeys, ticks and all other records will stay unchanged.'))return;
   if(localStorage.getItem(AMP_KEY)!==raw)throw Error('Saved records changed in another tab. Please try again.');
   localStorage.setItem(AMP_KEY,JSON.stringify(next));app=next;scheduleGoalPush();
   ui.goalId=null;ui.goalTab='journey';render();toast(additions.length+' journeys added. Existing records kept.');
  }catch(e){toast('Goal import stopped: '+e.message)}finally{ui.restoreBusy=false}
 }

function goalProgress(g){return percent((g.steps||[]).filter(s=>s.done).length,(g.steps||[]).length)}
function goalsView(state=ui){if(state.goalId){const g=app.goals.find(g=>g.id===state.goalId);if(g)return goalDetail(g);state.goalId=null}const goals=app.goals.filter(g=>state.goalTab==='archived'?g.archived:!g.archived);const active=app.goals.filter(g=>!g.archived),done=active.filter(g=>g.steps.length&&g.steps.every(s=>s.done)).length;return `<div class="page-intro"><div><span class="eyebrow">GOALS & CHECKPOINTS</span><h1>Your journey, your rules.</h1><p>Set the destination. Create the checkpoints. Feel the progress.</p></div><div class="pill-row"><button class="outline-btn" data-action="goalPushSettings">${I('bell')} Reminders</button><button class="outline-btn" data-action="importGoalJourneys">${I('upload')} Import goals</button>${cta('New goal','newGoal')}</div></div><div class="amp-order-block" data-amp-order="stats" data-order-label="Goal totals"><div class="metric-grid">${metric('ACTIVE GOALS',String(active.length),'Made by you','target')}${metric('COMPLETED',String(done),'Finished journeys','trophy','cream')}${metric('CHECKPOINTS DONE',String(active.reduce((n,g)=>n+g.steps.filter(s=>s.done).length,0)),'Across active goals','checkCircle','blue')}${metric('LEFT TO GO',String(active.reduce((n,g)=>n+g.steps.filter(s=>!s.done).length,0)),'Upcoming checkpoints','flag','purple')}</div></div><div class="amp-order-block" data-amp-order="journeys" data-order-label="My journeys"><div class="section-top"><h2>My journeys</h2><div class="segmented"><button data-action="goalTab" data-value="journey" class="${state.goalTab==='journey'?'selected':''}">Active</button><button data-action="goalTab" data-value="archived" class="${state.goalTab==='archived'?'selected':''}">Archive</button></div></div>${goals.length?`<div class="goal-grid">${goals.map(g=>`<button class="goal-card" data-action="openGoal" data-id="${E(g.id)}"><div class="small-row"><span class="round-icon ${g.related==='property'?'cream':g.related==='discipline'?'blue':g.related==='admin'?'purple':''}">${I(g.related==='property'?'building':g.related==='discipline'?'calendarCheck':g.related==='admin'?'folder':'target')}</span>${I('upRight')}</div><h3>${E(g.name)}</h3><div class="small-row"><small>${g.steps.filter(s=>s.done).length} of ${g.steps.length} checkpoints</small><strong style="font-size:16px">${goalProgress(g)}%</strong></div><div class="bar spacer-top"><div class="bar-fill" style="width:${goalProgress(g)}%"></div></div>${g.due?`<p class="item-meta" style="margin:13px 0 0">Target ${E(formatDate(g.due))}</p>`:''}</button>`).join('')}</div>`:`<div class="card empty-state"><div class="round-icon rose">${I('target')}</div><h3>${state.goalTab==='archived'?'No archived journeys':'An empty canvas, just for you.'}</h3><p>${state.goalTab==='archived'?'Finished and archived goals will live here.':'No suggested goals or rules. Create anything you want to work toward and break it into steps.'}</p>${state.goalTab==='archived'?'':cta('Create your first goal','newGoal')}</div>`}</div><div class="amp-order-block" data-amp-order="guide" data-order-label="How it works"><div class="section-top"><h2>How it works</h2></div><div class="card"><div class="home-line"><div><strong>01. Create a goal</strong><div class="line-sub">Give your journey a name</div></div>${I('target')}</div><div class="home-line"><div><strong>02. Place your checkpoints</strong><div class="line-sub">Add as many milestones as you need, in your own order</div></div>${I('flag')}</div><div class="home-line"><div><strong>03. Complete each step</strong><div class="line-sub">Your progress bar animates automatically to 100%</div></div>${I('sparkle')}</div></div></div>`}
function goalDetail(g){const p=goalProgress(g),complete=g.steps.filter(s=>s.done).length;return `<div><button class="text-btn" data-action="backGoals">${I('chevronL')} All journeys</button><div class="goal-detail-header"><span class="eyebrow" style="color:#bfe6cd">YOUR PERSONAL JOURNEY</span><div class="small-row" style="align-items:flex-start"><div><h1 style="font-size:clamp(27px,4vw,43px);margin:3px 0 12px">${E(g.name)}</h1><p style="margin:0">${E(g.description||'One checkpoint at a time.')}</p></div>${I(p===100?'trophy':'target')}</div><div class="small-row" style="margin-top:28px;align-items:end"><div><div class="goal-percentage" aria-label="${p} percent complete">${p}%</div><span style="font-size:12px;color:#c3e4d2">${complete} of ${g.steps.length} checkpoints completed</span></div>${g.due?`<span class="tag gray">Target: ${E(formatDate(g.due))}</span>`:''}</div><div class="bar large" style="margin-top:15px"><div class="bar-fill" style="width:${p}%"></div></div>${p===100&&g.steps.length?`<div class="finished-banner">${I('trophy')} You completed this journey. Beautiful work.</div>`:''}</div><div class="section-top"><div><h2>Your checkpoints</h2><p class="brief-note" style="margin:6px 0 0">Tap a circle or step to mark it done. Each step is worth ${g.steps.length?Math.round(100/g.steps.length*10)/10:0}%.</p></div><button class="light-btn mini-btn" data-action="newStep" data-id="${E(g.id)}">${I('plus')} Add step</button></div><div class="card">${g.steps.length?`<div class="checkpoint-list">${g.steps.map((s,i)=>`<div class="checkpoint"><div class="checkpoint-rail"><button class="checkpoint-node ${s.done?'done':''}" data-action="toggleStep" data-id="${E(g.id)}" data-step="${E(s.id)}" aria-label="${s.done?'Undo':'Complete'} checkpoint ${E(s.name)}" aria-pressed="${!!s.done}">${s.done?I('check'):i+1}</button>${i<g.steps.length-1?`<span class="checkpoint-track ${s.done?'done':''}"></span>`:''}</div><div class="checkpoint-content"><button class="checkpoint-main ${s.done?'done':''}" data-action="toggleStep" data-id="${E(g.id)}" data-step="${E(s.id)}"><strong>${E(s.name)}</strong><small>${s.done?'Completed':s.due?'Target '+E(formatDate(s.due)):'Tap to complete'}${s.note?' · '+E(s.note):''}</small></button><div class="checkpoint-actions"><button data-action="moveStep" data-id="${E(g.id)}" data-step="${E(s.id)}" data-dir="-1" ${i===0?'disabled':''} aria-label="Move up">${I('moveUp')}</button><button data-action="moveStep" data-id="${E(g.id)}" data-step="${E(s.id)}" data-dir="1" ${i===g.steps.length-1?'disabled':''} aria-label="Move down">${I('moveDown')}</button><button data-action="editStep" data-id="${E(g.id)}" data-step="${E(s.id)}" aria-label="Edit checkpoint">${I('edit')}</button><button data-action="deleteStep" data-id="${E(g.id)}" data-step="${E(s.id)}" aria-label="Delete checkpoint">${I('trash')}</button></div></div></div>`).join('')}</div>`:`<div class="empty-state"><div class="round-icon rose">${I('flag')}</div><h3>Build your journey</h3><p>Add the first step. More checkpoints can always be added, moved, renamed or removed.</p><button class="action-btn" data-action="newStep" data-id="${E(g.id)}">${I('plus')} Add first checkpoint</button></div>`}</div><div class="section-top"><h2>Journey settings</h2></div><div class="card"><div class="action-area"><button class="outline-btn mini-btn" data-action="editGoal" data-id="${E(g.id)}">${I('edit')} Edit goal</button>${g.related&&g.related!=='none'?`<button class="light-btn mini-btn" data-page="${E(g.related)}">${I('link')} Open ${E(pageNames[g.related]||'related app')}</button>`:''}<button class="outline-btn mini-btn" data-action="archiveGoal" data-id="${E(g.id)}">${I('archive')} ${g.archived?'Restore':'Archive'}</button><button class="danger-btn mini-btn" data-action="deleteGoal" data-id="${E(g.id)}">${I('trash')} Delete</button></div><p class="insight-note">Progress is simply completed checkpoints ÷ total checkpoints. Adding or removing checkpoints recalculates it automatically.</p></div></div>`}
// FORMS AND INTERACTIONS
const field=(label,name,type='text',val='',opts='')=>`<label class="form-field">${E(label)}<input name="${name}" type="${type}" value="${E(val??'')}" ${opts}></label>`;
const area=(label,name,val='')=>`<label class="form-field wide">${E(label)}<textarea name="${name}" maxlength="1200">${E(val||'')}</textarea></label>`;
const choose=(label,name,items,val='')=>`<label class="form-field">${E(label)}<select name="${name}">${items.map(it=>{let [value,text]=Array.isArray(it)?it:[it,it];return `<option value="${E(value)}" ${String(value)===String(val)?'selected':''}>${E(text)}</option>`}).join('')}</select></label>`;

 function scheduleGoalPush(force=false){if(!loadErrors.length&&window.AMPGoalPush)AMPGoalPush.sync(()=>app,force)}
 function goalPushSettings(){
  modalForm('goalPushSettings');
  if(!AMPGoalPush.status().enabled&&AMPGoalPush.status().supported)AMPGoalPush.prepare().then(()=>{if(ui.modal?.kind==='goalPushSettings')modalForm('goalPushSettings')}).catch(e=>{const el=$('#ampPushStatus');if(el)el.textContent=e.message});
 }
 function goalPushOperation(fn,success){
  Promise.resolve().then(fn).then(()=>{toast(success);if(ui.modal?.kind==='goalPushSettings')modalForm('goalPushSettings')}).catch(e=>toast(e.message||'Notification request failed.'));
 }

function modalForm(kind,payload={}){let title='',body='',submit='Save',form=true;const g=app.goals.find(g=>g.id===payload.id),c=app.cases.find(c=>c.id===payload.id),p=property.properties.find(p=>p.id===payload.id);const step=g?.steps.find(s=>s.id===payload.step);switch(kind){
case 'plannerTask':{const task=plannerTasks().find(t=>t.id===payload.id);if(!plannerListValid(app)||(payload.id&&!task))return;title=task?'Edit task':'Add a task';body=`<div class="form-grid planner-task-form"><div class="form-field wide">${field('Task','taskTitle','text',task?.title||'','required maxlength="120" autocomplete="off"')}</div>${field('Date','taskDate','date',task?.date||plannerDay(),'required')}${field('Time','taskTime','time',task?.time||'','required')}${field('Duration in minutes (optional)','taskDuration','number',task?.duration||'','min="0" max="1440" step="1"')}${task?`<div class="form-field"><button class="danger-btn" type="button" data-action="deletePlannerTask" data-id="${E(task.id)}">${I('trash')} Remove task</button></div>`:''}</div>`;submit=task?'Save changes':'Add task';break;}
case 'profile':{const raw=AMPProfile.getRaw();loadProfile(raw);loadAchievements();ui.profileExpectedRaw=raw;}title='Your profile';body=`<div class="profile-editor">${avatarMarkup('profile-avatar-editor')}<div><p class="brief-note">A little more you. Your photo stays on this device and is included when you export a backup. Photos save immediately; use Save profile for your name and status.</p><div class="pill-row"><button class="outline-btn mini-btn" type="button" data-action="chooseAvatar">${profile.avatarPhotoId?'Change photo':'Add your photo'}</button>${profile.avatarPhotoId?'<button class="outline-btn mini-btn" type="button" data-action="removeAvatar">Remove photo</button>':''}</div></div></div><div class="profile-fields">${field('Your name (optional)','displayName','text',profile.displayName,'maxlength="60" autocomplete="nickname"')}${field('Status (optional)','status','text',profile.status||'','maxlength="160" placeholder="What’s on your mind?"')}</div>${profileError?'<p class="private-caution">Your existing profile could not be read. It has been retained; editing is stopped to protect it.</p>':''}${profileBadgesView()}`;submit='Save profile';break;
case 'badgePoints':{loadAchievements();const habit=app.habits.find(h=>String(h.id)===String(payload.id)),badge=achievements.badges.find(b=>String(b.habitId)===String(payload.id));if(!habit&&!badge)return;title='Badge points';body=`<p class="brief-note">Choose points for <strong>${E(habit?.name||badge.habitName)}</strong>. A new badge unlocks after each seven-day consistency block. Changing this value recalculates past weekly and monthly reviews too.</p>${field('Points per badge','points','number',AMPAchievements.pointValue(achievements,payload.id),'required min="0" max="1000" step="1"')}`;submit='Save points';break;}
case 'goal':title=g?'Edit your goal':'Create a goal';body=`<div class="form-grid"><div class="form-field wide">${field('Goal name','name','text',g?.name||'','required maxlength="100"')}</div>${area('Description (optional)','description',g?.description)}${field('Target date (optional)','due','date',g?.due||'')}${choose('Connected AMP app (optional)','related',[['none','None'],['property','Property'],['discipline','Discipline'],['admin','Life Admin']],g?.related||'none')}${choose('Checkpoint celebration','animation',checkpointAnimationOptions,g?.animation||'auto')}</div>`;submit=g?'Save changes':'Create journey';break;
case 'step':title=step?'Edit checkpoint':'New checkpoint';body=`<div class="form-grid"><div class="form-field wide">${field('Checkpoint name','name','text',step?.name||'','required maxlength="130"')}</div>${field('Target date (optional)','due','date',step?.due||'')}<div></div>${area('Short note (optional)','note',step?.note)}${choose('Celebration animation','animation',checkpointStepAnimationOptions,step?.animation||'inherit')}</div>`;submit=step?'Save checkpoint':'Add checkpoint';break;
case 'rotaPreview':{const rows=payload.batch?.days||[];title='Import work rota';form=false;body=`<p class="brief-note">${rows.length} dates · ${E(formatDate(rows[0]?.date))} to ${E(formatDate(rows.at(-1)?.date))}. This updates only the work rota for these dates. Habits and other entries are unchanged. The rota stays on this device; it does not sync live.</p><div class="form-actions"><button type="button" class="outline-btn" data-action="closeModal">Cancel</button><button type="button" class="action-btn" data-action="applyWorkRota">Add to calendar</button></div>`;break}
case 'habit':{const h=app.habits.find(h=>h.id===payload.id);title=h?'Edit habit':'Add habit';body=`<div class="form-grid"><div class="form-field wide">${field('Habit name','name','text',h?.name||'','required maxlength="60"')}</div>${choose('Accent colour','color',[['#32835f','Evergreen'],['#6d9bd8','Sky blue'],['#ad8bd0','Lavender'],['#d4a667','Sunshine'],['#d4838c','Rose']],h?.color||'#32835f')}</div>`;submit=h?'Save habit':'Add habit';break}
case 'habits':title='Manage your habits';form=false;body=`<p class="brief-note">Choose only the habits that matter to you. Renaming or removing a habit is entirely up to you.</p><div class="item-list">${app.habits.map(h=>`<div class="item-card small-row"><div class="text-icon"><span class="dot" style="background:${E(h.color||'#32835f')}"></span><strong>${E(h.name)}</strong></div><div class="pill-row"><button class="icon-btn mini-btn" data-action="editHabit" data-id="${E(h.id)}" aria-label="Edit ${E(h.name)}">${I('edit')}</button><button class="icon-btn mini-btn" data-action="deleteHabit" data-id="${E(h.id)}" aria-label="Delete ${E(h.name)}">${I('trash')}</button></div></div>`).join('')}</div><div class="action-area"><button class="action-btn" data-action="addHabit">${I('plus')} Add habit</button></div>`;break;
case 'property':title=p?'Edit property':'New property';body=`<div class="form-grid"><div class="form-field wide">${field('Property nickname','name','text',p?.name||'','required maxlength="70"')}</div>${field('Estimated value (£)','value','number',p?.value??'','required min="0" step="0.01"')}${field('Outstanding mortgage (£)','mortgage','number',p?.mortgage??'','required min="0" step="0.01"')}${field('Monthly rent (£)','rent','number',p?.rent??'','required min="0" step="0.01"')}${field('Monthly mortgage payment (£)','payment','number',p?.payment??'','required min="0" step="0.01"')}</div>`;submit=p?'Save property':'Add property';break;
case 'wealthRoad':{
 title='Road to £1 Million';
 const view=wealthSnapshot();
 if(!view){form=false;body='<p class="private-caution">The goal is paused because the saved figures could not be read. No entries have been changed.</p>';break;}
 const row=(key,value)=>`<div class="home-line"><span class="brief-note">${key}</span><strong>${E(money(value))}</strong></div>`;
 body=`<div class="card wealth-breakdown">${row('Property equity',view.propertyEquity)}${row('Savings kept from employment',view.paySavings??0)}${row('Tracked net worth',view.worth)}${row('Left to £1 million',view.left)}</div>
 <p class="brief-note">Property equity uses the values and mortgage balances in AMP, including projections where enabled. This tracker doesn’t include other assets or debts. Don’t count money already put into the properties again as savings.</p>
 <div class="form-grid"><div class="form-field wide">${field('Annual gross employment income (£)','annualSalary','number',view.annualSalary??'','min="0" max="1000000000" step="0.01" inputmode="decimal"')}<small class="brief-note">Income is shown here but not added to net worth.</small></div>
 <div class="form-field wide">${field('Savings from employment you still hold (£)','paySavings','number',view.paySavings??'','min="0" max="1000000000" step="0.01" inputmode="decimal"')}<small class="brief-note">Enter the current amount, not your monthly wage or the amount you plan to save.</small></div></div>`;
 submit='Save';break;
}
case 'model':{title='Mortgage & valuation settings';let m=p?.model||{};body=`<p class="brief-note">Optional inputs. These projections are mathematical estimates, not live lender or valuation data.</p>${validValuationReference(p?.valuationReference)?`<div class="info-pop"><strong>${E(p.valuationReference.label)}: ${money(p.valuationReference.value)} · ${E(formatDate(p.valuationReference.date))}</strong><p>Use this dated reference if you want it as the basis of a projection. Your saved figures change only if you save the form.</p><button class="outline-btn" type="button" data-action="useValuationReference">Use as valuation baseline</button></div>`:''}<div class="form-grid">${field('Mortgage balance on reference date (£)','baseBalance','number',m.baseBalance??'','min="0" step="0.01"')}${field('Balance reference date','baseDate','date',m.baseDate||'')}${field('Annual interest rate (%)','rate','number',m.rate??'','min="0" max="100" step="0.001"')}${field('Regular monthly repayment (£)','monthlyPayment','number',m.monthlyPayment??p?.payment??'','min="0" step="0.01"')}${field('Monthly overpayment (£)','overpayment','number',m.overpayment??'','min="0" step="0.01"')}${field('Fixed-rate expiry','fixedEnd','date',m.fixedEnd||'')}${field('Property value baseline (£)','baseValue','number',m.baseValue??'','min="0" step="0.01"')}${field('Valuation baseline date','valueDate','date',m.valueDate||'')}${field('Assumed annual growth (%)','growth','number',m.growth??'','min="-50" max="50" step="0.1"')}${choose('Property type','propertyType',[['','Not specified'],['detached','Detached'],['semi-detached','Semi-detached'],['terraced','Terraced'],['flat','Flat / maisonette']],m.propertyType||'')}</div>`;submit='Save projections';break}
case 'transaction':title='Add transaction';body=`<div class="form-grid">${choose('Property','propertyId',property.properties.map(p=>[p.id,p.name]),payload.id||property.properties[0]?.id||'')}${choose('Type','type',[['income','Income'],['expense','Expense']])}${choose('Category','category',['Rent received','Maintenance','Insurance','Council tax','Service charges','Utilities','Other'])}${field('Amount (£)','amount','number','','required min="0.01" step="0.01"')}${field('Date','date','date',today(),'required')}${field('Note','note','text','','maxlength="120"')}</div>`;submit='Add transaction';break;
case 'case':{title=c?'Edit case':'Create an admin case';let options=[['','None'],...property.properties.map(p=>[p.id,p.name])];body=`<div class="form-grid"><div class="form-field wide">${field('Case title','title','text',c?.title||'','required maxlength="100"')}</div>${choose('Category','category',caseCategories,c?.category||'Other')}${choose('Status','status',Object.entries(caseStatuses),c?.status||'action')}${field('Organisation / contact','organisation','text',c?.organisation||'','maxlength="100"')}${field('Reference (optional)','reference','text',c?.reference||'','maxlength="100"')}${field('Next action','nextAction','text',c?.nextAction||'','maxlength="170"')}${field('Follow-up / deadline','due','date',c?.due||'')}${choose('Related property','propertyId',options,c?.propertyId||payload.propertyId||'')}${area('Background (optional)','description',c?.description)}</div>`;submit=c?'Save case':'Create case';break}
case 'update':title='Add case update';body=`<div class="form-grid"><div class="form-field wide">${field('Update title','title','text','','required maxlength="100"')}</div>${area('What happened?','body','')}${field('Date','date','date',today(),'required')}</div>`;submit='Save update';break;
case 'calendarSync':{
 const config=calendarConfig();
 title='Apple Calendar sync';
 if(config){
  form=false;
  body=`<p>AMP updates the hosted calendar when you save changes in this browser. Apple Calendar picks them up on its refresh schedule.</p><p>Keep the subscription link private. Use one AMP browser as the sync source.</p><div class="action-area"><a class="outline-btn" href="${E(config.feed.replace('https:','webcal:'))}">Subscribe in Apple Calendar</a><button class="outline-btn" data-action="syncCalendarNow">Sync now</button><button class="outline-btn" data-action="disconnectCalendar">Disconnect calendar</button></div>`;
 }else{
  body=`<p>Choose which entries to send to your hosted calendar. The other AMP records stay in this browser.</p><div class="form-grid"><div class="form-field wide">${field('Private subscription URL','calendarFeed','url','','required autocomplete="off"')}</div><div class="form-field wide">${field('Calendar write key','calendarWriteToken','password','','required autocomplete="off"')}</div>${Object.entries(calendarTypes).map(([key,label])=>`<label><input type="checkbox" name="${key}"> ${E(label)}</label>`).join('')}</div><p>Anyone with the subscription URL can read the selected entries. Keep it private.</p>`;
  submit='Connect calendar';
 }
 break;
}
case 'goalPushSettings':{title='Goal reminders';form=false;const p=AMPGoalPush.status();body=`<p class="brief-note">Receive native iPhone notifications at 8am UK time, 7, 3, 2 and 1 days before an unfinished checkpoint and on its due date. New and changed dates sync automatically online.</p><p class="private-caution">Only reminder dates and counts are shared with your private notification service after enabling. Your titles, notes and other records remain on this device.</p><p id="ampPushStatus" class="brief-note">${E(p.error||(!p.configured?'The notification service has not been activated yet.':!p.supported?'Open AMP using its iPhone Home Screen icon.':p.enabled?'Enabled · Last synced: '+(p.lastSynced?new Date(p.lastSynced).toLocaleString('en-GB'):'Not yet'):p.ready?'Ready to enable':'Connecting to reminder service…'))}</p>${p.enabled?`<div class="action-area"><button type="button" class="action-btn" data-action="goalPushTest">Send test notification</button><button type="button" class="outline-btn" data-action="goalPushSync">Sync now</button><button type="button" class="outline-btn" data-action="goalPushDisable">Disable notifications</button></div>`:p.ready?`<label class="form-field">Private pairing key<input id="ampPushPairing" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Enter once"></label><button type="button" class="action-btn" data-action="goalPushEnable">Enable notifications</button>`:''}`;break;}
case 'backup':title='Backup & privacy';form=false;body=`<div class="private-caution">${I('lock')} AMP records stay in this browser on this device. Optional calendar sync sends only the selected calendar entries. Browser storage is not encrypted. Anyone who has access to this unlocked browser profile may be able to read it.</div><div class="action-area"><button class="outline-btn" data-action="calendarSync">${I('calendar')} Apple Calendar sync</button><button class="action-btn" data-action="exportAll">${I('download')} Export everything</button><button class="outline-btn" data-action="importMissing">${I('upload')} Add missing details</button><button class="outline-btn" data-action="importAll">${I('upload')} Replace everything from backup</button></div><p class="brief-note">Export includes your saved properties, transactions, habits, cases, goals, planner tasks, locally attached documents, tax settings, profile, photos and earned badges. Store the JSON file securely. New backups require this updated app to restore. Add missing details fills empty mortgage and tax fields while keeping newer activity. Replace everything is a full restore that replaces all current AMP data; check the backup before proceeding.</p><div class="action-area"><button class="outline-btn" data-action="exportRecovery">${I('download')} Download pre-restore recovery</button></div><p class="brief-note">Restore validates the backup and keeps a full recovery copy before replacing anything. If there is not enough storage for recovery, it stops. Download and verify an export before any app update.</p><div class="divider"></div><h3>Soundtrack</h3><p class="brief-note" data-audio-selection role="status">Current: Locked In</p><div class="action-area"><button class="outline-btn" type="button" data-audio-import>Choose audio file</button><button class="outline-btn" type="button" data-audio-reset disabled>Restore Locked In</button></div><p class="brief-note">MP3, M4A or WAV, up to 12 MB and 4 minutes. Your file stays on this device and is not included in AMP backups.</p><div class="divider"></div><button class="danger-btn" data-action="eraseAll">${I('trash')} Erase all AMP data on this device</button>`;break;
default:return}
ui.modal={kind,...payload};$('#modalContent').innerHTML=`<div class="modal-inside"><div class="modal-head"><h2>${E(title)}</h2><button class="modal-close" data-action="closeModal" aria-label="Close">${I('close')}</button></div>${form?`<form id="modalForm" data-form="${E(kind)}">${body}<div class="form-actions"><button class="outline-btn" type="button" data-action="closeModal">Cancel</button><button class="action-btn" type="submit">${I('check')} ${E(submit)}</button></div></form>`:body}</div>`;const m=$('#modal');if(!m.open)m.showModal();if(kind==='profile'){setPhotoBusy(profileBusy);if(profileError)for(const button of $$('#modalForm button:not([data-action="closeModal"])'))button.disabled=true;renderPhotos()}}
function closeModal(){const m=$('#modal');if(m.open)m.close();ui.modal=null}
function handleSubmit(event){if(ui.restoreBusy){event.preventDefault();toast('Wait for the current backup operation to finish.');return}if(handleReviewSubmit(event))return;if(handleTaxSubmit(event))return;if(event.target.id!=='modalForm')return;event.preventDefault();const f=event.target,data=Object.fromEntries(new FormData(f).entries()),kind=ui.modal?.kind,id=ui.modal?.id;let message='Saved';if(kind==='profile'){saveProfileDetails(f);return}if(kind==='badgePoints'){saveBadgePoints(f,id);return}if(kind==='plannerTask'){plannerSubmit(data,id);return}if(kind==='wealthRoad'){submitWealthRoad(data);return}if(kind==='calendarSync'){setupCalendar(data);return}switch(kind){
case 'goal':{const target=app.goals.find(g=>g.id===id);if(!data.name.trim())return;if(target){Object.assign(target,{name:data.name.trim().slice(0,100),description:data.description.slice(0,1200),due:data.due,related:data.related});setCheckpointAnimation(target,data.animation);message='Goal updated'}else{const g={id:uid(),name:data.name.trim().slice(0,100),description:data.description.slice(0,1200),due:data.due,related:data.related,archived:false,steps:[],createdAt:today()};setCheckpointAnimation(g,data.animation);app.goals.push(g);ui.goalId=g.id;message='Journey created'}break}
case 'step':{const g=app.goals.find(g=>g.id===id);if(!g||!data.name.trim())return;const s=g.steps.find(s=>s.id===ui.modal.step);if(s){Object.assign(s,{name:data.name.trim().slice(0,130),due:data.due,note:data.note.slice(0,1200)});setCheckpointAnimation(s,data.animation,true);message='Checkpoint updated'}else{const checkpoint={id:uid(),name:data.name.trim().slice(0,130),due:data.due,note:data.note.slice(0,1200),done:false};setCheckpointAnimation(checkpoint,data.animation,true);g.steps.push(checkpoint);message='Checkpoint added'}break}
case 'habit':{if(!data.name.trim())return;const h=app.habits.find(h=>h.id===id);if(h){h.name=data.name.trim().slice(0,60);h.color=data.color}else app.habits.push({id:uid(),name:data.name.trim().slice(0,60),color:data.color});message='Habit saved';break}
case 'property':{if(!data.name.trim())return;const obj={name:data.name.trim().slice(0,70),value:num(data.value),mortgage:num(data.mortgage),rent:num(data.rent),payment:num(data.payment)};const p=property.properties.find(p=>p.id===id);if(p)Object.assign(p,obj);else property.properties.push({id:uid(),...obj});message='Property saved';break}
case 'model':{const p=property.properties.find(p=>p.id===id);if(!p)return;p.model={...p.model,...data,rateNeedsConfirmation:false};message='Projection settings saved';break}
case 'transaction':{if(!property.properties.some(p=>p.id===data.propertyId))return toast('Add a property first');property.transactions.push({id:uid(),propertyId:data.propertyId,type:data.type,category:data.category,amount:num(data.amount),date:data.date,note:(data.note||'').slice(0,120)});message='Transaction added';break}
case 'case':{if(!data.title.trim())return;const obj={title:data.title.trim().slice(0,100),category:data.category,status:data.status,organisation:data.organisation.slice(0,100),reference:data.reference.slice(0,100),nextAction:data.nextAction.slice(0,170),due:data.due,propertyId:data.propertyId,description:data.description.slice(0,1200)};const c=app.cases.find(c=>c.id===id);if(c){const prev=c.status;Object.assign(c,obj);if(prev!==c.status){c.history??=[];c.history.push({date:today(),title:'Status changed',body:caseStatuses[c.status]})}message='Case updated'}else{const c={id:uid(),...obj,history:[{date:today(),title:'Case created',body:'New case opened'}]};app.cases.push(c);ui.caseId=c.id;ui.page='admin';message='Case created'}break}
case 'update':{const c=app.cases.find(c=>c.id===id);if(!c)return;c.history??=[];c.history.push({date:data.date||today(),title:data.title.trim().slice(0,100),body:data.body.slice(0,1200)});message='Update recorded';break}
default:return}
if(save()){closeModal();render();toast(message)}}
function mutateAndRender(msg){const saved=save();if(saved)reconcileAchievements({celebrate:true});render();if(msg&&saved)toast(msg);return saved}
function openFlight(trigger){
 if(document.getElementById('ampFlightDialog'))return;
 const dialog=document.createElement('dialog');
 dialog.id='ampFlightDialog';dialog.className='amp-flight-dialog';dialog.setAttribute('aria-label','AMP Flight');
 const header=document.createElement('div');header.className='amp-flight-bar';
 const label=document.createElement('strong');label.textContent='AMP Flight';
 const close=document.createElement('button');
 close.type='button';close.className='outline-btn amp-flight-close';close.textContent='Close';close.setAttribute('aria-label','Close game');
 const frame=document.createElement('iframe');
 frame.className='amp-flight-frame';frame.title='Play AMP Flight';frame.src='./flight.html?v=1';
 header.append(label,close);dialog.append(header,frame);document.body.append(dialog);
 let restored=false;
 function cleanup(){if(restored)return;restored=true;dialog.remove();document.documentElement.classList.remove('amp-flight-open');if(trigger?.isConnected)trigger.focus({preventScroll:true});}
 dialog.addEventListener('close',cleanup,{once:true});
 close.addEventListener('click',()=>dialog.close());
 try{dialog.showModal();document.documentElement.classList.add('amp-flight-open');close.focus({preventScroll:true});}
 catch{cleanup();toast('AMP Flight couldn’t open. Try reopening AMP.');}
}

 // A single calm, full-screen celebration for a newly completed checkpoint.
 let checkpointCelebrationCleanup=null;
 const checkpointAnimationOptions=[['auto','Automatic (match goal)'],['health','Health · heartbeat'],['physique','Physique · scale'],['revenue','Revenue · match stage'],['validate','Revenue · validation target'],['build','Revenue · build'],['launch','Revenue · launch'],['earn','Revenue · rising chart'],['creative','Creative · film'],['romantic','Connection · hearts'],['language','Language · speech'],['generic','Universal · completed tick'],['trophy','Universal · trophy reveal'],['summit','Universal · mountain summit'],['target','Universal · bullseye'],['bolt','Universal · lightning'],['shield','Universal · shield'],['flag','Universal · finish flag'],['book','Universal · knowledge'],['spark','Universal · starburst'],['off','No celebration']];
 const checkpointStepAnimationOptions=[['inherit','Inherit goal animation'],...checkpointAnimationOptions];
 function setCheckpointAnimation(record,value,step=false){
  if((step&&value==='inherit')||(!step&&value==='auto')||!checkpointAnimationOptions.some(x=>x[0]===value)){delete record.animation;return;}
  record.animation=value;
 }
 function checkpointTheme(goal,step){
  const name=String(goal?.name||'').toLowerCase(),milestone=String(step?.name||'').toLowerCase();const selected=step?.animation&&step.animation!=='inherit'?step.animation:goal?.animation||'auto';const auto=selected==='auto'||!checkpointAnimationOptions.some(x=>x[0]===selected);if(selected==='off')return null;
  const path=d=>'<path pathLength="1" d="'+d+'"/>';
  const circle=(cx,cy,r)=>'<circle pathLength="1" cx="'+cx+'" cy="'+cy+'" r="'+r+'"/>';
  if(selected==='health'||(auto&&/health|wellness|medical/.test(name)))return {label:'Health progress',colour:'#9ce6c3',svg:path('M4 52h24l12-24 14 48 12-24h30')};
  if(selected==='physique'||(auto&&/physique|fitness|weight|strength|gym/.test(name)))return {label:'Physical progress',colour:'#d5f88c',svg:path('M15 66a35 35 0 0 1 70 0v9H15z')+path('M50 65l17-24M26 59l5 2M39 38l2 6M61 38l-2 6M74 59l-5 2')+circle(50,65,3)};
  if(['revenue','validate','build','launch','earn'].includes(selected)||(auto&&/revenue|business|money|finance|income|sales/.test(name))){
   if(selected==='validate'||((auto||selected==='revenue')&&/validat|research|test/.test(milestone)))return {label:'Idea validated',colour:'#d6ee86',svg:circle(50,50,31)+circle(50,50,20)+circle(50,50,8)+path('M60 40l24-24')};
   if(selected==='build'||((auto||selected==='revenue')&&/build|prototyp/.test(milestone)))return {label:'Built and ready',colour:'#d6ee86',svg:path('M22 35l28-15 28 15v32L50 83 22 67zM22 35l28 16 28-16M50 51v32')};
   if(selected==='launch'||((auto||selected==='revenue')&&/launch|publish|offer/.test(milestone)))return {label:'Launch achieved',colour:'#d6ee86',svg:path('M30 70L72 28M43 28h29v29M27 45v28h28')};
   return {label:'Revenue milestone',colour:'#d6ee86',svg:path('M18 20v60h64M23 68l19-20 15 8 24-27M66 29h15v15')};
  }
  if(selected==='creative'||(auto&&/creativ|video|content|film/.test(name)))return {label:'Creative milestone',colour:'#b3c9ff',svg:path('M19 24h62v52H19zM19 35h62M30 24l10 11M50 24l10 11M45 44l18 10-18 10z')};
  if(selected==='romantic'||(auto&&/romantic|relation|dating|date|connection/.test(name)))return {label:'Connection milestone',colour:'#f0a9c6',svg:path('M12 41c0-11 15-15 23-3 8-12 23-8 23 3 0 12-23 28-23 28S12 53 12 41z')+path('M50 41c0-11 15-15 23-3 8-12 23-8 23 3 0 12-23 28-23 28s-23-16-23-28z')};
  if(selected==='language'||(auto&&/mandarin|language|chinese|speaking|learn/.test(name))){return {label:/speaking|assess|conversation/.test(milestone)?'Speaking progress':'Learning progress',colour:'#f4d39b',svg:path('M13 20h62v40H43L27 73V60H13zM45 70h14l14 10V68h13V40H83')+path('M24 35h31M24 45h21')}}
  if(selected==='trophy')return {label:'Achievement unlocked',colour:'#f0d58e',motion:'rise',svg:path('M31 18h38v20c0 18-8 29-19 29S31 56 31 38zM31 28H16v7c0 16 12 20 19 20M69 28h15v7c0 16-12 20-19 20M50 67v14M33 83h34')};
  if(selected==='summit')return {label:'Milestone conquered',colour:'#a6e2d4',motion:'rise',svg:path('M10 77l28-39 13 17 10-14 29 36H10zM38 38l-9 13 9-4 9 4M61 41l-8 11 8-3 8 5M38 38V16l18 6-18 5')};
  if(selected==='target')return {label:'Target hit',colour:'#d5f88c',motion:'orbit',svg:circle(50,50,34)+circle(50,50,22)+circle(50,50,9)+path('M51 49l31-31M69 18h13v13')};
  if(selected==='bolt')return {label:'Momentum gained',colour:'#d6f49a',motion:'sweep',svg:path('M57 9L21 55h26l-5 36 37-50H53z')};
  if(selected==='shield')return {label:'Discipline proven',colour:'#c3d1ff',motion:'settle',svg:path('M50 15l32 14v20c0 17-12 30-32 39-20-9-32-22-32-39V29zM34 51l11 11 24-25')};
  if(selected==='flag')return {label:'Finish line reached',colour:'#d5f88c',motion:'sweep',svg:path('M23 89V17M23 20c18-9 31 8 53 0v37c-22 8-35-9-53 0M23 32c18-9 31 8 53 0M23 45c18-9 31 8 53 0M41 17v37M59 22v37')};
  if(selected==='book')return {label:'Knowledge gained',colour:'#f3d6a9',motion:'settle',svg:path('M50 28C37 18 24 18 12 23v54c12-5 25-5 38 5 13-10 26-10 38-5V23c-12-5-25-5-38 5v54M22 35c8-1 14 0 19 4M22 48c8-1 14 0 19 4M59 39c5-4 11-5 19-4M59 52c5-4 11-5 19-4')};
  if(selected==='spark')return {label:'Progress made',colour:'#d7c3ff',motion:'orbit',svg:path('M50 10l7 27 27 7-27 7-7 27-7-27-27-7 27-7zM20 15l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM80 65l3 9 9 3-9 3-3 9-3-9-9-3 9-3z')};
  return {label:'Checkpoint achieved',colour:'#d5f88c',svg:circle(50,50,33)+path('M32 50l12 12 25-25')};
 }
 function celebrateCheckpoint(goal,step){
  if(checkpointCelebrationCleanup)checkpointCelebrationCleanup();
  const theme=checkpointTheme(goal,step);if(!theme)return;const p=goalProgress(goal),completed=goal.steps.filter(s=>s.done).length,left=goal.steps.length-completed;
  const overlay=document.createElement('div');overlay.className='amp-checkpoint-celebration'+(theme.motion?' amp-celebrate-motion-'+theme.motion:'');
  overlay.style.setProperty('--celebrate-accent',theme.colour);overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
  overlay.innerHTML='<div class="amp-celebration-halo" aria-hidden="true"></div><div class="amp-celebration-orbit" aria-hidden="true"></div><div class="amp-celebration-content"><span class="amp-celebration-kicker">'+E(p===100?'JOURNEY COMPLETE':theme.label.toUpperCase())+'</span><div class="amp-celebration-emblem" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'+theme.svg+'</svg></div><span class="amp-celebration-goal">'+E(goal.name)+'</span><h2>'+E(step.name)+'</h2><div class="amp-celebration-percent">'+p+'<span>%</span></div><p>'+completed+' of '+goal.steps.length+' complete · '+(left?left+' left':'All checkpoints reached')+'</p><div class="amp-celebration-meter" aria-hidden="true"><i style="width:'+p+'%"></i></div><small>Tap anywhere to dismiss</small></div>';
  const onKey=e=>{if(e.key==='Escape')dismiss()};
  let timer;const dismiss=()=>{clearTimeout(timer);document.removeEventListener('keydown',onKey);overlay.remove();if(checkpointCelebrationCleanup===dismiss)checkpointCelebrationCleanup=null};
  checkpointCelebrationCleanup=dismiss;overlay.addEventListener('click',dismiss,{once:true});document.addEventListener('keydown',onKey);document.body.appendChild(overlay);
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;timer=setTimeout(dismiss,reduce?1500:2800);
 }

function handleAction(event){if(ui.restoreBusy)return toast('Wait for the current backup operation to finish.');const nav=event.target.closest('[data-page]');if(nav){go(nav.dataset.page);return}const b=event.target.closest('[data-action]');if(!b)return;const act=b.dataset.action,id=b.dataset.id,stepId=b.dataset.step,dir=Number(b.dataset.dir||0);let g,c,p;switch(act){
case 'wealthRoad':modalForm('wealthRoad');break;
case 'addPlannerTask':modalForm('plannerTask');break;
case 'editPlannerTask':modalForm('plannerTask',{id});break;
case 'togglePlannerTask':if(plannerWrite(tasks=>{const t=tasks.find(t=>t.id===id);if(!t)throw Error('Task no longer exists.');t.done=!t.done;return tasks}))render();break;
case 'deletePlannerTask':if(confirm('Remove this task only?')&&plannerWrite(tasks=>tasks.filter(t=>t.id!==id),'Task removed')){closeModal();render()}break;
case 'plannerDay':{const day=iso(addDays(parseDate(plannerDay())||new Date(),dir));ui.plannerDate=day===today()?null:day;render();break;}
case 'plannerToday':ui.plannerDate=null;render();break;
case 'profile':modalForm('profile');break;
case 'badgePoints':modalForm('badgePoints',{id});break;
case 'chooseAvatar':choosePhoto({kind:'avatar'});break;
case 'removeAvatar':removeProfilePhoto({kind:'avatar'});break;
case 'choosePropertyPhoto':choosePhoto({kind:'property',propertyId:id});break;
case 'removePropertyPhoto':removeProfilePhoto({kind:'property',propertyId:id});break;
case 'openTax':ui.taxOpen=true;ui.taxDirty=false;render();window.scrollTo({top:0,behavior:'smooth'});break;
case 'backTax':if(ui.taxDirty&&!confirm('Leave without saving your tax changes?'))return;ui.taxOpen=false;ui.taxDirty=false;render();break;
case 'exportRecovery':exportRecovery();break;
case 'closeModal':closeModal();break;
 case 'goalPushSettings':goalPushSettings();break;
 case 'goalPushEnable':{const p=AMPGoalPush.enable($('#ampPushPairing')?.value,app);goalPushOperation(()=>p,'Notifications enabled. Tap Send test notification.');}break;
 case 'goalPushTest':goalPushOperation(()=>AMPGoalPush.testNotification(),'Test accepted by push service. Check your notifications.');break;
 case 'goalPushDisable':if(confirm('Stop goal reminders on this device?'))goalPushOperation(()=>AMPGoalPush.disable(),'Notifications disabled.');break;
 case 'goalPushSync':scheduleGoalPush(true);toast('Refreshing your reminder dates…');break;
case 'backup':modalForm('backup');break;
case 'calendarSync':modalForm('calendarSync');break;
case 'syncCalendarNow':calendarSent=null;syncCalendar();break;
case 'disconnectCalendar':disconnectCalendar();break;
case 'importGoalJourneys':ui.importMode='goals';$('#importFile').click();break;
 case 'newGoal':ui.goalId=null;modalForm('goal');break;
case 'editGoal':modalForm('goal',{id});break;
case 'openGoal':ui.goalId=id;ui.goalTab='journey';render();window.scrollTo({top:0,behavior:'smooth'});break;
case 'backGoals':ui.goalId=null;render();break;
case 'goalTab':ui.goalTab=b.dataset.value;render();break;
case 'newStep':modalForm('step',{id});break;
case 'editStep':modalForm('step',{id,step:stepId});break;
 case 'toggleStep':g=app.goals.find(g=>g.id===id);if(!g)return;{const s=g.steps.find(s=>s.id===stepId);if(!s)return;const old=goalProgress(g),wasDone=s.done,previousCompletion=s.completedAt,hadCompletion=Object.prototype.hasOwnProperty.call(s,'completedAt');s.done=!s.done;s.completedAt=s.done?new Date().toISOString():null;if(!save()){s.done=wasDone;if(hadCompletion)s.completedAt=previousCompletion;else delete s.completedAt;render();return}render();const bar=$('.goal-detail-header .bar-fill');if(bar){const target=goalProgress(g);bar.style.transition='none';bar.style.width=old+'%';requestAnimationFrame(()=>requestAnimationFrame(()=>{bar.style.transition='width .65s cubic-bezier(.2,.8,.2,1)';bar.style.width=target+'%'}))}if(s.done)celebrateCheckpoint(g,s);}break;
case 'deleteStep':g=app.goals.find(g=>g.id===id);if(g&&confirm('Remove this checkpoint from the journey?')){g.steps=g.steps.filter(s=>s.id!==stepId);mutateAndRender('Checkpoint removed')}break;
case 'moveStep':g=app.goals.find(g=>g.id===id);if(!g)return;{const i=g.steps.findIndex(s=>s.id===stepId),j=i+dir;if(i<0||j<0||j>=g.steps.length)return;[g.steps[i],g.steps[j]]=[g.steps[j],g.steps[i]];mutateAndRender();}break;
case 'archiveGoal':g=app.goals.find(g=>g.id===id);if(g){g.archived=!g.archived;ui.goalId=null;ui.goalTab=g.archived?'archived':'journey';mutateAndRender(g.archived?'Goal archived':'Goal restored')}break;
case 'deleteGoal':if(confirm('Delete this goal and all checkpoints? This cannot be undone.')){app.goals=app.goals.filter(g=>g.id!==id);ui.goalId=null;mutateAndRender('Goal deleted')}break;
case 'importWorkRota':chooseRotaFile();break;
case 'applyWorkRota':applyRotaFile();break;
case 'openFlight':openFlight(b);break;
case 'manageHabits':modalForm('habits');break;
case 'addHabit':modalForm('habit');break;
case 'editHabit':modalForm('habit',{id});break;
case 'deleteHabit':if(confirm('Remove this habit from your calendar? Its old checkmarks will no longer be shown.')){app.habits=app.habits.filter(h=>h.id!==id);Object.keys(app.checks).forEach(d=>{delete app.checks[d][id];if(!Object.keys(app.checks[d]).length)delete app.checks[d]});save();modalForm('habits');render();toast('Habit removed')}break;
case 'toggleHabit':{const date=b.dataset.date;const values={...dayChecks(date)};values[id]=!values[id];if(!values[id])delete values[id];if(Object.keys(values).length)app.checks[date]=values;else delete app.checks[date];mutateAndRender();}break;
case 'calendarView':ui.calendarView=b.dataset.value;if(ui.calendarView==='year')ui.calendarAnchor=new Date(ui.calendarAnchor.getFullYear(),0,1,12);else if(ui.calendarView==='month')ui.calendarAnchor=startMonth(parseDate(ui.selectedDate)||new Date());render();break;
case 'prevPeriod':case 'nextPeriod':{let n=act==='prevPeriod'?-1:1;if(ui.calendarView==='week'){ui.selectedDate=iso(addDays(parseDate(ui.selectedDate),n*7));ui.calendarAnchor=startMonth(parseDate(ui.selectedDate))}else if(ui.calendarView==='year')ui.calendarAnchor=new Date(ui.calendarAnchor.getFullYear()+n,0,1,12);else ui.calendarAnchor=shiftMonth(ui.calendarAnchor,n*(ui.calendarView==='six'?6:1));render();}break;
case 'todayCalendar':ui.selectedDate=today();ui.calendarAnchor=startMonth(new Date());render();break;
case 'selectDay':ui.selectedDate=b.dataset.date;if(ui.calendarView==='month')ui.calendarAnchor=startMonth(parseDate(ui.selectedDate));render();break;
case 'miniSelectDay':ui.selectedDate=b.dataset.date;ui.calendarAnchor=startMonth(parseDate(ui.selectedDate));ui.calendarView='month';render();break;
case 'newProperty':modalForm('property');break;
case 'openProperty':ui.propertyId=property.properties.find(p=>String(p.id)===id)?.id??null;render();window.scrollTo({top:0,behavior:'smooth'});break;
case 'backProperty':ui.propertyId=null;render();break;
case 'editProperty':modalForm('property',{id});break;
case 'propertyModel':modalForm('model',{id});break;
case 'useValuationReference':{
 const ref=property.properties.find(x=>x.id===ui.modal?.id)?.valuationReference;
 const value=$('#modal [name="baseValue"]'),date=$('#modal [name="valueDate"]');
 if(ui.modal?.kind==='model'&&validValuationReference(ref)&&value&&date){
  value.value=String(ref.value);date.value=ref.date;value.focus();
 }
 break;
}
case 'newTransaction':if(!property.properties.length)return toast('Add a property first');modalForm('transaction',{id});break;
case 'deleteTransaction':if(confirm('Delete this transaction?')){property.transactions=property.transactions.filter(t=>t.id!==id);mutateAndRender('Transaction deleted')}break;
case 'deleteProperty':if(profileBusy||ui.restoreBusy)return toast('Wait for the current photo or backup to finish.');if(confirm('Delete this property and all its transactions? This cannot be undone.')){property.properties=property.properties.filter(p=>p.id!==id);property.transactions=property.transactions.filter(t=>t.propertyId!==id);app.cases.forEach(c=>{if(c.propertyId===id)c.propertyId=''});ui.propertyId=null;if(mutateAndRender('Property deleted'))removeProfilePhoto({kind:'property',propertyId:id})}break;
case 'propertyToCase':ui.page='admin';ui.caseId=null;render();modalForm('case',{propertyId:id});break;
case 'newCase':modalForm('case');break;
case 'editCase':modalForm('case',{id});break;
case 'openCase':ui.page='admin';ui.caseId=id;render();window.scrollTo({top:0,behavior:'smooth'});break;
case 'backCases':ui.caseId=null;render();break;
case 'caseFilter':ui.caseFilter=b.dataset.value;render();break;
case 'caseToProperty':ui.page='property';ui.propertyId=id;ui.caseId=null;render();break;
case 'addCaseUpdate':modalForm('update',{id});break;
case 'markCaseResolved':case 'reopenCase':c=app.cases.find(c=>c.id===id);if(c){c.status=act==='markCaseResolved'?'resolved':'action';c.history??=[];c.history.push({date:today(),title:c.status==='resolved'?'Case resolved':'Case reopened',body:''});mutateAndRender(c.status==='resolved'?'Case resolved':'Case reopened')}break;
case 'deleteCase':if(confirm('Delete this case, its updates and attached files?')){app.cases=app.cases.filter(c=>c.id!==id);deleteCaseDocs(id).catch(()=>{});ui.caseId=null;mutateAndRender('Case deleted')}break;
case 'exportIcs':c=app.cases.find(c=>c.id===id);if(c&&c.due)downloadICS(c);break;
case 'attachDoc':attachDocuments(id);break;
case 'downloadDoc':downloadAttachment(id);break;
case 'deleteDoc':if(confirm('Remove this attached document?'))deleteAttachment(id);break;
case 'exportAll':exportAll();break;
case 'importAll':ui.importMode='replace';$('#importFile').click();break;
case 'importMissing':ui.importMode='missing';$('#importFile').click();break;
case 'eraseAll':eraseAllData();break;
}}
// Local IndexedDB document vault. All records remain on the user's device.
let dbPromise;
function openDB(){if(!('indexedDB' in window))return Promise.reject(new Error('Document storage unavailable'));if(dbPromise)return dbPromise;dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open('amp-documents',2);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('documents')){const store=req.result.createObjectStore('documents',{keyPath:'id'});store.createIndex('byCase','caseId',{unique:false})}if(!req.result.objectStoreNames.contains('photos'))req.result.createObjectStore('photos',{keyPath:'id'})};req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();dbPromise=null};resolve(req.result)};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other AMP tabs and try again.'))}).catch(e=>{dbPromise=null;throw e});return dbPromise}
async function docsAll(){const db=await openDB();return new Promise((res,rej)=>{const req=db.transaction('documents','readonly').objectStore('documents').getAll();req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
async function docSave(d){const db=await openDB();if(ui.restoreBusy)throw Error('Wait for the current backup operation to finish.');return new Promise((res,rej)=>{const req=db.transaction('documents','readwrite').objectStore('documents').put(d);req.onsuccess=()=>res();req.onerror=()=>rej(req.error)})}
async function docGet(id){const db=await openDB();return new Promise((res,rej)=>{const req=db.transaction('documents','readonly').objectStore('documents').get(id);req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
async function docDelete(id){const db=await openDB();if(ui.restoreBusy)throw Error('Wait for the current backup operation to finish.');return new Promise((res,rej)=>{const req=db.transaction('documents','readwrite').objectStore('documents').delete(id);req.onsuccess=()=>res();req.onerror=()=>rej(req.error)})}
async function clearDocs(){const db=await openDB();return new Promise((res,rej)=>{const req=db.transaction('documents','readwrite').objectStore('documents').clear();req.onsuccess=()=>res();req.onerror=()=>rej(req.error)})}
async function eraseAllData(){
 if(profileBusy||ui.restoreBusy)return toast('Wait for the current photo or backup to finish.');
 if(!confirm('Erase ALL AMP data, including properties, habits, goals, admin cases, tax settings, documents, your profile, photos and badges, and any imported soundtrack? Export a backup first.'))return;
 if(!confirm('Are you certain? This cannot be undone without your exported backup.'))return;
 ui.restoreBusy=true;
 try{
  await window.AMPSoundtrack?.clear();
  const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction(['documents','photos'],'readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Could not erase documents and photos'));tx.onerror=()=>{};tx.objectStore('documents').clear();tx.objectStore('photos').clear()});
  await AMPBackup.clearRecovery();
  for(const key of [AMP_KEY,PROPERTY_KEY,TAX_KEY,TAX_RECOVERY_KEY,AMPProfile.storageKey,AMPAchievements.storageKey,AMPBackup.recoveryKey,AMPEnrichment.recoveryKey])localStorage.removeItem(key);
  app=freshApp();property={properties:[],transactions:[]};tax={version:1,years:{}};profile=AMPProfile.defaults();profileError='';achievements=AMPAchievements.defaults();achievementsError='';loadErrors=[];
  ui.taxOpen=false;ui.taxDirty=false;ui.page='home';ui.goalId=null;ui.caseId=null;ui.propertyId=null;closeModal();render();toast('AMP data erased from this device.');
 }catch(e){toast('Erasure could not finish: '+e.message)}finally{ui.restoreBusy=false}
}
async function deleteCaseDocs(caseId){for(const d of(await docsAll()).filter(x=>x.caseId===caseId))await docDelete(d.id)}
async function renderAttachments(caseId){const el=$('#attachmentList');if(!el)return;try{const docs=(await docsAll()).filter(x=>x.caseId===caseId);if(!$('#attachmentList')||ui.caseId!==caseId)return;$('#attachmentList').innerHTML=docs.length?docs.map(d=>`<div class="home-line"><div style="min-width:0"><strong class="item-title" style="overflow-wrap:anywhere">${E(d.name)}</strong><div class="line-sub">${(d.size/1024).toFixed(0)} KB · ${E(formatDate(d.date))}</div></div><div class="pill-row"><button class="icon-btn" style="width:34px;height:34px" data-action="downloadDoc" data-id="${E(d.id)}" aria-label="Download file">${I('download')}</button><button class="icon-btn" style="width:34px;height:34px" data-action="deleteDoc" data-id="${E(d.id)}" aria-label="Remove file">${I('trash')}</button></div></div>`).join(''):'<span class="muted" style="font-size:12px">No files attached yet.</span>'}catch(e){if($('#attachmentList'))$('#attachmentList').innerHTML='<span class="muted">Attachments are unavailable in this browser.</span>'}}
function attachDocuments(caseId){const input=document.createElement('input');input.type='file';input.accept='.pdf,.png,.jpg,.jpeg,.txt,.doc,.docx';input.multiple=true;input.onchange=async()=>{let added=0;try{for(const file of input.files){if(file.size>8*1024*1024){toast('Each document must be under 8 MB');continue}await docSave({id:uid(),caseId,name:file.name.slice(0,180),type:file.type||'application/octet-stream',size:file.size,date:today(),blob:file});added++}await renderAttachments(caseId);if(added)toast(`${added} document${added===1?'':'s'} attached`)}catch(e){toast('Could not attach. Check available device storage.')}};input.click()}
async function downloadAttachment(id){try{const d=await docGet(id);if(!d)return toast('Document unavailable');downloadBlob(d.blob,d.name)}catch(e){toast('Document unavailable')}}
async function deleteAttachment(id){try{await docDelete(id);await renderAttachments(ui.caseId);toast('Attachment removed')}catch(e){toast('Could not remove document')}}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
const icsSafe=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m);
function downloadICS(c){const d=c.due.replace(/-/g,''),day=new Date(c.due+'T12:00:00'),next=iso(addDays(day,1)).replace(/-/g,'');const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AMP Personal Space//EN','BEGIN:VEVENT','UID:'+uid()+'@amp-personal-space','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+next,'SUMMARY:'+icsSafe('Follow up: '+c.title),'DESCRIPTION:'+icsSafe(c.nextAction),'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:AMP follow-up','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');downloadBlob(new Blob([content],{type:'text/calendar;charset=utf-8'}),'amp-follow-up.ics');toast('Calendar file ready. Open it to add the reminder. This is not automatic syncing.')}
const CALENDAR_CONFIG_KEY='amp-calendar-sync-v1';
const calendarTypes={tasks:'Planner tasks',goals:'Goal and checkpoint dates',cases:'Life Admin due dates',habits:'Daily habit totals'};
let calendarTimer,calendarSending=false,calendarQueued=false,calendarSent=null;
function calendarConfig(){
 try{return JSON.parse(localStorage.getItem(CALENDAR_CONFIG_KEY))}catch{return null}
}
function scheduleCalendar(){
 if(!calendarConfig())return;
 clearTimeout(calendarTimer);
 calendarTimer=setTimeout(syncCalendar,1500);
}
async function sendCalendar(config,events){
 const response=await fetch(config.origin+'/sync',{method:'PUT',headers:{Authorization:'Bearer '+config.writeToken,'Content-Type':'application/json'},body:JSON.stringify(events),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
 if(!response.ok)throw Error('The calendar service did not accept the update.');
}
async function syncCalendar(){
 if(calendarSending){calendarQueued=true;return}
 const config=calendarConfig();
 if(!config||loadErrors.length||ui.restoreBusy)return;
 calendarSending=true;
 try{
  const events=await AMPCalendarSync.events(app,config.types);
  const snapshot=JSON.stringify([config.origin,events]);
  if(snapshot!==calendarSent){
   await sendCalendar(config,events);
   calendarSent=snapshot;
   if(ui.modal?.kind==='calendarSync')toast('Calendar updated.');
  }
 }catch(e){toast('Calendar sync paused. Reopen AMP online to retry.')}
 finally{
  calendarSending=false;
  if(calendarQueued){calendarQueued=false;scheduleCalendar()}
 }
}
async function setupCalendar(data){
 if(calendarSending)return toast('Wait for the current calendar update.');
 const feed=/^(https:\/\/[a-z0-9.-]+\.workers\.dev)\/feed\/([a-f0-9]{64})\.ics$/.exec(String(data.calendarFeed||'').trim());
 const writeToken=String(data.calendarWriteToken||'').trim();
 if(!feed||!/^[a-f0-9]{64}$/.test(writeToken)||writeToken===feed[2])return toast('Enter the feed URL and separate write key supplied by your calendar service.');
 const config={origin:feed[1],feed:feed[0],writeToken,types:Object.fromEntries(Object.keys(calendarTypes).map(key=>[key,data[key]==='on']))};
 if(!Object.values(config.types).some(Boolean))return toast('Select at least one kind of calendar entry.');
 if(loadErrors.length)return toast('Existing AMP data could not be read.');
 calendarSending=true;
 try{
  await sendCalendar(config,await AMPCalendarSync.events(app,config.types));
  localStorage.setItem(CALENDAR_CONFIG_KEY,JSON.stringify(config));
  calendarSent=null;
  modalForm('calendarSync');
  toast('Calendar connected. Subscribe in Apple Calendar.');
 }catch(e){toast('Calendar setup failed: '+e.message)}
 finally{calendarSending=false;scheduleCalendar()}
}
async function disconnectCalendar(){
 const config=calendarConfig();
 if(!config||calendarSending)return;
 if(!confirm('Disconnect sync and remove the entries from the hosted AMP calendar?'))return;
 calendarSending=true;
 try{
  await sendCalendar(config,[]);
  localStorage.removeItem(CALENDAR_CONFIG_KEY);
  calendarSent=null;
  closeModal();
  toast('Calendar disconnected.');
 }catch(e){toast('Calendar could not be disconnected. Retry when online.')}
 finally{calendarSending=false}
}
window.addEventListener('online',scheduleCalendar);window.addEventListener('online',()=>scheduleGoalPush(true));window.addEventListener('pageshow',()=>scheduleGoalPush(true));
window.addEventListener('pageshow',scheduleCalendar);
async function fileToDataURL(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(file)})}
async function exportAll(){if(profileBusy||ui.restoreBusy)return toast('Wait for the current photo or backup to finish.');ui.restoreBusy=true;try{if(loadErrors.length)throw Error('Existing records could not be read. Export stopped to avoid an incomplete backup.');toast('Preparing your backup…');loadProfile();if(profileError)throw Error('Your saved profile could not be read; export stopped to avoid losing it.');const payload=await AMPBackup.exportPayload({app,property,tax});const blob=new Blob([JSON.stringify(payload)],{type:'application/json'});downloadBlob(blob,'AMP-backup-'+today()+'.json');toast('Backup downloaded — store it securely')}catch(e){toast('Backup failed: '+e.message)}finally{ui.restoreBusy=false}}
async function importAll(file){
 if(!file)return;if(profileBusy||ui.restoreBusy)return toast('Wait for the current photo or backup to finish.');if(file.size>70*1024*1024)return toast('Backup too large');ui.restoreBusy=true;
 try{
  const raw=AMPBackup.validate(JSON.parse(await file.text()));
  if(!confirm('Replace ALL current AMP records, documents and tax settings with this backup? Older v1 backups do not include tax settings. Backups without a profile/photo section keep your current profile and photos. Backups without planner tasks or Finance details keep those current records. A recovery copy of your current data will be kept.'))return;
  const restored=await AMPBackup.restore(raw,{storageKeys:{app:AMP_KEY,property:PROPERTY_KEY,tax:TAX_KEY,personalization:AMPProfile.storageKey,achievements:AMPAchievements.storageKey}});
  loadProfile();app=restored.app;property=restored.property;tax=restored.tax;loadErrors=[];loadAchievements();reconcileAchievements();
  closeModal();ui.page='home';ui.caseId=null;ui.goalId=null;ui.propertyId=null;ui.taxOpen=false;ui.taxDirty=false;render();toast('Backup restored. Previous data is available as a recovery copy.');scheduleCalendar();scheduleGoalPush(true);
 }catch(e){toast('Restore stopped: '+e.message)}finally{ui.restoreBusy=false}
}
async function importMissing(file){
 if(!file)return;if(profileBusy||ui.restoreBusy)return toast('Wait for the current photo or backup to finish.');if(file.size>70*1024*1024)return toast('Backup too large');ui.restoreBusy=true;
 try{
  if(loadErrors.length)throw Error('Current records could not be read; no changes were made.');
  const input=JSON.parse(await file.text()), config={app,property,tax};
  if(input?.format==='amp-wealth-setup-v1'){
   if(!wealthAmount(input.annualSalary))throw Error('Invalid annual employment income');
   if(app.wealthRoad?.annualSalary!=null)return toast('Annual income is already set. Use Road to £1 Million to edit it.');
   if(!confirm('Set annual gross employment income to '+money(input.annualSalary)+'? This won’t change your property records, net worth or recorded savings.'))return;
   saveWealthRoad({annualSalary:input.annualSalary});
   closeModal();renderWealthRibbon();toast('Annual income saved on this device.');
   return;
  }
  const isMortgage=input?.format===AMPEnrichment.mortgageFormat;
  const result=isMortgage?AMPEnrichment.mergeMortgageDetails(config,input):AMPEnrichment.mergeMissing(config,AMPBackup.validate(input)),r=result.report;
  if(!r.propertyChanged&&!r.taxChanged)return toast('No missing details to add. Your current records were kept.');
  if(!confirm(isMortgage?`Fill ${r.propertyFieldsFilled} empty mortgage or valuation fields across ${r.propertiesMatched} matched properties? Existing balances, payments and settings stay intact. Review and save any new projection under Edit projections before AMP uses it.${r.propertiesSkipped?' Unmatched properties or lenders were skipped.':''}${ui.taxDirty?' Unsaved screen edits will be discarded.':''}`:`Add missing details from this backup? ${r.propertyFieldsFilled} property fields, ${r.taxYearsAdded} tax years and ${r.taxFieldsFilled} tax fields can be added. Existing activity, balances, repayments and populated fields stay intact. Imported source records remain for review.${ui.taxDirty?' Unsaved screen edits will be discarded.':''}`))return;
  AMPEnrichment.persistMissing(result,{storageKeys:{property:PROPERTY_KEY,tax:TAX_KEY}});
  property=result.property;tax=result.tax;ui.taxDirty=false;closeModal();render();toast('Missing details added. Your existing records and newer activity were kept.');
 }catch(e){toast('Additions stopped: '+e.message)}finally{ui.restoreBusy=false}
}
async function exportRecovery(){try{const payload=await AMPBackup.readRecovery();if(!payload)return toast('No previous restore recovery copy is saved.');downloadBlob(new Blob([JSON.stringify(payload)],{type:'application/json'}),'AMP-recovery-'+today()+'.json')}catch(e){toast('Recovery unavailable: '+e.message)}}
function handleTaxSubmit(event){
 const f=event.target;if(!['taxForm','taxYearForm'].includes(f.id))return false;event.preventDefault();if(ui.restoreBusy){toast('Wait for the current backup operation to finish.');return true}
 if(f.id==='taxYearForm'){
  if(ui.taxDirty&&!confirm('Switch years without saving your tax changes?'))return true;
  const y=new FormData(f).get('year');if(!AMPTax.years.includes(y))return true;
  ui.taxYear=y;ui.taxDirty=false;render();return true;
 }
 try{
  const next=AMPTaxUI.collect(f,{property,previous:tax.years[ui.taxYear]});
  AMPTax.calculate({...next,...AMPTaxUI.totals(next,AMPTaxUI.records(property,ui.taxYear)),year:ui.taxYear});
  const updated={...tax,version:1,years:{...tax.years,[ui.taxYear]:next}};
  // Additive migration: preserve exact original keys. Tax saves never rewrite them.
  if(!localStorage.getItem(TAX_RECOVERY_KEY)){
   const recovery=JSON.stringify({createdAt:new Date().toISOString(),app:localStorage.getItem(AMP_KEY),property:localStorage.getItem(PROPERTY_KEY)});
   localStorage.setItem(TAX_RECOVERY_KEY,recovery);
   if(localStorage.getItem(TAX_RECOVERY_KEY)!==recovery)throw Error('Could not verify the original data recovery copy.');
  }
  localStorage.setItem(TAX_KEY,JSON.stringify(updated));tax=updated;ui.taxDirty=false;render();toast('Tax settings saved; original records unchanged.');
 }catch(e){toast('Tax settings were not saved: '+e.message)}return true;
}
// App startup
$('#main').addEventListener('click',handleAction);
$('#desktopNav').addEventListener('click',handleAction);
$('#mobileNav').addEventListener('click',handleAction);
$('.topbar').addEventListener('click',handleAction);
$('#modal').addEventListener('click',handleAction);
document.addEventListener('submit',handleSubmit);
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
$('#modal').addEventListener('close',()=>{ui.modal=null});
$('#achievementDialog').addEventListener('click',e=>{if(e.target.closest('[data-action="closeAchievement"]')||e.target.id==='achievementDialog')$('#achievementDialog').close()});
$('#photoFile').addEventListener('change',async e=>{const target=ui.photoTarget;ui.photoTarget=null;await importPhoto(e.target.files?.[0],target);e.target.value=''});
$('#importFile').addEventListener('change',async e=>{const mode=ui.importMode;ui.importMode=null;if(mode==='goals')await importGoalJourneys(e.target.files?.[0]);else if(mode==='missing')await importMissing(e.target.files?.[0]);else await importAll(e.target.files?.[0]);e.target.value=''});
window.addEventListener('storage',e=>{if(e.key===TAX_KEY){try{tax=JSON.parse(e.newValue)||{version:1,years:{}};if(!ui.taxDirty)render()}catch(err){}}else if(e.key===AMPAchievements.storageKey){loadAchievements();if(!ui.taxDirty)render()}else if(e.key===AMPProfile.storageKey){loadProfile();if(!ui.taxDirty)render()}else if(e.key===PROPERTY_KEY||e.key===AMP_KEY){load();if(e.key===AMP_KEY){reconcileAchievements();scheduleGoalPush(true)}if(!ui.taxDirty)render()}});
document.addEventListener('input',e=>{if(e.target.closest('#taxForm')){ui.taxDirty=true;const el=$('#taxUnsaved');if(el)el.textContent=' Unsaved changes — save to update the estimate.'}});
window.addEventListener('beforeunload',e=>{if(ui.taxDirty){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',resumeDailyCoach);
window.addEventListener('pageshow',resumeDailyCoach);
window.addEventListener('focus',resumeDailyCoach);
setInterval(refreshDailyCoach,30000);
armCoachMidnight();
window.addEventListener('hashchange',()=>{const name=location.hash.slice(1);if(pageNames[name]&&name!==ui.page)go(name)});
// Waiting cases return to the action queue on the day after their follow-up date.
let dueUpdated=false;for(const c of app.cases){if(c.status==='waiting'&&c.due&&c.due<today()){c.status='action';c.history??=[];c.history.push({date:today(),title:'Follow-up due',body:'Returned to your action queue'});dueUpdated=true}}if(dueUpdated)save();
if(pageNames[location.hash.slice(1)])ui.page=location.hash.slice(1);
render();scheduleGoalPush(true);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
