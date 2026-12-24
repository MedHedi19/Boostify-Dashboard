import { Link, useLoaderData, useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import type { Route } from "./+types/dashboard.users";
import Pagination from "~/components/Pagination";

const PAGE_SIZE = 10;

function formatJoinDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

const DISC_COLOR_STYLES: Record<string, { label: string; className: string }> = {
  R: { label: "Rouge (D)", className: "bg-red-100 text-red-800" },
  J: { label: "Jaune (I)", className: "bg-yellow-100 text-yellow-800" },
  Y: { label: "Jaune (I)", className: "bg-yellow-100 text-yellow-800" },
  V: { label: "Vert (S)", className: "bg-green-100 text-green-800" },
  G: { label: "Vert (S)", className: "bg-green-100 text-green-800" },
  B: { label: "Bleu (C)", className: "bg-blue-100 text-blue-800" },
};

type ApiUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePhoto?: string | null;
  joinDate: string;
  personality?: { dominantColor?: string | null } | null;
  subscriptionType?: string;
  subscriptionStatus?: string;
  totalSpent?: number;
};

type UsersApiResponse = {
  users: ApiUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export async function loader({ request }: Route.LoaderArgs) {
  const requestUrl = new URL(request.url);
  const search = requestUrl.searchParams.get("search")?.trim() || "";
  const discColor = requestUrl.searchParams.get("discColor") || "";
  const discStatus = requestUrl.searchParams.get("discStatus") || "";
  const requestedPage = Number(requestUrl.searchParams.get("page") || "1");
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const backendUrl = process.env.BACKEND_API_URL || "https://api.juniorscv.com";
  const apiUrl = new URL("/partner/users", backendUrl);
  apiUrl.searchParams.set("page", String(page));
  apiUrl.searchParams.set("limit", String(PAGE_SIZE));
  if (search) apiUrl.searchParams.set("search", search);
  if (discColor) apiUrl.searchParams.set("discColor", discColor);
  if (discStatus) apiUrl.searchParams.set("discStatus", discStatus);

  try {
    const response = await fetch(apiUrl, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Users API returned ${response.status}`);

    const payload = (await response.json()) as UsersApiResponse;
    return {
      users: payload.users || [],
      pagination: {
        page: payload.page || page,
        limit: payload.limit || PAGE_SIZE,
        total: payload.total || 0,
        totalPages: payload.totalPages || 0,
      },
      filters: { search, discColor, discStatus },
      error: null,
    };
  } catch (error) {
    console.error("Error fetching users from backend API:", error);
    return {
      users: [],
      pagination: { page, limit: PAGE_SIZE, total: 0, totalPages: 0 },
      filters: { search, discColor, discStatus },
      error: "Unable to load users from the backend API.",
    };
  }
}

export default function UsersManagement() {
  const { users, pagination, filters, error } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const firstRender = useRef(true);
  const [searchInput, setSearchInput] = useState(filters.search);
  const [discFilter, setDiscFilter] = useState(filters.discStatus || filters.discColor || "");

  useEffect(() => {
    setSearchInput(filters.search);
    setDiscFilter(filters.discStatus || filters.discColor || "");
  }, [filters.search, filters.discColor, filters.discStatus]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      const normalizedSearch = searchInput.trim();

      if (normalizedSearch) params.set("search", normalizedSearch);
      if (discFilter === "not_completed") {
        params.set("discStatus", "not_completed");
      } else if (discFilter) {
        params.set("discColor", discFilter);
      }
      params.set("page", "1");
      params.set("limit", String(PAGE_SIZE));
      navigate(`/dashboard/users?${params.toString()}`, { replace: true });
    }, searchInput.trim() ? 350 : 0);

    return () => window.clearTimeout(timer);
  }, [discFilter, navigate, searchInput]);

  const buildPageUrl = (nextPage: number) => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.discColor) params.set("discColor", filters.discColor);
    if (filters.discStatus) params.set("discStatus", filters.discStatus);
    params.set("page", String(nextPage));
    params.set("limit", String(PAGE_SIZE));
    return `/dashboard/users?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
          <p className="mt-1 text-gray-600">Manage all users on your platform</p>
        </div>
        <button onClick={() => alert("Message feature coming soon!")} className="flex items-center space-x-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
          <span className="text-xl">➕</span><span className="font-medium">Add User</span>
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <input type="text" placeholder="Search users by name or email..." value={searchInput} onChange={(event) => setSearchInput(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500" />
          <select value={discFilter} onChange={(event) => setDiscFilter(event.target.value)} className="rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500">
            <option value="">All DISC results</option><option value="R">Rouge (D)</option><option value="J">Jaune (I)</option><option value="V">Vert (S)</option><option value="B">Bleu (C)</option><option value="not_completed">Test not completed</option>
          </select>
          <Link to="/dashboard/users" className="rounded-lg border border-gray-300 px-4 py-2 text-center font-medium text-gray-700 hover:bg-gray-50">Reset</Link>
        </div>
      </div>

      {error ? <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</div> : null}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full min-w-[760px] table-fixed">
          <thead className="border-b border-gray-200 bg-gray-50"><tr>
            {['User', 'Email', 'Join Date', 'DISC Color Test'].map((heading) => <th key={heading} className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{heading}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {users.map((user) => {
              const colorStyle = user.personality?.dominantColor ? DISC_COLOR_STYLES[user.personality.dominantColor] : null;
              return (
                <tr key={user.id} onClick={() => navigate(`/dashboard/users/${user.id}`)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(`/dashboard/users/${user.id}`); } }} tabIndex={0} role="link" className="cursor-pointer hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500">
                  <td className="w-[280px] max-w-[280px] px-6 py-4"><div className="group flex min-w-0 items-center space-x-3">
                    {user.profilePhoto ? <img src={user.profilePhoto} alt={`${user.firstName} ${user.lastName}`} className="h-10 w-10 rounded-full border-2 border-gray-200 object-cover" referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.nextElementSibling?.classList.remove("hidden"); }} /> : null}
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600 ${user.profilePhoto ? "hidden" : ""}`}>{user.firstName?.[0] || "?"}{user.lastName?.[0] || ""}</div>
                    <p className="min-w-0 truncate text-sm font-medium text-gray-900 group-hover:text-blue-600" title={`${user.firstName} ${user.lastName}`}>{user.firstName} {user.lastName}</p>
                  </div></td>
                  <td className="w-[320px] max-w-[320px] px-6 py-4 text-sm text-gray-600"><span className="block truncate" title={user.email}>{user.email}</span></td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">{formatJoinDate(user.joinDate)}</td>
                  <td className="whitespace-nowrap px-6 py-4">{colorStyle ? <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${colorStyle.className}`}>{colorStyle.label}</span> : <span className="text-sm text-gray-400">Not taken</span>}</td>
                  {false && (
                  <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium"><div className="flex items-center justify-end space-x-2"><Link to={`/dashboard/users/${user.id}`} className="p-2 text-blue-600 hover:text-blue-900" title="View details">👁️</Link><button onClick={() => alert("Delete feature coming soon!")} className="p-2 text-red-600 hover:text-red-900" title="Delete user">🗑️</button></div></td>
                  )}
                </tr>
              );
            })}
            {users.length === 0 ? <tr><td colSpan={4} className="px-6 py-10 text-center text-sm text-gray-500">No users match these filters.</td></tr> : null}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white px-4 pb-2"><Pagination page={pagination.page} pageSize={pagination.limit} total={pagination.total} onPageChange={(nextPage) => navigate(buildPageUrl(nextPage))} /></div>
    </div>
  );
}
