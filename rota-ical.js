(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.AMPRotaICal=factory();
})(globalThis,function(){
  'use strict';
  const minute=60000, hour=60*minute, day=24*hour;
  const ukClock=new Intl.DateTimeFormat('en-GB',{
    timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  });
  function invalid(){
    throw Error('Could not read a complete rota calendar. Check the .ics file or subscription link.');
  }

  // Represent local wall times on a UTC scale, independent of the device zone.
  function wallTime(instant){
    const parts={};
    for(const {type,value} of ukClock.formatToParts(instant))parts[type]=Number(value);
    return Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute);
  }
  function localInstant(wall){
    // First occurrence of a repeated UK hour, and never guess in a spring gap.
    for(const candidate of [wall-hour,wall])if(wallTime(candidate)===wall)return candidate;
    throw Error('A shift has an invalid UK clock-change time. Check the rota.');
  }
  function timestamp(field){
    const [,year,month,date,h,m,z]=/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(?:00)?(Z?)$/i.exec(field.value)||[];
    if(!year||year<'1900'||year>'9998'||(field.type&&field.type!=='DATE-TIME'))invalid();
    const wall=Date.UTC(+year,month-1,+date,+h,+m);
    if(new Date(wall).toISOString().slice(0,16)!==year+'-'+month+'-'+date+'T'+h+':'+m)invalid();
    if(z&&field.zone)invalid();
    if(z||['UTC','ETC/UTC','GMT','ETC/GMT'].includes(field.zone))return wall;
    if(field.zone&&!['EUROPE/LONDON','GMT STANDARD TIME'].includes(field.zone)){
      throw Error('Unsupported rota time zone. Use UK local times or UTC.');
    }
    return localInstant(wall);
  }
  function allDay(field){
    if(!/^\d{8}$/.test(field.value)||field.type&&field.type!=='DATE'||field.zone)return false;
    const value=field.value.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3');
    return Number.isFinite(Date.parse(value))&&new Date(value).toISOString().startsWith(value);
  }
  function shift(event){
    const {DTSTART:start,DTEND:end,DURATION:duration}=event;
    if(!start||(end&&duration))invalid();
    if(allDay(start)){
      if(end&&(!allDay(end)||end.value<=start.value))invalid();
      return null;
    }
    const from=timestamp(start);
    let until;
    if(end)until=timestamp(end);
    else if(duration){
      const value=duration.value;
      const match=/^\+?PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(value);
      if(/^\+?P1D$/i.test(value))until=localInstant(wallTime(from)+day);
      else if(match){
        const seconds=Number(match[3]||0);
        const elapsed=Number(match[1]||0)*hour+Number(match[2]||0)*minute+seconds*1000;
        if(seconds%60||elapsed>25*hour)invalid();
        until=from+elapsed;
      }else invalid();
    }else invalid();
    const a=wallTime(from),b=wallTime(until);
    if(until<=from||b<=a||b-a>day)throw Error('Check the shift times. Each shift must cover up to 24 hours.');
    const first=new Date(a).toISOString(), last=new Date(b).toISOString();
    return {date:first.slice(0,10),start:first.slice(11,16),end:last.slice(11,16),endDate:last.slice(0,10)};
  }

  // Keep the latest sequence and timestamp per UID. Cancellations win ties.
  function record(events,event){
    const uid=event.UID?.value;
    const sequence=event.SEQUENCE?.value??'0';
    if(!/^\d{1,10}$/.test(sequence))invalid();
    const cancelled=event.STATUS?.value.toUpperCase()==='CANCELLED';
    const stamp=event.DTSTAMP?.value||'';
    if(stamp&&!/^\d{8}T\d{6}Z?$/i.test(stamp))invalid();
    const previous=events.get(uid);
    if(previous){
      if(+sequence<previous.sequence)return;
      if(+sequence===previous.sequence){
        if(stamp&&previous.stamp&&stamp!==previous.stamp){
          if(stamp<previous.stamp)return;
        }else if(previous.cancelled&&!cancelled)return;
      }
    }
    events.set(uid||Symbol(),{sequence:+sequence,stamp,cancelled,event});
  }
  const fields=new Set(['UID','SEQUENCE','STATUS','DTSTAMP','DTSTART','DTEND','DURATION']);
  function parse(input){
    if(typeof input!=='string'||input.length>1024*1024)invalid();
    const lines=input.trim().replace(/(?:\r\n?|\n)[ \t]/g,'').split(/\r\n?|\n/);
    if(lines.shift()?.toUpperCase()!=='BEGIN:VCALENDAR'||lines.pop()?.toUpperCase()!=='END:VCALENDAR')invalid();
    const events=new Map(), stack=[];
    let event,count=0,version=false;
    for(const line of lines){
      if(!line)continue;
      const colon=line.indexOf(':');
      if(colon<1)invalid();
      const [name,...params]=line.slice(0,colon).toUpperCase().split(';');
      const value=line.slice(colon+1);
      if(!stack.length&&name==='VERSION'){
        if(version||value!=='2.0')invalid();
        version=true;
      }else if(name==='BEGIN'||name==='END'){
        const component=value.toUpperCase();
        if(!component||component==='VCALENDAR'||params.length)invalid();
        if(name==='BEGIN'){
          if(!stack.length&&!['VEVENT','VTIMEZONE'].includes(component))invalid();
          if(component==='VEVENT'){
            if(stack.length||++count>2000)invalid();
            event={};
          }
          stack.push(component);
        }else{
          if(stack.pop()!==component)invalid();
          if(component==='VEVENT')record(events,event);
        }
      }else if(stack.length===1&&stack[0]==='VEVENT'){
        if(['RRULE','RDATE','EXDATE','EXRULE','RECURRENCE-ID'].includes(name)){
          throw Error('Recurring calendar entries need a rota with each shift listed separately.');
        }
        if(!fields.has(name))continue;
        if(event[name])invalid();
        const field=event[name]={value};
        for(const param of params){
          const [key,raw]=param.split('=');
          if(key!=='TZID'&&key!=='VALUE')continue;
          const property=key==='TZID'?'zone':'type';
          if(field[property]||!raw)invalid();
          field[property]=raw.replace(/^"(.+)"$/,'$1');
        }
      }else if(!stack.length&&(['DTSTART','DTEND','DURATION'].includes(name)||name==='METHOD'&&value.toUpperCase()!=='PUBLISH'))invalid();
    }
    if(stack.length||!version)invalid();
    let skipped=0;
    const unique=new Map();
    for(const {cancelled,event} of events.values()){
      if(cancelled)continue;
      const item=shift(event);
      if(!item){skipped++;continue}
      unique.set(item.date+item.start+item.endDate+item.end,item);
    }
    return {shifts:Array.from(unique.keys()).sort().map(key=>unique.get(key)),skipped};
  }
  return {parse};
});
