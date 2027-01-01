import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const matches=[...html.matchAll(/\/\* RULES-BEGIN \*\/([\s\S]*?)\/\* RULES-END \*\//g)];
assert.equal(matches.length,1,'ルール実装は唯一');
const R=vm.runInNewContext(matches[0][1]+'\n({CAST,PILES,TYPES,RULES,BAN,BUZZ,evaluate,unseen,riskFor,limitFor,newDecks,estimateHand,createGame,startRound,eligible,legalActions,advance,roundEnd,cpuView,cpuChoose,simulateMatch})');
const e=(h,l=21)=>R.evaluate(h,l);
let tests=0;
function test(name,fn){fn();tests++;console.log('PASS',name)}
const seedRand=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
test('3山・各18枚（6種類×3）、配布と比率',()=>{
 const d=R.newDecks(seedRand(42));assert.deepEqual(Array.from(R.TYPES),['L','M','H']);
 for(const [t,a] of Object.entries(d)){assert.equal(a.length,18);for(const n of R.PILES[t])assert.equal(a.filter(c=>c===t+n).length,3)}
 const g=R.createGame(4,seedRand(1));R.startRound(g,0);
 assert.equal(g.decks.L.length,14);assert.equal(g.decks.M.length,14);assert.equal(g.decks.H.length,18);
 for(const p of g.players){assert.equal(p.hand.length,2);assert.equal(p.hand[0][0],'L');assert.equal(p.hand[1][0],'M');assert.equal(p.draws,0)}
});
for(const [name,yes,no,kind] of [
 ['個人特定BAN',['M7','H10'],['H7','M7'],'bans'],
 ['名誉毀損BAN',['H8','H10'],['H8','M7'],'bans'],
 ['炎上連鎖BAN',['H8','H9'],['H8','H8'],'bans'],
 ['趣味コミュニティ',['L4','M2','M3'],['L4','M2','H8'],'buzz'],
 ['ポジティブ発信者',['M3','M5','M6'],['M3','M5','L4'],'buzz'],
 ['安全投稿マスター',['L-1','L0','L2'],['L-1','L0','M2'],'buzz']
]){
 test(name+' 成立・不成立・山の識別',()=>{
  assert.ok(e(yes)[kind].some(x=>x.name===name));
  assert.ok(!e(no)[kind].some(x=>x.name===name));
 });
}
test('H7+H10の個人特定BAN、L-1/L0の重複も3枚目なら成立',()=>{
 assert.equal(e(['H7','H10']).bans[0].name,'個人特定BAN');
 assert.equal(e(['L-1','L0','L0']).bonus,6);
});
test('21は生存、22はバースト、BUZZ+6は判定外',()=>{
 assert.equal(e(['L4','M7','H5','H5']).raw,21);
 assert.equal(e(['L4','M7','H5','H5']).disqualified,false);
 assert.equal(e(['L4','M7','H5','H6']).disqualified,true);
 const a=e(['L4','M2','M3','M6','M5']);assert.equal(a.raw,20);assert.equal(a.bonus,12);assert.equal(a.score,32);assert.equal(a.disqualified,false);
});
test('BANは上限未満でも失格・失格は0点',()=>{
 const a=e(['L-1','H8','H9']);assert.equal(a.raw,16);assert.equal(a.burst,false);assert.equal(a.disqualified,true);assert.equal(a.score,0);
});
test('金とルールカードの合成、学校行事週4回',()=>{
 for(const [i,n] of [[0,21],[1,18],[2,21],[3,26]]){assert.equal(R.limitFor(0,R.RULES[i]),n);assert.equal(R.limitFor(1,R.RULES[i]),n);assert.equal(R.limitFor(2,R.RULES[i]),n-1)}
 assert.equal(e(['L4','M7','H5','H5'],20).disqualified,true);
 assert.equal(R.RULES[2].draws,4);
});
function controlled(n=2,rule=0){const g=R.createGame(n,seedRand(9));R.startRound(g,rule);for(const p of g.players)p.hand=['L0','M2'];return g}
test('連続パス、同点なら両者に1枚ずつ',()=>{const g=controlled();R.advance(g,'pass');assert.equal(g.done,false);R.advance(g,'pass');assert.equal(g.done,true);assert.equal(g.result.roundWinner,null);assert.equal(g.players.map(p=>p.trophies).join(),'1,1');assert.equal(g.result.rows.map(r=>r.change).join(),'1,1');assert.equal(g.winner,null);assert.equal(g.winners.join(),'')});
test('同点は1位の全員だけ。同時に3枚なら全員優勝、2枚目の人は優勝しない',()=>{
 const g=controlled(4);[2,2,1,2].forEach((n,i)=>g.players[i].trophies=n);g.players[3].hand=['L-1','M2'];R.roundEnd(g);
 assert.equal(g.players.map(p=>p.trophies).join(),'3,3,2,2');assert.equal(g.winners.join(),'0,1');assert.equal(g.winner,0);assert.equal(g.result.leaders.join(),'0,1,2');assert.throws(()=>R.startRound(g));
 const h=controlled(3);h.players[0].hand=['H8','H9'];h.players[0].trophies=1;h.players[2].trophies=2;R.roundEnd(h);assert.equal(h.players.map(p=>p.trophies).join(),'0,1,3');assert.equal(h.winners.join(),'2');assert.equal(h.winner,2);
});
test('パス後も誰かが引けば再度引ける、全員3回で終了',()=>{
 const g=controlled();g.decks.L=Array(16).fill('L0');R.advance(g,'pass');R.advance(g,'L');assert.equal(g.turn,0);assert.equal(g.done,false);
 R.advance(g,'L');R.advance(g,'L');R.advance(g,'L');R.advance(g,'L');assert.equal(g.turn,0);assert.equal(g.done,false);R.advance(g,'L');assert.equal(g.done,true);
});
test('学校行事週では3回で打ち切らない、空の山も扱える',()=>{
 const g=controlled(2,2);g.decks.L=Array(8).fill('L0');g.decks.H=[];assert.ok(!R.legalActions(g).includes('H'));
 for(let i=0;i<6;i++)R.advance(g,'L');assert.equal(g.done,false);R.advance(g,'L');R.advance(g,'L');assert.equal(g.done,true);
});
test('全員が止まるまでBANは未確定。公開で金→銀、勝者だけトロフィー',()=>{
 const g=controlled(3);g.players[0].hand=['M7','L0'];g.players[0].trophies=2;g.players[0].limit=20;g.decks.H=['H10'];R.advance(g,'H');
 assert.equal(g.players[0].out,false);assert.equal(g.players[0].loss,null);assert.equal(g.done,false);assert.equal(g.turn,1);
 g.players[1].hand=['L4','M5'];g.players[2].hand=['L1','M2'];R.advance(g,'pass');R.advance(g,'pass');
 assert.equal(g.turn,0);assert.ok(R.legalActions(g).includes('L'));R.advance(g,'pass');assert.equal(g.players[0].out,true);assert.equal(g.done,true);assert.equal(g.players[0].trophies,1);assert.equal(g.players[1].trophies,1);assert.equal(g.players[2].trophies,0);
});
test('全員失格でも優勝者を作らない',()=>{
 const g=controlled();for(const p of g.players){p.hand=['H8','H9'];p.trophies=1}R.roundEnd(g);assert.equal(g.winner,null);assert.equal(g.result.leaders.length,0);assert.equal(g.players[0].trophies,0);
 const w=controlled();w.players[0].trophies=2;w.players[0].hand=['L4','M6'];R.roundEnd(w);assert.equal(w.winner,0);assert.equal(w.players[0].trophies,3);assert.equal(w.players[1].trophies,0);
});
test('ソラ：優勝目前の相手が低い時は、ほかの人との同点で止まる。その相手も並びそうな時は追う',()=>{
 const stop=backs=>{let n=0;const rng=seedRand(4);for(let k=0;k<400;k++){const g=R.createGame(3,rng,1,[1,1,1],0);R.startRound(g,0);g.players.forEach((q,i)=>{q.trophies=[1,2,0][i];q.limit=21});
  g.players[0].hand=['L3','M7','H8'];g.players[0].draws=1;g.players[1].hand=backs;g.players[1].draws=backs.length-2;g.players[2].hand=['L2','M4','M5','H7'];g.players[2].draws=2;g.passed.add(1);g.passed.add(2);g.turn=0;n+=R.cpuChoose(R.cpuView(g,0),rng)==='pass'}return n/400};
 assert.equal(stop(['L1','M4','H7']),1);assert.ok(stop(['L1','M4','M5','H7'])<.4);
});
// 相手の札は「どの山の札か」と「公開された2倍札か」だけ読める。数字を読むと落ちる。
const faceDown=c=>new Proxy({},{get(t,k){if(k==='0')return c[0];if(k==='endsWith')return x=>c.endsWith(x);throw Error('face-down card '+String(k))}});
test('隠し情報：他人の札の数字や山順を読めないProxyでもCPU判断が成功',()=>{
 const fakeDeck=new Proxy({length:18},{get(t,k){if(k!=='length')throw Error('deck contents');return t[k]}});
 const fake={players:[{known:[],hand:['L4','M7'],limit:21,draws:0,level:1},{hand:['L3','M6'].map(faceDown),out:false,draws:0,limit:21,trophies:0}],passed:new Set(),rule:R.RULES[0],decks:{L:fakeDeck,M:fakeDeck,H:fakeDeck}};
 const v=R.cpuView(fake,0);
 assert.deepEqual(Object.keys(v).sort(),['available','draws','eventsLeft','first','hand','known','left','level','limit','log','maxDraws','mode','others','past','round','rule','taste','trophies','used']);
 const result=R.cpuChoose(v,seedRand(1));assert.ok(['L','M','H','pass'].includes(result));v.hand.push('H10');assert.equal(fake.players[0].hand.length,2);
 assert.deepEqual(Array.from(v.others[0].backs),['L','M']);assert.equal(v.others[0].shown.length,0);
 // 山の種類が同じなら、伏せた数字を入れ替えても、どの強さでも判断は変わらない。
 for(const level of [0,1,2]){
   const g=controlled(3);g.players[1].level=level;const a=R.cpuChoose(R.cpuView(g,1),seedRand(42)),swap=h=>h.map(c=>({L:'L4',M:'M7',H:'H9'})[c[0]]);
   g.players[0].hand=swap(g.players[0].hand);g.players[2].hand=swap(g.players[2].hand);for(const t of R.TYPES)g.decks[t].reverse();
   assert.equal(R.cpuChoose(R.cpuView(g,1),seedRand(42)),a);
 }
});
test('HIGH失格確率：同種残数を引き、見えない相手のカードは差し引かない',()=>{
 // 手計算 H8を持つと残り17枚。H9 3枚・H10 3枚はBAN、他は合計21以下。
 const r=R.riskFor(['L0','M2','H8'],'H',21);assert.equal(r.total,17);assert.equal(r.bad,6);assert.equal(r.risk,6/17);
 assert.equal(R.riskFor(['L0','M7'],'H',21).bad,3);
});
test('1000試合 CPUのみ・決着と、3枚の人だけが優勝',()=>{
 const rng=seedRand(20261229),groups={2:[],3:[],4:[]},all=[];
 for(let i=0;i<1000;i++){
  const n=2+i%3,g=R.simulateMatch(n,rng);
  assert.ok(g.rounds>0);assert.ok(g.trophies.every(x=>x<=3));assert.equal(g.trophies[g.winner],3);
  groups[n].push(g.rounds);all.push(g.rounds);
 }
 const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
 console.log('SIMULATION',JSON.stringify({games:all.length,average:mean(all),max:Math.max(...all),groups:Object.fromEntries(Object.entries(groups).map(([n,a])=>[n,{games:a.length,average:mean(a),max:Math.max(...a)}]))}));
});
function eventGame(kind,n=3){
 const g=R.createGame(n,seedRand(15),2);R.startRound(g,0);g.events=[kind];
 for(const p of g.players)p.hand=['L0','M2'];
 return g;
}
test('モード別の山・全イベント1枚ずつ・次のラウンドでリセット',()=>{
 for(const mode of [0,1,2]){
   const g=R.createGame(3,seedRand(2),mode);R.startRound(g);
   if(!mode)assert.equal(g.rule,R.RULES[0]);
   assert.equal(R.legalActions(g).includes('E'),mode===2);
   if(mode===2){
     assert.deepEqual(Array.from(g.events).sort(),['delete','influencer','reply','rt']);
     g.events=['reply','rt'];R.advance(g,'E');R.advance(g,'pass');R.advance(g,'pass');
     assert.equal(R.legalActions(g).includes('E'),false);R.advance(g,'pass');
     R.startRound(g);assert.equal(g.events.length,4);assert.ok(g.players.every(p=>!p.used&&!p.rt));
   }
 }
});
test('投稿削除は1手で好きな札を消す。BAN回避・不正な添字を拒否',()=>{
 const g=eventGame('delete',2);g.players[0].hand=['L2','M7'];R.advance(g,'E');
 assert.throws(()=>R.advance(g,'del2'));assert.throws(()=>R.advance(g,'pass'));R.advance(g,'del1');
 assert.deepEqual(Array.from(g.players[0].hand),['L2']);assert.equal(g.players[0].draws,1);
 R.advance(g,'pass');g.decks.H=['H10'];R.advance(g,'H');assert.ok(!g.players[0].out);
});
test('リツイート爆増は次の1枚だけ。公開・元の役・危険度・負の数字',()=>{
 const g=eventGame('rt',2),p=g.players[0];p.hand=['L4','M2'];R.advance(g,'E');R.advance(g,'pass');
 g.decks.M=['M2','M3'];const m=R.advance(g,'M');assert.equal(m.card,'M3*');assert.equal(e(p.hand).score,18);
 R.advance(g,'pass');assert.equal(R.advance(g,'M').card,'M2');
 assert.equal(e(['M7','H10*']).bans.length,1);assert.equal(e(['L-1*','L0']).raw,-2);
 assert.equal(R.riskFor(['M7','L4'],'H',21,true).bad,15);
 assert.equal(R.riskFor(['H8*'],'H',21).total,17);
});
test('紹介は同率トップ全員から。合計が上限以内でもBANになる',()=>{
 const g=eventGame('influencer');g.players[1].trophies=g.players[2].trophies=1;
 g.players[1].hand=['H8'];g.players[2].hand=['H9'];
 const m=R.advance(g,'E');assert.equal(m.taken.length,2);assert.equal(g.players[0].out,false);R.roundEnd(g);assert.equal(g.players[0].loss.bans[0].name,'炎上連鎖BAN');
 assert.ok(g.players.slice(1).every(p=>p.hand.length===0));
});
test('紹介で1人から動くのは、1ラウンドに1枚まで（同点の1位が何人いても1人1枚）',()=>{
 for(const n of [2,3,4])for(let k=0;k<400;k++){
  const g=R.createGame(n,Math.random,2,1,0);g.players.forEach(p=>p.trophies=Math.floor(Math.random()*3));R.startRound(g);const lost=Array(n).fill(0);
  while(!g.done){const acts=R.legalActions(g),m=R.advance(g,acts[Math.floor(Math.random()*acts.length)]);for(const x of m.taken)lost[x.j]++}
  assert.ok(Math.max(...lost)<=1,String(lost));
 }
});
test('紹介は全員ゼロ・自分もトップなら移動なし。BANの組から1枚取られると復帰',()=>{
 for(const t of [0,1]){const g=eventGame('influencer');g.players[0].trophies=g.players[1].trophies=t;
 assert.equal(R.advance(g,'E').taken.length,0)}
 const g=eventGame('influencer',2);g.players[1].trophies=1;g.players[1].hand=['H8','H9'];
 assert.equal(R.advance(g,'E').taken.length,1);while(!g.done)R.advance(g,'pass');assert.equal(g.result.rows[1].disqualified,false);assert.ok(g.players[1].trophies>=1);
});
test('祭りは回数切れの人も選択。BANの組でも参加。2倍を適用して元の順番へ',()=>{
 const g=eventGame('reply',4);g.players[1].draws=3;g.players[2].hand=['H8','H9'];g.players[3].rt=true;g.decks.H=['H5'];
 R.advance(g,'E');assert.equal(g.turn,0);assert.throws(()=>R.advance(g,'pass'));R.advance(g,'L');
 assert.equal(g.turn,1);assert.ok(['L','M','H'].includes(R.cpuChoose(R.cpuView(g,1))));R.advance(g,'M');
 assert.equal(g.turn,2);R.advance(g,'L');assert.equal(g.turn,3);assert.ok(R.advance(g,'H').card.endsWith('*'));
 assert.equal(g.turn,2);assert.deepEqual(Array.from(g.players,p=>p.draws),[1,3,0,0]);assert.equal(g.players[2].hand.length,3);
});
test('イベントのCPUも相手の札の数字とイベント山の順を見ない',()=>{
 const g=eventGame('delete');g.players[1].hand=g.players[1].hand.map(faceDown);
 g.events=new Proxy(g.events,{get(t,k){if(k!=='length')throw Error('hidden');return t[k]}});
 assert.equal(R.cpuChoose(R.cpuView(g,0),()=>0),'E');
});

test('人数ごとの席、顔、強さと同じ人の番号が一致',()=>{
 for(const n of [2,3,4]){
   const ps=R.createGame(n,Math.random,1,[0,1,2]).players;
   for(let i=1;i<n;i++){
     const c=R.CAST[i-1];assert.equal(ps[i].level,i-1);assert.equal(ps[i].name,c.name);assert.equal(ps[i].avatar,c.avatar);
   }
   const dup=R.createGame(n,Math.random,1,2).players;
   assert.deepEqual(Array.from(dup,p=>p.name),['あなた',R.CAST[2].name,R.CAST[2].name+'2号',R.CAST[2].name+'3号'].slice(0,n));
 }
});
test('紹介は最多の全員から。全員がBANの組でも次点から取らない',()=>{
 for(const both of [true,false]){
   const g=eventGame('influencer',4);
   g.players[3].trophies=1;
   for(const j of [1,2]){
     const p=g.players[j];p.trophies=2;
     if(both||j===1){p.hand=['H8','H9']}
   }
   const m=R.advance(g,'E');
   assert.deepEqual(Array.from(m.taken,t=>t.j),[1,2]);
   R.roundEnd(g);
   assert.equal(g.result.rows.reduce((n,row,i)=>n+(row.hand||g.players[i].hand).length,0),8);
 }
});
test('削除札は全員、紹介で渡した札は元の持ち主が除外。ラウンドごとにリセット',()=>{
 for(const kind of ['delete','influencer']){
   const g=eventGame(kind),j=kind==='delete'?0:1,p=g.players[j];
   p.hand=['H9','H8'];p.trophies=1;g.rng=()=>0;
   R.advance(g,'E');if(!j)R.advance(g,'del0');
   const v=R.cpuView(g,j);assert.deepEqual(Array.from(v.known),['H9']);
   const r=R.riskFor(v.hand,'H',21,false,v.known);
   assert.equal(r.total,16);assert.equal(r.bad,5);assert.equal(r.expected,(13*3+14*3+15*3+16*2)/16);
   assert.deepEqual([...R.cpuView(g,2).known],j?[]:['H9']);
   R.roundEnd(g);R.startRound(g);assert.ok(g.players.every(q=>!q.known.length));
 }
});
test('公開2倍札は全員が除外し、紹介の前後とも二重に数えない',()=>{
 const g=eventGame('influencer');g.players[0].rt=true;g.players[0].trophies=1;g.decks.H=['H5'];
 R.advance(g,'H');g.rng=()=>.99;
 for(let k=0;k<2;k++){
   for(const i of [0,1,2]){
     const v=R.cpuView(g,i);assert.equal(R.riskFor(v.hand,'H',21,false,v.known).total,17);
     assert.equal(v.known.length,i===k?0:1);
   }
   if(!k)assert.equal(R.advance(g,'E').taken[0].c,'H5*');
 }
});
test('全員のBANの組は本人だけが知る。祭りと削除の強制選択は守る',()=>{
 for(const kind of ['reply','delete']){
   const g=eventGame(kind,4);g.turn=3;
   for(const p of g.players)p.hand=['H8','H9'];
   const v=R.cpuView(g,3);assert.ok(!('alone' in v)&&v.others.every(o=>!('out' in o)));
   // The hand is out unless something changes it, so the CPU tries an event to save it.
   assert.equal(R.cpuChoose(R.cpuView(g,3),()=>0),'E');
   R.advance(g,'E');assert.ok(R.legalActions(g).includes(R.cpuChoose(R.cpuView(g,3))));
 }
});
test('札読み：残り枚数で重みづけし、最低と最高は同じ札を使い回さない',()=>{
 const actual=R.estimateHand({backs:['L','M','M'],shown:[]},['L4','M7'],['M7']);
 assert.equal(actual.min,3);assert.equal(actual.max,17);
 assert.equal(actual.mean,23/17+2*67/16);assert.equal(actual.about,10);
});
test('札読み：公開の倍札・自分が渡した札・削除済みの札',()=>{
 const o={backs:['L','H','M'],shown:['H6*']};
 const r=R.estimateHand(o,['L0'],['H6*','M4','L4'],['M4']);
 assert.equal(r.min,15);assert.equal(r.max,20);
 assert.equal(r.mean,16+23/16);assert.equal(r.piles[2].count,1);
});
test('伏せ札の数字・山順を変えても札読みは変わらない',()=>{
 const g=R.createGame(3,seedRand(42),2,2);R.startRound(g,0);
 const read=()=>{const v=R.cpuView(g,1);assert.equal(v.level,2);return R.estimateHand(v.others[0],v.hand,v.known)};
 g.players[0].hand=['L-1','M2','H5'];const a=read();
 g.players[0].hand=['L4','M7','H10'];g.decks.M.reverse();assert.deepEqual(read(),a);
});
test('リプライ祭りの順は2番目からでも全員に回り、削除は同じ人が選ぶ',()=>{
 const g=R.createGame(4,seedRand(28),2);R.startRound(g,0);g.turn=1;g.events=['delete','reply'];
 R.advance(g,'E');for(const i of [1,2,3,0]){assert.equal(g.turn,i);R.advance(g,'L')}
 assert.equal(g.turn,2);R.advance(g,'E');assert.equal(g.turn,2);
 const c=g.players[2].hand[1];assert.equal(R.advance(g,'del1').removed,c);assert.equal(g.turn,3);
});
test('公開結果の説明と履歴で、倍札・複合役・同時のBANとバーストの内訳が一致',()=>{
 const g=R.createGame(2,seedRand(120),2);R.startRound(g,0);
 g.players[0].hand=['L4','M2*','M3','M5','M6'];
 g.players[1].hand=['H10','M7','H8'];
 const {rows:[a,b]}=R.roundEnd(g);
 assert.equal(a.raw,22);assert.equal(a.buzz.length,2);assert.equal(a.bonus,12);
 assert.ok(a.burst&&b.burst);assert.equal(b.bans.length,2);
 for(const [i,p] of g.past[0].seats.entries()){
   const v=e(p.hand,p.limit);
   assert.equal(p.out,v.disqualified);assert.equal(p.score,v.score);
   assert.equal(v.raw,g.result.rows[i].raw);
 }
});
console.log('TOTAL',tests,'PASS');
// Exact rational enumeration: numbers of physical remaining copies are integer
// weights. For F choose max expected score; ties choose lower failure, then stop,
// LOW, MID, HIGH (in this order).
function gcd(a,b){a=a<0n?-a:a;while(b){[a,b]=[b,a%b]}return a}
class Q{
 constructor(n,d=1n){let g=gcd(n,d);this.n=n/g;this.d=d/g}
 add(b){return new Q(this.n*b.d+b.n*this.d,this.d*b.d)}
 times(n,d=1){return new Q(this.n*BigInt(n),this.d*BigInt(d))}
 cmp(b){let x=this.n*b.d-b.n*this.d;return x<0n?-1:x>0n?1:0}
 str(){return this.n+'/'+this.d}
 dec(){return (Number(this.n)/Number(this.d)).toFixed(6)}
}
const zero=()=>[0,0,0,0,0].map(x=>new Q(BigInt(x)));
const plus=(a,b)=>a.map((x,i)=>x.add(b[i]));
const mul=(a,n,d)=>a.map(x=>x.times(n,d));
function leaf(h){const s=e(h);return [s.burst,s.bans.length>0,s.burst&&s.bans.length>0,s.disqualified,s.score].map(x=>new Q(BigInt(Number(x))))}
function branches(h,t,fn){
 const u=R.unseen(h,t),total=u.reduce((s,x)=>s+x[1],0);
 return u.reduce((s,[c,n])=>plus(s,mul(fn([...h,c]),n,total)),zero());
}
function forced(h,t,k){return k===0?leaf(h):branches(h,t,h2=>forced(h2,t,k-1))}
const memo=new Map();
function optimal(h,k){
 const id=k+'|'+h.slice().sort().join(',');
 if(memo.has(id))return memo.get(id);
 const stop=leaf(h);let best=stop;
 if(k>0&&!e(h).disqualified)for(const t of R.TYPES){
  const x=branches(h,t,h2=>optimal(h2,k-1));
  if(x[4].cmp(best[4])>0||(x[4].cmp(best[4])===0&&x[3].cmp(best[3])<0))best=x;
 }
 memo.set(id,best);return best;
}
function initial(fn){return branches([],'L',h=>branches(h,'M',fn))}
// 独立の別実装による数え上げ値（小数6桁）と照合。
const independent={
 A:['0.972733','0.424837','0.424837','0.972733','0.552288'],
 B:['0.442810','0.209150','0.165033','0.486928','9.462418'],
 C:['0.000000','0.027778','0.000000','0.027778','12.986111'],
 D:['0.000163','0.000000','0.000000','0.000163','12.114052'],
 E:['0.291176','0.000000','0.000000','0.291176','13.288072'],
 F:['0.004658','0.000000','0.000000','0.004658','18.527219']
};
for(const [label,t,k] of [['A','H',3],['B','H',2],['C','H',1],['D','L',3],['E','M',3],['F',null,3]]){
 const out=initial(h=>t?forced(h,t,k):optimal(h,k));
 assert.equal(out[0].add(out[1]).cmp(out[3].add(out[2])),0,'事象の和集合');
 assert.deepEqual(out.map(q=>q.dec()),independent[label]);
 console.log('EXACT',JSON.stringify({label,values:out.map(q=>({fraction:q.str(),decimal:q.dec()}))}));
}

// 参考：危ない手なら自分で止まる戦略を選んだ場合。
// 最終手札のバースト/BAN内訳は強制と異なる場合がある。
function stopped(h,t,k){return k===0||e(h).disqualified?leaf(h):branches(h,t,h2=>stopped(h2,t,k-1))}
for(const [label,t,k] of [['A','H',3],['B','H',2],['C','H',1],['D','L',3],['E','M',3]]){
 const out=initial(h=>stopped(h,t,k));console.log('STRATEGY_STOP',JSON.stringify({label,values:out.map(q=>q.dec())}));
}


