import fs from 'node:fs';
import zlib from 'node:zlib';
import {FlyBrain} from '../src/brain-core.js';
const bytes=zlib.gunzipSync(fs.readFileSync(new URL('../public/brain/connectome.bin.gz',import.meta.url)));
const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const meta=JSON.parse(fs.readFileSync(new URL('../public/brain/channels.json',import.meta.url)));
export const makeBrain=(seed=23)=>new FlyBrain(buffer,meta,{seed});
