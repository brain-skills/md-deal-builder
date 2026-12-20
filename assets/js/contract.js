'use strict';

// The agreement editor and the calculation use a single district directory.
const DealContract = (() => {
const districts = DISTRICTS;

const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const t = tr;
const otherLanguage = language==='en'?'ru':'en';
const otherText = (ru,en) => otherLanguage==='en'?en:ru;
const safe = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pad = n => String(n).padStart(2,'0');
const fmt = n => Number(n).toLocaleString(language);
const usd = cents => cents == null ? '—' : (cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
const money = v => Math.round(Number(v || 0)*100);
function date(raw,lang=language) {
  if (!raw) return '—';
  return new Date(raw+'T00:00:00Z').toLocaleDateString(lang,{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
}
function end(start, years) {
  if (!start || !years) return '';
  const d = new Date(start+'T00:00:00Z');
  d.setUTCFullYear(d.getUTCFullYear()+Number(years));
  d.setUTCDate(d.getUTCDate()-1);
  return d.toISOString().slice(0,10);
}
const services = () => ({
  ai:t('Сервисы ИИ','AI services'), hosting:t('Хостинг','Hosting'),
  telnyx:'Telnyx', custom:t('Доработка функционала','Custom development'),
  districtApi:t('Настройка API округа','District API setup')
});
const paymentMethods = () => ({manual:t('По счёту','By invoice'),auto:t('Автоплатёж','Autopay')});
const paymentCycles = () => ({
  '':t('Выберите периодичность','Choose frequency'),
  monthly:t('Ежемесячно','Monthly'),quarterly:t('Ежеквартально','Quarterly'),
  half:t('Раз в полгода','Every six months'),year:t('Ежегодно','Annually'),
  custom:t('По согласованному графику','Agreed schedule')
});
const schoolScopes = () => ({
  all:t('Все школы округа','All district schools'),
  selected:t('Отдельные школы округа','Selected district schools')
});
const schoolNames = d => (d.sites || '').split(/\r?\n/).map(name=>name.trim()).filter(Boolean);
// Earlier agreements included the district system and website by default.
const includesDistrictSite = basis => basis?.districtSite!==false;
const modules = districtSite => ({
  ...(districtSite ? {hub:t('District Hub — управление школами и отчётность округа','District Hub — school oversight and district reporting')} : {}),
  admin:t('Панель школы — пользователи, учебные процессы и документы','School administration — accounts, academic operations and documents'),
  web:districtSite ? t('Управление контентом — публикации на сайтах округа и школ','Content management — publishing on district and school websites')
    : t('Управление контентом — публикации на сайтах школ','Content management — publishing on school websites'),
  staff:t('MD Workspace — рабочее приложение сотрудников','MD Workspace — staff application'),
  family:t('MD MySchool — приложение для семей и учеников','MD MySchool — family and student application')
});
const taxOptions = () => ({
  pending:t('Статус не подтверждён','Status unverified'),
  '6':t('6% · Пенсильвания','6% · Pennsylvania'),
  '7':t('7% · Аллегейни','7% · Allegheny County'),
  '8':t('8% · Филадельфия','8% · Philadelphia'),
  exempt:t('Подтверждённое освобождение','Documented exemption'),
  direct:t('Действующее разрешение Direct Pay','Valid Direct Pay permit')
});
const documented = d => ['exempt','direct'].includes(d.tax);
const collects = d => ['6','7','8'].includes(d.tax);
const indexed = d => d.index === 'annual';
const serviceKeys = Object.keys(services());
// Blank removes a service. An explicit zero keeps it in the agreed scope.
const hasService = (values,key) => values?.[key]!=null && values[key]!=='';
const monthlyPerSchool = key => key==='ai' || key==='telnyx';
const oneTimeService = key => key==='custom' || key==='districtApi';
const legacyHosting = d => d.basis?.legacyHostingSchedule || d.legacyHostingSchedule;
// An older, already linked invoice may have explicitly included the work in a later period.
const legacyDevelopment = d => d.basis?.extras?.custom && !d.basis.developmentAtStart &&
  d.basis.from!==d.basis.start && d.billFrom===d.basis.from && d.billThrough===d.basis.through;
const oneTimeCharge = (d,key) => key==='custom' && legacyDevelopment(d) ? money(d.custom) :
  oneTimeForPeriod(money(d[key]),d.start,d.billFrom);
// Accommodate the former per-school maximum for all 10,000 schools in the form.
const maxAnnualHosting = 1_000_000 * 10_000 * 12;
// Values are integer cents.
function price(d) {
  const base = money(d.base);
  const amounts = {license:base*Number(d.students || 0)};
  for(const key of serviceKeys) {
    const cents=money(d[key]);
    if(hasService(d,key)) amounts[key] = monthlyPerSchool(key) ? cents*12*Number(d.schools||0) : cents;
  }
  const known = !!(d.base && d.schools && d.students);
  const subtotal = known ? Object.values(amounts).reduce((sum,n)=>sum+n,0) : null;
  const rate = collects(d) ? Number(d.tax) : 0;
  const taxable = !known || d.tax==='pending' ? null : Object.keys(amounts).reduce((sum,key)=>sum+(rate && d['tax_'+key] ? amounts[key] : 0),0);
  const tax = taxable === null ? null : Math.floor(taxable/100)*rate+Math.round((taxable%100)*rate/100);
  return {base,amounts,subtotal,rate,taxable,tax,total:tax===null?null:subtotal+tax};
}

// These fields are rendered in the editor and in the signed exhibits.
function safeguards(){
  return {
    boardDate:t('Дата одобрения','Approval date'),
    boardRef:t('Номер решения совета','Board resolution number'),
    minutesRef:t('Протокол и запись голосования','Minutes and vote record'),
    authorized:t('Сумма или формула к решению совета','Amount or formula for the board resolution'),
    funding:t('Финансирование по годам и действия при нехватке бюджета','Annual funding and funding shortfall procedure'),
    backupContact:t('Резервная доставка уведомлений и срочные контакты','Alternate notice delivery and emergency contacts'),
    reminderDays:t('Напоминание до окончания срока, календарных дней','Renewal reminder, calendar days before expiry'),
    disputeDays:t('Срок возражений с получения требования, календарных дней','Dispute window from receipt, calendar days'),
    incident:t('Инциденты, приоритеты, сроки реакции и эскалация','Incident contacts, priorities, response and escalation'),
    recovery:t('Допустимый простой, сроки восстановления и проверка резервных копий','Downtime limit, recovery targets and backup tests'),
    transfer:t('Выгрузка, сроки, файлы, домен и DNS','Export, timing, files, domain and DNS'),
    emergency:t('Срочные сообщения и снятие публикаций','Emergency notices and takedown channel'),
    dataTerms:t('Приложение о данных или режим без персональных данных','Data addendum reference or no-personal-data arrangement'),
    riskTerms:t('Ответственность и страхование сторон','Liability and insurance terms'),
  };
}
function cureText(d){
  if(!d.cureDays)return safe(d.cure);
  return safe(d.cureDays)+t(d.cureUnit==='business'?' раб. дн.':' календ. дн.',d.cureUnit==='business'?' business days':' calendar days')+
    t(' с получения уведомления',' from receipt of notice');
}

// The agreement records the negotiated window. School counts only inform the estimate.
const signingLabel=t('Дата заключения договора','Agreement signing date');
const serviceLabel=t('Дата начала оказания услуг','Service start date');
const deliveryCommitment=districtSite=>districtSite ? t(
  'Компания начинает подготовку в дату заключения договора. К дате начала оказания услуг Компания обязуется полностью подготовить систему и сайт Округа, а также систему и сайт каждой школы с панелями управления и передать доступ назначенным администраторам для проверки.',
  'Company begins preparation on the agreement signing date. By the service start date, Company must have the District’s and each school’s system, website and admin panel fully configured and ready for use, with access provided to the designated administrators for review.') : t(
  'Компания начинает подготовку в дату заключения договора. К дате начала оказания услуг Компания обязуется полностью подготовить систему, сайт и панель управления каждой школы и передать доступ назначенным администраторам для проверки.',
  'Company begins preparation on the agreement signing date. By the service start date, Company must have each school’s system, website and admin panel fully configured and ready for use, with access provided to the designated administrators for review.');
function deploymentSchedule(d) {
  const days=deployment.daysBetween(d.signed,d.start);
  return [
    [t('Начало подготовки','Preparation starts'),date(d.signed)],
    [t('Срок подготовки','Preparation time'),days===null?'—':deployment.duration(days)],
    [t('Готовность всех сайтов','All sites ready by'),date(d.start)]
  ];
}

function agreement(d,ready) {
  const districtSite=includesDistrictSite(d.basis);
  const missing = label => '<span class="blank">'+(label||t('Уточняется','To be confirmed'))+'</span>';
  const value = (key,label) => safe(d[key]) || missing(label);
  const count = key => d[key] ? fmt(d[key]) : '—';
  const page = body => '<div class="page">'+body+'</div>';
  const facts = (rows,cls='facts') => '<dl class="'+cls+'">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd class="'+(cls==='totals'?'num':'')+'">'+v+'</dd></div>').join('')+'</dl>';
  function section(id,no,title,items,tail='') {
    return '<section id="'+id+'"><h2><span>'+no+'</span>'+title+'</h2>'+items.map((s,i)=>'<p><b class="clause">'+Number(no)+'.'+(i+1)+'.</b> '+s+'</p>').join('')+tail+'</section>';
  }
  const district = value('district',t('Название округа','District legal name'));
  function party(company,signature=false) {
    const prefix = company ? 'co' : 'sd';
    const role = company ? t('Поставщик','Provider') : t('Школьный округ','School district');
    const lines = signature ? [value(prefix+'Name'),value(prefix+'Role'),value(prefix+'Mail')] :
      [value(prefix+'Address',t('Почтовый адрес','Mailing address')),value(prefix+'Mail',t('Эл. почта для уведомлений','Email for notices'))];
    if(company && !signature && d.coPhone) lines.push(safe(d.coPhone));
    return '<div class="'+(signature?'sig':'')+'"><div class="role">'+icon(company?'company':'school')+role+'</div><h3>'+
      (company?'Mega Digital LLC':district)+'</h3>'+lines.map(line=>'<p>'+line+'</p>').join('')+
      (signature?'<small>'+t('Подпись и дата','Signature and date')+'</small>':'')+'</div>';
  }
  const head = `<header class="head">
    ${$('#art').innerHTML}
    <div class="eyebrow">Mega Digital Space &nbsp; / &nbsp; ${t('Образование','Education')}</div>
    <h1>${t('Договор со <br>школьным округом','School District <br>Agreement')}</h1>
    <p class="subtitle">${t('Лицензия на платформу и услуги','Platform license and services')}</p>
    <div class="meta"><span>${safe(d.ref)}</span><span>${t('Составлен','Prepared')} ${date(d.issued)}</span><span>${t('Редакция','Version')} 1.3</span>
    ${d.invoiceRef?'<span>'+(d.payMode==='auto'?t('Уведомление №','Notice no.'):t('Инвойс №','Invoice no.'))+' '+safe(d.invoiceRef)+'</span>':''}
    ${d.mismatch?t('<span class="state">Расхождения с расчётом · требуется сверка</span>','<span class="state">Differences from the estimate require review</span>'):''}
    <b class="state ${ready?'reviewed':''}">${ready?t('На подпись','For signature'):t('Проект','Draft')}</b></div>
    ${ready?'':t('<p class="caption">Условия и сроки предложены для согласования со школьным округом.</p>','<p class="caption">Proposed terms and dates are subject to district approval.</p>')}
  </header>`;
  const first = section('parties','01',t('Стороны договора','Parties'),[],
    '<div class="parties">'+party(true)+party(false)+'</div><p><b class="clause">1.1.</b> '+t('Mega Digital LLC («Компания») и школьный округ штата Пенсильвания («Округ») заключают договор через уполномоченных представителей. Договор вступает в силу в дату заключения, указанную в приложении A. Это дата последней подписи после получения необходимых согласований.',
      'Mega Digital LLC (“Company”) and the Pennsylvania school district identified above (“District”) enter into this agreement through authorized representatives. This agreement takes effect on the signing date in Exhibit A, the date of the last signature after all required approvals.')+'</p>');
  const scope = section('scope','02',t('Предмет и лицензия','Scope and license'),[
    t('Компания предоставляет Округу на срок договора неисключительное, непередаваемое право использовать Mega Digital Space для образовательных и административных задач школ из приложения A. Доступ получают только уполномоченные сотрудники, ученики и их законные представители в пределах назначенных ролей.',
      'Company grants District a nonexclusive, nontransferable license during the service term to use Mega Digital Space for educational and administrative activities at the schools in Exhibit A. Access is limited to authorized staff, students and guardians within their assigned roles.'),
    t('Компания сохраняет права на платформу, код и документацию. Округ сохраняет права на свои материалы и данные. Округ не вправе перепродавать доступ, обходить ограничения ролей или передавать учётные записи третьим лицам.',
      'Company retains its rights in the platform, code and documentation. District retains its rights in its content and data. District may not resell access, bypass role restrictions or share accounts with third parties.'),
    t('Состав поставки определён в приложении A. Демонстрации, прототипы и планы разработки сами по себе не входят в поставку. Дополнительные интеграции и миграция требуют письменного согласования объёма, стоимости и сроков.',
      'Exhibit A defines delivery. Demonstrations, prototypes and roadmaps do not add deliverables. Additional integrations and migration require written agreement on scope, fees and timing.')
  ]);
  const term = section('term','03',t('Срок и численность','Term and enrollment'),[
    t('Срок договора, действие лицензии, первый расчётный год и начисление платы по приложению B начинаются с даты начала оказания услуг из приложения A. Каждый следующий год начинается в годовщину этой даты. Для 29 февраля в невисокосном году используется 1 марта. Оплата за год вперёд не означает бессрочную покупку. Для продолжения работы после окончания срока стороны подписывают соглашение о продлении.',
      'The contract term, license, first billing year and fees under Exhibit B begin on the service start date in Exhibit A. Each subsequent year starts on its anniversary, using March 1 in common years for a February 29 start. Annual prepayment does not confer perpetual rights. Continued operation beyond the term requires a signed renewal.'),
    t('На согласованную дату Округ подтверждает количество школ, на которые распространяется договор, и количество учеников в этих школах. Для расчёта стоимости каждого ученика учитывают один раз, в том числе при переводе между школами. Для выставления счёта достаточно итоговых чисел без имён учеников.',
      'As of the agreed date, District confirms the number of schools covered by this agreement and the number of students enrolled in those schools. Each student counts once for billing, including transfers between schools. Billing requires only totals, without student names.')
  ]);
  const delivery = section('delivery','04',t('Запуск и поддержка','Delivery and support'),[
    (districtSite ? t('Компания развёртывает системы и сайты Округа и школ к согласованной дате по приложению A.1. ',
      'Company deploys the District and school systems and websites by the agreed date in Exhibit A.1. ') :
      t('Компания развёртывает системы и сайты школ к согласованной дате по приложению A.1. ',
        'Company deploys the school systems and websites by the agreed date in Exhibit A.1. '))+
    t('Округ своевременно передаёт материалы, исходные данные и доступы, назначает администраторов, сообщает о расхождениях и письменно подтверждает приёмку после их устранения.',
      'District provides timely access, materials and initial data, designates administrators, reports discrepancies and confirms acceptance in writing after they are resolved.'),
    t('Округ отвечает за законность публикаций и своевременный отзыв доступа. Компания принимает заявки, сообщает о плановых перерывах и устраняет воспроизводимые отклонения согласно приложению A. За исключением мер по разделу 7, изменения, сокращающие согласованные функции, требуют письменного одобрения Округа.',
      'District is responsible for lawful publication and prompt access revocation. Company handles support requests, gives notice of scheduled outages and corrects reproducible issues under Exhibit A. Except for measures under section 7, changes that reduce agreed functionality require written District approval.')
  ]);
  const privacy = section('privacy','05',t('Защита данных','Data protection'),[
    t('До передачи персональных данных стороны документируют цели, категории данных, места хранения, получателей, сроки хранения и удаления в подписанном приложении об обработке данных. До этого разрешены только тестовые данные без идентификаторов.',
      'Before personal data is transferred, the parties must sign a data protection addendum specifying purposes, data categories, storage locations, recipients, retention and deletion periods. Until then only nonidentifying test data may be used.'),
    t('Если Округ применяет исключение FERPA для школьных должностных лиц, Компания выполняет порученную функцию штатного персонала под прямым контролем Округа в отношении использования и хранения записей. Доступ ограничен обоснованной образовательной потребностью. Компания соблюдает ограничения на повторное раскрытие и помогает Округу предоставлять доступ и исправлять записи.',
      'If District relies on the FERPA school official exception, Company performs an outsourced staff function under District’s direct control over use and maintenance of records. Access requires a legitimate educational interest. Company observes redisclosure limits and helps District respond to access and correction requests.'),
    t('Компания обрабатывает данные только по документированным указаниям Округа. Продажа, реклама, создание коммерческих профилей и обучение общих моделей ИИ запрещены. При применимости COPPA оператор обеспечивает уведомления и законное согласие до сбора данных. Разрешение школы ограничено допустимыми образовательными целями.',
      'Company processes data only on documented District instructions. Sale, advertising, commercial profiling and general AI model training are prohibited. Where COPPA applies, the operator must provide notices and secure valid consent before collection. School authorization is limited to permitted educational uses.'),
    t('Компания ограничивает доступ по ролям, шифрует данные при передаче и хранении, ведёт журнал доступа и резервные копии. Передача подрядчикам, включая сервисы ИИ и связи, требует предварительного письменного разрешения Округа и равноценных мер защиты. Компания отвечает за их действия в рамках услуг.',
      'Company restricts access by role, encrypts data in transit and at rest, logs access and maintains backups. Subprocessors, including AI and communications providers, require prior written District approval and equivalent safeguards. Company remains responsible for their performance.'),
    t('При подозрении на инцидент Компания незамедлительно уведомляет Округ, ограничивает последствия, сохраняет доказательства и сообщает затронутые данные, принятые меры и ход расследования. Стороны координируют уведомления, соблюдая применимые сроки и собственные обязанности.',
      'On learning of a suspected incident, Company promptly alerts District, limits harm, preserves evidence and reports affected data, mitigation and investigation progress. The parties coordinate notices while meeting their own applicable duties and deadlines.')
  ]);
  const fees = section('fees','06',t('Расчёты и условия продления','Billing and renewal'),[
    t('Приложение B фиксирует цену первого года до налога. При ежегодной сверке стороны проверяют номер договора, расчётный период, численность учеников, ставку, стоимость услуг и налог.',
    'Exhibit B fixes the first year’s pretax fees. At each annual review the parties verify the agreement number, billing period, enrollment, rate, service fees and tax.'),
    d.payMode==='auto' ? t('После согласования цены и получения действующего разрешения Компания направляет уведомление с номером договора, суммой, периодом и датой списания по приложению B. Счёт на ту же сумму не выставляется. Если разрешения нет, оно отозвано или платёж не прошёл, списания приостанавливаются, стороны сверяют платежи, Компания выставляет счёт только на неоплаченный остаток.',
      'After price approval and valid authorization Company sends a notice with the agreement number, amount, period and debit date under Exhibit B. No duplicate invoice is issued. If authorization is missing or revoked or a debit fails, debits pause, the parties reconcile payments and Company invoices only the unpaid balance.') :
      t('После согласования цены Компания выставляет счёт за период в пределах одного договорного года. В нём указаны номер договора, даты, сумма и срок оплаты. График указан в приложении B. Реквизиты проверяют через известные контакты.',
      'After approval Company invoices each period within one contract year with the agreement reference, dates, amount and due date. Exhibit B sets the schedule. Verify remittance instructions via known contacts.'),
    t('Со второго года стороны ежегодно сверяют численность и применяют метод приложения B только на предстоящий год. Изменения базовой ставки вне индексации, состава услуг, их цен или корректировки MDS требуют подписанного дополнения с основанием, суммой и датой. Прошлые периоды не пересчитываются.',
      'From year two, the parties review enrollment and apply Exhibit B annually for the upcoming year only. Changes to the base outside indexation, services, service fees or MDS adjustment require a signed amendment stating the basis, amount and effective date. Closed periods are not repriced.'),
    t('Компания добавляет и перечисляет применимый налог с продаж только по облагаемым позициям с учётом места использования и даты операции. Для покрытых льготой или Direct Pay сумм Компания хранит применимую REV-1220 и, для Direct Pay, действующее разрешение. Округ сообщает об изменениях. Каждая сторона самостоятельно исполняет свои обязанности по налогам на доходы и отчётности.',
      'Company adds and remits applicable sales tax only on taxable items based on place of use and transaction date. For covered exempt or Direct Pay amounts, Company retains the applicable REV-1220 and, for Direct Pay, a valid permit. District reports changes. Each party handles its own income taxes and reporting.'),
    t('Если к окончанию срока продление не вступило в силу, со следующего дня право активного использования прекращается и начинается период показа сайта по разделу 7. Компания в срок из приложения D письменно сообщает Округу даты ограничения и отключения. Ежегодный пересмотр цены в пределах срока не требует продления.',
      'Without an effective renewal at the end of the term, active use ends and the section 7 display period begins the next day. Company gives advance written notice within the Exhibit D timeframe of restriction and shutdown dates. Annual price reviews within the term do not require renewal.'),
    t('При просрочке бесспорной платы за лицензию Компания письменно сообщает сумму, основание, срок устранения по приложению A и последствия. Если долг не погашен в этот срок с получения уведомления, Компания направляет повторное уведомление с порядком расчёта дат ограничения и отключения. Со следующего дня после его получения действует раздел 7. При своевременном мотивированном письменном возражении спорная сумма не служит основанием для ограничения до разрешения спора. Бесспорная часть подлежит оплате в срок.',
      'For overdue undisputed license fees, Company gives written notice of the amount, basis, Exhibit A cure period and consequences. If unpaid after that period from receipt, Company sends a second notice explaining how restriction and shutdown dates are determined. Section 7 restrictions begin the day after receipt of the second notice. A timely, reasoned written dispute bars restriction for the disputed amount pending resolution. Undisputed sums remain due on time.')
  ]);
  const exit = section('exit','07',t('Ограничение доступа и прекращение договора','Access restrictions and termination'),[
    t('Стороны могут прекратить договор по письменному соглашению. При существенном нарушении, кроме неуплаты по п. 6.6, пострадавшая сторона письменно указывает нарушение и требуемые меры. Если нарушение не устранено в срок из приложения A, она вправе прекратить договор повторным письменным уведомлением.',
      'The parties may end this agreement by mutual written consent. For material breach other than nonpayment under 6.6, the affected party identifies the breach and remedy in writing. If uncured within the Exhibit A cure period, it may terminate by further written notice.'),
    t('В случаях, указанных в пп. 6.5 и 6.6, на срок из приложения A сохраняется только бесплатный просмотр ранее опубликованных общедоступных страниц сайтов из этого приложения. Вход в панели управления, редактирование, публикация, формы, приложения и прочие функции отключаются. Округ разрешает такой показ и вправе потребовать немедленного снятия публикации. Компания без промедления скрывает материалы по требованиям закона или безопасности.',
      'Under 6.5 and 6.6, only previously published public pages of Exhibit A sites remain viewable at no charge for the period in that exhibit. Admin access, editing, publishing, forms, apps and other functions are disabled. District authorizes display and may require immediate removal. Company promptly removes content as required by law or security needs.'),
    t('Период показа истекает в начале соответствующего числа через указанное в приложении A количество месяцев, а если такого числа нет — в начале последнего дня месяца по времени Пенсильвании. Истечение срока договора во время показа не запускает отсчёт заново.',
      'Display ends at the start of the corresponding day after the number of months in Exhibit A, or at the start of that month’s last day if no corresponding day exists, Pennsylvania time. Expiration during display does not restart the clock.'),
    t('До конца показа Компания без промедления восстанавливает полный доступ при погашении бесспорного долга и наличии действующего срока лицензии. Если срок истёк, требуется также вступившее в силу письменное продление. Одна лишь оплата старого долга срок не продлевает.',
      'Before display ends, Company promptly restores full access once any undisputed arrears are paid and a license term is in effect. If the term expired, a written renewal must also take effect. Paying old arrears alone does not renew the term.'),
    (districtSite ? t('Если основания ограничения не устранены к концу показа, договор в части оказания услуг и лицензия прекращаются, Компания полностью отключает сайты и систему Округа. ',
      'If the grounds for restriction remain at the end of display, the service term and license end and Company shuts down all District websites and platform services under this agreement. ') :
      t('Если основания ограничения не устранены к концу показа, договор в части оказания услуг и лицензия прекращаются, Компания полностью отключает сайты и системы школ по этому договору. ',
        'If the grounds for restriction remain at the end of display, the service term and license end and Company shuts down all school websites and systems under this agreement. '))+
    t('Дальнейший запуск требует нового письменного соглашения. Показ не продлевает срок и не отменяет ранее возникший долг. За один лишь показ лицензионная плата не начисляется.',
      'Restart requires a new written agreement. Display neither extends the term nor cancels existing debts. No license fee accrues for display alone.'),
    t('При ограничении и прекращении Компания обеспечивает защищённую выгрузку данных Округа в согласованном машиночитаемом формате независимо от долга. Отключение не означает удаление данных. Компания подтверждает удаление копий по графику приложения об обработке данных и защищает обязательные к хранению записи. При прекращении по п. 7.1 доступ отзывается сразу, если стороны письменно не согласовали иное. Стороны сверяют услуги, платежи и возвраты.',
      'On restriction and exit, Company provides secure export of District data in an agreed machine-readable format regardless of debt. Shutdown does not erase data. Company certifies deletion on the data addendum schedule and safeguards legally retained records. Access ends immediately upon termination under 7.1 unless otherwise agreed in writing. The parties reconcile services, payments and refunds.')
  ]);
  const law = section('law','08',t('Общие условия','General terms'),[
    t('Уведомления направляются по адресам раздела 1 и действуют с подтверждения получения. Стороны защищают конфиденциальную информацию друг друга с учётом обязательных правил раскрытия публичных документов и защиты записей учеников.',
      'Notices go to the addresses in section 1 and take effect on confirmed receipt. Each party protects the other’s confidential information subject to mandatory public records disclosure and student privacy requirements.'),
    t('Действуют право Пенсильвании и применимое федеральное право США. Каждая сторона отвечает за свои нарушения в пределах закона. Споры передаются руководителям сторон для переговоров, затем в компетентный суд. Законные иммунитеты Округа сохраняются.',
      'Pennsylvania and applicable US federal law govern. Each party is responsible for its breaches to the extent permitted by law. Disputes go to the parties’ leadership for negotiation and then to a competent court. District retains its statutory immunities.'),
    t('Договор, все его приложения и подписанные дополнения составляют полное соглашение. В вопросах данных приоритет имеет приложение об обработке данных. Изменения оформляются письменно и подписываются обеими сторонами. Остальные условия сохраняют силу при недействительности отдельного положения.',
      'This agreement, all its exhibits and signed addenda form the entire agreement. The data processing addendum controls on data protection matters. Both parties must sign any amendments in writing. Invalidity of a provision does not affect the remaining terms.')
  ]);
  const period = years => date(d.start)+' – '+date(end(d.start,years));
  const exhibitA = section('schedule','A',t('Поставка и сроки','Delivery schedule'),[],
    facts([
      [t('Школьный округ','School district'),district],
      [signingLabel,date(d.signed)],
      [serviceLabel,date(d.start)],
      [t('Срок договора, лет','Contract term in years'),count('years')],
      [t('Дата окончания контракта','Contract end date'),date(end(d.start,d.years))],
      [t('Первый год','Year one'),period(1)],
      [t('Охват школ','Schools covered'),schoolScopes()[d.coverage]+(d.coverage==='selected'?t(' (приложение C)',' (Exhibit C)'):'')],
      [t('Количество школ','Number of schools'),count('schools')],
      [t('Количество учеников','Number of students'),count('students')],
      [t('Дата и правило подсчёта','Census date and method'),value('census')],
      [t('Модули','Modules'),Object.entries(modules(districtSite)).filter(([k])=>d[k]).map(([,v])=>v.split(' — ')[0]).join(', ')||missing()],
      [t('Поддержка','Support'),value('support')],
      [t('Устранение нарушения','Cure period'),cureText(d)||missing()],
      [t('Показ без редактирования, мес. (§ 7)','View-only period, months (§ 7)'),value('viewMonths')],
      [t('Одобрение и приложения','Approval and attachments'),value('approval')]
    ])+'<p>'+t('Для каждой дополнительной услуги стороны фиксируют объём, лимиты и результат. Неуказанные услуги и работы не оплачиваются без подписанного дополнения.',
      'For each added service the parties specify scope, limits and deliverables. Unlisted services and work carry no fee without a signed amendment.')+'</p>');
  const rolloutDetails = section('deployment','A.1',t('Первоначальное развёртывание','Initial deployment'),[],
    facts(deploymentSchedule(d))+
    '<p>'+deliveryCommitment(districtSite)+'</p><p><strong>'+deployment.early+'</strong></p>'+
    t('<h3>Состав работ и передача доступа</h3>','<h3>Scope of work and access handover</h3>')+
    facts([...deployment.scopeFor(districtSite),[t('Проверка и приёмка','Review and acceptance'),value('delivery')]]));
  const {base,amounts,subtotal,rate,taxable,tax,total} = price(d);
  function line(label,unit,amount,key) {
    const flag = rate && key ? '<small>'+ (d['tax_'+key]?t('Облагается','Taxable'):t('Не облагается','Nontaxable'))+'</small>'+(d['tax_'+key]?'<span class="taxmark"> *</span>':'') : '';
    return '<tr><td>'+label+flag+'</td><td>'+unit+'</td><td>'+usd(amount)+'</td></tr>';
  }
  const per = amount => usd(amount)+' × '+count('students');
  const license = t('Базовая лицензия','Base license');
  const lines = line(license,d.base?per(base):'—',d.base&&d.students?base*d.students:null,'license')+
    line(t('Индексация CPI-U','CPI-U adjustment'),'0%',0)+
    line(t('Корректировка MDS','MDS adjustment'),t('0% · публичный тариф','0% · published rate'),0)+
    serviceKeys.filter(k=>hasService(d,k)).map(k=>line(services()[k],
      k==='hosting'?t('Весь округ, 1 год','Entire district, one year'):oneTimeService(k)?t('Разово на округ','Once per district'):usd(money(d[k]))+' × '+count('schools')+' × 12',
      d.schools || !monthlyPerSchool(k) ? amounts[k] : null,k)).join('');
  const table = '<table><thead><tr><th>'+t('Позиция','Item')+'</th><th>'+t('Расчёт','Calculation')+'</th><th>'+t('Год 1, USD','Year 1, USD')+'</th></tr></thead><tbody>'+lines+'</tbody></table>'+(rate?'<div class="taxlegend">'+t('* Облагается налогом с продаж.','* Subject to sales tax.')+'</div>':'');
  const summary = facts([
    [t('До налога с продаж','Before sales tax'),usd(subtotal)],
    [t('Облагаемая сумма у продавца','Amount taxable by seller'),usd(taxable)],
    [t('Налог с продаж','Sales tax')+(rate?' · '+rate+'%':documented(d)?t(' · не взимается',' · not collected'):' · —'),usd(tax)],
    [t('Итого за первый год','First-year total'),usd(total)]
  ],'totals');
  const status = d.tax==='pending'?t('Предварительная цена до налога. Место использования и документы покупателя требуют проверки.','Preliminary pretax price. Verify place of use and buyer documentation.'):taxOptions()[d.tax]+(documented(d)?' · '+value('proof')+(d.tax==='direct'?t('. Округ самостоятельно перечисляет применимый налог.','. District remits applicable tax directly.'):''):'');
  const method = indexed(d) ? t('CPI-U · BLS CUUR0000SA0, опорный месяц и индекс','CPI-U · BLS CUUR0000SA0, reference month and index')+' · '+value('month')+' / '+value('cpi')+'. '+
    t('Каждый год берётся тот же месяц следующего года. Новую базовую ставку получают умножением предыдущей базовой ставки без доплат на отношение нового индекса к предыдущему с учётом пределов изменения. ',
      'Use the same month in successive years. Multiply the previous base rate excluding extras by the ratio of new to prior index, subject to these limits on the change. ')+
    t('Минимум','Floor')+' '+(d.floor===''?t('не установлен','none'):fmt(d.floor)+'%')+', '+t('максимум','cap')+' '+(d.cap===''?t('не установлен','none'):fmt(d.cap)+'%')+'. '+
    t('Стороны хранят историю индексов и ставок отдельно от исходных значений. При задержке публикации сохраняют прежнюю ставку до письменного согласования новой на будущие периоды. Пример без ограничений при росте на 3% в год — 12,00 → 12,36 → 12,73 USD.',
      'Keep each year’s index and rate separate from the originals. If publication is delayed retain the last rate until a new prospective rate is agreed in writing. Example at 3% annually without limits — USD 12.00 → 12.36 → 12.73.') :
    d.index==='off'?t('Индексация CPI-U не применяется.','No CPI-U indexation applies.'):missing(t('Условия индексации CPI-U уточняются.','CPI-U terms to be agreed.'));
  const exhibitB = section('pricing','B',t('Стоимость и оплата','Fees and payment'),[],
    '<p>'+period(1)+' · '+t('Все тарифы указаны до налога.','All rates exclude sales tax.')+'</p><h3>'+
    t('Годовая лицензия и услуги','Annual license and services')+'</h3>'+table+summary+'<p>'+status+'</p>'+
    '<h3>'+t('Правила расчёта','Calculation rules')+'</h3><p>'+method+'</p><p>'+
    t('Базовая ставка указана на ученика в год. После индексации ставку округляют до центов. Ежемесячные услуги рассчитываются на школу за 12 месяцев. ',
      'The base rate is per student per year. After indexation, the rate is rounded to the nearest cent. Monthly services are calculated per school for 12 months. ')+
    (amounts.hosting ? (legacyHosting(d)
      ? t('Годовую стоимость хостинга для всего округа распределяют пропорционально длительности расчётных периодов. ','The District’s annual hosting fee is prorated by the length of each billing period. ')
      : t('Округ оплачивает хостинг полностью в начале каждого договорного года. ','District pays the full hosting fee at the beginning of each contract year. ')) : '')+
    (amounts.districtApi ? t(
      'Округ оплачивает настройку API округа один раз в полном объёме за период, включающий дату начала оказания услуг. ',
      'District pays the full district API setup fee once, in the billing period that includes the service start date. ') : '')+
    (amounts.custom && !legacyDevelopment(d) ? t(
      'Округ оплачивает доработку функционала один раз в полном объёме за период, включающий дату начала оказания услуг, независимо от длительности работ. ',
      'District pays the entire custom development fee once, in the billing period that includes the service start date, regardless of how long the work takes. ') : '')+
    t('Доплаты не индексируются, разовые работы не повторяются.</p>','Additional fees are not indexed. One-time work does not recur.</p>')+
    facts([[t('Срок уведомления о цене','Price notice period'),value('notice')],
      [t('Способ оплаты','Payment method'),paymentMethods()[d.payMode]+(d.payCycle?' · '+paymentCycles()[d.payCycle]:'')],
      [t('Порядок и сроки оплаты','Payment terms and schedule'),value('payment')]])+
    (d.payMode==='auto'?'<p>'+t('Для регулярных списаний требуется отдельное действующее разрешение Округа. До списания Компания сообщает дату и сумму за конкретный период. Разовые работы учитываются один раз. При отзыве разрешения будущие списания прекращаются. Двойное взыскание исключено. При отсутствии разрешения или сбое действует п. 6.2.',
      'Recurring debits require separate, active District authorization. Company gives advance notice of the date and amount for each period. One-time fees are charged once. Revocation stops future debits. No duplicate collection. Section 6.2 governs missing authorization or failed payments.')+'</p>':'')+
    (d.invoiceRef || d.orderRef || d.billFrom || d.due ? facts([
      ...(d.orderRef?[[t('Заказ или внешний договор №','PO or external agreement no.'),value('orderRef')]]:[]),
      ...(d.invoiceRef?[[d.payMode==='auto'?t('Уведомление о списании №','Debit notice no.'):t('Инвойс на оплату №','Invoice no.'),value('invoiceRef')]]:[]),
      ...(d.billFrom?[[t('Расчётный период','Billing period'),date(d.billFrom)+' — '+date(d.billThrough)]]:[]),
      ...(d.billFrom && d.billThrough && Number.isSafeInteger(periodTotal(d))?[[d.tax==='pending'?t('За период до налога','Period before tax'):t('Итого за период','Period total'),usd(periodTotal(d))]]:[]),
      ...(d.due?[[d.payMode==='auto'?t('Дата списания','Debit date'):t('Срок оплаты','Payment due date'),date(d.due)]]:[])
    ]):''));
  const scheduleRows=Object.entries(safeguards());
  const controls=section('approval','D',t('Согласование и уведомления','Authorization and notices'),[],
    facts(scheduleRows.slice(0,8).map(([k,label])=>[label,k==='boardDate'?date(d[k]):value(k)]))+
    '<p>'+t('Округ подтверждает полномочия подписанта, соблюдение закупочных процедур и, когда требуется, одобрение большинства полного состава совета с записью голосов каждого члена в протоколе. Для нового срока стороны получают необходимые согласования повторно.',
    'District confirms signing authority, procurement compliance and, where required, approval by a majority of the entire board with each vote recorded in the minutes. The parties obtain any required approvals for renewal.')+'</p><p>'+
    t('Сроки в днях начинают течь со следующего дня после получения. Рабочие дни исключают субботы, воскресенья и официальные праздники Пенсильвании. Доставку подтверждают ответом получателя или документом о вручении, при отсутствии подтверждения используют резервный канал. Срок по п. 6.6 не истекает раньше срока возражений. Даты ограничения и отключения Компания подтверждает письменно после вручения второго уведомления.',
    'Day counts begin the day after receipt. Business days exclude weekends and Pennsylvania public holidays. A reply or proof of delivery confirms receipt. Use the alternate channel absent confirmation. The 6.6 cure period cannot end before the dispute window closes. Company confirms restriction and shutdown dates in writing after delivery of the second notice.')+'</p>'+
    (d.advance?'<p><b>'+t('Особый график оплаты. ','Special payment schedule. ')+'</b>'+safe(d.advance)+'</p>':'')+
    (indexed(d)?'<p>'+(d.verifiedOn && d.indexChecked?t('Сверка CPI-U с BLS от ','CPI-U verified against BLS on ')+date(d.verifiedOn):t('Источник CPI-U для сверки','CPI-U verification source'))+' · '+value('indexSource')+'</p>':''));
  const continuity=section('continuity','E',t('Поддержка и передача данных','Service continuity and data handover'),[],
    facts(scheduleRows.slice(8).map(([k,label])=>[label,value(k)]))+
    '<p>'+t('При приёмке, существенных изменениях и переходе в режим просмотра стороны проверяют доступность, включая применимые требования WCAG 2.1 AA. Компания отвечает за интерфейс и шаблоны, Округ — за размещаемые им материалы. О выявленных барьерах стороны сообщают через поддержку и согласуют сроки устранения.',
    'At acceptance, material changes and transition to view-only mode the parties test accessibility, including applicable WCAG 2.1 AA requirements. Company covers the interface and templates, District its own content. Report barriers through support and agree remediation timelines.')+'</p><p>'+
    t('Отключение панели не препятствует защищённой выгрузке. До передачи реальных персональных данных обязательно отдельное подписанное приложение по разделу 5 с правилами доступа, хранения, удаления, резервных копий, исключений и уведомления об инцидентах. Настоящее приложение его не заменяет. После отключения разрешение показывать материалы прекращается.',
    'Disabling admin access does not prevent secure export. Before processing real personal data, a separate signed section 5 addendum must cover access, retention, deletion, backups, exceptions and incident notices. This exhibit does not replace it. Permission to display content ends on shutdown.')+'</p><p>'+
    t('За дни только просмотра новые лицензионные платежи не начисляются. Долг за прежние периоды сохраняется. За неполный расчётный месяц применяется доля дней полноценного доступа в этом месяце. Стороны фиксируют дату ограничения и восстановления, сверяют суммы, засчитывают неиспользованный аванс в счёт долга и возвращают остаток Округу.',
    'No new license fees accrue for view-only days. Prior debt survives. Prorate partial billing months by full-access days divided by days in that billing month. Record restriction and restoration dates, reconcile amounts, credit unused prepayments against outstanding debt and refund the balance to District.')+'</p>');
  const signatures = section('signatures','09',t('Подписи сторон','Signatures'),[],
    '<p>'+t('Представители подтверждают свои полномочия и согласие с договором и его приложениями.','The representatives confirm their authority and acceptance of this agreement and its exhibits.')+'</p><div class="sign">'+party(true,true)+party(false,true)+'</div>');
  const exhibitC = d.coverage==='selected' ? page(section('school-list','C',t('Перечень школ','List of schools'),[],
    '<p>'+district+'</p>'+(d.sites?'<ol>'+schoolNames(d).map(name=>'<li>'+safe(name)+'</li>').join('')+'</ol>':missing()))) : '';
  return page(head+first+scope)+page(term+delivery+privacy)+page(fees)+page(exit+law)+page(signatures+exhibitA)+page(rolloutDetails)+page(exhibitB)+exhibitC+page(controls)+page(continuity);
}


const icons = {
  print:'M6 9V3h12v6M6 18H3v-8l1-1h16l1 1v8h-3M6 14h12v7H6zM17 12h1',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  fresh:'M12 5v14M5 12h14',
  list:'M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1',
  company:'M2 21h20M5 21V3h10v18m0-13h5v13M8 7h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1m-3 6v-3h2v3',
  school:'M2 21h20M6 21V9l6-5 6 5v12M2 20V11l4-2m12 0 4 2v9M10 21v-6h4v6M12 4V2h4M12 9v2'
};
function icon(id) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[id]+'"/></svg>';
}

const form = $('#fields');
const editorPage = $('#editor');
const documentPage = $('#document-page');
function routeDocument(preview) {
  DealBuilder.go(preview ? 'document' : 'terms');
}
const storageKey = 'md.deal.draft.v1';
// An approval of the former deployment terms cannot authorize the new wording.
const reviewVersion = 8;
// Keep the minute-based business reference. Store only an opaque reservation ID locally.
function reservationId(){
  return Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
}
async function reserveNumber(ref,owner){
  const key='md.issued.v1.'+ref.toUpperCase();
  const reserve=()=>{
    const old=localStorage.getItem(key);
    if(old && old!==owner)return 'taken';
    if(!old)localStorage.setItem(key,owner);
    return localStorage.getItem(key)===owner?'ok':'taken';
  };
  try {
    return navigator.locks ? await navigator.locks.request(key,reserve) : reserve();
  } catch { return 'storage'; }
}

const exampleIndex = '336.040';
const supplier = {
  coName:'Giorgi Basharuli', coRole:'CEO, Owner, Sole Member',
  coMail:'online@megadigital.space', coPhone:'+1 (929) 899-47-46'
};

// Proposed commercial terms. Actual approvals, evidence and customer contacts
// always come from the parties. Keep the initial values separate from a review.
const proposedFor = pick => ({
  census:pick('Срез при подписании и за 45 календарных дней до каждого следующего года договора. Округ сообщает число школ и учеников без имён и повторов.',
      'District reports school and student counts at signing and 45 calendar days before each subsequent contract year, without names or duplicate entries.'),
  delivery:pick('Округ проверяет доступность сайтов, вход администраторов, права доступа, публикации, работу форм и доставку уведомлений. Приёмку стороны оформляют письменно после устранения выявленных расхождений.',
      'District checks website availability, administrator sign-in, access permissions, publishing, forms and notice delivery. The parties document acceptance in writing after resolving reported discrepancies.'),
  cureDays:'30', cureUnit:'calendar', viewMonths:'3',
  approval:pick('Решение совета округа и выписка из протокола голосования по приложению D.','District board resolution and an excerpt from the voting minutes under Exhibit D.'),
  funding:pick('Округ подтверждает финансирование каждого договорного года. При нехватке средств он письменно уведомляет Компанию. Стороны согласуют изменение объёма или прекращение договора в письменной форме.',
      'District confirms funding for each contract year and notifies Company in writing of any shortfall. The parties agree in writing on a change in scope or termination of the agreement.'),
  reminderDays:'30', disputeDays:'10',
  incident:pick('При полной недоступности сервисов дежурный специалист подтверждает заявку в течение часа и передаёт её техническому руководителю. О подозрении на утечку Компания сразу сообщает Округу по разделу 5.',
      'If services are completely unavailable, the on-call specialist acknowledges the ticket within one hour and escalates it to the technical lead. Company immediately notifies District of a suspected data breach under section 5.'),
  recovery:pick('Целевой предел внепланового простоя — 4 часа в месяц. Целевой срок восстановления — 4 часа с момента обнаружения. Резервные копии создаются ежедневно, проверочное восстановление проводится раз в квартал.',
      'The target limit for unplanned downtime is four hours per month. The recovery time objective is four hours from detection. Backups are made daily and test restores are performed quarterly.'),
  transfer:pick('В течение 10 рабочих дней после запроса Компания передаёт Округу по защищённому каналу таблицы CSV, данные JSON, архив файлов и записи DNS. Перенос домена стороны согласуют с его владельцем.',
      'Within 10 business days of a request, Company securely provides District with CSV tables, JSON data, a file archive and DNS records. The parties coordinate any domain transfer with the domain owner.'),
  emergency:pick('Срочный запрос на публикацию или снятие материала направляет уполномоченный сотрудник Округа. При отключённой панели Компания принимает запрос по резервному каналу и без промедления скрывает указанный материал.',
      'An authorized District employee submits urgent requests to publish or remove content. If the admin panel is disabled, Company accepts the request through the alternate channel and promptly hides the specified content.'),
  dataTerms:pick('До подписания отдельного приложения об обработке данных по разделу 5 разрешены только тестовые данные без идентификаторов. Состав данных, доступ, хранение и удаление определяются этим приложением.',
      'Only test data without identifiers may be used until the parties sign a separate data processing addendum under section 5. That addendum governs the data covered, access, retention and deletion.'),
  riskTerms:pick('Каждая сторона отвечает за свои нарушения по разделу 8. Виды страхования, лимиты и подтверждающие документы стороны согласуют отдельно в письменной форме.',
      'Each party is responsible for its own breaches under section 8. The parties separately agree in writing on insurance types, coverage limits and supporting documents.'),
  notice:pick('За 30 календарных дней до следующего договорного года Компания направляет расчёт. Стороны письменно сверяют численность и цену до начала года. Изменения по п. 6.3 оформляют подписанным дополнением.',
      'Company sends the calculation 30 calendar days before the next contract year. The parties verify enrollment and pricing in writing before the year begins. Changes under section 6.3 require a signed amendment.')
});
const proposedTerms=proposedFor(t);

function calculatedTerms(d,lang=language) {
  const pick=lang===language?t:otherText;
  const {subtotal}=price(d);
  const amount=subtotal===null?pick('По расчёту приложения B','As calculated in Exhibit B'):pick('Первый год — ','Year one — ')+usd(subtotal)+pick(' до налога по приложению B',' before tax under Exhibit B');
  const later=d.start && d.billFrom>d.start;
  const due=d.due?date(d.due,lang).replace(/\.$/,'')+'. ':'';
  const paymentDate=d.due?(later?pick('Срок оплаты за указанный период — ','Payment for this period is due on '):
    pick('Первый срок оплаты — ','First payment due on '))+due:'';
  const debitDate=d.due?(later?pick('Дата списания за указанный период — ','Debit for this period on '):
    pick('Первое списание — ','First debit on '))+due:'';
  return {
    authorized:amount+'.'+(+d.years>1?pick(' Для следующих лет применяется порядок ежегодного пересмотра по разделу 6.',' For subsequent years, the annual review procedure in section 6 applies.'):''),
    support:(d.coMail||pick('Адрес из раздела 1','Address in section 1'))+pick(' · Рабочие дни, 09:00–18:00 по времени Пенсильвании. Ответ за один рабочий день. Срочные случаи — по приложению E.',
      ' · Business days, 9:00 AM–6:00 PM Pennsylvania time. Response within one business day. Exhibit E applies to urgent matters.'),
    backupContact:pick('При отсутствии подтверждения — вручение под расписку или доставка с подтверждением по адресам раздела 1. Срочная связь с Компанией — ',
      'If receipt is not confirmed, use hand delivery against a signed receipt or delivery with confirmation to the addresses in section 1. For urgent matters, contact Company at ')+(d.coPhone||pick('по контактам раздела 1','the contact details in section 1'))+'.',
    indexSource:'BLS · CPI-U · CUUR0000SA0'+(d.month?' · '+d.month:'')+' · https://data.bls.gov/timeseries/CUUR0000SA0',
    payment:d.payMode==='auto'
      ? pick('Списание по отдельному разрешению Округа и согласованному графику. ','Debits require separate District authorization and follow the agreed schedule. ')+debitDate+pick('До списания Компания направляет уведомление. При неудаче счёт выставляется только на неоплаченный остаток.','Company sends advance notice of each debit. If a debit fails, Company invoices only the unpaid balance.')
      : paymentDate+pick('Округ оплачивает согласованную сумму по счёту в указанный в нём срок. Каждый счёт охватывает период в пределах одного договорного года.',
      'District pays the agreed invoice amount by the due date shown on the invoice. Each invoice covers a period within a single contract year.')
  };
}

function prepareDraft(d) {
  if (!d) return;
  const backfill=!d.ready && !d.defaultsVersion;
  if (backfill) {
    for (const [key,value] of Object.entries(supplier)) if (!d[key]) d[key]=value;
  }
  // A language change may localize exact generated values only. Keep custom text,
  // deliberately empty fields and reviewed copies in their original storage.
  const source={...proposedFor(otherText),...calculatedTerms(d,otherLanguage)};
  const translated={...proposedTerms,...calculatedTerms(d)};
  if (!d.ready && d.due && d.payment?.includes('г.. ')) {
    const corrected=d.payment.replace('г.. ','г. ');
    if ([d,{...d,billFrom:d.start}].some(item=>corrected===calculatedTerms(item,'ru').payment))
      d.payment=translated.payment;
  }
  if (!d.ready && d.start && d.billFrom>d.start) {
    // Only replace the old generated wording. Keep any negotiated schedule intact.
    const former={...d,billFrom:d.start};
    if ([language,otherLanguage].some(lang=>d.payment===calculatedTerms(former,lang).payment))
      d.payment=translated.payment;
  }
  for (const [key,prior] of Object.entries(source)) {
    if (d[key]===prior) d[key]=translated[key];
  }
  // Replace only the former preset, preserving negotiated acceptance criteria.
  if (d?.delivery === 'Настройка — за 10 рабочих дней после получения материалов и доступа. Округ проверяет роли, публикации и доступность. Приёмка — письменно после устранения замечаний.') {
    d.delivery = proposedTerms.delivery;
  }
  // Backfill blank fields in earlier drafts once. Respect later deletions.
  if (!backfill) return;
  for (const [key,value] of Object.entries(translated)) {
    if (!d[key]) d[key]=value;
  }
  const moduleKeys=Object.keys(modules(includesDistrictSite(d.basis)));
  if (!moduleKeys.some(key=>d[key])) {
    for (const key of moduleKeys) d[key]=true;
  }
  d.defaultsVersion=1;
}

// Refresh generated text only while it still matches the prior calculation.
function updateCalculatedTerms(target,previous) {
  const next=calculatedTerms(target);
  for (const [key,value] of Object.entries(next)) {
    if (target[key]===previous[key]) target[key]=value;
  }
  return next;
}

function fresh(now=new Date()) {
  const mm=pad(now.getMonth()+1), dd=pad(now.getDate()), year=now.getFullYear();
  return {
    ref:'MD-CNTR-'+mm+dd+year+'-'+(60*now.getHours()+now.getMinutes()),
    issued:year+'-'+mm+'-'+dd,...supplier,
    reservation:reservationId(),cureUnit:'calendar',coverage:'all',index:'',tax:'pending',floor:'',cap:'',payMode:'manual',
    month:'2026-11',cpi:exampleIndex,viewMonths:3,
    hosting:$('#extraStorageRate').defaultValue,hostingAnnual:true,
    ...Object.fromEntries(['license',...serviceKeys].map(k=>['tax_'+k,true]))
  };
}
// Earlier forms stored a monthly rate per school. Convert the form and its
// original estimate independently so edits to school counts remain visible.
const annualHosting = (monthly,schools) => money(monthly)*Number(schools)*12/100;
function normalizeHostingBasis(s) {
  if (s.hostingAnnual) return s;
  const extras={...s.extras};
  if (extras.hosting!=null) extras.hosting=annualHosting(extras.hosting,s.schools);
  return {...s,extras,hostingAnnual:true,legacyHostingSchedule:!!extras.hosting,
    dealKey:s.dealKey ? annualHostingDealKey(s.dealKey) : s.dealKey};
}
function restoreBasis(d) {
  if (!d) return;
  const migrated=!d.hostingAnnual || !!(d.basis && !d.basis.hostingAnnual);
  if (!d.hostingAnnual) {
    if (d.hosting!=null && d.hosting!=='') {
      const schools=d.schools || d.basis?.schools;
      if (!d.basis && money(d.hosting)) d.legacyHostingSchedule=true;
      // An incomplete stand-alone draft may not yet have a school count.
      if (!schools && money(d.hosting)) d.pendingHostingRate=d.hosting;
      d.hosting=d.pendingHostingRate ? '' : String(annualHosting(d.hosting,schools || 0));
    }
    d.hostingAnnual=true;
  }
  // Earlier drafts stored the directory position ("d1") rather than the district ID.
  if (d.basis) {
    d.basis=normalizeHostingBasis(d.basis);
    d.basis.districtId ??= districts.find(item=>item.name===d.basis.district)?.id || '';
    d.preset=d.basis.districtId;
  } else if (/^d\d+$/.test(d.preset)) {
    d.preset=districts.find(item=>item.name===d.district)?.id || '';
  }
  // A non-payable document number cannot be used as an invoice number.
  if (d.basis?.payable === false) d.basis.number = '';
  return migrated;
}
function saveMigration(key,record) {
  try {sessionStorage.setItem(key,JSON.stringify(record));} catch {failed=true;}
}
let data=fresh(), stored=false, failed=false;
try {
  const saved=JSON.parse(sessionStorage.getItem(storageKey));
  if(saved && /^MD-CNTR-\d{8}-\d{1,4}$/.test(saved.ref)) {data=saved;stored=true;}
  if (restoreBasis(data) && stored) saveMigration(storageKey,data);
  if(!data.payMode){data.payMode='manual';data.ready=false;}
  if(data.reviewVersion!==reviewVersion || !data.signed){
    data.cureUnit ??= "calendar";
    data.ready=false;
    data.viewMonths ??= 3;
  }
  // Preserve free-form school descriptions from earlier drafts for review.
  if(!data.coverage){
    data.coverage=!data.sites || /^(все школы( округа)?|all (district )?schools)\.?$/i.test(data.sites)?'all':'selected';
    if(data.coverage==='all')data.sites='';
    data.ready=false;
  }
} catch {failed=true;}
prepareDraft(data);

function forSignature(){
  return data.ready && data.reviewLanguage===document.documentElement.lang;
}
function render() {
  for(const [id,label] of Object.entries({
    print:t('Печать / PDF','Print / PDF'),export:t('Скачать HTML','Download HTML'),
    edit:stored?t('Изменить договор','Edit agreement'):t('Заполнить договор','Complete agreement'),
    fresh:t('Новый договор','New agreement')
  })) {
    const b=$('#'+id);
    b.innerHTML=icon(id)+'<span>'+label+'</span>';
    b.setAttribute('aria-label',label);
    b.title=label;
  }
  $('#saved').hidden=!failed;
  $('#saved').textContent=failed?t('Локальное сохранение недоступно. Скачайте копию.','Storage unavailable. Download a copy.'):'';
  $('#contents').innerHTML=icon('list')+t('Содержание','Contents');
  $('#folio').textContent='@page { @bottom-left {content:"Mega Digital LLC   /   '+data.ref+'   /   '+(forSignature()?t('На подпись','For signature'):t('Проект','Draft'))+'";font:9pt Arial;color:#454545} }';
  $('article').innerHTML=agreement(data,forSignature());
  $('nav').innerHTML=all('article section').map(s=>'<a href="#'+s.id+'">'+s.querySelector('h2').innerHTML+'</a>').join('');
  track();
}
function track(){
  if(documentPage.hidden || $('#contract-page').hidden)return;
  const y=$('.bar').getBoundingClientRect().bottom;
  document.documentElement.style.setProperty('--top',$('.bar').offsetHeight+'px');
  const sections=all('article section');
  const last=window.scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  const i=last?sections.length-1:Math.max(0,sections.findLastIndex(s=>s.getBoundingClientRect().top<=y+56));
  const active=all('nav a')[i];
  if(!active || active.hasAttribute('aria-current')) return;
  $('nav [aria-current]')?.removeAttribute('aria-current');
  active.setAttribute('aria-current','location');
  $('#jump').innerHTML=icon('list')+t('Содержание','Contents')+' · '+active.lastChild.textContent;
}
function menu(open){
  if(open){
    const offset=$('.bar').getBoundingClientRect().top;
    if(offset>0)window.scrollBy(0,offset);
    track();
  }
  $('aside').classList.toggle('open',open);
  $('#jump').setAttribute('aria-expanded',String(open));
}
$('#jump').onclick=()=>menu(!$('aside').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#jump'))menu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('aside').classList.contains('open')){menu(false);$('#jump').focus();}});
addEventListener('scroll',track,{passive:true});
addEventListener('resize',track);
$('#fresh').onclick=()=>{
  if(!confirm(t('Начать новую сделку? Сохраните текущие документы заранее. Черновик этой вкладки будет очищен.','Start a new deal? Save your current documents first. This will clear the draft in this tab.')))return;
  discardEdit();
  data=fresh();prepareDraft(data);stored=false;
  try{sessionStorage.removeItem(storageKey);}catch{failed=true;}
  render();editor();DealBuilder.restart();
};
$('#print').onclick=()=>window.print();
$('#export').onclick=()=>{
  const copy=document.implementation.createHTMLDocument(t('Договор со школьным округом · ','School District Agreement · ')+data.ref);
  copy.documentElement.lang=document.documentElement.lang;
  for(const selector of ['meta[charset]','meta[name=viewport]','#paper','#folio'])copy.head.append($(selector).cloneNode(true));
  for (const style of copy.head.querySelectorAll('style')) {
    style.removeAttribute('media');
    style.removeAttribute('data-contract');
  }
  const main=copy.createElement('main');
  main.className='portable';
  const print=copy.createElement('button');
  print.textContent=t('Печать / PDF','Print / PDF');
  print.setAttribute('onclick','window.print()');
  main.append(print,$('article').cloneNode(true));
  copy.body.append(main);
  const blob=new Blob(['<!doctype html>\n',copy.documentElement.outerHTML],{type:'text/html;charset=utf-8'});
  const a=document.createElement('a');
  a.download=data.ref+(forSignature()?'':'-draft')+'-'+copy.documentElement.lang+'.html';
  a.href=URL.createObjectURL(blob);
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};

// Empty fields are permitted in drafts only. The editor never signs for a party.
let dirty=false;
let step=0, draftIdentity, currentScope, scopeCounts, imported=false, lastCalculated;
const sourceLink=(url,title)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+' ↗</a>';
const f = key=>form.elements.namedItem(key);
function field(key,label,type='text',attrs='') {
  const area=type==='area';
  return '<label class="'+(area?'wide':'')+'">'+label+
    (area?'<textarea rows="2" '+(attrs || 'maxlength="1400"')+' name="'+key+'">'+safe(data[key])+'</textarea>':
    '<input type="'+type+'" name="'+key+'" maxlength="180" value="'+safe(data[key])+'" '+attrs+'>')+'</label>';
}
function check(key,label){
  return '<label class="check"><input type="checkbox" name="'+key+'" '+((key==='ready'?forSignature():data[key])?'checked':'')+'>'+label+'</label>';
}
function picker(key,label,options,wide=false){
  return '<label class="'+(wide?'wide':'')+'">'+label+'<span class="selectwrap"><select name="'+key+'">'+Object.entries(options).map(([v,name])=>'<option value="'+v+'" '+(String(data[key]??'')===v?'selected':'')+'>'+safe(name)+'</option>').join('')+'</select><span class="chevron" aria-hidden="true">'+controlIcons['district-arrow']+'</span></span></label>';
}
const numeric=(k,label,min=0,max=1000000,delta='.01',more='')=>field(k,label,'number','min="'+min+'" max="'+max+'" step="'+delta+'" '+more);
const heading=label=>'<h3>'+label+'</h3>';
const note=label=>'<p>'+label+'</p>';
function verificationFields(){
  const labels=safeguards();
  const area=key=>field(key,labels[key],'area');
  return heading(t('D · Согласование и уведомления','D · Authorization and notices'))+
    field('boardDate',labels.boardDate,'date','max="'+fresh().issued+'"')+
    field('boardRef',labels.boardRef,'text',t('placeholder="Из решения совета округа"','placeholder="From the district board resolution"'))+
    field('minutesRef',labels.minutesRef,'area',t('maxlength="1400" placeholder="Дата, номер протокола и запись о голосовании"','maxlength="1400" placeholder="Date, minutes reference and vote record"'))+
    field('approval',t('Основание полномочий и приложения','Authority to sign and supporting documents'),'area')+
    area('authorized')+area('funding')+area('backupContact')+
    numeric('reminderDays',labels.reminderDays,1,3650,1)+numeric('disputeDays',labels.disputeDays,1,3650,1)+
    heading(t('E · Поддержка и передача данных','E · Service continuity and data handover'))+
    note(t('Для данных учеников требуется подписанное приложение об обработке данных.','Student data requires a signed data processing addendum.'))+
    ['incident','recovery','transfer','emergency','dataTerms','riskTerms'].map(area).join('');
}
function issueChecks(){
  return check('registerChecked',t('Номер проверен в общем журнале и закреплён за этой сделкой. Автопроверка только в этом браузере.','The shared register confirms this number for this deal. Automatic checks are local to this browser.'))+
    check('boardChecked',t('Полномочия, протокол голосования и финансирование сверены с подтверждающими документами.','Authority, vote record and funding verified against supporting documents.'));
}
function resetEvidence(){
  for(const k of ['registerChecked','boardChecked','indexChecked'])f(k).checked=false;
}
// Calendar-month fractions match Pricing Strategy, including leap-day and short-month boundaries.
function periodTotal(d,netOnly=false){
  if(!d.start||!d.billFrom||!d.billThrough||d.billThrough<d.billFrom||d.billFrom<d.start||d.billThrough>end(d.start,1))return null;
  const period=billingAllocation(d.start,new Date(d.billFrom),new Date(d.billThrough));
  const p=price(d);
  if(!Number.isSafeInteger(p.subtotal))return null;
  let net=0,taxable=0;
  for(const [k,value] of Object.entries(p.amounts)){
    const amount=oneTimeService(k)?oneTimeCharge(d,k):
      k==='hosting' && !legacyHosting(d)?hostingForPeriod(value,period.start,period.end):period.portion(value,12);
    net+=amount;
    if(d['tax_'+k])taxable+=amount;
  }
  return netOnly?net:net+Math.floor(taxable/100)*p.rate+Math.round((taxable%100)*p.rate/100);
}
function linkProblems(d){
  const s=d.basis;
  if(!s)return d.linked?[t('исходный расчёт','original estimate')]:[];
  const issues=[];
  if(s.termsRevision!=='1.3')issues.push(t('редакция условий — обновите расчёт','terms version — refresh estimate'));
  if(d.preset!==s.districtId || d.district!==s.district || +d.schools!==s.schools || +d.students!==s.students)issues.push(t('округ и численность','district and counts'));
  if(s.signed && d.signed!==s.signed)issues.push(t('дата заключения договора','agreement signing date'));
  if(d.start!==s.start)issues.push(t('дата начала оказания услуг','service start date'));
  if(+d.years!==s.years)issues.push(t('срок договора','contract term'));
  if(money(d.base)!==money(s.rate)||
    serviceKeys.some(k=>hasService(d,k)!==hasService(s.extras,k) || money(d[k])!==money(s.extras[k])))issues.push(t('ставка или услуги','rate or services'));
  if(s.tax!=='pending' && (d.tax!==s.tax || (collects(d)&&['license',...serviceKeys].some(k=>
    (k==='license'||money(d[k])) && d['tax_'+k]!==s.taxable[k]))))issues.push(t('налоги','tax'));
  if(d.billFrom!==s.from || d.billThrough!==s.through)issues.push(t('период','period'));
  if(s.number && (d.payMode!==s.method || d.payCycle!==s.cycle || d.due!==s.due))issues.push(t('график платежей','payment terms'));
  if((s.number && d.invoiceRef!==s.number) || (s.reference?.startsWith('MD-CNTR-')&&s.reference!==d.ref))issues.push(t('номер','reference'));
  if(+d.years>1 && (indexed(d)!==!!s.enabled || (indexed(d) && (d.month!==s.month || +d.cpi!==+s.index ||
    ['cap','floor'].some(k=>String(d[k]??'')!==String(s[k]??''))))))issues.push('CPI-U');
  const total=periodTotal(d,s.tax==='pending');
  if(!Number.isSafeInteger(s.amount)||!Number.isSafeInteger(total)||s.amount!==total)
    issues.push(t('итог периода','period total')+' ('+usd(s.amount)+' → '+usd(total)+')');
  return issues;
}
function reviewIssue(d){
  if(!d.signed)return ['signed',t('Укажите дату заключения договора.','Enter the agreement signing date.')];
  if(!d.start)return ['start',t('Укажите дату начала оказания услуг.','Enter the service start date.')];
  const meaningful=x=>/[\p{L}\p{N}]/u.test(String(x||'')) && !/^(?:n\/?a|tbd|уточняется|нет данных)$/i.test(String(x).trim());
  const incomplete=['district','sdName','sdRole','sdAddress','coName','coRole','coAddress','census','delivery','support','approval','notice','payment',
    ...Object.keys(safeguards()),'cureDays','cureUnit',...(documented(d)?['proof']:[])].find(k=>!meaningful(d[k]));
  if(incomplete)return [incomplete,t('Укажите согласованные сведения без прочерков.','Enter agreed details without placeholder marks.')];
  const now=fresh().issued;
  const parts=/^MD-CNTR-(\d{2})(\d{2})(\d{4})-(0|[1-9]\d{0,3})$/.exec(d.ref);
  const day=parts&&parts[3]+'-'+parts[1]+'-'+parts[2];
  if(!parts||+parts[4]>1439||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)
    return ['registerChecked',t('Исправьте дату или минуты в номере договора.','Correct the date or minutes in the agreement number.')];
  if(d.billFrom && d.billThrough && !Number.isSafeInteger(periodTotal(d)))return ['billFrom',t('Проверьте суммы и даты первого договорного года.','Check first-year dates and amounts.')];
  if(d.boardDate>now)return ['boardDate',t('Подтвердите состоявшееся решение совета.','Enter an approval already obtained.')];
  if(d.boardDate>d.signed)return ['boardDate',t('Согласование должно состояться к дате заключения договора.','Approval is required by the agreement signing date.')];
  if(d.payMode==='auto'&&d.due&&d.due<now)return ['due',t('Для нового списания выберите текущую или будущую дату.','Choose today or a future debit date.')];
  if(d.payMode==='auto'&&!d.due)return ['due',t('Укажите дату списания.','Enter the debit date.')];
  if(!d.due)return ['due',t('Укажите срок оплаты.','Enter the payment due date.')];
  if(d.due && d.due<d.issued)return ['due',t('Дата платежа предшествует выпуску документа.','Payment predates issue.')];
  if(d.due<d.start)return ['due',t('Дата платежа не может предшествовать началу оказания услуг.','Payment cannot precede the service start date.')];
  if(d.due && d.due<(d.billFrom||d.start) && !meaningful(d.advance))return ['advance',t('Укажите основание аванса или исправьте дату.','Document the agreed prepayment or correct the date.')];
  if(d.due && d.due>end(d.start,d.years) && !meaningful(d.advance))return ['advance',t('Уточните оплату после окончания договора.','Document payment after expiry.')];
  if(indexed(d)){
    if(!d.verifiedOn||d.verifiedOn>now||d.verifiedOn.slice(0,7)<=d.month)return ['verifiedOn',t('Укажите дату фактической сверки после опорного месяца.','Enter actual verification date after the reference month.')];
    if(!meaningful(d.indexSource))return ['indexSource',t('Укажите источник значения BLS.','Provide the BLS record reference.')];
    if(!d.indexChecked)return ['indexChecked',t('Проверьте значение по опубликованным данным BLS.','Verify against published BLS data.')];
  }
  if(!d.boardChecked)return ['boardChecked',t('Подтвердите проверку полномочий.','Confirm authority review.')];
  if(!d.registerChecked)return ['registerChecked',t('Сверьте номер с общим журналом.','Check the shared register.')];
  const changes=linkProblems(d);
  if(changes.length)return ['ready',t('Расхождение с расчётом — ','Mismatch with estimate — ')+changes.join(', ')+t('. Обновите расчёт или сохраните проект.','. Refresh the estimate or save a draft.')];
}

function people(prefix){
  return field(prefix+'Name',t('Представитель','Representative'))+field(prefix+'Role',t('Должность','Title'))+
    field(prefix+'Address',t('Почтовый адрес','Mailing address'),'text',t('placeholder="Улица, город, штат и индекс"','placeholder="Street, city, state and ZIP code"'))+
    field(prefix+'Mail',t('Эл. почта для уведомлений','Email for notices'),'email')+
    (prefix==='co'?field('coPhone',t('Телефон для срочной связи','Emergency phone number'),'tel'):'');
}
// Compare the actual inputs behind the first-year price. A monthly amount
// alone cannot be compared with a whole year, especially with one-time work.
function differences(d) {
  const issues=linkProblems(d);
  if(d.basis && d.orderRef!==(d.basis.orderRef||''))issues.push(t('внешний номер','order reference'));
  return issues;
}
function checkLink(d,p) {
  const changes=differences(d), box=$('#difference');
  box.hidden=!changes.length;
  if(box.hidden)return;
  const s=d.basis;
  let msg=t('Расхождения с расчётом — ','Differences from the estimate — ')+changes.join(', ')+'.';
  if(s && Number.isSafeInteger(s.amount)){
    msg+=t(' В документе за ',' The document for ')+date(s.from)+' — '+date(s.through)+t(' указано ',' shows ')+usd(s.amount)+'.';
    const comparable=s.tax==='pending'?p.subtotal:p.total;
    if(s.from===s.start && s.through===end(s.start,1) && comparable!=null && comparable!==s.amount)
      msg+=t(' Разница за год — ',' Annual difference — ')+usd(Math.abs(comparable-s.amount))+'.';
  }
  $('#differenceText').textContent=msg+t(' До сверки можно сохранить только проект.',' Only a draft can be saved until the figures match.');
}
$('#recalculate').onclick=()=>DealBuilder.go('estimate');

// Only this tab can resume the in-progress form. The applied copy remains
// separate so refreshing the editor cannot substitute the previous district.
const editKey='md.deal.edit.v1';
const languageStepKey='md.deal.languageStep';
function saveEdit(force=false){
  if(editorPage.hidden && !imported && !force)return;
  const fields=read();
  fields.ready=false;
  try {
    sessionStorage.setItem(editKey,JSON.stringify({fields,step,imported}));
    return true;
  } catch {
    $('#resume').hidden=false;
    $('#resume').textContent=t('Не удалось сохранить черновик. Перед обновлением примените изменения и скачайте копию.','Could not save this draft. Apply your changes and download a copy before refreshing.');
    return false;
  }
}
function restoreEdit(){
  let record;
  try{record=JSON.parse(sessionStorage.getItem(editKey));}catch{return;}
  const d=record?.fields;
  if(!d || !/^MD-CNTR-\d{8}-\d{1,4}$/.test(d.ref))return;
  const migrated=restoreBasis(d);
  prepareDraft(d);
  if(d.linked && (!d.basis || d.basis.reference!==d.ref || (d.basis.number && d.basis.number!==d.invoiceRef)))return;
  if(migrated)saveMigration(editKey,record);
  editor(null,record);
}
function discardEdit(){
  try{sessionStorage.removeItem(editKey);}catch{failed=true;}
  $('#resume').hidden=true;
}
function identity(d) {
  return {ref:d.ref,issued:d.issued,reservation:d.reservation,linked:!!d.linked,basis:d.basis,
    legacyHostingSchedule:d.legacyHostingSchedule,pendingHostingRate:d.pendingHostingRate};
}
function editor(snapshot,record) {
  const previous=snapshot && f('district') ? read() : null;
  const basis=snapshot || (record?.fields || data).basis;
  const districtSite=includesDistrictSite(basis);
  // A valid volume quote can exceed the standalone editor's default entry limit.
  const serviceMax=key=>Math.max(key==='hosting'?maxAnnualHosting:1_000_000,Number(basis?.extras?.[key] || 0));
  $('#resume').hidden=true;
  dirty=!!snapshot || !!record;
  imported=!!snapshot || !!record?.imported;
  draftIdentity=identity(data);
  currentScope=data.coverage;
  scopeCounts={};
  const names=[t('Стороны','Parties'),t('Поставка и срок','Delivery and term'),t('Стоимость','Pricing'),t('Налоги и выпуск','Tax and issuance')];
  $('#steps').innerHTML=names.map((name,i)=>'<button type="button" data-step="'+i+'"><span>0'+(i+1)+'</span>'+name+'</button>').join('');
  $('#apply').textContent=t('Открыть договор','Open agreement');
  $('#next').textContent=t('Далее','Next');
  const districtList=Object.fromEntries(districts.map(item=>[item.id,item.name]));
  const parties=picker('preset',t('Справочник округов Пенсильвании','Pennsylvania district directory'),{'':t('Ввести вручную','Enter manually'),...districtList},true)+
    '<p id="snapshot"></p>'+field('district',t('Юридическое название округа','District legal name'))+
    picker('coverage',t('Охват школ','Schools covered'),schoolScopes())+
    numeric('schools',t('Количество школ','Number of schools'),1,10000,1)+numeric('students',t('Количество учеников','Number of students'),1,10000000,1)+
    '<div class="panel wide" id="selection">'+note(t('Численность учитывается только по выбранным школам.','Enrollment includes only the selected schools.'))+
    field('sites',t('Приложение C · по одной школе в строке','Exhibit C · one school per line'),'area','maxlength="200000"')+'</div>'+
    heading(t('Представитель округа','District representative'))+people('sd')+heading('Mega Digital LLC')+people('co');
  const dateLimits='min="1900-01-01" max="9999-12-31"';
  const schedule=field('signed',signingLabel,'date',dateLimits)+field('start',serviceLabel,'date',dateLimits)+
    '<label>'+t('Срок договора','Contract term')+'<span class="term-input"><input type="number" name="years" min="1" max="100" step="1" value="'+safe(data.years)+'"><span>'+t('лет','years')+'</span></span></label>'+
    '<label>'+t('Дата окончания договора','Contract end date')+'<output id="range"></output></label>'+
    field('census',t('Дата среза и порядок ежегодного подсчёта учеников','Census date and annual enrollment method'),'area')+
    heading(t('Первоначальное развёртывание','Initial deployment'))+
    '<div class="wide deployment-plan" id="contractDeployment" aria-live="polite"></div>'+
    t('<details class="wide deployment-scope"><summary>Сроки и состав работ</summary>','<details class="wide deployment-scope"><summary>Timeline and scope of work</summary>')+
    note(deliveryCommitment(districtSite))+note(deployment.early)+
    deployment.scopeFor(districtSite).map(([name,description])=>'<p><b>'+name+'.</b> '+description+'</p>').join('')+'</details>'+
    heading(t('Модули в поставке','Included modules'))+
    Object.entries(modules(districtSite)).map(([key,name])=>check(key,name)).join('')+
    field('delivery',t('Проверка и приёмка сайтов и систем','Review and acceptance of websites and systems'),'area')+
    field('support',t('Канал поддержки, часы работы и сроки реакции','Support channel, hours and response times'),'area')+
    numeric('cureDays',t('Срок устранения с получения уведомления, дней','Cure period from notice, days'),1,3650,1)+
    picker('cureUnit',t('Тип дней','Day type'),{calendar:t('Календарные','Calendar'),business:t('Рабочие','Business')})+
    (data.cure?note(t('Проверьте прежнее условие — ','Review previous term — ')+safe(data.cure)):'')+
    numeric('viewMonths',t('Показ сайта без редактирования, мес. (§ 7)','View-only website period in months (§ 7)'),1,1200,1)+
    verificationFields();
  const pricing=numeric('base',t('База, USD за ученика в год','Base rate, USD per student per year'),.01,100000,.01,'placeholder="'+t('Например, 12.00','Example 12.00')+'"')+
    picker('index',t('Индексация со второго года','Indexation from year two'),{'':t('Не согласована','Undecided'),off:t('Без индексации','None'),annual:t('Ежегодно по CPI-U','Annual CPI-U')})+
    '<div class="panel wide" id="indices">'+note(t('Пустой предел означает отсутствие ограничения. Минимум 0% исключает снижение. ','Leave a limit blank to omit it. A 0% floor prevents decreases. ')+sourceLink('https://data.bls.gov/timeseries/CUUR0000SA0','BLS · CUUR0000SA0'))+
    field('month',t('Опорный месяц','Reference month'),'month','max="'+fresh().issued.slice(0,7)+t('" placeholder="ГГГГ-ММ"','" placeholder="YYYY-MM"'))+
    numeric('cpi',t('Исходный индекс','Initial index'),.001,100000,.001)+numeric('floor',t('Минимум изменения, %','Change floor, %'),-100,100)+numeric('cap',t('Потолок роста, %','Increase cap, %'),0,100)+
    field('verifiedOn',t('Дата сверки с BLS','Date checked against BLS'),'date')+
    field('indexSource',t('Выпуск BLS или ссылка на ряд и период','BLS release or series and period link'))+
    check('indexChecked',t('Сверил месяц и опубликованный индекс CUUR0000SA0 с BLS.','I checked the month and published CUUR0000SA0 value with BLS.'))+'</div>'+
    heading(t('Дополнительные услуги','Additional services'))+
    serviceKeys.map(key=>key==='hosting'
      ? numeric(key,t('Хостинг · USD за весь округ в год','Hosting · USD per district per year'),0,serviceMax(key))
      : oneTimeService(key) ? numeric(key,services()[key]+t(' · USD за округ, разово',' · USD per district, one time'),0,serviceMax(key),.01,key==='districtApi'?'readonly':'')
      : numeric(key,services()[key]+t(' · USD за школу в месяц',' · USD per school per month'),0,serviceMax(key))).join('')+
    field('notice',t('Срок предоставления расчёта до начала года и порядок согласования','Advance notice of annual pricing and approval process'),'area')+
    heading(t('Оплата','Payment'))+
    picker('payMode',t('Способ оплаты','Payment method'),paymentMethods())+
    picker('payCycle',t('Периодичность платежей','Payment frequency'),paymentCycles())+
    t('<p id="autopayNote">Для автоплатежа требуется разрешение округа. Не вводите банковские данные.</p>','<p id="autopayNote">Autopay requires district authorization. Do not enter banking information.</p>')+
    field('advance',t('Основание аванса или платежа за пределами срока','Basis for prepayment or payment outside the contract term'),'text',t('placeholder="Только если предусмотрено договором"','placeholder="Only if specified in the agreement"'))+
    field('payment',t('Порядок и сроки оплаты','Payment terms and schedule'),'area')+
    heading(t('Документы первого года','Year-one documents'))+
    field('invoiceRef','<span id="documentLabel"></span>')+
    field('billFrom',t('Начало расчётного периода','Billing period start'),'date')+
    field('billThrough',t('Конец расчётного периода','Billing period end'),'date')+
    field('orderRef',t('Номер заказа или внешний номер договора','PO or external contract number'),'text',t('placeholder="Если присвоен округом"','placeholder="If assigned by the district"'))+
    field('due', '<span id="dueLabel"></span>','date');
  const issue=picker('tax',t('Налог с продаж','Sales tax'),taxOptions(),true)+
    '<p id="annual-tax-review" aria-live="polite"></p>'+
    note(t('Для разных ставок и частичных льгот нужны отдельные расчёты. ','Use separate estimates for different tax rates and partial exemptions. ')+
    sourceLink('https://www.pa.gov/agencies/revenue/resources/tax-rates',t('Ставки PA','PA rates'))+' · '+
    sourceLink('https://www.pa.gov/content/dam/copapwp-pagov/en/revenue/documents/formsandpublications/formsforbusinesses/sut/documents/rev-1220.pdf','REV-1220'))+
    '<div class="panel wide" id="taxlines">'+heading(t('Облагаемые позиции','Taxable items'))+
    check('tax_license',t('Лицензия','License'))+
    serviceKeys.map(key=>check('tax_'+key,services()[key])).join('')+'</div>'+
    field('proof',t('Основание, реквизиты REV-1220, срок действия и разрешение для Direct Pay','Basis, REV-1220 reference, validity and Direct Pay permit if applicable'),'area',t('maxlength="1400" placeholder="Номер и срок действия подтверждающего документа"','maxlength="1400" placeholder="Supporting document number and validity dates"'))+
    heading(t('Проверка перед выпуском','Review before issuance'))+
    '<p id="identity"></p>'+note(t('Защита данных · ','Data protection · ')+
      sourceLink('https://studentprivacy.ed.gov/ferpa','FERPA')+' · '+sourceLink('https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions','COPPA'))+
    note(t('Договоры, созданные в одну минуту, могут получить одинаковый номер.','Agreements created in the same minute may share a reference number.'))+
    '<p id="period-review" class="wide"></p>'+
    '<button type="button" id="renew-reference">'+t('Обновить номер по текущему времени','Refresh number from clock')+'</button>'+
    issueChecks()+
    check('ready',t('Стороны проверили текст, полномочия, состав поставки, численность, цены, налоги и сроки отключения. Подготовить экземпляр для подписи.',
      'The parties have reviewed the terms, authority, scope, counts, prices, taxes and shutdown timelines. Prepare a copy for signature.'));
  form.querySelector('footer').append($('#error'));
  $('#panels').innerHTML=[parties,schedule,pricing,issue].map(s=>'<div class="panel pane">'+s+'</div>').join('');
  if(snapshot) fillFromPricing(snapshot,previous);
  if(record){
    const d=record.fields;
    d.cureUnit ??= 'calendar';
    d.viewMonths ??= 3;
    draftIdentity=identity(d);
    currentScope=d.coverage;
    for(const el of form.elements){
      if(!el.name)continue;
      if(el.type==='checkbox')el.checked=!!d[el.name];
      else el.value=d[el.name]??'';
    }
  }
  resetEvidence();
  f('ready').checked=false;
  lastCalculated=calculatedTerms(read());
  $('#renew-reference').hidden=!!draftIdentity.linked;
  $('#renew-reference').onclick=()=>{
    if(draftIdentity.linked)return;
    const next=fresh();
    draftIdentity={ref:next.ref,issued:next.issued,reservation:next.reservation};
    f('registerChecked').checked=f('ready').checked=false;
    $('#error').textContent='';
    refresh();
  };
  const initialMonth=f('month').value;
  const initialIndex=f('cpi').value;
  f('cpi').onblur=()=>{
    const input=f('cpi');
    if(!input.value || input.valueAsNumber===0){
      input.value=f('month').value===initialMonth?initialIndex:'';
      f('ready').checked=false;
    }else if(input.validity.valid)input.value=input.valueAsNumber.toFixed(3);
  };
  all('[data-step]').forEach(b=>b.onclick=()=>showStep(+b.dataset.step));
  refresh();
  showStep(record?.step>=0 && record.step<=3 ? record.step : 0);
  if(snapshot)saveEdit();
}
function showStep(i){
  step=i;
  if(dirty && !editorPage.hidden && form.contains(document.activeElement))saveEdit();
  all('[data-step]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  all('.pane').forEach((p,j)=>p.hidden=i!==j);
  $('#next').hidden=i===3;
  clearFieldError();
  if(!editorPage.hidden && $('#steps').getBoundingClientRect().top<0)
    $('#steps').scrollIntoView({block:'start'});
}
function read(){
  const d={...draftIdentity,defaultsVersion:1,hostingAnnual:true};
  for(const el of form.elements)if(el.name)d[el.name]=el.type==='checkbox'?el.checked:el.value.trim();
  return d;
}
function refresh(){
  const d=read();
  f('start').min=d.signed || '1900-01-01';
  $('#contractDeployment').innerHTML=deploymentSchedule(d).map(([label,value])=>
    '<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('');
  f('invoiceRef').readOnly=!!d.linked && !!d.basis?.number;
  f('preset').disabled=!!d.linked;
  const totalForDates=periodTotal(d);
  const summary=$('#period-review');
  summary.hidden=!d.billFrom||!d.billThrough||!Number.isSafeInteger(totalForDates);
  summary.textContent=summary.hidden?'':date(d.billFrom)+' – '+date(d.billThrough)+' · '+usd(totalForDates)+
    (d.tax==='pending'?t(' до налога',' before tax'):'')+
    (oneTimeCharge(d,'districtApi')?t(' · Включена настройка API округа.',' · Includes district API setup.'):'')+
    (oneTimeCharge(d,'custom')?t(' · Включена разовая доработка.',' · Includes one-time development.'):'');
  $('#identity').textContent=d.ref+' · '+t('Составлен ','Prepared ')+date(d.issued);
  const item=districts.find(row=>row.id===d.preset);
  f('district').readOnly=!!(d.linked && item && d.district===item.name);
  $('#snapshot').textContent=item?item.county+' · '+item.year:'';
  $('#snapshot').hidden=!$('#snapshot').textContent;
  $('#selection').hidden=d.coverage!=='selected';
  $('#documentLabel').textContent=d.payMode==='auto'?t('Номер уведомления о списании','Debit notice number'):t('Номер инвойса на оплату','Invoice number');
  $('#autopayNote').hidden=d.payMode!=='auto';
  $('#dueLabel').textContent=d.payMode==='auto'?t('Дата списания','Debit date'):t('Срок оплаты','Payment due date');
  for(const key of ['billFrom','billThrough']){
    f(key).min=d.start;
    f(key).max=d.start && f('start').validity.valid ? end(d.start,1) : '';
  }
  const valid=d.start && d.years && f('years').validity.valid && f('start').validity.valid;
  const plural=new Intl.PluralRules(document.documentElement.lang).select(Number(d.years));
  $('.term-input span').textContent=plural==='one'?t('год','year'):plural==='few'?t('года','years'):t('лет','years');
  $('#range').textContent=valid && !end(d.start,d.years).startsWith('+')?date(end(d.start,d.years)):'—';
  $('#indices').hidden=!indexed(d);
  $('#taxlines').hidden=!collects(d);
  f('districtApi').parentElement.hidden=!money(d.districtApi);
  for(const key of serviceKeys) f('tax_'+key).parentElement.hidden=!hasService(d,key);
  f('proof').parentElement.hidden=!documented(d);
  const p=price(d);
  const taxLines=[t('Первый год до налога — ','Year one before tax — ')+usd(p.subtotal)];
  if(d.tax==='pending') taxLines.push(t('Налог уточняется','Tax pending'));
  else {
    taxLines.push(t('Облагаемая сумма — ','Taxable amount — ')+usd(p.taxable),t('Налог — ','Tax — ')+usd(p.tax),t('Итого — ','Total — ')+usd(p.total));
  }
  $('#annual-tax-review').textContent=taxLines.join(' · ');
  $('.summary-ref').textContent=d.ref;
  $('#summary-district').textContent=d.district||t('Школьный округ','School district');
  const rows=[
    [t('Школы','Schools'),d.schools?fmt(d.schools):'—'],
    [t('Ученики','Students'),d.students?fmt(d.students):'—'],
    [t('Дата заключения','Signing date'),date(d.signed)],
    [t('Начало услуг','Service start'),date(d.start)],
    [t('Срок договора','Contract term'),d.years?d.years+' '+$('.term-input span').textContent:'—'],
    [t('Способ оплаты','Payment method'),paymentMethods()[d.payMode]],
    ...(d.invoiceRef?[[d.payMode==='auto'?t('Уведомление','Notice'):t('Инвойс','Invoice'),d.invoiceRef]]:[])
  ];
  $('#summary-data').innerHTML=rows.map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+safe(value)+'</dd></div>').join('');
  checkLink(d,p);
  $('#estimate').innerHTML=(p.total===null?t('Первый год до налога','First year before tax'):t('Первый год, итог','First-year total'))+'<b>'+usd(p.total??p.subtotal)+'</b>';
}
function resetTax(){
  f('tax').value='pending';f('proof').value='';
  for(const key of ['license',...serviceKeys])f('tax_'+key).checked=true;
}
function clearFieldError(){
  $('#error').textContent='';
  const field=form.querySelector('[aria-errormessage="error"]');
  if(field){
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-errormessage');
  }
}
form.oninput=e=>{
  dirty=true;
  clearFieldError();
  const changed=e.target.name;
  if(changed==='hosting')delete draftIdentity.pendingHostingRate;
  if(changed==='preset' && !draftIdentity.linked){
    for(const k of [...Object.keys(safeguards()),'advance'])f(k).value='';
  }
  if(changed!=='ready')f('ready').checked=false;
  if(['index','cpi','month','indexSource','verifiedOn'].includes(changed))f('indexChecked').checked=false;
  if(['district','preset'].includes(changed))resetEvidence();
  if(!['registerChecked','boardChecked','indexChecked','ready'].includes(changed))f('boardChecked').checked=false;
  if(e.target.name==='preset'){
    if(stored && data.district && !imported && !draftIdentity.linked){
      const next=f('preset').value===data.preset?data:fresh();
      draftIdentity={ref:next.ref,issued:next.issued,reservation:next.reservation};
    }
    const item=districts.find(row=>row.id===f('preset').value);
    f('district').value=item?.name||'';
    scopeCounts={};
    f('schools').value=currentScope==='all' && item?item.schools:'';
    f('students').value=currentScope==='all' && item?item.total:'';
    for(const key of ['sites','census','sdName','sdRole','sdMail','sdAddress','approval','invoiceRef','signed','start','billFrom','billThrough','due','orderRef'])f(key).value='';
    f('payMode').value='manual';
    f('payCycle').value='year';
    for(const [key,value] of Object.entries({...proposedTerms,...calculatedTerms(read())})) f(key).value=value;
    resetTax();
  }
  if(e.target.name==='coverage'){
    scopeCounts[currentScope]=[f('schools').value,f('students').value];
    currentScope=f('coverage').value;
    const preset=f('preset').value;
    const item=currentScope==='all' && districts.find(row=>row.id===preset);
    const [schools,students]=scopeCounts[currentScope] || [item?.schools ?? '',item?.total ?? ''];
    f('schools').value=schools;
    f('students').value=students;
  }
  if(draftIdentity.pendingHostingRate && ['schools','coverage','preset'].includes(changed)){
    const schools=f('schools').value;
    f('hosting').value=schools ? annualHosting(draftIdentity.pendingHostingRate,schools) : '';
  }
  if(e.target.name==='district')resetTax();
  if(e.target.name==='payMode')f('due').value='';
  if(e.target.name==='tax')f('proof').value='';
  const values=read();
  const next=updateCalculatedTerms(values,lastCalculated);
  for(const key of Object.keys(next)) {
    if(f(key).value===lastCalculated[key]) f(key).value=values[key];
  }
  lastCalculated=next;
  refresh();
  saveEdit();
};
function errorAt(key,msg){
  const el=f(key);
  showStep(all('.pane').indexOf(el.closest('.pane')));
  el.closest('label').after($('#error'));
  $('#error').textContent=msg;
  el.setAttribute('aria-invalid','true');
  el.setAttribute('aria-errormessage','error');
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'center'});
}
// Browser validation messages follow the browser locale, which can differ from the agreement.
function fieldError(el) {
  const v=el.validity;
  if(el.name==='start' && v.rangeUnderflow && f('signed').value)
    return t('Начало оказания услуг не может предшествовать заключению договора.','Service cannot start before the agreement is signed.');
  const bound=raw=>el.type==='date' ? date(raw).replace(/\.$/,'') :
    el.type==='number' ? Number(raw).toLocaleString(language) : raw;
  if(v.rangeUnderflow)return t('Минимальное значение — ','Minimum value — ')+bound(el.min)+'.';
  if(v.rangeOverflow)return t('Максимальное значение — ','Maximum value — ')+bound(el.max)+'.';
  if(v.stepMismatch && el.type==='number')return el.step==='1'
    ? t('Введите целое число.','Enter a whole number.')
    : t('Допустимый шаг — ','Use increments of ')+bound(el.step)+'.';
  if(el.type==='email')return t('Проверьте адрес электронной почты.','Check the email address.');
  if(el.type==='date')return t('Проверьте дату.','Check the date.');
  if(el.type==='month')return t('Проверьте месяц и год.','Check the month and year.');
  if(el.type==='number')return t('Введите число.','Enter a number.');
  return t('Проверьте значение поля.','Check the field value.');
}
form.noValidate=true;
form.onsubmit=async e=>{
  e.preventDefault();
  // Opening an unchanged copy must not overwrite the reviewed version with
  // the editor's cleared approval checkboxes, including after a locale change.
  if(stored && !dirty && draftIdentity.reservation===data.reservation) return routeDocument(true);
  const d=read();
  for(const el of form.elements){
    if(!el.name || el.closest('#indices[hidden]'))continue;
    if(!el.validity.valid)return errorAt(el.name,fieldError(el));
  }

  if(d.sdMail && d.sdMail.toLowerCase()===d.coMail.toLowerCase())return errorAt('sdMail',t('Укажите разные адреса сторон.','Use different emails for each party.'));
  const annual=price(d);
  if([annual.subtotal,annual.total].some(n=>n!==null && !Number.isSafeInteger(n)))
    return errorAt('base',t('Сумма слишком велика для точного расчёта в центах. Проверьте ставки и количество школ.','Total exceeds cent precision. Check rates and the school count.'));
  if(d.start && !/^\d{4}-\d{2}-\d{2}$/.test(d.start))return errorAt('start',t('Проверьте дату.','Check the date.'));
  if(d.start && d.years && end(d.start,d.years).startsWith('+'))return errorAt('years',t('Дата окончания выходит за пределы 9999 года.','End date must not exceed year 9999.'));
  if((d.billFrom || d.billThrough) && (!d.billFrom || !d.billThrough || d.billFrom>d.billThrough))
    return errorAt(d.billFrom?'billThrough':'billFrom',t('Проверьте обе даты расчётного периода.','Check both billing period dates.'));
  if(indexed(d)){
    if(d.month && (!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.month)||d.month>fresh().issued.slice(0,7)))return errorAt('month',t('Проверьте опорный месяц.','Check reference month.'));
    if(d.cap!=='' && d.floor!=='' && +d.floor>+d.cap)return errorAt('cap',t('Потолок ниже минимума.','Cap is below floor.'));
  }
  if(collects(d) && !Object.keys(price(d).amounts).some(key=>d['tax_'+key]))return errorAt('tax_license',t('Отметьте облагаемые позиции или измените налоговый статус.','Select taxable items or change tax status.'));
  if(documented(d) && !d.proof)return errorAt('proof',t('Укажите документ и срок действия или оставьте статус неподтверждённым.','Record proof and validity or leave status unverified.'));
  d.mismatch=differences(d).length>0;
  if(d.ready && d.mismatch)return errorAt('ready',t('Сначала устраните расхождения с расчётом. Чтобы сохранить проект, снимите отметку о выпуске.','Resolve differences from the estimate first. To save a draft, clear the confirmation in step 4.'));
  if(d.ready){
    if(d.coAddress.includes('@'))return errorAt('coAddress',t('Введите почтовый адрес компании. Электронная почта указывается отдельно.','Enter the company’s mailing address. Use the separate field for email.'));
    const issue=reviewIssue(d);
    if(issue)return errorAt(...issue);
    const required=['district','schools','students','sdName','sdRole','sdAddress','sdMail','coName','coRole','coAddress','coMail','start','years','census','delivery','support','cureDays','viewMonths','approval','base','index','notice','payment'];
    if(d.coverage==='selected' && schoolNames(d).length!==Number(d.schools)){
      return errorAt('sites',t('Количество школ в перечне должно совпадать с полем «Количество школ». Введите по одной школе в строке.','The list must match the number of schools. Enter one school per line.'));
    }
    if(indexed(d))required.push('month','cpi');
    if(d.payMode==='auto')required.push('payCycle');
    const missing=required.find(k=>!d[k]);
    if(missing)return errorAt(missing,t('Заполните поле для выпуска. Для проекта снимите отметку на шаге 4.','Required for issuance. Clear the confirmation in step 4 to keep a draft.'));
    const moduleKeys=Object.keys(modules(includesDistrictSite(d.basis)));
    if(!moduleKeys.some(k=>d[k]))return errorAt(moduleKeys[0],t('Выберите модули.','Choose included modules.'));
    if(d.tax==='pending')return errorAt('tax',t('Подтвердите налоговый статус.','Confirm the tax status.'));
  }
  if(d.coverage==='all')d.sites='';
  if(imported && stored && d.ref!==data.ref && !confirm(t('Заменить сохранённую версию договора данными из проверенного расчёта?','Replace the saved agreement with the details from the reviewed estimate?')))return;
  if(stored && d.district!==data.district && d.ref===data.ref)d.reservation=reservationId();
  d.reservation ||= reservationId();
  if(d.ready){
    const status=await reserveNumber(d.ref,d.reservation);
    if(status!=='ok')return errorAt('registerChecked',status==='taken'
      ? t('Номер занят другой сделкой. Обновите номер в следующую минуту. Для связанного расчёта исправьте номер в источнике.','Number in use. Refresh next minute. Correct a linked number in the source estimate.')
      : t('Разрешите локальное хранение для проверки номера.','Allow storage to check references.'));
  }
  d.reviewLanguage=d.ready?document.documentElement.lang:'';
  if(d.schools) {
    delete d.pendingHostingRate;
    delete draftIdentity.pendingHostingRate;
  }
  d.reviewVersion=reviewVersion;
  data=d;stored=true;dirty=false;
  try {sessionStorage.setItem(storageKey,JSON.stringify(data));failed=false;}catch{failed=true;}
  imported=false;
  if(!failed)discardEdit();
  else saveEdit();
  render();
  routeDocument(true);
};
$('#edit').onclick=()=>routeDocument(false);
$('#next').onclick=()=>showStep(step+1);
render();
editor();
restoreEdit();
try {
  const savedStep=sessionStorage.getItem(languageStepKey);
  if(savedStep!==null) {
    sessionStorage.removeItem(languageStepKey);
    if(/^[0-3]$/.test(savedStep))showStep(Number(savedStep));
  }
} catch { /* No language transition was persisted. */ }

function pricingFields(s) {
  const fields={
    schools:s.schools, students:s.students, signed:s.signed||'', start:s.start, years:s.years,
    base:s.rate, orderRef:s.orderRef,
    billFrom:s.from, billThrough:s.through,
    invoiceRef:s.number,
    tax:Object.hasOwn(taxOptions(),s.tax)?s.tax:'pending',
    payCycle:s.cycle, payMode:s.method, due:s.due,
    // The reference index applies to future reviews, not to the first-year price.
    month:s.month,cpi:Number(s.index).toFixed(3),floor:s.floor,cap:s.cap,
    index:s.years>1 && s.enabled?'annual':'off'
  };
  for(const key of serviceKeys) fields[key]=s.extras[key]??'';
  for(const key of ['license',...serviceKeys])fields['tax_'+key]=s.taxable[key]===true;
  return fields;
}
function fillFromPricing(s,previous) {
  const ref=/^MD-CNTR-\d{8}-\d{1,4}$/.test(s.reference)?s.reference:'';
  const same=previous?.basis && previous.basis.districtId===s.districtId &&
    previous.basis.district===s.district && ref===previous.ref;
  const source=same?previous:fresh();
  const fields=pricingFields(s);
  if(same && !s.number) {
    // For a draft, compare each field with its previous estimate. A changed
    // source value or a finalized billing document supersedes local edits.
    const prior=pricingFields(previous.basis);
    const sameTax=prior.tax===fields.tax;
    const sameMethod=prior.payMode===fields.payMode;
    for(const key of Object.keys(fields)) {
      if(key==='districtApi')continue;
      if(key.startsWith('tax_') && !sameTax)continue;
      if(!sameMethod && ['due','payCycle','invoiceRef'].includes(key))continue;
      if(previous[key]!=null && String(prior[key]??'')===String(fields[key]??'')) {
        fields[key]=previous[key];
      }
    }
  }
  const draft={...source,...fields,basis:s,ready:false,district:s.district,preset:s.districtId};
  if(same && !includesDistrictSite(previous.basis) && includesDistrictSite(s))draft.hub=true;
  draft.proof=same && documented(draft) && previous.tax===draft.tax ? previous.proof : '';
  if(same) updateCalculatedTerms(draft,calculatedTerms(previous));
  else prepareDraft(draft);
  for(const el of form.elements){
    if(!el.name)continue;
    if(el.type==='checkbox')el.checked=!!draft[el.name];
    else el.value=draft[el.name]??'';
  }
  draftIdentity={ref:ref || source.ref,reservation:source.reservation,issued:s.issued || source.issued,linked:true,basis:s};
  currentScope=draft.coverage;
}

  return {
    get active() { return !!draftIdentity.basis || stored; },
    get basis() { return draftIdentity.basis; },
    get reference() { return draftIdentity.ref; },
    get saved() { return stored && !dirty; },
    saveLanguageState() {
      if (dirty && !saveEdit(true)) return false;
      if (!stored) return true;
      // Merely changing the language of an applied document must not create an edit.
      try {
        if (failed) {
          sessionStorage.setItem(storageKey,JSON.stringify(data));
          if (!dirty) sessionStorage.removeItem(editKey);
        }
        sessionStorage.setItem(languageStepKey,String(step));
        return true;
      } catch { return false; }
    },
    importEstimate(snapshot) {
      snapshot=normalizeHostingBasis(snapshot);
      if (JSON.stringify(draftIdentity.basis) === JSON.stringify(snapshot) && !differences(read()).length) return true;
      if (this.active) {
        const same = this.basis?.districtId===snapshot.districtId && this.basis.district===snapshot.district && this.reference===snapshot.reference;
        const message = same ? t('Обновить условия договора по расчёту?','Update the agreement terms from the estimate?') :
          t('Заменить текущий черновик договором для ','Replace the current draft with an agreement for ')+snapshot.district+'?';
        if (!confirm(message)) return false;
      }
      editor(snapshot);
      return true;
    },
    show(preview) {
      editorPage.hidden = preview;
      documentPage.hidden = !preview;
      menu(false);
      if (preview) track();
    }
  };
})();
