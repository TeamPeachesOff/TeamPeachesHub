const assert=require('assert'),fs=require('fs');
const h=fs.readdirSync(__dirname+'/../app/js').map(f=>fs.readFileSync(__dirname+'/../app/js/'+f,'utf8')).join('\n');
const saca=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b,h.indexOf(a)));
const DB={bote:[],entregas:[{nombreUsuario:'wagnercito',idMiembro:'1'}],miembros:[
 {id:'1',nombre:'Wagner',usuarioSmule:'WagnerObando'},{id:'2',nombre:'Don Cazador',usuarioSmule:'Cazador_07'},
 {id:'3',nombre:'Cami',usuarioSmule:'CamiUwU888',apodos:'camila'},{id:'4',nombre:'Fell',usuarioInstagram:'https://instagram.com/fellfaby/'}]};
const f=new Function('DB',saca('function idsDeEntrega_','\n')+'\n'+saca('function apodosDe_','\n')+'\n'+saca('function normalizarTexto_','/* ---------- Detección de personas')+saca('function claveNombre_','function sinDueno_')+'return analizarNombres_;')
(DB);
const c=(t,ids)=>assert.deepStrictEqual(f(t).ids.sort(),ids,t);
c('WagnerObando Cazador_07',['1','2']); c('Don Cazador y Cami',['2','3']); c('@camiuwu888, fellfaby',['3','4']);
c('𝓦𝓪𝓰𝓷𝓮𝓻 ♡ camila',['1','3']); c('wagnercito',['1']); c('CamiUwU88',['3']); c('WagnerObando-Fell',['1','4']);
c('Camo',[]); c('desconocido123',[]);
console.log('asignar ok');
