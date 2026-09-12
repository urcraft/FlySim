import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const provenance=JSON.parse(fs.readFileSync(path.join(root,'provenance.json')));
let checked=0;
for(const [name,expected]of Object.entries(provenance.files)){
  if(name.startsWith('public/robot/')||name.startsWith('public/policies/'))continue;
  const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex');
  if(hash!==expected)throw Error(`Hash mismatch: ${name}`);checked++;
}
console.log(`Verified ${checked} upstream asset hashes.`);
