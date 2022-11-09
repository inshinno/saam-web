#!/bin/bash
set -e

# pre-build

yarn
PATH=$(realpath node_modules/.bin):$PATH

(dpkg -l libsdl2-image-dev > /dev/null) || (
  apt update
  apt install -y libsdl2-dev libsdl2-image-dev
)

(
  cd src/native/file-to-aif
  (make ranks-maker | grep 'Nothing to be done') || (
    ./build/stdout-tool/makeranks ../../../public/ibm_vga_8x16.webp > cppsrc/saam_data.hpp
  )
  (make stdout-tool | grep 'Nothing to be done') || (
    build/stdout-tool/saam 267 999 ../../../public/100879197_p0.min.webp 0 18 > ../../../public/cover.aif
  )
  (make node-module | grep 'Nothing to be done') || (
    find build -type f,l \
      -not -path 'build/Release/fileToAif.node' \
      -not -path 'build/stdout-tool/saam' \
      -not -path 'build/stdout-tool/makeranks' \
      -delete
    find build -type d \
      -not -path 'build' \
      -not -path 'build/Release' \
      -not -path 'build/stdout-tool' \
      -delete
  )
)

(
  cd src/imports/antd_theme
  sh make.sh
)

# (brutal) patch...
grep -q '__dirname + require("path").sep + __webpack_public_path__' node_modules/node-loader/dist/index.js && \
patch --forward -l node_modules/node-loader/dist/index.js << 'EOF'
28c28,31
<   process.dlopen(module, __dirname + require("path").sep + __webpack_public_path__ + ${JSON.stringify(name)}${typeof options.flags !== "undefined" ? `, ${JSON.stringify(options.flags)}` : ""});
---
>   const fs = require("fs")
>   const fp = __dirname + "/" + ${JSON.stringify(name)}
>   if (!fs.existsSync(fp)) fs.copyFileSync("/app/front/.next/server/chunks/" + ${JSON.stringify(name)}, fp)
>   process.dlopen(module, fp${typeof options.flags !== "undefined" ? `, ${JSON.stringify(options.flags)}` : ""});
EOF


# build

rm -rf .next

# export ANALYZE=true

next build

# post-build

node src/imports/libregen/libregen.mjs
