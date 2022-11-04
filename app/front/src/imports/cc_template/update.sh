#!/bin/bash

script_dir=$(dirname $(realpath $BASH_SOURCE[0]))

cat ~/site/app/template/cc-t.html > ${script_dir}/cc-t.html
