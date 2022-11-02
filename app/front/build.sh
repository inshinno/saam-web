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
  cd native/file-to-aif
  (make ranks-maker | grep 'Nothing to be done') || (
    ./build/stdout-tool/makeranks ../../public/linux_drdos8x16.psfu.png > cppsrc/saam_data.hpp
  )
  (make stdout-tool | grep 'Nothing to be done') || (
    build/stdout-tool/saam 270 999 ../../public/101931029_p0.min.png 0 18 > ../../public/cover.aif
  )
  make node-module
)

(
  cd src/imports/antd_theme
  sh make.sh
)

# build

next build

# post-build

cp .next/server/chunks/*.node .next/server/pages/api
node src/imports/libregen/libregen.mjs
