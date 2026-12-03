/* Pure functions: usable from both the browser and Node tests. */
(function(g){
  const VERSION=1, KEY='mandarin-zero-to-hero-v1';
  const all=levels=>levels.flatMap(level=>level.lessons.map(l=>({...l,levelId:level.id,levelTitle:level.title})));
  const fresh=()=>({version:VERSION,lessons:{},cards:{},lastLesson:null});
  const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
  function normalize(raw,levels){
    if(!obj(raw)||raw.version!==VERSION||!obj(raw.lessons)||!obj(raw.cards)) throw new Error('รูปแบบไฟล์หรือเวอร์ชันไม่ถูกต้อง');
    const s=fresh(), lessons=all(levels), ids=new Set(lessons.map(l=>l.id));
    for(const l of lessons){
      const v=raw.lessons[l.id]; if(!obj(v))continue;
      const score=Number.isInteger(v.score)&&v.score>=0&&v.score<=l.quiz.length?v.score:0;
      const checked=Array.isArray(v.checked)?l.practice.rubric.map((_,i)=>v.checked[i]===true):l.practice.rubric.map(()=>false);
      const note=typeof v.note==='string'?v.note.slice(0,30000):'';
      const answers=Array.isArray(v.answers)?l.quiz.map((q,i)=>Number.isInteger(v.answers[i])&&v.answers[i]>=0&&v.answers[i]<q.options.length?v.answers[i]:null):[];
      s.lessons[l.id]={score,checked,note,answers,attempts:Number.isSafeInteger(v.attempts)&&v.attempts>=0?v.attempts:0,complete:v.complete===true&&score>=Math.ceil(l.quiz.length*2/3)&&checked.every(Boolean),updated:date(v.updated)?v.updated:null};
      l.vocab.forEach((_,i)=>{const k=l.id+':'+i, c=raw.cards[k];if(obj(c)&&date(c.due)&&Number.isInteger(c.box)&&c.box>=0&&c.box<=5)s.cards[k]={due:c.due,box:c.box};});
    }
    // Cards can be studied independently of a lesson.
    for(const l of lessons)l.vocab.forEach((_,i)=>{const k=l.id+':'+i,c=raw.cards[k];if(obj(c)&&date(c.due)&&Number.isInteger(c.box)&&c.box>=0&&c.box<=5)s.cards[k]={due:c.due,box:c.box};});
    s.lastLesson=ids.has(raw.lastLesson)?raw.lastLesson:null;return s;
  }
  function lessonState(s,l){return s.lessons[l.id]||(s.lessons[l.id]={score:0,checked:l.practice.rubric.map(()=>false),note:'',answers:[],attempts:0,complete:false,updated:null});}
  function grade(l,answers){return l.quiz.reduce((n,q,i)=>n+(answers[i]===q.correct?1:0),0);}
  function eligible(l,p){return p.score>=Math.ceil(l.quiz.length*2/3)&&p.checked.length===l.practice.rubric.length&&p.checked.every(Boolean);}
  function stats(s,levels){const ls=all(levels),done=ls.filter(l=>s.lessons[l.id]?.complete).length;return {done,total:ls.length,pct:Math.round(100*done/ls.length),cards:Object.keys(s.cards).length};}
  const intervals=[0,1,3,7,14,30];
  function schedule(old,known,now=Date.now()){const box=known?Math.min(5,(old?.box??0)+1):0;return {box,due:new Date(now+(known?intervals[box]*86400000:600000)).toISOString()};}
  function reviewQueue(s,levels,{now=Date.now(),scope='started',limit=20}={}){const pool=all(levels).flatMap(l=>l.vocab.map((v,i)=>({...v,id:l.id+':'+i,lesson:l.id,title:l.title})));const due=pool.filter(v=>s.cards[v.id]&&Date.parse(s.cards[v.id].due)<=now).sort((a,b)=>Date.parse(s.cards[a.id].due)-Date.parse(s.cards[b.id].due));const newCards=pool.filter(v=>!s.cards[v.id]&&(scope==='all'||s.lessons[v.lesson]||v.lesson===all(levels)[0].id));return [...due,...newCards].slice(0,limit);}
  const api={VERSION,KEY,all,fresh,normalize,lessonState,grade,eligible,stats,schedule,reviewQueue};g.Core=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
