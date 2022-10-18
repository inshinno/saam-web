lessc --js ./antd.dark.less ./antd.dark.css
sed -i 's/^.*:\s*;\s*$//g' ./antd.dark.css
lessc --js ./themed.less ./themed.css
sed -i 's/-0.125em/0.125em/g' ./themed.css
rm ./antd.dark.css