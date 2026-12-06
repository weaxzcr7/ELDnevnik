export type PeriodKey = 'q1' | 'q2' | 'q3' | 'q4' | 'year';

export interface GradeItem {
  id: string;
  value: 2 | 3 | 4 | 5;
  weight: number;
  date: string;
  type: string;
  comment: string;
  fixable?: boolean;
  deadline?: string;
}

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  teacher: string;
  room: string;
  weeklyHours: number;
  thresholds: { five: number; four: number; three: number };
  trend: number[];
  gradesByPeriod: Record<'q1' | 'q2' | 'q3' | 'q4', GradeItem[]>;
}

export interface ScheduleLesson {
  number: number;
  start: string;
  end: string;
  subjectId: string;
  subjectNameOverride?: string;
  room: string;
  roomOverride?: string;
  topic: string;
  grade?: number;
  homework?: string;
  isSubstitution?: boolean;
  substitutionNote?: string;
}

export interface AiTaskItem {
  number: number;
  type: string;
  text: string;
}

export interface HomeworkItem {
  id: string;
  subjectId: string;
  subject: string;
  dueDate: string;
  dueLabel: string;
  isTomorrow: boolean;
  text: string;
  hasTest: boolean;
  testTitle?: string;
  completed: boolean;
  urgent?: boolean;
  aiTasks: AiTaskItem[];
}

export interface MealTransaction {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: 'meal' | 'buffet' | 'topup';
}

export interface MealsData {
  cardName: string;
  provider: string;
  accountNumber: string;
  balance: number | null;
  dailyLimit: number;
  hotMealActive: boolean;
  hotMealTitle: string;
  transactions: MealTransaction[];
}

export interface AttendanceLog {
  date: string;
  weekday: string;
  entry: string;
  exit: string;
  duration: string;
  status: string;
}

export interface MedicalCert {
  id: string;
  number: string;
  status: string;
  period: string;
  clinic: string;
  note: string;
}

export interface AttendanceData {
  certificates: MedicalCert[];
  logs: AttendanceLog[];
}

export interface RankingStudent {
  id: string;
  name: string;
  initials: string;
  isMe?: boolean;
  overall: number;
  bySubject: Record<string, number>;
}

export interface PortfolioItem {
  id: string;
  title: string;
  organizer: string;
  level: string;
  category: 'Наука' | 'Спорт' | 'Культура';
  result: string;
  date: string;
}

export interface NotificationItem {
  id: string;
  type: 'grade' | 'warning' | 'schedule' | 'meal';
  title: string;
  body: string;
  time: string;
  unread: boolean;
}

export interface CalendarData {
  academicYear: string;
  currentQuarter: string;
  nextHolidayName: string;
  nextHolidayStart: string;
  daysUntilHoliday: number;
  quarters: { name: string; dates: string; status: string }[];
  bells: { num: number; time: string; breakMin: number }[];
}

export interface ChildProfile {
  id: string;
  fullName: string;
  firstName: string;
  initials: string;
  className: string;
  school: string;
}

export interface DiaryData {
  meta: {
    source: 'demo' | 'petersburgedu';
    sourceLabel: string;
    portalUrl: string;
    lastSyncedAt: string;
    syncWarning?: string;
  };
  children?: ChildProfile[];
  student: {
    id: string;
    fullName: string;
    firstName: string;
    initials: string;
    className: string;
    school: string;
    district: string;
    academicYear: string;
  };
  subjects: Subject[];
  schedule: Record<string, ScheduleLesson[]>;
  homeworks: HomeworkItem[];
  meals: MealsData;
  attendance: AttendanceData;
  ranking: {
    totalStudents: number;
    periods: string[];
    students: RankingStudent[];
  };
  portfolio: PortfolioItem[];
  notifications: NotificationItem[];
  calendar: CalendarData;
}

export type MainTab = 'home' | 'schedule' | 'homework' | 'grades' | 'hub';
export type HubSection =
  | 'menu'
  | 'analytics'
  | 'meals'
  | 'attendance'
  | 'ranking'
  | 'portfolio'
  | 'calendar'
  | 'notifications'
  | 'appearance';
