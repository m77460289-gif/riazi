"use strict";
const fa = new Intl.NumberFormat("fa-IR",{maximumFractionDigits:2});
function makeGraph(elId,fn,options){
  const root=document.getElementById(elId);
  if(!root)return;
  const o=Object.assign({xmin:-3,xmax:3,ymin:-2,ymax:6,xLabel:"x",yLabel:"y"},options||{});
  const chart=renderMathChart({
    xMin:o.xmin,xMax:o.xmax,yMin:o.ymin,yMax:o.ymax,
    xStep:o.xStep,yStep:o.yStep,xTicks:o.xTicks,yTicks:o.yTicks,
    ariaLabel:o.ariaLabel||"نمودار تابع",
    xLabel:o.xLabel,yLabel:o.yLabel,
    curves:[{fn}],
    points:(o.points||[]).map((point,index)=>({x:point[0],y:point[1],filled:point[2]!==false,label:point[3]||""}))
  });
  root.innerHTML=chart.svg;
}
makeGraph("graph-constant",()=>5,{xmin:-2,xmax:4,ymin:0,ymax:7,xStep:1,yStep:1});
makeGraph("graph-linear",x=>x+1,{xmin:-3,xmax:4,ymin:-2,ymax:6,xStep:1,yStep:1,points:[[-1,0,true,"A"],[2,3,true,"B"]]});
makeGraph("graph-trig",x=>10+10*Math.sin(x),{
  xmin:0,xmax:Math.PI*2,ymin:0,ymax:22,yStep:5,
  xTicks:[
    {value:0,label:"۰"},{value:Math.PI/2,label:"π/۲"},
    {value:Math.PI,label:"π"},{value:Math.PI*1.5,label:"۳π/۲"},
    {value:Math.PI*2,label:"۲π"}
  ],
  ariaLabel:"نمودار ارتفاع چرخ‌وفلک برحسب زاویه"
});
makeGraph("graph-growth",x=>Math.pow(2,x),{xmin:-2,xmax:2,ymin:0,ymax:10,xStep:1,yStep:2});
makeGraph("graph-decay",x=>Math.pow(1/2,x),{xmin:-2,xmax:2,ymin:0,ymax:10,xStep:1,yStep:2});

function makePiecewiseGraph(){
  const root=document.getElementById("graph-piecewise");
  if(!root)return;
  const chart=renderMathChart({
    xMin:0,xMax:120,yMin:0,yMax:15000,xStep:20,yStep:2500,
    xLabel:"مصرف (x)",yLabel:"هزینه",
    ariaLabel:"نمودار تابع چندضابطه‌ای هزینه فرضی برق",
    curves:[
      {fn:x=>x<=10?0:NaN},
      {fn:x=>x>=10&&x<=100?50*x:NaN},
      {fn:x=>x>=100?120*x:NaN}
    ],
    points:[
      {x:0,y:0,label:"",filled:true},
      {x:10,y:0,label:"",filled:false},
      {x:10,y:500,label:"",filled:true},
      {x:100,y:5000,label:"",filled:false},
      {x:100,y:12000,label:"",filled:true},
      {x:120,y:14400,label:"",filled:true}
    ]
  });
  root.innerHTML=chart.svg;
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
