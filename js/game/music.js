"use strict";
/* =====================================================================
   CodeCraft — music
   ---------------------------------------------------------------------
   Two looping themes, played on the instruments in sound.js. There is no
   audio file in this repo and this does not add one: a recorded loop is
   1-3MB per track, needs a licence you have to be able to show a store
   reviewer, and has to be cached for offline. Both themes below are a few
   kilobytes of note data.

   It also buys something a recording cannot: the music follows the game.
   Entering a challenge crossfades to a calmer theme in the relative minor;
   at night the world's drums go home and a music box plays; and when a
   program runs, the beat comes in with its first step and keeps time with
   the robot, while the tune is left to the program itself (sound.js,
   "a program is a tune").

   Three rules it has to keep:
     1. Never start without a gesture. Browsers suspend AudioContext until
        the user acts, and a game that fights that policy is a game that
        sometimes has no sound at all.
     2. Never drown what the game says. The tune sits under every sound
        that answers the player, and steps back for a win (`duck`).
     3. Never run when nobody is listening. Hidden tab, muted, or music
        switched off — the scheduler stops, it does not just go quiet.
   ===================================================================== */
(function(){
if(window.__music)return; window.__music=1;

/* ---------------- the two themes ----------------
   MIDI numbers. 60 is middle C. A chord is [root, third, fifth] and the
   arp walks it; `mel` holds one row per bar and eight eighth-note slots
   per row, null for a rest — laid out so a tune can be read down the page
   rather than decoded from step offsets.

   World is C major and Focus is A minor — relative keys, the same seven
   notes, so a crossfade between them can never land on a wrong note, and
   neither can anything sound.js plays over them. */
const _=null;
const C=[48,52,55],G=[43,47,50],Am=[45,48,52],F=[41,45,48],Dm=[50,53,57],Em=[52,55,59];
/* the world's own tune, chosen by the owner from the audition page. It was
   the whole loop until v279: eight bars, back again every sixteen seconds. */
const TUNE=[
  [67,69,72,_,74,_,72,_],[71,_,74,_,71,69,67,_],
  [69,72,76,_,74,_,72,_],[72,69,65,_,69,_,_,_],
  [67,69,72,76,79,_,76,_],[74,_,71,_,74,76,74,_],
  [72,69,65,69,72,_,_,_],[67,71,74,_,79,_,_,_]], TUNE_C=[C,G,Am,F,C,G,F,G];
/* a second strain: longer notes, and it starts from the minor */
const SONG=[
  [76,_,_,_,74,_,72,_],[69,_,_,72,_,_,_,_],
  [76,_,_,_,79,_,76,_],[74,_,_,_,_,_,71,72],
  [76,_,_,_,81,_,79,_],[77,_,76,_,72,_,_,_],
  [74,_,_,76,77,_,74,_],[79,_,_,_,74,_,71,_]], SONG_C=[Am,F,C,G,Am,F,Dm,G];
/* and a clearing: a few notes, no drums, room to hear the birds */
const REST=[
  [_,_,81,_,_,_,79,_],[76,_,_,_,_,_,_,_],
  [_,_,79,_,_,_,74,_],[72,_,_,_,_,_,_,_],
  [_,_,77,_,_,_,76,_],[79,_,_,_,_,_,76,_],
  [77,_,_,_,74,_,_,_],[_,_,71,_,74,_,79,_]], REST_C=[F,C,G,Am,F,C,Dm,G];

/* How loud each player is, 1 being as loud as a reward, and `vol` for the
   whole of a theme. They were set by measuring the mix through what a phone
   can play (over 300Hz): the tune lies 6-10dB under a sound that answers a
   touch, which is where the old one lay. */
const TRACKS={
  world:{
    bpm:116, bars:48, barsPerChord:1, swing:.055, vol:.72,
    prog:[...TUNE_C,...TUNE_C,...SONG_C,...TUNE_C,...REST_C,...SONG_C],
    mel:[...TUNE,...TUNE,...SONG,...TUNE,...REST,...SONG],
    /* who plays each eight bars. The same tune comes round three times and
       never from the same hands, so a loop is a minute and forty. */
    parts:[
      {lead:"kal",g:.36,arp:"mar",pat:[0,2,1,3,2,1,2,0],drums:1},
      {lead:"oca",g:.25,arp:"kal",pat:[0,1,2,3,2,3,2,1],drums:1,third:.45},
      {lead:"oca",g:.27,arp:"mar",pat:[0,2,3,2,1,2,3,2],drums:1,pad:1},
      {lead:"mar",g:.4, arp:"kal",pat:[3,2,1,2,0,2,1,2],drums:1,third:.4},
      {lead:"kal",g:.3, arp:"kal",pat:[0,2,3,2,1,2,3,2],drums:0,pad:1},
      {lead:"kal",g:.36,arp:"mar",pat:[0,3,2,3,1,3,2,3],drums:1,pad:1,third:.4}
    ],
    bass:{steps:[0,6,8,14],gain:.24}, arp:{every:2,gain:.12},
    drums:{kick:[0,8],snare:[4,12],hat:[0,2,4,6,8,10,12,14]}
  },
  /* A challenge wants a pulse to work against, not a tune to follow. Its
     tempo is the board's own: two sixteenths are exactly one step of the
     robot at 1× (340ms), so the two can keep time together. */
  focus:{
    bpm:60/.68, bars:16, barsPerChord:1, swing:0, vol:1,
    prog:[Am,F,C,G,Am,F,C,G,F,G,Em,Am,F,C,Dm,G],
    mel:[[69,_,_,72,_,_,_,_],[_,_,_,_,_,_,_,_],[67,_,_,72,_,_,_,_],[_,_,_,_,_,_,_,_],
         [76,_,_,72,_,_,_,_],[_,_,_,_,69,_,_,_],[67,_,_,_,72,_,74,_],[_,_,_,_,_,_,_,_],
         [_,_,72,_,_,_,69,_],[_,_,_,_,74,_,_,_],[71,_,_,_,_,_,67,_],[69,_,_,_,_,_,_,_],
         [_,_,_,72,_,_,76,_],[_,_,_,_,_,_,_,_],[74,_,_,72,_,_,69,_],[67,_,_,_,_,_,_,_]],
    parts:[
      {lead:"kal",g:.27,arp:"mar",pat:[0,2,1,2,3,2,1,2],drums:.5,pad:1},
      {lead:"kal",g:.27,arp:"mar",pat:[0,1,2,3,2,1,2,1],drums:.5,pad:1}
    ],
    bass:{steps:[0,8,11],gain:.17}, arp:{every:2,gain:.14},
    drums:{kick:[0,8,10],snare:[4,12],hat:[2,6,10,14]}
  }
};

const VOL=1;                    // the tune's ceiling; each player's level is in the track
const LOOKAHEAD=0.30;           // seconds of notes scheduled in advance
const TICK=110;                 // ms between scheduler wake-ups

let timer=null,playing=false,mode="world",track=TRACKS.world;
let step=0,nextT=0,scheduled=0,dark=false,led=0;
/* where each theme goes on from: the next eight bars, not bar one again. A
   player is in and out of levels all day and would only hear its opening. */
const from={world:0,focus:0};
const leave=()=>{from[track===TRACKS.world?"world":"focus"]=Math.ceil(step/128)*128%loopLen();};

/* the diatonic third under a note: a second voice that is always in key */
const DEG=[0,2,4,5,7,9,11];
const under=n=>{const o=Math.floor(n/12),d=DEG.indexOf(n%12)-2;return d<0?(o-1)*12+DEG[d+7]:o*12+DEG[d];};
/* a hand is never exactly on the beat, or exactly as strong twice */
const hand=i=>{const x=Math.sin(i*12.9898+4.1)*43758.5453;return x-Math.floor(x);};

const beat=()=>60/track.bpm;
const stepDur=()=>beat()/4;
const loopLen=()=>track.bars*16;

/* One 16th note of the loop, into the room `R`. Everything is derived from
   `i`, so the loop has no state to drift out of sync. `how`: is it night,
   is a program running. */
function play1(R,i,t,how){
  const S=CC_SOUND,T=track,bar=Math.floor(i/16),inBar=i%16;
  const P=T.parts[Math.floor(bar/8)%T.parts.length], ch=T.prog[Math.floor(bar/T.barsPerChord)%T.prog.length];
  const say=(ins,m,at,g,o,wet)=>{const n=S.note(ins,m);
    ahead.push([at,S.fire(R,n.buf,at,g*T.vol,wet?R.mWet:R.mDry,Object.assign({rate:n.rate},o))]);scheduled++;};
  const h=hand(i), g=.88+.24*h, late=(inBar%4===2?T.swing*beat()/2:0)+h*.006, at=t+late;
  const night=how.night&&T===TRACKS.world, run=how.run, fill=bar%8===7&&inBar>=12;

  if(T.bass.steps.indexOf(inBar)>=0)
    say("bas",ch[0]-(ch[0]>=48?12:0),t,T.bass.gain*(night?.7:1)*(inBar?.8:1));

  if(P.pad&&inBar===0)
    ch.forEach((m,k)=>say("pad",m+12,t,.07,{hold:beat()*4,pan:(k-1)*.35},true));

  if(i%T.arp.every===0){
    const idx=P.pat[(i/T.arp.every)%P.pat.length], tones=[ch[0],ch[1],ch[2],ch[0]+12];
    say(P.arp,tones[idx]+12,at,T.arp.gain*g*(night?.8:1),{pan:idx%2?.3:-.3},true);
  }

  const drums=night?0:run?1:P.drums;
  if(drums){
    if(T.drums.kick.indexOf(inBar)>=0&&(run||T===TRACKS.world))say("kick",0,t,.2*drums*(inBar?.8:1));
    if(T.drums.snare.indexOf(inBar)>=0)T===TRACKS.world||run?say("brsh",0,at,.085*g,{pan:.12}):say("tik",0,at,.035);
    if(T.drums.hat.indexOf(inBar)>=0)say("shk",0,at,(inBar%4===2?.075:.045)*g*drums,{pan:-.25});
    if(fill&&run!==1)say("shk",0,at,.05*g,{pan:.25});
  }

  /* while a program runs in a level the tune is the program's */
  if(inBar%2===0&&!run){
    const row=T.mel[bar%T.mel.length], k=inBar/2, n=row?row[k]:null;
    if(n){
      const lead=night?"box":P.lead, L=P.g*(night?.7:1)*g;
      let len=1;while(k+len<8&&row[k+len]==null)len++;
      const o=S.INST[lead].hold?{hold:Math.min(1.3,len*beat()/2)}:{};
      say(lead,n,at,L,o,true);
      if(P.third&&!night&&k%4===0)say(P.lead==="oca"?"oca":"kal",under(n),at,L*P.third,o,true);
    }
  }
}

let rendering=false,ahead=[];      // ahead: what is written down and not played yet
const level=()=>typeof mgState!=="undefined"&&mgState;
let away=false;                    // a robot that runs where there is no level: down the cave (chase-ui.js)
const how=()=>{const m=level();return {night:dark,run:mode==="focus"&&(away||m&&m.running&&!m.stepping)?1:0};};
function tick(){
  if(!playing||rendering)return;
  /* muted is the game-wide sound switch and musicOff is music only; both
     are plain globals, so they are read here rather than subscribed to. */
  if(muted||musicOff||document.hidden){ suspend(); return; }
  const a=actx; if(!a)return;
  if(a.state!=="running")return;            // waiting on a gesture, or a phone call
  const R=CC_SOUND.ear();
  ahead=ahead.filter(x=>x[0]>a.currentTime);
  if(nextT<a.currentTime)nextT=a.currentTime+.06;
  while(nextT<a.currentTime+LOOKAHEAD){
    /* night and day change hands between two strains, never inside one */
    if(step%128===0&&window.CC_AIR)dark=CC_AIR.hour(performance.now()).night>.5;
    play1(R,step,nextT,how());
    nextT+=stepDur();
    step=(step+1)%loopLen();
  }
}
/* The robot sets the time. The first step of a run is beat one, and after
   that the tune leans towards each step as it comes (a timer is never
   exact), a few ms at a time, too little to hear. sound.js plays the note. */
function follow(ms,first){
  if(!playing||mode!=="focus"||!actx||actx.state!=="running"||ms<160)return;
  const d=stepDur(), t=actx.currentTime;
  if(first){
    for(const [at,s] of ahead)if(at>t)try{s.stop(t);}catch(_){}      // the old beat stops here
    ahead=[]; step=Math.ceil(step/64)*64%loopLen(); nextT=t+.002; led=1; tick(); return;
  }
  if(!led)return;
  let e=(t-nextT)%d; if(e>d/2)e-=d; if(e<-d/2)e+=d;
  nextT+=Math.max(-.012,Math.min(.012,e*.4));
}
function gainTo(v,secs){
  const a=actx; if(!a||!bus)return;
  const t=a.currentTime;
  for(const n of [bus.tune,bus.tuneW]){
    const g=n.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(Math.max(g.value,.0001),t);
    g.linearRampToValueAtTime(v,t+secs);
  }
}
let bus=null,swapping=null;
function suspend(){
  if(playing)leave();
  gainTo(0,.2);
  clearInterval(timer); timer=null; playing=false;
}

function musicStart(){
  if(muted||musicOff||document.hidden)return;
  if(!CC_SOUND.audio())return;
  bus=CC_SOUND.ear(); CC_SOUND.wake();
  if(playing)return;
  clearTimeout(swapping); track=TRACKS[mode];
  playing=true; step=from[mode]; nextT=actx.currentTime+.08;
  gainTo(VOL,1.2);
  clearInterval(timer); timer=setInterval(tick,TICK); tick();
}
function musicStop(){ suspend(); }

/* Crossfade rather than cut: the two themes share a key, so a half-second
   dip between them reads as the game changing gear. */
function musicMode(m){
  if(!TRACKS[m]||m===mode)return;
  mode=m; led=0;
  if(!playing){track=TRACKS[m];return;}
  gainTo(0,.4); clearTimeout(swapping);
  swapping=setTimeout(()=>{
    if(!playing){track=TRACKS[mode];return;}
    leave(); track=TRACKS[mode]; step=from[mode]; nextT=actx.currentTime+.06; gainTo(VOL,.7);
  },430);
}

/* The challenge flag is `.mg` on #editor — the same class the CSS reads,
   and the reason nothing else in the game has to know music exists.
   (mgState is a top-level let, so it never lands on window.) */
function watch(){
  const ed=document.getElementById("editor"); if(!ed)return;
  const sync=()=>musicMode(ed.classList.contains("mg")?"focus":"world");
  new MutationObserver(sync).observe(ed,{attributes:true,attributeFilter:["class"]});
  sync();
}

/* Autoplay policy: the context stays suspended until a real gesture, so
   arm on the first one and let Play be the usual trigger. */
function arm(){
  const go=()=>{ musicStart(); };
  document.addEventListener("pointerdown",go,{once:true});
  document.addEventListener("keydown",go,{once:true});
  const p=document.getElementById("playBtn");
  if(p)p.addEventListener("click",go);
}
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)suspend();
  else if(!muted&&!musicOff&&window.__musicArmed)musicStart();
});

if(document.readyState!=="complete")
  document.addEventListener("DOMContentLoaded",()=>{watch();arm();});
else {watch();arm();}
document.addEventListener("pointerdown",()=>{window.__musicArmed=1;},{once:true});

window.musicStart=musicStart; window.musicStop=musicStop; window.musicMode=musicMode;
/* Rendering the loop offline is the only way to check what it actually
   sounds like without a speaker: it catches the two faults note data can
   have that state cannot show — silence, and a mix that clips. `o`:
   {from: bar, night, run, keep: the samples too}. */
function render(secs,which,o){
  if(!(window.OfflineAudioContext||window.webkitOfflineAudioContext))return Promise.resolve(null);
  o=o||{};
  const keep={track,scheduled};
  /* The live scheduler must sit out the render: play1 reads `track`, so a
     tick in between would play the live tune from the wrong one. */
  rendering=true;
  const done=()=>{track=keep.track;scheduled=keep.scheduled;ahead=[];rendering=false;};
  let i=0;
  try{
    return CC_SOUND.render(secs,R=>{
      R.tune.gain.value=R.tuneW.gain.value=VOL;
      track=TRACKS[which]||TRACKS.world;
      for(let t=.01;t<secs;t+=stepDur(),i++)play1(R,(i+(o.from||0)*16)%loopLen(),t,{night:!!o.night,run:o.run?1:0});
    }).then(buf=>{
      done();
      let peak=0,sum=0,n=0;
      for(let c=0;c<buf.numberOfChannels;c++){const d=buf.getChannelData(c);
        for(let k=0;k<d.length;k++){const v=Math.abs(d[k]);if(v>peak)peak=v;sum+=d[k]*d[k];n++;}}
      const r={peak:+peak.toFixed(4),rms:+Math.sqrt(sum/n).toFixed(4),notes:i};
      if(o.keep)r.buf=buf;
      return r;
    },e=>{done();throw e;});
  }catch(e){done();return Promise.reject(e);}
}

window.CC_MUSIC={
  render,follow,running(on){away=!!on;},
  state:()=>({playing,mode,step,scheduled,dark,
              ctx:actx?actx.state:null,
              gain:bus?+bus.tune.gain.value.toFixed(3):null,
              timer:!!timer}),
  tracks:TRACKS
};
})();
