#!/bin/bash

script_dir=$(dirname $(realpath $BASH_SOURCE[0]))

cat /opt/site/app/template/cc-t.html > ${script_dir}/cc-t.html

{ rm -rf ${script_dir}/css; mkdir ${script_dir}/css; }
cat /opt/site/app/static/cc.css > ${script_dir}/css/cc.css
/home/strear/.yarn/bin/purgecss --css /opt/site/app/static/ex/bootstrap-material-design.min.css --content ${script_dir}/cc-t.html --variables false --output ${script_dir}/css/bs.min.css
