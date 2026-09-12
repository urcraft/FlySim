export async function download(url,label,onProgress=()=>{}) {
  const response=await fetch(url);if(!response.ok)throw Error(`${label}: HTTP ${response.status}`);
  const total=Number(response.headers.get('content-length'))||0,reader=response.body.getReader();
  const chunks=[];let loaded=0;
  while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);loaded+=value.length;onProgress({label,loaded,total});}
  const result=new Uint8Array(loaded);let offset=0;for(const part of chunks){result.set(part,offset);offset+=part.length;}return result.buffer;
}
