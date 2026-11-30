#!/bin/sh
# Fast logic check of the game rules, without Xcode or the simulator.
set -e
cd "$(dirname "$0")/.."
out="${TMPDIR:-/tmp}/playwithme-rules-check"
swiftc -o "$out" Sources/Model/Player.swift Sources/Model/Rules.swift Tools/RulesCheck/main.swift
"$out"
