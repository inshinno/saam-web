#!/bin/sh

script_dir=$(dirname $(realpath $BASH_SOURCE[0]))

. ${script_dir}/ccupdate.sh

docker restart nostalgic_hugle
docker logs -f --tail 20 nostalgic_hugle
