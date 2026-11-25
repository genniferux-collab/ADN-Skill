// This supplied 240-frame asset ends with a fully transparent frame.
// Remove only that container frame for playback; retain the original file unchanged.
export function processingLoopBytes(input){
 const bytes=new Uint8Array(input),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const tag=offset=>String.fromCharCode(...bytes.subarray(offset,offset+4));
 if(bytes.length<12||tag(0)!=='RIFF'||tag(8)!=='WEBP')throw new Error('Invalid processing WebP');
 const frames=[];
 for(let pos=12;pos+8<=bytes.length;){const length=view.getUint32(pos+4,true),end=pos+8+length+(length%2);if(end>bytes.length)throw new Error('Truncated processing WebP');if(tag(pos)==='ANMF')frames.push({pos,end});pos=end;}
 if(frames.length!==240)return bytes;
 const last=frames[frames.length-1],result=new Uint8Array(bytes.length-(last.end-last.pos));
 result.set(bytes.subarray(0,last.pos));result.set(bytes.subarray(last.end),last.pos);
 new DataView(result.buffer).setUint32(4,result.length-8,true);
 return result;
}
