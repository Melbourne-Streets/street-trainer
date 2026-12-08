const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{
    const out={fails:[], checks:0};
    for(const n of [1,2]){
      const L=prepLevel(n===3?2:n);
      for(const v of L.variants){
        // each official name accepted for itself
        out.checks++; if(!checkAnswer(v.key, v.key, L.variants)) out.fails.push(`L${n} own name rejected: ${v.key}`);
        // no other official name accepted for it
        for(const w of L.variants){ if(w===v||w.kind!==v.kind) continue; out.checks++; if(checkAnswer(w.key, v.key, L.variants)) out.fails.push(`L${n} "${w.key}" accepted for ${v.key}`); }
      }
    }
    const ALL=prepLevel(2).variants;   // the game checks against every street and landmark
    const T=[ // typed, target, level, expected
      ["collins st","Collins Street",1,true],["Collins","Collins Street",1,true],["colins street","Collins Street",1,true],["Collins Lane","Collins Street",1,false],
      ["little collins","Little Collins Street",1,true],["collins","Little Collins Street",1,false],["Lt Collins St","Little Collins Street",1,true],
      ["latrobe st","La Trobe Street",1,true],["La Trobe","La Trobe Street",1,true],["flinders ln","Flinders Lane",1,true],["flinders","Flinders Lane",1,false],
      ["flinders","Flinders Street",2,true],["Flinders Lane","Flinders Street",2,false],["king st","King Street",1,true],["kings st","King Street",1,true],["queen","Queen Street",1,true],
      ["swanston","Swanston Street",1,true],["swanson st","Swanston Street",1,true],["exhibition st","Exhibition Street",1,true],["", "Collins Street",1,false],
      ["bourke st mall","Bourke Street",2,true],["bourke","Bourke Street",2,true],["bourke","Bourke Place",2,false],["bourke pl","Bourke Place",2,true],
      ["acdc lane","AC/DC Lane",2,true],["AC/DC Ln","AC/DC Lane",2,true],["degraves st","Degraves Street",2,true],["degraves","Degraves Street",2,true],["degraves","Degraves Place",2,false],
      ["hosier ln","Hosier Lane",2,true],["centre pl","Centre Place",2,true],["center place","Centre Place",2,true],
      ["st kilda rd","St Kilda Road",3,true],["saint kilda road","St Kilda Road",3,true],["st kilda","St Kilda Road",3,true],
      ["mcg","Melbourne Cricket Ground",3,true],["flinders st station","Flinders Street Station",2,true],["state library","State Library Victoria",2,true],
      ["town hall","Melbourne Town Hall",2,true],["magistrates court","Melbourne Magistrates' Court",2,true],["county court","Supreme Court of Victoria",2,false],["supreme court","Supreme Court of Victoria",2,true],["melbourne west police","Melbourne West Police Station",2,true],["melbourne east police station","Melbourne West Police Station",2,false],["rmh","Royal Melbourne Hospital",3,true],["st vincents","St Vincent's Hospital",3,true],["town hall station","Melbourne Town Hall",2,false],
      ["marvel stadium","Marvel Stadium",3,true],["etihad","Marvel Stadium",3,true],["etihad stadium","Marvel Stadium",3,true],
      ["melbourne central","Melbourne Central Station",2,false],
      ["emporium","Emporium Melbourne",1,true],["melbourne central","Melbourne Central",1,true],["melbourne central station","Melbourne Central Station",1,true],
      ["qv","QV Melbourne",1,true],["bourke st mall","Bourke Street Mall",1,true],["block arcade","The Block Arcade",1,true],["chinatown","Chinatown",1,true],["flagstaff gardens","Flagstaff Gardens",1,true],["flagstaff","Flagstaff Gardens",1,false],["flagstaff","Flagstaff Station",1,false],
      ["fitzroy gardens","Fitzroy Gardens",2,true],["treasury gardens","Treasury Gardens",2,true],["carlton gardens","Carlton Gardens",2,true],["sea life","SEA LIFE Melbourne Aquarium",2,true],["eureka","Eureka Tower",2,true],["shrine","Shrine of Remembrance",2,true],
      ["melbourne west","Melbourne West Police Station",1,true],["fire station","Fire Station No. 2 (Spencer St)",1,true],["fire station 2","Fire Station No. 2 (Spencer St)",1,true],["fire station 1","Fire Station No. 2 (Spencer St)",2,false],
      ["fire station","Fire Station No. 1 (Eastern Hill)",2,true],["melbourne west police","Melbourne West Police Station",1,true],["melborne west","Melbourne West Police Station",1,true],["west melbourne","Melbourne West Police Station",1,true],
      ["melbourne east","Melbourne West Police Station",1,false],["police station","Melbourne West Police Station",1,false],["melbourne","Melbourne West Police Station",1,false],["station","Flinders Street Station",1,false],
      ["town hall","Town Hall Station",1,false],["southern cross","Southern Cross Station",1,true],["parliament","Parliament House",1,true],["magistrates","Melbourne Magistrates' Court",1,true],["county","County Court of Victoria",1,true],
      ["supreme","Supreme Court of Victoria",1,true],["childrens court","Children's Court of Victoria",1,true],["county court","Supreme Court of Victoria",1,false],["women's","Royal Women's Hospital",2,true],["eye and ear","Royal Victorian Eye and Ear Hospital",2,true],
      ["ambulance","West Melbourne Ambulance Station",2,true],["convention centre","Melbourne Convention and Exhibition Centre",2,true],["arts centre","Arts Centre Melbourne",2,true],
      ["fitzroy","Fitzroy Gardens",2,true],["aquarium","SEA LIFE Melbourne Aquarium",1,true],["emporium","Emporium Melbourne",1,true],["myer","Bourke Street Mall",1,true],
      ["lt bourke","Little Bourke Street",1,true],["ltl lonsdale st","Little Lonsdale Street",1,true],["LT. COLLINS","Little Collins Street",1,true],["lt collins","Collins Street",1,false],
      ["little bourke st","Bourke Street",1,false],["collins st","Little Collins Street",1,false],["flinders","Flinders Street",1,true],["russel st","Russell Street",1,true],["russell pl","Russell Street",1,false],
      ["elizabth st","Elizabeth Street",1,true],["  Spring   street!! ","Spring Street",1,true],["william","William Street",1,true],["la trobe st","Little La Trobe Street",2,false],["queen","Queensberry Street",2,false],["southern cross","Southern Cross Station",2,true],["queen vic market","Queen Victoria Market",2,true],
    ];
    out.cases=[]; out.skipped=[];
    for(const [t,k,n,e] of T){ const L=prepLevel(n===3?2:n); if(!L.variants.find(v=>v.key===k)){ out.skipped.push(k); continue;} /* no longer in the game (Advanced lost the 1 km ring in Dec 2026) */ const got=checkAnswer(t,k,ALL); if(got!==e) out.cases.push(`L${n} "${t}" -> ${k}: got ${got}, want ${e}`); }
    return out;
  });
  console.log('checks',r.checks,'fails',r.fails.length); console.log(r.fails.slice(0,40).join('\n')); console.log('case fails:',r.cases.join('\n')||'none'); console.log('skipped (not in the game any more):',r.skipped.length);
  console.log('errors',errs);
  await b.close();
})();
