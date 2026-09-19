// Run after npm run build. Package only deployment assets, not repository history.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const root=process.cwd(),hosting=JSON.parse(fs.readFileSync('.openai/hosting.json','utf8'));
if(hosting.static?.directory!=='dist'||!fs.existsSync('dist/index.html'))throw Error('Build dist/ before packaging.');
fs.mkdirSync('.cache',{recursive:true});
const staging=fs.mkdtempSync(path.join(root,'.cache','site-package-'));
fs.cpSync('dist',path.join(staging,'dist'),{recursive:true});
fs.mkdirSync(path.join(staging,'.openai'));
fs.copyFileSync('.openai/hosting.json',path.join(staging,'.openai/hosting.json'));
const notices=path.join(staging,'dist','licensing');fs.mkdirSync(notices);
for(const file of ['LICENSE','NOTICE','provenance.json','upstream-provenance.json','ODOR_EXPERIMENT.md'])fs.copyFileSync(file,path.join(notices,file));
fs.cpSync('licenses',path.join(notices,'licenses'),{recursive:true});
fs.copyFileSync('node_modules/three/LICENSE',path.join(notices,'THREE-LICENSE'));
fs.copyFileSync('src/environments/au-herning/SOURCE.md',path.join(notices,'AU-HERNING-SOURCE.md'));
fs.copyFileSync('src/environments/au-herning/provenance.json',path.join(notices,'au-herning-provenance.json'));
const archive=path.join(root,'.cache','fly-flight-site.tar.gz');
execFileSync('tar',['-czf',archive,'-C',staging,'.openai','dist']);
const files=execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).split(/\r?\n/);
if(!files.includes('.openai/hosting.json')||!files.includes('dist/index.html')||files.some(f=>f.startsWith('/')||f.split('/').includes('..')))throw Error('Invalid deployment archive.');
console.log(`Validated ${files.filter(Boolean).length} archive entries: ${archive}`);
