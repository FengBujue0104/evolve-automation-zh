const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const root=path.resolve(__dirname,'..');
const s=fs.readFileSync(root+'/evolve_automation_zh.user.js','utf8');
const soul=fs.readFileSync(root+'/soul-gem-kit.user.js','utf8');
const c={module:{exports:{}}};
vm.createContext(c);vm.runInContext(soul.slice(0,soul.indexOf('})(typeof globalThis')>-1?soul.indexOf('\n(function () {',soul.indexOf('})(typeof globalThis')):soul.length),c);
const reserve=c.module.exports.effectiveHomeReserve;
for (const [manual,on,elysium,scale,want] of [[0,true,3,220,220],[40,true,4,220,220],[280,true,4,220,280],[25,true,5,220,25],[25,false,3,220,25],[0,true,3,880,880],[50,true,undefined,220,50]])assert.equal(reserve(manual,on,elysium,scale),want);
const limited=c.module.exports.planPatrol({workers:100,max:200,reservedCrew:10,wall:100,threat:0,armyRating:n=>n},{homeReserve:220});
assert.equal(limited.homeReserve,220);assert.equal(limited.garrison,0);assert.equal(limited.patrols,0);
const chunk=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
const ctx={settings:{pillarDynamicVault:true,prestigeType:'ascension',prestigeAscensionPillar:true,prestigePillarFiveMode:true},buildings:{RuinsVault:{count:1,isUnlocked:()=>true,cost:{Orichalcum:30e6,Adamantite:12.5e6},isAffordable:()=>true}},resources:{Orichalcum:{currentQuantity:29.5e6,maxQuantity:35e6,rateOfChange:1000,isUnlocked:()=>true},Adamantite:{maxQuantity:15e6}},game:{global:{pillars:{goblin:3},race:{species:'goblin'}}}};
vm.createContext(ctx);vm.runInContext(chunk('    function pillarVaultStatus()','    function pillarAutomationDiagnostics()'),ctx);
assert.equal(ctx.pillarVaultStatus().threshold,29.5e6);assert.equal(ctx.pillarVaultReady(),true);ctx.buildings.RuinsVault.cost.Orichalcum=27e6;ctx.resources.Orichalcum.currentQuantity=26.55e6;assert.equal(ctx.pillarVaultReady(),true);ctx.buildings.RuinsVault.cost.Orichalcum=32e6;assert.equal(ctx.pillarVaultReady(),false);ctx.game.global.pillars.goblin=5;assert.equal(ctx.pillarVaultReady(),false);
const q={game:{global:{race:{species:'goblin',ascended:true,no_plasmid:1,no_crispr:1,no_trade:1,no_craft:1},pillars:{goblin:5}}},settings:{autoEvolution:true,evolutionQueueEnabled:false,userEvolutionTarget:'kobold'},races:{kobold:{getHabitability:()=>1}},haveTech:()=>true,getVueById:()=>({display:true})};
vm.createContext(q);vm.runInContext(chunk('    function canFastPillarMAD()','    function isPillarFinished()'),q);
assert.equal(q.canFastPillarMAD(),true);q.game.global.race.joyless=1;assert.equal(q.canFastPillarMAD(),false);delete q.game.global.race.joyless;q.game.global.race.orbit_decayed=1;assert.equal(q.canFastPillarMAD(),false);delete q.game.global.race.orbit_decayed;q.settings.challenge_truepath=true;assert.equal(q.canFastPillarMAD(),false);q.settings.challenge_truepath=false;q.game.global.pillars.goblin=4;assert.equal(q.canFastPillarMAD(),false);
for(const [name,count] of [['recommended-settings.txt',51],['pillar-five-settings.txt',102],['apotheosis-settings.txt',112]]){const a=JSON.parse(fs.readFileSync(root+'/settings/'+name));assert.equal(a.triggers.length,count);assert.equal(new Set(a.triggers.map(t=>t.seq)).size,count);assert.equal(a.prestigePillarFiveFastMAD,false);assert.equal(a.prestigePillarFiveAutoRoster,false);if(name!=='recommended-settings.txt'){assert.equal(a.autoPrestige,false);assert.equal(a.autoEvolution,false)}}
console.log('PASS dynamic reserve, vault cost, fast-MAD safety, 3 config profiles')
