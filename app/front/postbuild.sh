#!/bin/sh

cp .next/server/chunks/*.node .next/server/pages/api
node src/imports/op/libregen.mjs
