import path from "node:path";

function safeFilename(raw) {
  if (!raw) return `shot_${Date.now()}.png`;
  const base = path.basename(raw).replace(/[^\w.\-]/g, "_");
  return base || `shot_${Date.now()}.png`;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

export { safeFilename, sendJson };
