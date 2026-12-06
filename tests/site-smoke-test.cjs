"use strict";

const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

class FakeClassList {
  constructor(owner) { this.owner = owner; this.values = new Set(); }
  add(name) { this.values.add(name); }
  remove(name) { this.values.delete(name); }
  contains(name) { return this.values.has(name); }
  toggle(name, force) {
    const shouldAdd = force === undefined ? !this.values.has(name) : Boolean(force);
    if (shouldAdd) this.values.add(name); else this.values.delete(name);
    return shouldAdd;
  }
  fromString(value) {
    this.values = new Set(String(value || "").split(/\s+/).filter(Boolean));
  }
}
class FakeElement {
  constructor(doc, tagName = "div", attrs = {}) {
    this.doc = doc;
    this.tagName = tagName.toUpperCase();
    this.attributes = {...attrs};
    this.id = attrs.id || "";
    this.dataset = {};
    if (attrs["data-quiz-group"]) this.dataset.quizGroup = attrs["data-quiz-group"];
    this.listeners = {};
    this.children = [];
    this.classList = new FakeClassList(this);
    this.className = attrs.class || "";
    this.value = attrs.value ?? "";
    this.type = attrs.type || "";
    this.checked = Object.prototype.hasOwnProperty.call(attrs, "checked");
    this.disabled = Object.prototype.hasOwnProperty.call(attrs, "disabled");
    this._text = "";
    this._html = "";
  }
  set className(value) { this._className = String(value); this.classList.fromString(value); }
  get className() { return this._className || ""; }
  set textContent(value) { this._text = String(value ?? ""); this.children = []; this._html = ""; }
  get textContent() { return this._text + this.children.map(child => child.textContent).join(""); }
  set innerHTML(value) {
    this._html = String(value ?? "");
    this._text = "";
    this.children = [];
    this.doc.registerMarkupIds(this._html);
  }
  get innerHTML() { return this._html; }
  addEventListener(type, callback) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(callback);
  }
  dispatch(type, event = {}) {
    for (const callback of this.listeners[type] || []) {
      callback({target:this, key:"", ...event});
    }
  }
  appendChild(child) { this.children.push(child); return child; }
  append(...children) { children.forEach(child => this.appendChild(child)); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  querySelectorAll(selector) {
    const result = [];
    const matches = el => selector.startsWith(".")
      ? el.classList.contains(selector.slice(1))
      : selector.startsWith("#") ? el.id === selector.slice(1) : false;
    const visit = el => {
      for (const child of el.children) {
        if (matches(child)) result.push(child);
        visit(child);
      }
    };
    visit(this);
    return result;
  }
  getBoundingClientRect() { return {left:0,top:0,width:520,height:360}; }
}
class FakeDocument {
  constructor(html) {
    this.elements = new Map();
    this.quizAreas = [];
    this.printButtons = [];
    const tagPattern = /<([A-Za-z][\w-]*)\b([^>]*)>/g;
    let match;
    while ((match = tagPattern.exec(html))) {
      const attrs = {};
      for (const attr of ["id","class","type","value","data-quiz-group"]) {
        const value = match[2].match(new RegExp("\\b"+attr+"=\"([^\"]*)\""));
        if (value) attrs[attr] = value[1];
      }
      if (/\bchecked(?:\s|>|$)/.test(match[2])) attrs.checked = "";
      if (/\bdisabled(?:\s|>|$)/.test(match[2])) attrs.disabled = "";
      if (attrs.id && !this.elements.has(attrs.id)) {
        const el = new FakeElement(this, match[1], attrs);
        this.elements.set(attrs.id, el);
      }
      if (attrs["data-quiz-group"]) {
        const el = new FakeElement(this, match[1], attrs);
        this.quizAreas.push(el);
      }
      if (match[2].includes("data-print")) {
        this.printButtons.push(new FakeElement(this, match[1], attrs));
      }
    }
  }
  getElementById(id) { return this.elements.get(id) || null; }
  createElement(tagName) { return new FakeElement(this, tagName); }
  querySelectorAll(selector) {
    if (selector === ".quiz-area") return this.quizAreas;
    if (selector === "[data-print]") return this.printButtons;
    return [];
  }
  registerMarkupIds(markup) {
    const pattern = /<([A-Za-z][\w-]*)\b[^>]*\bid="([^"]+)"[^>]*>/g;
    let match;
    while ((match = pattern.exec(markup))) {
      this.elements.set(match[2], new FakeElement(this, match[1], {id:match[2]}));
    }
  }
}
function loadScript(context, path) {
  vm.runInContext(fs.readFileSync(path, "utf8"), context, {filename:path});
}
function makeContext(html) {
  const document = new FakeDocument(html);
  let printCalls = 0;
  const context = vm.createContext({
    document,
    window: {print:() => { printCalls++; }},
    console,
    Intl, Math, Number, String, Array, Object, Set, Map, Error, JSON
  });
  return {context,document,getPrintCalls:() => printCalls};
}
function clickPoint(svg, x, y) {
  const plotLeft = 78, plotTop = 26, plotWidth = 538, plotHeight = 336;
  const svgX = plotLeft + ((x + 5) / 10) * plotWidth;
  const svgY = plotTop + ((5 - y) / 10) * plotHeight;
  svg.dispatch("click", {
    clientX:svgX / 640 * 520,
    clientY:svgY / 420 * 360
  });
}

const pageFiles = [
  "index.html","review.html","piecewise.html","trig.html","exponential.html",
  "tools.html","function-graph.html","line-equation.html","quadratic.html",
  "piecewise-graph.html"
];
for (const file of pageFiles) {
  const html = fs.readFileSync(file, "utf8");
  assert.doesNotMatch(html,/منبع|source-note|page-footer/,file+" has no source or repeated footer");
  const {context,document} = makeContext(html);
  loadScript(context, "assets/site.js");
  if (html.includes('src="assets/graph.js"')) loadScript(context, "assets/graph.js");
  if (html.includes('src="assets/lesson.js"')) loadScript(context, "assets/lesson.js");
  if (html.includes('src="assets/tools.js"')) loadScript(context, "assets/tools.js");
  assert.match(html, /<title>[^<]+<\/title>/, file + " has a page title");
  if (html.includes('src="assets/lesson.js"')) {
    const area = document.querySelectorAll(".quiz-area")[0];
    assert.ok(area, file + " has a quiz area");
    assert.equal(area.children[0]?.children[0]?.children.length, 3, file + " renders 3 quiz cards");
  }
}

{
  const html = fs.readFileSync("function-graph.html","utf8");
  const {context,document} = makeContext(html);
  loadScript(context,"assets/graph.js");
  loadScript(context,"assets/tools.js");
  assert.match(document.getElementById("function-graph").innerHTML,/graph-curve/);
  assert.match(document.getElementById("function-graph").innerHTML,/chart-tick-label/);
  document.getElementById("function-expression").value = "x+2";
  document.getElementById("draw-function").dispatch("click");
  assert.match(document.getElementById("function-graph").innerHTML,/graph-curve/);
  assert.equal(document.getElementById("function-error").textContent,"");
}
{
  const html = fs.readFileSync("line-equation.html","utf8");
  const {context,document} = makeContext(html);
  loadScript(context,"assets/graph.js");
  loadScript(context,"assets/tools.js");
  assert.match(document.getElementById("line-result").textContent,/y = x \+ 1/);
  clickPoint(document.getElementById("line-picker-svg"),-1,0);
  clickPoint(document.getElementById("line-picker-svg"),2,3);
  assert.match(document.getElementById("line-result").textContent,/y = x \+ 1/);
}
{
  const html = fs.readFileSync("quadratic.html","utf8");
  const {context,document} = makeContext(html);
  loadScript(context,"assets/graph.js");
  loadScript(context,"assets/tools.js");
  assert.match(document.getElementById("quadratic-result").textContent,/y = x²/);
  assert.match(document.getElementById("quadratic-result").textContent,/Δ = b² − 4ac = 0/);
  document.getElementById("quad-x1").value = "-1";
  document.getElementById("quad-y1").value = "0";
  document.getElementById("quad-x2").value = "0";
  document.getElementById("quad-y2").value = "-3";
  document.getElementById("quad-x3").value = "3";
  document.getElementById("quad-y3").value = "0";
  document.getElementById("solve-quadratic").dispatch("click");
  assert.match(document.getElementById("quadratic-result").textContent,/Δ = b² − 4ac = 16/);
  assert.match(document.getElementById("quadratic-result").textContent,/x₁ = -1 ، x₂ = 3/);
}
{
  const html = fs.readFileSync("piecewise-graph.html","utf8");
  const {context,document} = makeContext(html);
  loadScript(context,"assets/graph.js");
  loadScript(context,"assets/tools.js");
  assert.match(document.getElementById("piecewise-user-graph").innerHTML,/endpoint-open/);
  assert.match(document.getElementById("piecewise-user-graph").innerHTML,/endpoint-closed/);
  document.getElementById("piece-2-end-closed").checked = false;
  document.getElementById("piece-3-enabled").checked = true;
  document.getElementById("piece-3-enabled").dispatch("change",{target:{checked:true}});
  assert.equal(document.getElementById("piece-3-expression").disabled,false);
  document.getElementById("draw-piecewise").dispatch("click");
  assert.equal(document.getElementById("piecewise-error").textContent,"");
}
for (const [file,group,graphIds] of [
  ["review.html","review",["graph-constant","graph-linear"]],
  ["piecewise.html","piecewise",["graph-piecewise"]],
  ["trig.html","trig",["graph-trig"]],
  ["exponential.html","exponential",["graph-growth","graph-decay"]]
]) {
  const html=fs.readFileSync(file,"utf8");
  const {context,document}=makeContext(html);
  loadScript(context,"assets/graph.js");
  loadScript(context,"assets/lesson.js");
  for(const id of graphIds) {
    assert.match(document.getElementById(id).innerHTML,/graph-curve/,file+" draws "+id);
    assert.match(document.getElementById(id).innerHTML,/chart-tick-label/,file+" labels "+id);
  }
  const area=document.querySelectorAll(".quiz-area")[0];
  const cards=area.children[0].children[0].children;
  assert.equal(cards.length,3,file+" quiz renders");
  const first=cards[0],option=first.querySelectorAll(".option")[0];
  option.dispatch("click");
  first.querySelectorAll(".check-btn")[0].dispatch("click");
  assert.match(first.querySelectorAll(".feedback")[0].textContent,/درست است/,file+" quiz feedback works");
  if(file==="piecewise.html"){
    document.getElementById("usage").value="20";
    document.getElementById("usage").dispatch("input");
    assert.match(document.getElementById("usage-result").innerHTML,/۱٬۰۰۰/, "piecewise usage calculator");
  }
  if(file==="trig.html"){
    document.getElementById("angle").value=String(Math.PI/2);
    document.getElementById("angle").dispatch("input");
    assert.match(document.getElementById("height-result").innerHTML,/۲۰ متر/, "trigonometric slider");
  }
  if(file==="exponential.html"){
    document.getElementById("years-growth").value="3";
    document.getElementById("years-growth").dispatch("input");
    document.getElementById("years-decay").value="3";
    document.getElementById("years-decay").dispatch("input");
    assert.match(document.getElementById("growth-result").textContent,/۸۰/, "exponential growth slider");
    assert.match(document.getElementById("decay-result").textContent,/۱۰/, "exponential decay slider");
  }
}

{
  const html=fs.readFileSync("line-equation.html","utf8");
  const {context,document,getPrintCalls}=makeContext(html);
  loadScript(context,"assets/site.js");
  document.querySelectorAll("[data-print]")[0].dispatch("click");
  assert.equal(getPrintCalls(),1);
}

console.log("PASS: page initialization, responsive chart axes and labels, lesson graphs, quiz actions, function plotting, line equation, quadratic delta/roots, piecewise endpoints, third-rule toggle and print action.");
