"use strict";
/* =====================================================================
   The village's six buildings, big: three tiles wide and two deep
   ---------------------------------------------------------------------
   They used to be icons on one tile each, smaller than the house, and a
   thing thirty logs and a night went into looked like a sticker. So each
   is a picture of its own now, drawn on a square of 168 by 164 where ONE
   UNIT IS ONE PIXEL OF THE WORLD: feet at y=150, the middle at x=84.

   Each is drawn as PARTS (walls, roof, door ...), in the order they lie on
   one another. The map puts all of them together into one picture; the
   workshop (workshop.js) puts them up one at a time, as the player writes
   the line that makes each. So what a child makes there is what stands on
   the map, for everybody the same.

   The same sun, the same gradients and no outlines, like everything in
   js/sprites.js: `url(#cg-...)` is the one <svg id="ccDefs"> of the page,
   and a picture for a canvas carries a copy of the ones it uses.
   ===================================================================== */
(function(){
const W=168, H=164, FOOT=150, MID=84;
const fil=k=>k==="none"||k[0]==="#"||k.startsWith("rgba")?'fill="'+k+'"':'fill="url(#cg-'+k+')"';
const R=(x,y,w,h,r,k,more)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" '+fil(k)+' '+(more||"")+'/>';
const P=(d,k,more)=>'<path d="'+d+'" '+fil(k)+' '+(more||"")+'/>';
const L=(d,c,w,o)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"'+(o==null?"":' opacity="'+o+'"')+'/>';
const C=(x,y,r,k)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+fil(k)+'/>';
const sh=(x,y,a,b,o)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="rgba(20,28,10,'+(o||.24)+')"/>';
const each=(a,f)=>a.map(f).join("");
/* a picture out of js/sprites.js set down in here, w wide with its foot at (x,y) */
function guest(n,x,y,w){
  const s=window.CC_SPRITES&&CC_SPRITES.art(n); if(!s)return "";
  const tall=/viewBox="0 0 48 64"/.test(s), h=w*(tall?4/3:1);
  return s.replace("<svg ",'<svg x="'+(x-w/2)+'" y="'+(y-h*(tall?60/64:.9))+'" width="'+w+'" height="'+h+'" ');
}

/* ---- what buildings share ---- */
const win=(x,y,w,h,k)=>R(x-2,y-2,w+4,h+4,3,"#fffaf0")+R(x,y,w,h,2,k||"glass")+
  L("M"+(x+w/2)+" "+y+"V"+(y+h)+"M"+x+" "+(y+h/2)+"H"+(x+w),"#fffaf0",1.8)+
  L("M"+(x+2.5)+" "+(y+h*.42)+"L"+(x+w*.36)+" "+(y+2.5),"#fff",1.8,.75)+R(x-3.5,y+h+1.5,w+7,3.4,1.6,"#e8cfa2");
/* a double door a robot fits through */
function door(x,y,w,h,k){
  const r=w/2;
  return P("M"+(x-3)+" "+(y+h)+"V"+(y+r)+"Q"+(x-3)+" "+(y-3)+" "+(x+w/2)+" "+(y-3)+"Q"+(x+w+3)+" "+(y-3)+" "+(x+w+3)+" "+(y+r)+"V"+(y+h)+"Z","#fff4de")+
    P("M"+x+" "+(y+h)+"V"+(y+r)+"Q"+x+" "+y+" "+(x+w/2)+" "+y+"Q"+(x+w)+" "+y+" "+(x+w)+" "+(y+r)+"V"+(y+h)+"Z",k)+
    L("M"+(x+w/2)+" "+(y+1)+"V"+(y+h),"#3a2210",1.4,.7)+
    L("M"+(x+w*.25)+" "+(y+r*.7)+"V"+(y+h-3)+"M"+(x+w*.75)+" "+(y+r*.7)+"V"+(y+h-3),"#3a2210",1,.35)+
    C(x+w/2-3.4,y+h*.6,1.5,"#ffe59a")+C(x+w/2+3.4,y+h*.6,1.5,"#ffe59a");
}
const lamp=(x,y)=>L("M"+x+" "+(y-5)+"v3","#5a4a3a",1.6)+R(x-3.4,y-2,6.8,8.4,2.4,"lamp")+R(x-4,y-3.4,8,2.4,1,"#5a4a3a");
const flag=(x,y,h,k)=>L("M"+x+" "+y+"v"+h,"#8a6a45",2.2)+P("M"+(x+.8)+" "+(y+.6)+"q8 -3 17 3q-8 2 -17 7Z",k);
const crate=(x,y,s)=>R(x,y,s,s,2,"wood")+
  L("M"+(x+2)+" "+(y+2)+"L"+(x+s-2)+" "+(y+s-2)+"M"+(x+s-2)+" "+(y+2)+"L"+(x+2)+" "+(y+s-2),"#8a5528",1.6,.6)+
  '<rect x="'+(x+.8)+'" y="'+(y+.8)+'" width="'+(s-1.6)+'" height="'+(s-1.6)+'" rx="1.6" fill="none" stroke="#8a5528" stroke-width="1.6" opacity=".75"/>'+
  L("M"+(x+2)+" "+(y+1)+"H"+(x+s-3),"#ffe4b8",1.2,.8);
const barrel=(x,y,w,h)=>P("M"+(x+1.5)+" "+y+"H"+(x+w-1.5)+"Q"+(x+w+2)+" "+(y+h/2)+" "+(x+w-1.5)+" "+(y+h)+"H"+(x+1.5)+"Q"+(x-2)+" "+(y+h/2)+" "+(x+1.5)+" "+y+"Z","wood")+
  L("M"+x+" "+(y+h*.25)+"H"+(x+w)+"M"+x+" "+(y+h*.75)+"H"+(x+w),"#6d7288",1.8,.9)+
  '<ellipse cx="'+(x+w/2)+'" cy="'+y+'" rx="'+(w/2-1.4)+'" ry="2.2" fill="#8a5528"/>';
const logEnd=(x,y,r)=>C(x,y,r,"#8a552a")+C(x,y,r*.86,"#f2cd96")+
  '<circle cx="'+x+'" cy="'+y+'" r="'+r*.52+'" fill="none" stroke="#c98d4b" stroke-width="1.1"/>'+C(x,y,r*.18,"#c98d4b");
const bush=(x,y)=>'<g transform="translate('+x+' '+y+') scale(.95)">'+P("M-9 0a6 6 0 0 1 2-9a7 7 0 0 1 13-1a6 6 0 0 1 4 10Z","leaf")+C(-3,-8,2.6,"lit")+C(3.4,-9.4,2,"lit")+"</g>";
function star(x,y,r,k){
  let d="";
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5, q=i%2?r*.44:r; d+=(i?"L":"M")+(x+Math.cos(a)*q).toFixed(1)+" "+(y+Math.sin(a)*q).toFixed(1);}
  return P(d+"Z",k);
}
/* a roof seen from the front: rows of tiles that step */
function tiles(x0,x1,y0,y1,inn,rows,k,line,hi){
  let s=P("M"+(x0+inn)+" "+y0+"H"+(x1-inn)+"Q"+(x1-inn+3)+" "+y0+" "+(x1-inn+4.5)+" "+(y0+3)+"L"+x1+" "+(y1-3)+"Q"+(x1+1)+" "+y1+" "+(x1-3)+" "+y1+
    "H"+(x0+3)+"Q"+(x0-1)+" "+y1+" "+x0+" "+(y1-3)+"L"+(x0+inn-4.5)+" "+(y0+3)+"Q"+(x0+inn-3)+" "+y0+" "+(x0+inn)+" "+y0+"Z",k);
  for(let i=1;i<rows;i++){
    const t=i/rows, y=y0+(y1-y0)*t, a=x0+inn*(1-t), b=x1-inn*(1-t), n=Math.round((b-a)/10), w=(b-a)/n;
    let d="M"+a+" "+y; for(let j=0;j<n;j++)d+="q"+w/2+" 3.6 "+w+" 0";
    s+=L(d,line,1.5,.5);
  }
  return s+L("M"+(x0+inn+4)+" "+(y0+3.4)+"H"+(x0+(x1-x0)*.56),hi,2.6,.75)+
    P("M"+(x0+1)+" "+(y1-5)+"L"+x0+" "+(y1-3)+"Q"+(x0-1)+" "+y1+" "+(x0+3)+" "+y1+"H"+(x1-3)+"Q"+(x1+1)+" "+y1+" "+x1+" "+(y1-3)+"L"+(x1-1)+" "+(y1-5)+"Z",line,'opacity=".55"');
}

/* ---------------- the six, part by part ----------------
   A[building] is [part, picture] from the back to the front. A part that can
   come out wrong in the workshop has its wrong looks in ALT, by the name the
   workshop's own table asks for. */
const A={}, ALT={}, PLAN={};

/* the builders' camp: a tent to walk into, a small one, a flag, a fire */
const tent2=(l,d,in1,in2)=>P("M118 78Q121 74 124 78L160 146Q162 150 157 150H86Q82 150 84 146Z",l)+P("M121 76Q122.5 76 124 78L160 146Q162 150 157 150H121Z",d)+
  P("M121 104L134 150H108Z","dark")+P("M121 104L108 150H101Q115 128 121 104Z",in1)+P("M121 104L134 150H141Q127 128 121 104Z",in2);
const campfire=(x,y)=>'<g transform="translate('+(x-146)+' '+(y-150)+')">'+sh(146,155,15,3.6,.25)+L("M136 155L156 149M136 149L156 155","#7a4a22",4.6)+
  P("M146 128Q157 138 154 146Q152 153 146 153Q140 153 138 146Q136 139 142 136Q143 140 145 140Q147 134 146 128Z","fire")+
  P("M146 139Q151 145 149.5 149Q148 152 146 152Q143 152 142.6 148Q142.6 145 146 139Z","#fff2a8")+"</g>";
A.camp=[
  ["shade",sh(84,150,76,8)],
  ["flag",flag(74,6,24,"gold")],
  ["tent2",tent2("tentl","tentd","#ffd9a4","#e58a46")],
  ["tent",P("M70 28Q74 22 78 28L136 143Q139 150 132 150H16Q9 150 12 143Z","tentl")+P("M74 25Q76.5 25 78 28L136 143Q139 150 132 150H74Z","tentd")+
    P("M48 72.4L74 66L100 72.4L105.4 83L74 75.4L42.6 83Z","#ffe7b0",'opacity=".95"')+P("M30 107.5L74 97L118 107.5L121.5 114.5L74 103.4L26.5 114.5Z","#ffe7b0",'opacity=".5"')+
    L("M68 36L22 132","#fff",3,.35)+P("M74 84L99 150H49Z","dark")+P("M74 84L49 150H38Q62 120 74 84Z","#ffd9a4")+P("M74 84L99 150H110Q86 120 74 84Z","#e58a46")+
    P("M58 150L74 112L90 150Z","lamp",'opacity=".55"')+lamp(74,104)+L("M14 146L4 152M134 146L146 153","#8a6a45",2)],
  ["crates",crate(8,130,19)+crate(13,115,15)],
  ["fire",campfire(146,150)]
];
PLAN.camp={tent:"M70 28Q74 22 78 28L139 150H9Z",tent2:"M118 78Q121 74 124 78L162 150H140",flag:"M74 26V6L92 10L74 14",crates:"M8 149V130H13V115H28V130H27V149Z",fire:"M146 128Q157 138 154 146L156 155H136L138 146Q136 139 146 128Z"};
ALT.camp={
  tree:()=>guest("treeA",74,151,96), rock:()=>guest("stone",74,152,104),
  blue:()=>tent2("blue","#2c6fc0","#bfe3ff","#4d97de"), green:()=>tent2("green","#2f8f49","#d6ffd0","#4fbf68")
};

/* the sawmill: a timber hall, the great blade, logs on both sides */
const swins=(a,b)=>win(a,98,15,17)+win(b,98,15,17);
function sawset(blade){
  return sh(142,152,24,4,.25)+R(112,133,54,7,3,"woodd")+R(118,138,6,14,2,"woodd")+R(154,138,6,14,2,"woodd")+
    '<g transform="translate(140 118)">'+blade+C(0,0,6.5,"stoned")+C(0,0,2.6,"#eceef6")+"</g>"+
    R(108,126,40,13,6.5,"wood")+logEnd(148,132.5,6.5)+logEnd(8,144,6.8)+logEnd(21.6,144,6.8)+logEnd(14.8,132.4,6.8);
}
function teeth(n,r,q){
  let d="";
  for(let i=0;i<n;i++){
    const at=(u,k)=>{const a=u/n*6.2832;return (Math.cos(a)*k).toFixed(1)+" "+(Math.sin(a)*k).toFixed(1);};
    d+=(i?"L":"M")+at(i,r)+"L"+at(i+.62,q)+"L"+at(i+1,r);
  }
  return P(d+"Z","metal")+C(0,0,15,"rgba(110,120,150,.22)")+L("M-14 -8Q-9 -16 0 -17","#fff",2.6,.9);
}
A.sawmill=[
  ["shade",sh(84,150,80,8)],
  ["walls",R(22,70,104,80,4,"wood")+L("M22 82H126M22 94H126M22 106H126M22 118H126M22 130H126M22 141H126","#80491c",1.5,.42)+R(20,66,8,84,2,"woodd")+R(120,66,8,84,2,"woodd")],
  ["roof",P("M14 72L74 22L134 72Z","#8a5528")+L("M44 60H104M56 50H92","#5c3515",1.5,.5)+
    P("M4 72Q2 68 6 64L68 13Q74 8 80 13L142 64Q146 68 144 72Q141 77 135 73L74 26L13 73Q7 77 4 72Z","woodd")+L("M10 66L70 17.5","#e3ae6c",3.4,.8)+
    C(74,50,10,"#5c3515")+C(74,50,8,"lamp")+L("M74 42V58M66 50H82","#5c3515",1.8)],
  ["door",door(54,96,40,54,"woodd")+lamp(74,88)],
  ["windows",swins(30,103)],
  ["saw",sawset(teeth(18,20,25))]
];
PLAN.sawmill={walls:"M22 72V150H126V72",roof:"M4 74L74 10L144 74Z",door:"M51 150V116Q51 93 74 93Q97 93 97 116V150",windows:"M28 96H47V117H28ZM101 96H120V117H101Z",saw:"M115 118a25 25 0 1 0 50 0a25 25 0 1 0 -50 0ZM112 140H166"};
ALT.sawmill={
  win0:()=>swins(59,75), win20:()=>swins(48,83),
  saw0:()=>sawset('<rect x="-21" y="-21" width="42" height="42" fill="url(#cg-metal)"/>'),
  saw20:()=>sawset('<rect x="-21" y="-21" width="42" height="42" rx="10" fill="url(#cg-metal)"/>')
};

/* the charging station: a round hall with a battery for a tower */
const cell=(x,y,w,h,r)=>R(x,y,w,h,r,"green")+R(x,y,w,Math.min(7,h/3),Math.min(3.5,r),"rgba(255,255,255,.35)");
const battery=lvl=>R(66,4,36,12,4,"slate")+R(50,12,68,72,14,"navy")+R(57,20,54,62,9,"#1b1440")+lvl+P("M90 24L68 54H82L76 74L100 43H86Z","gold")+L("M55 26V60","#a99be8",3,.6);
const post=(x,y)=>R(x,y,24,37,5,"#2b2260")+R(x+3,y+3,18,20,3,"#0f2a3e")+P("M"+(x+13.6)+" "+(y+5)+"L"+(x+7)+" "+(y+14.5)+"H"+(x+11.5)+"L"+(x+10)+" "+(y+21)+"L"+(x+17)+" "+(y+11.5)+"H"+(x+12.6)+"Z","#7dffd8")+C(x+12,y+30,2.6,"#7dffd8");
const cables=w=>L("M36 143Q30 156 16 153","#3a3270",w)+R(8,149,9,7,2.5,"#fffaf0")+L("M134 143Q140 156 150 153","#3a3270",w)+R(149,149,9,7,2.5,"#fffaf0");
A.charger=[
  ["shade",sh(84,150,78,8)],
  ["battery",battery(cell(60,40,48,38,6))],
  ["hall",P("M10 150V96Q10 78 30 78H138Q158 78 158 96V150Z","slate")+P("M6 90Q8 70 32 70H136Q160 70 162 90Q162 95 157 95H11Q6 95 6 90Z","navy")+
    L("M18 82Q22 76 34 76H92","#a99be8",2.8,.75)+R(10,95,148,5,0,"rgba(40,30,90,.22)")+R(10,143,148,7,2,"stoned")],
  ["door",P("M64 150V120Q64 103 84 103Q104 103 104 120V150Z","#fffaf0")+P("M68 150V121Q68 107 84 107Q100 107 100 121V150Z","#123a5c")+
    P("M68 150V121Q68 107 84 107V150Z","glass",'opacity=".85"')+P("M84 107Q100 107 100 121V150H84Z","glass",'opacity=".6"')+L("M84 108V150","#fffaf0",2)],
  ["posts",post(24,106)+post(122,106)],
  ["cables",cables(3.6)]
];
PLAN.charger={hall:"M10 150V94H6Q6 70 32 70H136Q162 70 162 94H158V150Z",battery:"M50 70V26Q50 12 64 12H66V4H102V12H104Q118 12 118 26V70",door:"M64 150V120Q64 103 84 103Q104 103 104 120V150",posts:"M24 106H48V143H24ZM122 106H146V143H122Z",cables:"M36 143Q30 156 16 153M134 143Q140 156 150 153"};
ALT.charger={
  pad0:()=>battery(cell(50,12,68,72,14)), pad24:()=>battery(cell(77,54,14,12,3)),
  block:()=>post(24,106)+post(24,68),
  thin:()=>cables(.7), fat:()=>cables(17)
};

/* the forge: heavy stone, a slate roof, the fire in the middle */
const BRICK="M14 90H154M14 106H154M14 122H154M14 138H154M34 74V90M62 74V90M106 74V90M134 74V90M24 90V106M46 90V106M76 90V106M100 90V106M124 90V106M146 90V106M34 106V122M62 106V122M88 106V122M112 106V122M136 106V122M24 122V138M44 122V138M72 122V138M98 122V138M126 122V138M146 122V138M34 138V150M60 138V150M86 138V150M110 138V150M134 138V150";
const fwins=(a,b)=>win(a,104,14,18,"lamp")+win(b,104,14,18,"lamp");
A.forge=[
  ["shade",sh(84,150,80,8)],
  ["chimney",R(116,14,26,64,4,"stoned")+R(112,9,34,10,4,"stone")+L("M116 32H142M116 46H142M116 60H142M129 19V32M124 32V46M135 46V60","#565b70",1.5,.6)],
  ["walls",R(14,74,140,76,5,"stone")+L(BRICK,"#6f748a",1.6,.42)],
  ["roof",tiles(4,164,40,80,22,4,"ore","#262a40","#c8cde6")],
  ["door",P("M48 150V112a36 36 0 0 1 72 0V150Z","stoned")+L("M52 112a32 32 0 0 1 64 0","#e8ebf6",3,.5)+P("M56 150V113a28 28 0 0 1 56 0V150Z","#2c140c")],
  ["fire",P("M56 150V120a28 26 0 0 1 56 0V150Z","fire",'opacity=".28"')+P("M62 150Q56 130 70 116Q70 126 76 128Q76 110 88 98Q87 114 96 120Q99 117 98 111Q112 128 106 150Z","fire")+
    P("M72 150Q68 138 78 130Q80 137 84 137Q84 126 90 120Q91 132 98 138Q99 146 96 150Z","#fff2a8")],
  ["windows",fwins(23,131)],
  ["yard",sh(146,155,17,3.6,.28)+P("M128 137H160Q160 144 151 145L152 150H157V155H136V150H141L142 145Q132 145 128 137Z","ore")+L("M131 138.6H157","#dfe3f4",2,.9)+barrel(4,133,17,20)]
];
PLAN.forge={chimney:"M116 40V19H112V9H146V19H142V40",walls:"M14 80V150H154V80",roof:"M26 40H142L164 80H4Z",door:"M48 150V112a36 36 0 0 1 72 0V150",windows:"M21 102H39V124H21ZM129 102H147V124H129Z",fire:"M62 150Q56 130 70 116Q70 126 76 128Q76 110 88 98Q87 114 96 120Q99 117 98 111Q112 128 106 150Z"};
ALT.forge={
  paper:()=>R(14,74,140,76,2,"#fdfbf2")+L("M14 88H154M14 100H154M14 112H154M14 124H154M14 136H154","#9cc4ea",1.2,.8)+L("M34 74V150","#ff8a9a",1.4,.8),
  wood:()=>R(14,74,140,76,4,"wood")+L("M14 87H154M14 100H154M14 113H154M14 126H154M14 139H154","#80491c",1.6,.45),
  square:()=>P("M48 150V76H120V150Z","stoned")+P("M56 150V84H112V150Z","#2c140c"),
  soft:()=>P("M48 150V88Q48 76 60 76H108Q120 76 120 88V150Z","stoned")+P("M56 150V94Q56 84 66 84H102Q112 84 112 94V150Z","#2c140c"),
  start:()=>fwins(23,44), center:()=>fwins(66,87)
};

/* the robot factory: a saw-tooth roof, the line in the window, the gate */
const TOOTH=[[4,36],[36,68],[68,100]];
const tooth=(a,b,y)=>P("M"+a+" "+(y+34)+"V"+(y+24)+"L"+b+" "+y+"V"+(y+34)+"Z","blue")+P("M"+a+" "+(y+24)+"L"+b+" "+y+"V"+(y+10)+"L"+a+" "+(y+34)+"Z","#fff",'opacity=".5"');
const LINE=[[21,"yellow"],[44,"green"],[67,"blue"]];
const bots=(kinds,face,eye)=>R(12,88,80,34,5,"#2a2350")+R(15,91,74,28,3,"glass")+R(15,91,74,28,3,"rgba(20,40,90,.35)")+R(15,112,74,7,2,"#3a3270")+
  each([22,35,48,61,74,86],x=>C(x,115.5,2.2,"#a99be8"))+
  each(kinds,q=>R(q[0],97,16,14,4,q[1])+R(q[0]+3,100,10,8,2.5,face)+C(q[0]+6,103.6,1.4,eye)+C(q[0]+10,103.6,1.4,eye)+L("M"+(q[0]+8)+" 97v-4","#5a5196",1.6)+C(q[0]+8,92.6,1.6,"#7dffd8"))+
  L("M17 107L31 92M44 107L52 98","#fff",2.4,.35);
A.factory=[
  ["shade",sh(84,150,82,8)],
  ["chimney",P("M125.5 78L129 12H147L150.5 78Z","slate")+P("M128.5 22H147.5L148 33H128Z","red")+R(126,8,24,7,3,"stone")],
  ["roof",P("M4 76V66L36 42V66L68 42V66L100 42V66L118 53V76Z","blue")+P("M4 66L36 42V52L4 76ZM36 66L68 42V52L36 76ZM68 66L100 42V52L68 76Z","#fff",'opacity=".5"')],
  ["walls",R(4,72,160,78,5,"wall")+R(4,72,160,10,4,"rgba(169,131,82,.32)")+R(4,141,160,9,2,"slate")],
  ["line",bots(LINE,"#141034","#8ff2ff")],
  ["gate",R(102,92,54,58,5,"#fffaf0")+R(106,96,46,54,3,"navy")+L("M106 106H152M106 116H152M106 126H152M106 136H152","#8d80d8",1.6,.55)+R(106,143,46,7,1,"gold")+
    L("M110 150l6-7M120 150l6-7M130 150l6-7M140 150l6-7","#3a2b10",3,.8)],
  ["sign",lamp(97,96)+'<g transform="translate(129 82)">'+R(-20,-8,40,13,6,"#2a2350")+R(-14,-4.2,28,5.4,2.7,"#7dffd8",'opacity=".85"')+"</g>"+crate(8,136,17)]
];
PLAN.factory={walls:"M4 76V150H164V76Z",roof:"M4 74V66L36 42V66L68 42V66L100 42V66L118 53V74",chimney:"M127 52L129 12H147L149 74",line:"M12 88H92V122H12Z",gate:"M102 150V92H156V150"};
ALT.factory={
  one:()=>tooth(4,36,42), down:()=>tooth(4,36,42)+tooth(4,36,16)+tooth(4,36,-10),
  gray:()=>bots([[21,"slate"],[44,"stoned"],[67,"slate"]],"#3a3d4c","#e6e8f0"),
  invert:()=>bots([[21,"#3a4fd0"],[44,"#b0308c"],[67,"#c06a1c"]],"#e9efcb","#8a1010")
};

/* the town hall: columns, steps and a clock tower */
const cols=a=>each(a,x=>R(x-1.5,91,13,5,1.5,"#fffdf6")+R(x,95,10,43,1.5,"white")+L("M"+(x+3.2)+" 97V136M"+(x+6.8)+" 97V136","#b9aed4",1,.6)+R(x-1.5,136,13,5,1.5,"#fffdf6"));
const pedi=(k,dark)=>P("M3 86Q1 81 6 78L78 56Q84 54 90 56L162 78Q167 81 165 86Q164 89 160 89H8Q4 89 3 86Z",k)+P("M3 86Q4 89 8 89H160Q164 89 165 86L164 82H4Z",dark,'opacity=".55"')+
  L("M12 78L74 59","#fff",2.8,.55)+P("M40 80L84 65L128 80Z","#fff4de")+star(84,73.5,6,"gold");
const tower=low=>flag(84,2,14,"red")+P("M60 29L84 11L108 29Z","roof")+L("M65 27L82 14","#ffd9cc",2.4,.8)+R(66,28,36,low,3,"wall")+R(66,28,36,5,1,"rgba(169,131,82,.4)")+
  C(84,44,10.5,"gold")+C(84,44,8.2,"#fff8ea")+L("M84 38.5V44L88 46.5","#5b3a22",1.9)+C(84,44,1.3,"#5b3a22");
const slab=(x,y,w,k)=>R(x,y,w,5,1.5,k);
const front=(d,a,b)=>door(d,100,36,42,"wood")+win(a,104,13,20)+win(b,104,13,20);
A.hall=[
  ["shade",sh(84,152,80,8)],
  ["tower",tower(44)],
  ["walls",R(12,84,144,58,2,"wall")+R(12,84,144,9,0,"rgba(169,131,82,.34)")],
  ["door",front(66,36,119)],
  ["roof",pedi("roof","#b93b45")],
  ["columns",cols([18,54,106,142])],
  ["steps",slab(8,140,152,"#f6f3ff")+slab(4,144,160,"#dcd6ec")+slab(0,148.5,168,"#c3bbda")],
  ["bushes",bush(12,152)+bush(156,152)]
];
PLAN.hall={steps:"M8 140H160V144H164V149H168V154H0V149H4V144H8Z",columns:"M18 91V140M28 91V140M54 91V140M64 91V140M106 91V140M116 91V140M142 91V140M152 91V140",roof:"M3 89L6 78L84 54L162 78L165 89Z",tower:"M66 58V29H60L84 11L108 29H102V58",door:"M63 140V118Q63 97 84 97Q105 97 105 118V140",bushes:"M3 152a9 10 0 0 1 18 0ZM147 152a9 10 0 0 1 18 0Z"};
ALT.hall={
  row:()=>slab(0,148.5,56,"#f6f3ff")+slab(58,148.5,54,"#dcd6ec")+slab(114,148.5,54,"#c3bbda"),
  rowback:()=>slab(0,148.5,54,"#c3bbda")+slab(56,148.5,54,"#dcd6ec")+slab(112,148.5,56,"#f6f3ff"),
  two:()=>cols([18,142]), three:()=>cols([18,80,142]),
  green:()=>pedi("green","#1f7a3c"), blue:()=>pedi("blue","#1f5aa8"),
  front:()=>tower(66),
  first:()=>front(33,82,119), last:()=>front(98,36,65),
  center:()=>bush(75,152)+bush(93,152), end:()=>bush(138,152)+bush(156,152)
};

/* ---------------- what the Deep has of it (deep.js) ----------------
   The tower over the cave, and what came up from two of its layers. Nobody
   makes them in the workshop, so they have no plan and no wrong looks. */
/* the tower: its wheel turns, the depth is written on its board and the robot
   that goes down stands beside it, all drawn live (deepDraw); what is here is
   the place each of them has */
const beam=(a,b,c,d,w,k)=>L("M"+a+" "+b+"L"+c+" "+d,k?"#5c3616":"#8a5628",w)+L("M"+(a-w*.18)+" "+b+"L"+(c-w*.18)+" "+d,k?"#8a5628":"#dba566",w*.36,k?.7:.95);
A.deep=[
  ["shade",sh(84,150,80,8)],
  /* the engine that turns it, in a shed of its own */
  ["shed",R(118,104,40,45,3,"wood")+L("M128 106V148M138 106V148M148 106V148","#80491c",1.4,.4)+win(131,112,15,13,"lamp")+R(144,80,8,22,2,"stoned")+R(142.5,78,11,4,1.5,"stone")+
    P("M113 104Q111 101 113 99L121 88Q123 86 126 86H151Q154 86 156 88L163 99Q165 101 163 104Q162 106 159 106H117Q114 106 113 104Z","roof")+L("M118 99L125 90H142","#ffd9cc",2.2,.8)+L("M115 105H161","#a93444",2.4,.55)],
  /* a ring of stone round the way down, and what little light comes up */
  ["ring",'<ellipse cx="84" cy="141" rx="45" ry="11.6" '+fil("stoned")+'/><ellipse cx="84" cy="137.4" rx="45" ry="11.4" '+fil("stone")+'/><ellipse cx="84" cy="137" rx="34" ry="7.8" fill="#170d14"/>'+
    '<ellipse cx="84" cy="139.6" rx="26" ry="4.6" fill="#ffb24d" opacity=".34"/>'+L("M46 140l2.4 6.4M56 145l1.6 5.6M70 148l.8 4.6M84 149v4.4M98 148l-.8 4.6M112 145l-1.6 5.6M122 140l-2.4 6.4","#565b70",1.4,.55)+L("M44 133Q58 127 74 126.6","#fff",2.2,.6)],
  ["back",beam(64,133,79,40,5,1)+beam(104,133,89,40,5,1)],
  ["rope",L("M84 34V96","#33231a",1.8)+L("M100 22L137 88","#33231a",1.4,.85)],
  /* the lift, with its lamp on */
  ["lift",R(70,96,28,40,4,"#4a2d1a")+R(73,101,22,31,2.5,"lamp")+L("M78.6 101V132M84 101V132M89.4 101V132","#7a4d28",1.6)+R(67.6,92.6,32.8,6.4,2.6,"wood")+R(68.6,130.6,30.8,6,2.4,"woodd")+R(73,101,22,8,2,"rgba(255,255,255,.35)")],
  ["legs",beam(50,147,75,38,8)+beam(118,147,93,38,8)+beam(57,116,111,116,5.4)+beam(66,78,102,78,5)+beam(58,114,101,80,3.6)+beam(110,114,67,80,3.6)+R(42,143,16,8,2.5,"stoned")+R(110,143,16,8,2.5,"stoned")+R(43,142,14,3,1.5,"stone")+R(111,142,14,3,1.5,"stone")],
  ["head",R(64,34,40,7.6,2.6,"wood")+R(64,39.6,40,3,1.4,"#6b4120")+R(66,20,6.4,16,2.4,"woodd")+R(95.6,20,6.4,16,2.4,"woodd")],
  /* how deep it has been, and a cart of what it saw */
  ["board",L("M10 106V150M44 106V150","#7a4a26",4.4)+L("M9.2 106V150M43.2 106V150","#c08a54",1.4,.8)+R(1,80,52,28,5,"woodd")+R(3.4,82,47.2,23,3.6,"wall")+R(3.4,82,47.2,5,3,"rgba(169,131,82,.28)")+C(7.4,86,1.3,"#8a6a45")+C(46.6,86,1.3,"#8a6a45")],
  ["cart",sh(26,151,20,3.4,.26)+P("M13 131L10 120L15 114L20 122L21 131Z","iced")+P("M33 131L33 118L38.6 111L43 121L40 131Z","ice")+P("M20 131L18.6 116L26 106L33 116L31.4 131Z","ice")+P("M26 106L33 116L31.4 131H26Z","#1f6fc4",'opacity=".28"')+
    P("M4 128H48Q50.4 128 49.6 130.4L45 144Q44.4 146 42 146H10Q7.6 146 7 144L2.4 130.4Q1.6 128 4 128Z","slate")+L("M5 130.6H47","#fff",2.2,.7)+L("M13 134l2 9M26 134v9M39 134l-2 9","#7c8198",1.6,.7)+C(14.5,147,4.6,"#3d4056")+C(14.5,147,1.7,"#c9cede")+C(37.5,147,4.6,"#3d4056")+C(37.5,147,1.7,"#c9cede")]
];
/* the hot spring: a pool with stones round it, filled from a rock behind it */
const RIM=(()=>{const a=[];for(let i=0;i<19;i++){const q=i/19*Math.PI*2+.16, s=.84+.3*Math.abs(Math.sin(i*2.7));a.push([84+Math.cos(q)*68,122+Math.sin(q)*23.6,10.6*s,7.4*s]);}return a.sort((p,q)=>p[1]-q[1]);})();
const pebble=([x,y,a,b])=>'<ellipse cx="'+x.toFixed(1)+'" cy="'+(y+2).toFixed(1)+'" rx="'+a.toFixed(1)+'" ry="'+b.toFixed(1)+'" '+fil("stoned")+'/><ellipse cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="'+a.toFixed(1)+'" ry="'+b.toFixed(1)+'" '+fil("stone")+"/>";
A.pool=[
  ["shade",sh(84,143,82,9,.22)],
  ["rock",P("M46 108Q40 88 52 76Q54 62 70 60Q80 48 94 56Q110 54 114 70Q128 78 124 94Q126 104 120 110Z","ore")+P("M52 76Q54 62 70 60Q80 48 94 56Q96 66 84 72Q66 74 58 90Q48 86 52 76Z","stone")+
    P("M94 56Q110 54 114 70Q104 76 96 70Q90 64 94 56Z","stoned")+bush(50,109)+bush(121,111)+C(108,64,3,"#6cc35a")+C(102,60,3.6,"#7fd165")],
  ["back",RIM.filter(p=>p[1]<118).map(pebble).join("")],
  ["water",'<ellipse cx="84" cy="122" rx="62" ry="20.6" fill="#2f86ad"/><ellipse cx="84" cy="123.4" rx="60" ry="19" '+fil("ice")+'/><ellipse cx="78" cy="121" rx="40" ry="10" fill="#fff" opacity=".22"/>'+
    /* it falls in from the rock */
    P("M76 74Q84 71 91 74L93 112Q84 118 74 112Z","ice")+L("M80 76V110M86.4 76V112","#fff",1.8,.8)+'<ellipse cx="84" cy="114" rx="15" ry="4.4" fill="#fff" opacity=".75"/>'+
    '<g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75">'+[[50,124,10],[112,130,12],[74,136,11],[118,117,7]].map(q=>'<path d="M'+(q[0]-q[2])+" "+q[1]+"q"+q[2]+" 4 "+q[2]*2+' 0"/>').join("")+"</g>"+
    guest("duck",112,130,21)],
  ["rim",RIM.filter(p=>p[1]>=118).map(pebble).join("")],
  ["lamps",L("M12 108V142","#7a4a26",3.6)+lamp(12,104)+L("M156 108V142","#7a4a26",3.6)+lamp(156,104)]
];
/* the tree that grew from a seed under the ice: pale bark, leaves with a light of their own */
const rings=a=>a.map(([x,y,r])=>"M"+(x-r)+" "+y+"a"+r+" "+r+" 0 1 0 "+2*r+" 0a"+r+" "+r+" 0 1 0 "+-2*r+" 0Z").join("");
const LANT=[[40,92],[62,104],[104,103],[127,90],[84,97]];
A.dtree=[
  ["shade",sh(84,150,58,8)],
  ["under",P(rings([[50,70,24],[118,70,24],[84,84,24],[66,86,16],[104,86,16]]),"glowd")],
  ["trunk",P("M62 151Q74 138 75 116Q75 102 68 90L76 86Q80 94 84 98Q90 92 94 82L101 86Q94 102 94 116Q95 138 108 151Q98 152 92 146Q86 154 78 147Q72 153 62 151Z","bark")+L("M80 142Q84 126 81 108M89 140Q87 126 89.4 112","#fff",1.8,.5)],
  ["crown",P(rings([[84,42,33],[52,60,24],[116,60,24],[70,72,20],[100,72,20]]),"glow")+
    [[70,26,16],[42,50,11],[98,24,9],[108,50,9],[76,60,9]].map(q=>'<circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+q[2]+'" '+fil("litw")+"/>").join("")+
    [[58,40],[92,44],[118,66],[84,70],[104,34],[48,68]].map(q=>star(q[0],q[1],3.4,"#ffffff")).join("")],
  /* lights hang from it, like fruit */
  ["fruit",LANT.map(([x,y])=>L("M"+x+" "+(y-13)+"V"+(y-4),"#8d95d2",1.3,.9)+C(x,y,5.4,"gold")+C(x-1.6,y-1.8,1.7,"#fff")).join("")],
  ["foot",[[52,151,.8],[118,152,1]].map(([x,y,s])=>'<g transform="translate('+x+" "+y+") scale("+s+')">'+P("M-9 0L-12 -9L-7 -14L-3 -8L-3.6 0Z","iced")+P("M-4 0L-5 -15L1 -23L7 -14L5 0Z","ice")+P("M1 -23L7 -14L5 0H1Z","#1f6fc4",'opacity=".26"')+P("M5 0L6 -8L11 -11L13 -6L11 0Z","iced")+"</g>").join("")]
];

/* ---------------- on a canvas ---------------- */
const wrap=(body,defs)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+(defs?"<defs>"+defs+"</defs>":"")+body+"</svg>";
function defsFor(body){
  const host=document.getElementById("ccDefs"); if(!host)return "";
  let d="";
  for(const k of new Set((body.match(/url\(#cg-[a-z]+\)/g)||[]).map(u=>u.slice(5,-1)))){
    const e=host.querySelector("#"+k); if(e)d+=e.outerHTML;
  }
  return d;
}
const imgs={}, pics={}, shades={};
function img(id){
  let i=imgs[id];
  if(!i){
    const body=A[id].map(p=>p[1]).join("");
    i=imgs[id]=new Image();
    i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(wrap(body,defsFor(body)));
  }
  return i;
}
function onto(c,id,fn){
  const i=img(id);
  if(i.complete&&i.naturalWidth)fn(i); else i.addEventListener("load",()=>fn(i),{once:true});
  return c;
}
/* kept at three pixels to one, like a sprite: an SVG drawn straight to the
   screen is worked out again on every frame on an iPhone */
const RES=3;
function pic(id){
  if(!pics[id]){
    const c=document.createElement("canvas"); c.width=W*RES; c.height=H*RES;
    pics[id]=onto(c,id,i=>{c.getContext("2d").drawImage(i,0,0,W*RES,H*RES);c.on=1;});
  }
  return pics[id];
}
/* its shade, laid down to the south-east like every other (js/sprites.js) */
const SH=.7, LEAN=.62, FALL=.34;
function shade(id){
  if(!shades[id]){
    const c=document.createElement("canvas");
    c.lw=W+FOOT*LEAN+14; c.lh=FOOT*FALL+16; c.bx=6+W/2; c.by=6;
    c.width=Math.ceil(c.lw*SH); c.height=Math.ceil(c.lh*SH);
    shades[id]=onto(c,id,i=>{
      const g=c.getContext("2d");
      g.setTransform(SH,0,-LEAN*SH,-FALL*SH,(c.bx+FOOT*LEAN)*SH,(c.by+FOOT*FALL)*SH);
      g.drawImage(i,-W/2,0,W,H);
      g.setTransform(1,0,0,1,0,0);
      g.globalCompositeOperation="source-in"; g.fillStyle="#1d2a12"; g.fillRect(0,0,c.width,c.height);
    });
  }
  return shades[id];
}
/* where in its picture a building is lit at night: from the middle, up from
   its feet, how far it reaches in tiles, how strong, what colour; and where
   its smoke comes out */
const LIT={
  camp:[[-10,46,1,.9],[62,12,1,1,"255,150,70"]],
  sawmill:[[-10,62,.8,.8],[-10,100,.45,.6],[-47,44,.55,.7],[26,44,.55,.7]],
  charger:[[0,92,1.2,.9,"120,230,255"],[-48,32,.6,.7,"120,230,255"],[50,32,.6,.7,"120,230,255"]],
  forge:[[0,26,1.4,1,"255,150,70"],[-54,37,.6,.75],[54,37,.6,.75]],
  factory:[[-32,45,1.1,.8],[13,54,.6,.8],[45,70,.6,.7,"125,255,216"]],
  hall:[[-42,36,.6,.8],[41,36,.6,.8],[0,106,.65,.75]],
  deep:[[0,34,1.05,.95],[54,32,.5,.7]],
  pool:[[-72,44,.7,.85],[72,44,.7,.85],[0,28,1.5,.5,"150,235,255"]],
  dtree:[[0,96,2.3,.95,"140,255,226"],[-44,58,.5,.7],[43,60,.5,.7]]
};
const SMOKE={forge:[45,142],factory:[54,144]};
/* the tower's live parts, from the middle and up from its feet: the wheel and its radius, the middle of the board, the robot */
const WHEEL=[0,124,18], BOARD=[-57,57], STAND=[52,0];

window.CC_TOWN={
  W,H,FOOT,MID,
  has:id=>!!A[id],
  /* the parts of a building, from the back to the front */
  parts:id=>A[id].map(p=>p[0]),
  part:(id,p)=>{const q=A[id].find(e=>e[0]===p);return q?q[1]:"";},
  alt:(id,n)=>ALT[id]&&ALT[id][n]?ALT[id][n]():"",
  plan:(id,p)=>PLAN[id]&&PLAN[id][p]||"",
  /* one of them has not been painted yet: a picture made of them now would lack it */
  late:ids=>ids.some(id=>A[id]&&!pic(id).on),
  pic,shade,lit:LIT,smoke:SMOKE,wheel:WHEEL,board:BOARD,stand:STAND
};
})();
