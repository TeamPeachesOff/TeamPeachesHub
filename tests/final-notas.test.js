const test=require("node:test"),assert=require("node:assert"),fs=require("fs"),path=require("path"),vm=require("vm");
const ctx={window:{}};ctx.TPFinal=ctx.window.TPFinal={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../modulos/competencia/final/notas.js"),"utf8"),ctx);
const {leerNota,calcular}=ctx.window.TPFinal.notas,ids=["a","b"];
const act=(filas,registrada=true)=>({registrada,jueces:filas.map(([a,b],i)=>({n:i+1,notas:{a,b}}))});

test("leerNota",()=>{
  for(const [s,v] of [["1",1],["10",10],["7,5",7.5],["7.5",7.5]])assert.strictEqual(leerNota(s),v);
  for(const s of ["","0","0,9","10.1","11","7,55","-3","abc","1e1"])assert.strictEqual(leerNota(s),null,s);
});
test("ponderación 70/30 con distinta cantidad de jueces",()=>{
  const r=calcular({canto:act([["8","6"],["9","7"]]),doblaje:act([["5","10"]])},ids);
  assert.ok(Math.abs(r.total[0]-7.45)<1e-9);assert.ok(Math.abs(r.total[1]-7.55)<1e-9);
  assert.strictEqual(r.ganador,"b");
});
test("sin registrar o incompleto no hay ganador",()=>{
  assert.strictEqual(calcular({canto:act([["8","6"]],false),doblaje:act([["5","4"]])},ids).ganador,null);
  assert.strictEqual(calcular({canto:act([["8",""]]),doblaje:act([["5","4"]])},ids).ganador,null);
  assert.strictEqual(calcular({canto:act([]),doblaje:act([["5","4"]])},ids).ganador,null);
});
test("empate y desempate manual",()=>{
  const e={canto:act([["8","8"]]),doblaje:act([["6","6"]])};
  assert.strictEqual(calcular(e,ids).empate,true);assert.strictEqual(calcular(e,ids).ganador,null);
  e.desempate="b";assert.strictEqual(calcular(e,ids).ganador,"b");
});
