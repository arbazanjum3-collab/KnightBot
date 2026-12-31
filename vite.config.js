import tailwind from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
export default {
  plugins: [tailwind()],
  define: { policyData: JSON.stringify(readFileSync("public/policy.bin").toString("base64")) },
};
