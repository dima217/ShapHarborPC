import Bonjour from "bonjour-service";
import os from "node:os";
import logger from "../logger/logger.js";

let bonjour = null;
let publishedService = null;

function getMdnsIPv4() {
  const interfaces = os.networkInterfaces();

  const wifiInterfaces = Object.entries(interfaces).filter(([name]) =>
    /wi-?fi|wlan|wireless|беспровод/i.test(name)
  );

  const candidates = wifiInterfaces.flatMap(([name, addresses]) =>
    (addresses ?? [])
      .filter(
        (address) =>
          (address.family === "IPv4" || address.family === 4) &&
          !address.internal
      )
      .map((address) => ({
        name,
        address: address.address,
      }))
  );

  if (candidates.length === 0) {
    throw new Error("[Bonjour] Active Wi-Fi IPv4 interface not found");
  }

  if (candidates.length > 1) {
    throw new Error(
      `[Bonjour] Multiple Wi-Fi IPv4 addresses found: ${candidates
        .map((item) => `${item.name}: ${item.address}`)
        .join(", ")}`
    );
  }

  const selected = candidates[0];

  logger.info("[Bonjour] Selected network interface:");
  logger.info(`  Interface: ${selected.name}`);
  logger.info(`  IPv4: ${selected.address}`);

  return selected.address;
}

export function startDiscovery(port) {
  logger.info(`[Bonjour] Starting publication, PID: ${process.pid}`);
  logger.info(`[Bonjour] Target port: ${port}`);

  if (publishedService) {
    logger.warn("[Bonjour] Service is already published");
    return;
  }

  try {
    const mdnsInterface = getMdnsIPv4();

    bonjour = new Bonjour(
      {
        interface: mdnsInterface,
      },
      (err) => {
        logger.error("[Bonjour] mDNS initialization error:", err);
      }
    );

    const service = bonjour.publish({
      name: `SnapHarbor-${os.hostname()}`,
      type: "snapharbor",
      protocol: "tcp",
      port,

      disableIPv6: true,
      probe: false,
    });

    publishedService = service;

    service.on("up", () => {
      logger.info("[Bonjour] Service published successfully");
      logger.info(`  Name: ${service.name}`);
      logger.info(`  Type: ${service.type}`);
      logger.info(`  Port: ${service.port}`);
      logger.info(`  FQDN: ${service.fqdn}`);
      logger.info(`  Host: ${service.host}`);
      logger.info(`  Interface: ${mdnsInterface}`);
      logger.info(`  Published: ${service.published}`);
    });

    service.on("error", (err) => {
      logger.error("[Bonjour] Publishing error:", err);
    });
  } catch (err) {
    logger.error("[Bonjour] Publishing initialization error:", err);

    bonjour?.destroy();

    bonjour = null;
    publishedService = null;
  }
}

export function stopDiscovery() {
  if (!publishedService || !bonjour) return;

  const service = publishedService;
  const instance = bonjour;

  publishedService = null;
  bonjour = null;

  service.stop(() => {
    logger.info("[Bonjour] Service unpublished");
    instance.destroy();
  });
}
