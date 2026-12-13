// The page Whop's embedded checkout returns to. Display only: the payment.succeeded webhook turns the agent on.
import { fontCss } from "./ui.js";

export const returnHtml = /* html */ `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>PickMe · Payment</title>
<style>${fontCss}
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #D93B24; color: #fff; font-family: "Inter Tight", system-ui, sans-serif; text-align: center; padding: 24px; box-sizing: border-box; }
  h1 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: clamp(56px, 12vw, 120px); line-height: .9; margin: 0 0 16px; }
  p { font-size: 18px; margin: 0 0 28px; }
  a { display: inline-block; background: #0B0B0C; color: #fff; text-decoration: none; font-weight: 700; padding: 14px 24px; border-radius: 999px; }
</style></head>
<body><main>
  <h1 id="h">One sec.</h1>
  <p id="p">Checking your payment with Whop.</p>
  <a href="/dashboard">Back to your dashboard</a>
</main>
<script>
  const s = new URLSearchParams(location.search).get("status");
  const [h, p] = s === "succeeded" ? ["You're in.", "Paid. Your agent turns on in a few seconds."]
    : s === "failed" || s === "canceled" ? ["Not charged.", "The payment didn't go through. Try again from your dashboard."]
    : ["Almost there.", "Whop is still processing. Your agent turns on as soon as it clears."];
  document.getElementById("h").textContent = h; document.getElementById("p").textContent = p;
</script>
</body></html>`;
