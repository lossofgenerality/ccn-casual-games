#!/bin/sh
# CCN Casual Games · rebuild the three.js files kept in the site from the published npm release, and compare them byte for byte.
# Anyone can run it: it needs only Node and npm. It shows that kit/three holds the published three.js r186, and kit/three-vrm the published three-vrm 3.6.0, and nothing else.
#   sh tools/verify_three.sh
# © Computational Classnotes · CC BY-NC-SA 4.0
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d)
cd "$W"
npm pack three@0.186.1 --silent >/dev/null
tar xzf three-0.186.1.tgz
npm i --silent --no-save --prefix eb esbuild@0.27.0 >/dev/null
E="$W/eb/node_modules/.bin/esbuild"
cd package
"$E" build/three.module.js --bundle --minify --format=esm --outfile="$W/three.module.min.js" --log-level=error
"$E" examples/jsm/loaders/GLTFLoader.js --bundle --minify --format=esm --alias:three=./three.module.min.js --external:./three.module.min.js --outfile="$W/GLTFLoader.min.js" --log-level=error
cp examples/jsm/loaders/GLTFLoader.js examples/jsm/utils/BufferGeometryUtils.js examples/jsm/utils/SkeletonUtils.js examples/jsm/exporters/GLTFExporter.js LICENSE "$W/"
ok=0
same() { if cmp -s "$1" "$2"; then echo "same  $2"; else echo "DIFFERENT  $2"; ok=1; fi; }
same "$W/three.module.min.js" "$HERE/kit/three/three.module.min.js"
same "$W/GLTFLoader.min.js" "$HERE/kit/three/GLTFLoader.min.js"
same "$W/GLTFLoader.js" "$HERE/kit/three/addons/loaders/GLTFLoader.js"
same "$W/BufferGeometryUtils.js" "$HERE/kit/three/addons/utils/BufferGeometryUtils.js"
same "$W/SkeletonUtils.js" "$HERE/kit/three/addons/utils/SkeletonUtils.js"
same "$W/GLTFExporter.js" "$HERE/kit/three/addons/exporters/GLTFExporter.js"
same "$W/LICENSE" "$HERE/kit/three/LICENSE"
# three-vrm (pixiv, MIT): the published module, unchanged
cd "$W" && npm pack @pixiv/three-vrm@3.6.0 --silent >/dev/null && mkdir vrm && tar xzf pixiv-three-vrm-3.6.0.tgz -C vrm
same "$W/vrm/package/lib/three-vrm.module.min.js" "$HERE/kit/three-vrm/three-vrm.module.min.js"
same "$W/vrm/package/LICENSE" "$HERE/kit/three-vrm/LICENSE"
rm -rf "$W"
exit $ok
