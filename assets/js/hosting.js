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
  // Hostinger US, 24-month renewal, cents per month. Always one district KVM 8.
  const rates={1:1199,2:1499,8:4999};
  const plans=[
    {id:'individual',size:1,kvm:1},
    {id:'group10',size:10,kvm:2},
    {id:'group32',size:32,kvm:8},
    {id:'shared',size:Infinity,kvm:8},
  ];
  const standard=plans.find(p=>p.id==='group32');
  const step=25000;
  const plural=new Intl.PluralRules(language);
  const schoolWord=n=>tr(({one:'школа',few:'школы',many:'школ'})[plural.select(n)],n===1?'school':'schools');
  let plan=standard, manual=false, count=1;
  function byCapacity(size) {
    return plans.find(p=>p.size===size) || {id:'custom',size};
  }
  function quote(p,schools) {
    const servers=Math.max(1,Math.ceil(schools/p.size));
    const min=Math.floor(schools/servers), max=Math.ceil(schools/servers);
    // Custom limits use the smallest preset sized for the busiest server.
    const kvm=p.kvm ?? plans.find(tier=>tier.size>=max).kvm;
    const cost=(servers*rates[kvm]+rates[8])*12;
    const spread=min===max ? nf.format(max) : nf.format(min)+'–'+nf.format(max);
    const allocation=spread+' '+schoolWord(max)+tr(' на сервер',' per server');
    return {servers,kvm,max,allocation,cost,annual:Math.ceil(cost/step)*step};
  }
  function update(schools) {
    count=schools;
    const {servers,kvm,allocation,cost,annual}=quote(plan,schools);
    if (!manual) field.value=String(annual/100);
    $('hostingMode').textContent=manual?tr('Вручную','Manual'):tr('Авто · ','Auto · ')+(servers+1)+' VPS';
    const actual=dollarsAndCents.format(cost/100), rounded=money(annual/100);
    help.title=(manual?tr('Сумма задана вручную. ','Amount entered manually. '):'')+allocation+' · '+servers+' × KVM '+kvm+tr(
      ' + сервер округа. Расходы — '+actual+', с округлением — '+rounded+' в год.',
      ' plus a district server. Annual cost of '+actual+' rounds up to '+rounded+'.');
    help.setAttribute('aria-label',tr('Расчёт хостинга. ','Hosting estimate. ')+help.title);
  }
  function capture() {
    const saved={annualDistrict:storedNumber(field),plan:plan.id,manual};
    if (plan.id==='custom') saved.capacity=plan.size;
    return saved;
  }
  function save() {
    try { localStorage.setItem(storageKey,JSON.stringify(capture())); } catch {}
  }
  function restore(entry,preserve=false) {
    const district=DISTRICTS.find(d=>d.id===$('district').value);
    const schools=district?.schools ?? Number($('schools').value);
    plan=entry?.plan==='custom' && Number.isSafeInteger(entry.capacity) && entry.capacity>0
      ? byCapacity(entry.capacity) : plans.find(p=>p.id===entry?.plan) || standard;
    const previous=readDecimal(field.id,String(entry?.monthlyPerSchool ?? entry?.monthly ?? entry?.rate));
    let amount=readDecimal(field.id,String(entry?.annualDistrict));
    if (!Number.isFinite(amount) && Number.isFinite(previous) && (preserve || previous!==20)) {
      amount=Math.round(previous*100)*schools*12/100;
    }
    manual=Number.isFinite(amount) && (entry?.manual!==false ||
      (preserve && Math.round(amount*100)!==quote(plan,schools).annual));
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
  field.addEventListener('input',()=>{
    manual=true;
    if (Number.isFinite(readDecimal(field.id))) save();
  });
  const list=$('hostingPlans'), capacity=$('hostingCapacity');
  let choices=[];
  function selected() {
    const id=list.querySelector(':checked').value;
    return choices.find(p=>p.id===id);
  }
  function showPlans(active) {
    // A shared KVM 8 and the 32-school preset can describe the exact same VPS.
    // Keep the chosen policy when collapsing equivalent rows for a small district.
    const rows=new Map();
    for (const p of [active,...plans]) {
      const q=quote(p,count), key=q.servers+'-'+q.kvm;
      if (!rows.has(key)) rows.set(key,{p,...q});
    }
    const sorted=[...rows.values()].sort((a,b)=>b.servers-a.servers || a.kvm-b.kvm);
    choices=sorted.map(row=>row.p);
    list.innerHTML=sorted.map(({p,servers,kvm,allocation,cost})=>
      '<label><input type="radio" name="hostingPlan" value="'+p.id+'"'+(p===active?' checked':'')+'>'+
      '<span>'+allocation+'</span><span>'+nf.format(servers)+' × KVM '+kvm+'</span><b>'+
      dollarsAndCents.format(cost/100)+'</b></label>'
    ).join('');
    preview();
  }
  function preview() {
    const p=selected();
    const {servers,kvm,max,cost,annual}=quote(p,count);
    const limit=Math.min(count,p.size);
    capacity.value=limit;
    capacity.style.setProperty('--filled',((limit-1)/Math.max(1,count-1)*100)+'%');
    $('hostingLess').disabled=limit===1;
    $('hostingMore').disabled=limit===count;
    $('hostingLimit').textContent=nf.format(limit);
    $('hostingQuote').textContent=money(annual/100);
    const actual=dollarsAndCents.format(cost/100), increment=money(step/100);
    const schoolCost=servers+' × '+dollarsAndCents.format(rates[kvm]*12/100);
    const districtCost=dollarsAndCents.format(rates[8]*12/100);
    $('hostingRounding').textContent=tr('Округляем '+actual+' вверх с шагом '+increment+'.',
      'We round '+actual+' up in '+increment+' increments.');
    $('hostingDistrict').textContent=tr(
      'Школы — '+schoolCost+' в год. В сумму включён отдельный сервер округа KVM 8 за '+districtCost+' в год.',
      'Schools — '+schoolCost+' per year. The total includes a separate district KVM 8 at '+districtCost+' per year.');
    const heavy=max>standard.size;
    $('hostingLoadNote').classList.toggle('hosting-high-load',heavy);
    $('hostingLoadNote').textContent=heavy
      ? tr('Более '+standard.size+' школ на сервере. До согласования проверьте пиковую нагрузку.',
        'More than '+standard.size+' schools per server. Test peak loads before committing.')
      : tr('Вместимость сервера нужно проверить по объёму данных и пиковой нагрузке.',
        'Verify server capacity against data volume and peak traffic.');
  }
  help.onclick=()=>{
    const district=DISTRICTS.find(d=>d.id===$('district').value);
    $('hostingScope').textContent=(district?.name || tr('Индивидуальный расчёт','Custom estimate'))+' · '+
      tr('Школьных сайтов — '+nf.format(count),nf.format(count)+(count===1?' school website':' school websites'));
    $('hostingAdjust').hidden=count===1;
    capacity.max=count;
    showPlans(plan);
    dialog.showModal();
    dialog.querySelector('.hosting-body').scrollTop=0;
    list.querySelector(':checked').focus({preventScroll:true});
  };
  capacity.oninput=()=>showPlans(byCapacity(Number(capacity.value)));
  $('hostingLess').onclick=()=>{ capacity.stepDown(); capacity.oninput(); };
  $('hostingMore').onclick=()=>{ capacity.stepUp(); capacity.oninput(); };
  list.onchange=preview;
  $('hostingClose').onclick=()=>dialog.close();
  $('hostingApply').onclick=()=>{
    plan=selected();
    manual=false;
    dialog.close();
    render();
    save();
  };
  return {update,capture,restore,load,reset};
})();
