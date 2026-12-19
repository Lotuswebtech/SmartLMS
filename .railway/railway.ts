import { defineRailway, postgres, project, service } from "railway/iac";

export default defineRailway(() => {
  const db = postgres("Postgres");

  const web = service("web", {
    build: "npm ci && npx prisma generate && npm run build",
    start: "npm run start",
    preDeploy: "npx prisma migrate deploy",
    healthcheck: "/api/health",
    healthcheckTimeout: 120,
  });

  return project("SmartLMS", {
    variables: { managed: false },
    resources: [web, db],
  });
});
