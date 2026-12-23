const fs=require('fs');
function decodeLatin1(s){
  const buf=Buffer.alloc(s.length);
  for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); buf[i]=c<=0xFF?c:63; }
  return buf;
}
function tryFix(s){
  if(!/(à|â|ð|Ã|Â|₹|œ|Ÿ|ž|¢|£|¤|¥)/.test(s)) return null;
  // try latin1
  const b=decodeLatin1(s);
  const f=b.toString('utf8');
  if(!f.includes('\uFFFD') && !/(à|â|ð|ÃÂ)/.test(f) && /[\u0900-\u097F₹]/.test(f)) return f;
  // try cp1252-like via latin1 but some chars mapped; already latin1 covers 00-FF
  return null;
}
const s=fs.readFileSync('src/js/i18n.js','utf8');
const obj = eval('(' + s.replace(/^﻿?const TRANSLATIONS\s*=\s*/,'').replace(/;\s*$/,'') + ')');
let bad=[];
for(const lang of Object.keys(obj)){
  for(const [k,v] of Object.entries(obj[lang])){
    if(typeof v==='string' && (v.includes('à¤')||v.includes('â‚¹')||v.includes('ðŸ')||v.includes('Â ' )||/Ã[\x80-\xBF]/.test(v))){
      const fixed=tryFix(v);
      bad.push({lang,k,v:v.slice(0,60),fixed: fixed?fixed.slice(0,60):null});
    }
  }
}
console.log('bad count', bad.length);
console.log(bad.slice(0,8));
