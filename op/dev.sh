#!/bin/sh

# passwd node; apt update; usermod -G sudo -a node; apt install sudo

# manually install (node-gyp libsdl2-dev libsdl2-image-dev) before first start

# docker run --name nostalgic_hugle -w /app/front -p 3002:3000 --network worldend --network-alias bside -v /etc/localtime:/etc/localtime:ro -v ~/services/saam/app:/app:rw --restart=always -d node yarn start
docker exec -u root -it nostalgic_hugle bash