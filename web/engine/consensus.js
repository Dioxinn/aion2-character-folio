/* Pure usage calculations. The caller explicitly chooses the reference snapshot. */
(function (root, create) {
  const api = create();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FolioConsensus = api;
})(globalThis, function () {
  "use strict";
  const clean = value => typeof value === "string" ? value.trim() : "";
  const byName = name => {
    const key = clean(name).replace(/[‘’]/g, "'").replace(/\s+/g," ").toLowerCase();
    if (key === "restoration") return "regeneration";
    return key === "status effect accuracy" ? "status effect chance" : key;
  };
  function referenceSlot(gear) {
    return clean(gear.slot).replace(/^(Earring|Ring|Bracelet)[12]$/, "$1");
  }
  const guideSlotLabels = {MainHand:"Weapons",SubHand:"Guard",Helmet:"Helm",Shoulder:"Pauldrons",Torso:"Top",
    Pants:"Legs",Boots:"Shoes",Cape:"Cloak",Earring:"Earrings"};
  const arcanaTypes = {Arcana1:"Chalice",Arcana2:"Parchment",Arcana3:"Compass",Arcana4:"Bell",Arcana5:"Mirror",Arcana6:"Scales"};
  function guideSlot(gear) {
    const slot = referenceSlot(gear);
    return guideSlotLabels[slot] ?? slot;
  }

  function indexRows(reference,slot,group) {
    const groups = reference?.indexMeta?.slots[slot];
    if (!groups) return [];
    const selected = group ? [groups[group] ?? {}] : Object.values(groups);
    return selected.flatMap(values => Object.entries(values).map(([name,usage]) => ({name,usage})));
  }
  function consensusUsage(globalRows = [], koreaRows = [], kiskRows = [], indexUsageRows = []) {
    const matches = new Map();
    for (const [source,rows] of [["global",globalRows],["korea",koreaRows],["kisk",kiskRows],["index",indexUsageRows]]) {
      for (const row of rows) {
        const name = row.name ?? row.effect, key = byName(name);
        if (!matches.has(key)) matches.set(key,{name});
        const match = matches.get(key);
        if (!match[source] || row.usage > match[source].usage) match[source] = row;
      }
    }
    for (const row of matches.values()) {
      // Both sites describe ranked Korean players. The overlap is unpublished.
      let rankedKorea = row.kisk?.usage ?? row.index?.usage ?? 0;
      if (row.kisk && row.index) rankedKorea = (row.kisk.usage + row.index.usage) / 2;
      row.usage = ((row.global?.usage ?? 0) + (row.korea?.usage ?? 0) + rankedKorea) / 3;
    }
    // A stable sort keeps source order for exact ties at the cutoff.
    return [...matches.values()].sort((a,b) => b.usage - a.usage);
  }
  function referenceTrends(data, gear) {
    if (!data) return [];
    const slot = guideSlot(gear), rows = guide => {
      if (arcanaTypes[gear.slot]) return guide?.arcana?.[arcanaTypes[gear.slot]]?.["Most-used attached skills"] ?? [];
      const group = guide?.soul[slot];
      return [...(group?.Options ?? []),...(group?.Skills ?? [])];
    };
    const key = referenceSlot(gear);
    return consensusUsage(rows(data.globalGuide),rows(data.buildGuide),data.ideals?.slots[key] ?? [],indexRows(data,key));
  }
  const referenceSlots = ["MainHand","SubHand","Helmet","Shoulder","Torso","Pants","Gloves","Boots","Cape","Necklace","Earring","Ring","Bracelet"];
  // Class-wide examples use the same slot templates as the catalog. This function
  // reads no character, custom pins or selected targets and cannot apply a reroll.
  function compareSlot({guides,season2,equipment},name,slot) {
    const pool = equipment.pools[referenceSlots.indexOf(slot)];
    if (!pool || !guides[name]?.globalGuide || !season2[name]?.globalGuide) return null;
    const skills = equipment.skills[pool.skillGroup]?.[name];
    if (pool.skillShare && !skills) return null;
    const available = new Set([...Object.keys(pool.statWeights),...Object.keys(skills ?? {})].map(byName));
    const limit = slot === "Bracelet" ? 4 : 6;
    function rank(data) {
      const all = referenceTrends(data,{slot}).filter(row=>available.has(byName(row.name)));
      const eligible = all.filter(row=>row.global);
      const top = eligible.slice(0,limit);
      const keep = new Set([...top,...all.filter(row=>row.usage>=30)].map(row=>byName(row.name)));
      return {all,eligible,top,keep};
    }
    const active = rank(guides[name]), next = rank(season2[name]);
    const missing = (a,b) => a.filter(row=>!b.some(other=>byName(other.name)===byName(row.name)));
    const incoming = missing(next.top,active.top), outgoing = missing(active.top,next.top);
    const lost = active.all.filter(row=>active.keep.has(byName(row.name)) && !next.keep.has(byName(row.name)));
    const gap = next.eligible.length>limit ? next.eligible[limit-1].usage-next.eligible[limit].usage : null;
    const split = next.top.filter(row=>row.korea && Math.abs(row.global.usage - row.korea.usage)>=40);
    return {active,next,incoming,outgoing,lost,gap,split,limit};
  }

  // Catalog membership, adoption and the chance of a Sync outcome are independent facts.
  function poolFor(equipment, name, slot) {
    const pool = equipment.pools[referenceSlots.indexOf(slot)];
    if (!pool) return null;
    const lines = (obj, kind) => Object.entries(obj || {}).filter(([,w]) => w>0)
      .map(([name]) => [byName(name),{name,kind}]);
    return new Map([...lines(pool.statWeights,"Stat"), ...lines(equipment.skills[pool.skillGroup]?.[name],"Skill")]);
  }

  function slotEvidence(research,name,slot) {
    const observations = research?.classes?.[name]?.observations || [];
    const family = {MainHand:"Weapon",SubHand:"Weapon",Necklace:"Accessories",Earring:"Accessories",
      Ring:"Accessories",Bracelet:"Accessories"}[slot] || "Armor";
    return observations.filter(r => r.slot===slot || (r.scope==="family" && r.slot===family) ||
      (r.scope==="any-piece" && r.slot==="Any"));
  }

  function auditRows(payload,name,slot) {
    const current = payload.review[name], pool = poolFor(payload.equipment,name,slot);
    const primary = referenceTrends(current,{slot});
    const evidence = slotEvidence(payload.research,name,slot);
    const used = new Set(primary.map(r=>byName(r.name)));
    // Unlisted choices still need a positive, class-matched pool entry to be selectable.
    for (const [key,line] of pool || []) if (!used.has(key)) primary.push({name:line.name,usage:null});
    const rules=payload.pools?.slots[slot];
    const branch=payload.pools?.skills[rules?.skillGroup]?.[name] || [];
    const verifiedSkills=new Set(branch.map(byName));
    const krOnly=new Set((rules?.krOnly || []).map(byName));
    for (const option of [...(rules?.krOnly || []),...branch]) {
      if (!used.has(byName(option)) && !pool?.has(byName(option))) primary.push({name:option,usage:null});
    }
    const skill = new Set([current.globalGuide,current.buildGuide].flatMap(g =>
      (g.soul[guideSlot({slot})]?.Skills || []).map(t=>byName(t.name))));
    const scores = primary.filter(r=>r.global && pool?.has(byName(r.name)));
    const cut = slot==="Bracelet" ? 4 : 6;
    const margin = scores.length>cut ? scores[cut-1].usage-scores[cut].usage : null;
    return primary.map(row => {
      const key=byName(row.name), item=pool?.get(key);
      const records=evidence.filter(t=>byName(t.name)===key);
      const extra=records.find(t=>t.source==="cielui" && t.scope==="slot") ||
        records.find(t=>t.source==="gamers" && t.scope==="slot" && !t.estimated);
      const alternate = !row.kisk && !row.index && extra && row.usage!=null ?
        ((row.global?.usage??0)+(row.korea?.usage??0)+extra.usage)/3 : null;
      const pos=scores.indexOf(row);
      const boundary=margin!=null && margin<=1.67 && (pos===cut-1 || pos===cut);
      const status = item ? "In Global pool" : !pool ? "Unmodeled slot" :
        krOnly.has(key) ? "Korean table only" :
        verifiedSkills.has(key) ? "Skill weights unverified" : "Outside template";
      return {...row,kind:item?.kind || (verifiedSkills.has(key) || skill.has(key) || row.kisk?.source==="gearCard" ||
        Object.keys(current.indexMeta.slots[slot]?.Skills || {}).some(s=>byName(s)===key) ? "Skill" : "Stat"),
        status,records,alternate,confidence:confidence(row,current,{boundary,unsupported:!item && !verifiedSkills.has(key),records})};
    });
  }

  function confidence(row,data,{boundary=false,unsupported=false,records=[],regions=3}={}) {
    const flags=[], caveats=[];
    const g=data.globalGuide,k=data.buildGuide;
    if (unsupported) flags.push("No matching Global template");
    if (row.usage==null) flags.push("No primary usage reported");
    if (!row.global) flags.push("No Global observation");
    if (!row.korea) caveats.push("No KR/TW observation");
    if (regions===3 && !row.index && !row.kisk) caveats.push("No ranked Korean observation");
    if (g?.sampleSize && g.sampleSize<50) flags.push("Fewer than 50 Global players");
    if (row.global && row.korea && Math.abs(row.global.usage-row.korea.usage)>=40)
      flags.push("Global and KR/TW differ by at least 40 points");
    if (boundary) flags.push("Close ranking cutoff");
    if (row.usage!=null && Math.abs(row.usage-30)<=0.5 && !row.card)
      caveats.push("Within half a point of protection");
    if (g?.sampleStart && g.sampleStart<"2026-12-16") caveats.push("Global sample includes pre-patch gear");
    if (k?.sampleSize && k.sampleSize<50) caveats.push("Fewer than 50 KR/TW players");
    if (row.kisk && row.index && Math.abs(row.kisk.usage-row.index.usage)>=10)
      caveats.push("Kisk and Index differ by at least 10 points");
    if (records.some(o=>o.scope==="slot-mixed" && row.global && Math.abs(o.usage-row.global.usage)>=40))
      caveats.push("Mixed-mode Shugo comparison differs");
    if (records.some(o=>o.scope==="slot" && (row.kisk||row.index) &&
        Math.abs(o.usage-(row.kisk||row.index).usage)>=10)) caveats.push("Ranked sources differ");
    const level=flags.length ? "Low" : caveats.length ? "Moderate" : "High";
    return {level,reasons:flags.concat(caveats),description:flags.concat(caveats).join(" · ") || "Aligned, well-covered observations"};
  }

  // Arcana cards are separate from their skills. Only comparable, slot-specific
  // ranked data gets a third share. In particular the Scales Kisk list is a
  // duplicate of Chalice. Global top-250 card use is context only.
  function arcanaConsensus(data,slot,group="Most-used cards") {
    const type=arcanaTypes[slot], skills=group==="Most-used attached skills";
    if (!data || (!type && group!=="Set combinations")) return [];
    const from=g=>group==="Set combinations" ? g?.arcanaSets : g?.arcana?.[type]?.[group];
    const kisk=skills && slot!=="Arcana6" ? data.ideals?.slots[slot] || [] : [];
    const index=skills ? indexRows(data,slot,"Skills") : [];
    const regions=kisk.length||index.length ? 3 : 2;
    const rows=consensusUsage(from(data.globalGuide),from(data.buildGuide),kisk,index);
    for (const row of rows) {
      row.card=true;
      row.regions=regions;
      if (regions===2) row.usage=((row.global?.usage ?? 0)+(row.korea?.usage ?? 0))/2;
    }
    rows.sort((a,b)=>Number(Boolean(b.global))-Number(Boolean(a.global)) || b.usage-a.usage);
    const gap=rows[1]?.global ? rows[0].usage-rows[1].usage : Infinity;
    rows.forEach((row,i)=>{row.confidence=confidence(row,data,{regions,boundary:i<2 && gap<=1.67});});
    return rows;
  }

  return {poolFor,auditRows,confidence,arcanaConsensus,slotEvidence,byName,referenceSlot,guideSlot,guideSlotLabels,arcanaTypes,indexRows,consensusUsage,
    referenceTrends,referenceSlots,compareSlot};
});
