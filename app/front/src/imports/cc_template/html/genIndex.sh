#!/bin/bash

script_dir=$(dirname $(realpath $BASH_SOURCE[0]))

node -e "
  const nunjucks = require('nunjucks')
  const fs = require('fs')
  const path = require('path')
  const dirname = require('process').argv[1]

  nunjucks.configure(dirname)
  nunjucks.installJinjaCompat()

  const ccHtml = nunjucks.render('./cc-saam-t.html')
  const res = ccHtml.substring(ccHtml.indexOf('<html'))

  fs.writeFileSync(path.resolve(dirname, 'index.txt'), res)
" -- ${script_dir}