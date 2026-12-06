import dgram from "node:dgram";

const socket = dgram.createSocket({
  type: "udp4",
  reuseAddr: true,
});

const WIFI_IP = "192.168.100.160";
const MULTICAST_IP = "224.0.0.251";
const PORT = 5353;

socket.on("error", (err) => {
  console.error("[TEST] Socket error:", err);
});

socket.bind(PORT, "0.0.0.0", () => {
  console.log("[TEST] Bound to UDP 5353");

  try {
    socket.setMulticastInterface(WIFI_IP);
    socket.setMulticastTTL(255);

    console.log("[TEST] Multicast interface:", WIFI_IP);
  } catch (err) {
    console.error("[TEST] Interface error:", err);
    socket.close();
    return;
  }

  const message = Buffer.from("SNAPHARBOR_TEST_20261125");

  socket.send(message, PORT, MULTICAST_IP, (err) => {
    if (err) {
      console.error("[TEST] Send error:", err);
    } else {
      console.log("[TEST] Send callback successful");
    }

    socket.close();
  });
});
