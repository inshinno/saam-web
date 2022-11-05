lessc --js --modify-var="blue-base=#4c8cfa" ./antd.dark.less ./antd.dark.css
sed -i 's/^.*:\s*;\s*$//g' ./antd.dark.css
lessc --js --modify-var="blue-base=#4c8cfa" ./themed.less ./themed.css
rm ./antd.dark.css