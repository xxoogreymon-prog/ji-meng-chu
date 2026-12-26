import {zipSync} from 'fflate';
import {readFileSync,writeFileSync} from 'node:fs';
import {examples} from './examples.mjs';

// Explicit release manifest: never sweep local projects, exports or photo imports.
const files=[
  '.gitignore','LICENSE','README.md','README.en.md','SKILL.md','THIRD-PARTY.txt',
  'package.json','package-lock.json','agents/openai.yaml',
  'assets/index.html','assets/media.js','assets/studio.js','assets/style.css',
  'references/art.md','references/render.md',
  ...examples.flatMap(name=>['index.html','config.js'].map(file=>'examples/'+name+'/'+file)),
  'examples/cup/media.js',
  ...['apple','bloom','cup','launch','sparkler','studio'].map(name=>'gallery/'+name+'.jpg'),
  ...['apple','sparkler','cup'].map(name=>'gallery/'+name+'.gif'),
  ...['browser','build','create','examples','gallery','pack','previews','render','test'].map(name=>'scripts/'+name+'.mjs'),
  ...['bloom','canvas','cup','export','fireworks','flyby','glints','harbor','launch','main','orbit','paint','scene','stars','toss'].map(name=>'src/'+name+'.js'),
  'src/launches.mjs'
];
const bundle=Object.fromEntries(files.map(file=>['ji-meng-chu/'+file,readFileSync(file)]));
const out=process.argv[2]||'ji-meng-chu.zip';
writeFileSync(out,zipSync(bundle),{flag:'wx'});
console.log(out,files.length+' files');
