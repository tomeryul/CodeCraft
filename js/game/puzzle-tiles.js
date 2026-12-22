"use strict";
/* ---------------- puzzle tiles ----------------
   Terrain & objects that live on a challenge board, so a level can be a real
   puzzle instead of an empty field. Everything rides on ONE optional field:

     proj.tiles = [ [x, y, type, arg] ]      // arg optional, defaults 0

   Old saves and old published rows simply have no `tiles`, so they behave
   exactly as before. Same idea as CC_DECOR for the open world: the registry
   owns each type's rules AND its art, so adding a tile type is one entry here
   plus one chip in the creator's tool strip.

   A registry entry:
     em    emoji shown on the creator's tool chip
     lbl   human label (creator + level descriptions)
     arg   null | "num" | "dir"  — what the creator's stepper edits
     solid(rs,k,tile)   is this tile impassable RIGHT NOW?
     enter(st,rs,k,tile) stepped onto it — return a "x_y" to teleport to, or nothing
*/
(function(){
  // four tile colours, reused for key/door pairs and portal pairs
  const COL=["#ffd66b","#5ab8ff","#ff5d73","#54d66a"];
  const DEFS={
    wall:{em:"🧱",lbl:"Wall",arg:null,
      tip:"Nothing walks through it. Walls are what make a board a maze instead of an open field.",
      solid:()=>true},
    // A pit blocks the robot until something fills it. Dropping a carried brick
    // into the gap ahead is the fix — the robot builds its own bridge.
    pit:{em:"🕳️",lbl:"Pit",arg:null,
      tip:"The robot cannot stand on it. It CAN ⤵️ Drop a block it is carrying into the gap ahead and walk across its own bridge.",
      solid:(rs,k)=>!rs.bricks.has(k)},
    // Walk over a key to add its colour to the robot's keyring. Keys are never
    // spent — one key opens every door of its colour, which keeps the rule simple
    // ("do I have the blue key?") and means a door, once open, stays open.
    key:{em:"🔑",lbl:"Key",arg:"colour",
      tip:"The robot picks it up just by walking over it, and keeps it. It opens every 🚪 door of the same colour — set the colour below.",
      solid:()=>false,
      enter:(st,rs,k,t)=>{rs.keys.add(t.a);rs.tiles.delete(k);sfx(880,.05);sfx(1180,.05,.06);}},
    door:{em:"🚪",lbl:"Door",arg:"colour",
      tip:"Shut until the robot is carrying a 🔑 key of the same colour. Once it is open it stays open.",
      solid:(rs,k,t)=>!rs.keys.has(t.a),
      enter:(st,rs,k)=>{rs.open.add(k);}},
    // Two portals sharing a colour are a pair — stepping on one puts the robot
    // on the other. The move that lands here is not re-run at the far end, so a
    // pair can never bounce the robot back and forth.
    portal:{em:"🌀",lbl:"Portal",arg:"colour",
      tip:"Two portals of the same colour are a pair: step on one and the robot comes out of the other.",
      solid:()=>false,
      enter:(st,rs,k,t)=>{
        for(const [k2,t2] of rs.tiles)
          if(k2!==k&&t2.t==="portal"&&t2.a===t.a){sfx(700,.05);sfx(1000,.06,.05);return k2;}
      }},
    // A plate is held down by the robot standing on it OR by a block left on it.
    // Both matter: standing on it teaches "I can't be in two places at once",
    // which is exactly what pushes the player to discover the block solution.
    plate:{em:"🔘",lbl:"Plate",arg:"colour",
      tip:"A button in the floor, held down while the robot stands on it — or while a ⤵️ block is left on it.",
      solid:()=>false},
    // Open only while every plate of its colour is pressed.
    gate:{em:"🚧",lbl:"Gate",arg:"colour",
      tip:"Open only while EVERY 🔘 plate of the same colour is held down. A robot cannot be in two places at once — that is the puzzle.",
      solid:(rs,k,t)=>!platesPressed(rs,t.a)},
    // One-way: you may not step OFF this tile against the arrow. It never moves
    // the robot itself — "the robot does exactly what your code says" still holds.
    arrow:{em:"➡️",lbl:"One-way",arg:"dir",
      tip:"The robot may not step OFF this tile against the arrow. Turn the arrow below.",
      solid:()=>false},
  };
  // creator tool order (also the order tiles are drawn in)
  const TYPES=["wall","pit","key","door","portal","plate","gate","arrow"];
  // are all plates of this colour currently held down?
  function platesPressed(rs,colour){
    let any=false;
    for(const [k,t] of rs.tiles){
      if(t.t!=="plate"||t.a!==colour)continue;
      any=true;
      if(!(rs.bricks.has(k)||(rs.x+"_"+rs.y)===k))return false;
    }
    return any; // a gate with no plates of its colour stays shut
  }
  // may the robot leave `from` heading in direction `dir`? (one-way arrows)
  function canLeave(rs,fx,fy,dir){
    const t=at(rs,fx+"_"+fy);
    return !(t&&t.t==="arrow"&&(t.a|0)!==dir);
  }

  const key=(x,y)=>x+"_"+y;
  const at=(rs,k)=>(rs&&rs.tiles)?(rs.tiles.get(k)||null):null;

  // build the per-run tile lookup + robot tile state. Called from mgSeed.
  function seed(rs,proj){
    rs.tiles=new Map();
    rs.keys=new Set();   // colours the robot is carrying (phase 2)
    rs.open=new Set();   // doors already unlocked (phase 2)
    for(const t of (proj.tiles||[])){
      if(!t||t.length<3)continue;
      if(!DEFS[t[2]])continue;               // unknown type from a newer client — ignore
      rs.tiles.set(key(t[0],t[1]),{t:t[2],a:t.length>3&&t[3]!=null?t[3]:0});
    }
  }
  // can the robot stand on this cell?
  function solid(rs,k){
    const t=at(rs,k);
    if(!t)return false;
    const d=DEFS[t.t];
    return !!(d&&d.solid&&d.solid(rs,k,t));
  }
  // stepped onto a cell — run any on-enter effect. Returns a destination key
  // when the tile relocates the robot (portals), else null.
  function enter(st,rs,k){
    const t=at(rs,k);
    if(!t)return null;
    const d=DEFS[t.t];
    return (d&&d.enter)?(d.enter(st,rs,k,t)||null):null;
  }
  // a brick sitting in a pit has been consumed as bridge material — it must not
  // count as a "stray brick outside the plan" when the goal is checked.
  function isFilledPit(rs,k){
    const t=at(rs,k);
    return !!(t&&t.t==="pit"&&rs.bricks.has(k));
  }
  // is the cell ahead an unfilled pit the robot could drop a brick into?
  function openPit(rs,k){
    const t=at(rs,k);
    return !!(t&&t.t==="pit"&&!rs.bricks.has(k));
  }

  /* ---------------- art ----------------
     Every tile is drawn as vector art on the board canvas — no emoji sprites —
     so it stays crisp at any cell size and can react to state (a door really
     swings open, a plate really sinks). Walls auto-connect: each wall cell
     looks at its four neighbours and drops the margin + corner radius on every
     side that continues into more masonry, so a run of walls reads as ONE wall
     and a door reads as an opening cut into it. */
  function path4(g,x,y,w,h,r){ // r = [tl,tr,br,bl]
    const a=r[0],b=r[1],c=r[2],d=r[3];
    g.beginPath();
    g.moveTo(x+a,y);
    g.lineTo(x+w-b,y);   if(b)g.arcTo(x+w,y,x+w,y+b,b);
    g.lineTo(x+w,y+h-c); if(c)g.arcTo(x+w,y+h,x+w-c,y+h,c);
    g.lineTo(x+d,y+h);   if(d)g.arcTo(x,y+h,x,y+h-d,d);
    g.lineTo(x,y+a);     if(a)g.arcTo(x,y,x+a,y,a);
    g.closePath();
  }
  /* A wall is a thing with a top and a front. Looked at the way the world is,
     from the south and above: its top is pale stone in the sun, and where
     nothing stands south of it the front shows, coursed, darker toward its
     foot. The top is the wall's height up the tile, never past it — a tile
     is still a tile. nb = {n,e,s,w}: true where the masonry goes on. */
  const FACE=.4;
  function drawWall(g,px,py,cell,nb){
    nb=nb||{};
    const m=Math.max(1,cell*.03), rad=Math.max(3,cell*.15);
    const x=px+(nb.w?0:m), y=py+(nb.n?0:m), w=cell-(nb.w?0:m)-(nb.e?0:m), h=cell-(nb.n?0:m)-(nb.s?0:m);
    const gx=Math.round(px/cell), gy=Math.round(py/cell), fh=nb.s?0:h*FACE, th=h-fh;
    const lr=nb.s||nb.w?0:rad*.7, rr2=nb.s||nb.e?0:rad*.7;
    g.save();
    if(fh){
      const yf=y+th-rad*.6, H=fh+rad*.6;
      path4(g,x,yf,w,H,[0,0,rr2,lr]);
      const fg=g.createLinearGradient(0,y+th,0,y+h);
      fg.addColorStop(0,"#8c93a6");fg.addColorStop(.6,"#737a90");fg.addColorStop(1,"#565c74");
      g.fillStyle=fg;g.fill();
      g.save();g.clip();
      /* two courses, each stone a shade of its own; the joints come from the
         cell's place on the board, so neighbours never repeat */
      const ch=fh/2;
      for(let r=0;r<2;r++)for(let i=-1;i<3;i++){
        const off=((r+gy+gx)&1)?.25:0, bx=px+(i*.5+off)*cell, n=((gx*7+gy*13+r*5+i*3)&3);
        g.fillStyle=n===0?"rgba(255,255,255,.1)":n===1?"rgba(20,24,50,.1)":"rgba(255,255,255,.03)";
        rr(g,bx+cell*.02,y+th+r*ch+cell*.025,cell*.46,ch-cell*.04,cell*.04);g.fill();
      }
      g.strokeStyle="rgba(38,42,66,.36)";g.lineWidth=Math.max(1,cell*.026);g.beginPath();
      g.moveTo(x,y+th+ch);g.lineTo(x+w,y+th+ch);
      for(let r=0;r<2;r++)for(let i=0;i<3;i++){const jx=px+(i*.5+(((r+gy+gx)&1)?.25:0))*cell;if(jx>x+2&&jx<x+w-2){g.moveTo(jx,y+th+r*ch);g.lineTo(jx,y+th+(r+1)*ch);}}
      g.stroke();
      const sg=g.createLinearGradient(0,y+th,0,y+th+fh*.4);    // the shade under the coping
      sg.addColorStop(0,"rgba(24,26,52,.42)");sg.addColorStop(1,"rgba(24,26,52,0)");
      g.fillStyle=sg;g.fillRect(x,y+th,w,fh*.4);
      g.restore();
    }
    /* the top */
    const a=(nb.n||nb.w)?0:rad, b=(nb.n||nb.e)?0:rad, c=(nb.s||nb.e)?0:rad*.55, d=(nb.s||nb.w)?0:rad*.55;
    path4(g,x,y,w,th,[a,b,c,d]);
    g.fillStyle=((gx+gy)&1)?"#c9cedb":"#c2c7d6";g.fill();
    g.clip();
    g.fillStyle="rgba(255,255,255,.34)";
    if(!nb.n)g.fillRect(x,y,w,Math.max(1.6,cell*.05));
    if(!nb.w)g.fillRect(x,y,Math.max(1.6,cell*.045),th);
    g.fillStyle="rgba(60,66,96,.2)";
    if(!nb.s)g.fillRect(x,y+th-Math.max(1.6,cell*.045),w,Math.max(1.6,cell*.045));
    if(!nb.e)g.fillRect(x+w-Math.max(1.4,cell*.04),y,Math.max(1.4,cell*.04),th);
    /* one flagstone's edge and a fleck or two: worn, not blank */
    const k=((gx*37+gy*61)%17)/17;
    g.strokeStyle="rgba(84,90,122,.24)";g.lineWidth=Math.max(1,cell*.022);g.beginPath();
    if(k<.5){g.moveTo(px+cell*(.3+k*.6),y);g.lineTo(px+cell*(.3+k*.6),y+th);}
    else{g.moveTo(x,y+th*k);g.lineTo(x+w,y+th*k);}
    g.stroke();
    g.fillStyle="rgba(84,90,122,.22)";g.beginPath();g.ellipse(px+cell*(.2+k*.5),y+th*.62,cell*.05,cell*.03,0,0,7);g.fill();
    if(k>.72){g.fillStyle="rgba(116,176,74,.7)";g.beginPath();g.ellipse(px+cell*.2,y+th-cell*.03,cell*.13,cell*.05,0,0,7);g.fill();}
    g.restore();
  }
  /* A hole in the turf: the far side of it shows its soil, the near side is
     under the edge you are looking over, and it goes down into the dark. */
  function drawPit(g,px,py,cell,filled){
    const m=Math.max(2,cell*0.06), x=px+m, y=py+m, s=cell-2*m, rad=Math.max(4,cell*.24);
    if(filled){
      // filled in — just a soft rim so you can still see it WAS a gap
      g.strokeStyle="rgba(70,44,18,.45)";g.lineWidth=Math.max(2,cell*.05);
      g.setLineDash([]);rr(g,x,y,s,s,rad);g.stroke();
      return;
    }
    g.save();
    g.fillStyle="rgba(214,246,150,.5)";rr(g,x-1,y+1.8,s+2,s+1,rad);g.fill();    // the lit near lip
    rr(g,x,y,s,s,rad);g.fillStyle="#120d16";g.fill();g.clip();
    const sg=g.createLinearGradient(0,y,0,y+s*.62);
    sg.addColorStop(0,"#b27d48");sg.addColorStop(.28,"#8d6033");sg.addColorStop(.62,"#4a3020");sg.addColorStop(1,"#120d16");
    g.fillStyle=sg;g.beginPath();g.moveTo(x,y);g.lineTo(x+s,y);g.lineTo(x+s,y+s*.5);
    g.quadraticCurveTo(x+s*.5,y+s*.74,x,y+s*.5);g.closePath();g.fill();
    g.strokeStyle="rgba(60,36,14,.4)";g.lineWidth=Math.max(1,cell*.025);g.beginPath();
    g.moveTo(x,y+s*.2);g.quadraticCurveTo(x+s*.5,y+s*.27,x+s,y+s*.19);g.stroke();
    g.fillStyle="#cf9c62";
    for(const [a,b,r] of [[.22,.13,.035],[.66,.11,.045],[.46,.31,.03],[.83,.3,.03]]){g.beginPath();g.ellipse(x+s*a,y+s*b,s*r*1.3,s*r,0,0,7);g.fill();}
    g.fillStyle="#5aa636";                                    // turf hanging over the far edge
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<6;i++)g.quadraticCurveTo(x+s*(i+.5)/6,y+s*(i&1?.1:.15),x+s*(i+1)/6,y+s*.03);
    g.lineTo(x+s,y);g.closePath();g.fill();
    g.restore();
  }
  const colOf=i=>COL[(i-1+COL.length)%COL.length]||COL[0];
  // the colour's number, top-left, so key/door and plate/gate pairings still
  // read for a colour-blind player
  function colTag(g,px,py,cell,colIdx,c){
    g.font="900 "+Math.floor(cell*0.2)+"px Fredoka,sans-serif";
    g.textAlign="left";g.textBaseline="top";
    g.lineWidth=3;g.strokeStyle="rgba(0,0,0,.5)";g.strokeText(colIdx,px+3,py+2);
    g.fillStyle=c;g.fillText(colIdx,px+3,py+2);
  }
  // ---- a real key: bow, shaft and two teeth, glowing in its colour ----
  function drawKey(g,px,py,cell,colIdx){
    const c=colOf(colIdx), cx=px+cell/2, cy=py+cell/2, u=cell/100;
    g.save();
    g.fillStyle="rgba(24,40,10,.26)";g.beginPath();g.ellipse(cx+cell*.05,cy+cell*.3,cell*.26,cell*.08,.2,0,7);g.fill();
    const hg=g.createRadialGradient(cx,cy,1,cx,cy,cell*.46);
    hg.addColorStop(0,"rgba(255,255,255,.5)");hg.addColorStop(1,"rgba(255,255,255,0)");
    g.fillStyle=hg;g.fillRect(px,py,cell,cell);
    g.translate(cx,cy);g.rotate(-Math.PI/4);
    g.lineCap="round";
    g.shadowColor=c;g.shadowBlur=cell*.18;
    g.strokeStyle=c;g.lineWidth=Math.max(2,u*8);
    g.beginPath();g.arc(-u*16,0,u*12,0,7);g.stroke();            // bow
    g.beginPath();g.moveTo(-u*4,0);g.lineTo(u*30,0);g.stroke();  // shaft
    g.shadowBlur=0;
    g.lineWidth=Math.max(1.6,u*7);
    g.beginPath();g.moveTo(u*21,0);g.lineTo(u*21,u*11);g.stroke(); // teeth
    g.beginPath();g.moveTo(u*30,0);g.lineTo(u*30,u*8);g.stroke();
    g.strokeStyle="rgba(255,255,255,.65)";g.lineWidth=Math.max(1,u*2.4);   // the light along it
    g.beginPath();g.arc(-u*16,0,u*12,2.6,4.6);g.moveTo(-u*2,-u*1.6);g.lineTo(u*27,-u*1.6);g.stroke();
    g.restore();
    colTag(g,px,py,cell,colIdx,c);
  }
  // ---- a real door: an opening cut into the masonry, with a leaf that swings ----
  function drawDoor(g,px,py,cell,colIdx,open,nb){
    const c=colOf(colIdx), u=cell/100;
    drawWall(g,px,py,cell,nb);                    // the wall this door sits in
    const fw=cell*.13;                            // jamb thickness
    const x=px+fw, y=py+cell*.13, w=cell-2*fw, h=cell-cell*.13-fw*.6;
    const top=Math.min(w*.5,cell*.2);             // arched head
    g.save();
    path4(g,x,y,w,h,[top,top,0,0]);
    g.fillStyle="#1b1f2b";g.fill();               // the dark opening
    g.clip();
    if(open){
      // the leaf has swung inward — a foreshortened slab hinged on the left
      const lw=w*.34;
      const lg=g.createLinearGradient(x,0,x+lw,0);
      lg.addColorStop(0,"#8d5a2b");lg.addColorStop(1,"#5d3a19");
      g.fillStyle=lg;g.fillRect(x,y+h*.06,lw,h*.94);
      g.fillStyle="rgba(0,0,0,.35)";g.fillRect(x+lw,y,w*.1,h);
      g.strokeStyle=c;g.lineWidth=Math.max(1.4,u*4);g.globalAlpha=.9;
      g.beginPath();g.moveTo(x+lw*.55,y+h*.22);g.lineTo(x+lw*.55,y+h*.8);g.stroke();
      g.globalAlpha=1;
      const sp=g.createLinearGradient(x,y,x+w,y+h);   // light spilling through
      sp.addColorStop(0,"rgba(255,240,200,0)");sp.addColorStop(1,"rgba(255,240,200,.22)");
      g.fillStyle=sp;g.fillRect(x,y,w,h);
    }else{
      const dg=g.createLinearGradient(x,0,x+w,0);
      dg.addColorStop(0,"#a8642f");dg.addColorStop(.5,"#c07c3f");dg.addColorStop(1,"#8d5a2b");
      g.fillStyle=dg;g.fillRect(x,y,w,h);
      g.strokeStyle="rgba(0,0,0,.3)";g.lineWidth=Math.max(1.2,u*3.5);
      const pw=w*.56, ph=h*.3;                        // two recessed panels
      g.strokeRect(x+(w-pw)/2,y+h*.13,pw,ph);
      g.strokeRect(x+(w-pw)/2,y+h*.55,pw,ph);
      // the colour band + handle, so which key opens it is unmistakable
      g.fillStyle=c;g.globalAlpha=.85;g.fillRect(x,y+h*.44,w,Math.max(2,h*.07));g.globalAlpha=1;
      g.fillStyle="#ffe9a8";g.beginPath();g.arc(x+w*.8,y+h*.5,Math.max(1.5,u*5),0,7);g.fill();
      g.strokeStyle="rgba(0,0,0,.45)";g.lineWidth=Math.max(1,u*2.5);g.stroke();
    }
    g.restore();
    g.strokeStyle=open?"rgba(20,24,32,.75)":c;
    g.lineWidth=Math.max(1.8,u*4);
    path4(g,x,y,w,h,[top,top,0,0]);g.stroke();
    colTag(g,px,py,cell,colIdx,c);
  }
  // ---- a real portal: a glowing vortex ring with a spiral throat ----
  function drawPortal(g,px,py,cell,colIdx){
    const c=colOf(colIdx), cx=px+cell/2, cy=py+cell/2, R=cell*.4;
    g.save();
    g.translate(cx,cy);
    const rg=g.createRadialGradient(0,0,R*.1,0,0,R);
    rg.addColorStop(0,"#08101e");rg.addColorStop(.55,"rgba(10,18,34,.85)");rg.addColorStop(1,"rgba(10,18,34,0)");
    g.fillStyle=rg;g.beginPath();g.ellipse(0,0,R,R*.9,0,0,7);g.fill();
    g.shadowColor=c;g.shadowBlur=cell*.22;
    g.strokeStyle=c;g.lineWidth=Math.max(2,cell*.055);
    g.beginPath();g.ellipse(0,0,R*.94,R*.86,0,0,7);g.stroke();
    g.shadowBlur=0;
    // spiral throat — a couple of turns tightening to the centre
    g.globalAlpha=.85;g.lineWidth=Math.max(1.6,cell*.04);g.lineCap="round";
    g.beginPath();
    for(let i=0;i<=44;i++){
      const t=i/44, a=t*Math.PI*2.6-0.7, r=R*(.78-.66*t);
      const X=Math.cos(a)*r, Y=Math.sin(a)*r*.9;
      if(i)g.lineTo(X,Y);else g.moveTo(X,Y);
    }
    g.stroke();
    g.globalAlpha=.75;g.fillStyle="#fff";
    g.beginPath();g.arc(0,0,Math.max(1.4,cell*.045),0,7);g.fill();
    g.globalAlpha=1;
    g.restore();
    colTag(g,px,py,cell,colIdx,c);
  }
  // ---- a pressure plate: a raised pad that visibly sinks when held down ----
  function drawPlate(g,px,py,cell,colIdx,pressed){
    const c=colOf(colIdx), cx=px+cell/2, cy=py+cell/2, R=cell*.32;
    g.save();
    g.fillStyle="rgba(0,0,0,.3)";
    rr(g,px+cell*.12,py+cell*.12,cell*.76,cell*.76,Math.max(3,cell*.14));g.fill();
    const lift=pressed?0:cell*.055;
    const pg=g.createLinearGradient(0,cy-R,0,cy+R);
    if(pressed){pg.addColorStop(0,"#2f3a46");pg.addColorStop(1,"#3d4a58");}
    else{pg.addColorStop(0,"#dfe5ef");pg.addColorStop(1,"#9aa4b4");}
    g.fillStyle=pg;
    g.beginPath();g.arc(cx,cy-lift,R,0,7);g.fill();
    if(!pressed){ // a shadow under the near rim gives the button its height
      g.strokeStyle="rgba(0,0,0,.35)";g.lineWidth=Math.max(1.5,cell*.045);
      g.beginPath();g.arc(cx,cy-lift+cell*.02,R,0.15,Math.PI-0.15);g.stroke();
    }
    g.strokeStyle=c;g.lineWidth=Math.max(2,cell*.06);
    if(pressed){g.shadowColor=c;g.shadowBlur=cell*.22;}
    g.beginPath();g.arc(cx,cy-lift,R*.62,0,7);g.stroke();
    g.shadowBlur=0;
    g.restore();
    colTag(g,px,py,cell,colIdx,c);
  }
  // ---- a gate: a hazard-striped barrier that retracts into its posts ----
  function drawGate(g,px,py,cell,colIdx,open){
    const c=colOf(colIdx);
    const m=Math.max(2,cell*0.06), x=px+m, y=py+m, s=cell-2*m, rad=Math.max(4,cell*.16);
    g.save();rr(g,x,y,s,s,rad);g.clip();
    g.fillStyle=open?"rgba(84,214,106,.13)":"rgba(0,0,0,.34)";g.fillRect(x,y,s,s);
    g.fillStyle="rgba(255,255,255,.14)";                    // the posts stay put
    g.fillRect(x,y,s*.14,s);g.fillRect(x+s*.86,y,s*.14,s);
    const bh=s*.22, by=y+s*.5-bh/2;
    g.globalAlpha=open?.32:1;
    if(open){                                               // retracted into both posts
      g.fillStyle=c;g.fillRect(x,by,s*.2,bh);g.fillRect(x+s*.8,by,s*.2,bh);
    }else{
      g.fillStyle=c;g.fillRect(x,by,s,bh);
      g.save();g.beginPath();g.rect(x,by,s,bh);g.clip();
      g.strokeStyle="rgba(0,0,0,.45)";g.lineWidth=s*.09;
      for(let i=-1;i<7;i++){const o=x+i*s*.24;
        g.beginPath();g.moveTo(o,by+bh);g.lineTo(o+bh,by);g.stroke();}
      g.restore();
    }
    g.globalAlpha=1;g.restore();
    g.strokeStyle=c;g.lineWidth=1.8;rr(g,x,y,s,s,rad);g.stroke();
    colTag(g,px,py,cell,colIdx,c);
  }
  // a one-way tile: a big chevron pointing the only way out (dir 0=N 1=E 2=S 3=W)
  function drawArrow(g,px,py,cell,dir){
    const cx=px+cell/2, cy=py+cell/2, r=cell*.3;
    g.save();g.translate(cx,cy);g.rotate(dir*Math.PI/2); // art points north at dir 0
    g.fillStyle="rgba(255,255,255,.13)";
    g.beginPath();g.arc(0,0,cell*.42,0,7);g.fill();
    g.strokeStyle="#ffd66b";g.lineWidth=Math.max(3,cell*.1);
    g.lineCap="round";g.lineJoin="round";
    g.beginPath();g.moveTo(-r*.7,r*.28);g.lineTo(0,-r*.42);g.lineTo(r*.7,r*.28);g.stroke();
    g.beginPath();g.moveTo(-r*.7,r*.85);g.lineTo(0,r*.15);g.lineTo(r*.7,r*.85);g.stroke();
    g.restore();
  }
  // draw every tile of the board. Called from mgDraw AFTER the grass, BEFORE
  // the blueprint outlines, so targets and bricks read on top of the terrain.
  function draw(g,rs,cell){
    if(!rs||!rs.tiles)return;
    // walls and doors are one structure: a wall butts seamlessly against the
    // door's jamb, so a door reads as an opening cut into the wall
    const joins=k=>{const t=rs.tiles.get(k);return !!(t&&(t.t==="wall"||t.t==="door"));};
    const nbOf=(gx,gy)=>({n:joins(gx+"_"+(gy-1)),e:joins((gx+1)+"_"+gy),
                          s:joins(gx+"_"+(gy+1)),w:joins((gx-1)+"_"+gy)});
    /* the shade the masonry throws on the grass south-east of it, as one
       shape, before any of it is drawn */
    g.fillStyle="rgba(24,40,12,.24)";g.beginPath();
    for(const k of rs.tiles.keys())if(joins(k)){const q=k.split("_");g.rect(+q[0]*cell+cell*.13,+q[1]*cell+cell*.2,cell,cell*.9);}
    g.fill();
    for(const [k,t] of rs.tiles){
      const q=k.split("_"), gx=+q[0], gy=+q[1], px=gx*cell, py=gy*cell;
      const n=(t.a|0)||1;
      if(t.t==="wall")drawWall(g,px,py,cell,nbOf(gx,gy));
      else if(t.t==="pit")drawPit(g,px,py,cell,rs.bricks.has(k));
      else if(t.t==="key")drawKey(g,px,py,cell,n);
      else if(t.t==="door")drawDoor(g,px,py,cell,n,rs.keys.has(t.a),nbOf(gx,gy));
      else if(t.t==="portal")drawPortal(g,px,py,cell,n);
      else if(t.t==="plate")drawPlate(g,px,py,cell,n,rs.bricks.has(k)||(rs.x+"_"+rs.y)===k);
      else if(t.t==="gate")drawGate(g,px,py,cell,n,platesPressed(rs,t.a));
      else if(t.t==="arrow")drawArrow(g,px,py,cell,t.a|0);
      /* a type registered from another file brings its own art with it —
         see js/game/cyber.js, which adds the keypad and the note */
      else if(DEFS[t.t]&&DEFS[t.t].draw)DEFS[t.t].draw(g,px,py,cell,t,rs,k);
    }
  }

  window.CC_TILES={DEFS,TYPES,COL,seed,at,solid,enter,isFilledPit,openPit,draw,platesPressed,canLeave};
})();
