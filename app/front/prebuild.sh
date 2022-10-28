#!/bin/sh

yarn
PATH=$(realpath node_modules/.bin):$PATH

(dpkg -l libsdl2-image-dev > /dev/null) || (
  apt update
  apt install -y libsdl2-dev libsdl2-image-dev
)

sed -i "s/\['Top', 'bottom'\]\.includes/\/Top|bottom\/.test/g" `grep "\['Top', 'bottom'\]\.includes" -rl .`
sed -i "s/\['right', 'Left'\]\.includes/\/right|Left\/.test/g" `grep "\['right', 'Left'\]\.includes" -rl .`

(cd native/file-to-aif && make node-module clean)
(cd src/imports/antd_theme && sh make.sh)
