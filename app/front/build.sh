#!/bin/bash
set -e

# pre-build

npm config set registry https://mirrors.huaweicloud.com/repository/npm/

yarn install

PATH=$(realpath node_modules/.bin):$PATH

APT_READY=0
apt_update() {
  if [ -n $APT_READY ]; then
    sed -i 's/deb.debian.org/mirrors.ustc.edu.cn/g' /etc/apt/sources.list.d/debian.sources
    sed -i 's/security.debian.org/mirrors.ustc.edu.cn/g' /etc/apt/sources.list.d/debian.sources
    apt update
  fi
  APT_READY=1
}
install() {
  (dpkg -l $1 | grep ii > /dev/null) || (apt_update; apt install -y $1)
}

install libsdl2-dev
install libsdl2-image-dev
install ffmpeg

(
  cd src/native/file-to-aif
  (
    make ranks-maker
    ./build/stdout-tool/makeranks ../../../public/texture/ibm_vga_8x16.webp > cppsrc/saam_data.hpp
  )
  (
    make stdout-tool
    build/stdout-tool/saam 267 999 ../../../public/assets/$(node -e 'console.log(require("../../components/Intro/coverImageInfo.json").path)') 0 18 > ../../../public/assets/cover.aif
  )
  (make node-module | grep 'Nothing to be done') || (
    find build -type f,l \
      -not -path 'build/Release/fileToAif.node' \
      -delete
    find build -type d \
      -not -path 'build' \
      -not -path 'build/Release' \
      -delete
  )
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

source src/imports/cc_template/html/genIndex.sh

# build

rm -rf .next

# export ANALYZE=true

next build

# post-build

node src/imports/libregen/libregen.mjs
