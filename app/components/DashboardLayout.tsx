import { Outlet, useNavigation } from "react-router";
import Sidebar from "~/components/Sidebar";

export default function DashboardLayout() {
  const navigation = useNavigation();
  const isNavigating = navigation.state !== "idle";

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="min-w-0 flex-1 ml-64 relative">
        {isNavigating && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-40 h-0.5 overflow-hidden bg-teal-100"
            aria-hidden
          >
            <div className="h-full w-1/3 animate-[nav-progress_1s_ease-in-out_infinite] bg-teal-500" />
          </div>
        )}
        <header className="w-full bg-white shadow-sm border-b border-gray-200">
          <div className="px-8 py-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-800">Admin Dashboard</h2>
            <div className="flex items-center space-x-4">
              <button className="relative p-2 text-gray-600 hover:text-gray-900">
                <span className="text-xl">🔔</span>
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <button className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                Logout
              </button>
            </div>
          </div>
        </header>
        <div
          className={`p-8 transition-opacity duration-150 ${
            isNavigating ? "opacity-60 pointer-events-none" : "opacity-100"
          }`}
        >
          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      </main>
      <style>{`
        @keyframes nav-progress {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(150%); }
          100% { transform: translateX(350%); }
        }
      `}</style>
    </div>
  );
}
