import { mapBase } from "./atlas/sheets.js";
// Small local view of the actual tile cache, centred on the walker.
export function monitor(streamer, pose, refresh) {
  const c = document.getElementById("tiles"),
    g = c.getContext("2d");
  const { count, received, evicted } = streamer.stats;
  document.getElementById("liveCount").textContent = count + " active  ·  " + evicted + " freed";
  c.title = received + " tile files downloaded";
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#132832";
  g.fillRect(0, 0, c.width, c.height);
  mapBase(g, pose, refresh);
  g.translate(pose.x, -pose.y);
  g.rotate(-pose.yaw);
  g.strokeStyle = "#102030";
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(19, 0);
  g.lineTo(-11, -12);
  g.lineTo(-5, 0);
  g.lineTo(-11, 12);
  g.closePath();
  g.stroke();
  g.fill();
}
