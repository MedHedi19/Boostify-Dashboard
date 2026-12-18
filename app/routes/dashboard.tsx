import { Link, useLoaderData } from "react-router";
import connectDB from "~/lib/db.server";
import User from "~/models/User.server";
import PersonalityTest from "~/models/PersonalityTest.server";
import UserProgress from "~/models/UserProgress.server";
import UpskillingProgress from "~/models/UpskillingProgress.server";
import VarkTest from "~/models/VarkTest.server";

export async function loader() {
  try {
    await connectDB();

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      recentUsers,
      totalUsers,
      signupsLast30Days,
      discStarted,
      discCompleted,
      userProgresses,
      upskillingProgresses,
      varkStarted,
      varkCompleted,
    ] = await Promise.all([
      User.find()
        .select("firstName lastName email createdAt payment profilePhoto")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      PersonalityTest.countDocuments(),
      PersonalityTest.countDocuments({ completed: true }),
      UserProgress.find().select("quizProgress.completed").lean(),
      UpskillingProgress.find().select("challenges.completed completedAt").lean(),
      VarkTest.countDocuments(),
      VarkTest.countDocuments({ completed: true }),
    ]);

    const mappedUsers = recentUsers.map((user: any) => ({
      ...user,
      _id: user._id.toString(),
    }));

    const quiz7pStarted = userProgresses.filter(
      (p: any) => Array.isArray(p.quizProgress) && p.quizProgress.length > 0
    ).length;
    const quiz7pCompleted = userProgresses.filter((p: any) => {
      const list = Array.isArray(p.quizProgress) ? p.quizProgress : [];
      const done = list.filter((q: any) => q.completed).length;
      return done >= 7 || (list.length >= 7 && done === list.length);
    }).length;

    const empoweringStarted = upskillingProgresses.length;
    const empoweringCompleted = upskillingProgresses.filter(
      (u: any) =>
        Boolean(u.completedAt) ||
        (Array.isArray(u.challenges) &&
          u.challenges.filter((c: any) => c.completed).length >= 21)
    ).length;

    return {
      recentUsers: mappedUsers,
      stats: {
        totalUsers,
        signupsLast30Days,
        discStarted,
        discCompleted,
        quiz7pStarted,
        quiz7pCompleted,
        empoweringStarted,
        empoweringCompleted,
        varkStarted,
        varkCompleted,
      },
    };
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return {
      recentUsers: [],
      stats: {
        totalUsers: 0,
        signupsLast30Days: 0,
        discStarted: 0,
        discCompleted: 0,
        quiz7pStarted: 0,
        quiz7pCompleted: 0,
        empoweringStarted: 0,
        empoweringCompleted: 0,
        varkStarted: 0,
        varkCompleted: 0,
      },
    };
  }
}

function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export default function DashboardHome() {
  const { recentUsers, stats } = useLoaderData<typeof loader>();

  const cards = [
    {
      label: "Total Users",
      value: stats.totalUsers.toLocaleString(),
      detail: `+${stats.signupsLast30Days} in last 30 days`,
      icon: "👥",
      to: "/dashboard/users",
      tone: "text-blue-600",
    },
    {
      label: "Color Challenge (DISC)",
      value: `${stats.discStarted.toLocaleString()} started`,
      detail: `${stats.discCompleted.toLocaleString()} completed • ${pct(stats.discStarted, stats.totalUsers)}% of users`,
      icon: "🎨",
      to: "/dashboard/analytics",
      tone: "text-rose-600",
    },
    {
      label: "7P Coaching Challenge",
      value: `${stats.quiz7pStarted.toLocaleString()} started`,
      detail: `${stats.quiz7pCompleted.toLocaleString()} completed (7/7) • ${pct(stats.quiz7pStarted, stats.totalUsers)}% of users`,
      icon: "🧠",
      to: "/dashboard/quizzes",
      tone: "text-purple-600",
    },
    {
      label: "Empowering Challenge (21d)",
      value: `${stats.empoweringStarted.toLocaleString()} started`,
      detail: `${stats.empoweringCompleted.toLocaleString()} completed (21/21) • ${pct(stats.empoweringStarted, stats.totalUsers)}% of users`,
      icon: "🏆",
      to: "/dashboard/challenges",
      tone: "text-amber-600",
    },
    {
      label: "VARK Challenge",
      value: `${stats.varkStarted.toLocaleString()} started`,
      detail: `${stats.varkCompleted.toLocaleString()} completed • ${pct(stats.varkStarted, stats.totalUsers)}% of users`,
      icon: "👁️",
      to: "/dashboard/analytics",
      tone: "text-emerald-600",
    },
  ];

  const timeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);

    if (seconds < 60) return `${seconds} seconds ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-600 mt-1">
          Welcome back! Live user and challenge participation from MongoDB.
        </p>
      </div>

      {/* Live Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="bg-white rounded-xl shadow-sm p-5 border border-gray-200 hover:border-indigo-300 hover:shadow transition"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-600">{card.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">{card.value}</p>
                <p className={`text-xs font-medium mt-1.5 ${card.tone}`}>{card.detail}</p>
              </div>
              <div className="text-3xl opacity-75">{card.icon}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Join latest</h3>
          <div className="space-y-4">
            {recentUsers.length > 0 ? (
              recentUsers.map((user: any) => (
                <Link
                  key={user._id}
                  to={`/dashboard/users/${user._id}`}
                  className="flex items-center space-x-3 pb-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 -mx-3 px-3 py-2 rounded-lg transition-colors"
                >
                  {user.profilePhoto ? (
                    <img
                      src={user.profilePhoto}
                      alt={`${user.firstName} ${user.lastName}`}
                      className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                      referrerPolicy="no-referrer"
                      crossOrigin="anonymous"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        e.currentTarget.nextElementSibling?.classList.remove("hidden");
                      }}
                    />
                  ) : null}
                  <div
                    className={`w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-semibold ${
                      user.profilePhoto ? "hidden" : ""
                    }`}
                  >
                    {user.firstName[0]}
                    {user.lastName[0]}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {user.firstName} {user.lastName}
                    </p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-xs text-gray-600">Registered</span>
                      {user.payment?.subscriptionType === "premium" && (
                        <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs font-semibold rounded-full">
                          PREMIUM
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-gray-500">{timeAgo(user.createdAt)}</span>
                </Link>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">No recent users</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/dashboard/users"
              className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <span className="text-3xl mb-2">👥</span>
              <span className="text-sm font-medium text-gray-700">Manage Users</span>
            </Link>
            <Link
              to="/dashboard/challenges"
              className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors"
            >
              <span className="text-3xl mb-2">🎯</span>
              <span className="text-sm font-medium text-gray-700">Manage Challenges</span>
            </Link>
            <Link
              to="/dashboard/quizzes"
              className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-pink-500 hover:bg-pink-50 transition-colors"
            >
              <span className="text-3xl mb-2">📝</span>
              <span className="text-sm font-medium text-gray-700">Manage Quizzes</span>
            </Link>
            <Link
              to="/dashboard/certificates"
              className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors"
            >
              <span className="text-3xl mb-2">🎓</span>
              <span className="text-sm font-medium text-gray-700">Manage Certificates</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
