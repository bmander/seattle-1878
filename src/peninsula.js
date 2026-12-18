// Waypoints in the same local metre frame as peninsula.py. Resume retraces
// each branch to Commercial Street, then joins the university-to-mill walk.
const main = [[0,-279]], king = [...main,[0,-360],[0,-376]];
export const pointTrips = {
  goodhelp: [[288,-43,Math.atan2(-18,27),.267],"V",[[97,0],[182,0],[295,0]]],
  rockery: [[341,-89,1.92,.174],"AU",[[97,0],[182,0],[295,0],[295,-89],[335,-89]]],
  millhill: [[552.5,-4.5,Math.atan2(-10.4,15.5),.161],"K",[[97,0],[182,0],[514,0]]],
  millgable: [[96,-47,Math.atan2(23,-10),.13],"P",[[97,0]]],
  lava: [[96.64,-155.4,Math.PI/2-.01,.039],"P",[[97,0]]],
  smithy: [[97,-96.5,Math.atan2(17.7,-15),.09],"P",[[97,0]]],
  whitehouse: [[97,-134.5,Math.atan2(17,13),.094],"P",[[97,0]]],
  peninsula: [[-107,-278.35,-.441,.007], "AQ", [...main,[-45,-278.35]]],
  mainroofs: [[76.9,-189.3,Math.atan2(20,-14),.135],"AB",[[97,0],[97,-189.3]]],
  stable: [[94.8,-190.9,Math.atan2(18.8,19.4),.118],"AB",[[97,0],[97,-190.9]]],
  stablefront: [[92,-165.5,Math.atan2(-5,17),.133],"AR",[[97,0],[97,-165.5]]],
  soap: [[95.1,-219.8,Math.atan2(14.7,21.6),.161],"AB",[...main,[98,-279]]],
  soapmain: [[94,-189.4,Math.atan2(-13.2,23.1),.135],"AR",[[97,0],[97,-189.4]]],
  oldhouse: [[99.4,-228.6,Math.atan2(-8,-15),.073],"AR",[...main,[98,-279]]],
  plummer: [[94,-275.8,Math.atan2(13.4,24),.101],"AW",main],
  plummerwalk: [[98,-238,Math.atan2(-21,17),.078],"AX",[...main,[98,-279]]],
  jackson: [[23,-279,Math.PI,.025], "AL", main],
  yards: [[-2,-332,Math.atan2(11,-18),.074],"AL",main],
  king: [[1,-374.2,Math.atan2(18,-22),.072],"AS", [...main,[0,-360]]],
  works: [[-37,-393,-.42,.17],"AT", [...king,[-37,-376]]],
  depot: [[66,-367,-.035,.066],"AS", [...king,[66,-376]]],
  rail: [[-146,-344.4, -.506,.01],"AQ", [...king,[-16.22,-368.68],[-65,-370.1],[-102,-365],[-128,-355]]],
  coal: [[-270,-305,-.30,-.022],"AQ",[...king,[-16.22,-368.68],[-65,-370.1],[-102,-365],[-128,-355],[-160,-337],[-188,-325.1],[-213,-319.8],[-239,-313.9]]],
  beach: [[-67,-300,.15,.126],"AQ",[...main,[-61.3,-283.6],[-61.3,-296.7]]],
  felker: [[-33.6,-277.2,Math.atan2(-17,-10.2),.13],"AP",main],
  veranda: [[-44,-291.42,Math.PI+.11,.015],"AP",[...main,[-44,-279]]],
  felkerwest: [[-61.3,-296.7,Math.atan2(.32,12.8),.252],"AQ",[...main,[-61.3,-283.6]]],
};
export function onPoint(place,[u,v]){
 const c=Math.cos(place.angle),s=Math.sin(place.angle);
 return [place.origin[0]+u*c-v*s,place.origin[1]+u*s+v*c];
}
