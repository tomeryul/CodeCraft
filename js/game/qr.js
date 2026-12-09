"use strict";
/* =====================================================================
   QR codes, drawn here
   ---------------------------------------------------------------------
   📤 Send to a friend shows the level as a QR code, and the game has one
   external domain (Supabase) and no build step, so a QR library from a
   CDN is out and one in node_modules would never reach the page. This is
   the standard (ISO/IEC 18004) encoder, byte mode only — a link is all it
   ever carries — after Project Nayuki's reference implementation.

   ccQR(text) → {size, dark(x,y)} or null when the text will not fit in
   the largest code (2953 bytes at level L). ccQRSvg(text) → an <svg>
   string: one path, dark modules on a light ground with the four-module
   quiet zone a camera needs.

   test/share.js reads every code back — format bits, masking, the
   interleaved blocks and their Reed-Solomon checks — and decodes the text
   again, so a mistake in a table here fails there, not in a friend's
   camera.
   ===================================================================== */
(function(){
if(window.ccQR)return;

/* per error-correction level (L, M, Q, H), indexed by version 1..40 */
const ECC_PER_BLOCK=[
  [-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
  [-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
  [-1,13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
  [-1,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30]];
const BLOCKS=[
  [-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
  [-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],
  [-1,1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68],
  [-1,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]];
const FORMAT_BITS=[1,0,3,2];   // L M Q H, as the format field spells them

function rawModules(ver){
  let r=(16*ver+128)*ver+64;
  if(ver>=2){const n=Math.floor(ver/7)+2; r-=(25*n-10)*n-55; if(ver>=7)r-=36;}
  return r;
}
function dataCodewords(ver,ecl){
  return Math.floor(rawModules(ver)/8)-ECC_PER_BLOCK[ecl][ver]*BLOCKS[ecl][ver];
}
function alignPos(ver){
  if(ver===1)return [];
  const n=Math.floor(ver/7)+2, size=ver*4+17;
  const step=Math.floor((ver*8+n*3+5)/(n*4-4))*2;
  const out=[6];
  for(let p=size-7;out.length<n;p-=step)out.splice(1,0,p);
  return out;
}

/* ---- Reed-Solomon over GF(256), polynomial 0x11D ---- */
function gfMul(x,y){
  let z=0;
  for(let i=7;i>=0;i--){ z=(z<<1)^((z>>>7)*0x11D); z^=((y>>>i)&1)*x; }
  return z;
}
function rsDivisor(deg){
  const r=new Array(deg).fill(0); r[deg-1]=1;
  let root=1;
  for(let i=0;i<deg;i++){
    for(let j=0;j<deg;j++){ r[j]=gfMul(r[j],root); if(j+1<deg)r[j]^=r[j+1]; }
    root=gfMul(root,2);
  }
  return r;
}
function rsRemainder(data,div){
  const r=new Array(div.length).fill(0);
  for(const b of data){
    const f=b^r.shift(); r.push(0);
    for(let i=0;i<div.length;i++)r[i]^=gfMul(div[i],f);
  }
  return r;
}

function utf8(s){
  if(typeof TextEncoder!=="undefined")return Array.from(new TextEncoder().encode(s));
  return Array.from(unescape(encodeURIComponent(s)),c=>c.charCodeAt(0));
}

/* Level M while the code stays small enough for a phone camera across a
   room; past version 20 the extra modules are worth more than the extra
   correction, and a screen is not a scratched sticker. */
function pick(len){
  for(const ecl of [1,0]){
    for(let v=1;v<=40;v++){
      const cc=v<10?8:16, need=4+cc+8*len;
      if(need<=dataCodewords(v,ecl)*8){
        if(ecl===1&&v>20)break;
        return {ver:v,ecl};
      }
    }
  }
  return null;
}

function encode(text,forceMask){
  const bytes=utf8(String(text));
  const vp=pick(bytes.length); if(!vp)return null;
  const ver=vp.ver, ecl=vp.ecl, size=ver*4+17;
  /* ---- the bit stream: byte mode, count, data, terminator, padding ---- */
  const bits=[];
  const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1);};
  put(4,4); put(bytes.length,ver<10?8:16);
  for(const b of bytes)put(b,8);
  const cap=dataCodewords(ver,ecl)*8;
  put(0,Math.min(4,cap-bits.length));
  put(0,(8-bits.length%8)%8);
  for(let pad=0xEC;bits.length<cap;pad^=0xEC^0x11)put(pad,8);
  const data=[];
  for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=(b<<1)|bits[i+j];data.push(b);}
  /* ---- split into blocks, add the correction, interleave ---- */
  const nb=BLOCKS[ecl][ver], el=ECC_PER_BLOCK[ecl][ver], raw=Math.floor(rawModules(ver)/8);
  const nShort=nb-raw%nb, shortLen=Math.floor(raw/nb), div=rsDivisor(el);
  const blocks=[];
  for(let i=0,k=0;i<nb;i++){
    const d=data.slice(k,k+shortLen-el+(i<nShort?0:1)); k+=d.length;
    const e=rsRemainder(d,div);
    if(i<nShort)d.push(0);
    blocks.push(d.concat(e));
  }
  const words=[];
  for(let i=0;i<blocks[0].length;i++)
    for(let j=0;j<blocks.length;j++)
      if(i!==shortLen-el||j>=nShort)words.push(blocks[j][i]);
  /* ---- the matrix ---- */
  const M=[],F=[];
  for(let y=0;y<size;y++){M.push(new Array(size).fill(false));F.push(new Array(size).fill(false));}
  const fn=(x,y,d)=>{M[y][x]=d;F[y][x]=true;};
  for(let i=0;i<size;i++){fn(6,i,i%2===0);fn(i,6,i%2===0);}
  const finder=(cx,cy)=>{
    for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
      const d=Math.max(Math.abs(dx),Math.abs(dy)), x=cx+dx, y=cy+dy;
      if(x>=0&&x<size&&y>=0&&y<size)fn(x,y,d!==2&&d!==4);
    }
  };
  finder(3,3);finder(size-4,3);finder(3,size-4);
  const ap=alignPos(ver), na=ap.length;
  for(let i=0;i<na;i++)for(let j=0;j<na;j++){
    if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0))continue;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)
      fn(ap[i]+dx,ap[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
  }
  const format=mask=>{
    const d=(FORMAT_BITS[ecl]<<3)|mask;
    let r=d; for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);
    const b=((d<<10)|r)^0x5412, bit=i=>((b>>>i)&1)!==0;
    for(let i=0;i<=5;i++)fn(8,i,bit(i));
    fn(8,7,bit(6));fn(8,8,bit(7));fn(7,8,bit(8));
    for(let i=9;i<15;i++)fn(14-i,8,bit(i));
    for(let i=0;i<8;i++)fn(size-1-i,8,bit(i));
    for(let i=8;i<15;i++)fn(8,size-15+i,bit(i));
    fn(8,size-8,true);
  };
  format(0);   // reserves the format area before the data goes round it
  if(ver>=7){
    let r=ver; for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);
    const b=(ver<<12)|r;
    for(let i=0;i<18;i++){
      const d=((b>>>i)&1)!==0, a=size-11+i%3, c=Math.floor(i/3);
      fn(a,c,d);fn(c,a,d);
    }
  }
  let n=0;
  for(let right=size-1;right>=1;right-=2){
    if(right===6)right=5;
    for(let v=0;v<size;v++)for(let j=0;j<2;j++){
      const x=right-j, up=((right+1)&2)===0, y=up?size-1-v:v;
      if(!F[y][x]&&n<words.length*8){M[y][x]=((words[n>>>3]>>>(7-(n&7)))&1)!==0;n++;}
    }
  }
  const MASKS=[
    (x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,
    (x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,
    (x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const apply=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!F[y][x]&&MASKS[m](x,y))M[y][x]=!M[y][x];};
  let mask=forceMask;
  if(mask==null){
    let best=Infinity;
    for(let m=0;m<8;m++){
      apply(m);format(m);
      const p=penalty(M,size);
      if(p<best){best=p;mask=m;}
      apply(m);   // XOR undoes itself
    }
  }
  apply(mask);format(mask);
  return {size,ver,ecl:"LMQH"[ecl],mask,dark:(x,y)=>M[y][x]};
}

/* the standard's four penalty rules, which pick the mask that a camera
   finds easiest: long runs, 2×2 blocks, things that look like a finder,
   and too much of one colour */
function penalty(M,size){
  let p=0, dark=0;
  const line=get=>{
    let run=1;
    for(let i=1;i<=size;i++){
      if(i<size&&get(i)===get(i-1))run++;
      else{ if(run>=5)p+=3+(run-5); run=1; }
    }
    for(let i=0;i+11<=size;i++){
      const s=[];for(let k=0;k<11;k++)s.push(get(i+k)?1:0);
      const t=s.join("");
      if(t==="10111010000"||t==="00001011101")p+=40;
    }
  };
  for(let y=0;y<size;y++)line(i=>M[y][i]);
  for(let x=0;x<size;x++)line(i=>M[i][x]);
  for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){
    const c=M[y][x];
    if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(M[y][x])dark++;
  const total=size*size;
  p+=(Math.ceil(Math.abs(dark*20-total*10)/total)-1)*10;
  return p;
}

/* one path, a run of dark modules per segment: a version-15 code is ~80
   segments a row instead of a node per module */
function svg(text,label){
  const q=encode(text); if(!q)return null;
  const Z=4, W=q.size+Z*2;
  let d="";
  for(let y=0;y<q.size;y++){
    let x=0;
    while(x<q.size){
      if(!q.dark(x,y)){x++;continue;}
      let e=x; while(e<q.size&&q.dark(e,y))e++;
      d+="M"+(x+Z)+" "+(y+Z)+"h"+(e-x)+"v1h-"+(e-x)+"z";
      x=e;
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+W+'" shape-rendering="crispEdges"'+
    ' role="img" aria-label="'+String(label||"QR code").replace(/[<>&"]/g,"")+'">'+
    '<rect width="'+W+'" height="'+W+'" fill="#fff"/><path fill="#14102a" d="'+d+'"/></svg>';
}

window.ccQR=encode;
window.ccQRSvg=svg;
window.ccQRTables={ECC_PER_BLOCK,BLOCKS,alignPos,rawModules,dataCodewords,rsDivisor,rsRemainder,gfMul};
})();
