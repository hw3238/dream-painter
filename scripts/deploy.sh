#!/usr/bin/env bash
# 꿈해몽 AI 배포 스크립트
#   웹 빌드 + Android APK 빌드 → gh-pages(dist, releases/dream-painter.apk, version.json) 배포
#   실행: bash scripts/deploy.sh [--web-only]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export PATH="/workspace/.deps/node/node-v20.18.1-linux-x64/bin:$PATH"
export JAVA_HOME="${JAVA_HOME:-/workspace/.deps/jdk17/jdk-17.0.21.1+2}"
export ANDROID_HOME="${ANDROID_HOME:-/workspace/.deps/android-sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export GRADLE_USER_HOME="${GRADLE_USER_HOME:-/workspace/.deps/gradle-home}"
export HOME="${HOME:-/workspace}"

REPO="https://github.com/hw3238/dream-painter.git"
VERSION="$(node -p "require('./package.json').version")"
WEB_ONLY="${1:-}"

echo "▶ 웹 빌드 (base=/dream-painter/)"
npm run build

if [ "$WEB_ONLY" != "--web-only" ]; then
  echo "▶ APK 빌드"
  npx vite build --mode apk --outDir dist-apk
  rm -rf android/app/src/main/assets/public
  mkdir -p android/app/src/main/assets/public
  cp -r dist-apk/* android/app/src/main/assets/public/
  rm -f android/app/src/main/assets/public/logo-1024.png android/app/src/main/assets/public/og-image.png
  (cd android && ./gradlew assembleDebug -x lint --no-daemon -q)
  cp android/app/build/outputs/apk/debug/app-debug.apk /workspace/downloads/dream-painter.apk
fi

echo "▶ gh-pages 배포"
STAGE=".deploy-stage"
rm -rf "$STAGE" || true
mkdir -p "$STAGE/releases"
cp -r dist/* "$STAGE/"
touch "$STAGE/.nojekyll"
APK_SIZE=0
if [ -f /workspace/downloads/dream-painter.apk ]; then
  cp /workspace/downloads/dream-painter.apk "$STAGE/releases/dream-painter.apk"
  APK_SIZE=$(stat -c %s /workspace/downloads/dream-painter.apk)
fi
cat > "$STAGE/version.json" <<JSON
{
  "app": "dream-painter",
  "name": "꿈해몽 AI",
  "version": "$VERSION",
  "versionCode": 1,
  "web": "https://hw3238.github.io/dream-painter/",
  "apk": "https://hw3238.github.io/dream-painter/releases/dream-painter.apk",
  "apkSize": $APK_SIZE,
  "releasedAt": "$(date +%Y-%m-%d)"
}
JSON

cd "$STAGE"
git init -b gh-pages -q
git config user.name COTA
git config user.email deploy@local
git add -A
git commit -q -m "deploy: dream-painter v$VERSION (web + APK)"
env -u GH_TOKEN git push -f "$REPO" gh-pages
cd "$ROOT"
echo "✓ 완료 — https://hw3238.github.io/dream-painter/"
