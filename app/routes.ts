import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("api/certificate-payment", "routes/api/certificate-payment.ts"),
  route("api/empowering-payment", "routes/api/empowering-payment.ts"),
  route("api/quiz-results", "routes/api/quiz-results.ts"),
  route("api/quiz-results/toggle-validate", "routes/api/quiz-results.toggle-validate.ts"),
  layout("components/DashboardLayout.tsx", [
    route("dashboard", "routes/dashboard.tsx"),
    route("dashboard/users", "routes/dashboard.users.tsx"),
    route("dashboard/users/:id", "routes/dashboard.users.$id.tsx"),
    route("dashboard/user-reports", "routes/dashboard.user-reports.tsx"),
    route("dashboard/user-reports/:id", "routes/dashboard.user-reports.$id.tsx"),
    route("dashboard/admins", "routes/dashboard.admins.tsx"),
    route("dashboard/challenges", "routes/dashboard.challenges.tsx"),
    route("dashboard/quizzes", "routes/dashboard.quizzes.tsx"),
    route("dashboard/quizzes/management", "routes/dashboard.quizzes.management.tsx"),
    route("dashboard/quizzes/management/:moduleId", "routes/dashboard.quizzes.management.$moduleId.tsx"),
    route("dashboard/quizzes/:id", "routes/dashboard.quizzes.$id.tsx"),
    route("dashboard/certificates", "routes/dashboard.certificates.tsx"),
    route("dashboard/certificates/:id", "routes/dashboard.certificates.id.tsx"),
    route("dashboard/certificates/:id/challenge/:day", "routes/dashboard.certificates.challenge.id.tsx"),
    route("dashboard/job-offers", "routes/dashboard.job-offers.tsx"),
    route("dashboard/analytics", "routes/dashboard.analytics.tsx"),
  ]),
] satisfies RouteConfig;
