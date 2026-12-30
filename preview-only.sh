#!/usr/bin/env bash
# Only publish the pinned PR build to a temporary Hosting preview.
set -euo pipefail
umask 077
revision=0d69926d5f55a13f5b87382397cca94633be5dd7
project=careerforge-ai-a22aa
work=$(mktemp -d)
cd "$work"
curl -fsSL "https://codeload.github.com/devauchiha001/careerforge-ai-main/tar.gz/$revision" | tar xz
cd "careerforge-ai-main-$revision/careerforge-ai-main"
curl -fsSL "https://$project.web.app/__/firebase/init.json" > "$work/web.json"
node - "$work/web.json" "$project" <<'JS'
const config=require(process.argv[2]);
if(config.projectId!==process.argv[3]) throw Error('Unexpected project');
const vars=['apiKey','authDomain','databaseURL','projectId','appId','storageBucket','messagingSenderId','measurementId'];
const lines=vars.map((key,i)=>{
 const value=config[key]||'';
 if((i<5&&!value)||!/^[-a-zA-Z0-9.:_/]*$/.test(value)) throw Error('Invalid '+key);
 const suffix=key.replace(/([a-z])([A-Z])/g,'$1_$2').toUpperCase();
 return 'VITE_FIREBASE_'+suffix+'='+value;
});
require('fs').writeFileSync('.env.production',lines.join('\n')+'\n');
JS
npm ci --ignore-scripts --no-audit
npm test
npm run build
grep -q "$project" dist/assets/*.js
if [[ ${1:-} == --check ]]; then echo 'Preview build verified'; exit 0; fi
firebase hosting:channel:deploy cf-review-0d69926 --project "$project" --expires 7d --no-authorized-domains
