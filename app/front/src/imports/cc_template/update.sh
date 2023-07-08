#!/bin/bash

script_dir=$(dirname $(realpath $BASH_SOURCE[0]))

docker cp adoring_lamport:/app/frontend/serve/html/cc.jinja ${script_dir}/
