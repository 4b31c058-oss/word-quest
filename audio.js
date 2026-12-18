// 音樂與音效：全部用 Web Audio 即時合成，不需要任何音樂檔。
// 每首曲子都是這個遊戲原創的和弦進行與旋律。
let ac=null,master,musBus,musLP,fxBus,rvM,rvF,noiseB,distIn,droneG=null,droneNodes=[];
let musicOn=true,sfxOn=true;
const mtof=m=>440*Math.pow(2,(m-69)/12);
const rand=(a,b)=>a+Math.random()*(b-a);

function impulse(sec,decay){const n=Math.floor(ac.sampleRate*sec),b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,decay)}return b}
function curve(k){const n=2048,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/n-1;c[i]=(1+k)*x/(1+k*Math.abs(x))}return c}

export function audio(){
  if(!ac){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
    try{ac=new C()}catch(e){return null}
    const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=10;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.2;
    master=ac.createGain();master.gain.value=.9;master.connect(comp);comp.connect(ac.destination);
    musLP=ac.createBiquadFilter();musLP.type='lowpass';musLP.frequency.value=20000;musLP.Q.value=.8;musLP.connect(master);
    musBus=ac.createGain();musBus.gain.value=musicOn?.42:0;musBus.connect(musLP);
    fxBus=ac.createGain();fxBus.gain.value=sfxOn?1.3:0;fxBus.connect(master);
    const ir=impulse(2.4,2.8);
    const cm=ac.createConvolver();cm.buffer=ir;rvM=ac.createGain();rvM.gain.value=.3;rvM.connect(cm);cm.connect(musBus);
    const cf=ac.createConvolver();cf.buffer=ir;rvF=ac.createGain();rvF.gain.value=.3;rvF.connect(cf);cf.connect(fxBus);
    noiseB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const ws=ac.createWaveShaper();ws.curve=curve(40);ws.oversample='2x';const dl=ac.createBiquadFilter();dl.type='lowpass';dl.frequency.value=3000;
    distIn=ac.createGain();distIn.connect(ws);ws.connect(dl);dl.connect(musBus);
    setInterval(tick,25);
    document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else ac.resume()});
    if(want)start(want);
  }
  if(ac.state==='suspended'&&!document.hidden)ac.resume();
  return ac;
}
export function setMusic(on){musicOn=on;if(ac){musBus.gain.setTargetAtTime(on?.42:0,ac.currentTime,.05);if(droneG)droneG.gain.setTargetAtTime(on?.05:0,ac.currentTime,.1)}}
export function setSfx(on){sfxOn=on;if(ac)fxBus.gain.setTargetAtTime(on?1.3:0,ac.currentTime,.05)}

/* ---------- 基本聲音 ---------- */
// b = {out, rv}：輸出到哪條匯流排、殘響送到哪裡
function voice({b,type='sine',f,t,dur,vol=.1,a=.005,r=.08,decay=false,slide=0,slideT,det=0,lp=0,lpEnd=0,q=1,vib=0,send=0}){
  const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+(slideT||dur));if(det)o.detune.value=det;
  const end=t+dur+(decay?0:r)+.05;let n=o;
  if(vib){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=5.5;lg.gain.value=f*vib;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(end)}
  if(lp){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(lp,t);if(lpEnd)fl.frequency.exponentialRampToValueAtTime(lpEnd,t+dur);fl.Q.value=q;n.connect(fl);n=fl}
  const g=ac.createGain();
  if(decay){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
  else{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);g.gain.setValueAtTime(vol,t+Math.max(a,dur));g.gain.linearRampToValueAtTime(0,t+dur+r)}
  n.connect(g);g.connect(b.out);
  if(send){const s=ac.createGain();s.gain.value=send;g.connect(s);s.connect(b.rv)}
  o.start(t);o.stop(end);
}
function nz({b,t,dur,vol=.2,type='lowpass',f=1000,fEnd=0,q=1,a=.002,send=0}){
  const s=ac.createBufferSource();s.buffer=noiseB;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(fEnd)fl.frequency.exponentialRampToValueAtTime(fEnd,t+dur);fl.Q.value=q;
  const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(fl);fl.connect(g);g.connect(b.out);if(send){const x=ac.createGain();x.gain.value=send;g.connect(x);x.connect(b.rv)}
  s.start(t,dur<1.2?Math.random()*.8:0);s.stop(t+dur+.05);
}

/* ---------- 樂器 ---------- */
const I={
  bass:(b,t,m,d,v=1)=>{voice({b,type:'sawtooth',f:mtof(m),t,dur:d*.9,vol:.12*v,r:.04,lp:1000,lpEnd:280,q:5});voice({b,type:'sine',f:mtof(m),t,dur:d*.9,vol:.2*v,r:.05})},
  sub:(b,t,m,d,v=1)=>voice({b,type:'triangle',f:mtof(m),t,dur:d*.9,vol:.26*v,r:.06}),
  walk:(b,t,m,d,v=1)=>voice({b,type:'triangle',f:mtof(m),t,dur:d*.85,vol:.17*v,a:.01,decay:true}),
  pluck:(b,t,m,d,v=1)=>{voice({b,type:'triangle',f:mtof(m),t,dur:Math.min(1.2,d*2+.3),vol:.1*v,decay:true,send:.35});voice({b,type:'square',f:mtof(m),t,dur:.12,vol:.02*v,decay:true,lp:3000})},
  koto:(b,t,m,d,v=1)=>{const f=mtof(m);voice({b,type:'sawtooth',f:f*.985,slide:f,slideT:.04,t,dur:Math.min(1.4,d*2+.4),vol:.07*v,decay:true,lp:2600,lpEnd:700,send:.4});voice({b,type:'triangle',f:f*2,t,dur:.3,vol:.03*v,decay:true})},
  chip:(b,t,m,d,v=1)=>voice({b,type:'square',f:mtof(m),t,dur:Math.min(.25,d),vol:.035*v,decay:true,lp:1800}),
  pad:(b,t,ms,d,v=1)=>ms.forEach(m=>[-8,8].forEach(dt=>voice({b,type:'sawtooth',f:mtof(m),det:dt,t,dur:d,vol:.022*v,a:Math.min(.5,d/3),r:.5,lp:1200,send:.5}))),
  choir:(b,t,ms,d,v=1)=>ms.forEach(m=>voice({b,type:'sawtooth',f:mtof(m),t,dur:d,vol:.035*v,a:Math.min(.6,d/3),r:.6,lp:1300,q:3,vib:.006,send:.6})),
  organ:(b,t,ms,d,v=1)=>ms.forEach(m=>[1,2,3].forEach((h,i)=>voice({b,type:'sine',f:mtof(m)*h,t,dur:d,vol:[.045,.022,.014][i]*v,a:.06,r:.3,send:.45}))),
  stab:(b,t,ms,d,v=1)=>ms.forEach(m=>{voice({b,type:'triangle',f:mtof(m),t,dur:.45,vol:.05*v,decay:true,send:.2});voice({b,type:'sine',f:mtof(m)*2,t,dur:.2,vol:.015*v,decay:true})}),
  power:(b,t,ms,d,v=1)=>ms.forEach(m=>[-6,6].forEach(dt=>voice({b:{out:distIn,rv:b.rv},type:'sawtooth',f:mtof(m),det:dt,t,dur:d*.85,vol:.035*v,r:.03}))),
  brass:(b,t,m,d,v=1)=>[-5,5].forEach(dt=>voice({b,type:'sawtooth',f:mtof(m),det:dt,t,dur:d*.92,vol:.05*v,a:.04,r:.12,lp:2400,q:1.5,vib:.004,send:.3})),
  lead:(b,t,m,d,v=1)=>voice({b,type:'square',f:mtof(m),t,dur:d*.92,vol:.04*v,a:.01,r:.1,lp:3000,vib:.006,send:.3}),
  saw:(b,t,m,d,v=1)=>[-9,9].forEach(dt=>voice({b,type:'sawtooth',f:mtof(m),det:dt,t,dur:d*.92,vol:.035*v,a:.02,r:.15,lp:2200,vib:.008,send:.4})),
  bell:(b,t,m,d,v=1)=>{const f=mtof(m);voice({b,type:'sine',f,t,dur:1.6,vol:.08*v,decay:true,send:.5});voice({b,type:'sine',f:f*2.76,t,dur:.6,vol:.03*v,decay:true,send:.5});voice({b,type:'sine',f:f*5.4,t,dur:.25,vol:.012*v,decay:true})},
  box:(b,t,m,d,v=1)=>{const f=mtof(m);voice({b,type:'sine',f,t,dur:.9,vol:.07*v,decay:true,send:.6});voice({b,type:'sine',f:f*4,t,dur:.3,vol:.02*v,decay:true,send:.6})},
  whistle:(b,t,m,d,v=1)=>voice({b,type:'sine',f:mtof(m),t,dur:d*.9,vol:.07*v,a:.03,r:.08,vib:.012,send:.3}),
  // 打擊樂（第四個參數是音高，定音鼓會用到）
  kick:(b,t,v=1)=>{voice({b,type:'sine',f:150,slide:42,slideT:.12,t,dur:.32,vol:.5*v,decay:true});nz({b,t,dur:.02,vol:.12*v,f:3000})},
  snare:(b,t,v=1)=>{nz({b,t,dur:.18,vol:.24*v,type:'bandpass',f:1800,q:.7,send:.15});voice({b,type:'triangle',f:190,slide:140,t,dur:.1,vol:.16*v,decay:true})},
  rim:(b,t,v=1)=>voice({b,type:'square',f:1700,t,dur:.03,vol:.04*v,decay:true,lp:3000}),
  hat:(b,t,v=1)=>nz({b,t,dur:.04,vol:.08*v,type:'highpass',f:7500}),
  ohat:(b,t,v=1)=>nz({b,t,dur:.22,vol:.07*v,type:'highpass',f:7000}),
  ride:(b,t,v=1)=>{nz({b,t,dur:.3,vol:.04*v,type:'highpass',f:6000});voice({b,type:'square',f:5100,t,dur:.2,vol:.006*v,decay:true})},
  clap:(b,t,v=1)=>[0,.012,.024].forEach(x=>nz({b,t:t+x,dur:.1,vol:.16*v,type:'bandpass',f:1300,q:1.2,send:.2})),
  crash:(b,t,v=1)=>nz({b,t,dur:1.3,vol:.11*v,type:'highpass',f:4500,send:.4}),
  timp:(b,t,v=1,m=45)=>{const f=mtof(m);voice({b,type:'sine',f,slide:f*.96,t,dur:1.1,vol:.32*v,decay:true,send:.4});nz({b,t,dur:.08,vol:.07*v,f:400})},
  taiko:(b,t,v=1)=>{voice({b,type:'sine',f:105,slide:58,slideT:.2,t,dur:.6,vol:.5*v,decay:true,send:.3});nz({b,t,dur:.12,vol:.12*v,f:350})},
  tom:(b,t,v=1)=>voice({b,type:'sine',f:240,slide:150,t,dur:.22,vol:.22*v,decay:true}),
  block:(b,t,v=1)=>{voice({b,type:'square',f:1500,t,dur:.04,vol:.035*v,decay:true,lp:2500});voice({b,type:'triangle',f:900,t,dur:.05,vol:.05*v,decay:true})},
  clank:(b,t,v=1)=>{[1,2.43,3.71].forEach((h,i)=>voice({b,type:'square',f:330*h,t,dur:.25-i*.06,vol:.022*v,decay:true,lp:5000,send:.25}));nz({b,t,dur:.05,vol:.1*v,type:'highpass',f:3000})},
  sleigh:(b,t,v=1)=>{nz({b,t,dur:.08,vol:.06*v,type:'highpass',f:9000});voice({b,type:'sine',f:rand(4200,4600),t,dur:.1,vol:.012*v,decay:true});voice({b,type:'sine',f:rand(5300,5700),t,dur:.08,vol:.01*v,decay:true})},
};

/* ---------- 曲目 ---------- */
// prog：每小節的和弦（根音相對 key 的半音數、和弦種類）。
// 一般聲部 p：每格一個 16 分音符；a/b/c = 和弦第 1/2/3 音，d = 高八度根音，數字 = 相對和弦根音的半音，x/o = 根音（o 較輕），- 延長，. 休止。
// chord 聲部：x/o 彈整個和弦；drum 聲部：x 重擊、o 輕擊。
// lead：每小節 16 格，數字 = 相對 key 的半音數。
const Lr=(...rows)=>rows.map(r=>r.trim().split(/\s+/));
const TRACKS={
  // 準備大廳：營火邊的奇幻冒險
  lobby:{vol:1.2,bpm:88,key:62,prog:[[0,'m'],[-4,'M'],[3,'M'],[-2,'M'],[0,'m'],[-4,'M'],[-2,'M'],[-5,'M']],layers:[
    {i:'pad',chord:1,p:'x---------------',o:-12,v:.9},
    {i:'pluck',p:'a.b.c.d.c.b.a.b.',o:0,v:.8},
    {i:'sub',p:'x-------c-------',o:-24},
    {i:'timp',drum:1,p:'x...............',o:-24,v:.5},
    {i:'brass',o:0,v:.8,only:[4,5,6,7],lead:Lr('. . . . . . . . . . . . . . . .','. . . . . . . . . . . . . . . .','. . . . . . . . . . . . . . . .','. . . . . . . . . . . . . . . .',
      '0 - - 2 3 - 5 - 7 - - - - - - -','8 - - - 7 - 5 - 3 - - - 2 - - -','7 - - - 5 - 3 - 2 - - - -2 - - -','-5 - - - -1 - - - 2 - - - - - - -')}]},
  // 第一關：流星審判者，熱血史詩
  meteor:{vol:0.75,bpm:144,key:62,prog:[[0,'m'],[-4,'M'],[-2,'M'],[-5,'M'],[0,'m'],[-4,'M'],[5,'m'],[-5,'M']],layers:[
    {i:'kick',drum:1,p:'x...x...x..xx...'},{i:'snare',drum:1,p:'....x.......x..o'},{i:'hat',drum:1,p:'..x...x...x...x.'},
    {i:'timp',drum:1,p:'x.......x.......',o:-24,v:.7},{i:'crash',drum:1,p:'x...............',only:[0,4],v:.8},
    {i:'bass',p:'x.x.x.x.x.x.c.x.',o:-24},
    {i:'pluck',p:'abcabcabcabcabcd',o:0,v:.55},
    {i:'pad',chord:1,p:'x---------------',o:-12,v:.7},
    {i:'brass',o:0,lead:Lr('0 - - - - - 7 - - - 5 - 7 - 8 -','5 - - - - - 3 - 2 - 3 - 5 - - -','7 - - - - - 10 - 8 - 7 - 5 - 7 -','7 - - - 11 - - - 14 - - - 11 - - -',
      '12 - - - 14 - 15 - 14 - - - 12 - 10 -','10 - - - - - 8 - 7 - - - 5 - 7 -','5 - - - 7 - 8 - 10 - - - 8 - 7 -','7 - - - - - - - . . 11 - 14 - - -')}]},
  // 第二關：夜騎幽靈，黑暗電子追逐
  rider:{vol:1.4,bpm:152,key:64,prog:[[0,'m'],[-4,'M'],[-2,'M'],[-5,'M'],[0,'m'],[-4,'M'],[5,'m'],[-5,'M']],layers:[
    {i:'kick',drum:1,p:'x...x...x...x...'},{i:'clap',drum:1,p:'....x.......x...'},{i:'hat',drum:1,p:'oxoxoxoxoxoxoxox',v:.6},
    {i:'bass',p:'x.xxx.xxx.xxx.xx',o:-24,v:.8},
    {i:'chip',p:'a.c.b.d.a.c.b.d.',o:0},
    {i:'pad',chord:1,p:'x---------------',o:-12,v:.5},
    {i:'saw',o:0,lead:Lr('7 - - - - - 5 - 3 - - - 2 - 3 -','0 - - - - - - - . . 3 - 2 - 0 -','-2 - - - 2 - - - 5 - - - 3 - 2 -','-1 - - - - - - - 3 - 2 - -1 - - -')}]},
  // 第三關：列印機，工業機械感
  printer:{vol:0.9,bpm:120,key:60,prog:[[0,'m'],[0,'m'],[-4,'M'],[-5,'M']],layers:[
    {i:'kick',drum:1,p:'x..x..x.x..x..x.'},{i:'clank',drum:1,p:'....x.......x..x'},{i:'hat',drum:1,p:'.x.x.x.x.x.x.x.x',v:.7},
    {i:'bass',p:'x.x.c.x.7.x.c.x.',o:-24},
    {i:'chip',p:'abcbabcbabcbabcb',o:0,v:.8},
    {i:'lead',o:12,v:.9,lead:Lr('0 . 0 . 3 . 0 . 7 - 6 - 7 - . .','0 . 0 . 3 . 0 . 10 - 8 - 7 - . .','8 - - - 7 - - - 3 - - - 0 - - -','-1 - - - 2 - - - 7 - - - 11 - - -')}]},
  // 第三關第二階段：真正的反派現身
  duo:{vol:0.8,bpm:138,key:54,prog:[[0,'m'],[-4,'M'],[5,'m'],[7,'M']],layers:[
    {i:'kick',drum:1,p:'x...x...x...x...'},{i:'snare',drum:1,p:'....x.......xooo'},{i:'timp',drum:1,p:'x.......x.......',o:-12},
    {i:'organ',chord:1,p:'x-------x-------',o:0,v:.8},
    {i:'bass',p:'x.x.x.x.x.x.x.x.',o:-12},
    {i:'bell',o:12,lead:Lr('0 - 3 - 7 - 6 - 7 - - - 3 - 0 -','-4 - - - 0 - - - 3 - 2 - 0 - - -','5 - 8 - 12 - 8 - 5 - - - 3 - 2 -','7 - - - 11 - - - 14 - - - 11 - - -')}]},
  // 第四關：生魚片怪人，詭異的日式魚市場
  fish:{vol:1,bpm:104,key:57,prog:[[0,'m'],[1,'M'],[0,'m'],[5,'m']],layers:[
    {i:'taiko',drum:1,p:'x.....x.x...x...'},{i:'tom',drum:1,p:'..o...o...o.o.o.',v:.7},{i:'block',drum:1,p:'x.......x...x...',v:.8},
    {i:'koto',p:'a.c.b.d.c.b.a...',o:0,v:.8},
    {i:'sub',p:'x-------x-------',o:-24},
    {i:'koto',o:12,v:1.1,lead:Lr('12 - 13 - 12 - 8 - 7 - - - 5 - 7 -','8 - - - 7 - 5 - 1 - - - 0 - - -','0 - 1 - 5 - 7 - 8 - 7 - 8 - 12 -','13 - 12 - 8 - 7 - 5 - - - . . . .')}]},
  // 第五關：垃圾桶聖誕老怪人，扭曲的聖誕音樂盒
  santa:{vol:1,bpm:124,key:55,prog:[[0,'m'],[-4,'M'],[5,'m'],[7,'M']],layers:[
    {i:'kick',drum:1,p:'x.......x.......'},{i:'snare',drum:1,p:'....x.......x...'},{i:'sleigh',drum:1,p:'oxoxoxoxoxoxoxox'},
    {i:'organ',chord:1,p:'x---------------',o:-12,v:.7},
    {i:'bass',p:'x...c...x...c...',o:-24},
    {i:'box',o:12,lead:Lr('7 - 10 - 7 - 3 - 2 - 0 - 2 - 3 -','3 - - - 2 - 0 - -2 - - - . . . .','5 - 7 - 8 - 7 - 5 - 3 - 2 - 0 -','11 - - - 7 - - - 2 - - - -1 - - -')}]},
  // 第五關第二型態：暴怒，重金屬
  santa2:{vol:0.42,bpm:168,key:55,prog:[[0,'5'],[1,'5'],[0,'5'],[-1,'5']],layers:[
    {i:'kick',drum:1,p:'xxx.x.xxxxx.x.xx'},{i:'snare',drum:1,p:'....x.......x...'},{i:'sleigh',drum:1,p:'xxxxxxxxxxxxxxxx',v:.8},{i:'crash',drum:1,p:'x...............',only:[0,2]},
    {i:'power',chord:1,p:'x.x.xx.x.x.xx.x.',o:-12},
    {i:'sub',p:'x.x.xx.x.x.xx.x.',o:-24},
    {i:'bell',o:12,lead:Lr('12 - 10 - 7 - 10 - 12 - 13 - 12 - 10 -','13 - - - 12 - - - 8 - 7 - 8 - - -','12 - 10 - 7 - 10 - 12 - 15 - 13 - 12 -','11 - - - 12 - - - 6 - - - 7 - - -')}]},
  // 最終關開場：橋下的乞丐，孤單的口琴
  beggar:{vol:1.6,bpm:72,key:57,prog:[[0,'m'],[-4,'M'],[-2,'M'],[0,'m']],layers:[
    {i:'pluck',p:'a..b..c.d..c..b.',o:-12,v:.8},
    {i:'sub',p:'x---------------',o:-24,v:.8},
    {i:'whistle',o:12,lead:Lr('7 - - - 5 - 3 - 0 - - - - - - -','3 - - - 2 - 0 - -2 - - - - - - -','2 - 3 - 5 - - - 3 - 2 - 0 - - -','0 - - - - - - - . . . . . . . .')}]},
  // 最終關・仁慈模式：輕快爵士
  beggar_fun:{vol:2,bpm:126,key:65,swing:.18,prog:[[0,'M'],[9,'m'],[2,'m'],[7,'7']],layers:[
    {i:'kick',drum:1,p:'x.......x.......',v:.6},{i:'rim',drum:1,p:'....x.......x...'},{i:'ride',drum:1,p:'x...x.x.x...x.x.'},
    {i:'walk',p:'a...b...c...d...',o:-24},
    {i:'stab',chord:1,p:'..x.....x.x.....',o:-12},
    {i:'whistle',o:12,lead:Lr('0 - 4 - 7 - 9 - 7 - - - 4 - - -','9 - - - 5 - 4 - 2 - - - . . . .','2 - 5 - 9 - 10 - 9 - 5 - 2 - - -','7 - 4 - 7 - 10 - 12 - - - . . . .')}]},
  // 最終關・困難模式：黑暗交響
  beggar_hard:{vol:0.68,bpm:150,key:59,prog:[[0,'m'],[-4,'M'],[5,'m'],[7,'M']],layers:[
    {i:'kick',drum:1,p:'x..x..x.x..x..x.'},{i:'snare',drum:1,p:'....x.......x...'},{i:'timp',drum:1,p:'x.......x...x...',o:-24},{i:'crash',drum:1,p:'x...............',only:[0]},
    {i:'choir',chord:1,p:'x---------------',o:-12},
    {i:'bass',p:'x.x.x.x.x.x.x.x.',o:-24},
    {i:'pluck',p:'aaaabbbbccccdddd',o:0,v:.6},
    {i:'brass',o:0,lead:Lr('0 - - - 7 - - - 5 - 3 - 2 - 0 -','8 - - - 7 - - - 3 - - - 2 - - -','5 - - - 7 - 8 - 10 - 8 - 7 - 5 -','7 - - - 11 - - - 7 - - - . . . .')}]},
  // 線上 PK：熱血搖滾
  pvp:{vol:0.48,bpm:164,key:52,prog:[[0,'5'],[-4,'5'],[-2,'5'],[-5,'5']],layers:[
    {i:'kick',drum:1,p:'x...x.x.x...x.x.'},{i:'snare',drum:1,p:'....x.......x...'},{i:'hat',drum:1,p:'x.x.x.x.x.x.x.x.'},{i:'crash',drum:1,p:'x...............',only:[0]},
    {i:'power',chord:1,p:'x.xxx.xxx.xxx.x.',o:0},
    {i:'sub',p:'x.xxx.xxx.xxx.x.',o:-12},
    {i:'saw',o:12,lead:Lr('7 - - - 10 - 12 - 14 - - - 12 - 10 -','12 - - - - - 10 - 8 - 7 - 8 - - -','10 - 12 - 14 - 15 - 14 - - - 12 - 10 -','11 - - - - - - - 14 - 12 - 11 - - -')}]},
  // 證書：凱旋
  cert:{vol:1.1,bpm:100,key:60,prog:[[0,'M'],[9,'m'],[5,'M'],[7,'M']],layers:[
    {i:'timp',drum:1,p:'x.......x.......',o:-24,v:.7},{i:'snare',drum:1,p:'............oooo',v:.5},
    {i:'pad',chord:1,p:'x---------------',o:-12},
    {i:'pluck',p:'a.b.c.d.c.b.a.b.',o:12,v:.6},
    {i:'sub',p:'x-------x-------',o:-24},
    {i:'brass',o:0,lead:Lr('7 - - - 12 - - - 11 - 12 - 14 - - -','12 - - - 9 - - - 7 - - - 4 - - -','5 - 9 - 12 - - - 14 - 12 - 9 - - -','11 - - - 14 - - - 19 - - - - - - -')}]},
};
const TONES={m:[0,3,7],M:[0,4,7],d:[0,3,6],s:[0,5,7],7:[0,4,7,10],m7:[0,3,7,10],5:[0,7,12]};
function hold(p,i){let n=1;while(i+n<p.length&&p[i+n]==='-')n++;return n}
function playStep(T,step,t,spb,b){
  const bar=Math.floor(step/16)%T.prog.length,s=step%16,[r,q]=T.prog[bar],ct=TONES[q],K=T.key;
  for(const ly of T.layers){
    if(ly.only&&!ly.only.includes(bar))continue;const o=ly.o||0,v=ly.v||1;
    if(ly.lead){const row=ly.lead[bar%ly.lead.length],tok=row[s];if(!tok||tok==='-'||tok==='.')continue;I[ly.i](b,t,K+o+(+tok),hold(row,s)*spb,v);continue}
    const p=ly.p,i=step%p.length,c=p[i];if(c==='.'||c==='-')continue;const vv=(c==='o'?.55:1)*v;
    if(ly.drum){I[ly.i](b,t,vv,K+o+r);continue}
    const d=hold(p,i)*spb;
    if(ly.chord){I[ly.i](b,t,ct.map(x=>K+o+r+x),d,vv);continue}
    const semi=c==='x'||c==='o'?0:c==='d'?12:'abc'.includes(c)?ct['abc'.indexOf(c)]:parseInt(c,10);
    I[ly.i](b,t,K+o+r+semi,d,vv);
  }
}

/* ---------- 播放器 ---------- */
let cur=null,curId=null,want=null,step=0,nextT=0,tg=null,bus=null,jt=null;
function tick(){
  if(!ac||!cur||ac.state!=='running')return;
  const spb=60/cur.bpm/4;if(nextT<ac.currentTime-.2)nextT=ac.currentTime+.05;
  while(nextT<ac.currentTime+.16){const sw=cur.swing||0;playStep(cur,step,nextT,spb,bus);nextT+=spb*(step%2?1-sw:1+sw);step++}
}
function fadeOut(){if(!tg)return;const g=tg,t=ac.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.5);setTimeout(()=>g.disconnect(),2000);tg=null}
function start(id){
  fadeOut();const T=TRACKS[id];cur=null;curId=null;if(!T)return;
  tg=ac.createGain();const t=ac.currentTime;tg.gain.setValueAtTime(0,t);tg.gain.linearRampToValueAtTime(T.vol||1,t+.4);tg.connect(musBus);
  distIn.gain.setValueAtTime(T.vol||1,t);bus={out:tg,rv:rvM};cur=T;curId=id;step=0;nextT=t+.12;
}
export const Music={
  get id(){return curId},
  // 測試用：讀目前輸出的音量（RMS 與峰值）
  level(){if(!ac)return null;if(!Music._an){Music._an=ac.createAnalyser();Music._an.fftSize=2048;master.connect(Music._an)}const d=new Float32Array(2048);Music._an.getFloatTimeDomainData(d);let s=0,pk=0;for(const x of d){s+=x*x;pk=Math.max(pk,Math.abs(x))}return{rms:Math.sqrt(s/d.length),pk}},
  play(id){clearTimeout(jt);want=id;if(!ac)return;if(id===curId&&cur)return;start(id)},
  stop(){clearTimeout(jt);want=null;if(!ac)return;fadeOut();cur=null;curId=null},
  // 女鬼出現：音樂變悶，加上低沉的耳鳴
  tension(on){
    if(!ac)return;const t=ac.currentTime;musLP.frequency.cancelScheduledValues(t);musLP.frequency.setTargetAtTime(on?480:20000,t,on?.12:.3);
    if(on&&!droneG){droneG=ac.createGain();droneG.gain.setValueAtTime(0,t);droneG.gain.linearRampToValueAtTime(musicOn?.05:0,t+.8);droneG.connect(master);
      droneNodes=[[110,'sine'],[116.5,'sine'],[233,'triangle']].map(([f,ty])=>{const o=ac.createOscillator();o.type=ty;o.frequency.value=f;o.connect(droneG);o.start();return o});
      const s=ac.createBufferSource();s.buffer=noiseB;s.loop=true;const fl=ac.createBiquadFilter();fl.type='bandpass';fl.frequency.value=1100;fl.Q.value=9;const lg=ac.createGain();lg.gain.value=.6;
      const l=ac.createOscillator();l.frequency.value=.3;const la=ac.createGain();la.gain.value=500;l.connect(la);la.connect(fl.frequency);l.start();s.connect(fl);fl.connect(lg);lg.connect(droneG);s.start();droneNodes.push(s,l)}
    if(!on&&droneG){const g=droneG,ns=droneNodes;droneG=null;droneNodes=[];g.gain.setTargetAtTime(0,t,.2);setTimeout(()=>{ns.forEach(n=>{try{n.stop()}catch(e){}});g.disconnect()},1500)}
  },
  // 勝利／失敗的短樂句，之後接著播 then 指定的曲子
  jingle(name,then){
    clearTimeout(jt);want=then||null;if(!audio())return;this.tension(false);fadeOut();cur=null;curId=null;
    const g=ac.createGain();g.connect(musBus);const b={out:g,rv:rvM},t=ac.currentTime+.08;let len=2.4;
    if(name==='win'){[[0,72],[.13,76],[.26,79]].forEach(([x,m])=>I.brass(b,t+x,m,.13,1.2));I.brass(b,t+.39,84,1.1,1.3);I.pad(b,t+.39,[60,64,67,72],1.4,1.3);I.timp(b,t,1,36);I.timp(b,t+.39,1,48);I.crash(b,t+.39);I.kick(b,t+.39)}
    if(name==='lose'){I.organ(b,t,[48,51,55],2.2,.9);[[0,67],[.45,63],[.9,60],[1.35,55]].forEach(([x,m])=>I.bell(b,t+x,m,.5,1.1));I.timp(b,t+1.35,1,31);len=3}
    if(name==='big'){I.choir(b,t,[48,55,60,64],2.6,1.2);[[0,60],[.18,67],[.36,72],[.54,76]].forEach(([x,m])=>I.brass(b,t+x,m,.5,1.2));I.timp(b,t,1,36);I.crash(b,t+.54);len=3}
    setTimeout(()=>g.disconnect(),(len+3)*1000);
    if(then)jt=setTimeout(()=>{if(want===then)start(then)},len*1000);
  }
};

/* ---------- 音效 ---------- */
const F=()=>({out:fxBus,rv:rvF});
const T0=()=>ac.currentTime+.005;
const ok=()=>!!audio();
function thud(b,t,v=1){nz({b,t,dur:.35,vol:.35*v,f:900,fEnd:120});voice({b,type:'sine',f:120,slide:40,t,dur:.4,vol:.45*v,decay:true})}
function boom(b,t,v=1){nz({b,t,dur:1,vol:.45*v,f:1400,fEnd:110,send:.3});voice({b,type:'sine',f:75,slide:28,t,dur:.8,vol:.45*v,decay:true})}
function metal(b,t,base,v=1){[1,2.52,3.89,5.1].forEach((h,i)=>voice({b,type:'sine',f:base*h,t,dur:[1.2,.8,.5,.3][i],vol:[.06,.04,.03,.02][i]*v,decay:true,send:.4}));nz({b,t,dur:.06,vol:.12*v,type:'highpass',f:4000})}
function sparkle(b,t,notes,gap=.05,v=1){notes.forEach((m,i)=>voice({b,type:'triangle',f:mtof(m),t:t+i*gap,dur:.35,vol:.035*v,decay:true,send:.5}))}
export const Sfx={
  // 施咒：越強越亮（2 = 爆擊）
  cast(p=1){if(!ok())return;const b=F(),t=T0();
    voice({b,type:'sawtooth',f:260,slide:1300,t,dur:.3,vol:.09,decay:true,lp:2600});voice({b,type:'sine',f:600,slide:1900,t,dur:.28,vol:.14,decay:true,send:.3});
    nz({b,t,dur:.22,vol:.12,type:'bandpass',f:2200,fEnd:6000,q:3});sparkle(b,t+.05,[88,91,95,100],.035,1.6);
    if(p>1){[72,76,79,84].forEach(m=>voice({b,type:'sawtooth',f:mtof(m),t:t+.02,dur:.5,vol:.03,decay:true,lp:4200,send:.4}));nz({b,t,dur:.5,vol:.09,type:'highpass',f:3000,send:.3})}},
  hit(big){if(!ok())return;const b=F(),t=T0();nz({b,t,dur:.28,vol:.28,f:1800,fEnd:300});voice({b,type:'triangle',f:190,slide:55,t,dur:.25,vol:.2,decay:true});
    if(big){voice({b,type:'sine',f:90,slide:32,t,dur:.5,vol:.4,decay:true});metal(b,t,880,.8)}},
  hurt(){if(!ok())return;const b=F(),t=T0();nz({b,t,dur:.42,vol:.5,f:900,fEnd:150});voice({b,type:'sawtooth',f:150,slide:45,t,dur:.35,vol:.14,decay:true,lp:1100});voice({b,type:'sine',f:95,slide:40,t,dur:.3,vol:.35,decay:true})},
  wrong(){if(!ok())return;const b=F(),t=T0();voice({b,type:'square',f:233,t,dur:.11,vol:.08,decay:true,lp:1600});voice({b,type:'square',f:174,t:t+.12,dur:.24,vol:.08,decay:true,lp:1400})},
  ok(){if(!ok())return;const b=F(),t=T0();voice({b,type:'sine',f:880,t,dur:.15,vol:.12,decay:true});voice({b,type:'sine',f:1320,t:t+.08,dur:.35,vol:.1,decay:true,send:.4})},
  coin(){if(!ok())return;const b=F(),t=T0();voice({b,type:'square',f:988,t,dur:.07,vol:.03,decay:true,lp:4000});voice({b,type:'square',f:1319,t:t+.07,dur:.3,vol:.03,decay:true,lp:4000,send:.2})},
  click(){if(!ok())return;voice({b:F(),type:'triangle',f:1100,t:T0(),dur:.05,vol:.1,decay:true})},
  tick(){if(!ok())return;const b=F(),t=T0();voice({b,type:'square',f:1900,t,dur:.035,vol:.07,decay:true,lp:3000})},
  boom(){if(!ok())return;boom(F(),T0())},
  gift(){if(!ok())return;const b=F(),t=T0();sparkle(b,t,[79,83,86,91],.07,1.2);I.bell(b,t+.28,91,.5,.6)},
  ghost(){if(!ok())return;const b=F(),t=T0();voice({b,type:'sine',f:760,slide:430,t,dur:1.5,vol:.05,a:.3,vib:.03,send:.8});voice({b,type:'sine',f:805,slide:455,t:t+.1,dur:1.4,vol:.035,a:.3,vib:.025,send:.8})},
  reflect(){if(!ok())return;const b=F(),t=T0();voice({b,type:'sine',f:1300,slide:280,t,dur:.9,vol:.08,vib:.05,send:.6});nz({b,t,dur:.9,vol:.12,type:'bandpass',f:900,q:5,send:.5})},
  rage(){if(!ok())return;const b=F(),t=T0();voice({b,type:'sawtooth',f:55,slide:110,t,dur:1.2,vol:.1,lp:600,a:.2});boom(b,t+.9,.8)},
  happy(){if(!ok())return;const b=F(),t=T0();sparkle(b,t,[72,76,79,84,88,91],.06,1.3);nz({b,t,dur:.3,vol:.06,type:'highpass',f:5000})},
  // 每種道具都有自己的聲音
  use(id){if(!ok())return;const b=F(),t=T0();
    if(id==='potion'){for(let i=0;i<5;i++){const f=rand(380,720);voice({b,type:'sine',f,slide:f*1.9,t:t+i*.07,dur:.07,vol:.13,decay:true})}voice({b,type:'sine',f:320,slide:170,t:t+.38,dur:.16,vol:.16,decay:true});sparkle(b,t+.48,[72,76,79,84],.06,2.2)}
    else if(id==='shield'){voice({b,type:'sine',f:220,slide:660,t,dur:.22,vol:.05,decay:true});metal(b,t+.18,523)}
    else if(id==='glass'){[2000,1400,2000,1400].forEach((f,i)=>voice({b,type:'square',f,t:t+i*.16,dur:.04,vol:.08,decay:true,lp:3500}));voice({b,type:'sine',f:500,slide:1700,t:t+.62,dur:.5,vol:.12,decay:true,send:.5})}
    else if(id==='lens'){[84,86,88,91,93,96,98,100].forEach((m,i)=>voice({b,type:'sine',f:mtof(m),t:t+i*.035,dur:.3,vol:.07,decay:true,send:.6}));nz({b,t,dur:.45,vol:.06,type:'highpass',f:6000,send:.4})}
    else if(id==='scroll'){voice({b,type:'sawtooth',f:65,slide:230,t,dur:.6,vol:.09,lp:900,a:.05});[48,55,60].forEach(m=>voice({b,type:'sawtooth',f:mtof(m),t:t+.45,dur:.7,vol:.04,decay:true,lp:2000,send:.3}));thud(b,t+.45,.7)}
    else if(id==='feather'){nz({b,t,dur:.5,vol:.45,type:'bandpass',f:400,fEnd:4800,q:1.5,a:.12});voice({b,type:'sine',f:2000,slide:2700,t:t+.3,dur:.2,vol:.06,decay:true})}
    else Sfx.coin()},
  // 怪物攻擊：配合每個角色的武器
  attack(kind,big){if(!ok())return;const b=F(),t=T0();
    if(kind==='meteor'){if(big){voice({b,type:'sine',f:2400,slide:260,t,dur:.6,vol:.06,send:.4});boom(b,t+.55)}else{thud(b,t+.05);metal(b,t+.05,240,.7)}}
    else if(kind==='rider'){voice({b,type:'sawtooth',f:70,slide:200,t,dur:.35,vol:.08,lp:1300,a:.03});voice({b,type:'sawtooth',f:200,slide:110,t:t+.35,dur:.3,vol:.07,lp:1100});nz({b,t:t+.3,dur:.5,vol:.12,type:'bandpass',f:2600,q:4})}
    else if(kind==='printer'){voice({b,type:'square',f:140,slide:620,t,dur:.4,vol:.04,lp:1500,a:.02});I.clank(b,t+.4,1.2);I.clank(b,t+.52,.8)}
    else if(kind==='hostage'){for(let i=0;i<7;i++)I.clank(b,t+i*.05,.5);thud(b,t+.4,.7)}
    else if(kind==='fish'){const n=big?2:1;for(let i=0;i<n;i++){nz({b,t:t+i*.22,dur:.18,vol:.25,type:'highpass',f:7000,fEnd:2200});voice({b,type:'sine',f:2700,t:t+i*.22,dur:.5,vol:.04,decay:true,send:.4})}if(big)voice({b,type:'sawtooth',f:320,slide:150,t,dur:.5,vol:.05,lp:1500,vib:.03})}
    else if(kind==='santa'){for(let i=0;i<4;i++)I.sleigh(b,t+i*.06,1.5);boom(b,t+.3,.9)}
    else if(kind==='santa2'){voice({b,type:'sine',f:300,slide:900,t,dur:.25,vol:.03});nz({b,t:t+.3,dur:.55,vol:.5,f:900,fEnd:100});metal(b,t+.3,180,1.4);voice({b,type:'sine',f:60,slide:28,t:t+.3,dur:.6,vol:.5,decay:true})}
    else if(kind==='beggar'){voice({b,type:'sine',f:520,slide:240,t,dur:.18,vol:.3,decay:true});metal(b,t,700,1.4)}
    else if(kind==='beggar_hard'){nz({b,t,dur:.5,vol:.22,type:'bandpass',f:900,fEnd:250,q:1,a:.05});thud(b,t+.35)}
    else{voice({b,type:'sawtooth',f:900,slide:200,t,dur:.3,vol:.05,decay:true,lp:2500});thud(b,t+.2,.6)}}
};
