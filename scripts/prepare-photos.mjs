import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const root = process.argv[2];
const dir = 'src/data/offline';
mkdirSync(dir,{recursive:true});
const entries = [];
for (const {images} of JSON.parse(readFileSync('src/data/exercises.json','utf8'))) {
  for (const path of images) {
    const data = readFileSync(join(root,path));
    if (data.readUInt16BE() !== 0xffd8) throw Error(path);
    const name = 'lift'+entries.length+'.jpg';
    writeFileSync(join(dir,name),data);
    entries.push(JSON.stringify(path)+": require('./"+name+"'),");
  }
}
if(entries.length !== 1746) throw Error('Unexpected image count');
writeFileSync(dir+'/index.ts','export const photos: Record<string,number> = {\n'+entries.join('\n')+'\n};\n');
console.log(entries.length,'offline images');
