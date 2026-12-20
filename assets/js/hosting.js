'use strict';

// Legacy estimates stored USD per school per month. Keys use integer cents.
function annualHostingEstimateKey(key) {
  try {
    const parts=JSON.parse(key);
    const entry=parts.at(-1).find(([id])=>id==='extraStorage');
    if (entry) entry[1]*=12*parts[1];
    return JSON.stringify(parts);
  } catch { return key; }
}
function annualHostingDealKey(key) {
  try {
    const parts=JSON.parse(key);
    parts[0]=annualHostingEstimateKey(parts[0]);
    return JSON.stringify(parts);
  } catch { return key; }
}

const hostingBudget=(()=>{
  const field=$('extraStorageRate'), dialog=$('hostingDialog'), help=$('hostingHelp');
  const storageKey='md.deal.hosting.v1';
  // https://www.hostinger.com/vps-hosting — US renewal in cents/month for
  // 24 months. The legacy limits only restore old manual configurations.
  const tiers=[
    {id:'individual',legacyLimit:1, kvm:1,monthly:1199,ram:4, disk:50, traffic:4},
    {id:'group10',  legacyLimit:10,kvm:2,monthly:1499,ram:8, disk:100,traffic:8},
    {id:'group20',  legacyLimit:20,kvm:4,monthly:2899,ram:16,disk:200,traffic:16},
    {id:'group32',  legacyLimit:32,kvm:8,monthly:4999,ram:32,disk:400,traffic:32},
  ];
  // Internal planning assumptions, not telemetry. See README for the workload.
  // A school and a district each use one CMS instance on a shared VPS stack.
  const target=$('hostingTarget'), siteBuffer=50;
  const minLoad=Number(target.min), maxLoad=Number(target.max), defaultLoad=Number(target.defaultValue);
  let targetLoad=defaultLoad;
  // Provisioned RAM includes the public site, admin panel and its share of
  // the VPS services. Do not add it to estimated memory use.
  const ramPerSite=3;
  const budgets=[
    {key:'kvm', label:'vCPU',base:0,  estimate:0.25},
    {key:'ram', label:'RAM', base:1.5,estimate:0.75},
    {key:'disk',label:'NVMe',base:10, estimate:10},
  ].map(item=>({...item,perSite:item.estimate*(100+siteBuffer)/100}));
  const decimal=new Intl.NumberFormat(language,{maximumFractionDigits:3});
  function resourcePlan(tier,sites) {
    const loads=budgets.map(({key,label,base,perSite})=>{
      const used=base+sites*perSite;
      return {label,base,perSite,used,total:tier[key],percent:100*used/tier[key]};
    });
    const mean=loads.reduce((sum,item)=>sum+item.percent,0)/loads.length;
    return {loads,mean,overLimit:loads.some(item=>item.percent>maxLoad)};
  }
  // Invert the same per-resource forecast used by the Apply button.
  function resourceCapacity(tier) {
    return Math.floor(Math.min(...budgets.map(({key,base,perSite})=>
      (tier[key]*maxLoad/100-base)/perSite)));
  }
  // A low average must not hide a saturated resource. Compare before rounding.
  function targetSites(tier,goal) {
    let sites=Math.floor(tier.ram/ramPerSite);
    while (sites>0) {
      const {mean,overLimit}=resourcePlan(tier,sites);
      if (mean<=goal && !overLimit) break;
      sites--;
    }
    return sites;
  }
  const standard={id:'auto'};
  function automaticTier(sites,goal) {
    // Minimize the VPS count, then choose the smallest model that fits.
    const servers=Math.ceil(sites/targetSites(tiers.at(-1),goal));
    return tiers.find(tier=>servers*targetSites(tier,goal)>=sites);
  }
  const include=$('includeDistrictSite');
  const usd=cents=>dollarsAndCents.format(cents/100);
  const scopeKey=schools=>$('district').value+'|'+schools;
  const plural=new Intl.PluralRules(language);
  const siteWord=n=>tr(({one:'сайт',few:'сайта',many:'сайтов'})[plural.select(n)],n===1?'site':'sites');
  const loadLabel=q=>(q.overTarget && q.load===q.goal?'>':'')+nf.format(q.load)+'%';
  function showLoadState(element,q) {
    element.classList.toggle('hosting-high-load',q.overLimit);
    element.classList.toggle('hosting-over-target',!q.overLimit && q.overTarget);
  }
  function budgetHint(tier,q) {
    const slots=q.recommended+' '+siteWord(q.recommended);
    if (q.recommended===Math.floor(tier.ram/ramPerSite))
      return tr('Ориентир автоподбора — '+slots+' на VPS по '+ramPerSite+' ГБ RAM на сайт.',
        'Auto sizing allows '+ramPerSite+' GB of RAM per site, up to '+slots+' on this VPS.');
    return tr('При цели '+q.goal+'% — '+slots+' на VPS. Запас в прогнозе на сайт — '+siteBuffer+'%.',
      'At a '+q.goal+'% target · '+slots+' per VPS. Per-site forecast includes a '+siteBuffer+'% buffer.');
  }
  let plan=standard, manual=false, count=1, agreed=null;
  let placement='none', districtId='', legacyScope=null;
  let settings={}, draft;
  const poolSize=schools=>schools+(placement==='shared'?1:0);
  const serverInput=$('hostingServers');
  // Recheck the applied configuration when the district site is toggled.
  // Keep the saved selection intact so unchecking it restores the original quote.
  function appliedSelection() {
    let active=plan;
    const choices={...settings};
    const current=settings[plan.kvm];
    if (current?.servers) {
      const minimum=Math.ceil(poolSize(count)/resourceCapacity(plan));
      if (current.servers<minimum)
        choices[plan.kvm]={servers:Math.min(count,minimum)};
    }
    let estimate=quote(active,count,choices);
    if (districtId && estimate.overLimit) {
      active=standard;
      estimate=quote(active,count,choices);
    }
    return {active,choices,estimate};
  }
  function quote(p,schools,choices,goal=targetLoad) {
    const sites=poolSize(schools);
    const tier=p.kvm ? p : automaticTier(sites,goal);
    const {kvm,monthly}=tier;
    const recommended=targetSites(tier,goal);
    // Show the one-site comparison even if this model cannot meet the goal.
    const requested=choices[p.kvm]?.servers ?? Math.ceil(sites/Math.max(1,recommended));
    // A district website adds load, but the server ceiling is always the school count.
    const servers=Math.min(requested,schools);
    const min=Math.floor(sites/servers), max=Math.ceil(sites/servers);
    const {loads,mean,overLimit}=resourcePlan(tier,max);
    const load=Math.round(mean);
    const overTarget=mean>goal;
    const lowRam=tier.ram<max*ramPerSite;
    const district=placement==='separate' ? tiers[0] : null;
    const poolCost=servers*monthly*12;
    const districtCost=district ? district.monthly*12 : 0;
    const annual=poolCost+districtCost;
    const spread=min===max ? nf.format(max) : nf.format(min)+'–'+nf.format(max);
    const allocation=spread+' '+siteWord(max);
    return {sites,servers,kvm,spread,peakSites:max,load,loads,overTarget,overLimit,lowRam,goal,recommended,
      allocation,monthly,poolCost,district,districtCost,annual};
  }
  function update(schools) {
    if (count!==schools || districtId!==$('district').value) {
      settings={};
      plan=standard;
    }
    count=schools;
    serverInput.max=count;
    if (districtId!==$('district').value) {
      districtId=$('district').value;
      placement=districtId?'shared':'none';
    }
    if (legacyScope!==scopeKey(schools)) legacyScope=null;
    $('districtSiteOption').hidden=!districtId;
    include.checked=placement!=='none';
    const {servers,kvm,allocation,district,annual}=appliedSelection().estimate;
    if (agreed && agreed.scope!==scopeKey(schools)) agreed=null;
    if (!manual) field.value=String((agreed?.cents ?? annual)/100);
    $('hostingMode').textContent=manual?tr('Вручную','Manual'):agreed?tr('Из расчёта','Saved rate'):
      tr('Авто · ','Auto · ')+(district?servers+1:servers)+' VPS';
    help.title=allocation+tr(' на сервер',' per server')+' · '+servers+' × KVM '+kvm+
      (district?tr(' + округ',' + district')+' (KVM '+district.kvm+')':'')+
      tr('. Авторасчёт — ','. Estimate — ')+usd(annual)+tr(' в год.',' per year.');
    help.setAttribute('aria-label',tr('Расчёт хостинга. ','Hosting estimate. ')+help.title);
  }
  function capture() {
    const saved={annualDistrict:storedNumber(field),plan:plan.id,targetLoad,manual,districtId,schools:count,placement,legacyScope};
    if (plan.kvm) saved.kvm=plan.kvm;
    if (Object.keys(settings).length) saved.settings=settings;
    return saved;
  }
  function save() {
    try { localStorage.setItem(storageKey,JSON.stringify(capture())); } catch {}
  }
  function restore(entry,preserve=false) {
    targetLoad=Number.isInteger(entry?.targetLoad) && entry.targetLoad>=minLoad && entry.targetLoad<=maxLoad
      ? entry.targetLoad : defaultLoad;
    const district=DISTRICTS.find(d=>d.id===$('district').value);
    const schools=district?.schools ?? Number($('schools').value);
    districtId=district?.id || '';
    legacyScope=preserve && entry && (!entry.placement || entry.legacyScope===scopeKey(schools)) ? scopeKey(schools) : null;
    placement=!district?'none':entry?.districtId===districtId && ['none','shared','separate'].includes(entry.placement)
      ? entry.placement : legacyScope?'separate':'shared';
    const sameScope=(entry?.districtId===undefined || entry.districtId===districtId) &&
      (entry?.schools===undefined || entry.schools===schools);
    count=schools;
    plan=standard;
    settings={};
    if (sameScope && entry) {
      const explicit=tiers.find(t=>t.kvm===entry.kvm);
      if (explicit) plan=explicit;
      else if (entry.plan==='shared' || (entry.plan==='custom' && Number.isSafeInteger(entry.capacity) && entry.capacity>0)) {
        // Migrate pre-KVM quotes once to a model and VPS count.
        const sites=poolSize(schools);
        const original=entry.plan==='shared' ? 1 : Math.ceil(sites/entry.capacity);
        const peak=Math.ceil(sites/original);
        plan=tiers.find(t=>peak<=t.legacyLimit) || tiers.at(-1);
        settings[plan.kvm]={servers:Math.min(original,schools)};
      }
      for (const {kvm} of tiers) {
        const servers=entry.settings?.[kvm]?.servers;
        if (Number.isSafeInteger(servers) && servers>=1)
          settings[kvm]={servers:Math.min(servers,schools)};
      }
    }
    const previous=readDecimal(field.id,String(entry?.monthlyPerSchool ?? entry?.monthly ?? entry?.rate));
    let amount=readDecimal(field.id,String(entry?.annualDistrict));
    if (!Number.isFinite(amount) && Number.isFinite(previous) && (preserve || previous!==20)) {
      amount=Math.round(previous*100)*schools*12/100;
    }
    manual=Number.isFinite(amount) && entry?.manual!==false;
    // Honour an older linked quote until its scope changes or the agent reprices it.
    const cents=Math.round(amount*100);
    agreed=preserve && !manual && entry?.enabled!==false && Number.isFinite(cents) &&
      cents!==appliedSelection().estimate.annual ? {scope:scopeKey(schools),cents} : null;
    if (manual) field.value=String(amount);
    update(schools);
  }
  function load() {
    try {
      restore(JSON.parse(localStorage.getItem(storageKey)) ||
        {monthlyPerSchool:localStorage.getItem('md.deal.addons.v1.extraStorageRate')});
    } catch { restore(); }
  }
  function reset() {
    restore();
    save();
  }
  let priorRate;
  field.addEventListener('focus',()=>{
    if (Number.isFinite(readDecimal(field.id))) priorRate={agreed,legacyScope,manual};
  });
  field.addEventListener('input',event=>{
    if (event.detail?.restore && priorRate) {
      ({agreed,legacyScope,manual}=priorRate);
    } else {
      agreed=null;
      legacyScope=null;
      manual=true;
    }
    if (Number.isFinite(readDecimal(field.id))) save();
  });
  include.onchange=()=>{
    placement=include.checked?'shared':'none';
    legacyScope=agreed=null;
    render();
    save();
  };
  const list=$('hostingPlans');
  const tips=dialogTips(dialog,{width:434,center:true});
  // Compare a single VPS with the same busiest-server forecast used in its row.
  function serverDetails(tier,q) {
    const {kvm,monthly,ram,disk,traffic}=tier;
    const {loads,sites,servers,peakSites}=q;
    const gb=tr(' ГБ',' GB');
    const spec=(label,amount)=>'<div><dt>'+label+'</dt><dd>'+amount+'</dd></div>';
    const heading=tr('Требования для '+nf.format(sites)+(plural.select(sites)==='one'?' сайта':' сайтов'),
      'Requirements for '+nf.format(sites)+' '+siteWord(sites));
    const peak=nf.format(peakSites)+' '+siteWord(peakSites);
    const totals=loads.map(({label,base,perSite})=>
      decimal.format(sites*perSite+servers*base)+(label==='vCPU'?'':gb)+' '+label);
    const scope=servers>1
      ? '<p>'+tr('Всего на ','Total for ')+nf.format(servers)+' VPS · '+totals.join(' · ')+'</p>'+
        '<p class="hosting-peak">'+tr('Самый загруженный VPS','Busiest VPS')+' · '+peak+'</p>'
      : '';
    const resourceRows=loads.map(({label,perSite,base,used,percent})=>{
      const units=label==='vCPU'?'':','+gb;
      return '<tr><th scope="row">'+label+units+'</th>'+
        '<td>'+decimal.format(perSite*peakSites)+'</td><td>'+(base?decimal.format(base):'—')+'</td>'+
        '<td>'+decimal.format(used)+'</td><td><span class="tip-load'+(percent>maxLoad?' hosting-high-load':'')+'">'+
        '<span aria-hidden="true" style="--portion:'+Math.min(100,percent)+'%"></span>'+
        nf.format(Math.round(percent))+'%</span></td></tr>';
    }).join('');
    return '<div class="hosting-tip-title"><strong>'+tr('Сервер KVM '+kvm,'KVM '+kvm+' server')+'</strong>'+
      '<span>'+usd(monthly)+tr(' / мес.',' / mo.')+'</span></div>'+
      '<dl>'+spec(tr('Процессор','Processor'),kvm+' vCPU')+spec(tr('Память','Memory'),ram+gb+' RAM')+
      spec(tr('Диск NVMe','NVMe storage'),disk+gb)+spec(tr('Трафик','Bandwidth'),traffic+tr(' ТБ',' TB'))+'</dl>'+
      '<div class="hosting-tip-requirements"><strong>'+heading+'</strong>'+
      '<span>'+tr('Запас ','Buffer ')+siteBuffer+'%</span></div>'+
      scope+'<table aria-label="'+tr('Ресурсы на одном VPS','Resources on one VPS')+' · '+peak+'"><thead><tr>'+
      [tr('Ресурс','Resource'),peak,tr('Службы','Services'),tr('Всего','Total'),tr('Нагрузка','Load')]
        .map(text=>'<th scope="col">'+text+'</th>').join('')+'</tr></thead><tbody>'+resourceRows+'</tbody></table>'+
      '<div class="hosting-tip-total"><span>'+tr('Средняя нагрузка на этот VPS','Average load on this VPS')+
      '</span><b>'+loadLabel(q)+'</b></div>';
  }
  function makeRow(tier) {
    const {kvm}=tier;
    const id='hostingKvm'+kvm;
    const row=document.createElement('div');
    row.className='hosting-row';
    row.innerHTML='<input type="radio" name="hostingPlan" id="'+id+'" value="'+tier.id+'" '+
      'aria-labelledby="'+id+'Sites '+id+'Servers '+id+'Price" aria-describedby="'+id+'Distribution '+id+'Load">'+
      '<label for="'+id+'"><span id="'+id+'Sites"></span><small id="'+id+'Distribution"></small></label>'+
      '<span class="hosting-load" id="'+id+'Load">'+
      '<span class="hosting-load-label">'+tr('На VPS','Per VPS')+'</span>'+
      '<span class="hosting-track" aria-hidden="true"></span><span id="'+id+'Percent"></span></span>'+
      '<span class="hosting-server"><span id="'+id+'Servers"><strong id="'+id+'Count"></strong> × KVM '+kvm+'</span>'+
      '<button type="button" class="hosting-info" aria-describedby="'+id+'Tip" aria-label="'+
      tr('Характеристики KVM '+kvm,'KVM '+kvm+' specifications')+'">'+controlIcons.info+'</button></span>'+
      '<b id="'+id+'Price"></b>';
    list.append(row);
    const tip=document.createElement('div');
    tip.id=id+'Tip';
    tip.hidden=true;
    tip.className='hosting-tip';
    tip.setAttribute('role','tooltip');
    dialog.append(tip);
    tips.attach(row.querySelector('button'),tip,$(id+'Servers'));
    return {tier,tip,input:$(id),sites:$(id+'Sites'),distribution:$(id+'Distribution'),
      load:$(id+'Load'),percent:$(id+'Percent'),serverCount:$(id+'Count'),price:$(id+'Price')};
  }
  const rows=tiers.map(makeRow);
  function selected() {
    return rows.find(row=>row.input.checked);
  }
  const less=$('hostingServerLess'), more=$('hostingServerMore');
  serverInput.oninput=()=>{
    const row=selected();
    row.policy=row.tier;
    draft[row.tier.kvm]={servers:Number(serverInput.value)};
    renderRow(row);
    preview();
  };
  less.onclick=()=>{ serverInput.stepDown(); serverInput.oninput(); };
  more.onclick=()=>{ serverInput.stepUp(); serverInput.oninput(); };
  function showServers(value) {
    serverInput.value=value;
    serverInput.disabled=count===1;
    serverInput.style.setProperty('--filled',count===1?'100%':((value-1)/(count-1)*100)+'%');
    less.disabled=value===1;
    more.disabled=value===count;
    $('hostingServerCount').textContent=nf.format(value)+' / '+nf.format(count);
  }
  function renderRow(row) {
    const q=quote(row.policy,count,draft,Number(target.value));
    row.quote=q;
    row.sites.textContent=nf.format(q.sites)+' '+siteWord(q.sites);
    row.distribution.textContent=q.spread+tr(' на сервер',' per server');
    row.load.style.setProperty('--load',Math.min(100,q.load)+'%');
    showLoadState(row.load,q);
    row.percent.textContent=loadLabel(q);
    row.tip.innerHTML=serverDetails(row.tier,q);
    showLoadState(row.tip.querySelector('.hosting-tip-total'),q);
    row.serverCount.textContent=nf.format(q.servers);
    row.price.textContent=usd(q.poolCost);
  }
  function showPlans(active) {
    const district=DISTRICTS.find(d=>d.id===districtId);
    const schoolSites=({one:'школьный сайт',few:'школьных сайта',many:'школьных сайтов'})[plural.select(count)];
    const scope=nf.format(count)+' '+tr(schoolSites,count===1?'school website':'school websites');
    $('hostingTablePrice').textContent=placement==='separate' ? tr('Школы за год','Schools / year') : tr('За год','Annual cost');
    $('hostingScope').textContent=(district?.name || tr('Индивидуальный расчёт','Custom estimate'))+' · '+
      (placement==='none' ? scope : scope+tr(' + 1 сайт округа',' + 1 district website')+
        ' = '+nf.format(count+1)+' '+siteWord(count+1));
    const goal=Number(target.value);
    target.style.setProperty('--filled',(goal-minLoad)/(maxLoad-minLoad)*100+'%');
    target.setAttribute('aria-valuetext',goal+'%');
    $('hostingAuto').textContent=tr('Автоподбор до ','Auto up to ')+goal+'%';
    const current=quote(active,count,draft,goal);
    for (const row of rows) {
      row.input.checked=row.tier.kvm===current.kvm;
      row.policy=row.input.checked ? active : row.tier;
      renderRow(row);
    }
    preview();
  }
  function preview() {
    const {quote:q,tier}=selected();
    const sites=poolSize(count);
    const {servers,kvm,district,districtCost,monthly,poolCost,loads,overTarget,lowRam,annual}=q;
    $('hostingModel').textContent='KVM '+kvm;
    showServers(servers);
    $('hostingQuote').textContent=usd(annual);
    $('hostingApply').disabled=q.overLimit;
    const occupancy='<span class="hosting-occupancy">'+q.allocation+tr(' на VPS',' per VPS')+'</span>';
    const line=(label,cents,extra='')=>'<div><span>'+label+'</span>'+extra+'<b>'+usd(cents)+'</b></div>';
    $('hostingBreakdown').innerHTML=
      line((district?tr('Школы · ','Schools · '):'')+'KVM '+kvm+' · '+servers+' × '+usd(monthly)+tr(' × 12 мес.',' × 12 mo.'),poolCost,occupancy)+
      (district ? line(tr('Сервер округа · ','District server · ')+'KVM '+district.kvm+' · '+usd(district.monthly)+tr(' × 12 мес.',' × 12 mo.'),districtCost) : '');
    const note=$('hostingLoadNote');
    showLoadState(note,q);
    const metrics=loads.map(({label,percent})=>label+' '+nf.format(Math.round(percent))+'%').join(' · ');
    let hint=budgetHint(tier,q);
    if (!q.recommended && !q.overLimit) {
      hint=tr('Даже один сайт на KVM '+kvm+' превышает цель '+q.goal+'%. Выберите более мощный VPS.',
        'Even one site on KVM '+kvm+' exceeds the '+q.goal+'% target. Choose a larger VPS.');
    } else if (q.overLimit || overTarget || lowRam) {
      const needed=q.recommended ? Math.ceil(sites/q.recommended) : Infinity;
      const exceeded=loads.filter(item=>item.percent>maxLoad).map(item=>item.label).join(', ');
      const reason=q.overLimit ? tr(exceeded+' выше '+maxLoad+'%. ',exceeded+' exceeds '+maxLoad+'%. ')
        : overTarget ? tr('Среднее выше '+q.goal+'%. ','Average exceeds '+q.goal+'%. ')
        : tr('На сайт приходится меньше '+ramPerSite+' ГБ RAM. ','Less than '+ramPerSite+' GB of RAM per site. ');
      hint=reason+(needed>count
        ? tr('Выберите более мощный VPS.','Choose a larger VPS.')
        : tr('Рекомендуем ','Use ')+needed+' × KVM '+kvm+'.');
    }
    note.textContent=(district?tr('Оценка для школьного VPS · ','School VPS estimate · '):
      tr('Оценка для самого загруженного VPS · ','Busiest VPS estimate · '))+metrics+'\n'+hint;
  }
  help.onclick=()=>{
    const {active,choices}=appliedSelection();
    draft=choices;
    target.value=targetLoad;
    showPlans(active);
    dialog.showModal();
    dialog.querySelector('.hosting-body').scrollTop=0;
    list.querySelector(':checked').focus({preventScroll:true});
  };
  list.onchange=preview;
  target.oninput=$('hostingAuto').onclick=()=>{
    draft={};
    showPlans(standard);
  };
  $('hostingClose').onclick=()=>dialog.close();
  $('hostingApply').onclick=()=>{
    plan=selected().policy;
    targetLoad=Number(target.value);
    settings=draft;
    legacyScope=null;
    manual=false;
    agreed=null;
    dialog.close();
    render();
    save();
  };
  return {
    update,capture,restore,load,reset,
    get districtSite(){return !!legacyScope || placement!=='none';},
    get requiresSetup(){return !legacyScope && placement!=='none';}
  };
})();
