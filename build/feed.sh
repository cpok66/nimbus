#!/bin/bash
# feed.sh <папка приложения> <куда> <заметка> : собирает файл обновления и latest.json
set -e; V=$(node -p "require('$1/package.json').version"); T=$(mktemp -d); cp -r "$1/src" "$T/"; node -e "const p=require('$1/package.json');require('fs').writeFileSync('$T/package.json',JSON.stringify({name:p.name,productName:p.productName,version:p.version,main:p.main}))"
mkdir -p "$2"; rm -f "$2"/*.asar; "$1/node_modules/.bin/asar" pack "$T" "$2/nimbus-$V.asar"
H=$(sha256sum "$2/nimbus-$V.asar" | cut -d' ' -f1); V=$V H=$H N="$3" node -e "require('fs').writeFileSync('$2/latest.json',JSON.stringify({version:process.env.V,file:'nimbus-'+process.env.V+'.asar',sha256:process.env.H,shell:'1.4.0',notes:process.env.N},null,2)+'\n')"
