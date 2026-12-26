import {build} from 'esbuild';
import {examples} from './examples.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
await build({entryPoints:['src/main.js'],bundle:true,outfile:'assets/studio.js',minify:true,charset:'utf8',legalComments:'inline'});
const page=readFileSync('assets/index.html','utf8').replace('"style.css"','"../../assets/style.css"').replace('"studio.js"','"../../assets/studio.js"').replace('"media.js"','"../../assets/media.js"');
for(const example of examples){
  const html=example==='cup'?page.replace('../../assets/media.js','media.js'):page;
  writeFileSync('examples/'+example+'/index.html',html);
}
