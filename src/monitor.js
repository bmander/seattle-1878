import {pointTrips,onPoint} from "./peninsula.js";
import { mapBase } from "./atlas.js";
// Small local view of the actual tile cache, centred on the walker.
import { denny, cherry, path } from "./itinerary.js";
export function monitor(streamer, pose, refresh, city) {
  const c = document.getElementById("tiles"),
    g = c.getContext("2d");
  const { count, received, evicted } = streamer.stats;
  document.getElementById("liveCount").textContent = count + " active  ·  " + evicted + " freed";
  c.title = received + " tile files downloaded";
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#132832";
  g.fillRect(0, 0, c.width, c.height);
  mapBase(g, pose, refresh);
  g.strokeStyle = "#ffda86";
  g.lineWidth = 4;
  g.beginPath();
  path.forEach(([x, y]) => g.lineTo(x, -y));
  g.stroke();
  g.strokeStyle = "#73efcd";
  g.beginPath();
  cherry.forEach(([x, y]) => g.lineTo(x, -y));
  g.stroke();
  g.strokeStyle = "#dfaaff";
  g.beginPath();
  denny.forEach(([x, y]) => g.lineTo(x, -y));
  g.stroke();
  g.strokeStyle = "#96dfff";
  g.beginPath();
  city.waterfront.route.forEach(([x, y]) => g.lineTo(x, -y));
  g.stroke();
  g.strokeStyle="#ff9971";
  g.lineWidth=2;
  for(const [end,,via] of Object.values(pointTrips)){
    g.beginPath();
    for(const p of [[0,0],...via,end]){
      const [x,y]=onPoint(city.place,p);g.lineTo(x,-y);
    }
    g.stroke();
  }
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
