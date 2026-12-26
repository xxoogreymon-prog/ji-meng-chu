import {zipSync} from 'fflate';
import {examples} from './examples.mjs';
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';

// Only ship public templates, engine and docs. No working projects or exports.
const files={};
for(const file of ['SKILL.md','README.md','THIRD-PARTY.txt','.gitignore','package.json','package-lock.json']){
  files['ji-meng-chu/'+file]=readFileSync(file);
}
for(const dir of ['src','scripts','assets','examples','agents','references','gallery']){
  for(const item of readdirSync(dir,{recursive:true})){
    const file=dir+'/'+item.replaceAll('\\','/');
    if(!/\.(js|mjs|html|css|md|yaml|jpg)$/.test(file))continue;
    if(dir==='examples'&&file!=='examples/cup/media.js'&&
      !examples.some(name=>file==='examples/'+name+'/config.js'||file==='examples/'+name+'/index.html'))continue;
    files['ji-meng-chu/'+file]=readFileSync(file);
  }
}
const out=process.argv[2]||'ji-meng-chu.zip';
writeFileSync(out,zipSync(files),{flag:'wx'});
console.log(out,Object.keys(files).length+' files');
