#!/bin/bash
# Walks through the app on a simulator. Build it first with build-for-testing.
# bash walk.sh <name for the results> <part of the simulator's name> [more xcodebuild options]
set -o pipefail
kind=$1 model=$2; shift 2
id=$(xcrun simctl list devices available -j | MODEL="$model" python3 -c "import json,os,sys; d=json.load(sys.stdin)['devices']; print([x['udid'] for k in sorted(d) if 'iOS' in k for x in d[k] if os.environ['MODEL'] in x['name']][-1])")
mkdir -p build
xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" -b | tail -3
xcrun simctl addmedia "$id" ../lamp.jpg
sleep 60 # a simulator that just started is still busy, and the tests can't begin until it answers

# a slow Mac sometimes can't start the tests at all; that is worth another go, a failed test isn't
for try in 1 2 3; do
  rm -rf "build/$kind.xcresult"
  xcodebuild -project ios/App/App.xcodeproj -scheme App -destination "id=$id" -derivedDataPath build/sim -resultBundlePath "build/$kind.xcresult" \
    -test-timeouts-enabled YES -default-test-execution-time-allowance 900 -maximum-test-execution-time-allowance 1200 \
    -parallel-testing-enabled NO "$@" test-without-building > "build/$kind.log" 2>&1
  result=$?
  grep -E "Test Case|error|XCT|\*\*|⚡️|Daybrush" "build/$kind.log" | tail -150
  [ $result != 0 ] && grep -q "failed to initialize for UI testing" "build/$kind.log" || break
  echo "The tests didn't start (try $try)."
done
xcrun simctl shutdown "$id"
exit $result
