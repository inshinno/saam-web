#!/bin/sh

# docker run --name nostalgic_hugle -w /app/front -p [::1]:3002:3000 --network worldend --network-alias bside -v /etc/localtime:/etc/localtime:ro -v /opt/services/saam-web/app:/app:rw --restart=always -d node:lts npm run start
docker exec -u root -it nostalgic_hugle bash
