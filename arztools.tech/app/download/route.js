import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET() {
  const script = await readFile(path.resolve(process.cwd(), "../moonloader/ZenoTools.lua"));
  return new Response(script, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": 'attachment; filename="ZenoTools.lua"'
    }
  });
}
