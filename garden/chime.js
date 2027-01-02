/* 鐘の音。温室を開いたときに先に読んでおき、撞木が当たる時刻（delay秒後）に合わせて鳴らす */
let ac=null,buf=null,job=null,now=null,rest=0;
export const ready=()=>job||(job=fetch('audio/bell/joya.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>new Promise((y,n)=>{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,p=new O(2,1,44100).decodeAudioData(b,y,n);if(p&&p.catch)p.catch(n)})).then(b=>buf=b).catch(e=>{job=null;throw e}));
export const chime=async(vol,delay=0)=>{const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;window.SD?.voice?.('joya',true,delay+13.5)/* 消音モードでも鳴るように（index.html の voice） */;if(!ac)ac=new A;if(ac.state!=='running')ac.resume().catch(()=>{});const t0=performance.now();if(!buf)await ready();const t=ac.currentTime+Math.max(0,delay-(performance.now()-t0)/1000);
  /* 続けて鳴らしたときは、前の音を静かに引く */
  if(now){now.gain.cancelScheduledValues(t);now.gain.setValueAtTime(now.v*.6,t);now.gain.setTargetAtTime(0,t,.7)}
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf;g.gain.value=vol;s.connect(g).connect(ac.destination);s.start(t);now={gain:g.gain,v:vol};clearTimeout(rest);rest=setTimeout(()=>{now=null;ac.suspend().catch(()=>{})},(delay+buf.duration+1)*1000);return true};
