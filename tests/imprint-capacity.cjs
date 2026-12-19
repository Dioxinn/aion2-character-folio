"use strict";

const assert = require("node:assert/strict");
const {imprintCapacity, imprintLimits, needsSeasonTwoWeights} = require("../web/engine/engine.js");

function fixture(grade, slot, count, extras = 0) {
  const lines = Array.from({length:count + extras}, (_, i) => ({added:i >= count}));
  return {grade,slot,subStatCount:count,lines};
}

// Existing preference sets survive on lower-capacity items.
const unique = fixture("Unique","Gloves",3);
assert.deepEqual(imprintLimits(unique), {capacity:3, limit:6, pinLimit:6});
assert.equal(needsSeasonTwoWeights(unique,"Cleric"),false);
assert.deepEqual(imprintLimits(fixture("Unique","Bracelet1",4)), {capacity:4, limit:4, pinLimit:6});
assert.deepEqual(imprintLimits(fixture("Unique","Bracelet2",4,1)), {capacity:5, limit:5, pinLimit:6});
assert.equal(imprintCapacity(fixture("Unique","MainHand",5,1)),6);

// A Heroic item with six observed lines does not imply a seventh line.
const heroic = fixture("Heroic","Gloves",6);
assert.deepEqual(imprintLimits(heroic,true), {capacity:6, limit:6, pinLimit:6});
assert.equal(needsSeasonTwoWeights(heroic,"Cleric"),true);
const extra = fixture("Heroic","Gloves",6,1);
assert.deepEqual(imprintLimits(extra,true), {capacity:7, limit:7, pinLimit:7});
assert.equal(imprintCapacity({...extra,subStatCount:7}),7);
assert.equal(imprintCapacity({...extra,subStatCount:undefined}),7);
assert.equal(imprintCapacity({...extra,subStatCount:"unknown"}),7);
assert.equal(imprintCapacity({}),0);
assert.equal(needsSeasonTwoWeights({...extra,grade:"Unknown"},"Ranger"),true);
for (const name of ["Brawler","Fighter"]) {
  assert.equal(needsSeasonTwoWeights(unique,name),true);
  assert.deepEqual(imprintLimits(unique,true), {capacity:3, limit:3, pinLimit:6});
}

console.log("PASS legacy preference limits, bracelet reserves, observed Heroic capacity and Season 2 pool checks.");
