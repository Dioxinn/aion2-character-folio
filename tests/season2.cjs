"use strict";

// Run after prepare.py or build.ps1 for either supported automatic baseline.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {byName, compareSlot, referenceSlots} = require("../web/engine/consensus.js");
const read = name => fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const generated = read("build/data.js").trim();
const prefix = "window.AION_CLASS_DATA = ";
assert.ok(generated.startsWith(prefix) && generated.endsWith(";"));
const payload = JSON.parse(generated.slice(prefix.length,-1));
const indexed = payload.baseline === "IndexPreview";
assert.ok(indexed || payload.baseline === "v1.1.0");
const original = JSON.parse(read("reference/aion2index-pve.json"));
const names = Object.keys(payload.season2);
assert.equal(names.length,9);
assert.deepEqual(payload.equipment,JSON.parse(read("reference/equipment.json")));
assert.deepEqual(payload.season2,JSON.parse(read("reference/season2.json")));
const before = JSON.stringify(payload);
let globalN = 0, regionalN = 0, kiskN = 0, traits = 0, noSample = 0;
let total = 0, changed = 0, swaps = 0, indexedSlots = 0;
const unprotected = [];
for (const name of names) {
  const legacy = JSON.parse(read("reference/classes/"+name+".json"));
  if (indexed && original.classes[name]) {
    legacy.indexMeta = {...original.classes[name],reviewed:original.reviewed};
  }
  assert.deepEqual(payload.guides[name],legacy,name+" automatic data changed");
  const {globalGuide,buildGuide,ideals,indexMeta} = payload.season2[name];
  globalN += globalGuide.sampleSize;
  regionalN += buildGuide.sampleSize;
  kiskN += ideals.sampleSize;
  assert.equal(ideals.sampleDate,"2026-12-17");
  assert.ok(globalGuide.arcana.Scales);
  for (const guide of [globalGuide,buildGuide]) {
    assert.equal(guide.updated,"2026-12-18");
    const rows = Object.values(guide.traits).flat();
    assert.equal(rows.length,60);
    for (const row of rows) {
      traits++;
      assert.ok(row.description.trim());
      if (row.usage === null) {
        assert.equal(guide,buildGuide);
        noSample++;
      } else {
        assert.ok(row.sample > 0 && row.used >= 0 && row.used <= row.sample);
        assert.ok(Math.abs(100*row.used/row.sample-row.usage) < 0.051);
      }
    }
  }
  assert.equal(compareSlot(payload,name,"Arcana6"),null);
  for (const slot of referenceSlots) {
    assert.ok(indexMeta.slots[slot]);
    indexedSlots++;
    const result = compareSlot(payload,name,slot);
    if (name === "Brawler") {
      assert.equal(result,null);
      continue;
    }
    const {active,next,incoming,outgoing,limit} = result;
    assert.equal(limit,slot==="Bracelet" ? 4 : 6);
    assert.equal(next.top.length,limit);
    // Six legacy bracelet guides only have three Global-eligible picks.
    assert.equal(active.top.length,slot === "Bracelet" && !["Templar","Ranger"].includes(name) ? 3 : limit);
    assert.equal(incoming.length-outgoing.length,next.top.length-active.top.length);
    for (const rank of [active,next]) {
      assert.ok(rank.top.every(row => row.global && rank.keep.has(byName(row.name))));
    }
    if (slot==="Bracelet") continue;
    total++;
    if (incoming.length) changed++;
    swaps += incoming.length;
    for (const row of outgoing) {
      if (!next.keep.has(byName(row.name))) unprotected.push([name,slot,row.name].join("/"));
    }
  }
}
assert.deepEqual([globalN,regionalN,kiskN,traits,noSample,indexedSlots],[835,448,7864,1080,25,117]);
assert.deepEqual([total,changed,swaps],indexed ? [96,29,31] : [96,34,37]);
assert.deepEqual(unprotected.sort(),[
  "Cleric/Boots/Critical Hit","Cleric/Cape/Critical Hit","Cleric/Gloves/Critical Hit",
  "Sorcerer/Cape/Weapon Damage Tolerance","Sorcerer/Shoulder/Accuracy","Spiritmaster/Necklace/Critical Hit"
]);
const gloves = compareSlot(payload,"Cleric","Gloves");
const perfect = rank => rank.all.find(row => row.name === "Perfect Chance");
assert.equal(perfect(gloves.active).usage,indexed ? 250/3 : 83);
assert.equal(perfect(gloves.next).usage,81);
assert.ok(gloves.active.keep.has("critical hit"));
assert.ok(gloves.lost.some(row => row.name === "Critical Hit"));
assert.equal(JSON.stringify(payload)===before,true,"Preview mutated a reference table");
console.log("PASS",payload.baseline,"automatic tables preserved,",total,"six-line lists,",changed,"preview changes,",swaps,"swaps.");
