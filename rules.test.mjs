import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const matches=[...html.matchAll(/\/\* RULES-BEGIN \*\/([\s\S]*?)\/\* RULES-END \*\//g)];
assert.equal(matches.length,1,'ルール実装は唯一');
const R=vm.runInNewContext(matches[0][1]+'\n({PILES,TYPES,RULES,BAN,BUZZ,evaluate,unseen,riskFor,limitFor,newDecks,createGame,startRound,eligible,legalActions,advance,roundEnd,cpuView,cpuChoose,simulateMatch})');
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
test('連続パス、同点なら両者トロフィーなし',()=>{const g=controlled();R.advance(g,'pass');assert.equal(g.done,false);R.advance(g,'pass');assert.equal(g.done,true);assert.equal(g.result.roundWinner,null);assert.equal(g.players[0].trophies,0)});
test('パス後も誰かが引けば再度引ける、全員3回で終了',()=>{
 const g=controlled();g.decks.L=Array(16).fill('L0');R.advance(g,'pass');R.advance(g,'L');assert.equal(g.turn,0);assert.equal(g.done,false);
 R.advance(g,'L');R.advance(g,'L');R.advance(g,'L');R.advance(g,'L');assert.equal(g.turn,0);assert.equal(g.done,false);R.advance(g,'L');assert.equal(g.done,true);
});
test('学校行事週では3回で打ち切らない、空の山も扱える',()=>{
 const g=controlled(2,2);g.decks.L=Array(8).fill('L0');g.decks.H=[];assert.ok(!R.legalActions(g).includes('H'));
 for(let i=0;i<6;i++)R.advance(g,'L');assert.equal(g.done,false);R.advance(g,'L');R.advance(g,'L');assert.equal(g.done,true);
});
test('失格即時、残りCPU続行。失格金→銀、勝者だけトロフィー',()=>{
 const g=controlled(3);g.players[0].hand=['M7','L0'];g.players[0].trophies=2;g.players[0].limit=20;g.decks.H=['H10'];R.advance(g,'H');
 assert.equal(g.players[0].out,true);assert.equal(g.done,false);assert.equal(g.turn,1);
 g.players[1].hand=['L4','M5'];g.players[2].hand=['L1','M2'];R.advance(g,'pass');R.advance(g,'pass');
 assert.equal(g.done,true);assert.equal(g.players[0].trophies,1);assert.equal(g.players[1].trophies,1);assert.equal(g.players[2].trophies,0);
});
test('全員失格でも優勝者を作らない、ダイヤは1人だけ',()=>{
 const g=controlled();for(const p of g.players){p.hand=['H8','H9'];p.trophies=1}R.roundEnd(g);assert.equal(g.winner,null);assert.equal(g.result.leaders.length,0);assert.equal(g.players[0].trophies,0);
 const w=controlled();w.players[0].trophies=2;w.players[0].hand=['L4','M6'];R.roundEnd(w);assert.equal(w.winner,0);assert.equal(w.players[0].trophies,3);assert.equal(w.players[1].trophies,0);
});
test('隠し情報：他人の手札や山順を読めないProxyでもCPU判断が成功',()=>{
 const fakeDeck=new Proxy({length:18},{get(t,k){if(k!=='length')throw Error('deck contents');return t[k]}});
 const fake={players:[{known:[],hand:['L4','M7'],limit:21,draws:0,personality:'ふつう'},new Proxy({},{get(t,k){if(k==='out')return false;throw Error('opponent')}})],rule:R.RULES[0],decks:{L:fakeDeck,M:fakeDeck,H:fakeDeck}};
 const v=R.cpuView(fake,0);
 assert.deepEqual(Object.keys(v).sort(),['alone','available','draws','hand','known','limit','maxDraws','personality']);
 const result=R.cpuChoose(v,seedRand(1));assert.ok(['L','M','H','pass'].includes(result));v.hand.push('H10');assert.equal(fake.players[0].hand.length,2);
 const g=controlled(3),a=R.cpuChoose(R.cpuView(g,1),seedRand(42));
 g.players[0].hand=['H9','H10'];g.players[2].hand=['M7','H8'];for(const t of R.TYPES)g.decks[t].reverse();
 assert.equal(R.cpuChoose(R.cpuView(g,1),seedRand(42)),a);
});
test('HIGH失格確率：同種残数を引き、見えない相手のカードは差し引かない',()=>{
 // 手計算 H8を持つと残り17枚。H9 3枚・H10 3枚はBAN、他は合計21以下。
 const r=R.riskFor(['L0','M2','H8'],'H',21);assert.equal(r.total,17);assert.equal(r.bad,6);assert.equal(r.risk,6/17);
 assert.equal(R.riskFor(['L0','M7'],'H',21).bad,3);
});
test('1000試合 CPUのみ・決着と各試合一意の優勝者',()=>{
 const rng=seedRand(20261229),groups={2:[],3:[],4:[]},all=[];
 for(let i=0;i<1000;i++){
  const n=2+i%3,g=R.simulateMatch(n,rng);
  assert.ok(g.rounds>0);assert.equal(g.trophies.filter(x=>x===3).length,1);assert.equal(g.trophies[g.winner],3);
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
 const m=R.advance(g,'E');assert.equal(m.taken.length,2);assert.equal(g.players[0].out,true);
 assert.ok(g.players.slice(1).every(p=>p.hand.length===0));
});
test('紹介は全員ゼロ・自分もトップなら移動なし。既失格は復帰しない',()=>{
 for(const t of [0,1]){const g=eventGame('influencer');g.players[0].trophies=g.players[1].trophies=t;
 assert.equal(R.advance(g,'E').taken.length,0)}
 const g=eventGame('influencer',2);g.players[1].trophies=1;g.players[1].hand=['H8','H9'];
 g.players[1].out=true;g.players[1].loss=e(g.players[1].hand);
 R.advance(g,'E');R.advance(g,'pass');assert.equal(g.result.rows[1].disqualified,true);assert.equal(g.players[1].trophies,0);
});
test('祭りは回数切れの人も選択。失格者は飛ばす。2倍を適用して元の順番へ',()=>{
 const g=eventGame('reply',4);g.players[1].draws=3;g.players[2].out=true;g.players[3].rt=true;g.decks.H=['H5'];
 R.advance(g,'E');assert.equal(g.turn,0);assert.throws(()=>R.advance(g,'pass'));R.advance(g,'L');
 assert.equal(g.turn,1);assert.ok(['L','M','H'].includes(R.cpuChoose(R.cpuView(g,1))));R.advance(g,'M');
 assert.equal(g.turn,3);assert.ok(R.advance(g,'H').card.endsWith('*'));
 assert.equal(g.turn,3);assert.deepEqual(Array.from(g.players,p=>p.draws),[1,3,0,0]);assert.equal(g.players[2].hand.length,2);
});
test('イベントのCPUも相手の手札とイベント山の順を見ない',()=>{
 const g=eventGame('delete');g.players[1]=new Proxy(g.players[1],{get(t,k){if(!['out','trophies'].includes(k))throw Error('hidden');return t[k]}});
 g.events=new Proxy(g.events,{get(t,k){if(k!=='length')throw Error('hidden');return t[k]}});
 assert.equal(R.cpuChoose(R.cpuView(g,0),()=>0),'E');
});

test('人数ごとの席、顔、性格が一致',()=>{
 const expected=['あなた:バズりたい','ナギ:しんちょう','ソラ:ふつう','レオ:バズりたい'];
 for(const ids of [[0,2],[0,1,3],[0,1,2,3]]){
   const ps=R.createGame(ids.length).players;
   assert.deepEqual(Array.from(ps,p=>p.avatar),ids);
   assert.deepEqual(Array.from(ps,p=>p.name+':'+p.personality),ids.map(i=>expected[i]));
 }
});
test('紹介は最多のうち生存者だけ。全員失格なら次点からも取らない',()=>{
 for(const both of [true,false]){
   const g=eventGame('influencer',4);
   g.players[3].trophies=1;
   for(const j of [1,2]){
     const p=g.players[j];p.trophies=2;
     if(both||j===1){p.out=true;p.hand=['H8','H9'];p.loss={...e(p.hand),hand:p.hand.slice()}}
   }
   const m=R.advance(g,'E');
   assert.deepEqual(Array.from(m.taken,t=>t.j),both?[]:[2]);
   R.roundEnd(g);
   assert.equal(g.result.rows.reduce((n,row,i)=>n+(row.hand||g.players[i].hand).length,0),8);
 }
});
test('投稿削除と紹介で手を離れた札を自分だけが除外。ラウンドごとにリセット',()=>{
 for(const kind of ['delete','influencer']){
   const g=eventGame(kind),j=kind==='delete'?0:1,p=g.players[j];
   p.hand=['H9','H8'];p.trophies=1;g.rng=()=>0;
   R.advance(g,'E');if(!j)R.advance(g,'del0');
   const v=R.cpuView(g,j);assert.deepEqual(Array.from(v.known),['H9']);
   const r=R.riskFor(v.hand,'H',21,false,v.known);
   assert.equal(r.total,16);assert.equal(r.bad,5);assert.equal(r.expected,(13*3+14*3+15*3+16*2)/16);
   assert.equal(R.cpuView(g,2).known.length,0);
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
test('最後の生存者は必ずパス。祭りと削除の強制選択は守る',()=>{
 for(const kind of ['reply','delete']){
   const g=eventGame(kind,4);g.turn=3;
   for(const p of g.players.slice(0,3))p.out=true;
   assert.equal(R.cpuChoose(R.cpuView(g,3),()=>0),'pass');
   R.advance(g,'E');assert.ok(R.legalActions(g).includes(R.cpuChoose(R.cpuView(g,3))));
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

// 参考：実際の体験版では失格の時点でドローが終了する。
// 最終手札のバースト/BAN内訳は強制と異なる場合がある。
function stopped(h,t,k){return k===0||e(h).disqualified?leaf(h):branches(h,t,h2=>stopped(h2,t,k-1))}
for(const [label,t,k] of [['A','H',3],['B','H',2],['C','H',1],['D','L',3],['E','M',3]]){
 const out=initial(h=>stopped(h,t,k));console.log('ACTUAL_STOP',JSON.stringify({label,values:out.map(q=>q.dec())}));
}


