#!/bin/bash

script_dir=$(dirname $(realpath $BASH_SOURCE[0]))

docker cp adoring_lamport:/app/frontend/serve/html/cc.jinja ${script_dir}/
docker cp adoring_lamport:/app/frontend/assets/dist/boot.htm ${script_dir}/../libregen/
