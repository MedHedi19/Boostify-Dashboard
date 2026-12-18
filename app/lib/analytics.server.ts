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

export type RankedCatalogItem = {
  key: string;
  label: string;
  subLabel?: string | null;
  catalogVersion: "2030" | "legacy";
  count: number;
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

  googleLoginUsers: number;
  appleLoginUsers: number;
  facebookLoginUsers: number;
  linkedinLoginUsers: number;
  emailPasswordUsers: number;
  validPhoneUsers: number;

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
        "createdAt updatedAt phone password socialAuth hasGuideShown domaine speciality domainCode specialtyId catalogVersion certificatePaid empoweringPaid certificateSentCount"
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

  const domainGroups = new Map<string, RankedCatalogItem>();
  const specialtyGroups = new Map<string, RankedCatalogItem>();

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
      };
      dItem.count += 1;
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
        };
        sItem.count += 1;
        specialtyGroups.set(sKey, sItem);
      }
    }
  }

  const activeUserIds30d = new Set<string>();

  const discCounts = { R: 0, J: 0, B: 0, V: 0 };
  const discByMonth = new Map<string, number>();
  let discCompletedUsers = 0;

  for (const test of personalityTests as any[]) {
    if (test.updatedAt && new Date(test.updatedAt) >= thirtyDaysAgo && test.userId) {
      activeUserIds30d.add(String(test.userId));
    }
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
    if (progress.updatedAt && new Date(progress.updatedAt) >= thirtyDaysAgo && progress.userId) {
      activeUserIds30d.add(String(progress.userId));
    }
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
    if (up.updatedAt && new Date(up.updatedAt) >= thirtyDaysAgo && up.userId) {
      activeUserIds30d.add(String(up.userId));
    }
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
    if (vark.updatedAt && new Date(vark.updatedAt) >= thirtyDaysAgo && vark.userId) {
      activeUserIds30d.add(String(vark.userId));
    }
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

  return {
    totalUsers: users.length,
    signupsToday,
    signupsLast7Days,
    signupsLast30Days,
    currentMonthMtd,
    prevMonthMtd,
    mtdGrowth,
    activeLearners30d: activeUserIds30d.size,

    googleLoginUsers,
    appleLoginUsers,
    facebookLoginUsers,
    linkedinLoginUsers,
    emailPasswordUsers,
    validPhoneUsers,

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
      catalog: {
        catalog2030: catalog2030Users,
        legacy: catalogLegacyUsers,
        unselected: catalogUnselectedUsers,
      },
    },

    topDomains: [...domainGroups.values()].sort((a, b) => b.count - a.count).slice(0, 10),
    topSpecialties: [...specialtyGroups.values()].sort((a, b) => b.count - a.count).slice(0, 10),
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
