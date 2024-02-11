#!/bin/bash

script_dir=$(dirname $(realpath $BASH_SOURCE[0]))

${script_dir}/../app/front/src/imports/cc_template/html/load.sh

docker restart nostalgic_hugle
docker logs -f --tail 20 nostalgic_hugle
