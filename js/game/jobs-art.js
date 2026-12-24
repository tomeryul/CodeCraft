"use strict";
/* =====================================================================
   The town's places of work: what they look like (jobs.js has the rules)
   ---------------------------------------------------------------------
   The same light as everything on the map: one sun in the north-west, a lit
   side and a shaded one, no outlines. Every picture is an SVG painted once
   into a canvas three times its size and kept.

   A picture stands with its FOOT (a share of its height) on the ground, and
   `put` sets it on a tile: its middle on the tile's middle, its foot near the
   tile's bottom edge.
   ===================================================================== */
(function(){
const grad=(id,stops,l)=>`<linearGradient id="${id}" x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}">${stops.map(s=>`<stop offset="${s[0]}" stop-color="${s[1]}"/>`).join("")}</linearGradient>`;
const G={
  wd:grad("wd",[[0,"#e3ae6c"],[.5,"#c98a4a"],[1,"#9c6230"]],[0,0,0,1]),
  soil:grad("soil",[[0,"#6b4022"],[1,"#4d2a14"]],[0,0,0,1]),
  dry:grad("dry",[[0,"#cda36a"],[1,"#b1824a"]],[0,0,0,1]),
  lf:grad("lf",[[0,"#a2e874"],[.4,"#62c455"],[1,"#2f9148"]],[.1,0,.9,1]),
  ld:grad("ld",[[0,"#d9cf7a"],[.5,"#b9a94c"],[1,"#8c7a34"]],[.1,0,.9,1]),
  or:grad("or",[[0,"#ffc48a"],[.45,"#ff9548"],[1,"#d9682a"]],[.1,0,.9,1]),
  red:grad("red",[[0,"#ff9aa6"],[.5,"#ff5d73"],[1,"#cf3452"]],[.1,0,.9,1]),
  blue:grad("blue",[[0,"#a9dcff"],[.5,"#5ab8ff"],[1,"#2c7fd6"]],[.1,0,.9,1]),
  yellow:grad("yellow",[[0,"#fff0a8"],[.5,"#ffd34f"],[1,"#eda42a"]],[.1,0,.9,1]),
  green:grad("green",[[0,"#b2f5b0"],[.5,"#5fdb74"],[1,"#2fa650"]],[.1,0,.9,1]),
  purple:grad("purple",[[0,"#d9c3ff"],[.5,"#b184ff"],[1,"#7c4fd6"]],[.1,0,.9,1]),
  wl:grad("wl",[[0,"#fffaf0"],[.6,"#f7e6c8"],[1,"#e3c89d"]],[0,0,.5,1]),
  nv:grad("nv",[[0,"#5a5196"],[.5,"#3a3270"],[1,"#241d4d"]],[0,0,.6,1]),
  wt:grad("wt",[[0,"#ffffff"],[1,"#e2daf3"]],[0,0,.5,1])
};
const f=k=>`fill="url(#${k})"`;
const S={};
const pic=(name,w,h,body)=>{
  const used=Object.keys(G).filter(k=>body.includes("url(#"+k+")")).map(k=>G[k]).join("");
  S[name]={w,h,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${w*3}" height="${h*3}" viewBox="0 0 ${w} ${h}"><defs>${used}</defs>${body}</svg>`};
};

/* ---- the field: a raised bed with earth in it, 60x52 ---- */
const bed=(earth,on)=>`<rect x="3" y="8" width="54" height="42" rx="7" fill="rgba(30,44,12,.28)"/><rect x="2" y="4" width="54" height="42" rx="7" ${f("wd")}/><rect x="2" y="38" width="54" height="8" rx="4" fill="#7a4720" opacity=".55"/><rect x="6.5" y="8" width="45" height="31" rx="4" ${f(earth)}/>${on}`;
pic("bedwet",60,52,bed("soil",`<path d="M10 17H48M10 25H48M10 33H48" stroke="#432512" stroke-width="2.2" stroke-linecap="round" opacity=".5"/><g fill="#8fd6ff" opacity=".85"><circle cx="14" cy="13" r="1.3"/><circle cx="44" cy="21" r="1.4"/><circle cx="27" cy="29" r="1.2"/><circle cx="46" cy="34" r="1.2"/><circle cx="12" cy="29" r="1.1"/></g>`));
pic("beddry",60,52,bed("dry",`<path d="M12 14l6 4-2 6 7 3M34 11l-3 6 6 4-2 6M46 20l-5 5 4 6M14 33l6-3 5 5M31 36l4-4" stroke="#8a5f33" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`));
/* what grows in it, 48x48, its foot at 44; the second of each is thirsty */
const carrot=(leaf,thirsty)=>`<g transform="translate(24 44)${thirsty?" scale(1 .72)":""}"><path d="M-7 -8Q0 -12 7 -8Q5 4 0 6Q-5 4 -7 -8Z" ${f("or")}/><path d="M-4 -5h4M-1 -1h4" stroke="#c45a1e" stroke-width="1" opacity=".6"/>${thirsty?`<path d="M0 -9Q-10 -22 -17 -12M0 -9Q-3 -26 -8 -22M0 -9Q10 -22 17 -11M0 -9Q4 -26 9 -21" stroke="#a99a45" stroke-width="3.4" fill="none" stroke-linecap="round"/>`:`<path d="M0 -8Q-12 -18 -13 -31Q-3 -26 0 -8M0 -8Q12 -18 13 -31Q3 -26 0 -8M0 -8Q-5 -24 0 -38Q5 -24 0 -8" ${f(leaf)}/><path d="M-10 -26Q-5 -20 -1 -11M10 -26Q5 -20 1 -11" stroke="#2f8a35" stroke-width="1" fill="none" opacity=".6"/>`}</g>`;
const pumpkin=thirsty=>`<g transform="translate(24 44)"${thirsty?' opacity=".92"':""}><path d="M-15 -2Q-22 -10 -14 -15Q-6 -12 -8 -3ZM14 -3Q22 -12 13 -17Q6 -12 9 -3Z" ${f(thirsty?"ld":"lf")}/><ellipse cx="-7" cy="-10" rx="9" ry="11" ${f("or")}/><ellipse cx="7" cy="-10" rx="9" ry="11" fill="#d9682a"/><ellipse cx="7" cy="-10.6" rx="8.6" ry="10.6" ${f("or")}/><ellipse cx="0" cy="-10" rx="7.6" ry="12" ${f("or")}/><path d="M-1 -21Q-2 -27 4 -29" stroke="${thirsty?"#8c7a34":"#4d8a30"}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M-10 -15Q-8 -18 -5 -18" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round" fill="none"/></g>`;
const tomato=thirsty=>`<g transform="translate(24 45)">${thirsty?`<path d="M0 0Q1 -14 -8 -24M0 -12Q8 -18 14 -10" stroke="#8a7a3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-8 -24q-9 -1 -12 8q9 2 12 -8ZM14 -10q6 4 3 11q-8 -3 -3 -11Z" ${f("ld")}/><circle cx="-2" cy="-10" r="4" fill="#c97a5a"/>`:`<path d="M0 0V-24" stroke="#3f7f2c" stroke-width="3" stroke-linecap="round"/><circle cx="-9" cy="-16" r="10" ${f("lf")}/><circle cx="9" cy="-15" r="10" ${f("lf")}/><circle cx="0" cy="-27" r="11" ${f("lf")}/><circle cx="-9" cy="-12" r="5" ${f("red")}/><circle cx="8" cy="-19" r="5" ${f("red")}/><circle cx="-2" cy="-28" r="4.6" ${f("red")}/><circle cx="9" cy="-7" r="4.4" ${f("red")}/><g fill="#fff" opacity=".7"><circle cx="-10.6" cy="-13.6" r="1.3"/><circle cx="6.4" cy="-20.6" r="1.3"/><circle cx="-3.4" cy="-29.4" r="1.2"/></g>`}</g>`;
[carrot,pumpkin,tomato].forEach((p,i)=>{
  const at=i===0?[p("lf"),p("lf",1)]:[p(),p(1)];
  pic("plant"+i,48,48,at[0]); pic("plant"+i+"d",48,48,at[1]);
});

/* ---- the yard: planks and crates. A colour is also a number of dots, one
   for the first crate, two for the second: some children cannot tell the
   colours apart, and 📖 Read answers with the same number. ---- */
const COL=["red","blue","yellow","green","purple"], INK=["#8c1730","#12508f","#8f5a06","#12602b","#482391"];
const dots=(n,cx,cy,gap,r,c)=>Array.from({length:n},(_,i)=>`<circle cx="${(cx+(i-(n-1)/2)*gap).toFixed(1)}" cy="${cy}" r="${r}" fill="${c}"/>`).join("");
const plank=(c,i)=>`<rect x="4" y="5" width="40" height="12" rx="3" ${f(c)}/><rect x="4" y="13" width="40" height="4.6" rx="2.3" fill="#3a1a10" opacity=".25"/><path d="M8 7.6H38" stroke="#fff" stroke-width="1.5" opacity=".55" stroke-linecap="round"/>${dots(i+1,24,11.4,5.4,1.7,INK[i])}`;
COL.forEach((c,i)=>{
  pic("plank"+i,48,24,`<ellipse cx="25" cy="19" rx="20" ry="3.4" fill="rgba(10,8,20,.35)"/>`+plank(c,i));
  pic("held"+i,48,24,plank(c,i));
  pic("crate"+i,60,54,`<ellipse cx="30" cy="48" rx="25" ry="5" fill="rgba(24,40,10,.26)"/><path d="M10 15H50L54 21H6Z" fill="#5a3319"/><rect x="14" y="9" width="32" height="6" rx="2" ${f(c)}/><rect x="17" y="14" width="28" height="6" rx="2" ${f(c)}/><path d="M6 21H54L50 48Q30 51 10 48Z" ${f("wd")}/><path d="M6 21H54L52.4 32H7.6Z" ${f(c)}/><path d="M8.9 40H51.1" stroke="#7a4720" stroke-width="1.6" opacity=".6"/>${dots(i+1,30,26.6,7,2.3,INK[i])}`);
});

/* ---- the post: a little house for each number, 64x72, its foot at 66 ---- */
const HOUSE=["red","blue","yellow","green","purple","or"];
HOUSE.forEach((c,i)=>pic("house"+i,64,72,`<ellipse cx="33" cy="66" rx="27" ry="4.6" fill="rgba(24,40,10,.28)"/><path d="M11 34H53V63Q53 66 50 66H14Q11 66 11 63Z" ${f("wl")}/><path d="M44 34H53V63Q53 66 50 66H44Z" fill="#c9a878" opacity=".45"/><path d="M5 37L28 11Q32 7 36 11L59 37Q60 41 55 41H9Q4 41 5 37Z" ${f(c)}/><path d="M36 11L59 37Q60 41 55 41H44L32 9Q34 9 36 11Z" fill="#2a1030" opacity=".16"/><rect x="25" y="52" width="14" height="14" rx="5" ${f("wd")}/><circle cx="32" cy="36" r="11.4" fill="rgba(60,30,60,.22)"/><circle cx="32" cy="35" r="11" fill="#fffdf7"/>`));
pic("mail",60,56,`<ellipse cx="30" cy="50" rx="24" ry="5" fill="rgba(24,40,10,.26)"/><g transform="translate(12 10) rotate(-12 13 10)"><rect width="22" height="15" rx="2.5" ${f("wt")}/><path d="M1 2L11 9L21 2" fill="none" stroke="#a99ccf" stroke-width="1.5"/></g><g transform="translate(28 9) rotate(10 11 8)"><rect width="22" height="15" rx="2.5" ${f("wt")}/><path d="M1 2L11 9L21 2" fill="none" stroke="#a99ccf" stroke-width="1.5"/></g><path d="M8 26H52L49 49Q30 53 11 49Z" ${f("nv")}/><path d="M8 26H52L51 32H9Z" fill="#7a6fc0"/><rect x="24" y="36" width="12" height="8.6" rx="1.8" ${f("wt")}/><path d="M24.8 37.2L30 41L35.2 37.2" fill="none" stroke="#a99ccf" stroke-width="1.2"/>`);
pic("letter",34,26,`<rect x="2.5" y="3.5" width="30" height="21" rx="3.4" fill="#b9abd9"/><rect x="2" y="2" width="30" height="21" rx="3.4" ${f("wt")}/><path d="M3 4L17 14L31 4" fill="none" stroke="#a99ccf" stroke-width="1.7" stroke-linejoin="round"/>`);

/* ---------------- kept canvases ---------------- */
const RES3=3, kept={}, imgs={};
function img(name){
  if(!imgs[name]){const i=imgs[name]=new Image();i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(S[name].svg);}
  return imgs[name];
}
/* a picture as a canvas; `no` is a number written on it (a house's, a letter's) */
function get(name,no){
  const id=no==null?name:name+"#"+no;
  let c=kept[id];
  if(!c){
    const s=S[name]; if(!s)return null;
    c=kept[id]=document.createElement("canvas");
    c.lw=s.w;c.lh=s.h;c.width=s.w*RES3;c.height=s.h*RES3;
    const i=img(name), g=c.getContext("2d"), draw=()=>{
      g.drawImage(i,0,0,c.width,c.height);
      if(no==null)return;
      const house=name[0]==="h", cx=house?32:17, cy=house?35.8:15;
      g.setTransform(RES3,0,0,RES3,0,0);
      if(!house){g.fillStyle="#fffdf7";g.beginPath();g.arc(cx,cy-.6,7.6,0,7);g.fill();}
      g.font='bold '+(house?(no>9?13:15):(no>9?10:12))+'px "Fredoka",sans-serif';g.textAlign="center";g.textBaseline="middle";
      g.fillStyle=house?"#3b2a5c":"#c9304c";g.fillText(no,cx,cy);
    };
    if(i.complete&&i.naturalWidth)draw();else i.addEventListener("load",draw,{once:true});
  }
  return c;
}
/* set a picture on tile (x,y) of the world: `s` its size, `dy` how far up from
   the tile's own ground line it stands, `foot` where its foot is */
function put(g,name,x,y,s,foot,dy,no){
  const c=get(name,no); if(!c)return;
  const w=c.lw*s,h=c.lh*s;
  g.drawImage(c,(x+.5)*48-w/2,(y+.94)*48-h*foot-(dy||0),w,h);
}
/* what a robot carries, in the rig's own space, its middle at (0,0) */
function item(g,kind){
  const [k,v]=kind.split(":");
  const c=k==="plank"?get("held"+v):get("letter",v);
  if(c)g.drawImage(c,-c.lw/2,-c.lh/2,c.lw,c.lh);
}
Object.keys(S).forEach(img);
window.CC_JOBS={COL,HOUSES:HOUSE.length,has:n=>!!S[n],get,put,item,svg:n=>S[n]?S[n].svg:"",
  ready(fn){
    const wait=Object.keys(S).map(img).filter(i=>!(i.complete&&i.naturalWidth));
    if(!wait.length)return true;
    let n=wait.length;const one=()=>{if(--n===0&&fn)fn();};
    wait.forEach(i=>{i.addEventListener("load",one,{once:true});i.addEventListener("error",one,{once:true});});
    return false;
  }};
})();
