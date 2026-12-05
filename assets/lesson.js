"use strict";
const fa = new Intl.NumberFormat("fa-IR",{maximumFractionDigits:2});
function makeGraph(elId,fn,options){
  const root=document.getElementById(elId); if(!root)return;
  const o=Object.assign({xmin:-3,xmax:3,ymin:-2,ymax:6,steps:6,caption:""},options||{});
  const W=520,H=250,L=42,R=15,T=14,B=30,pw=W-L-R,ph=H-T-B;
  const X=x=>L+(x-o.xmin)/(o.xmax-o.xmin)*pw;
  const Y=y=>T+(o.ymax-y)/(o.ymax-o.ymin)*ph;
  let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="نمودار تابع">';
  for(let i=0;i<=o.steps;i++){
    const x=o.xmin+(o.xmax-o.xmin)*i/o.steps, px=X(x);
    const y=o.ymin+(o.ymax-o.ymin)*i/o.steps, py=Y(y);
    s+='<line class="graph-grid" x1="'+px+'" y1="'+T+'" x2="'+px+'" y2="'+(T+ph)+'"/>';
    s+='<line class="graph-grid" x1="'+L+'" y1="'+py+'" x2="'+(L+pw)+'" y2="'+py+'"/>';
  }
  if(o.xmin<=0&&o.xmax>=0)s+='<line class="graph-axis" x1="'+X(0)+'" y1="'+T+'" x2="'+X(0)+'" y2="'+(T+ph)+'"/>';
  if(o.ymin<=0&&o.ymax>=0)s+='<line class="graph-axis" x1="'+L+'" y1="'+Y(0)+'" x2="'+(L+pw)+'" y2="'+Y(0)+'"/>';
  let d="",active=false;
  for(let i=0;i<=420;i++){
    const x=o.xmin+(o.xmax-o.xmin)*i/420;
    let y;
    try{y=fn(x)}catch(e){y=NaN}
    if(!Number.isFinite(y)||y<o.ymin-20||y>o.ymax+20){active=false;continue}
    d+=(active?" L ":" M ")+X(x).toFixed(2)+" "+Y(y).toFixed(2); active=true;
  }
  s+='<path class="graph-curve" d="'+d+'"/>';
  if(o.points){for(const p of o.points){s+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="4" fill="'+(p[2]?"#65d5e8":"#0d1628")+'" stroke="#65d5e8" stroke-width="2"/>'}}
  s+='<text class="graph-label" x="'+(L+pw-3)+'" y="'+(H-7)+'" text-anchor="end">x</text><text class="graph-label" x="'+(L+8)+'" y="'+(T+10)+'">y</text></svg>';
  root.innerHTML=s;
}
makeGraph("graph-constant",()=>5,{xmin:-2,xmax:4,ymin:0,ymax:7});
makeGraph("graph-linear",x=>x+1,{xmin:-3,xmax:4,ymin:-2,ymax:6,points:[[-1,0,true],[2,3,true]]});
makeGraph("graph-trig",x=>10+10*Math.sin(x),{xmin:0,xmax:Math.PI*2,ymin:0,ymax:22,steps:8});
makeGraph("graph-growth",x=>Math.pow(2,x),{xmin:-2,xmax:2,ymin:0,ymax:10});
makeGraph("graph-decay",x=>Math.pow(1/2,x),{xmin:-2,xmax:2,ymin:0,ymax:10});

function makePiecewiseGraph(){
 const root=document.getElementById("graph-piecewise");if(!root)return;
 const W=520,H=280,L=48,R=18,T=14,B=34,pw=W-L-R,ph=H-T-B;
 const X=x=>L+(x/120)*pw, Y=y=>T+(1-y/15000)*ph;
 let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="نمودار تابع چندضابطه‌ای تعرفه برق">';
 for(let i=0;i<=6;i++){
  const x=i*20,px=X(x),y=i*2500,py=Y(y);
  s+='<line class="graph-grid" x1="'+px+'" y1="'+T+'" x2="'+px+'" y2="'+(T+ph)+'"/>';
  s+='<line class="graph-grid" x1="'+L+'" y1="'+py+'" x2="'+(L+pw)+'" y2="'+py+'"/>';
  s+='<text class="graph-label" x="'+px+'" y="'+(H-12)+'" text-anchor="middle">'+x+'</text>';
  s+='<text class="graph-label" x="'+(L-8)+'" y="'+(py+3)+'" text-anchor="end">'+(y/1000)+'k</text>';
 }
 s+='<line class="graph-axis" x1="'+L+'" y1="'+Y(0)+'" x2="'+(L+pw)+'" y2="'+Y(0)+'"/>';
 s+='<path class="graph-curve" d="M '+X(0)+' '+Y(0)+' L '+X(10)+' '+Y(0)+'"/>';
 s+='<path class="graph-curve" d="M '+X(10)+' '+Y(500)+' L '+X(100)+' '+Y(5000)+'"/>';
 s+='<path class="graph-curve" d="M '+X(100)+' '+Y(12000)+' L '+X(120)+' '+Y(14400)+'"/>';
 const dot=(x,y,filled)=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4.8" fill="'+(filled?"#65d5e8":"#0d1628")+'" stroke="#65d5e8" stroke-width="2"/>';
 s+=dot(0,0,true)+dot(10,0,false)+dot(10,500,true)+dot(100,5000,false)+dot(100,12000,true)+dot(120,14400,true);
 s+='<text class="graph-label" x="'+(L+pw-3)+'" y="'+(H-2)+'" text-anchor="end">مصرف x</text></svg>';
 root.innerHTML=s;
}
makePiecewiseGraph();

function updateUsage(){
  const x=Number(document.getElementById("usage").value); let y,rule;
  if(x<10){y=0;rule="ضابطه اول: 0";}
  else if(x<100){y=50*x;rule="ضابطه دوم: 50x";}
  else{y=120*x;rule="ضابطه سوم: 120x";}
  document.getElementById("usage-value").textContent=fa.format(x);
  document.getElementById("usage-result").innerHTML=fa.format(y)+" تومان <small>"+rule+"</small>";
}
function updateAngle(){
  const x=Number(document.getElementById("angle").value), h=10+10*Math.sin(x);
  document.getElementById("angle-value").textContent=fa.format(x)+" رادیان";
  document.getElementById("height-result").innerHTML=fa.format(h)+" متر <small>ارتفاع کابین از سطح زمین</small>";
}
function updateGrowth(){
  const t=Number(document.getElementById("years-growth").value), p=10*Math.pow(2,t);
  document.getElementById("growth-years-label").textContent=fa.format(t)+" سال";
  document.getElementById("growth-result").textContent=fa.format(p)+" میلیون نفر";
}
function updateDecay(){
  const n=Number(document.getElementById("years-decay").value), v=80*Math.pow(.5,n);
  document.getElementById("decay-years-label").textContent=fa.format(n)+" سال";
  document.getElementById("decay-result").textContent=fa.format(v)+" میلیون تومان";
}


function bindRange(id,handler){
  const input=document.getElementById(id);
  if(input){input.addEventListener("input",handler);handler();}
}
bindRange("usage",updateUsage);
bindRange("angle",updateAngle);
bindRange("years-growth",updateGrowth);
bindRange("years-decay",updateDecay);

const questions={
review:[
 {level:"آسان",q:"اگر f(x)=2x−1 باشد، f(2) چند می‌شود؟",a:["۳","۲","۵"],correct:0,why:"عدد ۲ را جای x می‌گذاریم: ۲×۲−۱=۴−۱=۳."},
 {level:"تمرین مشابه",q:"اگر f(x)=5 باشد، f(3) چند است؟",a:["۵","۳","۸"],correct:0,why:"تابع ثابت همیشه خروجی ۵ دارد."},
 {level:"مرور",q:"شیب خط گذرنده از A(−1,0) و B(2,3) کدام است؟",a:["۱","۲","۳"],correct:0,why:"m=(۳−۰)÷(۲−(−۱))=۳÷۳=۱."}
],
piecewise:[
 {level:"آسان",q:"اگر x=5 باشد، طبق ضابطه اول هزینه چقدر است؟",a:["۰ تومان","۵۰ تومان","۵۰۰ تومان"],correct:0,why:"عدد ۵ در بازه اول قرار دارد و ضابطه اول برابر صفر است."},
 {level:"تمرین مشابه",q:"برای x=20، مقدار 50x چند می‌شود؟",a:["۱۰۰۰","۵۰۰","۲۰۰۰"],correct:0,why:"۵۰ را در ۲۰ ضرب می‌کنیم: ۵۰×۲۰=۱۰۰۰."},
 {level:"مرور",q:"طبق ضابطه سوم، f(100)=120×100 چند است؟",a:["۱۲۰۰","۱۲۰۰۰","۱۰۰۰۰"],correct:1,why:"۱۲۰×۱۰۰=۱۲۰۰۰."}
],
trig:[
 {level:"آسان",q:"مقدار sin(0) کدام است؟",a:["۰","۱","−۱"],correct:0,why:"سینوس صفر برابر صفر است."},
 {level:"تمرین مشابه",q:"اگر h(x)=10+10sin(x) و sin(x)=0 باشد، ارتفاع چقدر است؟",a:["۱۰ متر","۲۰ متر","۰ متر"],correct:0,why:"h=۱۰+۱۰×۰=۱۰ متر."},
 {level:"مرور",q:"اگر sin(x)=1 باشد، h(x)=10+10sin(x) چند می‌شود؟",a:["۱۰ متر","۲۰ متر","۰ متر"],correct:1,why:"h=۱۰+۱۰×۱=۲۰ متر."}
],
exponential:[
 {level:"آسان",q:"مقدار 2⁰ کدام است؟",a:["۱","۰","۲"],correct:0,why:"هر عدد غیرصفر به توان صفر برابر ۱ است."},
 {level:"تمرین مشابه",q:"مقدار 2¹ کدام است؟",a:["۱","۲","۴"],correct:1,why:"هر عدد به توان یک برابر خود عدد است؛ پس جواب ۲ است."},
 {level:"مرور",q:"مقدار 2² کدام است؟",a:["۲","۴","۸"],correct:1,why:"۲² یعنی ۲×۲ که برابر ۴ است."}
]
};
document.querySelectorAll(".quiz-area").forEach(area=>{
 const key=area.dataset.quizGroup, data=questions[key]; if(!data)return;
 const section=document.createElement("section");section.className="section";
 section.innerHTML='<div class="section-head"><div><h2>تمرین همین درس</h2><p>سؤال‌ها از مثال‌های ساده همان درس انتخاب شده‌اند.</p></div><span class="section-tag">نمونه ساده · تمرین مشابه · مرور</span></div>';
 const grid=document.createElement("div");grid.className="quiz-grid";
 data.forEach((q,index)=>{
  const card=document.createElement("article");card.className="quiz";card.dataset.answer=String(q.correct);
  const level=document.createElement("span");level.className="level";level.textContent=q.level;
  const title=document.createElement("h4");title.textContent=q.q;
  card.append(level,title);
  q.a.forEach((option,i)=>{
   const b=document.createElement("button");b.type="button";b.className="option";b.textContent=String.fromCharCode(1776+i)+") "+option;b.dataset.index=String(i);
   b.addEventListener("click",()=>{card.querySelectorAll(".option").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");card.dataset.selected=String(i);});
   card.appendChild(b);
  });
  const check=document.createElement("button");check.type="button";check.className="check-btn";check.textContent="بررسی پاسخ";
  const feedback=document.createElement("div");feedback.className="feedback";feedback.setAttribute("aria-live","polite");
  check.addEventListener("click",()=>{
   if(card.dataset.selected===undefined){feedback.textContent="ابتدا یک گزینه را انتخاب کن.";return;}
   const selected=Number(card.dataset.selected),correct=Number(card.dataset.answer);
   card.querySelectorAll(".option").forEach((b,i)=>{b.classList.toggle("correct",i===correct);b.classList.toggle("wrong",i===selected&&selected!==correct);});
   feedback.textContent=(selected===correct?"درست است. ":"هنوز درست نیست. ")+q.why;
  });
  card.append(check,feedback);grid.appendChild(card);
 });
 section.appendChild(grid);area.appendChild(section);
});
