'use strict';

// Monthly planning assumptions. Only the resulting per-school rates enter the deal.
const usageBudget = (() => {
  const box = $('usage');
  const tabs = [...$('usageTabs').querySelectorAll('[role="tab"]')];
  const pane = tab => $(tab.getAttribute('aria-controls'));
  const scroller = box.querySelector('.usage-body');
  function scrollToPanel() {
    scroller.scrollTop=0;
    if (box.scrollTop) box.scrollTop=Math.min(box.scrollTop,$('usageTabs').offsetTop);
  }
  function activate(tab) {
    for (const item of tabs) {
      const active = item===tab;
      item.tabIndex=active ? 0 : -1;
      item.autofocus=active;
      item.setAttribute('aria-selected', String(active));
      pane(item).hidden=!active;
    }
    scrollToPanel();
  }
  function open(field) {
    const tab=tabs.find(item=>field && pane(item).contains(field)) || tabs[0];
    activate(tab);
    reveal(field);
    if (!box.open) box.showModal();
    if (field) {
      // Position the invalid control between the dialog's tabs and footer.
      field.scrollIntoView({block:'center',behavior:'instant'});
      field.focus({preventScroll:true});
      field.reportValidity();
    } else tab.focus({preventScroll:true});
    return false;
  }
  for (const [index,tab] of tabs.entries()) {
    tab.addEventListener('click',()=>activate(tab));
    tab.addEventListener('keydown',event=>{
      const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,
        Home:0,End:tabs.length-1}[event.key];
      if (next===undefined) return;
      event.preventDefault();
      activate(tabs[next]);
      tabs[next].focus();
    });
  }
  // One launch in the CMS has one channel. Recipients are totals for a single launch.
  const groups = [
    ['district',tr('Весь округ','Districtwide')], ['school',tr('Вся школа','Schoolwide')],
    ['class',tr('По классу','By class')], ['role',tr('По роли','By role')], ['manual',tr('Вручную','Manual list'),1]
  ];
  const audiences={
    staff:tr('Сотрудники','Staff'),teachers:tr('Учителя','Teachers'),
    parents:tr('Родители','Parents'),students:tr('Ученики','Students')
  };
  const reachLabels=[tr('Получателей','Recipients'),tr('Раз в месяц','Runs per month')];
  const channels = [
    ['sms',tr('Текстовое SMS','Text SMS'),'M21 14a3 3 0 0 1-3 3H9l-6 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3zM7 8h10M7 12h6',[1,1,8,2]],
    ['audio_sms',tr('Аудио SMS','Audio SMS'),'M3 10v4M7 6v12M12 3v18M17 7v10M21 10v4'],
    ['call',tr('Аудиозвонок','Recorded call'),'M7 3H4a2 2 0 0 0-2 2c1 9 8 16 17 17a2 2 0 0 0 2-2v-4l-5-2-2 2a15 15 0 0 1-6-6l2-2z'],
    ['tts',tr('Звонок с озвучкой текста','Text-to-speech call'),'M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',[1,1,4,1]],
    ['mms',tr('MMS с изображением','Picture MMS'),'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM3 17l5-5 4 4 4-6 5 7M8 7h.1v.1H8z']
  ].map(([id,name,path,frequency=[]])=>({id,name,path,frequency}));
  const fieldId=(type,key,col)=>'reach-'+type+'-'+key+col;
  const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" '+
    'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
  $('channelList').innerHTML=channels.map(({id,name,path})=>
    '<button type="button" class="mail-line" id="channel-'+id+'" aria-controls="mailEditor">'+
    '<span class="channel-label">'+icon(path)+'<span>'+name+'<small id="target-'+id+'"></small></span></span><span class="mail-runs" id="runs-'+id+'"></span>'+
    '<b id="sent-'+id+'"></b>'+controlIcons.right+'</button>'
  ).join('');
  $('audienceRows').innerHTML=channels.map(({id,name,frequency})=>
    '<div data-channel="'+id+'" hidden><div class="audience-choice"><label>'+tr('Аудитория','Audience')+
    '<span class="selectwrap"><select id="audience-'+id+'">'+Object.entries(audiences).map(([key,label])=>
      '<option value="'+key+'">'+label+'</option>').join('')+'</select>'+
    '<span class="chevron" aria-hidden="true">'+controlIcons['district-arrow']+'</span></span></label>'+
    '<button type="button" class="restore-auto" id="reachAuto-'+id+'" hidden>'+tr('По численности','Use headcounts')+'</button></div>'+
    '<div class="reach-line reach-labels"><span>'+tr('Кому','Group')+'</span>'+
    '<span>'+reachLabels[0]+'</span><span>'+reachLabels[1]+'</span></div>'+
    groups.map(([key,group,reach],i)=>'<div class="reach-line"><b>'+group+'<small id="hint-'+id+'-'+key+'"></small></b>'+
      [reach,frequency[i]??0].map((v,col)=>'<input type="number" min="0" max="'+(col?1000:10000000)+
        '" id="'+fieldId(id,key,col)+'" required '+(v==null?'data-auto ':'value="'+v+'" ')+
        'aria-label="'+name+' · '+group+' · '+reachLabels[col]+'">').join('')+'</div>'
    ).join('')+'</div>'
  ).join('');
  const editors=[...$('audienceRows').children];
  let currentChannel=null;
  function showChannel(channel) {
    currentChannel=channel;
    $('mailOverview').hidden=!!channel;
    $('mailEditor').hidden=!channel;
    $('audioDelivery').hidden=channel?.id!=='audio_sms';
    for(const editor of editors) editor.hidden=editor.dataset.channel!==channel?.id;
    if(channel) $('channelName').textContent=channel.name;
    scrollToPanel();
  }
  for(const channel of channels) {
    $('channel-'+channel.id).onclick=()=>{
      showChannel(channel);
      render();
      $('allChannels').focus({preventScroll:true});
    };
  }
  $('allChannels').onclick=()=>{
    const previous=currentChannel;
    showChannel(null);
    $('channel-'+previous.id).focus({preventScroll:true});
  };
  function reveal(field) {
    const id=field?.closest('[data-channel]')?.dataset.channel;
    showChannel(channels.find(channel=>channel.id===id) || null);
    const details=field?.closest('details');
    if(details) details.open=true;
    if(id) render();
  }
  const controls = [...box.querySelectorAll('input, select')];
  const pricingControls = controls.filter(el=>!$('aiLimits').contains(el));
  const boundFormat=new Intl.NumberFormat(language,{maximumFractionDigits:4});
  let overflowField=null;
  // Browser validation text follows the browser locale. Use the selected deal language.
  function validationText(field) {
    const validity=field.validity;
    if (validity.badInput) return tr('Введите число.','Enter a number.');
    if (validity.valueMissing) return tr('Заполните поле.','Enter a value.');
    if (validity.rangeUnderflow) {
      const min=boundFormat.format(field.min);
      return tr('Введите число не меньше '+min+'.','Enter a value of at least '+min+'.');
    }
    if (validity.rangeOverflow) {
      const max=boundFormat.format(field.max);
      return tr('Введите число не больше '+max+'.','Enter a value no greater than '+max+'.');
    }
    if (validity.stepMismatch) {
      if (!field.step || field.step==='1') return tr('Введите целое число.','Enter a whole number.');
      const step=boundFormat.format(field.step);
      return tr('Допустимый шаг — '+step+'.','Use increments of '+step+'.');
    }
    if (field===overflowField) return tr(
      'Годовая сумма слишком велика для точного расчёта в центах. Уменьшите значение.',
      'The annual total is too large to calculate to the cent. Reduce this value.');
    return '';
  }
  function invalidField(field) {
    if (field.disabled || field.validity.valid) return false;
    // A corrected field may still carry a custom error from the previous value.
    const message=validationText(field);
    field.setCustomValidity(message);
    return !!message;
  }
  function firstError(fields=controls) {
    let first;
    for (const field of fields) if (invalidField(field) && !first) first=field;
    return first;
  }
  $('openUsage').onclick=()=>open(firstError());
  $('usageClose').onclick=()=>box.close();
  $('usageDone').onclick=()=>{
    const bad=firstError();
    if (bad) open(bad);
    else box.close();
  };
  const rates = {ai:$('extraAiRate'), phone:$('extraSupportRate')};
  const manual = new Set();
  let checkLegacyRates=false;
  const value = id => $(id).valueAsNumber;
  const usd = n => dollarsAndCents.format(n);
  const row = (label,amount) => '<div><span>'+label+'</span><b>'+amount+'</b></div>';
  const defaults = Object.fromEntries(controls.map(el=>[el.id,el.type==='checkbox'?el.checked:el.value]));
  // Automatic fields display real values. Store only overrides, including an explicit zero.
  const countOverrides=new Set();
  const autoFields=controls.filter(el=>el.hasAttribute('data-auto'));
  function suggest(el,n) {
    if (!countOverrides.has(el) && el.value!==String(n)) el.value=String(n);
  }
  function resetCounts(container) {
    for (const el of autoFields) if (container.contains(el)) countOverrides.delete(el);
  }
  const plans = {ai:'OpenAI', phone:'Telnyx'};
  const custom = key => manual.has(key);
  const calendarMode = () => $('aiMode').value==='calendar';
  function showAiMode() {
    const calendar=calendarMode();
    $('aiCalendar').hidden=!calendar;
    for (const el of $('aiCalendar').querySelectorAll('input')) el.disabled=!calendar;
    $('aiMonthly').hidden=$('aiRequests').disabled=calendar;
  }
  $('aiMode').addEventListener('input',showAiMode);
  function capture() {
    const inputs={};
    for (const el of controls) {
      if (el.type==='checkbox') inputs[el.id]=el.checked;
      else if (el.hasAttribute('data-auto') && !countOverrides.has(el)) inputs[el.id]='';
      else inputs[el.id]=el.validity.valid?el.value:defaults[el.id];
    }
    return {schema:4,manual:[...manual],inputs};
  }
  function readInputs(saved) {
    const inputs={...saved?.inputs};
    if (!saved || saved.schema>=3) return inputs;
    // Migrate earlier defaults once. New edits, including zero, must survive a reload.
    if (inputs.aiStaffTotalLimit==null && Number(inputs.aiStaffLimit)===50000) delete inputs.aiStaffLimit;
    if (inputs.aiVisitorTotalLimit==null && Number(inputs.aiVisitorLimit)===20000) delete inputs.aiVisitorLimit;
    if (Number(inputs.aiStaffLimit)===200000) delete inputs.aiStaffLimit;
    if (Number(inputs.aiStaffTotalLimit)===350000) delete inputs.aiStaffTotalLimit;
    if (Number(inputs.aiVisitorTotalLimit)===200000) delete inputs.aiVisitorTotalLimit;
    if (saved.schema===2) return inputs;
    // The old editor had shared audiences, with separate SMS and call frequencies.
    const recorded=Number(inputs.ttsChars)===0;
    if(recorded){
      inputs.recordMinutes=inputs.callMinutes;
      delete inputs.ttsChars;
    }
    for(const [key] of groups){
      const legacy='reach-'+key;
      for(const [type,col] of [['sms',1],[recorded?'call':'tts',2]]){
        inputs[fieldId(type,key,0)]=inputs[legacy+'0'];
        inputs[fieldId(type,key,1)]=inputs[legacy+col];
      }
    }
    // The other call type has no launches until explicitly enabled.
    if(recorded) for(const [key] of groups) inputs[fieldId('tts',key,1)]='0';
    return inputs;
  }
  function restore(saved, preserve=false, overrides=[]) {
    const inputs=readInputs(saved);
    const legacy=!!saved?.inputs && (saved.schema??1)<4;
    checkLegacyRates=legacy && preserve;
    if (legacy) {
      // Old linked deals used enrollment, 25 per class and 50 per role.
      for (const {id} of channels) {
        if (preserve) inputs['audience-'+id]='students';
        for (const [key,n] of [['class',25],['role',50]]) {
          const field=fieldId(id,key,0);
          if (preserve) inputs[field]??=String(n);
          else if (Number(inputs[field])===n) delete inputs[field];
        }
      }
      for (const [key,n] of Object.entries({aiStaff:20,aiSiteWork:30,aiSiteOff:10})) {
        if (preserve) inputs[key]??=String(n);
        else if (Number(inputs[key])===n) delete inputs[key];
      }
    }
    const customTokens=(inputs.aiIn!=null && Number(inputs.aiIn)!==inputTokens) ||
      (inputs.aiOut!=null && Number(inputs.aiOut)!==outputTokens);
    // Only migrate an untouched, unissued estimate. Old monthly plans round to cents.
    if (inputs.aiMode===undefined && inputs.aiRequests!==undefined) {
      const changed=Number(inputs.aiRequests)!==6000 || customTokens ||
        (inputs.bufferPct!=null && Number(inputs.bufferPct)!==Number(defaults.bufferPct));
      if (preserve || changed) inputs.aiMode='monthly';
      else delete inputs.aiRequests;
    }
    // Estimates issued before image translation was priced retain their original scope.
    if (saved?.inputs && inputs.aiImages==null && (preserve || customTokens || inputs.aiMode==='monthly')) {
      inputs.aiImages='0';
    }
    manual.clear();
    countOverrides.clear();
    for (const el of controls) {
      const v = inputs[el.id] ?? defaults[el.id];
      el.setCustomValidity('');
      if (el.type==='checkbox') el.checked=v===true;
      else {
        el.value=v;
        if (!el.validity.valid || (el.tagName==='SELECT' && !el.value)) el.value=defaults[el.id];
        if (el.hasAttribute('data-auto') && el.value!=='') countOverrides.add(el);
      }
    }
    showAiMode();
    for (const [key,input] of Object.entries(rates)) {
      if (saved ? saved.manual?.includes(key) : preserve || overrides.includes(input) || !isOldDefault(input)) manual.add(key);
    }
    // Keep agreed prices when an older model used different assumptions.
    if (customTokens || (preserve && inputs.aiIn!=null)) {
      const previous=readDecimal(rates.ai.id);
      if (Number.isFinite(previous) && Math.round(previous*100)!==aiCents(aiForecast().cost)) manual.add('ai');
    }
  }
  function isOldDefault(input) {
    return input.value===input.defaultValue || (input===rates.ai ? [3.24,20,25] : [30,50]).includes(readDecimal(input.id));
  }
  function reset() {
    restore({});
    for(const input of Object.values(rates)) input.dispatchEvent(new Event('rate:auto'));
    showChannel(null);
    if (!box.open) activate(tabs[0]);
    for(const details of box.querySelectorAll('details')) details.open=false;
  }
  function rental(count) {
    // Graduated US local numbers, up to 300 schools in the calculator.
    return Math.min(50,count)+Math.max(0,Math.min(250,count)-50)*.79+Math.max(0,count-250)*.50;
  }
  // Use the median district ratios so one large district cannot dominate a custom estimate.
  function median(list) {
    list.sort((a,b)=>a-b);
    const mid=Math.floor(list.length/2);
    return list.length%2 ? list[mid] : (list[mid-1]+list[mid])/2;
  }
  const staffed=DISTRICTS.filter(d=>d.staff>0 && d.schools>0);
  const staffPerSchool=Math.round(median(staffed.map(d=>d.staff/d.schools)));
  const teacherShare=median(staffed.map(d=>d.teachers/d.staff));
  const activity={staff:20,work:6,off:2};
  function syncPopulation(schools,students) {
    const district=DISTRICTS.find(d=>d.id===$('district').value);
    const known=district?.staff>0;
    const staffField=$('staffCount');
    suggest(staffField,known?district.staff:schools*staffPerSchool);
    const valid=!invalidField(staffField);
    const staff=valid?value('staffCount'):0;
    const teachers=Math.round(staff*(known?district.teachers/district.staff:teacherShare));
    $('staffAverage').textContent=valid?
      (staff%schools?'≈ ':'')+nf.format(staff/schools)+tr(' на школу',' per school'):'';
    $('staffAuto').hidden=!countOverrides.has(staffField);
    $('staffSource').hidden=countOverrides.has(staffField);
    $('staffSource').textContent=known?tr('Данные штата · ','State data · ')+district.year:
      tr('Медиана по '+staffed.length+' округам','Median across '+staffed.length+(staffed.length===1?' district':' districts'));
    return {staff,teachers,students,parents:students};
  }
  function syncAi(schools,{staff,students}) {
    // Retain the exact daily means for billing, including very small schools.
    const daily=(id,people,percent)=>{
      const field=$(id), mean=people*percent/(100*schools);
      suggest(field,Number(mean.toFixed(2)));
      return countOverrides.has(field)?field.valueAsNumber:mean;
    };
    const forecast={
      active:daily('aiStaff',staff,activity.staff),
      work:daily('aiSiteWork',students,activity.work),
      off:daily('aiSiteOff',students,activity.off)
    };
    $('aiStaffBasis').textContent=countOverrides.has($('aiStaff'))?tr('Активность задана вручную.','Activity set manually.'):
      tr('План на рабочий день — '+activity.staff+'% сотрудников.',
        'We estimate that '+activity.staff+'% of staff use the assistant each workday.');
    const work=countOverrides.has($('aiSiteWork')), off=countOverrides.has($('aiSiteOff'));
    $('aiSiteBasis').textContent=work && off?tr('Число вопросов задано вручную.','Question counts set manually.'):
      tr('На 100 учеников — ','Questions per 100 students — ')+[
        !work && activity.work+tr(' в рабочий день',' per workday'),
        !off && activity.off+tr(' в нерабочий день',' per non-workday')
      ].filter(Boolean).join(tr(' и ',' and '))+'.';
    $('aiLoadAuto').hidden=!(work || off || countOverrides.has($('aiStaff')));
    return forecast;
  }
  function syncRecipients(schools,counts) {
    const reaches=new Map();
    for (const {id} of channels) {
      const audience=$('audience-'+id).value, total=counts[audience];
      const classAllowed=audience==='parents' || audience==='students';
      const teacherRole=audience==='staff';
      const planned={district:total,school:total,class:Math.min(total,schools*25),
        role:teacherRole?counts.teachers:Math.min(total,schools*50)};
      $('target-'+id).textContent=audiences[audience];
      let hasFixed=false;
      for (const [key] of groups) {
        const reach=$(fieldId(id,key,0));
        const disabled=key==='class' && !classAllowed;
        reach.closest('.reach-line').hidden=reach.disabled=$(fieldId(id,key,1)).disabled=disabled;
        if (key==='manual') continue;
        const sites=key==='district'?1:schools;
        const auto=!countOverrides.has(reach);
        suggest(reach,Math.round(planned[key]/sites));
        // The mean is for display. Preserve the entire audience for uneven school sizes.
        reaches.set(reach,auto?planned[key]:reach.valueAsNumber*sites);
        if (!disabled && !auto) hasFixed=true;
        const description=key==='role' && teacherRole?audiences.teachers+' · '+nf.format(counts.teachers)+tr(' всего',' total'):
          key==='school'?tr('В среднем','Average'):'';
        $('hint-'+id+'-'+key).textContent=auto?description:tr('Вручную','Manual');
      }
      $('reachAuto-'+id).hidden=!hasFixed;
      if (currentChannel?.id===id) $('reachNote').textContent=
        (audience==='parents'?tr('Один контакт на ученика. ','One contact per student. '):'')+
        tr('Первая строка — на округ, остальные — на школу.','The first row covers the district. Other rows are per school.');
    }
    return reaches;
  }
  function traffic(schools,reaches) {
    const totals={};
    for(const {id,name} of channels) {
      const result={runs:0,sent:0};
      for(const [key] of groups){
        const sites=key==='district'?1:schools;
        const reach=$(fieldId(id,key,0));
        if (reach.disabled) continue;
        const frequency=value(fieldId(id,key,1));
        const recipients=reaches.get(reach) ?? reach.valueAsNumber*sites;
        if(key==='district') result.district=recipients;
        result.sent+=recipients*frequency;
        if(recipients) result.runs+=sites*frequency;
      }
      totals[id]=result;
      $('runs-'+id).textContent=nf.format(result.runs);
      $('sent-'+id).textContent=nf.format(result.sent);
      const button=$('channel-'+id);
      button.classList.toggle('planned',result.sent>0);
      button.setAttribute('aria-label',name+'. '+$('target-'+id).textContent+
        tr('. Запусков за месяц — ','. Monthly runs — ')+nf.format(result.runs)+
        tr('. Отправок — ','. Sends — ')+nf.format(result.sent));
    }
    $('mailOverview').classList.toggle('wide-counts',Object.values(totals).some(item=>item.sent>=1e7 || item.runs>=1e5));
    return totals;
  }

  function showTraffic(totals) {
    const link=$('audioPlan').value==='link';
    const segments=totals.sms.sent*value('parts')+(link?totals.audio_sms.sent:0);
    const media=totals.mms.sent+(link?0:totals.audio_sms.sent);
    const recorded=totals.call.sent*value('recordMinutes');
    const spoken=totals.tts.sent*value('callMinutes');
    const minutes=recorded+spoken;
    const baseSms=.004, baseMms=.015, minute=.002+.005;
    const smsRate=baseSms+value('carrierFee'), mmsRate=baseMms+value('mmsFee');
    const sms=segments*smsRate, mms=media*mmsRate, voice=minutes*minute;
    const speech=totals.tts.sent*value('ttsChars')*.000006;
    if(currentChannel) {
      const id=currentChannel.id;
      const costs={sms:totals.sms.sent*value('parts')*smsRate,
        audio_sms:totals.audio_sms.sent*(link?smsRate:mmsRate), call:recorded*minute,
        tts:spoken*minute+speech,mms:totals.mms.sent*mmsRate};
      const callTime=tr('Минут связи за месяц — ','Monthly call minutes — ');
      const notes={sms:tr('Частей SMS за месяц — ','Monthly SMS segments — ')+nf.format(totals.sms.sent*value('parts')),
        audio_sms:tr('Плановая оценка. Способ доставки зависит от настроек сервиса.',
          'Estimate only. Delivery depends on your service settings.'),
        call:tr('Готовая запись · ','Recording · ')+callTime+nf.format(recorded),
        tts:callTime+nf.format(spoken)+tr(' · Озвучка — ',' · Text-to-speech — ')+usd(speech),
        mms:tr('Одна отправка — одно MMS с изображением.','Each send counts as one picture MMS.')};
      $('channelAmount').textContent=tr('Отправок в месяц — ','Monthly sends — ')+nf.format(totals[id].sent);
      $('channelNote').textContent=notes[id]+tr(' · До скидок и резерва — ',' · Before discounts and reserve — ')+usd(costs[id]);
    }
    const contacts=totals.sms.district, windowTime=value('windowMinutes');
    const calls=Math.max(totals.call.district,totals.tts.district);
    const concurrent=Math.max(totals.call.district*Math.min(1,value('recordMinutes')/windowTime),
      totals.tts.district*Math.min(1,value('callMinutes')/windowTime));
    $('capacity').innerHTML=row(tr('Получатели SMS','SMS recipients'),nf.format(contacts))+
      row(tr('Частей SMS в секунду','SMS segments per second'),nf.format(Math.ceil(contacts*value('parts')/(60*windowTime))))+
      row(tr('Звонков в секунду','Calls per second'),nf.format(Math.ceil(calls/(60*windowTime))))+
      row(tr('Одновременные звонки','Concurrent calls'),nf.format(Math.ceil(concurrent)));
    return {sms,mms,voice,speech,minutes,eligible:segments*baseSms+media*baseMms+voice};
  }

  // Forecast paid questions only. The daily token limits are guidance, not consumption.
  const inputTokens=2000, outputTokens=500, imageTokens=2500;
  const plural=new Intl.PluralRules(language);
  function tokenCount(n) {
    const form=plural.select(Math.round(n));
    return nf.format(n)+' '+tr({one:'токен',few:'токена'}[form] || 'токенов',form==='one'?'token':'tokens');
  }
  function showAiLimits(perPerson=0, staffTotal=0, siteWork=0, siteOff=0) {
    const limit=id=>invalidField($(id)) ? null : value(id);
    const progress=(load,cap)=>nf.format(load)+(cap ? tr(' из ',' of ')+nf.format(cap) : cap===0 ? tr(' · без лимита',' · unlimited') : '');
    const group=(type,rows,individual,total)=>{
      const personal=limit(type+'Limit'), shared=limit(type+'TotalLimit');
      const warnings=[];
      if (shared && personal>shared) warnings.push(tr(
        'Личный лимит выше общего. Доступно не более '+tokenCount(shared)+' в сутки.',
        'The individual limit exceeds the shared limit of '+tokenCount(shared)+' per day.'));
      if (personal && individual>personal) warnings.push(type==='aiStaff'
        ? tr('Прогноз на сотрудника выше личного лимита.','Expected usage per staff member exceeds the individual limit.')
        : tr('На один вопрос с ответом нужно около '+nf.format(individual)+' токенов.',
          'One question and answer use about '+tokenCount(individual)+'.'));
      if (shared && total>shared) warnings.push(tr(
        'Прогноз выше общего лимита на '+tokenCount(total-shared)+' в сутки.',
        'Expected usage exceeds the shared limit by '+tokenCount(total-shared)+' per day.'));
      return rows.map(([label,load,cap=shared])=>row(label,progress(load,cap))).join('')+
        '<small id="'+type+'LimitNote"'+(warnings.length?'':' hidden=""')+'>'+warnings.join(' ')+'</small>';
    };
    const work=calendarMode() && value('aiDays')>0;
    const off=calendarMode() && value('aiDays')<365;
    const staffRows=work ? [[tr('Сотрудник · рабочий день','Per staff member · workday'),perPerson,limit('aiStaffLimit')],
      [tr('Все сотрудники · рабочий день','All staff · workday'),staffTotal]] : [];
    const siteRows=[];
    if (work) siteRows.push([tr('Сайт · рабочий день','Website · workday'),siteWork]);
    if (off) siteRows.push([tr('Сайт · нерабочий день','Website · non-workday'),siteOff]);
    // Visitor traffic is aggregate. Only a single question can be attributed to an individual.
    const sitePeak=Math.max(siteWork,siteOff);
    const rows=group('aiStaff',staffRows,perPerson,staffTotal)+
      group('aiVisitor',siteRows,sitePeak?inputTokens+outputTokens:0,sitePeak);
    const box=$('aiLimitRows');
    if (box.innerHTML!==rows) box.innerHTML=rows;
  }
  function chatForecast(daily) {
    const input=inputTokens, output=outputTokens;
    const unit=(input*.10+output*.50)/1e6;
    if (!calendarMode()) {
      const monthly=value('aiRequests');
      showAiLimits();
      $('aiMethod').textContent=tr('К расходам на чат и переводы добавляем резерв и округляем ставку вверх до цента.',
        'We add the reserve to chat and translation costs, then round up to the nearest cent.');
      return {monthly, cost:monthly*unit};
    }
    const days=value('aiDays'), off=365-days;
    const staff=daily?.active??value('aiStaff'), questions=value('aiQuestions');
    const workDay=daily?.work??value('aiSiteWork'), dayOff=daily?.off??value('aiSiteOff');
    const staffYear=days*staff*questions;
    const siteYear=days*workDay+off*dayOff;
    const extraInput=imageTokens*value('aiScreens')/100;
    const annualCost=(staffYear+siteYear)*unit+staffYear*extraInput*.10/1e6;
    $('aiDaysOff').textContent=tr('Каникулы, праздники и выходные — '+off+' дн.',
      'School breaks, holidays and weekends — '+off+(off===1?' day.':' days.'));
    const annualQuestions=tr('· вопросов за год — ','· annual questions — ');
    $('aiStaffTotal').textContent=annualQuestions+nf.format(staffYear);
    $('aiSiteTotal').textContent=annualQuestions+nf.format(siteYear);
    $('aiMethod').textContent=tr(
      'Расходы на чат за год делим на 12, прибавляем переводы за месяц и добавляем резерв. Ставку округляем вверх до целого доллара.',
      'We divide annual chat costs by 12, add monthly translation costs and apply the reserve. We round the rate up to the nearest dollar.');
    const perPerson=staffYear?questions*(input+output+extraInput):0;
    showAiLimits(perPerson,staff*perPerson,days?workDay*(input+output):0,off?dayOff*(input+output):0);
    return {monthly:(staffYear+siteYear)/12, cost:annualCost/12};
  }

  function aiForecast(daily) {
    const chat=chatForecast(daily);
    // One measured price covers every language version of one new image.
    const volume=value('aiImages');
    const images=volume===0?0:volume*Math.round(value('aiImagePrice')*100)/100;
    return {monthly:chat.monthly,chat:chat.cost,images,cost:chat.cost+images};
  }

  const withReserve=amount=>Math.ceil(amount*(100+value('bufferPct'))-1e-8);
  function aiCents(cost) {
    const cents=withReserve(cost);
    return calendarMode()?Math.ceil(cents/100)*100:cents;
  }
  let scenarios;
  function calculate(schools,reaches,daily) {
    const delivery=showTraffic(traffic(schools,reaches));
    const numbers=$('senderPlan').value==='district'?1:schools;
    const campaigns=$('senderPlan').value==='independent'?schools:1;
    const ai=aiForecast(daily);
    const phone=rental(numbers)+numbers*.10+campaigns*10;
    const regular=delivery.sms+delivery.mms+delivery.voice+delivery.speech+phone+value('otherTel');
    const eligible=delivery.eligible+rental(numbers);
    const growth=regular-eligible+Math.max(2000,eligible*.85);
    const reserve=value('bufferPct');
    const phoneCents=amount=>withReserve(amount/schools);
    const tel=$('growth').checked?growth:regular;
    const quote={ai:aiCents(ai.cost),phone:phoneCents(tel)};
    scenarios=[
      [tr('Telnyx · оплата по объёму','Telnyx · pay as you go'),phoneCents(regular)],
      ['Telnyx Growth',phoneCents(growth)]
    ];
    $('aiBreakdown').innerHTML=row(tr('Запросов в чате за год на школу','Annual chat requests per school'),nf.format(ai.monthly*12))+
      row(tr('Чат · запросов в месяц — ','Chat · monthly requests — ')+nf.format(ai.monthly),usd(ai.chat))+
      row(tr('Перевод изображений за месяц','Monthly image translations'),usd(ai.images))+
      row(tr('Расходы на школу в месяц','Monthly cost per school'),usd(ai.cost))+
      row(tr('С резервом '+reserve+'%','With '+reserve+'% reserve'),usd(ai.cost*(100+reserve)/100));
    $('aiImageBreakdown').innerHTML=row(tr('На школу за месяц','Per school per month'),usd(ai.images))+
      row(tr('На школу за год','Per school per year'),usd(ai.images*12))+
      (schools===1?'':row(tr('Все школы за месяц','All schools per month'),usd(ai.images*schools))+
        row(tr('Все школы за год','All schools per year'),usd(ai.images*schools*12)));
    $('trafficTotals').innerHTML=row('SMS',usd(delivery.sms))+row('MMS',usd(delivery.mms))+
      row(tr('Звонки · ','Calls · ')+nf.format(Math.ceil(delivery.minutes))+tr(' мин',' min'),usd(delivery.voice))+
      row(tr('Озвучка','Text-to-speech'),usd(delivery.speech))+row(tr('Номера и кампании','Numbers and campaigns'),usd(phone))+
      (value('otherTel')?row(tr('Другие расходы','Other costs'),usd(value('otherTel'))):'')+
      ($('growth').checked?row(tr('Разница по Growth','Growth plan adjustment'),usd(growth-regular)):'');
    $('poolNote').hidden=numbers<50 || campaigns!==1;
    $('telBreakdown').textContent=tr('Весь округ · ','Districtwide · ')+usd(tel)+tr(' в месяц до резерва',' per month before reserve');
    return quote;
  }
  function compare({selected,invalid,schools,config,rate,extrasMonthlyCents,extrasAnnualCents}) {
    const district=DISTRICTS.find(d=>d.id===$('district').value);
    $('usageDistrict').textContent=district?.name || t('genericOption');
    $('usageCounts').textContent=t('genericSubtitle',{schools:nf.format(schools),students:nf.format(config.students)});
    $('usageRate').textContent=rateMoney(rate)+tr(' за ученика в год',' per student per year');
    $('usageTotal').textContent=invalid.length?'—':money(extrasAnnualCents/100);
    const ai=selected.find(service=>service.key==='extraAi');
    const scope=nf.format(schools)+' '+t('serviceSchool_'+plural.select(schools));
    $('aiTotals').innerHTML=row(scope+tr(' · за месяц',' · monthly'),invalid.length?'—':money((ai?.monthlyCents??0)/100))+
      row(scope+tr(' · за год',' · annual'),invalid.length?'—':money((ai?.annualCents??0)/100));
    const monthly=selected.filter(service=>!service.oneTime && !service.yearly);
    const fixed=selected.filter(service=>service.oneTime || service.yearly);
    $('monthlyBudget').innerHTML=invalid.length?tr('Проверьте ставки.','Check the rates.'):
      fixed.map(service=>row(t(service.key)+(service.yearly?tr(' за год',' · annual'):tr(' · разово',' · one-time')),usd(service.annualCents/100))).join('')+
      monthly.map(service=>row(service.key==='extraSupport'?'Telnyx':t(service.key),usd(service.monthlyCents/100))).join('')+
      row(tr('Ежемесячные услуги по всем школам','Monthly services for all schools'),usd(extrasMonthlyCents/100));
    const comparison=$('planComparison');
    comparison.parentElement.hidden=!!invalid.length || !scenarios || !selected.some(s=>s.key==='extraSupport');
    $('usageEmpty').hidden=!comparison.parentElement.hidden;
    $('usageEmpty').textContent=invalid.length || !scenarios ?
      tr('Проверьте значения полей.','Check the field values.') : tr('Telnyx отключён.','Telnyx is off.');
    if (comparison.parentElement.hidden) return;
    comparison.innerHTML=scenarios.map(([name,tel])=>{
      const total=selected.reduce((sum,item)=>{
        if (item.key==='extraSupport') return sum+tel*item.quantity*12;
        return sum+item.annualCents;
      },0);
      return row(name,usd(total/100));
    }).join('');
  }
  // Annual totals must remain exact in cents. Report the contributing input,
  // not the derived rate, which the next render would overwrite.
  function overflowSource({ai,phone},schools,reaches) {
    const safe=cents=>Number.isSafeInteger(cents*schools*12);
    if (safe(ai+phone)) return null;
    if (safe(ai) && safe(phone) && (manual.size || !$('extraAi').checked || !$('extraSupport').checked)) return null;
    if (!safe(ai) || (safe(phone) && ai>=phone)) {
      return value('aiImagePrice')>value('aiImages')?$('aiImagePrice'):$('aiImages');
    }
    let largest=0, source=null;
    for (const {id} of channels) {
      for (const [group] of groups) {
        const field=$(fieldId(id,group,0));
        if (field.disabled) continue;
        const sends=(reaches.get(field) ?? field.valueAsNumber*schools)*value(fieldId(id,group,1));
        if (sends>largest) {
          largest=sends;
          source=field;
        }
      }
    }
    return source;
  }
  function update(schools,students) {
    // A change to any factor, including school count, can resolve a prior overflow.
    if (overflowField) {
      overflowField.setCustomValidity('');
      overflowField=null;
    }
    const counts=syncPopulation(schools,students);
    const daily=syncAi(schools,counts);
    const reaches=syncRecipients(schools,counts);
    let bad=firstError(pricingControls);
    scenarios=null;
    let quote=bad?null:calculate(schools,reaches,daily);
    if (quote) overflowField=overflowSource(quote,schools,reaches);
    if (overflowField) {
      bad=overflowField;
      bad.setCustomValidity(validationText(bad));
      quote=scenarios=null;
    }
    for (const tab of tabs) tab.classList.toggle('has-error',!!pane(tab).querySelector(':invalid'));
    for (const details of box.querySelectorAll('details')) details.classList.toggle('has-error',!!details.querySelector(':invalid'));
    for (const editor of editors) {
      const button=$('channel-'+editor.dataset.channel);
      const error=!!bad && !!editor.querySelector(':invalid');
      button.classList.toggle('has-error',error);
      button.setAttribute('aria-invalid',String(error));
      if(bad) {
        button.removeAttribute('aria-label');
        $('runs-'+editor.dataset.channel).textContent='—';
        $('sent-'+editor.dataset.channel).textContent=error?tr('Ошибка','Error'):'—';
      }
    }
    // Preserve agreed amounts without freezing rates that still reproduce exactly.
    if (checkLegacyRates) {
      for (const [key,input] of Object.entries(rates)) {
        const cents=Math.round(readDecimal(input.id)*100);
        if (Number.isFinite(cents) && cents!==quote?.[key]) manual.add(key);
      }
      checkLegacyRates=false;
    }
    const auto=Object.keys(rates).filter(key=>!custom(key));
    const invalid=bad && auto.some(key=>$(rates[key].id.replace('Rate','')).checked);
    $('usageBadge').textContent=bad?tr('Проверьте нагрузку','Check usage'):
      (manual.size?tr('Вручную · ','Manual · ')+[...manual].map(k=>plans[k]).join(', '):
        tr('Резерв '+value('bufferPct')+'%',value('bufferPct')+'% reserve'));
    for(const [key,input] of Object.entries(rates)){
      if (!custom(key)) input.value=quote?(quote[key]/100).toFixed(2):'';
      const on=$(input.id.replace('Rate','')).checked;
      const label=on?rateMoney(readDecimal(input.id))+tr(' за школу в месяц',' per school per month'):tr('отключён','off');
      $(key+'Plan').textContent=(key==='phone'?'Telnyx · ':'')+label+(custom(key)?tr(' · вручную',' · manual'):'');
      const button=$(key+'Auto');
      button.hidden=!custom(key) || !quote;
      if(!button.hidden) button.textContent=tr('Применить расчётную ставку '+plans[key],
        'Apply estimated '+plans[key]+' rate')+' · '+usd(quote[key]/100);
    }
    for(const id of ['aiBreakdown','aiImageBreakdown','aiLimitRows','aiDaysOff','aiStaffTotal','aiSiteTotal','channelAmount','channelNote','trafficTotals','telBreakdown','capacity']) $(id).hidden=!!bad;
    return invalid?bad:null;
  }
  for(const [key,input] of Object.entries(rates)){
    input.addEventListener('input',()=>manual.add(key));
    $(key+'Auto').onclick=()=>{manual.delete(key);input.dispatchEvent(new Event('rate:auto'));render();};
  }
  $('district').addEventListener('change',()=>countOverrides.clear(),true);
  $('staffAuto').onclick=()=>{countOverrides.delete($('staffCount'));render();};
  $('aiLoadAuto').onclick=()=>{resetCounts($('aiCalendar'));render();};
  for (const editor of editors) {
    const id=editor.dataset.channel;
    $('audience-'+id).oninput=()=>resetCounts(editor);
    $('reachAuto-'+id).onclick=()=>{resetCounts(editor);render();};
  }
  box.addEventListener('input',({target})=>{
    if (target.hasAttribute('data-auto')) countOverrides.add(target);
    render();
  });
  box.addEventListener('focusout',({target})=>{
    if (target.hasAttribute('data-auto') && !target.value && !target.validity.badInput) {
      countOverrides.delete(target);
      render();
    }
  });
  $('resetUsage').onclick=()=>{reset();render();};
  return {update,compare,capture,restore,reset,open,firstError,validationText};
})();
