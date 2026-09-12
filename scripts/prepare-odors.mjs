// Data preparation only; node scripts/prepare-odors.mjs <research-directory>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
const base=path.resolve(process.argv[2]||'.cache/odor-source');
const pinned=JSON.parse(fs.readFileSync('public/odor/profiles.json'));
const sources={
  'annotations.tsv':`https://raw.githubusercontent.com/flyconnectome/flywire_annotations/${pinned.annotationRevision}/supplemental_files/Supplemental_file1_neuron_annotations.tsv`,
  'neurons.csv.gz':'https://raw.githubusercontent.com/snedea/flybrain/9191824d17871b7851645782d53d23f213ddb938/data/neurons.csv.gz',
  ...Object.fromEntries(['door_mappings.csv','door_response_matrix.csv','odor.csv'].map(name=>[`door/${name}`,`https://raw.githubusercontent.com/ropensci/DoOR.data/${pinned.doorRevision}/data/${name}`]))
};
for(const [file,url]of Object.entries(sources)){const dest=path.join(base,file);if(!fs.existsSync(dest)){const r=await fetch(url);if(!r.ok)throw Error(`${file}: HTTP ${r.status}`);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,Buffer.from(await r.arrayBuffer()));}if(crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex')!==pinned.hashes[file])throw Error(`Source hash mismatch: ${file}`);}
fs.writeFileSync(path.join(base,'annotation-revision.txt'),pinned.annotationRevision);fs.writeFileSync(path.join(base,'door/revision.txt'),pinned.doorRevision);
function parse(text,delimiter,rIndex=false){const rows=[];let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(!quoted&&(c===delimiter||c==='\n')){row.push(field.replace(/\r$/,''));field='';if(c==='\n'){rows.push(row);row=[];}}else field+=c;}if(field||row.length){row.push(field.replace(/\r$/,''));rows.push(row);}const header=rows.shift();if(rIndex)header.unshift('row_id');return rows.filter(r=>r.length>1).map(r=>Object.fromEntries(header.map((h,i)=>[h,r[i]??''])));}
const read=f=>fs.readFileSync(path.join(base,f));
const neurons=parse(zlib.gunzipSync(read('neurons.csv.gz')).toString(),','),annotations=parse(read('annotations.tsv').toString(),'\t');
const index=new Map(neurons.map((r,i)=>[r.root_id,i])),meta=JSON.parse(fs.readFileSync('public/brain/channels.json'));
const inputSet=new Set([...meta.channels.olfactory_left,...meta.channels.olfactory_right]);
const inputGroups={};for(const a of annotations){const i=index.get(a.root_id);if(inputSet.has(i)&&a.cell_type.startsWith('ORN_')){const group=a.cell_type.slice(4);(inputGroups[group]??={left:[],right:[]})[a.side==='left'?'left':'right'].push(i);}}
const mapping=parse(read('door/door_mappings.csv').toString(),';',true),matrix=parse(read('door/door_response_matrix.csv').toString(),';',true),odors=parse(read('door/odor.csv').toString(),';',true);
const names=['ethyl acetate','ethyl butyrate'];
const selected=names.map(name=>{const odor=odors.find(o=>o.Name===name);if(!odor)throw Error(`Missing ${name}`);return {...odor,response:matrix.find(r=>r.row_id===odor.InChIKey)};});
const baseline=matrix.find(r=>r.row_id==='SFR'),byGroup={};
// DoOR's canonical `code` mapping avoids substituting an isolated coexpressed
// receptor for an aggregate OSN response (e.g. Or33a versus ab4B at DA2).
for(const m of mapping){if(m.adult==='FALSE'||m.code!==m.glomerulus||!inputGroups[m.glomerulus]||!(m.receptor in baseline))continue;(byGroup[m.glomerulus]??=[]).push(m.receptor);}
const channels=[],excluded=[];
for(const [group,units]of Object.entries(byGroup).sort()){
  const unique=[...new Set(units)];if(unique.length!==1){excluded.push({group,reason:'ambiguous multiple responding units',units:unique});continue;}
  const unit=unique[0],values=[baseline[unit],...selected.map(o=>o.response[unit])];
  if(values.some(v=>v==='NA'||v===''||!Number.isFinite(Number(v)))){excluded.push({group,unit,reason:'missing baseline or one odor response'});continue;}
  channels.push({group,unit,baseline:Number(values[0]),A:Number(values[1]),B:Number(values[2]),...inputGroups[group]});
}
const pn=[...meta.channels.ALPN_left,...meta.channels.ALPN_right];if(pn.some(i=>inputSet.has(i)))throw Error('Sensory leakage into features');
const annotationById=new Map(annotations.map(a=>[a.root_id,a]));
const featureGroups={};for(let f=0;f<pn.length;f++){const a=annotationById.get(neurons[pn[f]].root_id);const label=a?.cell_type||'Unclassified ALPN';(featureGroups[label]??=[]).push(f);}
const hashes=Object.fromEntries(['door/door_mappings.csv','door/door_response_matrix.csv','door/odor.csv','annotations.tsv','neurons.csv.gz'].map(f=>[f,crypto.createHash('sha256').update(read(f)).digest('hex')]));
const result={version:1,doorRevision:read('door/revision.txt').toString().trim(),annotationRevision:read('annotation-revision.txt').toString().trim(),hashes,license:'DoOR-derived profiles: CC BY-SA 4.0; FlyWire annotations: see source terms and provenance.',odors:selected.map((o,i)=>({id:i?'B':'A',name:o.Name,inchiKey:o.InChIKey,cas:o.CAS})),channels,excluded,availableORNTypes:Object.keys(inputGroups).length,features:pn,featureGroups,encoding:'Shared complete-case adult receptor panel only; equal left/right drive. Baseline SFR plus concentration-scaled response-minus-SFR, clipped to [0,1]. Missing and ambiguous units excluded identically for both odors. Linear mixtures are an explicit model assumption, not measured mixture responses.'};
fs.mkdirSync('public/odor',{recursive:true});fs.writeFileSync('public/odor/profiles.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({odors:result.odors,channels:channels.map(c=>({group:c.group,unit:c.unit,A:c.A,B:c.B,baseline:c.baseline,cells:c.left.length+c.right.length})),excluded,features:pn.length},null,2));
