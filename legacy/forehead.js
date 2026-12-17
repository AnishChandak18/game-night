const DECKS={
  bollywood:{label:'Bollywood',icon:'🎬',words:{
    easy:['Sholay','Dilwale Dulhania Le Jayenge','3 Idiots','Lagaan','Kuch Kuch Hota Hai','Dangal','PK','Kabhi Khushi Kabhie Gham','Bajrangi Bhaijaan','Om Shanti Om','Dhoom','Zindagi Na Milegi Dobara','Chak De! India','Munna Bhai M.B.B.S.','Hera Pheri','Jab We Met','Taare Zameen Par','Yeh Jawaani Hai Deewani','Kal Ho Naa Ho','Mughal-e-Azam','Gully Boy','Jawan','Pathaan','Animal','Stree','Andhadhun','Queen','Rang De Basanti','Krrish','Golmaal','Don','Devdas','Chennai Express','Sultan','Mr. India','Andaz Apna Apna'],
    medium:['Swades','Dil Chahta Hai','Barfi!','Kahaani','Tanu Weds Manu','Rockstar','Bhaag Milkha Bhaag','Piku','Badhaai Ho','Uri: The Surgical Strike','Padmaavat','Bajirao Mastani','Wake Up Sid','Dil Se','Kabir Singh','Ghajini','Raazi','Tumbbad','Kai Po Che!','English Vinglish','Gangs of Wasseypur','Delhi Belly','Haider','Article 15','Drishyam','Shershaah','12th Fail','Laapataa Ladies','Dunki','Rocky Aur Rani Kii Prem Kahaani','Rehnaa Hai Terre Dil Mein','Hum Aapke Hain Koun..!','Amar Akbar Anthony','Deewaar'],
    hard:['Pyaasa','Mother India','Guide','Anand','Chupke Chupke','Jaane Bhi Do Yaaro','Masoom','Arth','Ijaazat','Satya','Dor','Udaan','Lootera','Masaan','The Lunchbox','Newton','Paan Singh Tomar','Oye Lucky! Lucky Oye!','Bawarchi','Chashme Buddoor','Khosla Ka Ghosla!','Maqbool','Black Friday','Iqbal','Shree 420','Padosan','Pakeezah','Kaagaz Ke Phool','Do Bigha Zamin','Sadma']
  }},
  food:{label:'Indian food',icon:'🍛',words:{
    easy:['Biryani','Samosa','Butter Chicken','Dosa','Idli','Pani Puri','Vada Pav','Gulab Jamun','Chole Bhature','Paneer Tikka','Jalebi','Dal Makhani','Naan','Rasgulla','Pav Bhaji','Masala Chai','Lassi','Tandoori Chicken','Pakora','Aloo Paratha','Rajma Chawal','Kheer','Upma','Poha','Momos','Kulfi','Raita','Papad','Khichdi','Laddoo'],
    medium:['Misal Pav','Dhokla','Rogan Josh','Malai Kofta','Sabudana Khichdi','Puran Poli','Thepla','Bhel Puri','Dabeli','Medu Vada','Uttapam','Sambar','Rasam','Litti Chokha','Kathi Roll','Nihari','Haleem','Gajar Ka Halwa','Mysore Pak','Modak','Shrikhand','Sev Puri','Kachori','Bisi Bele Bath','Appam','Pongal','Baingan Bharta','Palak Paneer','Sarson Ka Saag','Makki Ki Roti'],
    hard:['Undhiyu','Thalipeeth','Kosha Mangsho','Chingri Malai Curry','Galouti Kebab','Avial','Puttu','Sorpotel','Bebinca','Dal Baati Churma','Ghevar','Patra','Mishti Doi','Sandesh','Shukto','Khandvi','Pesarattu','Kozhukattai','Goan Fish Curry','Xacuti','Laal Maas','Gatte Ki Sabzi','Chettinad Chicken','Thukpa','Kadhi Pakora','Bombil Fry','Sol Kadhi','Bhakarwadi','Aamras','Agra Petha']
  }},
  people:{label:'Famous people',icon:'⭐',words:{
    easy:['Shah Rukh Khan','Amitabh Bachchan','Sachin Tendulkar','Virat Kohli','MS Dhoni','Mahatma Gandhi','Albert Einstein','Cristiano Ronaldo','Lionel Messi','Taylor Swift','Michael Jackson','Salman Khan','Priyanka Chopra','A. R. Rahman','Lata Mangeshkar','Elon Musk','Barack Obama','Mother Teresa','APJ Abdul Kalam','Aamir Khan','Deepika Padukone','Usain Bolt','Rohit Sharma','Ratan Tata','Charlie Chaplin','Bill Gates','Shakira','Alia Bhatt','Akshay Kumar','Hrithik Roshan'],
    medium:['Arijit Singh','Kapil Dev','Sunil Gavaskar','Rajinikanth','Kishore Kumar','Neeraj Chopra','PV Sindhu','Mary Kom','Sundar Pichai','Steve Jobs','Mark Zuckerberg','Oprah Winfrey','Roger Federer','Serena Williams','Leonardo DiCaprio','Tom Cruise','Rihanna','Diljit Dosanjh','Kalpana Chawla','Swami Vivekananda','Bhagat Singh','Subhas Chandra Bose','B. R. Ambedkar','Isaac Newton','Leonardo da Vinci','William Shakespeare','Freddie Mercury','Michael Jordan','Kylian Mbappé','Madhuri Dixit'],
    hard:['Satyajit Ray','Homi J. Bhabha','Srinivasa Ramanujan','C. V. Raman','Rabindranath Tagore','Milkha Singh','Dhyan Chand','Zakir Hussain','Ravi Shankar','Gulzar','Javed Akhtar','Sudha Murty','Viswanathan Anand','Saina Nehwal','Nikola Tesla','Marie Curie','Frida Kahlo','Nelson Mandela','Malala Yousafzai','Stephen Hawking','Pelé','Muhammad Ali','Bob Marley','Elvis Presley','Verghese Kurien','Rakesh Sharma','Jagadish Chandra Bose','Bismillah Khan','M. S. Subbulakshmi','Madhubala']
  }}
};
const DIFFS={easy:'Easy',medium:'Medium',hard:'Hard',mixed:'Mixed'};
const TIMES=[30,60,90,120];

const G={
  players:[],guesser:0,cat:'bollywood',diff:'mixed',secs:60,used:{},
  phase:'setup',queue:[],results:[],word:'',endAt:0,lastTap:0,flash:'',tick:null,lastBeep:-1
};

function fhLoad(){
  try{
    const d=JSON.parse(localStorage.getItem('gamenight-forehead')||'null');
    if(!d)return;
    if(Array.isArray(d.players))G.players=d.players.filter(p=>p&&typeof p.name==='string').map(p=>({name:p.name.slice(0,20),score:+p.score||0,rounds:+p.rounds||0}));
    if(DECKS[d.cat])G.cat=d.cat;
    if(DIFFS[d.diff])G.diff=d.diff;
    if(TIMES.includes(d.secs))G.secs=d.secs;
    if(d.used&&typeof d.used==='object')G.used=d.used;
    G.guesser=Math.min(+d.guesser||0,Math.max(0,G.players.length-1));
  }catch(e){}
}
function fhSave(){
  try{localStorage.setItem('gamenight-forehead',JSON.stringify({players:G.players,cat:G.cat,diff:G.diff,secs:G.secs,used:G.used,guesser:G.guesser}))}catch(e){}
}

function pool(){
  const W=DECKS[G.cat].words;
  return G.diff==='mixed'?W.easy.concat(W.medium,W.hard):W[G.diff];
}
function usedKey(){return G.cat+':'+G.diff}
function nextWord(){
  if(!G.queue.length){
    const all=pool();
    const used=new Set(G.used[usedKey()]||[]);
    let fresh=all.filter(w=>!used.has(w)&&!G.results.some(r=>r.w===w));
    if(!fresh.length){G.used[usedKey()]=[];fresh=all.filter(w=>!G.results.some(r=>r.w===w));if(!fresh.length)fresh=all}
    G.queue=shuffle(fresh);
  }
  G.word=G.queue.pop();
  const k=usedKey();
  G.used[k]=(G.used[k]||[]).concat(G.word);
}

let actx=null;
function beep(freq,ms,type='sine',vol=.25){
  try{
    if(!actx)return;
    const o=actx.createOscillator(),g=actx.createGain();
    o.type=type;o.frequency.value=freq;g.gain.value=vol;
    o.connect(g);g.connect(actx.destination);
    const t=actx.currentTime;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+ms/1000);
    o.start(t);o.stop(t+ms/1000+.02);
  }catch(e){}
}
function buzz(ms){try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}

let wakeLock=null;
async function goImmersive(){
  try{if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')await actx.resume()}catch(e){}
  try{await document.documentElement.requestFullscreen?.()}catch(e){}
  try{wakeLock=await navigator.wakeLock?.request('screen')}catch(e){}
}
function leaveImmersive(){
  try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}
  try{wakeLock&&wakeLock.release();wakeLock=null}catch(e){}
}

function startRound(){
  if(!G.players.length)return toast('Add at least one player first.');
  G.phase='ready';fhRender();
}

async function beginCountdown(){
  await goImmersive();
  G.results=[];G.queue=[];G.phase='count';
  for(const n of [3,2,1]){
    if(G.phase!=='count')return;
    G.word=String(n);fhRender();beep(520,140);
    await sleep(900);
  }
  if(G.phase!=='count')return;
  G.phase='play';G.endAt=Date.now()+G.secs*1000;G.lastBeep=-1;
  beep(880,220);nextWord();fhRender();
  clearInterval(G.tick);
  G.tick=setInterval(tick,100);
}

function tick(){
  const left=Math.max(0,G.endAt-Date.now());
  const s=Math.ceil(left/1000);
  const el=document.getElementById('fh-timer');
  if(el){el.textContent=s;el.classList.toggle('low',s<=5)}
  if(s<=5&&s>0&&s!==G.lastBeep){G.lastBeep=s;beep(660,90,'square',.15)}
  if(left<=0)endRound(true);
}

function answer(ok){
  if(G.phase!=='play'||G.flash)return;
  const now=Date.now();
  if(now-G.lastTap<450)return;
  G.lastTap=now;
  G.results.push({w:G.word,ok});
  G.flash=ok?'ok':'pass';
  if(ok){beep(988,120);setTimeout(()=>beep(1319,160),110);buzz(60)}else{beep(220,220,'triangle');buzz([40,60,40])}
  fhRender();
  setTimeout(()=>{if(G.phase!=='play')return;G.flash='';nextWord();fhRender()},550);
}

async function endRound(timeUp){
  if(G.phase!=='play'&&G.phase!=='count')return;
  clearInterval(G.tick);
  if(timeUp&&G.phase==='play'){
    G.phase='timeup';G.flash='';fhRender();
    beep(330,500,'sawtooth',.2);buzz(400);
    await sleep(1400);
  }
  leaveImmersive();
  G.phase='summary';fhSave();fhRender();
}

function saveRound(){
  const p=G.players[G.guesser];
  if(p){p.score+=G.results.filter(r=>r.ok).length;p.rounds+=1}
  G.guesser=G.players.length?(G.guesser+1)%G.players.length:0;
  G.phase='setup';G.results=[];fhSave();fhRender();
}

function addPlayer(inp){
  const name=inp.value.trim().slice(0,20);
  if(!name)return;
  if(G.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))return toast('That name is already playing.');
  G.players.push({name,score:0,rounds:0});inp.value='';fhSave();fhRender();
  setTimeout(()=>{const i=document.getElementById('fh-add');i&&i.focus()},0);
}

function removePlayer(i){
  modal(`Remove ${G.players[i].name}?`,'Their score is removed too.',null,[
    {label:'Cancel',kind:'ghost'},
    {label:'Remove',kind:'red',fn:()=>{G.players.splice(i,1);if(G.guesser>=G.players.length)G.guesser=0;fhSave();fhRender()}}
  ]);
}

function resetScores(){
  modal('Reset all scores?','Players stay. Scores and round counts go back to zero.',null,[
    {label:'Cancel',kind:'ghost'},
    {label:'Reset',kind:'red',fn:()=>{G.players.forEach(p=>{p.score=0;p.rounds=0});fhSave();fhRender()}}
  ]);
}

function seg(options,value,onPick){
  return h('div',{class:'seg'},options.map(([v,l])=>h('button',{class:'btn sm'+(v===value?' on':''),onclick:()=>{onPick(v);fhSave();fhRender()}},l)));
}

function setupView(){
  const inp=h('input',{id:'fh-add',type:'text',maxlength:'20',placeholder:'Add a player',onkeydown:e=>{if(e.key==='Enter')addPlayer(inp)}});
  const ranked=G.players.map((p,i)=>({...p,i})).sort((a,b)=>b.score-a.score);
  const top=ranked.length&&ranked[0].score>0?ranked[0].score:-1;
  return [
    h('div',{class:'panel'},
      h('div',{class:'ptitle'},h('h2',null,'Scoreboard'),G.players.length?h('button',{class:'btn sm ghost',onclick:resetScores},'Reset scores'):null),
      G.players.length?ranked.map(p=>h('div',{class:'seat'},
        h('div',{class:'who'},h('div',{class:'nm'},(p.score===top?'👑 ':'')+p.name),h('div',{class:'sub'},p.rounds+(p.rounds===1?' round':' rounds'))),
        h('div',{class:'coinpill'},p.score+' pts'),
        h('button',{class:'btn sm ghost',onclick:()=>removePlayer(p.i),'aria-label':'Remove '+p.name},'✕'))):h('p',{class:'muted'},'No players yet. Add everyone who will guess.'),
      h('div',{class:'addrow'},inp,h('button',{class:'btn gold',onclick:()=>addPlayer(inp)},'Add'))),
    h('div',{class:'panel'},
      h('div',{class:'ptitle'},h('h2',null,'Next round')),
      G.players.length?[h('div',{class:'lbl'},'Guesser'),seg(G.players.map((p,i)=>[i,p.name]),G.guesser,v=>G.guesser=v)]:null,
      h('div',{class:'lbl'},'Category'),
      seg(Object.entries(DECKS).map(([k,d])=>[k,d.icon+' '+d.label]),G.cat,v=>G.cat=v),
      h('div',{class:'lbl'},'Difficulty'),
      seg(Object.entries(DIFFS),G.diff,v=>G.diff=v),
      h('div',{class:'lbl'},'Timer'),
      seg(TIMES.map(t=>[t,t+'s']),G.secs,v=>G.secs=v),
      h('button',{class:'btn gold',style:'width:100%;margin-top:16px;padding:14px',disabled:!G.players.length,onclick:startRound},
        G.players.length?`Start round for ${G.players[G.guesser].name}`:'Add a player to start'))
  ];
}

function summaryView(){
  const got=G.results.filter(r=>r.ok).length;
  const p=G.players[G.guesser];
  return [h('div',{class:'panel'},
    h('div',{class:'center'},
      h('div',{class:'bigscore'},got),
      h('p',{class:'muted',style:'margin:0 0 12px'},`${got===1?'point':'points'} for ${p?p.name:'this round'} · ${DECKS[G.cat].label} · ${DIFFS[G.diff]}`)),
    G.results.length?h('div',{class:'reslist'},G.results.map(r=>h('button',{class:'res '+(r.ok?'ok':'no'),onclick:()=>{r.ok=!r.ok;fhRender()}},h('span',null,r.ok?'✓':'✕'),r.w))):h('p',{class:'muted center'},'No words this round.'),
    G.results.length?h('p',{class:'muted center',style:'font-size:12px'},'Tap a word to fix a mistake.'):null,
    h('div',{class:'actions'},
      h('button',{class:'btn ghost',onclick:()=>{G.phase='setup';G.results=[];fhRender()}},'Discard round'),
      h('button',{class:'btn gold',onclick:saveRound},'Save score')))];
}

function overlayView(){
  const p=G.players[G.guesser];
  if(G.phase==='ready'){
    return h('div',{class:'fh-over ready'},
      h('div',{class:'readybox'},
        h('div',{class:'rname',style:'font-size:14px;color:var(--gold)'},DECKS[G.cat].icon+' '+DECKS[G.cat].label+' · '+DIFFS[G.diff]+' · '+G.secs+'s'),
        h('h2',null,`Pass to ${p?p.name:'the guesser'}`),
        h('ol',null,
          h('li',null,'Hold the phone on your forehead, screen facing your friends.'),
          h('li',null,'Tap the top half of the screen when you guess right.'),
          h('li',null,'Tap the bottom half to pass.')),
        h('button',{class:'btn gold',style:'width:100%;padding:16px;font-size:17px',onclick:beginCountdown},'Start'),
        h('button',{class:'btn ghost',style:'width:100%;margin-top:8px',onclick:()=>{G.phase='setup';fhRender()}},'Back')));
  }
  if(G.phase==='count'){
    return h('div',{class:'fh-over count'},h('div',{class:'fh-word'},G.word),h('div',{class:'fh-hint'},'Get ready…'));
  }
  if(G.phase==='timeup'){
    return h('div',{class:'fh-over timeup'},h('div',{class:'fh-word'},"Time's up!"));
  }
  const left=Math.max(0,Math.ceil((G.endAt-Date.now())/1000));
  return h('div',{class:'fh-over play'+(G.flash?' flash-'+G.flash:'')},
    h('button',{class:'zone top',onpointerdown:e=>{e.preventDefault();answer(true)},'aria-label':'Got it'},h('span',{class:'zl'},'▲ GOT IT')),
    h('button',{class:'zone bottom',onpointerdown:e=>{e.preventDefault();answer(false)},'aria-label':'Pass'},h('span',{class:'zl'},'PASS ▼')),
    h('div',{class:'fh-center'},
      h('div',{id:'fh-timer',class:'fh-timer'+(left<=5?' low':'')},left),
      h('div',{class:'fh-word'},G.flash==='ok'?'Correct!':G.flash==='pass'?'Pass':G.word),
      h('div',{class:'fh-hint'},G.results.filter(r=>r.ok).length+' correct')),
    h('button',{class:'fh-quit',onclick:e=>{e.stopPropagation();endRound(false)},'aria-label':'End round'},'✕'));
}

function fhRender(){
  const root=document.getElementById('fh-app');
  if(!root)return;
  if(G.phase==='setup')root.replaceChildren(...setupView());
  else if(G.phase==='summary')root.replaceChildren(...summaryView());
  const ov=document.getElementById('fh-overlay');
  if(['ready','count','play','timeup'].includes(G.phase))ov.replaceChildren(overlayView());
  else ov.replaceChildren();
}

fhLoad();
