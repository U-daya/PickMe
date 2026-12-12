import { login } from "../src/bilt/auth.js";

login()
  .then(() => { console.log("Saved Bilt tokens to tokens/bilt.json"); process.exit(0); })
  .catch((e) => { console.error(e.message); process.exit(1); });
