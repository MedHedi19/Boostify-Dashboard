import { useMemo, useState } from "react";
import { Link, useLoaderData } from "react-router";
import mongoose from "mongoose";
import connectDB from "../lib/db.server";
import User from "../models/User.server";
import UserProgress from "../models/UserProgress.server";
import PersonalityTest from "../models/PersonalityTest.server";
import { discProfilesFr } from "../data/discProfiles";
// import type { Route } from "./+types/dashboard.quizzes.$id"; // Temporarily disabled if typegen is slow

const DISC_DETAILS: Record<string, { title: string; description: string; strengths: string[]; efforts: string[]; recommendations: string[] }> = {
    R: { title: "Leader / Compétiteur", description: "Orienté vers l'action, les résultats et les défis. Aime prendre des décisions rapides et diriger.", strengths: ["Prise de décision rapide", "Leadership naturel", "Résolution de problèmes complexes"], efforts: ["Patience avec les autres", "Écoute active"], recommendations: ["Développer l'empathie", "Déléguer davantage", "Accepter le rythme des autres"] },
    J: { title: "Communicant / Inspirateur", description: "Enthousiaste, créatif et orienté vers les relations humaines. Aime inspirer et convaincre.", strengths: ["Excellente communication", "Créativité & Innovation", "Capacité à motiver les équipes"], efforts: ["Suivi des détails", "Organisation du temps"], recommendations: ["Structurer les idées", "Finaliser les projets commencés", "Canaliser l'énergie"] },
    V: { title: "Collaborateur / Médiateur", description: "Calme, loyal et à l'écoute. Valorise l'harmonie, la stabilité et le travail d'équipe.", strengths: ["Écoute active & Empathie", "Esprit d'équipe fort", "Gestion des conflits / Médiation"], efforts: ["Affirmation de soi", "Gestion du changement"], recommendations: ["Exprimer ses besoins clairement", "Sortir de sa zone de confort", "Dire non quand c'est nécessaire"] },
    B: { title: "Analyste / Perfectionniste", description: "Rigoureux, méthodique et attentif aux détails. Recherche la précision et la qualité.", strengths: ["Analyse approfondie", "Rigueur & Précision", "Organisation méthodique"], efforts: ["Gestion du stress", "Prise de risque"], recommendations: ["Lâcher prise sur la perfection", "Communiquer de manière plus directe", "Accepter l'incertitude"] },
};

function getDiscKey(color?: string | null): 'R' | 'J' | 'V' | 'B' | null {
    const normalized = String(color || '').toUpperCase();
    if (normalized === 'R') return 'R';
    if (normalized === 'J' || normalized === 'Y') return 'J';
    if (normalized === 'V' || normalized === 'G') return 'V';
    if (normalized === 'B') return 'B';
    return null;
}

export async function loader({ params }: any) {
    await connectDB();

    const userId = params.id;
    if (!userId || userId === "[object Object]") {
        throw new Response("Invalid User ID", { status: 400 });
    }

    let user;
    try {
        user = await User.findById(userId).lean();
    } catch (e) {
        throw new Response("Invalid User ID format", { status: 400 });
    }

    if (!user) {
        throw new Response("User not found", { status: 404 });
    }

    const [userProgress, personalityTest, quizModules] = await Promise.all([
        UserProgress.findOne({ userId }).lean(),
        PersonalityTest.findOne({ userId }).sort({ completed: -1, completedAt: -1, updatedAt: -1, _id: -1 }).lean(),
        mongoose.connection
            .collection("quizmodules")
            .find(
                { isActive: true },
                {
                    projection: {
                        _id: 1,
                        slug: 1,
                        name: 1,
                        order: 1,
                        "questions._id": 1,
                        "questions.order": 1,
                        "questions.question": 1,
                    },
                }
            )
            .toArray(),
    ]);

    return {
        user: JSON.parse(JSON.stringify(user)),
        userProgress: userProgress ? JSON.parse(JSON.stringify(userProgress)) : null,
        personalityTest: personalityTest ? JSON.parse(JSON.stringify(personalityTest)) : null,
        quizModules: JSON.parse(JSON.stringify(quizModules || [])),
    };
}

export default function UserQuizDetail() {
    const { user, userProgress, personalityTest, quizModules } = useLoaderData<typeof loader>();
    const [expandedModule, setExpandedModule] = useState<number | null>(null);
    const [activeSection, setActiveSection] = useState<'coaching' | 'disc'>('coaching');

    const quizProgressEntries = Array.isArray(userProgress?.quizProgress) ? userProgress.quizProgress : [];
    const completedCount = quizProgressEntries.filter((entry: any) => entry.completed).length;
    // 7P coaching always has 7 modules; empty progress used to show 0/0
    const totalQuizzes = Math.max(quizProgressEntries.length, 7);
    const globalScore = quizProgressEntries.length > 0
        ? Math.round(
            quizProgressEntries.reduce((acc: number, curr: any) => {
                const p = curr.percentage ?? (curr.totalQuestions > 0 ? (curr.score / curr.totalQuestions) * 100 : 0);
                return acc + p;
            }, 0) / quizProgressEntries.length
        )
        : 0;
    const completionPercentage = Math.round((completedCount / totalQuizzes) * 100);

    const completedModuleScores = useMemo(() => (
        quizProgressEntries
            .filter((entry: any) => entry.completed)
            .map((entry: any) => ({
                name: entry.quizName || 'Module de coaching',
                score: Math.round(entry.percentage ?? (entry.totalQuestions > 0 ? (entry.score / entry.totalQuestions) * 100 : 0)),
            }))
            .sort((a: any, b: any) => b.score - a.score)
    ), [quizProgressEntries]);

    const strongestModule = completedModuleScores[0] || null;
    const weakestModule = completedModuleScores[completedModuleScores.length - 1] || null;
    const discKey = getDiscKey(personalityTest?.dominantColor);
    const discDetails = discKey ? DISC_DETAILS[discKey] : null;

    const quizModulesById = useMemo(() => {
        const map = new Map<string, any>();
        (quizModules || []).forEach((quizModule: any) => {
            map.set(String(quizModule._id), quizModule);
        });
        return map;
    }, [quizModules]);

    const getLocalizedQuestionText = (value: any): string | null => {
        if (!value) {
            return null;
        }

        if (typeof value === "string") {
            const normalized = value.trim();
            return normalized.length > 0 ? normalized : null;
        }

        if (typeof value !== "object") {
            return null;
        }

        const localized = [value.fr, value.en, value.ar].find(
            (entry) => typeof entry === "string" && entry.trim().length > 0
        );

        return typeof localized === "string" ? localized : null;
    };

    const findQuizModuleForProgress = (quizProgressEntry: any) => {
        if (!quizProgressEntry) {
            return null;
        }

        if (quizProgressEntry.moduleId) {
            const byId = quizModulesById.get(String(quizProgressEntry.moduleId));
            if (byId) {
                return byId;
            }
        }

        if (quizProgressEntry.moduleSlug) {
            const bySlug = (quizModules || []).find(
                (quizModule: any) => quizModule.slug === quizProgressEntry.moduleSlug
            );
            if (bySlug) {
                return bySlug;
            }
        }

        if (quizProgressEntry.quizName) {
            return (quizModules || []).find(
                (quizModule: any) => quizModule.name === quizProgressEntry.quizName
            ) || null;
        }

        return null;
    };

    const findQuestionTextFromQuizModule = (quizProgressEntry: any, answer: any): string | null => {
        const quizModule = findQuizModuleForProgress(quizProgressEntry);
        if (!quizModule || !Array.isArray(quizModule.questions)) {
            return null;
        }

        let questionId = answer?.questionId;

        if (!questionId && Number.isInteger(answer?.questionIndex)) {
            questionId = quizProgressEntry?.selectedQuestionIds?.[answer.questionIndex];
        }

        if (questionId) {
            const questionById = quizModule.questions.find(
                (question: any) => String(question._id) === String(questionId)
            );
            const questionByIdText = getLocalizedQuestionText(questionById?.question);
            if (questionByIdText) {
                return questionByIdText;
            }
        }

        if (Number.isInteger(answer?.questionIndex) && Array.isArray(quizProgressEntry?.selectedQuestions)) {
            const legacyOrder = quizProgressEntry.selectedQuestions[answer.questionIndex];
            const questionByLegacyOrder = quizModule.questions.find(
                (question: any) => Number(question.order) === Number(legacyOrder)
            );
            const questionByLegacyOrderText = getLocalizedQuestionText(questionByLegacyOrder?.question);
            if (questionByLegacyOrderText) {
                return questionByLegacyOrderText;
            }
        }

        return null;
    };

    const resolveQuestionText = (quizProgressEntry: any, answer: any): string => {
        const answerSnapshotText = getLocalizedQuestionText(answer?.questionSnapshot?.question);
        if (answerSnapshotText) {
            return answerSnapshotText;
        }

        const progressSnapshotText = getLocalizedQuestionText(
            quizProgressEntry?.selectedQuestionSnapshots?.[answer?.questionIndex]?.question
        );
        if (progressSnapshotText) {
            return progressSnapshotText;
        }

        const moduleQuestionText = findQuestionTextFromQuizModule(quizProgressEntry, answer);
        if (moduleQuestionText) {
            return moduleQuestionText;
        }

        if (Number.isInteger(answer?.questionIndex)) {
            return `Question ${answer.questionIndex + 1} (snapshot missing)`;
        }

        return "Question (snapshot missing)";
    };

    return (
        <div className="p-6 max-w-7xl mx-auto bg-gray-50 min-h-screen">
            {/* Header / Breadcrumbs */}
            <div className="flex items-center space-x-2 text-sm text-gray-500 mb-6">
                <Link to="/dashboard/quizzes" className="hover:text-blue-600 transition-colors">Gestion des Quiz</Link>
                <span>/</span>
                <span className="text-gray-900 font-medium font-inter">Détails de progression</span>
            </div>

            {/* Profile Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8 flex flex-col md:flex-row items-center md:items-start md:space-x-8">
                <div className="relative group mb-4 md:mb-0">
                    {user.profilePhoto ? (
                        <img
                            src={user.profilePhoto}
                            alt={`${user.firstName} ${user.lastName}`}
                            className="h-32 w-32 rounded-full object-cover border-4 border-white shadow-xl group-hover:scale-105 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                        />
                    ) : (
                        <div className="h-32 w-32 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-4xl font-bold border-4 border-white shadow-xl">
                            {(user.firstName?.[0] || '') + (user.lastName?.[0] || '')}
                        </div>
                    )}
                    <div className="absolute -bottom-2 -right-2 bg-green-500 border-2 border-white p-2 rounded-full shadow-lg">
                        <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                    </div>
                </div>

                <div className="flex-1 text-center md:text-left">
                    <h1 className="text-3xl font-bold text-gray-900 mb-1 font-inter">{user.firstName} {user.lastName}</h1>
                    <p className="text-gray-500 mb-4 font-inter">{user.email}</p>

                    <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                        <Link
                            to={`/dashboard/user-reports/${user._id}#certificate-payment`}
                            className={`px-4 py-1.5 rounded-full text-sm font-semibold border font-inter transition-colors hover:underline ${user.certificatePaid ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}
                            title="Manage certificate payment"
                        >
                            Certificate: {user.certificatePaid ? 'Paid' : 'Not Paid'}
                        </Link>
                        <span className="px-4 py-1.5 bg-green-50 text-green-700 rounded-full text-sm font-semibold border border-green-100 font-inter">
                            {completedCount}/{totalQuizzes || 0} Quiz complétés
                        </span>
                    </div>
                </div>
            </div>

            <div className="mb-8 flex flex-wrap gap-3 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
                <button
                    type="button"
                    onClick={() => setActiveSection('coaching')}
                    className={`rounded-xl px-5 py-3 text-sm font-bold transition-colors ${activeSection === 'coaching' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-blue-50 hover:text-blue-700'}`}
                >
                    📋 7P Coaching
                </button>
                <button
                    type="button"
                    onClick={() => setActiveSection('disc')}
                    className={`rounded-xl px-5 py-3 text-sm font-bold transition-colors ${activeSection === 'disc' ? 'bg-violet-600 text-white shadow-sm' : 'text-gray-600 hover:bg-violet-50 hover:text-violet-700'}`}
                >
                    🎭 DISC Profile
                </button>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Progress Summary */}
                {activeSection === 'coaching' && <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h2 className="text-lg font-bold text-gray-900 mb-6 font-inter">Résumé de Progression</h2>

                        <div className="space-y-6">
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm font-medium text-gray-600 font-inter">Progression Globale</span>
                                    <span className="text-sm font-bold text-blue-600 font-inter">{completionPercentage}%</span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-3">
                                    <div
                                        className="bg-gradient-to-r from-blue-500 to-indigo-600 h-3 rounded-full transition-all duration-1000"
                                        style={{ width: `${completionPercentage}%` }}
                                    ></div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 flex justify-between items-center">
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1 font-inter">Score Global</p>
                                        <p className="text-xl font-black text-blue-600 font-inter">{globalScore}%</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] text-gray-400 uppercase font-bold font-inter">Moyenne sur {totalQuizzes || 0} modules</p>
                                    </div>
                                </div>
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                    <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1 font-inter">Dernière activité</p>
                                    <p className="text-sm font-semibold text-gray-900 font-inter">
                                        {userProgress?.updatedAt ? new Date(userProgress.updatedAt).toLocaleDateString() : 'Aucune'}
                                    </p>
                                </div>
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                    <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1 font-inter">Quiz actuel</p>
                                    <p className="text-sm font-semibold text-gray-900 font-inter font-inter">Module {userProgress?.currentQuizIndex + 1 || 0}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                        <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
                            <p className="text-xs font-bold uppercase tracking-wider text-green-700">Point fort</p>
                            {strongestModule ? (
                                <>
                                    <p className="mt-2 font-bold text-green-900">{strongestModule.name}</p>
                                    <p className="mt-1 text-sm font-semibold text-green-700">Score : {strongestModule.score}%</p>
                                </>
                            ) : (
                                <p className="mt-2 text-sm italic text-green-800">Aucun module terminé</p>
                            )}
                        </div>
                        <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
                            <p className="text-xs font-bold uppercase tracking-wider text-red-700">Point faible</p>
                            {weakestModule ? (
                                <>
                                    <p className="mt-2 font-bold text-red-900">{weakestModule.name}</p>
                                    <p className="mt-1 text-sm font-semibold text-red-700">Score : {weakestModule.score}%</p>
                                </>
                            ) : (
                                <p className="mt-2 text-sm italic text-red-800">Aucun module terminé</p>
                            )}
                        </div>
                    </div>
                </div>}

                {/* Right Column: Quiz List */}
                <div className={`${activeSection === 'disc' ? 'lg:col-span-3' : 'lg:col-span-2'} space-y-4`}>
                    {activeSection === 'coaching' && <>
                    <h2 className="text-xl font-bold text-gray-900 mb-4 px-2 font-inter">Modules de Coaching</h2>

                    {(!userProgress || !userProgress.quizProgress || userProgress.quizProgress.length === 0) ? (
                        <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400 text-2xl">📋</div>
                            <h3 className="text-gray-900 font-bold text-lg mb-1 font-inter">Aucune donnée de progression</h3>
                            <p className="text-gray-500 font-inter">L'utilisateur n'a pas encore commencé le programme de coaching.</p>
                        </div>
                    ) : (
                        userProgress.quizProgress.map((qp: any, idx: number) => (
                            <div key={idx} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:border-blue-200 transition-colors">
                                <div className="p-5 flex items-center justify-between">
                                    <div className="flex items-center space-x-4">
                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${qp.completed ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                                            {qp.completed ? '✓' : idx + 1}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 font-inter">{qp.quizName}</h3>
                                            <p className="text-xs text-gray-500 font-medium font-inter">
                                                {qp.completed ? `Terminé le ${new Date(qp.completedAt).toLocaleDateString()}` : 'En attente'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-right">
                                        {(() => {
                                            const displayScore = qp.percentage ?? (qp.totalQuestions > 0 ? Math.round((qp.score / qp.totalQuestions) * 100) : 0);
                                            return (
                                                <>
                                                    <div className={`text-lg font-black font-inter ${displayScore >= 70 ? 'text-green-600' : displayScore >= 40 ? 'text-yellow-600' : 'text-red-500'}`}>
                                                        {qp.completed ? `${displayScore}%` : '—'}
                                                    </div>
                                                    <p className="text-[10px] text-gray-400 uppercase font-extrabold tracking-tight font-inter">Score final</p>
                                                </>
                                            );
                                        })()}
                                    </div>
                                </div>

                                {qp.completed && qp.answers && qp.answers.length > 0 && (
                                    <div className="bg-gray-50 border-t border-gray-100 p-4">
                                        <button
                                            onClick={() => setExpandedModule(expandedModule === idx ? null : idx)}
                                            className="text-xs font-bold text-blue-600 cursor-pointer hover:underline flex items-center font-inter"
                                        >
                                            <span className={`mr-1 transition-transform ${expandedModule === idx ? 'rotate-180' : ''}`}>▼</span>
                                            VOIR LES RÉPONSES DÉTAILLÉES
                                        </button>

                                        {expandedModule === idx && (
                                            <div className="mt-4 space-y-3">
                                                {qp.answers.map((ans: any, aIdx: number) => {
                                                    const hasAnswer =
                                                        typeof ans?.selectedAnswer === "string" &&
                                                        ans.selectedAnswer.trim() !== "" &&
                                                        ans.selectedAnswer !== "N/A";

                                                    const questionText = resolveQuestionText(qp, ans);

                                                    return (
                                                        <div key={aIdx} className="flex items-start space-x-3 text-sm p-3 bg-white rounded-lg border border-gray-100">
                                                            <div className={`mt-1 h-5 w-5 flex-shrink-0 rounded-full flex items-center justify-center text-[10px] text-white ${ans.isCorrect ? 'bg-green-500' : 'bg-red-500'}`}>
                                                                {ans.isCorrect ? '✓' : '✗'}
                                                            </div>
                                                            <div>
                                                                <p className="text-gray-900 font-semibold mb-1 font-inter">{questionText}</p>
                                                                {hasAnswer ? (
                                                                    <p className="text-gray-600 font-inter text-xs">Réponse choisie: <span className="font-bold font-inter">{ans.selectedAnswer}</span></p>
                                                                ) : (
                                                                    <p className="text-red-500 font-medium italic font-inter text-xs">Time expired (no answer)</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                    </>}

                    {activeSection === 'disc' && discDetails && personalityTest?.completed && (
                        <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
                            <div className="border-b border-gray-100 pb-4">
                                <h2 className="text-xl font-bold text-gray-900">Profil DISC &amp; recommandations</h2>
                                <p className="mt-1 text-sm text-gray-500">{discDetails.title}</p>
                            </div>

                            <div>
                                <h3 className="mb-2 text-xs font-semibold uppercase text-gray-500">Overview</h3>
                                <p className="text-sm text-gray-700">{discDetails.description}</p>
                            </div>

                            <div>
                                <h3 className="mb-2 text-xs font-semibold uppercase text-gray-500">Main Traits (Traits principaux)</h3>
                                <div className="flex flex-wrap gap-2">
                                    {discProfilesFr[discKey!].traits.map((trait: string) => (
                                        <span key={trait} className="rounded-lg border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700">✦ {trait}</span>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 border-t border-gray-100 pt-4 md:grid-cols-2">
                                <div>
                                    <h3 className="mb-2 flex items-center gap-1 text-xs font-semibold uppercase text-green-700">💪 Strengths (Points forts)</h3>
                                    <div className="space-y-1.5">
                                        {discDetails.strengths.map((item) => <div key={item} className="rounded-lg border border-green-100 bg-green-50/70 p-2 text-xs text-gray-700">✓ {item}</div>)}
                                    </div>
                                </div>
                                <div>
                                    <h3 className="mb-2 flex items-center gap-1 text-xs font-semibold uppercase text-amber-700">🎯 Effort Points (Axes d'amélioration)</h3>
                                    <div className="space-y-1.5">
                                        {discDetails.efforts.map((item) => <div key={item} className="rounded-lg border border-amber-100 bg-amber-50/70 p-2 text-xs text-gray-700">▲ {item}</div>)}
                                    </div>
                                </div>
                            </div>

                            <div className="border-t border-gray-100 pt-4">
                                <h3 className="mb-2 flex items-center gap-1 text-xs font-semibold uppercase text-blue-700">🚀 Actionable Recommendations</h3>
                                <div className="flex flex-wrap gap-2">
                                    {discDetails.recommendations.map((item) => <span key={item} className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">💡 {item}</span>)}
                                </div>
                            </div>
                        </div>
                    )}
                    {activeSection === 'disc' && !discDetails && (
                        <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-12 text-center">
                            <h2 className="text-lg font-bold text-gray-900">DISC non complété</h2>
                            <p className="mt-1 text-sm text-gray-500">Cet utilisateur n'a pas encore terminé son test DISC.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
