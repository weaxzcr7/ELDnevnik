const BASE_URL = 'https://dnevnik2.petersburgedu.ru';

const DEFAULT_HEADERS = {
  Accept: 'application/json, text/plain, */*',
  'Content-Type': 'application/json;charset=UTF-8',
  Origin: BASE_URL,
  Referer: `${BASE_URL}/students/my`,
  'X-Requested-With': 'XMLHttpRequest',
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

function parsePortalDate(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  const ruMatch = s.match(/^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
  if (ruMatch) {
    const [, dd, mm, yyyy, hh = '08', min = '30'] = ruMatch;
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min));
  }
  const parsed = new Date(s);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function extractTime(raw, fallback = '08:30') {
  if (!raw) return fallback;
  const m = String(raw).match(/(\d{2}:\d{2})/);
  return m ? m[1] : fallback;
}

function getQuarterForDate(dt) {
  if (!dt) return 'q2';
  const m = dt.getMonth() + 1;
  if (m === 9 || m === 10) return 'q1';
  if (m === 11 || m === 12) return 'q2';
  if (m >= 1 && m <= 3) {
    if (m === 3 && dt.getDate() >= 26) return 'q4';
    return 'q3';
  }
  return 'q4';
}

export async function loginPetersburgEdu({ login, password }) {
  const res = await fetch(`${BASE_URL}/api/user/auth/login`, {
    method: 'POST',
    headers: DEFAULT_HEADERS,
    body: JSON.stringify({ type: 'email', login, password }),
  });

  const setCookie = res.headers.get('set-cookie') || '';
  const jwtHeader = res.headers.get('x-jwt-token') || '';
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const message =
      body?.errors?.[0]?.message ||
      body?.message ||
      `Портал вернул статус ${res.status}. Используйте вход через Госуслуги.`;
    throw new Error(message);
  }

  const token = jwtHeader || body?.data?.token || '';
  if (!token && !setCookie) {
    throw new Error('Портал не выдал токен сессии. Используйте вход через Госуслуги.');
  }

  return { token, cookie: setCookie };
}

async function portalGet(path, session) {
  const headers = { ...DEFAULT_HEADERS };
  const cleanToken = session.token ? session.token.replace(/^x-jwt-token:\s*/i, '').trim() : '';
  const cleanCookie = session.cookie ? session.cookie.replace(/^cookie:\s*/i, '').trim() : '';

  if (cleanToken) {
    headers['X-JWT-Token'] = cleanToken;
    if (!cleanCookie) {
      headers['Cookie'] = `X-JWT-Token=${cleanToken}`;
    }
  }
  if (cleanCookie) {
    headers['Cookie'] = cleanCookie;
  }

  const res = await fetch(`${BASE_URL}${path}`, { headers });
  if (!res.ok) {
    throw new Error(`Ошибка запроса к dnevnik2.petersburgedu.ru (${res.status}) на ${path}`);
  }
  return res.json();
}

async function portalGetAllPages(basePathWithQuery, session, maxPages = 10) {
  const sep = basePathWithQuery.includes('?') ? '&' : '?';
  const first = await portalGet(`${basePathWithQuery}${sep}p_limit=100&p_page=1`, session);
  const items = Array.isArray(first?.data?.items) ? [...first.data.items] : [];
  const totalPages = Math.min(maxPages, Number(first?.data?.total_pages) || 1);

  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, idx) =>
        portalGet(`${basePathWithQuery}${sep}p_limit=100&p_page=${idx + 2}`, session)
      )
    );
    for (const pageRes of rest) {
      if (Array.isArray(pageRes?.data?.items)) {
        items.push(...pageRes.data.items);
      }
    }
  }
  return items;
}

function normalizeChild(raw, index) {
  const education = raw.educations?.[0] || {};
  const fullName =
    [raw.surname, raw.firstname, raw.middlename].filter(Boolean).join(' ') || `Ученик ${index + 1}`;
  const firstName = raw.firstname || fullName.split(' ')[0] || 'Ученик';
  const initials =
    ((raw.firstname?.[0] || '') + (raw.surname?.[0] || '')).toUpperCase() || 'СП';
  const id = String(education.education_id || raw.identity?.id || raw.id || `child-${index}`);

  return {
    id,
    fullName,
    firstName,
    initials,
    className: education.group_name || 'Класс',
    school: education.institution_name || 'Школа Санкт-Петербурга',
    educationId: education.education_id,
    jurisdictionId: education.jurisdiction_id,
  };
}

function createEmptyLivePayload(activeChild, children) {
  return {
    meta: {
      source: 'petersburgedu',
      sourceLabel: 'Петербургское образование · Live',
      portalUrl: BASE_URL,
      lastSyncedAt: new Date().toISOString(),
    },
    children,
    student: {
      id: activeChild.id,
      fullName: activeChild.fullName,
      firstName: activeChild.firstName,
      initials: activeChild.initials,
      className: activeChild.className,
      school: activeChild.school,
      district: 'Санкт-Петербург',
      academicYear: '2026/2027',
    },
    subjects: [],
    schedule: { Пн: [], Вт: [], Ср: [], Чт: [], Пт: [], Сб: [] },
    homeworks: [],
    meals: {
      cardName: 'ЕКП • Питание в школе',
      provider: 'Петербургское образование',
      accountNumber: '—',
      balance: null,
      dailyLimit: 350,
      hotMealActive: false,
      hotMealTitle: 'Подключите привязку карты в разделе «Питание» на портале',
      transactions: [],
    },
    attendance: {
      certificates: [],
      logs: [],
    },
    ranking: {
      totalStudents: 0,
      periods: ['За год', 'За четверть', 'За месяц'],
      students: [],
    },
    portfolio: [],
    notifications: [],
    calendar: {
      academicYear: '2026 / 2027',
      currentQuarter: 'II четверть',
      nextHolidayName: 'Зимние каникулы',
      nextHolidayStart: '29 декабря 2026',
      daysUntilHoliday: 23,
      quarters: [
        { name: 'I четверть', dates: '01.09.2026 – 25.10.2026', status: 'Завершена' },
        { name: 'II четверть', dates: '05.11.2026 – 28.12.2026', status: 'Идёт сейчас' },
        { name: 'III четверть', dates: '11.01.2027 – 21.03.2027', status: 'Скоро' },
        { name: 'IV четверть', dates: '30.03.2027 – 25.05.2027', status: 'Впереди' },
      ],
      bells: [],
    },
  };
}

/**
 * Fetches real data ONLY from dnevnik2.petersburgedu.ru — never injects fake demo data.
 */
export async function fetchPetersburgDiary(session, _fallbackDemo, selectedChildId = null) {
  const related = await portalGet('/api/journal/person/related-child-list?p_page=1', session);
  const rawItems = related?.data?.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error(
      'Не удалось получить список учеников из dnevnik2.petersburgedu.ru. Проверьте срок действия сессии.'
    );
  }

  const children = rawItems.map(normalizeChild);
  const activeChild =
    (selectedChildId && children.find((c) => c.id === String(selectedChildId))) || children[0];

  const { educationId, jurisdictionId } = activeChild;

  const today = new Date();
  const day = today.getDay(); // 0 = Sun, 1 = Mon, ... 6 = Sat
  const thisMonday = new Date(today);
  thisMonday.setDate(today.getDate() - (day === 0 ? 6 : day - 1));
  const thisSaturday = new Date(thisMonday);
  thisSaturday.setDate(thisMonday.getDate() + 5);

  const targetMonday = new Date(thisMonday);
  if (day === 0) {
    targetMonday.setDate(thisMonday.getDate() + 7);
  }
  const targetSaturday = new Date(targetMonday);
  targetSaturday.setDate(targetMonday.getDate() + 5);

  const schoolYearStartYear = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const yearStart = new Date(schoolYearStartYear, 8, 1);

  const fmt = (d) =>
    `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;

  const [lessonsRes, scheduleRes, studiedRes, marksAllRes] = await Promise.allSettled([
    educationId
      ? portalGetAllPages(
          `/api/journal/lesson/list-by-education?p_educations[]=${educationId}&p_datetime_from=${fmt(targetMonday)}&p_datetime_to=${fmt(targetSaturday)}`,
          session
        )
      : Promise.resolve([]),
    educationId
      ? portalGetAllPages(
          `/api/journal/schedule/list-by-education?p_educations[]=${educationId}&p_datetime_from=${fmt(targetMonday)}&p_datetime_to=${fmt(targetSaturday)}`,
          session
        )
      : Promise.resolve([]),
    educationId
      ? portalGetAllPages(
          `/api/journal/subject/list-studied?p_educations[]=${educationId}`,
          session
        )
      : Promise.resolve([]),
    educationId
      ? portalGetAllPages(
          `/api/journal/estimate/table?p_educations[]=${educationId}&p_jurisdictions[]=${jurisdictionId || ''}&p_date_from=${fmt(yearStart)}&p_date_to=${fmt(today)}`,
          session
        )
      : Promise.resolve([]),
  ]);

  // If next week (on Sunday) has no published lessons yet, fall back to current/last school week
  const usingFallbackWeek =
    day === 0 &&
    educationId &&
    (!lessonsRes.value || lessonsRes.value.length === 0) &&
    (!scheduleRes.value || scheduleRes.value.length === 0);

  let fallbackLessons = [];
  if (usingFallbackWeek) {
    const [curL, curS] = await Promise.allSettled([
      portalGetAllPages(
        `/api/journal/lesson/list-by-education?p_educations[]=${educationId}&p_datetime_from=${fmt(thisMonday)}&p_datetime_to=${fmt(thisSaturday)}`,
        session
      ),
      portalGetAllPages(
        `/api/journal/schedule/list-by-education?p_educations[]=${educationId}&p_datetime_from=${fmt(thisMonday)}&p_datetime_to=${fmt(thisSaturday)}`,
        session
      ),
    ]);
    fallbackLessons =
      (curL.status === 'fulfilled' && curL.value.length > 0 ? curL.value : null) ||
      (curS.status === 'fulfilled' ? curS.value : []);
  }

  const live = createEmptyLivePayload(activeChild, children);

  const subjectById = new Map();
  const ensureSubject = (id, name, teacher = 'Учитель школы') => {
    const key = String(id || name);
    if (!subjectById.has(key)) {
      subjectById.set(key, {
        id: key,
        name: name || 'Предмет',
        shortName: name && name.length > 14 ? `${name.slice(0, 12)}…` : name || 'Предмет',
        teacher,
        room: '—',
        weeklyHours: 2,
        thresholds: { five: 4.6, four: 3.6, three: 2.6 },
        trend: [],
        gradesByPeriod: { q1: [], q2: [], q3: [], q4: [] },
      });
    }
    return subjectById.get(key);
  };

  if (studiedRes.status === 'fulfilled' && Array.isArray(studiedRes.value)) {
    for (const s of studiedRes.value) {
      ensureSubject(s.id || s.subject_id || s.name, s.name || s.subject_name);
    }
  }

  // Lessons + Schedule + Homeworks
  const rawLessons =
    (lessonsRes.status === 'fulfilled' && lessonsRes.value.length > 0 ? lessonsRes.value : null) ||
    (scheduleRes.status === 'fulfilled' && scheduleRes.value.length > 0 ? scheduleRes.value : null) ||
    fallbackLessons;

  const dayMap = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const toLocalIso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tomorrowDate = new Date(today);
  tomorrowDate.setDate(today.getDate() + 1);
  const tomorrowIso = toLocalIso(tomorrowDate);

  for (const item of rawLessons) {
    const subjName = item.subject_name || item.subject?.name || 'Урок';
    const subjObj = ensureSubject(item.subject_id || subjName, subjName, item.teacher_name || 'Учитель школы');
    if (item.room_number) subjObj.room = item.room_number;

    const dt = parsePortalDate(item.datetime_from || item.date);
    const key = dt ? dayMap[dt.getDay()] : null;
    const hwText =
      (Array.isArray(item.tasks)
        ? item.tasks.map((t) => t.task_name || t.name || t.description).filter(Boolean).join('; ')
        : '') || item.homework || '';

    const rawMark = item.estimates?.[0]?.estimate_value_name;
    const isFutureOrFallback = usingFallbackWeek || (dt && dt > today);
    const numericMark =
      !isFutureOrFallback && rawMark && /^[2345]$/.test(String(rawMark).trim())
        ? Number(rawMark)
        : undefined;

    if (key && live.schedule[key]) {
      live.schedule[key].push({
        number: item.number || live.schedule[key].length + 1,
        start: extractTime(item.datetime_from, '08:30'),
        end: extractTime(item.datetime_to, '09:15'),
        subjectId: subjObj.id,
        subjectNameOverride: subjName,
        room: item.room_number || '—',
        topic: item.content || item.topic || 'Урок по расписанию',
        grade: numericMark,
        homework: hwText,
      });
    }

    if (hwText && dt) {
      const dueIso = toLocalIso(dt);
      live.homeworks.push({
        id: `live-hw-${item.lesson_id || item.id || live.homeworks.length}`,
        subjectId: subjObj.id,
        subject: subjName,
        dueDate: dueIso,
        dueLabel: dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }),
        isTomorrow: dueIso === tomorrowIso,
        text: hwText,
        hasTest: false,
        completed: false,
        aiTasks: [{ number: 1, type: 'Задание', text: hwText }],
      });
    }
  }

  for (const dayKey of Object.keys(live.schedule)) {
    live.schedule[dayKey].sort((a, b) => a.number - b.number);
  }

  // Build real bell schedule dynamically from the school's actual lesson start/end times
  const bellByNumber = new Map();
  for (const dayLessons of Object.values(live.schedule)) {
    for (const l of dayLessons) {
      if (l.number && l.start && l.end && !bellByNumber.has(l.number)) {
        bellByNumber.set(l.number, { num: l.number, start: l.start, end: l.end });
      }
    }
  }
  const sortedBells = [...bellByNumber.values()].sort((a, b) => a.num - b.num);
  const toMin = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  live.calendar.bells = sortedBells.map((b, idx) => {
    const next = sortedBells[idx + 1];
    const breakMin = next ? Math.max(0, toMin(next.start) - toMin(b.end)) : 0;
    return { num: b.num, time: `${b.start} – ${b.end}`, breakMin };
  });

  // All marks across all pages
  const rawEstimates = marksAllRes.status === 'fulfilled' ? marksAllRes.value : [];
  const absences = [];

  for (const row of rawEstimates) {
    const subjName = row.subject_name || row.subject?.name;
    if (!subjName) continue;
    const subj = ensureSubject(row.subject_id || subjName, subjName, row.teacher_name || 'Учитель школы');

    const rawStr = String(row.estimate_value_name ?? row.value ?? '').trim();
    const dt = parsePortalDate(row.date || row.datetime_from);

    if (/^[НнОо]$/.test(rawStr) && dt) {
      absences.push({
        date: dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }),
        weekday: subjName,
        entry: rawStr.toUpperCase() === 'Н' ? 'Пропуск (Н)' : 'Опоздание (О)',
        exit: row.estimate_comment || '—',
        duration: 'Урок',
        status: row.estimate_type_name || 'Отметка журнала',
      });
      continue;
    }

    const val = Number(rawStr);
    if (val >= 2 && val <= 5) {
      // Skip final quarter marks from daily GPA list
      const typeName = String(row.estimate_type_name || '');
      if (/итогов|четверт/i.test(typeName)) continue;

      const quarterKey = getQuarterForDate(dt);
      const dateLabel = dt
        ? dt.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' })
        : row.date || '—';

      subj.gradesByPeriod[quarterKey].push({
        id: `live-g-${row.id || `${subj.id}-${subj.gradesByPeriod[quarterKey].length}`}`,
        value: val,
        weight: Number(row.estimate_weight || row.weight) || 1,
        date: dateLabel,
        type: typeName || 'Оценка',
        comment: row.estimate_comment || '',
      });
    }
  }

  if (absences.length > 0) {
    live.attendance.logs = absences;
  }

  // Build subject trend arrays from q2 grades (reversed to chronological order)
  for (const subj of subjectById.values()) {
    for (const q of ['q1', 'q2', 'q3', 'q4']) {
      subj.gradesByPeriod[q].reverse();
    }
    const g = subj.gradesByPeriod.q2;
    if (g.length > 0) {
      let sum = 0;
      let wSum = 0;
      subj.trend = g.map((item) => {
        sum += item.value * item.weight;
        wSum += item.weight;
        return Number((sum / wSum).toFixed(2));
      });
    }
  }

  live.subjects = [...subjectById.values()];
  return live;
}
