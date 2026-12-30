// QR Code version 6, error correction L, byte mode, mask 0.
export function qrSvg(text) {
  const bytes = Buffer.from(text, "utf8");
  if (bytes.length > 134) throw Error("Account label is too long.");
  const bits = [];
  const append = (n, count) => { for (let i = count - 1; i >= 0; i--) bits.push((n >>> i) & 1); };
  append(4, 4); append(bytes.length, 8);
  for (const b of bytes) append(b, 8);
  append(0, Math.min(4, 1088 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a,b) => a*2+b, 0));
  for (let i = 0; data.length < 136; i++) data.push(i % 2 ? 0x11 : 0xec);
  const mul = (a,b) => {
    let out = 0;
    while (b) { if (b & 1) out ^= a; a <<= 1; if (a & 256) a ^= 0x11d; b >>>= 1; }
    return out;
  };
  let generator = [1], root = 1;
  for (let i = 0; i < 18; i++) {
    const next = Array(generator.length + 1).fill(0);
    generator.forEach((v,j) => { next[j] ^= v; next[j+1] ^= mul(v,root); });
    generator = next; root = mul(root,2);
  }
  function parity(block) {
    const work = [...block, ...Array(18).fill(0)];
    for (let i = 0; i < block.length; i++) {
      const factor = work[i];
      for (let j = 0; j < generator.length; j++) work[i+j] ^= mul(generator[j],factor);
    }
    return work.slice(-18);
  }
  const blocks = [data.slice(0,68),data.slice(68)];
  const ecc = blocks.map(parity), stream = [];
  for (let i=0;i<68;i++) for (const block of blocks) stream.push(block[i]);
  for (let i=0;i<18;i++) for (const block of ecc) stream.push(block[i]);
  const size = 41;
  const grid = Array.from({length:size},()=>Array(size).fill(null));
  const put = (x,y,v) => { if(x>=0 && y>=0 && x<size && y<size) grid[y][x]=!!v; };
  function finder(cx,cy) {
    for(let y=-4;y<=4;y++) for(let x=-4;x<=4;x++) {
      const d=Math.max(Math.abs(x),Math.abs(y)); put(cx+x,cy+y,d!==2 && d!==4);
    }
  }
  finder(3,3); finder(size-4,3); finder(3,size-4);
  for(let i=8;i<size-8;i++) { put(i,6,i%2===0); put(6,i,i%2===0); }
  for(let y=-2;y<=2;y++) for(let x=-2;x<=2;x++) put(34+x,34+y,Math.max(Math.abs(x),Math.abs(y))!==1);
  const format = 0x77c4;
  const bit = i => (format >>> i) & 1;
  for(let i=0;i<=5;i++) put(8,i,bit(i));
  put(8,7,bit(6)); put(8,8,bit(7)); put(7,8,bit(8));
  for(let i=9;i<15;i++) put(14-i,8,bit(i));
  for(let i=0;i<8;i++) put(size-1-i,8,bit(i));
  for(let i=8;i<15;i++) put(8,size-15+i,bit(i));
  put(8,size-8,true);
  let index=0, up=true;
  for(let right=size-1;right>=1;right-=2) {
    if(right===6) right=5;
    for(let v=0;v<size;v++) {
      const y=up ? size-1-v : v;
      for(let j=0;j<2;j++) {
        const x=right-j;
        if(grid[y][x]!==null) continue;
        const value=index<stream.length*8 ? (stream[index>>>3] >>> (7-(index&7))) & 1 : 0;
        put(x,y,Boolean(value)^((x+y)%2===0)); index++;
      }
    }
    up=!up;
  }
  let path="";
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) if(grid[y][x]) path += `M${x+4} ${y+4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 49 49" width="490" height="490" shape-rendering="crispEdges"><path fill="white" d="M0 0h49v49H0z"/><path fill="black" d="${path}"/></svg>`;
}
