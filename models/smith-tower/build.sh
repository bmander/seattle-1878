#!/bin/sh
# Solve, check and cut out the tower: SOLVENTC is geomsolver's `solventc`, PYTHON one with
# ezdxf, numpy, scipy and shapely.  Everything lands in cut/.
set -eu
cd "$(dirname "$0")"
: "${SOLVENTC:=solventc}" "${PYTHON:=python3}"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
# the four runs read the same files and write apart, so they go side by side
"$SOLVENTC" smith_tower.sv --build > "$tmp/build.log" 2>&1 & a=$!
"$SOLVENTC" smith_tower.sv --no-check --interference > "$tmp/clash.log" 2>&1 & b=$!
"$SOLVENTC" smith_tower.sv --no-check --set mitres=0 --flat "$tmp/flat" > "$tmp/cutlist" 2>&1 & c=$!
"$SOLVENTC" coupon.sv --flat "$tmp/coupon" > "$tmp/coupon.log" 2>&1 & d=$!
bad=0
wait $a || { cat "$tmp/build.log"; bad=1; }
wait $b || { cat "$tmp/clash.log"; bad=1; }
wait $c || { cat "$tmp/cutlist"; bad=1; }
wait $d || { cat "$tmp/coupon.log"; bad=1; }
[ $bad = 0 ]
grep -E 'DOF|build:' "$tmp/build.log" | cut -c1-90
grep 'interference:' "$tmp/clash.log"
grep -q 'none shares material' "$tmp/clash.log"
"$PYTHON" cut/nest.py "$tmp/flat" "$tmp/cutlist" cut --coupon "$tmp/coupon" "$@"
"$PYTHON" cut/check.py "$tmp/flat" cut
