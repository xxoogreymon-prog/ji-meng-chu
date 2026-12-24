import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
await build({entryPoints:['src/main.js'],bundle:true,outfile:'assets/studio.js',minify:true,charset:'utf8',legalComments:'inline'});
const page=readFileSync('assets/index.html','utf8').replace('"style.css"','"../../assets/style.css"').replace('"studio.js"','"../../assets/studio.js"').replace('"media.js"','"../../assets/media.js"');
for(const example of ['sparkler','apple','photo','bloom','meteor'])writeFileSync('examples/'+example+'/index.html',page);
