import {resolve,extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync,copyFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {parseArgs} from 'node:util';

const {values,positionals:[name,dir]}=parseArgs({allowPositionals:true,
  options:{photo:{type:'string'},front:{type:'string'}}});
if(!['sparkler','bloom','photo','apple','meteor'].includes(name)||!dir)
  throw Error('Usage: node scripts/create.mjs sparkler|bloom|meteor|photo|apple NEW_DIRECTORY [--photo image.jpg] [--front cutout.png]');
const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(dir);
const media={};
for(const [key,file] of Object.entries(values)){
  if(name==='apple')throw Error('Use photo, sparkler or bloom for compositing');
  const type={'.jpg':'jpeg','.jpeg':'jpeg','.png':'png','.webp':'webp'}[extname(file).toLowerCase()];
  if(!type||key==='front'&&type!=='png')throw Error('Choose JPG, PNG or WebP for photo, transparent PNG for front');
  media[key]='data:image/'+type+';base64,'+readFileSync(file).toString('base64');
}
mkdirSync(out);
for(const item of ['index.html','studio.js','style.css'])copyFileSync(join(root,'assets',item),join(out,item));
copyFileSync(join(root,'THIRD-PARTY.txt'),join(out,'THIRD-PARTY.txt'));
copyFileSync(join(root,'examples',name,'config.js'),join(out,'config.js'));
writeFileSync(join(out,'media.js'),'window.DREAM_MEDIA = '+JSON.stringify(media)+';\n');
console.log(join(out,'index.html'));
