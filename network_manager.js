import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import CONFIG from "./config.js";
import { isAuthorized } from "./auth/auth_beta.js";
import { safeFilename, sendJson } from "./utils/data.js";
import { startDiscovery, stopDiscovery } from "./network/discovery.js";
import logger from "./logger/logger.js";

if (!fs.existsSync(CONFIG.UPLOAD_DIR)) {
  fs.mkdirSync(CONFIG.UPLOAD_DIR, { recursive: true });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/") {
    return sendJson(res, 200, {
      status: "ok",
      service: "screenshot-relay",
      time: new Date().toISOString(),
    });
  }

  if (req.method === "POST" && url.pathname === "/upload") {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: "unauthorized" });
    }

    const declaredLen = Number(req.headers["content-length"] || 0);
    if (declaredLen > CONFIG.MAX_FILE_BYTES) {
      return sendJson(res, 413, { error: "file too large" });
    }

    const filename = safeFilename(req.headers["x-filename"]);
    const target = path.join(CONFIG.UPLOAD_DIR, filename);

    const writeStream = fs.createWriteStream(target);
    let received = 0;
    let aborted = false;

    req.on("data", (chunk) => {
      received += chunk.length;
      if (received > CONFIG.MAX_FILE_BYTES) {
        aborted = true;
        writeStream.destroy();
        fs.unlink(target, () => {});
        sendJson(res, 413, { error: "file too large" });
        logger.fatal("file too large");
        req.destroy();
      }
    });

    req.on("aborted", () => {
      if (aborted) return;
      aborted = true;
      writeStream.destroy();
      logger.info("request aborted");
      fs.unlink(target, () => {});
    });

    req.pipe(writeStream);

    writeStream.on("finish", () => {
      if (aborted) return;
      sendJson(res, 201, { status: "saved", filename, size: received });
    });

    writeStream.on("error", (err) => {
      if (!res.headersSent) sendJson(res, 500, { error: "write failed" });
    });

    return;
  }
  sendJson(res, 404, { error: "not found" });
});

server.listen(CONFIG.PORT, CONFIG.HOST, () => {
  logger.info(`Server is listening http://${CONFIG.HOST}:${CONFIG.PORT}`);

  startDiscovery(CONFIG.PORT);
});

function shutdown() {
  logger.info("\nShutting down...");

  stopDiscovery();

  server.close(() => {
    logger.info("HTTP server closed");
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

process.on("SIGINT", () => {
  server.close(() => process.exit(0));
});
