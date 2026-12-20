// One initial rollout per agreement. Renewals and billing periods do not add sites.
const deployment = (() => {
  const batchSize = 10, batchDays = 7, districtDays = 2;
  const plural = new Intl.PluralRules(language);
  const quantity = (n, one, few, many, singular) =>
    nf.format(n) + ' ' + tr(({one, few, many})[plural.select(n)], singular + (n===1?'':'s'));
  const days = n => quantity(n, 'день', 'дня', 'дней', 'day');
  const duration = n => quantity(n, 'календарный день', 'календарных дня', 'календарных дней', 'calendar day');
  const summary = tr(batchDays + ' дней на каждую группу до ' + batchSize + ' школьных сайтов с полной настройкой.',
    batchDays + ' days per group of up to ' + batchSize + ' school websites, including full setup.');
  const early = tr('Компания может завершить работы досрочно. Досрочная готовность не меняет согласованную дату начала оказания услуг и начисления платы.',
    'Company may complete the work early. Early completion does not change the agreed date on which services and billing begin.');
  const scope = tr([
    ['Системы и домены', 'Компания развёртывает для Округа и каждой школы независимую систему с панелью управления и публичным сайтом на отдельном домене. На каждую школу приходится один сайт. Сайт Округа учитывается отдельно.'],
    ['Модули и сервисы', 'Для каждой системы Компания настраивает выбранные модули и согласованные подключения через API, включая сервисы ИИ и связи, если они входят в поставку. При обработке данных действуют требования раздела 5.'],
    ['Начальное наполнение', 'По материалам Округа Компания подготавливает и размещает начальный контент, создаёт категории, дополнительные поля и согласованный набор статических страниц, например «О школе».'],
    ['Почта и формы', 'Для каждого сайта Компания настраивает системную почту и проверяет доставку уведомлений. Если формы созданы через виджет, Компания настраивает и проверяет пересылку заявок на указанные Округом адреса.'],
    ['Администраторы', 'Компания создаёт профиль администратора в каждой системе и по защищённому каналу передаёт доступ назначенному Округом лицу. Остальные учётные записи создаёт администратор соответствующей системы.']
  ], [
    ['Systems and domains', 'Company deploys an independent system for District and for each school, each with an admin panel and a public website on its own domain. Each school has one website. The District website is counted separately.'],
    ['Modules and services', 'For each system, Company configures the selected modules and agreed API integrations, including AI and communications services if included in the scope. Section 5 governs data processing.'],
    ['Initial content', 'Using materials provided by District, Company prepares and publishes initial content and sets up categories, custom fields and the agreed set of static pages, such as About the School.'],
    ['Email and forms', 'Company configures system email for each website and tests notification delivery. For forms created with the widget, Company sets up and tests forwarding of submissions to the email addresses designated by District.'],
    ['Administrators', 'Company creates an administrator account in each system and securely transfers access to the person designated by District. The administrator of each system creates all other accounts.']
  ]);

  function scopeFor(districtSite) {
    if (districtSite) return scope;
    return [[scope[0][0],tr(
      'Для каждой школы Компания развёртывает независимую систему с панелью управления и публичным сайтом на отдельном домене. Сайт Округа в поставку не входит.',
      'Company deploys an independent system for each school, with an admin panel and a public website on its own domain. The District website is excluded.'
    )],...scope.slice(1)];
  }
  function plan(schools,districtSite=true) {
    const n = Number(schools);
    if (!Number.isSafeInteger(n) || n < 1 || n > 10000) return null;
    const weeks = Math.ceil(n / batchSize);
    const schoolDays = weeks * batchDays;
    const total = (districtSite ? districtDays : 0) + schoolDays;
    return {
      leadDays: total,
      district: districtSite ? days(districtDays) : '',
      sites: quantity(n, 'школьный сайт', 'школьных сайта', 'школьных сайтов', 'school website'),
      schools: days(schoolDays) + ' (' + quantity(weeks, 'неделя', 'недели', 'недель', 'week') + ')',
      total: duration(total)
    };
  }

  // ISO calendar dates stay independent of local time and daylight saving changes.
  function suggestedStart(signed, schools, districtSite) {
    const schedule = plan(schools,districtSite);
    if (!signed || !schedule) return '';
    const day = new Date(signed + 'T00:00:00Z');
    day.setUTCDate(day.getUTCDate() + schedule.leadDays);
    return day.getUTCFullYear() <= 9999 ? day.toISOString().slice(0,10) : '';
  }
  function daysBetween(signed, start) {
    if (!signed || !start) return null;
    const days = (Date.parse(start+'T00:00:00Z') - Date.parse(signed+'T00:00:00Z')) / 86400000;
    return Number.isInteger(days) && days >= 0 ? days : null;
  }

  function render(element, schedule) {
    if (!schedule) {
      element.textContent = tr('Укажите количество школ для расчёта срока развёртывания.', 'Enter the school count to calculate deployment time.');
      return;
    }
    const { district, sites, schools, total } = schedule;
    element.innerHTML = (district ? '<div><span>' + tr('Система и сайт округа','District system and website') + '</span><strong>' + district + '</strong></div>' : '') +
      '<div><span>' + sites + '</span><strong>' + schools + '</strong></div>' +
      '<div><span>' + tr('Ориентировочный срок','Estimated setup time') + '</span><strong>' + total + '</strong></div>';
  }
  return { plan, render, summary, suggestedStart, daysBetween, duration, early, scopeFor };
})();
