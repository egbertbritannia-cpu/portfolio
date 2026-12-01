import { createApp } from "./app.js";

function parsePort(rawPort: string | undefined): number {
  if (rawPort === undefined || rawPort.trim() === "") {
    return 4000;
  }
  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
    throw new Error(`Invalid PORT environment variable: "${rawPort}"`);
  }
  return parsed;
}

const port = parsePort(process.env.PORT);
const app = createApp();

app.listen(port, () => {
  console.log(`Ghost Project backend listening on http://localhost:${port}`);
});