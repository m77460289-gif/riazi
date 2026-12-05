"use strict";
function normalizeMathExpression(value){
  const digits={"۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9","٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9"};
  let text=String(value||"").replace(/[۰-۹٠-٩]/g,ch=>digits[ch]).replace(/[−–]/g,"-").replace(/×/g,"*").replace(/÷/g,"/").replace(/٫/g,".");
  text=text.replace(/^\s*(?:f\s*\(\s*x\s*\)|y)\s*=\s*/i,"").replace(/π/g,"pi");
  return text.trim();
}
function parseMathExpression(source){
  if(source.length===0||source.length>80)throw new Error("تابع را وارد کن؛ طول عبارت حداکثر ۸۰ نویسه باشد.");
  const parts=source.match(/(?:\d+(?:\.\d*)?|\.\d+)|[A-Za-z]+|[()+\-*/^]/g)||[];
  if(parts.join("")!==source.replace(/\s+/g,""))throw new Error("در عبارت، نماد یا نویسه نامعتبر وجود دارد.");
  const funcs={sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,abs:Math.abs,ln:Math.log,exp:Math.exp};
  const tokens=[];
  for(let i=0;i<parts.length;i++){
    const current=parts[i],previous=parts[i-1];
    if(previous){
      const prevEnd=/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(previous)||previous===")"||["x","pi","e"].includes(previous);
      const currStart=/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(current)||/^[A-Za-z]+$/.test(current)||current==="(";
      const isFunctionCall=Object.prototype.hasOwnProperty.call(funcs,previous)&&current==="(";
      if(prevEnd&&currStart&&!isFunctionCall)tokens.push("*");
    }
    tokens.push(current);
  }
  let index=0;
  const peek=()=>tokens[index];
  const take=()=>tokens[index++];
  function primary(){
    const token=take();
    if(token===undefined)throw new Error("عبارت کامل نیست.");
    if(token==="("){
      const inner=addition();
      if(take()!==")")throw new Error("یکی از پرانتزها بسته نشده است.");
      return inner;
    }
    if(/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)){
      const number=Number(token);
      if(!Number.isFinite(number))throw new Error("عدد واردشده معتبر نیست.");
      return ()=>number;
    }
    if(/^[A-Za-z]+$/.test(token)){
      if(token==="x")return x=>x;
      if(token==="pi")return ()=>Math.PI;
      if(token==="e")return ()=>Math.E;
      if(Object.prototype.hasOwnProperty.call(funcs,token)){
        if(take()!=="(")throw new Error("بعد از نام تابع باید پرانتز قرار بگیرد؛ مانند sin(x).");
        const argument=addition();
        if(take()!==")")throw new Error("پرانتز تابع بسته نشده است.");
        return x=>funcs[token](argument(x));
      }
      throw new Error("این نام تابع پشتیبانی نمی‌شود: "+token);
    }
    throw new Error("ساختار عبارت ریاضی درست نیست.");
  }
  function power(){
    const left=primary();
    if(peek()==="^"){
      take();
      const right=unary();
      return x=>Math.pow(left(x),right(x));
    }
    return left;
  }
  function unary(){
    if(peek()==="+"){take();return unary();}
    if(peek()==="-"){take();const item=unary();return x=>-item(x);}
    return power();
  }
  function multiplication(){
    let left=unary();
    while(peek()==="*"||peek()==="/"){
      const op=take(),right=unary(),previous=left;
      left=op==="*"?x=>previous(x)*right(x):x=>previous(x)/right(x);
    }
    return left;
  }
  function addition(){
    let left=multiplication();
    while(peek()==="+"||peek()==="-"){
      const op=take(),right=multiplication(),previous=left;
      left=op==="+"?x=>previous(x)+right(x):x=>previous(x)-right(x);
    }
    return left;
  }
  const fn=addition();
  if(index!==tokens.length)throw new Error("بخشی از عبارت قابل خواندن نیست.");
  return fn;
}
function axisNumber(value){
  if(Math.abs(value)<1e-9)return "0";
  return Number(value.toFixed(2)).toString();
}
function buildFunctionSvg(fn,xmin,xmax){
  const W=520,H=310,L=48,R=18,T=18,B=34,pw=W-L-R,ph=H-T-B;
  const samples=[],count=700;
  for(let i=0;i<=count;i++){
    const x=xmin+(xmax-xmin)*i/count;
    let y;
    try{y=fn(x);}catch(error){y=NaN;}
    if(Number.isFinite(y)&&Math.abs(y)<100000000)samples.push({x,y});
    else samples.push({x,y:NaN});
  }
  const valid=samples.filter(p=>Number.isFinite(p.y));
  if(valid.length<2)throw new Error("برای این دامنه نقطه قابل رسم پیدا نشد.");
  let minY=Math.min(0,...valid.map(p=>p.y)),maxY=Math.max(0,...valid.map(p=>p.y));
  let span=maxY-minY;
  if(!Number.isFinite(span)||span>100000000)throw new Error("محدوده خروجی برای رسم بیش از حد بزرگ است؛ دامنه x را کوچک‌تر کن.");
  const pad=span===0?1:span*.1;
  minY-=pad;maxY+=pad;
  const X=x=>L+(x-xmin)/(xmax-xmin)*pw;
  const Y=y=>T+(maxY-y)/(maxY-minY)*ph;
  let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="نمودار تابع واردشده">';
  for(let i=0;i<=6;i++){
    const x=xmin+(xmax-xmin)*i/6,y=minY+(maxY-minY)*i/6,px=X(x),py=Y(y);
    svg+='<line class="graph-grid" x1="'+px+'" y1="'+T+'" x2="'+px+'" y2="'+(T+ph)+'"/>';
    svg+='<line class="graph-grid" x1="'+L+'" y1="'+py+'" x2="'+(L+pw)+'" y2="'+py+'"/>';
    svg+='<text class="graph-label" x="'+px+'" y="'+(H-10)+'" text-anchor="middle">'+axisNumber(x)+'</text>';
    svg+='<text class="graph-label" x="'+(L-7)+'" y="'+(py+3)+'" text-anchor="end">'+axisNumber(y)+'</text>';
  }
  if(xmin<=0&&xmax>=0)svg+='<line class="graph-axis" x1="'+X(0)+'" y1="'+T+'" x2="'+X(0)+'" y2="'+(T+ph)+'"/>';
  if(minY<=0&&maxY>=0)svg+='<line class="graph-axis" x1="'+L+'" y1="'+Y(0)+'" x2="'+(L+pw)+'" y2="'+Y(0)+'"/>';
  let path="",active=false;
  for(const point of samples){
    if(!Number.isFinite(point.y)||point.y<minY||point.y>maxY){active=false;continue;}
    path+=(active?" L ":" M ")+X(point.x).toFixed(2)+" "+Y(point.y).toFixed(2);
    active=true;
  }
  svg+='<path class="graph-curve" d="'+path+'"/>';
  svg+='<text class="graph-label" x="'+(L+pw-4)+'" y="'+(H-2)+'" text-anchor="end">x</text>';
  svg+='<text class="graph-label" x="'+(L+7)+'" y="'+(T+10)+'">y</text></svg>';
  return {svg,minY,maxY};
}
function renderFunctionValues(fn,xmin,xmax){
  const root=document.getElementById("function-values");
  root.textContent="";
  const table=document.createElement("table");
  table.className="lab-table";
  const head=document.createElement("thead"),headRow=document.createElement("tr");
  ["x","f(x)"].forEach(label=>{const th=document.createElement("th");th.textContent=label;headRow.appendChild(th);});
  head.appendChild(headRow);
  const body=document.createElement("tbody");
  for(let i=0;i<5;i++){
    const x=xmin+(xmax-xmin)*i/4;
    let y;
    try{y=fn(x);}catch(error){y=NaN;}
    const tr=document.createElement("tr");
    [axisNumber(x),Number.isFinite(y)?axisNumber(y):"تعریف‌نشده"].forEach(value=>{const td=document.createElement("td");td.textContent=value;tr.appendChild(td);});
    body.appendChild(tr);
  }
  table.append(head,body);root.appendChild(table);
}
function drawEnteredFunction(){
  const error=document.getElementById("function-error");
  error.textContent="";
  try{
    const expression=normalizeMathExpression(document.getElementById("function-expression").value);
    const xminText=document.getElementById("function-xmin").value.trim();
    const xmaxText=document.getElementById("function-xmax").value.trim();
    if(!xminText||!xmaxText)throw new Error("ابتدا و انتهای دامنه را وارد کن.");
    const xmin=Number(xminText);
    const xmax=Number(xmaxText);
    if(!Number.isFinite(xmin)||!Number.isFinite(xmax)||xmin>=xmax)throw new Error("ابتدا و انتهای دامنه را درست وارد کن.");
    if(xmin< -100||xmax>100||xmax-xmin>100)throw new Error("دامنه x باید در محدوده ۱۰۰ تا منفی ۱۰۰ و با فاصله حداکثر ۱۰۰ باشد.");
    const fn=parseMathExpression(expression);
    const graph=buildFunctionSvg(fn,xmin,xmax);
    document.getElementById("function-graph").innerHTML=graph.svg;
    renderFunctionValues(fn,xmin,xmax);
  }catch(errorValue){
    document.getElementById("function-graph").textContent="";
    document.getElementById("function-values").textContent="";
    error.textContent=errorValue instanceof Error?errorValue.message:"خطا در رسم نمودار.";
  }
}
function formatScalar(value){
  if(Math.abs(value)<1e-9)return "0";
  for(let denominator=1;denominator<=100;denominator++){
    const numerator=Math.round(value*denominator);
    if(Math.abs(numerator/denominator-value)<1e-8){
      const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
      const divisor=gcd(numerator,denominator)||1;
      return denominator/divisor===1?String(numerator/divisor):(numerator/divisor)+"/"+(denominator/divisor);
    }
  }
  return Number(value.toFixed(3)).toString();
}
function lineEquation(m,b){
  if(Math.abs(m)<1e-9)return "y = "+formatScalar(b);
  let term;
  if(Math.abs(m-1)<1e-9)term="x";
  else if(Math.abs(m+1)<1e-9)term="-x";
  else term=formatScalar(m)+"x";
  if(Math.abs(b)<1e-9)return "y = "+term;
  return "y = "+term+(b>0?" + ":" - ")+formatScalar(Math.abs(b));
}
const lineState=[];
function renderLinePicker(){
  const root=document.getElementById("line-picker");
  const W=520,H=360,L=48,R=18,T=16,B=38,pw=W-L-R,ph=H-T-B;
  const X=x=>L+(x+5)/10*pw,Y=y=>T+(5-y)/10*ph;
  let svg='<svg id="line-picker-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="برای انتخاب نقاط روی صفحه مختصات کلیک کن">';
  for(let i=-5;i<=5;i++){
    svg+='<line class="graph-grid" x1="'+X(i)+'" y1="'+T+'" x2="'+X(i)+'" y2="'+(T+ph)+'"/>';
    svg+='<line class="graph-grid" x1="'+L+'" y1="'+Y(i)+'" x2="'+(L+pw)+'" y2="'+Y(i)+'"/>';
    svg+='<text class="graph-label" x="'+X(i)+'" y="'+(H-13)+'" text-anchor="middle">'+i+'</text>';
    if(i!==0)svg+='<text class="graph-label" x="'+(L-9)+'" y="'+(Y(i)+3)+'" text-anchor="end">'+i+'</text>';
  }
  svg+='<line class="graph-axis" x1="'+X(0)+'" y1="'+T+'" x2="'+X(0)+'" y2="'+(T+ph)+'"/>';
  svg+='<line class="graph-axis" x1="'+L+'" y1="'+Y(0)+'" x2="'+(L+pw)+'" y2="'+Y(0)+'"/>';
  if(lineState.length===2&&Math.abs(lineState[1].x-lineState[0].x)>1e-9){
    const m=(lineState[1].y-lineState[0].y)/(lineState[1].x-lineState[0].x);
    const b=lineState[0].y-m*lineState[0].x;
    svg+='<path class="graph-curve" d="M '+X(-5)+' '+Y(m*(-5)+b)+' L '+X(5)+' '+Y(m*5+b)+'"/>';
  }
  lineState.forEach((point,index)=>{
    svg+='<circle cx="'+X(point.x)+'" cy="'+Y(point.y)+'" r="6" fill="#65d5e8" stroke="#0d1628" stroke-width="2"/>';
    svg+='<text class="graph-label" x="'+(X(point.x)+9)+'" y="'+(Y(point.y)-9)+'">'+(index+1)+'</text>';
  });
  svg+='<text class="graph-label" x="'+(L+pw-4)+'" y="'+(H-2)+'" text-anchor="end">x</text><text class="graph-label" x="'+(L+7)+'" y="'+(T+10)+'">y</text></svg>';
  root.innerHTML=svg;
  const chart=document.getElementById("line-picker-svg");
  chart.addEventListener("click",event=>{
    const rect=chart.getBoundingClientRect();
    const px=(event.clientX-rect.left)/rect.width*W,py=(event.clientY-rect.top)/rect.height*H;
    if(px<L||px>L+pw||py<T||py>T+ph)return;
    const x=Math.max(-5,Math.min(5,Math.round((px-L)/pw*10-5)));
    const y=Math.max(-5,Math.min(5,Math.round(5-(py-T)/ph*10)));
    if(lineState.length===2)lineState.length=0;
    lineState.push({x,y});
    const index=lineState.length;
    document.getElementById("line-x"+index).value=String(x);
    document.getElementById("line-y"+index).value=String(y);
    renderLinePicker();
    if(lineState.length===2)solveLineFromInputs();
  });
}
function solveLineFromInputs(){
  const result=document.getElementById("line-result");
  result.textContent="";
  const rawValues=["line-x1","line-y1","line-x2","line-y2"].map(id=>document.getElementById(id).value.trim());
  if(rawValues.some(value=>value==="")){
    result.textContent="مختصات هر چهار مقدار را وارد کن.";
    return;
  }
  const [x1,y1,x2,y2]=rawValues.map(Number);
  if(![x1,y1,x2,y2].every(Number.isFinite)){
    result.textContent="مختصات هر چهار مقدار را وارد کن.";
    return;
  }
  if(Math.abs(x2-x1)<1e-9){
    result.textContent="این دو نقطه خط عمودی می‌سازند؛ خط عمودی تابعی به شکل y=f(x) نیست.";
    lineState.splice(0,lineState.length,{x:x1,y:y1},{x:x2,y:y2});
    renderLinePicker();
    return;
  }
  const m=(y2-y1)/(x2-x1),b=y1-m*x1;
  const equation=document.createElement("div");
  equation.className="lab-equation";
  equation.textContent=lineEquation(m,b);
  result.appendChild(equation);
  const steps=document.createElement("ol");
  steps.className="steps";
  const items=[
    "شیب: m = ("+formatScalar(y2)+" − "+formatScalar(y1)+") ÷ ("+formatScalar(x2)+" − "+formatScalar(x1)+") = "+formatScalar(m),
    "عرض از مبدأ: b = y₁ − m×x₁ = "+formatScalar(y1)+" − ("+formatScalar(m)+"×"+formatScalar(x1)+") = "+formatScalar(b),
    "معادله خط: "+lineEquation(m,b)
  ];
  items.forEach(text=>{
    const li=document.createElement("li");
    li.textContent=text;
    steps.appendChild(li);
  });
  result.appendChild(steps);
  lineState.splice(0,lineState.length,{x:x1,y:y1},{x:x2,y:y2});
  renderLinePicker();
}

function calculateQuadraticModel(points){
  if(!Array.isArray(points)||points.length!==3)throw new Error("برای تعیین تابع درجه دوم دقیقاً سه نقطه لازم است.");
  const sorted=points.map(point=>({x:Number(point.x),y:Number(point.y)})).sort((a,b)=>a.x-b.x);
  if(!sorted.every(point=>Number.isFinite(point.x)&&Number.isFinite(point.y)))throw new Error("مختصات هر سه نقطه باید عدد معتبر باشد.");
  if(Math.abs(sorted[1].x-sorted[0].x)<1e-9||Math.abs(sorted[2].x-sorted[1].x)<1e-9)throw new Error("مختصات x سه نقطه باید با هم متفاوت باشند.");
  const [p1,p2,p3]=sorted;
  const slope12=(p2.y-p1.y)/(p2.x-p1.x);
  const slope23=(p3.y-p2.y)/(p3.x-p2.x);
  const a=(slope23-slope12)/(p3.x-p1.x);
  if(!Number.isFinite(a)||Math.abs(a)<1e-9)throw new Error("این سه نقطه روی یک خط قرار می‌گیرند؛ تابع درجه دوم به دست نمی‌آید.");
  const b=slope12-a*(p1.x+p2.x);
  const c=p1.y-a*p1.x*p1.x-b*p1.x;
  const delta=b*b-4*a*c;
  let roots=[];
  if(delta>1e-9){
    const root=Math.sqrt(delta);
    roots=[(-b-root)/(2*a),(-b+root)/(2*a)].sort((x,y)=>x-y);
  }else if(Math.abs(delta)<=1e-9){
    roots=[-b/(2*a)];
  }
  return {a,b,c,delta,roots,points:sorted};
}
function formatQuadraticEquation(a,b,c){
  const terms=[];
  const add=(coefficient,suffix)=>{
    if(Math.abs(coefficient)<1e-9)return;
    const sign=coefficient<0?" - ":(terms.length?" + ":"");
    const magnitude=Math.abs(coefficient);
    const number=suffix&&Math.abs(magnitude-1)<1e-9?"":formatScalar(magnitude);
    terms.push(sign+number+suffix);
  };
  add(a,"x²");
  add(b,"x");
  if(Math.abs(c)>=1e-9){
    const sign=c<0?" - ":(terms.length?" + ":"");
    terms.push(sign+formatScalar(Math.abs(c)));
  }
  return "y = "+(terms.length?terms.join(""):"0");
}
const quadraticState=[];
function renderQuadraticPicker(model){
  const root=document.getElementById("quadratic-picker");
  const W=520,H=360,L=48,R=18,T=16,B=38,pw=W-L-R,ph=H-T-B;
  const X=x=>L+(x+5)/10*pw,Y=y=>T+(5-y)/10*ph;
  let svg='<svg id="quadratic-picker-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="برای انتخاب سه نقطه نمودار کلیک کن">';
  for(let i=-5;i<=5;i++){
    svg+='<line class="graph-grid" x1="'+X(i)+'" y1="'+T+'" x2="'+X(i)+'" y2="'+(T+ph)+'"/>';
    svg+='<line class="graph-grid" x1="'+L+'" y1="'+Y(i)+'" x2="'+(L+pw)+'" y2="'+Y(i)+'"/>';
    svg+='<text class="graph-label" x="'+X(i)+'" y="'+(H-13)+'" text-anchor="middle">'+i+'</text>';
    if(i!==0)svg+='<text class="graph-label" x="'+(L-9)+'" y="'+(Y(i)+3)+'" text-anchor="end">'+i+'</text>';
  }
  svg+='<line class="graph-axis" x1="'+X(0)+'" y1="'+T+'" x2="'+X(0)+'" y2="'+(T+ph)+'"/>';
  svg+='<line class="graph-axis" x1="'+L+'" y1="'+Y(0)+'" x2="'+(L+pw)+'" y2="'+Y(0)+'"/>';
  if(model){
    let path="",active=false;
    for(let i=0;i<=220;i++){
      const x=-5+10*i/220,y=model.a*x*x+model.b*x+model.c;
      if(!Number.isFinite(y)||y< -5||y>5){active=false;continue;}
      path+=(active?" L ":" M ")+X(x).toFixed(2)+" "+Y(y).toFixed(2);
      active=true;
    }
    svg+='<path class="graph-curve" d="'+path+'"/>';
  }
  quadraticState.forEach((point,index)=>{
    svg+='<circle cx="'+X(point.x)+'" cy="'+Y(point.y)+'" r="6" fill="#65d5e8" stroke="#0d1628" stroke-width="2"/>';
    svg+='<text class="graph-label" x="'+(X(point.x)+9)+'" y="'+(Y(point.y)-9)+'">'+(index+1)+'</text>';
  });
  svg+='<text class="graph-label" x="'+(L+pw-4)+'" y="'+(H-2)+'" text-anchor="end">x</text><text class="graph-label" x="'+(L+7)+'" y="'+(T+10)+'">y</text></svg>';
  root.innerHTML=svg;
  const chart=document.getElementById("quadratic-picker-svg");
  chart.addEventListener("click",event=>{
    const rect=chart.getBoundingClientRect();
    const px=(event.clientX-rect.left)/rect.width*W,py=(event.clientY-rect.top)/rect.height*H;
    if(px<L||px>L+pw||py<T||py>T+ph)return;
    const x=Math.max(-5,Math.min(5,Math.round((px-L)/pw*10-5)));
    const y=Math.max(-5,Math.min(5,Math.round(5-(py-T)/ph*10)));
    if(quadraticState.length===3)quadraticState.length=0;
    quadraticState.push({x,y});
    const index=quadraticState.length;
    document.getElementById("quad-x"+index).value=String(x);
    document.getElementById("quad-y"+index).value=String(y);
    renderQuadraticPicker(null);
    if(quadraticState.length===3)solveQuadraticFromInputs();
  });
}
function solveQuadraticFromInputs(){
  const error=document.getElementById("quadratic-error");
  const result=document.getElementById("quadratic-result");
  error.textContent="";
  result.textContent="";
  const rawIds=["quad-x1","quad-y1","quad-x2","quad-y2","quad-x3","quad-y3"];
  const values=rawIds.map(id=>document.getElementById(id).value.trim());
  if(values.some(value=>value==="")){
    error.textContent="مختصات هر سه نقطه را وارد کن.";
    return;
  }
  const numbers=values.map(Number);
  if(!numbers.every(Number.isFinite)){
    error.textContent="مختصات باید عدد معتبر باشند.";
    return;
  }
  const points=[
    {x:numbers[0],y:numbers[1]},
    {x:numbers[2],y:numbers[3]},
    {x:numbers[4],y:numbers[5]}
  ];
  try{
    const model=calculateQuadraticModel(points);
    const equation=document.createElement("div");
    equation.className="lab-equation";
    equation.textContent=formatQuadraticEquation(model.a,model.b,model.c);
    result.appendChild(equation);
    const grid=document.createElement("div");
    grid.className="quadratic-result-grid";
    [
      "a = "+formatScalar(model.a),
      "b = "+formatScalar(model.b),
      "c = "+formatScalar(model.c),
      "Δ = b² − 4ac = "+formatScalar(model.delta)
    ].forEach(label=>{
      const item=document.createElement("div");
      item.className="quadratic-result-item";
      item.textContent=label;
      grid.appendChild(item);
    });
    result.appendChild(grid);
    const roots=document.createElement("div");
    roots.className="quadratic-roots";
    if(model.delta>1e-9){
      roots.textContent="دو ریشه حقیقی: x₁ = "+formatScalar(model.roots[0])+" ، x₂ = "+formatScalar(model.roots[1]);
    }else if(Math.abs(model.delta)<=1e-9){
      roots.textContent="یک ریشه مضاعف: x = "+formatScalar(model.roots[0]);
    }else{
      roots.textContent="دلتا منفی است؛ تابع ریشه حقیقی ندارد.";
    }
    result.appendChild(roots);
    quadraticState.splice(0,quadraticState.length,...model.points);
    renderQuadraticPicker(model);
  }catch(errorValue){
    error.textContent=errorValue instanceof Error?errorValue.message:"محاسبه تابع درجه دوم ناموفق بود.";
  }
}

function collectPiecewiseIntervals(){
  const pieces=[];
  for(let index=1;index<=3;index++){
    const enabled=index!==3||document.getElementById("piece-3-enabled").checked;
    if(!enabled)continue;
    const expression=normalizeMathExpression(document.getElementById("piece-"+index+"-expression").value);
    const startText=document.getElementById("piece-"+index+"-start").value.trim();
    const endText=document.getElementById("piece-"+index+"-end").value.trim();
    if(!expression||!startText||!endText)throw new Error("فرمول و دو سر هر بازه را کامل وارد کن.");
    const start=Number(startText),end=Number(endText);
    if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end)throw new Error("ابتدا و انتهای هر بازه باید عددی و ابتدا کوچک‌تر از انتها باشد.");
    if(start< -100||end>100)throw new Error("محدوده x باید بین ۱۰۰- و ۱۰۰ باشد.");
    pieces.push({
      expression,
      fn:parseMathExpression(expression),
      start,
      end,
      startClosed:document.getElementById("piece-"+index+"-start-closed").checked,
      endClosed:document.getElementById("piece-"+index+"-end-closed").checked
    });
  }
  return validatePiecewiseIntervals(pieces);
}
function validatePiecewiseIntervals(pieces){
  if(!Array.isArray(pieces)||pieces.length<2||pieces.length>3)throw new Error("تابع باید دست‌کم دو و حداکثر سه ضابطه داشته باشد.");
  const sorted=pieces.slice().sort((a,b)=>a.start-b.start);
  for(let i=0;i<sorted.length;i++){
    const piece=sorted[i];
    if(!Number.isFinite(piece.start)||!Number.isFinite(piece.end)||piece.start>=piece.end)throw new Error("بازه نامعتبر است.");
    if(i>0){
      const previous=sorted[i-1];
      if(previous.end>piece.start+1e-9)throw new Error("بازه‌ها روی هم افتاده‌اند؛ ابتدا و انتهای بازه‌ها را اصلاح کن.");
      if(Math.abs(previous.end-piece.start)<1e-9&&previous.endClosed&&piece.startClosed)throw new Error("دو ضابطه در یک نقطه مشترک بسته‌اند؛ یکی از دو سر مشترک را باز کن.");
    }
  }
  return sorted;
}
function buildPiecewiseGraph(pieces){
  const W=560,H=340,L=52,R=18,T=18,B=38,pw=W-L-R,ph=H-T-B;
  const minX=Math.min(...pieces.map(piece=>piece.start));
  const maxX=Math.max(...pieces.map(piece=>piece.end));
  const spanX=maxX-minX;
  if(!Number.isFinite(spanX)||spanX<=0)throw new Error("محدوده رسم معتبر نیست.");
  const X=x=>L+(x-minX)/spanX*pw;
  const values=[];
  pieces.forEach(piece=>{
    const startValue=piece.fn(piece.start),endValue=piece.fn(piece.end);
    if(!Number.isFinite(startValue)||!Number.isFinite(endValue))throw new Error("مقدار تابع در دو سر هر بازه باید قابل محاسبه باشد.");
    values.push(startValue,endValue);
    for(let i=0;i<=180;i++){
      const x=piece.start+(piece.end-piece.start)*i/180;
      const y=piece.fn(x);
      if(Number.isFinite(y)&&Math.abs(y)<100000000)values.push(y);
    }
  });
  const minY=Math.min(0,...values),maxY=Math.max(0,...values);
  if(!Number.isFinite(maxY-minY)||(maxY-minY)>100000000)throw new Error("محدوده خروجی برای رسم بیش از حد بزرگ است.");
  const pad=(maxY-minY)||1;
  const lowY=minY-pad*.1,highY=maxY+pad*.1;
  const Y=y=>T+(highY-y)/(highY-lowY)*ph;
  let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="نمودار تابع چندضابطه‌ای با سرهای باز و بسته">';
  for(let i=0;i<=6;i++){
    const x=minX+spanX*i/6,y=lowY+(highY-lowY)*i/6;
    svg+='<line class="graph-grid" x1="'+X(x)+'" y1="'+T+'" x2="'+X(x)+'" y2="'+(T+ph)+'"/>';
    svg+='<line class="graph-grid" x1="'+L+'" y1="'+Y(y)+'" x2="'+(L+pw)+'" y2="'+Y(y)+'"/>';
    svg+='<text class="graph-label" x="'+X(x)+'" y="'+(H-12)+'" text-anchor="middle">'+axisNumber(x)+'</text>';
    svg+='<text class="graph-label" x="'+(L-8)+'" y="'+(Y(y)+3)+'" text-anchor="end">'+axisNumber(y)+'</text>';
  }
  if(minX<=0&&maxX>=0)svg+='<line class="graph-axis" x1="'+X(0)+'" y1="'+T+'" x2="'+X(0)+'" y2="'+(T+ph)+'"/>';
  if(lowY<=0&&highY>=0)svg+='<line class="graph-axis" x1="'+L+'" y1="'+Y(0)+'" x2="'+(L+pw)+'" y2="'+Y(0)+'"/>';
  pieces.forEach(piece=>{
    let path="",active=false;
    for(let i=0;i<=180;i++){
      const x=piece.start+(piece.end-piece.start)*i/180;
      const y=piece.fn(x);
      if(!Number.isFinite(y)||Math.abs(y)>100000000){active=false;continue;}
      path+=(active?" L ":" M ")+X(x).toFixed(2)+" "+Y(y).toFixed(2);
      active=true;
    }
    svg+='<path class="graph-curve" d="'+path+'"/>';
    const startClass=piece.startClosed?"endpoint-closed":"endpoint-open";
    const endClass=piece.endClosed?"endpoint-closed":"endpoint-open";
    svg+='<circle class="'+startClass+'" cx="'+X(piece.start)+'" cy="'+Y(piece.fn(piece.start))+'" r="5.5"/>';
    svg+='<circle class="'+endClass+'" cx="'+X(piece.end)+'" cy="'+Y(piece.fn(piece.end))+'" r="5.5"/>';
  });
  svg+='<text class="graph-label" x="'+(L+pw-4)+'" y="'+(H-2)+'" text-anchor="end">x</text>';
  svg+='<text class="graph-label" x="'+(L+7)+'" y="'+(T+10)+'">y</text></svg>';
  return svg;
}
function drawPiecewiseFunction(){
  const error=document.getElementById("piecewise-error");
  error.textContent="";
  try{
    const pieces=collectPiecewiseIntervals();
    const svg=buildPiecewiseGraph(pieces);
    document.getElementById("piecewise-user-graph").innerHTML=svg;
  }catch(errorValue){
    document.getElementById("piecewise-user-graph").textContent="";
    error.textContent=errorValue instanceof Error?errorValue.message:"خطا در رسم نمودار.";
  }
}


const drawFunctionButton=document.getElementById("draw-function");
if(drawFunctionButton){
  drawFunctionButton.addEventListener("click",drawEnteredFunction);
  document.getElementById("function-expression").addEventListener("keydown",event=>{
    if(event.key==="Enter")drawEnteredFunction();
  });
  drawEnteredFunction();
}
if(document.getElementById("line-picker")){
  document.getElementById("solve-line").addEventListener("click",solveLineFromInputs);
  document.getElementById("reset-line").addEventListener("click",()=>{
    lineState.length=0;
    ["line-x1","line-y1","line-x2","line-y2"].forEach(id=>document.getElementById(id).value="");
    document.getElementById("line-result").textContent="دو نقطه روی شبکه انتخاب کن یا مختصاتشان را وارد کن.";
    renderLinePicker();
  });
  renderLinePicker();
  solveLineFromInputs();
}
if(document.getElementById("quadratic-picker")){
  document.getElementById("solve-quadratic").addEventListener("click",solveQuadraticFromInputs);
  document.getElementById("reset-quadratic").addEventListener("click",()=>{
    quadraticState.length=0;
    ["quad-x1","quad-y1","quad-x2","quad-y2","quad-x3","quad-y3"].forEach(id=>document.getElementById(id).value="");
    document.getElementById("quadratic-result").textContent="";
    document.getElementById("quadratic-error").textContent="";
    renderQuadraticPicker(null);
  });
  renderQuadraticPicker(null);
  solveQuadraticFromInputs();
}
if(document.getElementById("piecewise-user-graph")){
  document.getElementById("piece-3-enabled").addEventListener("change",event=>{
    ["expression","start","end","start-closed","end-closed"].forEach(name=>{
      const input=document.getElementById("piece-3-"+name);
      input.disabled=!event.target.checked;
    });
  });
  document.getElementById("draw-piecewise").addEventListener("click",drawPiecewiseFunction);
  drawPiecewiseFunction();
}
