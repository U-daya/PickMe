import fs from "node:fs";
import { listTools, closeBilt } from "../src/bilt/client.js";

const { tools } = await listTools();
let md = `# Bilt Member MCP tools\n\nFetched ${new Date().toISOString()}. ${tools.length} tools.\n\n`;
for (const t of tools) {
  md += `## ${t.name}\n\n${t.description ?? ""}\n\n\`\`\`json\n${JSON.stringify(t.inputSchema, null, 2)}\n\`\`\`\n\n`;
}
fs.writeFileSync("docs/bilt-tools.md", md);
console.log(`Saved ${tools.length} tools to docs/bilt-tools.md`);
console.log(tools.map((t) => "- " + t.name).join("\n"));
await closeBilt();
