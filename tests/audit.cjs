"use strict";

// Snapshot contract. Run with node tests/audit.cjs. No build, network or character data required.
const assert = require("node:assert/strict");
const {
  byName, auditRows, confidence, arcanaConsensus, consensusUsage, compareSlot,
  referenceSlot, referenceSlots, arcanaTypes, poolFor
} = require("../web/engine/consensus.js");
const read = name => require("../reference/" + name + ".json");
const payload = {
  review: read("usage-v1.3"), research: read("sources"), cards: read("cards-v1.3"),
  pools: read("pools-v1.3"), equipment: read("equipment")
};
const {review, research, cards, pools, equipment} = payload;
const original = JSON.stringify(payload);
const names = Object.keys(review);
const catalog = Object.values(read("card-items"));
assert.equal(catalog.length,112);
for (const [i,type] of Object.values(arcanaTypes).entries()) {
  const items=catalog.filter(card=>card.name.startsWith(type+" "));
  assert.equal(items.length,type==="Scales"?12:20);
  for (const item of items) assert.equal(item.initialSlots,["Common","Rare","Epic","Unique"].indexOf(item.grade)+1);
  for (const c of names) {
    assert.equal(cards[type][c].length,[22,6,6,5,5,22][i]);
    for (const row of review[c].globalGuide.arcana[type]["Most-used cards"])
      assert.ok(items.some(item=>byName(item.name)===byName(row.name)),c+" "+row.name);
  }
}
const normalized = a => a.map(byName).sort();
const find = (a,k) => a.find(r => byName(r.name) === byName(k));
const checkScore = (x,y,msg) => assert.ok(Math.abs(x-y) < 1e-8, msg + " " + x + " vs " + y);
const total = obj => Object.values(obj).reduce((a,b) => a + b, 0);
const usage = (name, usage) => ({name, usage});
const score = (r,regions=3) => {
  const kr = [r.kisk,r.index].filter(Boolean);
  const ranked = kr.length ? kr.reduce((n,v) => n + v.usage, 0) / kr.length : 0;
  return ((r.global?.usage ?? 0) + (r.korea?.usage ?? 0) + ranked) / regions;
};
const verifyConfidence = r => {
  assert.ok(["High","Moderate","Low"].includes(r.confidence.level));
  assert.equal(r.confidence.reasons.length === 0,r.confidence.level === "High");
  assert.ok(r.confidence.description.trim());
};
assert.equal(names.length,9);
assert.equal(review.Sorcerer.indexMeta.slots.Boots.Skills["Robe of Cold"],8);
assert.equal(review.Brawler.indexMeta.slots.SubHand.Options.HP,0);
assert.deepEqual(Object.keys(research.classes).sort(), [...names].sort());
assert.equal(referenceSlots.length,13);
assert.equal(Object.keys(arcanaTypes).length,6);
assert.equal(byName("  Restoration "),byName("Regeneration"));
assert.equal(byName("Status Effect Accuracy"),byName("status effect chance"));
assert.equal(byName("Earth’s  Grace"),byName("Earth's Grace"));
for (const s of ["Earring","Ring","Bracelet"]) {
  for (const n of [1,2]) assert.equal(referenceSlot({slot:s+n}),s);
}
// A repeated observation within one site must not be added, and observed 0% is present.
const once = consensusUsage([usage("Restoration",30),usage("Regeneration",40)],
  [usage("Regeneration",20)],[{effect:"Restoration",usage:0}],[usage("Regeneration",60)]);
assert.equal(once.length,1);
assert.equal(once[0].usage,30);
assert.equal(consensusUsage([],[],[{effect:"A",usage:60}])[0].usage,20);
assert.equal(consensusUsage([],[],[],[usage("A",60)])[0].usage,20);
const clear = {globalGuide:{sampleSize:100,sampleStart:"2026-12-17"},buildGuide:{sampleSize:60}};
const paired = {global:{usage:55},korea:{usage:55},kisk:{usage:55},usage:55};
assert.equal(confidence(paired,clear).level,"High");
assert.equal(confidence({...paired,usage:30},clear).level,"Moderate");
assert.equal(confidence({...paired,korea:{usage:15}},clear).level,"Low");
assert.equal(confidence({...paired,global:null},clear).level,"Low");
assert.equal(confidence(paired,clear,{boundary:true}).level,"Low");
assert.equal(confidence(paired,clear,{unsupported:true}).level,"Low");
assert.equal(confidence(paired,review.Brawler).level,"Low");
assert.equal(confidence(paired,review.Gladiator).level,"Moderate");

let stats = 0, regional = 0, globalOnly = 0, manual = 0, pairs = 0, alternate = 0;
for (const s of referenceSlots) {
  const table = pools.slots[s];
  const global = normalized(Object.keys(table.statWeights));
  const kr = normalized(Object.keys(table.krStatWeights));
  assert.deepEqual(normalized(table.krOnly),kr.filter(k => !global.includes(k)),s);
  assert.deepEqual(normalized(table.globalOnly),global.filter(k => !kr.includes(k)),s);
  assert.equal(total(table.statWeights),100000);
  assert.equal(total(table.krStatWeights),s==="Bracelet" ? 100000 : 80000);
  stats += global.length;
  regional += table.krOnly.length;
  globalOnly += table.globalOnly.length;
  for (const c of names) {
    const rows = auditRows(payload,c,s);
    const what = c + "/" + s;
    const map = new Map(rows.map(r => [byName(r.name),r]));
    assert.equal(map.size,rows.length,what+" duplicate");
    for (const k of global) assert.equal(map.get(k)?.status,"In Global pool",what+"/"+k);
    for (const k of normalized(table.krOnly)) {
      assert.equal(map.get(k)?.status,"Korean table only",what+"/"+k);
      assert.ok(!poolFor(equipment,c,s).has(k),what+"/"+k);
    }
    for (const k of pools.skills[table.skillGroup]?.[c] || []) {
      const r = map.get(byName(k));
      assert.equal(r?.kind,"Skill",what+"/"+k);
      if (c==="Brawler") {
        assert.equal(r.status,"Skill weights unverified",what+"/"+k);
        manual++;
      } else assert.equal(r.status,"In Global pool",what+"/"+k);
    }
    for (const r of rows) {
      verifyConfidence(r);
      if (r.usage == null) continue;
      checkScore(r.usage,score(r),what+"/"+r.name);
      if (r.kisk || r.index) assert.equal(r.alternate,null,what+" double counts ranked data");
      if (r.alternate != null) {
        const f = r.records.find(o => o.scope==="slot" && o.source==="cielui") ||
          r.records.find(o => o.scope==="slot" && o.source==="gamers" && !o.estimated);
        assert.ok(f,what+" unsupported fallback");
        checkScore(r.alternate,r.usage+f.usage/3,what);
        alternate++;
      }
    }
  }
}
assert.deepEqual([stats,regional,globalOnly,manual],[255,14,18,126]);
assert.ok(alternate>0);
const boots = find(auditRows(payload,"Cleric","Boots"),"Radiant Benediction");
assert.equal(boots.usage,34);
assert.equal(boots.alternate,41);
assert.equal(boots.confidence.level,"Low");
const missing = find(auditRows(payload,"Brawler","Bracelet"),"MP");
assert.equal(missing.global.usage,95);
assert.equal(missing.status,"Outside template");
assert.equal(missing.confidence.level,"Low");
for (const k of ["Critical Hit","Might"]) {
  const r = find(auditRows(payload,"Templar","Earring"),k);
  assert.ok(r.confidence.reasons.includes("Close ranking cutoff"));
}
// An estimate, another slot or an all-gear performance measure cannot fill this ranked gap.
const insufficient = [
  {source:"gamers",slot:"Boots",scope:"slot",estimated:true},
  {source:"cielui",slot:"Gloves",scope:"slot"},
  {source:"flex",slot:"Any",scope:"any-piece"},
  {source:"shugo",slot:"Boots",scope:"slot-mixed"}
].map(r=>({...r,name:boots.name,usage:100}));
const control = {...payload,research:{classes:{Cleric:{observations:insufficient}}}};
const unchanged = find(auditRows(control,"Cleric","Boots"),boots.name);
assert.equal(unchanged.alternate,null);
assert.equal(unchanged.usage,boots.usage);
for (const s of ["Brooch","Seal"]) {
  const rows = auditRows(payload,"Cleric",s);
  assert.ok(rows.length && rows.every(r => r.status==="Unmodeled slot" && r.confidence.level==="Low"),s);
}

// A lower-scoring ideal stays protected, as does a non-ideal at exactly 30%.
const fixture = values => ({globalGuide:{soul:{Gloves:{Options:values}}}});
const lines = Object.keys(pools.slots.Gloves.statWeights).slice(0,8);
const picks = scores => compareSlot({
  equipment, guides:review,
  season2:{Cleric:fixture(scores.map((v,i) => usage(lines[i],v)))}
},"Cleric","Gloves").next;
const low = picks([100,98,97,96,95,60,59]);
assert.ok(low.keep.has(byName(lines[5])) && !low.keep.has(byName(lines[6])));
const edge = picks([100,98,97,96,95,94,90,89]);
assert.ok(edge.keep.has(byName(lines[6])) && !edge.keep.has(byName(lines[7])));

for (const c of names) {
  const d = review[c];
  const all = [...pools.skills.Active_EnchantEffect[c], ...pools.skills.Passive_EnchantEffect[c]];
  assert.deepEqual(normalized(cards.Chalice[c]),normalized(all));
  assert.deepEqual(normalized(cards.Scales[c]),normalized(all));
  assert.deepEqual(normalized([...cards.Parchment[c],...cards.Compass[c]]),
    normalized(pools.skills.Active_EnchantEffect[c]));
  assert.deepEqual(normalized([...cards.Bell[c],...cards.Mirror[c]]),
    normalized(pools.skills.Passive_EnchantEffect[c]));
  for (const [slot,type] of Object.entries(arcanaTypes)) {
    const allowed = normalized(cards[type][c]);
    assert.equal(allowed.length,[22,6,6,5,5,22][Number(slot.slice(6))-1]);
    assert.equal(new Set(allowed).size,allowed.length);
    for (const group of ["Most-used cards","Most-used attached skills"]) {
      const result = arcanaConsensus(d,slot,group);
      const skills = group==="Most-used attached skills";
      assert.ok(result.length && result[0].global,c+"/"+type);
      assert.equal(new Set(normalized(result.map(r=>r.name))).size,result.length);
      for (const r of result) {
        verifyConfidence(r);
        if (skills) assert.ok(allowed.includes(byName(r.name)),c+"/"+type+"/"+r.name);
        if (!skills || slot==="Arcana6") {
          assert.equal(r.regions,2);
          assert.ok(!r.kisk && !r.index);
        }
        checkScore(r.usage,score(r,r.regions),c+"/"+type+"/"+r.name);
      }
      for (const g of [d.globalGuide,d.buildGuide]) {
        for (const r of g.arcana[type][group]) {
          assert.ok(r.used>=0 && r.used<=g.sampleSize);
          assert.ok(Math.abs(r.used*100/g.sampleSize-r.usage)<0.56);
          if (skills) assert.match(r.detail,/^Lv\.[1-4]$/);
        }
      }
    }
    pairs++;
  }
  assert.ok(arcanaConsensus(d,"Arcana6","Set combinations").every(r=>r.regions===2));
  assert.deepEqual(arcanaConsensus(d,"Arcana7"),[]);
}
assert.equal(pairs,54);
const scales = find(arcanaConsensus(review.Cleric,"Arcana6"),"Scales of Punishment");
assert.equal(scales.usage,61); // (39% Global + 83% KR/TW) / 2
assert.equal(JSON.stringify(payload)===original,true,"Review data mutated");
console.log("PASS 9 classes, 117 equipment comparisons, 54 Arcana slots,",manual,
  "manual Brawler lines,",alternate,"separate ranked alternatives.");
