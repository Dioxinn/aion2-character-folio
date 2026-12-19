"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path");
const {chromium}=require("playwright");
const origin="https://folio.invalid", web=path.join(__dirname,"..","web");
const player={characterId:"fixture-person",serverId:998,characterName:"FixtureOne",serverName:"Test Server",characterLevel:40,className:"Cleric"};
const portraitPath="/game_profile_images/aion2global/images?gameServerKey=998&charKey=1";
const portraitUrl="https://profileimg.plaync.com"+portraitPath;
const cdnUrl="https://fizz-download.playnccdn.com/download/v2/buckets/profileimage-test/files/fixture";
const worn={id:210530114,slotPos:7,slotPosName:"Gloves",enchantLevel:5,exceedLevel:1,name:"Test Gauntlets",grade:"Unique"};
const detail={...worn,level:70,subStatRandom:true,subStatCount:3,subSkillCountMax:2,soulBindRate:30,
  subStats:[["MP","MP"],["Block","Block"],["MagicAccuracy","Accuracy"]].map(([id,name])=>({id,name,added:false,value:1})),
  subSkills:[],mainStats:[{name:"Defense",value:30}],magicStoneSlotCount:1,magicStoneStat:[],surpassable:true,maxExceedEnchantLevel:5};
async function test() {
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const context=await browser.newContext({colorScheme:"dark"}), requests=[], errors=[];
    let fail=false, imageFails=false, profileImage="";
    await context.route("**/*",async route=>{
      const url=new URL(route.request().url());
      if (url.href===portraitUrl || url.href===cdnUrl) {
        if (imageFails) return route.fulfill({status:404});
        return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="32"><rect width="24" height="32" fill="#74604f"/></svg>'});
      }
      assert.equal(url.origin,origin);
      if(url.pathname.startsWith("/nc/")){
        requests.push(url.pathname);
        const fixtures={"/nc/search":{list:[{...player,region:"nae",name:"<strong>Fixture</strong>One",profileImageUrl:portraitPath}],pagination:{endPage:1}},
          "/nc/info":{profile:{...player,profileImage}},"/nc/equipment":{equipment:{equipmentList:[worn]}},"/nc/item":detail};
        return route.fulfill({status:fail?502:200,json:fixtures[url.pathname]});
      }
      const file=url.pathname==="/ui/data.js"?path.join(__dirname,"..","build","data.js"):path.join(web,url.pathname==="/"?"index.html":url.pathname);
      const types={".html":"text/html",".css":"text/css",".js":"text/javascript",".ttf":"font/ttf"};
      return fs.existsSync(file)?route.fulfill({path:file,contentType:types[path.extname(file)]}):route.fulfill({status:404});
    });
    const page=await context.newPage();page.setDefaultTimeout(6000);page.on("pageerror",e=>errors.push(e.message));
    await page.goto(origin);
    await page.locator("#find-name").waitFor();
    assert.equal(await page.locator("#find-name").inputValue(),"");
    assert.equal(await page.locator("#quick-character option").count(),1);
    assert.equal(await page.locator("#upload,#sample-gear").count(),0);
    assert.equal(await page.evaluate(()=>localStorage.length),0);
    assert.equal(await page.evaluate(()=>typeof window.AION_PLANNER_DATA),"undefined");
    await page.locator("#open-season-guide").click();
    assert.equal(await page.locator("#guide-edition").inputValue(),"season2");
    assert.equal(await page.locator("#guide-class option").count(),9);
    await page.locator("#guide-class").selectOption("Brawler");
    assert.match(await page.locator("#guide-meta").textContent(),/43 players/);
    assert.equal(await page.locator("#season-comparison").isVisible(),false);
    await page.locator("#guide-class").selectOption("Cleric");
    await page.locator("#guide-filter").selectOption("Gloves");
    assert.match(await page.locator("#season-comparison").textContent(),/Radiant Benediction/);
    await page.locator("#close-season-guide").click();
    assert.deepEqual(requests,[]);
    const theme=page.getByRole("switch",{name:"Dark mode"});
    const scheme=()=>page.locator("html").evaluate(el=>getComputedStyle(el).colorScheme);
    assert.equal(await scheme(),"dark");
    assert.ok(await theme.isChecked());
    await page.emulateMedia({colorScheme:"light"});
    await page.waitForFunction(()=>document.documentElement.dataset.theme==="light");
    await theme.focus();await page.keyboard.press("Space");
    assert.equal(await scheme(),"dark");
    await page.reload();await page.locator("#find-name").waitFor();
    assert.ok(await theme.isChecked());
    assert.deepEqual(requests,[]);
    await page.locator("#find-name").fill("Fixture");await page.locator("#character-search button").click();
    await page.getByRole("button",{name:/FixtureOne/}).click();
    await page.locator('.gear-btn[data-slot="Gloves"]').click();
    const portrait=page.locator("#portrait img");
    await portrait.evaluate(img=>img.decode());
    assert.equal(await portrait.getAttribute("src"),portraitUrl);
    await page.locator("#inspect-toggle").click();
    assert.deepEqual(requests,["/nc/search","/nc/info","/nc/equipment","/nc/item","/nc/equipment"]);
    assert.equal(await page.locator("#suggestion-ranking").inputValue(),"consensus");
    const inspectorUsage=page.locator("#ideal-rows tr").filter({has:page.getByRole("rowheader",{name:"Perfect Chance",exact:true,includeHidden:true})}).locator("td").first();
    const indexBaseline=await page.evaluate(()=>window.AION_CLASS_DATA.baseline==="IndexPreview");
    assert.equal(await inspectorUsage.textContent(),indexBaseline?"83.33%":"83%");
    if(indexBaseline) assert.match(await inspectorUsage.getAttribute("title"),/Aion2Index Korea: 91%/);
    assert.ok(await page.locator("#ideal-rows .evidence summary").count());
    assert.equal(await page.locator("#target option:disabled").count(),0);
    const sourceLink=await page.locator("#ideal-source a").last().getAttribute("href");
    assert.equal(new URL(sourceLink).hostname,indexBaseline?"aion2index.com":"kisk.app");
    assert.ok((await page.locator("#suggestion-summary").innerText()).match(/[\d.]+%/));
    const calc=page.locator("#apply-suggestion");
    if(await calc.isEnabled()) await calc.click();
    assert.ok(parseFloat(await page.locator("#acceptable-chance").innerText())>0);
    await page.locator("#suggestion-ranking").selectOption("kisk");
    await page.waitForFunction(()=>document.querySelector("#rail-ranking").value==="kisk");
    await page.locator("#open-upgrade").click();assert.ok(await page.locator("#upgrade-steps button").count());
    await page.locator("#open-guide").click();assert.equal(await page.locator("#guide-class option").count(),9);
    await page.locator("#guide-class").selectOption("Cleric");
    await page.locator("#guide-region").selectOption("consensus");
    await page.locator("#guide-filter").selectOption("Gloves");
    const guideRow=name=>page.locator("#guide-sections tr").filter({has:page.getByRole("rowheader",{name,exact:true})});
    assert.deepEqual((await guideRow("Perfect Chance").locator("td").allTextContents()).slice(2,5),["92%","92%","80.33%"]);
    assert.match(await page.locator("#season-comparison").textContent(),/Would lose reroll protection/);
    await page.locator('#guide-categories [data-category="arcana"]').click();
    await page.locator("#guide-filter").selectOption("Scales");
    assert.equal(await guideRow("Scales of Punishment").count(),1);
    assert.equal(await guideRow("Scales of Punishment").locator("td").nth(2).textContent(),"61%");
    assert.ok(await guideRow("Scales of Punishment").locator(".evidence summary").count());
    assert.equal(await page.locator("#guide-sections th").getByText("Kisk",{exact:true}).count(),0);
    await page.locator('#guide-categories [data-category="skills"]').click();
    await page.locator("#guide-filter").selectOption("Active skills");
    await page.locator("#skill-filter").selectOption("Condemnation");
    assert.match(await page.locator("#guide-sections").textContent(),/300 [Ss]kill Critical Hit/);
    await page.locator('#guide-categories [data-category="soul"]').click();
    await page.locator("#guide-edition").selectOption("current");
    assert.equal(await page.locator("#season-comparison").isVisible(),false);
    if(indexBaseline) {
      assert.deepEqual((await guideRow("Perfect Chance").locator("td").allTextContents()).slice(-3),["89%","91%","83.33%"]);
      assert.deepEqual((await guideRow("Regeneration").locator("td").allTextContents()).slice(-3),["9%","—","4.67%"]);
      assert.deepEqual((await guideRow("Multi-hit Resist").locator("td").allTextContents()).slice(-2),["0%","0%"]);
      assert.equal(await page.locator("#guide-source a").last().getAttribute("href"),sourceLink);
      await page.locator("#guide-filter").selectOption("Ring");
      assert.deepEqual((await guideRow("Divine Aura").locator("td").allTextContents()).slice(-3),["—","71%","75.33%"]);
      await page.locator('#guide-categories [data-category="arcana"]').click();
      await page.locator("#guide-filter").selectOption("Chalice");
      assert.equal(await guideRow("Radiant Recovery").locator("td").nth(3).textContent(),"51%");
      assert.equal(await page.getByRole("table",{name:"Most-used cards"}).getByText("Aion2Index KR").count(),0);
    } else assert.equal(await guideRow("Perfect Chance").locator("td").last().textContent(),"83%");
    await page.locator('#guide-categories [data-category="soul"]').click();
    await page.locator("#guide-class").selectOption("Brawler");
    assert.equal(await page.locator("#guide-sections").getByText("Aion2Index KR").count(),0);
    await page.reload();await page.locator('.gear-btn[data-slot="Gloves"]').waitFor();
    assert.equal(requests.length,5);
    assert.equal(await portrait.getAttribute("src"),portraitUrl);
    await page.locator("#refresh").click();
    await page.waitForFunction(()=>!document.querySelector("#refresh").disabled);
    assert.equal(await portrait.getAttribute("src"),portraitUrl);
    profileImage=cdnUrl;
    await page.locator("#refresh").click();
    await page.waitForFunction(url=>document.querySelector("#portrait img")?.src===url,cdnUrl);
    await portrait.evaluate(img=>img.decode());
    assert.equal(await page.evaluate(()=>window.FolioArmory.image("https://unrelated.example/portrait.jpg")),"");
    for (const width of [360,768,1280]) {
      await page.setViewportSize({width,height:860});
      assert.ok(await page.evaluate(()=>{
        const toggle=document.querySelector(".theme-switch").getBoundingClientRect();
        const name=document.querySelector("#characters").getBoundingClientRect();
        return name.right<=toggle.left && toggle.right<=innerWidth && document.documentElement.scrollWidth<=innerWidth;
      }),"Header fits at "+width+"px");
    }
    await page.locator(".theme-switch").click();assert.equal(await scheme(),"light");
    imageFails=true;
    await page.reload();
    await page.locator('.gear-btn[data-slot="Gloves"]').waitFor();
    await page.waitForFunction(()=>!document.querySelector("#portrait img"));
    assert.equal(await page.locator("#portrait").textContent(),"F");
    assert.equal(await scheme(),"light");
    fail=true;await page.locator("#refresh").click();
    await page.waitForFunction(()=>document.querySelector("#feedback").textContent.includes("Refresh failed"));
    assert.equal(await page.locator("#character-name").textContent(),"FixtureOne");
    assert.deepEqual(errors,[]);
    console.log("PASS first run, gear, odds, rankings, guides, refresh recovery, theme persistence, responsive header and portrait success, cache and fallback.");
  } finally {await browser.close();}
}
test().catch(e=>{console.error(e);process.exitCode=1;});
