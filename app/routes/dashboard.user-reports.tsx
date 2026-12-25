import { useEffect, useState } from 'react';
import { Link, useLoaderData, useNavigate } from 'react-router';

const DISC_COLORS: Record<string, { label: string; badge: string }> = {
  R: { label: 'Rouge (D)', badge: 'border-red-200 bg-red-100 text-red-800' },
  J: { label: 'Jaune (I)', badge: 'border-yellow-200 bg-yellow-100 text-yellow-800' },
  Y: { label: 'Jaune (I)', badge: 'border-yellow-200 bg-yellow-100 text-yellow-800' },
  V: { label: 'Vert (S)', badge: 'border-green-200 bg-green-100 text-green-800' },
  G: { label: 'Vert (S)', badge: 'border-green-200 bg-green-100 text-green-800' },
  B: { label: 'Bleu (C)', badge: 'border-blue-200 bg-blue-100 text-blue-800' },
};

export async function loader({ request }: { request: Request }) {
  const requestUrl = new URL(request.url);
  const backendUrl = process.env.BACKEND_API_URL || 'https://api.juniorscv.com';
  const apiUrl = new URL('/partner/empowering-users', backendUrl);
  for (const key of ['page', 'limit', 'search', 'scope', 'completedMin', 'completedMax', 'coachingMin', 'coachingMax', 'discColor', 'discStatus', 'certificatePaid', 'empoweringPaid']) {
    const value = requestUrl.searchParams.get(key);
    if (value) apiUrl.searchParams.set(key, value);
  }
  if (!apiUrl.searchParams.has('limit')) apiUrl.searchParams.set('limit', '10');
  const response = await fetch(apiUrl);
  if (!response.ok) throw new Error(`Empowering users API returned ${response.status}`);
  const data = await response.json();
  return { ...data, users: (data.users || []).map((user: any) => ({ ...user, id: user._id })) };
}

export default function UserReports() {
  const loaderData = useLoaderData<typeof loader>() as any;
  const navigate = useNavigate();
  const users = loaderData?.users || [];
  const [search, setSearch] = useState(loaderData?.filters?.search || '');
  const [completionFilter, setCompletionFilter] = useState(loaderData?.filters?.completedMin?.toString() || '');
  const [coachingFilter, setCoachingFilter] = useState(loaderData?.filters?.coachingMin === 85 ? 'expert' : loaderData?.filters?.coachingMin === 70 ? 'advanced' : loaderData?.filters?.coachingMin === 50 ? 'intermediate' : loaderData?.filters?.coachingMax === 49 ? 'beginner' : '');
  const [discFilter, setDiscFilter] = useState(loaderData?.filters?.discStatus === 'not_completed' ? 'not_completed' : loaderData?.filters?.discColor || '');
  const [certificateFilter, setCertificateFilter] = useState(loaderData?.filters?.certificatePaid || '');
  const [empoweringFilter, setEmpoweringFilter] = useState(loaderData?.filters?.empoweringPaid || '');
  const [page, setPage] = useState(loaderData?.pagination?.page || 1);
  const pageSize = 10;
  const pagination = loaderData?.pagination || { page: 1, total: 0, totalPages: 0 };
  const buildQuery = (nextPage = 1) => {
    const params = new URLSearchParams({ page: String(nextPage), limit: String(pageSize) });
    if (search.trim()) params.set('search', search.trim());
    if (completionFilter) params.set('completedMin', completionFilter);
    if (coachingFilter === 'expert') params.set('coachingMin', '85');
    if (coachingFilter === 'advanced') { params.set('coachingMin', '70'); params.set('coachingMax', '84'); }
    if (coachingFilter === 'intermediate') { params.set('coachingMin', '50'); params.set('coachingMax', '69'); }
    if (coachingFilter === 'beginner') params.set('coachingMax', '49');
    if (discFilter === 'not_completed') params.set('discStatus', 'not_completed');
    if (['R', 'J', 'V', 'B'].includes(discFilter)) params.set('discColor', discFilter);
    if (certificateFilter) params.set('certificatePaid', certificateFilter);
    if (empoweringFilter) params.set('empoweringPaid', empoweringFilter);
    return params;
  };
  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    navigate(`/dashboard/user-reports?${buildQuery(nextPage).toString()}`);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (page !== 1) setPage(1);
      navigate(`/dashboard/user-reports?${buildQuery(1).toString()}`, { replace: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search, completionFilter, coachingFilter, discFilter, certificateFilter, empoweringFilter]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">User Reports</h1>
        <p className="mt-1 text-gray-600">{pagination.total} users · detailed results for each assessment</p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
          <p className="text-sm font-medium text-blue-700">Total users</p>
          <p className="mt-1 text-2xl font-bold text-blue-900">{loaderData?.summary?.total || 0}</p>
        </div>
        <div className="rounded-xl border border-green-100 bg-green-50 p-4">
          <p className="text-sm font-medium text-green-700">Certificate paid</p>
          <p className="mt-1 text-2xl font-bold text-green-900">{loaderData?.summary?.certificatePaidCount || 0}</p>
        </div>
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
          <p className="text-sm font-medium text-indigo-700">Empowering paid</p>
          <p className="mt-1 text-2xl font-bold text-indigo-900">{loaderData?.summary?.empoweringPaidCount || 0}</p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or email..."
          className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <select value={completionFilter} onChange={(event) => setCompletionFilter(event.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">All challenge progress</option>
            <option value="1">At least 1 challenge</option>
            <option value="5">At least 5 challenges</option>
            <option value="10">At least 10 challenges</option>
            <option value="21">21 challenges completed</option>
          </select>
          <select value={coachingFilter} onChange={(event) => setCoachingFilter(event.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">All coaching levels</option>
            <option value="expert">Expert (85–100%)</option>
            <option value="advanced">Advanced (70–84%)</option>
            <option value="intermediate">Intermediate (50–69%)</option>
            <option value="beginner">Beginner (0–49%)</option>
          </select>
          <select value={discFilter} onChange={(event) => setDiscFilter(event.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">All DISC results</option>
            <option value="not_completed">DISC not completed</option>
            <option value="R">Rouge (D)</option>
            <option value="J">Jaune (I)</option>
            <option value="V">Vert (S)</option>
            <option value="B">Bleu (C)</option>
          </select>
          <select value={certificateFilter} onChange={(event) => setCertificateFilter(event.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">All certificate payments</option>
            <option value="paid">Certificate paid</option>
            <option value="unpaid">Certificate not paid</option>
          </select>
          <select value={empoweringFilter} onChange={(event) => setEmpoweringFilter(event.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">All empowering payments</option>
            <option value="paid">Empowering paid</option>
            <option value="unpaid">Empowering not paid</option>
          </select>
          <button type="button" onClick={() => { setSearch(''); setCompletionFilter(''); setCoachingFilter(''); setDiscFilter(''); setCertificateFilter(''); setEmpoweringFilter(''); setPage(1); navigate('/dashboard/user-reports?page=1&limit=10', { replace: true }); }} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Reset</button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full table-fixed text-sm">
          <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="w-[27%] p-4">User</th>
              <th className="w-[27%] p-4">Email</th>
              <th className="p-4">Certificate</th>
              <th className="p-4">Empowering</th>
              <th className="p-4">DISC Color</th>
              <th className="p-4">Joined</th>
              <th className="p-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((user: any) => {
              const disc = user.discColor ? DISC_COLORS[user.discColor] : null;
              return (
                <tr key={user.id} className="transition-colors hover:bg-gray-50">
                  <td className="p-4">
                    <Link to={`/dashboard/user-reports/${user.id}`} className="group flex min-w-0 items-center gap-3">
                      {user.profilePhoto ? (
                        <img src={user.profilePhoto} alt="" className="h-10 w-10 rounded-full border object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 font-semibold text-gray-700">
                          {`${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()}
                        </span>
                      )}
                      <span className="min-w-0 truncate font-semibold text-gray-900 group-hover:text-blue-700" title={`${user.firstName} ${user.lastName}`}>
                        {user.firstName} {user.lastName}
                      </span>
                    </Link>
                  </td>
                  <td className="max-w-0 p-4 text-gray-600">
                    <span className="block truncate" title={user.email}>{user.email}</span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        user.certificatePaid
                          ? 'border-green-200 bg-green-100 text-green-800'
                          : 'border-red-200 bg-red-100 text-red-800'
                      }`}
                    >
                      {user.certificatePaid ? 'Paid' : 'Not paid'}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        user.empoweringPaid
                          ? 'border-green-200 bg-green-100 text-green-800'
                          : 'border-red-200 bg-red-100 text-red-800'
                      }`}
                    >
                      {user.empoweringPaid ? 'Paid' : 'Not paid'}
                    </span>
                  </td>
                  <td className="p-4">
                    {disc ? <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${disc.badge}`}>{disc.label}</span> : <span className="italic text-gray-400">Not completed</span>}
                  </td>
                  <td className="p-4 text-gray-600">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td>
                  <td className="p-4 text-right">
                    <Link to={`/dashboard/user-reports/${user.id}`} className="inline-flex rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100">
                      View results →
                    </Link>
                  </td>
                </tr>
              );
            })}
            {users.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-500">No users found.</td></tr>}
          </tbody>
        </table>
      </div>

      {pagination.total > 0 && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>{(pagination.page - 1) * pageSize + 1}–{Math.min(pagination.page * pageSize, pagination.total)} of {pagination.total} users</span>
          <div className="flex items-center gap-2">
            <button onClick={() => goToPage(Math.max(1, pagination.page - 1))} disabled={pagination.page === 1} className="rounded-lg border bg-white px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50">Previous</button>
            <span>Page {pagination.page} of {Math.max(pagination.totalPages, 1)}</span>
            <button onClick={() => goToPage(Math.min(pagination.totalPages, pagination.page + 1))} disabled={pagination.page === pagination.totalPages} className="rounded-lg border bg-white px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
