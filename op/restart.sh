#!/bin/sh

docker restart nostalgic_hugle
docker logs -f --tail 20 nostalgic_hugle