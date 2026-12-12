// Runs every 15 minutes on Netlify: sends day-of reminders and next-day rating questions.
// It just calls the app's /internal/followups route, so all the logic stays in src/followups.ts.
export default async () => {
  const base = process.env.URL ?? "https://pickme-bilt.netlify.app";
  const res = await fetch(`${base}/internal/followups`, { method: "POST", headers: { "x-dashboard-key": process.env.DASHBOARD_KEY ?? "" } });
  console.log("[followups]", res.status, await res.text());
};

export const config = { schedule: "*/15 * * * *" };
