import Bonjour from "bonjour-service";

const WIFI_IP = "192.168.100.160";

const bonjour = new Bonjour(
  {
    interface: WIFI_IP,
  },
  (err) => {
    console.error("[Bonjour] Constructor error:", err);
  }
);

console.log("[TEST] Starting Bonjour on:", WIFI_IP);

const service = bonjour.publish({
  name: "SnapHarbor-Test",
  type: "snapharbor",
  protocol: "tcp",
  port: 8000,
  disableIPv6: true,
  probe: false,
});

service.on("up", () => {
  console.log("[TEST] SERVICE UP");
  console.log("[TEST] FQDN:", service.fqdn);
  console.log("[TEST] Published:", service.published);
});

service.on("error", (err) => {
  console.error("[TEST] SERVICE ERROR:", err);
});

process.on("SIGINT", () => {
  console.log("[TEST] Stopping...");

  service.stop(() => {
    bonjour.destroy();
    process.exit(0);
  });
});
