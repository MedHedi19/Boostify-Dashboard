import connectDB from "~/lib/db.server";
import User from "~/models/User.server";
import PersonalityTest from "~/models/PersonalityTest.server";
import UserProgress from "~/models/UserProgress.server";
import UpskillingProgress from "~/models/UpskillingProgress.server";
import VarkTest from "~/models/VarkTest.server";
import { resolveUserDomainChoice } from "~/data/Domains/getDomains";

const CERTIFICATE_PRICE_DT = 49;
const EMPOWERING_PRICE_DT = 69;

export type AnalyticsMonth = {
  month: string;
  registeredUsers: number;
  discCompleted: number;
  challengesStarted: number;
  installs: number;
  uninstalls: number;
  appleInstalls: number;
  appleActiveUsers: number;
  appleSessions: number;
};

export type DailySignupPoint = {
  date: string;
  registrations: number;
};

export type RetentionPoint = {
  cohort: string;
  users: number;
  day1: number | null;
  day7: number | null;
  day30: number | null;
};

export type CompletionComparisonPoint = {
  label: string;
  started: number;
  completed: number;
  completionRate: number;
  users?: ActiveUserSummary[];
};

export type ActiveUserSummary = {
  id: string;
  name: string;
  email: string;
  profilePhoto?: string | null;
};

export type RankedCatalogItem = {
  key: string;
  label: string;
  subLabel?: string | null;
  catalogVersion: "2030" | "legacy";
  count: number;
  users?: ActiveUserSummary[];
};

export type GuideDistributionItem = {
  key: string;
  label: string;
  count: number;
  users: ActiveUserSummary[];
};

export type AppleDailyPoint = {
  date: string;
  firstTimeDownloads: number;
  redownloads: number;
  updates: number;
  impressions: number;
  productPageViews: number;
  activeUsers: number;
  sessions: number;
};

export type AppleSummary28d = {
  firstTimeDownloads: number;
  firstTimeDownloadsChangePct: number | null;
  redownloads: number;
  redownloadsChangePct: number | null;
  updates: number;
  updatesChangePct: number | null;
  impressions: number;
  impressionsChangePct: number | null;
  productPageViews: number;
  productPageViewsChangePct: number | null;
  conversionRate: number;
  conversionRateChangePct: number | null;
  activeDevices: number;
  sessions: number;
  daily: AppleDailyPoint[];
};

export type PlayDailyPoint = {
  date: string;
  installs: number;
  uninstalls: number;
  updates: number;
  activeDevices: number;
  impressions: number;
  acquisitions: number;
};

export type PlaySummary28d = {
  impressions: number;
  impressionsChangePct: number | null;
  acquisitions: number;
  acquisitionsChangePct: number | null;
  installs: number;
  installsChangePct: number | null;
  activeDevices: number;
  activeDevicesChangePct: number | null;
  updates: number;
  updatesChangePct: number | null;
  conversionRate: number;
  daily: PlayDailyPoint[];
};

export type AnalyticsData = {
  totalUsers: number;
  signupsToday: number;
  signupsLast7Days: number;
  signupsLast30Days: number;
  currentMonthMtd: number;
  prevMonthMtd: number;
  mtdGrowth: number | null;
  activeLearners30d: number;
  dau: number;
  wau: number;
  mau: number;
  activeUsers: {
    dau: ActiveUserSummary[];
    wau: ActiveUserSummary[];
    mau: ActiveUserSummary[];
  };
  retention: RetentionPoint[];
  completionComparison: CompletionComparisonPoint[];

  googleLoginUsers: number;
  appleLoginUsers: number;
  facebookLoginUsers: number;
  linkedinLoginUsers: number;
  emailPasswordUsers: number;
  validPhoneUsers: number;
  authUsers: {
    google: ActiveUserSummary[];
    apple: ActiveUserSummary[];
    emailPassword: ActiveUserSummary[];
    validPhone: ActiveUserSummary[];
  };

  latestMonth: string | null;
  latestMonthUsers: number;
  registeredGrowth: number | null;
  appleActiveUsers: number;
  appleSessions: number;

  funnel: {
    registered: number;
    guideCompleted: number;
    discCompleted: number;
    quiz7pStarted: number;
    quiz7pCompleted: number;
    challengesStarted: number;
    challengesCompleted: number;
    varkCompleted: number;
    avgChallengeDays: number;
    users: {
      registered: ActiveUserSummary[];
      guideCompleted: ActiveUserSummary[];
      discCompleted: ActiveUserSummary[];
      quiz7pStarted: ActiveUserSummary[];
      quiz7pCompleted: ActiveUserSummary[];
      challengesStarted: ActiveUserSummary[];
      challengesCompleted: ActiveUserSummary[];
      varkCompleted: ActiveUserSummary[];
    };
  };

  revenue: {
    certificatePaidCount: number;
    empoweringPaidCount: number;
    certificatesSentCount: number;
    certificatePriceDt: number;
    empoweringPriceDt: number;
    certificateRevenueDt: number;
    empoweringRevenueDt: number;
    totalRevenueDt: number;
  };

  distributions: {
    disc: { R: number; J: number; B: number; V: number };
    vark: { V: number; A: number; R: number; K: number };
    discUsers: { R: ActiveUserSummary[]; J: ActiveUserSummary[]; B: ActiveUserSummary[]; V: ActiveUserSummary[] };
    varkUsers: { V: ActiveUserSummary[]; A: ActiveUserSummary[]; R: ActiveUserSummary[]; K: ActiveUserSummary[] };
    guide: {
      situation: GuideDistributionItem[];
      objective: GuideDistributionItem[];
      challenge: GuideDistributionItem[];
      timeInvestment: GuideDistributionItem[];
    };
    catalog: { catalog2030: number; legacy: number; unselected: number };
  };

  topDomains: RankedCatalogItem[];
  topSpecialties: RankedCatalogItem[];
  dailySignups: DailySignupPoint[];
  monthly: AnalyticsMonth[];
  googlePlay: {
    configured: boolean;
    lastImportedAt: string | null;
    bucket: string;
    summary28d?: PlaySummary28d | null;
    error?: string;
  };
  apple: {
    configured: boolean;
    status: string;
    appId: string | null;
    summary28d?: AppleSummary28d | null;
    error?: string;
  };
  storeApiError?: string;
};

type StorePayload = {
  monthly?: Array<{
    month: string;
    installs?: number;
    uninstalls?: number;
    appleInstalls?: number;
    appleActiveUsers?: number;
    appleSessions?: number;
  }>;
  googlePlay?: AnalyticsData["googlePlay"];
  apple?: AnalyticsData["apple"];
};

function monthKey(date: Date | string) {
  return new Date(date).toISOString().slice(0, 7);
}

function dayKey(date: Date | string) {
  return new Date(date).toISOString().slice(0, 10);
}

function hasValidPhone(phone?: string | null) {
  if (!phone || typeof phone !== "string") return false;
  const trimmed = phone.trim();
  if (!trimmed) return false;
  return !trimmed.startsWith("facebook_") && !trimmed.startsWith("linkedin_");
}

function buildRecentDaysWindow(now: Date, daysCount = 30) {
  const days: string[] = [];
  const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  for (let offset = daysCount - 1; offset >= 0; offset -= 1) {
    const d = new Date(base.getTime() - offset * 24 * 60 * 60 * 1000);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

async function fetchStoreMetrics(): Promise<{ store: StorePayload; error?: string }> {
  const backendUrl = process.env.BACKEND_API_URL || "https://api.juniorscv.com";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(`${backendUrl}/partner/analytics`, {
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Store analytics API returned ${response.status}`);
    }
    const payload = (await response.json()) as StorePayload;
    return { store: payload };
  } catch (err) {
    return {
      store: {
        monthly: [],
        googlePlay: { configured: false, lastImportedAt: null, bucket: "" },
        apple: { configured: false, status: "not-configured", appId: null },
      },
      error: err instanceof Error ? err.message : "Store API unavailable",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getAdminAnalytics(): Promise<AnalyticsData> {
  await connectDB();

  const now = new Date();
  const todayStr = dayKey(now);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const prevMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const prevMonthSameElapsedEnd = new Date(
    prevMonthStart.getTime() + (now.getTime() - currentMonthStart.getTime())
  );

  const [
    users,
    personalityTests,
    userProgresses,
    upskillingProgresses,
    varkTests,
    { store, error: storeApiError },
  ] = await Promise.all([
    User.find()
      .select(
        "firstName lastName email profilePhoto createdAt updatedAt phone password socialAuth hasGuideShown domaine speciality domainCode specialtyId catalogVersion guideSituation guideObjective guideChallenge guideTimeInvestment certificatePaid empoweringPaid certificateSentCount"
      )
      .lean(),
    PersonalityTest.find()
      .select("userId completed dominantColor completedAt updatedAt")
      .lean(),
    UserProgress.find().select("userId quizProgress updatedAt").lean(),
    UpskillingProgress.find()
      .select("userId challenges completedAt startedAt updatedAt")
      .lean(),
    VarkTest.find().select("userId completed dominantStyle completedAt updatedAt").lean(),
    fetchStoreMetrics(),
  ]);

  const usersByMonth = new Map<string, number>();
  const usersByDay = new Map<string, number>();

  let signupsToday = 0;
  let signupsLast7Days = 0;
  let signupsLast30Days = 0;
  let currentMonthMtd = 0;
  let prevMonthMtd = 0;

  let googleLoginUsers = 0;
  let appleLoginUsers = 0;
  let facebookLoginUsers = 0;
  let linkedinLoginUsers = 0;
  let emailPasswordUsers = 0;
  let validPhoneUsers = 0;

  let guideCompletedUsers = 0;
  let certificatePaidCount = 0;
  let empoweringPaidCount = 0;
  let certificatesSentCount = 0;

  let catalog2030Users = 0;
  let catalogLegacyUsers = 0;
  let catalogUnselectedUsers = 0;

  const domainGroups = new Map<string, RankedCatalogItem & { userIds: string[] }>();
  const specialtyGroups = new Map<string, RankedCatalogItem & { userIds: string[] }>();
  const guideLabels = {
    situation: { student: "Student", graduate: "Recent graduate / job seeker", career_change: "Career transition", junior: "Junior professional", senior: "Senior professional" },
    objective: { internship: "Find an internship", job: "Find a job", soft_skills: "Improve soft skills", career_change: "Change careers" },
    challenge: { self_knowledge: "Lack of self-knowledge", confidence: "Lack of confidence", communication: "Difficult communication", interview: "Difficult interviews" },
    timeInvestment: { "10min": "10 minutes / day", "30min": "30 minutes / day", "1h": "1 hour / day" },
  } as const;
  const guideGroups = {
    situation: new Map<string, { key: string; label: string; count: number; userIds: string[] }>(),
    objective: new Map<string, { key: string; label: string; count: number; userIds: string[] }>(),
    challenge: new Map<string, { key: string; label: string; count: number; userIds: string[] }>(),
    timeInvestment: new Map<string, { key: string; label: string; count: number; userIds: string[] }>(),
  };

  const recordGuideChoice = (kind: keyof typeof guideGroups, value: unknown, userId: unknown) => {
    if (typeof value !== "string" || !value || !userId) return;
    const labels = guideLabels[kind] as Record<string, string>;
    const group = guideGroups[kind];
    const item = group.get(value) || { key: value, label: labels[value] || value, count: 0, userIds: [] };
    item.count += 1;
    item.userIds.push(String(userId));
    group.set(value, item);
  };

  for (const user of users as any[]) {
    const createdAt = user.createdAt ? new Date(user.createdAt) : null;
    if (createdAt && !Number.isNaN(createdAt.getTime())) {
      const m = monthKey(createdAt);
      const d = dayKey(createdAt);
      usersByMonth.set(m, (usersByMonth.get(m) || 0) + 1);
      usersByDay.set(d, (usersByDay.get(d) || 0) + 1);

      if (d === todayStr) signupsToday += 1;
      if (createdAt >= sevenDaysAgo) signupsLast7Days += 1;
      if (createdAt >= thirtyDaysAgo) signupsLast30Days += 1;
      if (createdAt >= currentMonthStart) currentMonthMtd += 1;
      if (createdAt >= prevMonthStart && createdAt <= prevMonthSameElapsedEnd) {
        prevMonthMtd += 1;
      }
    }

    if (user.socialAuth?.googleId) googleLoginUsers += 1;
    if (user.socialAuth?.appleId) appleLoginUsers += 1;
    if (user.socialAuth?.facebookId) facebookLoginUsers += 1;
    if (user.socialAuth?.linkedinId) linkedinLoginUsers += 1;
    if (user.password) emailPasswordUsers += 1;
    if (hasValidPhone(user.phone)) validPhoneUsers += 1;

    if (user.hasGuideShown) guideCompletedUsers += 1;
    recordGuideChoice("situation", user.guideSituation, user._id);
    recordGuideChoice("objective", user.guideObjective, user._id);
    recordGuideChoice("challenge", user.guideChallenge, user._id);
    recordGuideChoice("timeInvestment", user.guideTimeInvestment, user._id);
    if (user.certificatePaid) certificatePaidCount += 1;
    if (user.empoweringPaid) empoweringPaidCount += 1;
    certificatesSentCount += Number(user.certificateSentCount) || 0;

    const { is2030, labels } = resolveUserDomainChoice("fr", user);
    const hasSelection = is2030 || user.domaine != null;

    if (is2030) catalog2030Users += 1;
    else if (hasSelection) catalogLegacyUsers += 1;
    else catalogUnselectedUsers += 1;

    if (hasSelection) {
      const version: "2030" | "legacy" = is2030 ? "2030" : "legacy";
      const dKey = is2030
        ? `2030:${user.domainCode || user.domaine}`
        : `legacy:${user.domaine}`;
      const dItem = domainGroups.get(dKey) || {
        key: dKey,
        label:
          labels?.domainLabel ||
          (user.domainCode ? `Domaine ${user.domainCode}` : `Domaine #${user.domaine}`),
        catalogVersion: version,
        count: 0,
        userIds: [] as string[],
      };
      dItem.count += 1;
      dItem.userIds.push(String(user._id));
      domainGroups.set(dKey, dItem);

      if (user.specialtyId || user.speciality != null) {
        const sKey = is2030
          ? `2030:${user.domainCode || user.domaine}:${user.specialtyId || user.speciality}`
          : `legacy:${user.domaine}:${user.speciality}`;
        const sItem = specialtyGroups.get(sKey) || {
          key: sKey,
          label:
            labels?.specialtyLabel ||
            (user.specialtyId
              ? `Spécialité ${user.specialtyId}`
              : `Spécialité #${user.speciality}`),
          subLabel: labels?.domainLabel || null,
          catalogVersion: version,
          count: 0,
          userIds: [] as string[],
        };
        sItem.count += 1;
        sItem.userIds.push(String(user._id));
        specialtyGroups.set(sKey, sItem);
      }
    }
  }

  const activeUserIds30d = new Set<string>();
  const activeUserIds1d = new Set<string>();
  const activeUserIds7d = new Set<string>();
  const activityByUser = new Map<string, Date[]>();

  const recordActivity = (userId: unknown, dateValue: unknown) => {
    if (!userId || !dateValue) return;
    const date = new Date(dateValue as string | Date);
    if (Number.isNaN(date.getTime())) return;
    const id = String(userId);
    const dates = activityByUser.get(id) || [];
    dates.push(date);
    activityByUser.set(id, dates);
    if (date >= thirtyDaysAgo) activeUserIds30d.add(id);
    if (date >= sevenDaysAgo) activeUserIds7d.add(id);
    if (date >= new Date(now.getTime() - 24 * 60 * 60 * 1000)) activeUserIds1d.add(id);
  };

  for (const user of users as any[]) {
    recordActivity(user._id, user.createdAt);
    recordActivity(user._id, user.updatedAt);
  }

  const discCounts = { R: 0, J: 0, B: 0, V: 0 };
  const discByMonth = new Map<string, number>();
  let discCompletedUsers = 0;

  for (const test of personalityTests as any[]) {
    recordActivity(test.userId, test.updatedAt);
    recordActivity(test.userId, test.completedAt);
    if (test.completed) {
      discCompletedUsers += 1;
      const color = test.dominantColor === "G" ? "V" : test.dominantColor === "Y" ? "J" : test.dominantColor;
      if (color && color in discCounts) {
        discCounts[color as keyof typeof discCounts] += 1;
      }
      const dateRef = test.completedAt || test.updatedAt;
      if (dateRef) {
        const m = monthKey(dateRef);
        discByMonth.set(m, (discByMonth.get(m) || 0) + 1);
      }
    }
  }

  let quiz7pStartedUsers = 0;
  let quiz7pCompletedUsers = 0;

  for (const progress of userProgresses as any[]) {
    recordActivity(progress.userId, progress.updatedAt);
    const list = Array.isArray(progress.quizProgress) ? progress.quizProgress : [];
    if (list.length > 0) {
      quiz7pStartedUsers += 1;
      const completedCount = list.filter((q: any) => q.completed).length;
      if (completedCount >= 7 || (list.length >= 7 && completedCount === list.length)) {
        quiz7pCompletedUsers += 1;
      }
    }
  }

  let challengesStartedUsers = 0;
  let challengesCompletedUsers = 0;
  let totalChallengeDaysDone = 0;
  const challengesByMonth = new Map<string, number>();

  for (const up of upskillingProgresses as any[]) {
    recordActivity(up.userId, up.updatedAt);
    recordActivity(up.userId, up.startedAt);
    recordActivity(up.userId, up.completedAt);
    challengesStartedUsers += 1;
    const doneDays = Array.isArray(up.challenges)
      ? up.challenges.filter((c: any) => c.completed).length
      : 0;
    totalChallengeDaysDone += doneDays;
    if (up.completedAt || doneDays >= 21) {
      challengesCompletedUsers += 1;
    }
    const startRef = up.startedAt || up.updatedAt;
    if (startRef) {
      const m = monthKey(startRef);
      challengesByMonth.set(m, (challengesByMonth.get(m) || 0) + 1);
    }
  }

  const varkCounts = { V: 0, A: 0, R: 0, K: 0 };
  let varkCompletedUsers = 0;

  for (const vark of varkTests as any[]) {
    recordActivity(vark.userId, vark.updatedAt);
    recordActivity(vark.userId, vark.completedAt);
    if (vark.completed) {
      varkCompletedUsers += 1;
      if (vark.dominantStyle && vark.dominantStyle in varkCounts) {
        varkCounts[vark.dominantStyle as keyof typeof varkCounts] += 1;
      }
    }
  }

  const storeMonthly = Array.isArray(store.monthly) ? store.monthly : [];
  const storeByMonth = new Map(storeMonthly.map((item) => [item.month, item]));

  const monthly: AnalyticsMonth[] = [
    ...new Set([
      ...usersByMonth.keys(),
      ...discByMonth.keys(),
      ...challengesByMonth.keys(),
      ...storeMonthly.map((item) => item.month),
    ]),
  ]
    .sort()
    .map((month) => {
      const storeRow = storeByMonth.get(month);
      return {
        month,
        registeredUsers: usersByMonth.get(month) || 0,
        discCompleted: discByMonth.get(month) || 0,
        challengesStarted: challengesByMonth.get(month) || 0,
        installs: storeRow?.installs || 0,
        uninstalls: storeRow?.uninstalls || 0,
        appleInstalls: storeRow?.appleInstalls || 0,
        appleActiveUsers: storeRow?.appleActiveUsers || 0,
        appleSessions: storeRow?.appleSessions || 0,
      };
    });

  const latest = monthly.at(-1);
  const previous = monthly.at(-2);
  const registeredGrowth = previous?.registeredUsers
    ? Math.round((((latest?.registeredUsers || 0) - previous.registeredUsers) / previous.registeredUsers) * 100)
    : null;
  const mtdGrowth = prevMonthMtd
    ? Math.round(((currentMonthMtd - prevMonthMtd) / prevMonthMtd) * 100)
    : null;

  const certificateRevenueDt = certificatePaidCount * CERTIFICATE_PRICE_DT;
  const empoweringRevenueDt = empoweringPaidCount * EMPOWERING_PRICE_DT;

  const retention = (users as any[])
    .map((user) => {
      const createdAt = user.createdAt ? new Date(user.createdAt) : null;
      if (!createdAt || Number.isNaN(createdAt.getTime())) return null;
      const ageDays = Math.floor((now.getTime() - createdAt.getTime()) / (24 * 60 * 60 * 1000));
      const activityDates = activityByUser.get(String(user._id)) || [];
      const retainedAtDay = (day: number) => {
        if (ageDays < day) return null;
        const targetStart = createdAt.getTime() + day * 24 * 60 * 60 * 1000;
        const targetEnd = targetStart + 24 * 60 * 60 * 1000;
        return activityDates.some((date) => date.getTime() >= targetStart && date.getTime() < targetEnd) ? 1 : 0;
      };
      return { createdAt, ageDays, day1: retainedAtDay(1), day7: retainedAtDay(7), day30: retainedAtDay(30) };
    })
    .filter(Boolean) as Array<{ createdAt: Date; ageDays: number; day1: number | null; day7: number | null; day30: number | null }>;

  const retentionByMonth = new Map<string, RetentionPoint & { day1Count: number; day7Count: number; day30Count: number; day1Eligible: number; day7Eligible: number; day30Eligible: number }>();
  for (const user of retention) {
    const cohort = monthKey(user.createdAt);
    const point = retentionByMonth.get(cohort) || { cohort, users: 0, day1: null, day7: null, day30: null, day1Count: 0, day7Count: 0, day30Count: 0, day1Eligible: 0, day7Eligible: 0, day30Eligible: 0 };
    point.users += 1;
    if (user.day1 !== null) point.day1Eligible += 1;
    if (user.day7 !== null) point.day7Eligible += 1;
    if (user.day30 !== null) point.day30Eligible += 1;
    if (user.day1 === 1) point.day1Count += 1;
    if (user.day7 === 1) point.day7Count += 1;
    if (user.day30 === 1) point.day30Count += 1;
    retentionByMonth.set(cohort, point);
  }
  const retentionPoints = [...retentionByMonth.values()].slice(-6).map((point) => ({
    cohort: point.cohort,
    users: point.users,
    day1: point.day1Eligible ? Math.round((point.day1Count / point.day1Eligible) * 100) : null,
    day7: point.day7Eligible ? Math.round((point.day7Count / point.day7Eligible) * 100) : null,
    day30: point.day30Eligible ? Math.round((point.day30Count / point.day30Eligible) * 100) : null,
  }));

  const completionComparison = [
    { label: "DISC", started: personalityTests.length, completed: discCompletedUsers },
    { label: "7P Coaching", started: quiz7pStartedUsers, completed: quiz7pCompletedUsers },
    { label: "21-Day Challenge", started: challengesStartedUsers, completed: challengesCompletedUsers },
    { label: "VARK", started: varkTests.length, completed: varkCompletedUsers },
  ].map((item) => ({ ...item, completionRate: item.started ? Math.round((item.completed / item.started) * 100) : 0 }));

  const idsFromUsers = (predicate: (user: any) => boolean) =>
    new Set((users as any[]).filter(predicate).map((user) => String(user._id)));
  const idsFromRecords = (records: any[], predicate: (record: any) => boolean) =>
    new Set(records.filter((record) => record.userId && predicate(record)).map((record) => String(record.userId)));
  const quizStartedIds = idsFromRecords(userProgresses as any[], (progress) => Array.isArray(progress.quizProgress) && progress.quizProgress.length > 0);
  const quizCompletedIds = idsFromRecords(userProgresses as any[], (progress) => {
    const list = Array.isArray(progress.quizProgress) ? progress.quizProgress : [];
    const completedCount = list.filter((q: any) => q.completed).length;
    return completedCount >= 7 || (list.length >= 7 && completedCount === list.length);
  });
  const challengeStartedIds = idsFromRecords(upskillingProgresses as any[], () => true);
  const challengeCompletedIds = idsFromRecords(upskillingProgresses as any[], (progress) => {
    const doneDays = Array.isArray(progress.challenges) ? progress.challenges.filter((c: any) => c.completed).length : 0;
    return Boolean(progress.completedAt) || doneDays >= 21;
  });
  const activeMetricUserLists = {
    registered: idsFromUsers(() => true),
    guideCompleted: idsFromUsers((user) => Boolean(user.hasGuideShown)),
    discCompleted: idsFromRecords(personalityTests as any[], (test) => Boolean(test.completed)),
    quiz7pStarted: quizStartedIds,
    quiz7pCompleted: quizCompletedIds,
    challengesStarted: challengeStartedIds,
    challengesCompleted: challengeCompletedIds,
    varkCompleted: idsFromRecords(varkTests as any[], (test) => Boolean(test.completed)),
  };

  const activeUserSummary = (ids: Set<string>): ActiveUserSummary[] =>
    (users as any[])
      .filter((user) => ids.has(String(user._id)))
      .map((user) => ({
        id: String(user._id),
        name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Unnamed user",
        email: user.email || "No email",
        profilePhoto: user.profilePhoto || null,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

  const completionComparisonWithUsers = completionComparison.map((item) => ({
    ...item,
    users: activeUserSummary(
      item.label === "DISC"
        ? activeMetricUserLists.discCompleted
        : item.label === "7P Coaching"
          ? activeMetricUserLists.quiz7pCompleted
          : item.label === "21-Day Challenge"
            ? activeMetricUserLists.challengesCompleted
            : activeMetricUserLists.varkCompleted
    ),
  }));
  const authUserIds = {
    google: idsFromUsers((user) => Boolean(user.socialAuth?.googleId)),
    apple: idsFromUsers((user) => Boolean(user.socialAuth?.appleId)),
    emailPassword: idsFromUsers((user) => Boolean(user.password)),
    validPhone: idsFromUsers((user) => hasValidPhone(user.phone)),
  };

  const discUserIds = { R: new Set<string>(), J: new Set<string>(), B: new Set<string>(), V: new Set<string>() };
  for (const test of personalityTests as any[]) {
    const color = test.dominantColor === "G" ? "V" : test.dominantColor === "Y" ? "J" : test.dominantColor;
    if (test.completed && test.userId && color && color in discUserIds) {
      discUserIds[color as keyof typeof discUserIds].add(String(test.userId));
    }
  }
  const varkUserIds = { V: new Set<string>(), A: new Set<string>(), R: new Set<string>(), K: new Set<string>() };
  for (const test of varkTests as any[]) {
    if (test.completed && test.userId && test.dominantStyle && test.dominantStyle in varkUserIds) {
      varkUserIds[test.dominantStyle as keyof typeof varkUserIds].add(String(test.userId));
    }
  }

  const guideDistribution = (group: Map<string, { key: string; label: string; count: number; userIds: string[] }>): GuideDistributionItem[] =>
    [...group.values()]
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .map((item) => ({ key: item.key, label: item.label, count: item.count, users: activeUserSummary(new Set(item.userIds)) }));

  return {
    totalUsers: users.length,
    signupsToday,
    signupsLast7Days,
    signupsLast30Days,
    currentMonthMtd,
    prevMonthMtd,
    mtdGrowth,
    activeLearners30d: activeUserIds30d.size,
    dau: activeUserIds1d.size,
    wau: activeUserIds7d.size,
    mau: activeUserIds30d.size,
    activeUsers: {
      dau: activeUserSummary(activeUserIds1d),
      wau: activeUserSummary(activeUserIds7d),
      mau: activeUserSummary(activeUserIds30d),
    },
    retention: retentionPoints,
    completionComparison: completionComparisonWithUsers,

    googleLoginUsers,
    appleLoginUsers,
    facebookLoginUsers,
    linkedinLoginUsers,
    emailPasswordUsers,
    validPhoneUsers,
    authUsers: {
      google: activeUserSummary(authUserIds.google),
      apple: activeUserSummary(authUserIds.apple),
      emailPassword: activeUserSummary(authUserIds.emailPassword),
      validPhone: activeUserSummary(authUserIds.validPhone),
    },

    latestMonth: latest?.month || null,
    latestMonthUsers: latest?.registeredUsers || 0,
    registeredGrowth,
    appleActiveUsers: latest?.appleActiveUsers || 0,
    appleSessions: latest?.appleSessions || 0,

    funnel: {
      registered: users.length,
      guideCompleted: guideCompletedUsers,
      discCompleted: discCompletedUsers,
      quiz7pStarted: quiz7pStartedUsers,
      quiz7pCompleted: quiz7pCompletedUsers,
      challengesStarted: challengesStartedUsers,
      challengesCompleted: challengesCompletedUsers,
      varkCompleted: varkCompletedUsers,
      avgChallengeDays:
        challengesStartedUsers > 0
          ? Number((totalChallengeDaysDone / challengesStartedUsers).toFixed(1))
          : 0,
      users: {
        registered: activeUserSummary(activeMetricUserLists.registered),
        guideCompleted: activeUserSummary(activeMetricUserLists.guideCompleted),
        discCompleted: activeUserSummary(activeMetricUserLists.discCompleted),
        quiz7pStarted: activeUserSummary(activeMetricUserLists.quiz7pStarted),
        quiz7pCompleted: activeUserSummary(activeMetricUserLists.quiz7pCompleted),
        challengesStarted: activeUserSummary(activeMetricUserLists.challengesStarted),
        challengesCompleted: activeUserSummary(activeMetricUserLists.challengesCompleted),
        varkCompleted: activeUserSummary(activeMetricUserLists.varkCompleted),
      },
    },

    revenue: {
      certificatePaidCount,
      empoweringPaidCount,
      certificatesSentCount,
      certificatePriceDt: CERTIFICATE_PRICE_DT,
      empoweringPriceDt: EMPOWERING_PRICE_DT,
      certificateRevenueDt,
      empoweringRevenueDt,
      totalRevenueDt: certificateRevenueDt + empoweringRevenueDt,
    },

    distributions: {
      disc: discCounts,
      vark: varkCounts,
      discUsers: {
        R: activeUserSummary(discUserIds.R),
        J: activeUserSummary(discUserIds.J),
        B: activeUserSummary(discUserIds.B),
        V: activeUserSummary(discUserIds.V),
      },
      varkUsers: {
        V: activeUserSummary(varkUserIds.V),
        A: activeUserSummary(varkUserIds.A),
        R: activeUserSummary(varkUserIds.R),
        K: activeUserSummary(varkUserIds.K),
      },
      guide: {
        situation: guideDistribution(guideGroups.situation),
        objective: guideDistribution(guideGroups.objective),
        challenge: guideDistribution(guideGroups.challenge),
        timeInvestment: guideDistribution(guideGroups.timeInvestment),
      },
      catalog: {
        catalog2030: catalog2030Users,
        legacy: catalogLegacyUsers,
        unselected: catalogUnselectedUsers,
      },
    },

    topDomains: [...domainGroups.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((item) => ({ ...item, users: activeUserSummary(new Set(item.userIds)) })),
    topSpecialties: [...specialtyGroups.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((item) => ({ ...item, users: activeUserSummary(new Set(item.userIds)) })),
    dailySignups: buildRecentDaysWindow(now, 30).map((date) => ({
      date,
      registrations: usersByDay.get(date) || 0,
    })),
    monthly,
    googlePlay: store.googlePlay || { configured: false, lastImportedAt: null, bucket: "" },
    apple: store.apple || { configured: false, status: "not-configured", appId: null },
    storeApiError,
  };
}
