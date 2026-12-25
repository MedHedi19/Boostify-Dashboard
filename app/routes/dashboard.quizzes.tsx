import { useEffect, useState } from "react";
import { useLoaderData, Link, useNavigate } from "react-router";
import connectDB from '../lib/db.server';
import QuizResultModel from '../models/QuizResult.server';
import PersonalityTest from '../models/PersonalityTest.server';
import Pagination from '~/components/Pagination';

const DISC_CARD_CLASS: Record<string, string> = {
  R: 'border-red-200 bg-red-50',
  J: 'border-yellow-200 bg-yellow-50',
  Y: 'border-yellow-200 bg-yellow-50',
  V: 'border-green-200 bg-green-50',
  G: 'border-green-200 bg-green-50',
  B: 'border-blue-200 bg-blue-50',
};

function getDiscCardClass(color?: string | null) {
  return (color && DISC_CARD_CLASS[color]) || 'border-gray-100 bg-white';
}

type QuizResult = {
  _id: string;
  userId: string;
  // populated user info (when available)
  user?: {
    _id: string;
    firstName: string;
    lastName: string;
    email?: string;
    profilePhoto?: string;
    discColor?: string | null;
    certificateSentCount?: number;
    payment?: any;
  } | null;
  userName: string;
  quizKey: string; // e.g. "empowring"
  score: number;
  validated?: boolean;
  takenAt: string;
};

export default function QuizzesManagement() {
  // use server loader data to avoid API routing mismatch
  const loaderData = useLoaderData() as {
    results: QuizResult[];
    totalUsers?: number;
    users?: any[];
    summary?: { total: number; validated: number; nonValidated: number };
    pagination?: { page: number; limit: number; total: number; totalPages: number };
    filters?: { search?: string; scope?: string; ratingMin?: number | null; ratingMax?: number | null; completedMin?: number | null; completedMax?: number | null };
  } | undefined;
  const navigate = useNavigate();
  const [results, setResults] = useState<QuizResult[]>(loaderData?.results || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const usersList = loaderData?.users || [];
  const validatedUsers = usersList.filter((u: any) => (u.globalScore || 0) >= 85);
  const nonValidatedUsers = usersList.filter((u: any) => (u.globalScore || 0) < 85);
  const [selectedBox, setSelectedBox] = useState<'none' | 'all' | 'validated' | 'nonValidated'>(loaderData?.filters?.scope === 'validated' ? 'validated' : loaderData?.filters?.scope === 'nonValidated' ? 'nonValidated' : 'none');
  const [userSearch, setUserSearch] = useState(loaderData?.filters?.search || '');
  const [ratingFilter, setRatingFilter] = useState(
    loaderData?.filters?.ratingMin === 85
      ? 'expert'
      : loaderData?.filters?.ratingMin === 70
        ? 'advanced'
        : loaderData?.filters?.ratingMin === 50
          ? 'intermediate'
          : loaderData?.filters?.ratingMax === 49
            ? 'beginner'
            : '',
  );
  const [completionFilter, setCompletionFilter] = useState(loaderData?.filters?.completedMin === 7 ? '7_completed' : loaderData?.filters?.completedMin === 5 ? '5_plus' : loaderData?.filters?.completedMin === 1 ? '1_plus' : '');
  const [page, setPage] = useState(loaderData?.pagination?.page || 1);
  const pageSize = 12;
  const totalUsers = loaderData?.summary?.total ?? loaderData?.totalUsers ?? results.length;
  const validatedCount = loaderData?.summary?.validated ?? validatedUsers.length;
  const nonValidatedCount = loaderData?.summary?.nonValidated ?? nonValidatedUsers.length;

  const getInitials = (name = '') => {
    return name.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
  };

  const getSubscriptionLabel = (user: any) => {
    return user.certificatePaid ? 'PAID' : 'NOT PAID';
  };

  const buildUsersQuery = (nextPage = 1) => {
    const params = new URLSearchParams();
    params.set('page', String(nextPage));
    params.set('limit', String(pageSize));
    if (userSearch.trim()) params.set('search', userSearch.trim());
    if (selectedBox !== 'none' && selectedBox !== 'all') params.set('scope', selectedBox);
    if (ratingFilter === 'expert') params.set('ratingMin', '85');
    if (ratingFilter === 'advanced') { params.set('ratingMin', '70'); params.set('ratingMax', '84'); }
    if (ratingFilter === 'intermediate') { params.set('ratingMin', '50'); params.set('ratingMax', '69'); }
    if (ratingFilter === 'beginner') params.set('ratingMax', '49');
    if (completionFilter === '1_plus') params.set('completedMin', '1');
    if (completionFilter === '5_plus') params.set('completedMin', '5');
    if (completionFilter === '7_completed') params.set('completedMin', '7');
    return params;
  };

  const goToUsersPage = (nextPage: number) => {
    setPage(nextPage);
    navigate(`/dashboard/quizzes?${buildUsersQuery(nextPage).toString()}`);
  };

  const resetUsersFilters = () => {
    setUserSearch('');
    setRatingFilter('');
    setCompletionFilter('');
    setSelectedBox('none');
    setPage(1);
    navigate('/dashboard/quizzes?page=1&limit=12', { replace: true });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (page !== 1) setPage(1);
      navigate(`/dashboard/quizzes?${buildUsersQuery(1).toString()}`, { replace: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [userSearch, selectedBox, ratingFilter, completionFilter]);

  const pageUsers = usersList;
  const activeTotal = loaderData?.pagination?.total ?? pageUsers.length;

  const toggleValidate = async (id: string) => {
    // optimistic UI
    setResults((prev) => prev.map(r => r._id === id ? { ...r, validated: !r.validated } : r));

    try {
      const res = await fetch(`/api/quiz-results/toggle-validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }

      const updated: QuizResult = await res.json();
      setResults((prev) => prev.map(r => r._id === updated._id ? updated : r));
    } catch (e: any) {
      // revert optimistic change
      setResults((prev) => prev.map(r => r._id === id ? { ...r, validated: !r.validated } : r));
      setError(e.message || "Failed to update");
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="text-2xl font-bold text-black">7P — Résultats par utilisateur</h1>
      <Link
        to="/dashboard/quizzes/management"
        className="group inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-700 via-indigo-600 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-[0_12px_30px_-14px_rgba(29,78,216,0.95)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-14px_rgba(29,78,216,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        Management 7P
        <span className="transition-transform duration-200 group-hover:translate-x-0.5">-&gt;</span>
      </Link>
      </div>
      {loading && <p>Chargement...</p>}
      {error && <p className="text-red-600">Erreur: {error}</p>}

      {/* Compact validated + non-validated users boxes */}
      <div className="mb-6">
        <div className="flex items-stretch space-x-4">
          {/* Total users box */}
          <div
            onClick={() => setSelectedBox(selectedBox === 'all' ? 'none' : 'all')}
            className={`flex-1 bg-gradient-to-b from-green-50 to-white rounded-xl shadow-sm border border-green-100 p-4 h-40 flex flex-col justify-between cursor-pointer transition-all ${selectedBox === 'all' || selectedBox === 'none' ? 'ring-2 ring-green-500' : 'hover:scale-[1.01]'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-green-900">Tous les utilisateurs</h3>
                <p className="text-sm text-green-700">Base de données</p>
              </div>
              <div className="flex items-center space-x-3">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-900">{totalUsers}</div>
                  <div className="text-xs text-green-600">total</div>
                </div>
              </div>
            </div>
            <div className="mt-3 text-sm text-gray-600"></div>
          </div>
          {/* Validated box */}
          <div onClick={() => setSelectedBox(selectedBox === 'validated' ? 'none' : 'validated')} className={`flex-1 bg-gradient-to-b from-indigo-50 to-white rounded-xl shadow-sm border border-indigo-100 p-4 h-40 flex flex-col justify-between cursor-pointer transition-all ${selectedBox === 'validated' ? 'ring-2 ring-indigo-500' : 'hover:scale-[1.01]'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-indigo-900">Utilisateurs validés</h3>
                <p className="text-sm text-indigo-700">Total score ≥ 85%</p>
              </div>
              <div className="flex items-center space-x-3">
                <button onClick={() => setSelectedBox(selectedBox === 'validated' ? 'none' : 'validated')} className="text-center">
                  <div className="text-2xl font-bold text-indigo-900">{validatedCount}</div>
                  <div className="text-xs text-indigo-600">validés</div>
                </button>
                <div className="flex -space-x-2">
                  {validatedUsers.slice(0, 6).map(u => (
                    <button title={`${u.firstName} ${u.lastName}`} key={u._id} className="h-10 w-10 rounded-full ring-2 ring-white shadow-sm overflow-hidden" style={{ backgroundColor: '#eef2ff' }}>
                      {u.profilePhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={u.profilePhoto} alt={`${u.firstName} ${u.lastName}`} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-indigo-700 font-semibold">{getInitials(`${u.firstName} ${u.lastName}`)}</div>
                      )}
                    </button>
                  ))}
                  {validatedCount > 6 && (
                    <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-sm text-gray-700 ring-2 ring-white">+{validatedCount - 6}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Expanded details area (shows below the header) */}
            <div className="mt-3">
              {validatedUsers.slice(0, 6).map(u => (
                expanded[u._id] ? (
                  <div key={u._id} className="mt-2 p-3 bg-white border border-gray-100 rounded text-sm">
                    <ul className="space-y-1 text-gray-700">
                      <li><strong>Utilisateur:</strong> {u.firstName} {u.lastName}</li>
                      <li><strong>Email:</strong> {u.email || '—'}</li>
                      <li><strong>Score Global:</strong> {u.globalScore}%</li>
                      <li><strong>Quiz complétés:</strong> {u.completedQuizzes}/{u.totalQuizzes ?? 0}</li>
                      <li><strong>Certificats envoyés:</strong> {u.certificateSentCount ?? 0}</li>
                    </ul>
                  </div>
                ) : null
              ))}
            </div>
          </div>

          {/* Non-validated box */}
          <div onClick={() => setSelectedBox(selectedBox === 'nonValidated' ? 'none' : 'nonValidated')} className={`flex-1 bg-gradient-to-b from-yellow-50 to-white rounded-xl shadow-sm border border-yellow-100 p-4 h-40 flex flex-col justify-between cursor-pointer transition-all ${selectedBox === 'nonValidated' ? 'ring-2 ring-yellow-500' : 'hover:scale-[1.01]'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-yellow-900">Utilisateurs non validés</h3>
                <p className="text-sm text-yellow-700">Empowring</p>
              </div>
              <div className="flex items-center space-x-3">
                <button onClick={() => setSelectedBox(selectedBox === 'nonValidated' ? 'none' : 'nonValidated')} className="text-center">
                  <div className="text-2xl font-bold text-yellow-900">{nonValidatedCount}</div>
                  <div className="text-xs text-yellow-600">non validés</div>
                </button>
                <div className="flex -space-x-2">
                  {nonValidatedUsers.slice(0, 6).map(u => (
                    <button key={u._id} onClick={(event) => { event.stopPropagation(); setExpanded(prev => ({ ...prev, [u._id]: !prev[u._id] })); setSelectedBox('nonValidated'); }} title={u.userName} className="h-10 w-10 rounded-full ring-2 ring-white shadow-sm overflow-hidden" style={{ backgroundColor: '#fff7ed' }}>
                      {u.user?.profilePhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={u.user.profilePhoto} alt={u.userName} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-yellow-700 font-semibold">{getInitials(u.userName)}</div>
                      )}
                    </button>
                  ))}
                  {nonValidatedCount > 6 && (
                    <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-sm text-gray-700 ring-2 ring-white">+{nonValidatedCount - 6}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Center area: show the 'all' users view, validated users view, or a placeholder for non-validated */}
      <div className="mb-6">
        {(selectedBox === 'all' || selectedBox === 'none') && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Tous les utilisateurs</h3>
                <p className="text-sm text-gray-500">Liste des utilisateurs enregistrés</p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <input
                  type="text"
                  placeholder="Rechercher par nom ou email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-md shadow-sm w-64"
                />
                <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm">
                  <option value="">All levels</option>
                  <option value="expert">Expert (85–100%)</option>
                  <option value="advanced">Advanced (70–84%)</option>
                  <option value="intermediate">Intermediate (50–69%)</option>
                  <option value="beginner">Beginner (0–49%)</option>
                </select>
                <select value={completionFilter} onChange={(e) => setCompletionFilter(e.target.value)} className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm">
                  <option value="">All progress</option>
                  <option value="1_plus">At least 1P</option>
                  <option value="5_plus">At least 5P</option>
                  <option value="7_completed">7P completed</option>
                </select>
                <button type="button" onClick={resetUsersFilters} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50">
                  Reset
                </button>
              </div>
            </div>

            {pageUsers.length === 0 ? (
              <div className="text-sm text-gray-600">Aucun utilisateur trouvé.</div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pageUsers.map((u: any) => (
                    <Link
                      to={`/dashboard/quizzes/${u._id.toString()}`}
                      key={u._id.toString()}
                      className={`${getDiscCardClass(u.discColor)} rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md block`}
                    >
                      <div className="flex items-center">
                        {u.profilePhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={u.profilePhoto} alt={`${u.firstName} ${u.lastName}`} className="h-12 w-12 rounded-full object-cover mr-4" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center mr-4 text-gray-700 font-semibold">{(u.firstName?.[0] || '') + (u.lastName?.[0] || '')}</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="min-w-0 truncate font-medium text-gray-900 group-hover:text-blue-600" title={`${u.firstName} ${u.lastName}`}>{u.firstName} {u.lastName}</div>
                          <div className="text-sm text-gray-500">{u.email || '—'}</div>
                        </div>
                        <div className="text-sm text-gray-600 text-right">
                          <div className="font-semibold text-gray-800">{u.completedQuizzes ?? 0}/{u.totalQuizzes ?? 0}</div>
                          <div className="text-xs text-gray-500">{u.globalScore ?? 0}%</div>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                        <Link to={`/dashboard/user-reports/${u._id.toString()}#certificate-payment`} className={`max-w-[55%] truncate font-semibold hover:underline ${u.certificatePaid ? 'text-green-700' : 'text-red-600'}`} title="Manage certificate payment">Certificate payment: {getSubscriptionLabel(u)}</Link>
                        <div>Join: {new Date(u.createdAt || u._id?.getTimestamp?.() || Date.now()).toLocaleDateString()}</div>
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="mt-6 border-t border-gray-100 pt-4">
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  total={activeTotal}
                  onPageChange={goToUsersPage}
                />
                </div>
              </>
            )}
          </div>
        )}

        {selectedBox === 'validated' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Utilisateurs validés</h3>
                <p className="text-sm text-gray-500">Résultats Empowring validés</p>
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="text"
                  placeholder="Rechercher par nom ou email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-md shadow-sm w-64"
                />
                <button type="button" onClick={resetUsersFilters} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50">
                  Reset
                </button>
              </div>
            </div>

            {pageUsers.length === 0 ? (
              <div className="text-sm text-gray-600">Aucun utilisateur validé.</div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pageUsers.map((u: any) => (
                    <Link
                      to={`/dashboard/quizzes/${u._id.toString()}`}
                      key={u._id.toString()}
                      className={`${getDiscCardClass(u.discColor)} rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md block`}
                    >
                      <div className="flex items-center">
                        {u.profilePhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={u.profilePhoto} alt={`${u.firstName} ${u.lastName}`} className="h-12 w-12 rounded-full object-cover mr-4" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center mr-4 text-indigo-700 font-semibold">{(u.firstName?.[0] || '') + (u.lastName?.[0] || '')}</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="min-w-0 truncate font-medium text-gray-900" title={`${u.firstName} ${u.lastName}`}>{u.firstName} {u.lastName}</div>
                          <div className="text-sm text-gray-500">{u.email || '—'}</div>
                        </div>
                        <div className="text-sm text-gray-600 text-right">
                          <div className="font-semibold text-gray-800">{u.completedQuizzes ?? 0}/{u.totalQuizzes ?? 0}</div>
                          <div className="text-xs text-gray-500">{u.globalScore ?? 0}%</div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  total={activeTotal}
                  onPageChange={goToUsersPage}
                />
              </>
            )}
          </div>
        )}

        {(selectedBox === 'nonValidated') && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Utilisateurs non validés</h3>
                <p className="text-sm text-gray-500">En progression — Empowring / Upskilling</p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <input
                  type="text"
                  placeholder="Rechercher par nom ou email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-md shadow-sm w-64"
                />
                <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm">
                  <option value="">All levels</option>
                  <option value="expert">Expert (85–100%)</option>
                  <option value="advanced">Advanced (70–84%)</option>
                  <option value="intermediate">Intermediate (50–69%)</option>
                  <option value="beginner">Beginner (0–49%)</option>
                </select>
                <select value={completionFilter} onChange={(e) => setCompletionFilter(e.target.value)} className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm">
                  <option value="">All progress</option>
                  <option value="1_plus">At least 1P</option>
                  <option value="5_plus">At least 5P</option>
                  <option value="7_completed">7P completed</option>
                </select>
                <button type="button" onClick={resetUsersFilters} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50">
                  Reset
                </button>
              </div>
            </div>

            {pageUsers.length === 0 ? (
              <div className="text-sm text-gray-600">Aucun utilisateur en progression.</div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pageUsers.map((u: any) => (
                    <Link
                      to={`/dashboard/quizzes/${u._id.toString()}`}
                      key={u._id.toString()}
                      className={`${getDiscCardClass(u.discColor)} rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md block`}
                    >
                      <div className="flex items-center">
                        {u.profilePhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={u.profilePhoto} alt={`${u.firstName} ${u.lastName}`} className="h-12 w-12 rounded-full object-cover mr-4" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center mr-4 text-yellow-700 font-semibold">{(u.firstName?.[0] || '') + (u.lastName?.[0] || '')}</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="min-w-0 truncate font-medium text-gray-900" title={`${u.firstName} ${u.lastName}`}>{u.firstName} {u.lastName}</div>
                          <div className="text-sm text-gray-500">{u.email || '—'}</div>
                        </div>
                        <div className="text-sm text-gray-600 text-right">
                          <div className="font-semibold text-gray-800">{u.completedQuizzes ?? 0}/{u.totalQuizzes ?? 0}</div>
                          <div className="text-xs text-gray-500">{u.globalScore ?? 0}%</div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  total={activeTotal}
                  onPageChange={goToUsersPage}
                />
              </>
            )}
          </div>
        )}
      </div>


      {!loading && results.length > 0 && (
        <div className="overflow-auto bg-white rounded-xl shadow-sm border border-gray-200">
          <table className="min-w-full table-auto">
            <thead>
              <tr className="text-left">
                <th className="px-4 py-3 border-b bg-gray-50 text-sm text-gray-700">Utilisateur</th>
                <th className="px-4 py-3 border-b bg-gray-50 text-sm text-gray-700">Score</th>
                <th className="px-4 py-3 border-b bg-gray-50 text-sm text-gray-700">Validé</th>
                <th className="px-4 py-3 border-b bg-gray-50 text-sm text-gray-700">Date</th>
                <th className="px-4 py-3 border-b bg-gray-50 text-sm text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r._id.toString()} className="hover:bg-gray-50">
                  <td className="px-4 py-3 border-b align-top">
                    <Link to={`/dashboard/quizzes/${r.userId.toString()}`} className="flex items-center space-x-3 group hover:opacity-80 transition-opacity">
                      {r.user?.profilePhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.user.profilePhoto} alt={r.userName} className="h-10 w-10 rounded-full object-cover border-2 border-gray-200" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-semibold">{getInitials(r.userName)}</div>
                      )}
                      <div>
                        <div className="font-medium text-gray-900 group-hover:text-blue-600 font-inter">{r.user ? `${r.user.firstName} ${r.user.lastName}` : r.userName}</div>
                        <div className="text-sm text-gray-600 font-inter">{r.user?.email ? r.user.email : `id: ${r.userId}`}</div>
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 border-b align-top font-inter">{r.score}%</td>
                  <td className="px-4 py-3 border-b align-top font-inter">{r.validated ? 'Oui' : 'Non'}</td>
                  <td className="px-4 py-3 border-b align-top font-inter">{new Date(r.takenAt).toLocaleString()}</td>
                  <td className="px-4 py-3 border-b align-top">
                    <div className="flex items-center space-x-2">
                      <button onClick={() => toggleValidate(r._id)} className={`px-3 py-1 rounded font-inter ${r.validated ? 'bg-red-50 text-red-600' : 'bg-green-600 text-white'}`}>
                        {r.validated ? 'Annuler' : 'Valider'}
                      </button>
                      <button onClick={() => setExpanded(prev => ({ ...prev, [r._id]: !prev[r._id] }))} className="px-3 py-1 border rounded font-inter">Détails</button>
                    </div>
                    {expanded[r._id] && (
                      <div className="mt-2 p-3 bg-white border border-gray-100 rounded text-sm">
                        <ul className="space-y-1 text-gray-700">
                          <li className="font-inter"><strong>Utilisateur:</strong> {r.user ? `${r.user.firstName} ${r.user.lastName}` : r.userName}</li>
                          <li className="font-inter"><strong>Email:</strong> {r.user?.email || '—'}</li>
                          <li className="font-inter"><strong>Quiz:</strong> {r.quizKey}</li>
                          <li className="font-inter"><strong>Score:</strong> {r.score}%</li>
                          <li className="font-inter"><strong>Validé:</strong> {r.validated ? 'Oui' : 'Non'}</li>
                          <li className="font-inter"><strong>Passé le:</strong> {new Date(r.takenAt).toLocaleString()}</li>
                          <li className="font-inter"><strong>Certificats envoyés:</strong> {r.user?.certificateSentCount ?? 0}</li>
                        </ul>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Server-side loader to fetch Empowring results and users at render time
export async function loader({ request }: any) {
  await connectDB();

  try {
    const requestUrl = new URL(request.url);
    const backendUrl = process.env.BACKEND_API_URL || 'https://api.juniorscv.com';
    const coachingUsersUrl = new URL('/partner/coaching-users', backendUrl);
    for (const key of ['page', 'limit', 'search', 'scope', 'ratingMin', 'ratingMax', 'completedMin', 'completedMax']) {
      const value = requestUrl.searchParams.get(key);
      if (value) coachingUsersUrl.searchParams.set(key, value);
    }
    if (!coachingUsersUrl.searchParams.has('limit')) coachingUsersUrl.searchParams.set('limit', '12');

    const [results, coachingUsersResponse, personalityTests] = await Promise.all([
      QuizResultModel.find({ quizKey: 'empowring' })
        .sort({ takenAt: -1 })
        .select('_id quizKey score validated takenAt userId')
        .populate({ path: 'userId', select: '_id firstName lastName email profilePhoto certificateSentCount payment' })
        .lean(),
      fetch(coachingUsersUrl).then(async (response) => {
        if (!response.ok) throw new Error(`Coaching users API returned ${response.status}`);
        return response.json();
      }),
      PersonalityTest.find({ completed: true }).select('userId dominantColor').lean(),
    ]);

    const discColorsByUserId = new Map(
      personalityTests.map((test) => [String(test.userId), test.dominantColor || null]),
    );
    // Map results to extract internal user object gracefully
    const mapped = results.map((r: any) => {
      const u = r.userId;
      const uId = u?._id ? String(u._id) : (u ? String(u) : "");

      return {
        _id: String(r._id),
        quizKey: r.quizKey,
        score: r.score,
        validated: r.validated,
        takenAt: r.takenAt,
        userId: uId, // Ensure this is a string
        userName: u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : "Utilisateur inconnu",
        user: (u && typeof u === 'object') ? {
          _id: uId,
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email,
          profilePhoto: u.profilePhoto,
          discColor: discColorsByUserId.get(uId) || null,
          certificateSentCount: u.certificateSentCount,
          payment: u.payment,
        } : null,
      };
    });

    const apiUsers = (coachingUsersResponse.users || []).map((u: any) => ({
      ...u,
      discColor: discColorsByUserId.get(String(u._id)) || null,
    }));

    return {
      results: mapped,
      totalUsers: coachingUsersResponse.summary?.total || 0,
      users: apiUsers,
      summary: coachingUsersResponse.summary,
      pagination: coachingUsersResponse.pagination,
      filters: coachingUsersResponse.filters,
    };
  } catch (e) {
    console.warn('Failed to load quizzes management data concurrently', e);
    return { results: [], totalUsers: 0, users: [], summary: { total: 0, validated: 0, nonValidated: 0 }, pagination: { page: 1, limit: 12, total: 0, totalPages: 0 }, filters: {} };
  }
}
