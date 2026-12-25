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
  user?: {
    _id: string;
    firstName: string;
    lastName: string;
    email?: string;
    profilePhoto?: string;
    certificateSentCount?: number;
    payment?: any;
  } | null;
  userName: string;
  quizKey: string;
  score: number;
  validated?: boolean;
  takenAt: string;
};

export default function CertificatesManagement() {
  const loaderData = useLoaderData() as {
    results: QuizResult[];
    totalUsers?: number;
    users?: any[];
    summary?: { total: number; certified: number; inProgress: number };
    pagination?: { page: number; limit: number; total: number; totalPages: number };
    filters?: { search?: string; scope?: string; completedMin?: number | null; completedMax?: number | null };
  } | undefined;
  const navigate = useNavigate();
  const [results, setResults] = useState<QuizResult[]>(loaderData?.results || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const usersList = loaderData?.users || [];
  const validatedUsers = usersList.filter((u: any) => (u.completedChallenges || 0) === 21);
  const nonValidatedUsers = usersList.filter((u: any) => (u.completedChallenges || 0) < 21);
  const [selectedBox, setSelectedBox] = useState<'none' | 'all' | 'certified' | 'inProgress'>(loaderData?.filters?.scope === 'certified' ? 'certified' : loaderData?.filters?.scope === 'inProgress' ? 'inProgress' : 'none');
  const [userSearch, setUserSearch] = useState(loaderData?.filters?.search || '');
  const [completionFilter, setCompletionFilter] = useState(loaderData?.filters?.completedMax === 0 ? 'none_started' : loaderData?.filters?.completedMin === 21 ? '21_completed' : loaderData?.filters?.completedMin === 10 ? '10_plus' : loaderData?.filters?.completedMin === 5 ? '5_plus' : loaderData?.filters?.completedMin === 1 ? '1_plus' : '');
  const [page, setPage] = useState(loaderData?.pagination?.page || 1);
  const pageSize = 12;
  const totalUsers = loaderData?.summary?.total ?? loaderData?.totalUsers ?? 0;
  const certifiedCount = loaderData?.summary?.certified ?? validatedUsers.length;
  const inProgressCount = loaderData?.summary?.inProgress ?? nonValidatedUsers.length;

  const getInitials = (name = '') => {
    return name.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
  };

  const buildUsersQuery = (nextPage = 1) => {
    const params = new URLSearchParams();
    params.set('page', String(nextPage));
    params.set('limit', String(pageSize));
    if (userSearch.trim()) params.set('search', userSearch.trim());
    if (selectedBox !== 'none' && selectedBox !== 'all') params.set('scope', selectedBox);
    if (completionFilter === '1_plus') params.set('completedMin', '1');
    if (completionFilter === '5_plus') params.set('completedMin', '5');
    if (completionFilter === '10_plus') params.set('completedMin', '10');
    if (completionFilter === '21_completed') params.set('completedMin', '21');
    if (completionFilter === 'none_started') params.set('completedMax', '0');
    return params;
  };

  const goToUsersPage = (nextPage: number) => {
    setPage(nextPage);
    navigate(`/dashboard/certificates?${buildUsersQuery(nextPage).toString()}`);
  };

  const resetUsersFilters = () => {
    setUserSearch('');
    setCompletionFilter('');
    setSelectedBox('none');
    setPage(1);
    navigate('/dashboard/certificates?page=1&limit=12', { replace: true });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (page !== 1) setPage(1);
      navigate(`/dashboard/certificates?${buildUsersQuery(1).toString()}`, { replace: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [userSearch, selectedBox, completionFilter]);

  const pageUsers = usersList;
  const activeTotal = loaderData?.pagination?.total ?? pageUsers.length;

  const toggleValidate = async (id: string) => {
    setResults((prev) => prev.map(r => r._id === id ? { ...r, validated: !r.validated } : r));
    try {
      const res = await fetch(`/api/quiz-results/toggle-validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Failed to update");
      const updated: QuizResult = await res.json();
      setResults((prev) => prev.map(r => r._id === updated._id ? updated : r));
    } catch (e: any) {
      setResults((prev) => prev.map(r => r._id === id ? { ...r, validated: !r.validated } : r));
      setError(e.message || "Failed to update");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4 text-black">21 day challenge — Résultats par utilisateur</h1>

      {loading && <p>Chargement...</p>}
      {error && <p className="text-red-600">Erreur: {error}</p>}

      <div className="mb-6">
        <div className="flex items-stretch space-x-4">
          {/* Box 1 */}
          <div
            onClick={() => setSelectedBox(selectedBox === 'all' ? 'none' : 'all')}
            className={`flex-1 bg-gradient-to-b from-green-50 to-white rounded-xl shadow-sm border border-green-100 p-4 h-32 cursor-pointer flex flex-col justify-center transition-all ${selectedBox === 'all' ? 'ring-2 ring-green-500 scale-[1.02]' : 'hover:scale-[1.01]'}`}
          >
            <h3 className="text-lg font-semibold text-green-900">Tous les utilisateurs</h3>
            <p className="text-sm text-green-700">Base de données complète ({totalUsers})</p>
          </div>

          {/* Box 2 */}
          <div
            onClick={() => setSelectedBox(selectedBox === 'certified' ? 'none' : 'certified')}
            className={`flex-1 bg-gradient-to-b from-indigo-50 to-white rounded-xl shadow-sm border border-indigo-100 p-4 h-32 cursor-pointer flex flex-col justify-center transition-all ${selectedBox === 'certified' ? 'ring-2 ring-indigo-500 scale-[1.02]' : 'hover:scale-[1.01]'}`}
          >
            <h3 className="text-lg font-semibold text-indigo-900">Utilisateurs certifiés</h3>
            <p className="text-sm text-indigo-700">{certifiedCount}/{totalUsers} Utilisateurs (21/21 Défis)</p>
          </div>

          {/* Box 3 */}
          <div
            onClick={() => setSelectedBox(selectedBox === 'inProgress' ? 'none' : 'inProgress')}
            className={`flex-1 bg-gradient-to-b from-yellow-50 to-white rounded-xl shadow-sm border border-yellow-100 p-4 h-32 cursor-pointer flex flex-col justify-center transition-all ${selectedBox === 'inProgress' ? 'ring-2 ring-yellow-500 scale-[1.02]' : 'hover:scale-[1.01]'}`}
          >
            <h3 className="text-lg font-semibold text-yellow-900">En attente de certification</h3>
            <p className="text-sm text-yellow-700">{inProgressCount}/{totalUsers} Utilisateurs (Progression en cours)</p>
          </div>
        </div>
      </div>

      <div className="mb-6">
        {(selectedBox === 'all' || selectedBox === 'none') && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Tous les utilisateurs</h3>
                <p className="text-sm text-gray-500">Liste des utilisateurs enregistrés</p>
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="text"
                  placeholder="Rechercher par nom ou email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-md shadow-sm w-64"
                />
                <select value={completionFilter} onChange={(e) => setCompletionFilter(e.target.value)} className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm">
                  <option value="">Tous les progrès</option>
                  <option value="none_started">Aucun jour commencé</option>
                  <option value="1_plus">Au moins 1 jour</option>
                  <option value="5_plus">Au moins 5 jours</option>
                  <option value="10_plus">Au moins 10 jours</option>
                  <option value="21_completed">21 jours terminés</option>
                </select>
                <button type="button" onClick={resetUsersFilters} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50">Reset</button>
              </div>
            </div>

            {pageUsers.length === 0 ? (
              <div className="text-sm text-gray-600">Aucun utilisateur trouvé.</div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pageUsers.map((u: any) => (
                    <Link
                      to={`/dashboard/certificates/${u._id.toString()}`}
                      key={u._id.toString()}
                      className={`${getDiscCardClass(u.discColor)} rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md block`}
                    >
                      <div className="flex items-center">
                        {u.profilePhoto ? (
                          <img src={u.profilePhoto} alt={`${u.firstName} ${u.lastName}`} className="h-12 w-12 rounded-full object-cover mr-4" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center mr-4 text-gray-700 font-semibold">{(u.firstName?.[0] || '') + (u.lastName?.[0] || '')}</div>
                        )}
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 group-hover:text-indigo-600">{u.firstName} {u.lastName}</div>
                          <div className="text-sm text-gray-500">{u.email || '—'}</div>
                        </div>
                        <div className="text-sm text-gray-600 text-right">
                          <div className="font-semibold text-gray-800">{u.completedChallenges ?? 0}/21</div>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                        <Link
                          to={`/dashboard/user-reports/${u._id.toString()}#empowering-payment`}
                          className={`font-semibold hover:underline ${u.empoweringPaid ? 'text-green-700' : 'text-red-600'}`}
                          title="Gérer le paiement du challenge 21 jours"
                        >
                          Paiement 21 jours: {u.empoweringPaid ? 'PAYÉ' : 'NON PAYÉ'}
                        </Link>
                        <div>Join: {new Date(u.createdAt).toLocaleDateString()}</div>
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

        {selectedBox === 'certified' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Utilisateurs certifiés</h3>
                <p className="text-sm text-gray-500">Ont complété les 21 jours du challenge</p>
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="text"
                  placeholder="Rechercher par nom..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-md shadow-sm w-64"
                />
                <button type="button" onClick={resetUsersFilters} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50">Reset</button>
              </div>
            </div>

            {pageUsers.length === 0 ? (
              <div className="text-sm text-gray-600">Aucun utilisateur certifié.</div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pageUsers.map((u: any) => (
                    <Link
                      to={`/dashboard/certificates/${u._id.toString()}`}
                      key={u._id.toString()}
                      className={`${getDiscCardClass(u.discColor)} rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md block`}
                    >
                      <div className="flex items-center">
                        {u.profilePhoto ? (
                          <img src={u.profilePhoto} alt={`${u.firstName} ${u.lastName}`} className="h-12 w-12 rounded-full object-cover mr-4" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center mr-4 text-indigo-700 font-semibold">{getInitials(`${u.firstName} ${u.lastName}`)}</div>
                        )}
                        <div className="flex-1 text-left">
                          <div className="font-medium text-gray-900 group-hover:text-indigo-600">{u.firstName} {u.lastName}</div>
                          <div className="text-sm text-gray-500">{u.email || '—'}</div>
                        </div>
                        <div className="text-sm text-gray-600 text-right">
                          <div className="font-semibold text-gray-800">{u.completedChallenges}/21</div>
                          <div className="text-xs text-gray-500">défis</div>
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

        {selectedBox === 'inProgress' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">En attente de certification</h3>
                <p className="text-sm text-gray-500">N'ont pas encore terminé les 21 défis</p>
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="text"
                  placeholder="Rechercher par nom..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-md shadow-sm w-64"
                />
                <select value={completionFilter} onChange={(e) => setCompletionFilter(e.target.value)} className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm">
                  <option value="">Tous les progrès</option>
                  <option value="none_started">Aucun jour commencé</option>
                  <option value="1_plus">Au moins 1 jour</option>
                  <option value="5_plus">Au moins 5 jours</option>
                  <option value="10_plus">Au moins 10 jours</option>
                  <option value="21_completed">21 jours terminés</option>
                </select>
                <button type="button" onClick={resetUsersFilters} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50">Reset</button>
              </div>
            </div>

            {pageUsers.length === 0 ? (
              <div className="text-sm text-gray-600">Aucun utilisateur en attente.</div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pageUsers.map((u: any) => (
                    <Link
                      to={`/dashboard/certificates/${u._id.toString()}`}
                      key={u._id.toString()}
                      className={`${getDiscCardClass(u.discColor)} rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md block`}
                    >
                      <div className="flex items-center">
                        {u.profilePhoto ? (
                          <img src={u.profilePhoto} alt={`${u.firstName} ${u.lastName}`} className="h-12 w-12 rounded-full object-cover mr-4" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center mr-4 text-yellow-700 font-semibold">{getInitials(`${u.firstName} ${u.lastName}`)}</div>
                        )}
                        <div className="flex-1 text-left">
                          <div className="font-medium text-gray-900 group-hover:text-indigo-600">{u.firstName} {u.lastName}</div>
                          <div className="text-sm text-gray-500">{u.email || '—'}</div>
                        </div>
                        <div className="text-sm text-gray-600 text-right">
                          <div className="font-semibold text-gray-800">{u.completedChallenges}/21</div>
                          <div className="text-xs text-gray-500">défis</div>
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

      {results.length > 0 && (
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
                <tr key={r._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 border-b align-top">
                    <Link
                      to={`/dashboard/certificates/${r.userId.toString()}`}
                      className="flex items-center space-x-3 hover:opacity-80 transition-opacity"
                    >
                      {r.user?.profilePhoto ? (
                        <img src={r.user.profilePhoto} alt={r.userName} className="h-10 w-10 rounded-full object-cover border-2 border-gray-200" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-semibold">{getInitials(r.userName)}</div>
                      )}
                      <div>
                        <div className="font-medium text-gray-900 hover:text-indigo-600">{r.userName}</div>
                        <div className="text-sm text-gray-600">{r.user?.email || `id: ${r.userId}`}</div>
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 border-b align-top">{r.score}%</td>
                  <td className="px-4 py-3 border-b align-top">{r.validated ? 'Oui' : 'Non'}</td>
                  <td className="px-4 py-3 border-b align-top">{new Date(r.takenAt).toLocaleString()}</td>
                  <td className="px-4 py-3 border-b align-top">
                    <div className="flex items-center space-x-2">
                      <button onClick={() => toggleValidate(r._id)} className={`px-3 py-1 rounded ${r.validated ? 'bg-red-50 text-red-600' : 'bg-green-600 text-white'}`}>
                        {r.validated ? 'Annuler' : 'Valider'}
                      </button>
                      <button onClick={() => setExpanded(prev => ({ ...prev, [r._id]: !prev[r._id] }))} className="px-3 py-1 border rounded">Détails</button>
                    </div>
                    {expanded[r._id] && (
                      <div className="mt-2 p-3 bg-white border border-gray-100 rounded text-sm">
                        <ul className="space-y-1 text-gray-700">
                          <li><strong>Utilisateur:</strong> {r.userName}</li>
                          <li><strong>Quiz:</strong> {r.quizKey}</li>
                          <li><strong>Certificats envoyés:</strong> {r.user?.certificateSentCount ?? 0}</li>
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

export async function loader({ request }: any) {
  try {
    await connectDB();
    const requestUrl = new URL(request.url);
    const backendUrl = process.env.BACKEND_API_URL || 'https://api.juniorscv.com';
    const empoweringUsersUrl = new URL('/partner/empowering-users', backendUrl);
    for (const key of ['page', 'limit', 'search', 'scope', 'completedMin', 'completedMax']) {
      const value = requestUrl.searchParams.get(key);
      if (value) empoweringUsersUrl.searchParams.set(key, value);
    }
    if (!empoweringUsersUrl.searchParams.has('limit')) empoweringUsersUrl.searchParams.set('limit', '12');

    const [results, empoweringUsersResponse, personalityTests] = await Promise.all([
      QuizResultModel.find({ quizKey: 'empowring' })
        .sort({ takenAt: -1 })
        .select('_id quizKey score validated takenAt userId')
        .populate({ path: 'userId', select: '_id firstName lastName email profilePhoto certificateSentCount payment' })
        .lean(),
      fetch(empoweringUsersUrl).then(async (response) => {
        if (!response.ok) throw new Error(`Empowering users API returned ${response.status}`);
        return response.json();
      }),
      PersonalityTest.find({ completed: true }).select('userId dominantColor').lean(),
    ]);

    const discColorsByUserId = new Map(
      personalityTests.map((test) => [String(test.userId), test.dominantColor || null]),
    );
    const mapped = results.map((r: any) => {
      const u = r.userId;
      const uId = u?._id ? String(u._id) : (u ? String(u) : "");
      return {
        _id: String(r._id),
        quizKey: r.quizKey,
        score: r.score,
        validated: r.validated,
        takenAt: r.takenAt,
        userId: uId,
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

    const apiUsers = (empoweringUsersResponse.users || []).map((u: any) => ({
      ...u,
      discColor: discColorsByUserId.get(String(u._id)) || null,
    }));

    return {
      results: mapped,
      totalUsers: empoweringUsersResponse.summary?.total || 0,
      users: apiUsers,
      summary: empoweringUsersResponse.summary,
      pagination: empoweringUsersResponse.pagination,
      filters: empoweringUsersResponse.filters,
    };
  } catch (e) {
    console.warn('Failed to load certificates management data', e);
    return { results: [], totalUsers: 0, users: [], summary: { total: 0, certified: 0, inProgress: 0 }, pagination: { page: 1, limit: 12, total: 0, totalPages: 0 }, filters: {} };
  }
}
