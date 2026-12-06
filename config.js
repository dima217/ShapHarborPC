import fs from "node:fs";
import path from "node:path";

const uploadDir = path.join("C:", "screenshots");

fs.mkdirSync(uploadDir, { recursive: true });

export default {
  PORT: 8000,
  HOST: "0.0.0.0",
  UPLOAD_DIR: uploadDir,
  AUTH_TOKEN: "YHE8yfiJHYto5Ff0P4V54Gfnok3iblUokq4KoOeuR7V9AkbPN4",
  MAX_FILE_BYTES: 20 * 1024 * 1024,
};
