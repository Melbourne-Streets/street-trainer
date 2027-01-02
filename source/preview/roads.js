/* Road rules questions. Taken from the current app's own code (PR 12, template.html): keep the two the same until this goes live,
   except the wording Jack changed on 2 Jan 2027: nothing about signs or lines, people here don't have to follow them. */
const EW_STREETS=CITY.ew;
const isEW = n => EW_STREETS.includes(n);
const abbr = n => n.replace(/ Street$/," St").replace(/ Lane$/," Ln");
// v: "fwd" = east or north only, "back" = west or south only, "both", "limited" = signs keep general traffic out, "blocked" = physical barrier
const dirWord = (n,v) => isEW(n) ? (v==="fwd"?"east":"west") : (v==="fwd"?"north":"south");
const dirEnd = (n,v) => isEW(n) ? (v==="fwd"?"Spring Street":"Spencer Street") : (v==="fwd"?"La Trobe Street":"Flinders Street");
function runEnds(r){   // a run's ends in words; "" when it is the whole street. No name = the rule changes part-way along that block (Bourke St at Royal Lane)
  if(r.from===dirEnd(r.n,"back") && r.to===dirEnd(r.n,"fwd")) return "";
  return `${r.from||"just past Swanston Street"} to ${r.to||"just past Swanston Street"}`;
}
const between = r => { const e=runEnds(r); return e ? ` between ${e.replace(" to "," and ")}` : ""; };
const RULE_ITEMS=(()=>{
  const out=[], shortEnds=r=>{ const e=runEnds(r); return e?`, ${e.split(" to ").map(abbr).join(" to ")}`:""; };
  for(const r of ROADS.ways){
    if(r.v==="limited" || r.v==="blocked") continue;
    const d=v=>{ const w=dirWord(r.n,v); return `${w[0].toUpperCase()+w.slice(1)} only, towards ${abbr(dirEnd(r.n,v))}`; };
    const vals=["back","fwd","both"], opts=[d("back"), d("fwd"), "Both ways"];
    const why = r.v==="both" ? `Cars can go both ways on ${r.n}${between(r)}.`
      : `${r.n} is one-way ${dirWord(r.n,r.v)}${between(r)}.`;
    out.push({t:"way", n:r.n, v:r.v, l:r.l, key:`${r.n}${shortEnds(r)}: direction`, q:`Which way can cars go on the highlighted part of ${r.n}?`, opts, right:vals.indexOf(r.v), why});
  }
  for(const r of ROADS.trams) out.push({t:"tram", n:r.n, v:r.v, l:r.l, key:`${r.n}${shortEnds(r)}: tram tracks`, q:`Are there tram tracks along the highlighted part of ${r.n}?`, opts:["Yes","No"], right:r.v?0:1,
    why:r.v?`Tram tracks run along ${r.n}${between(r)}.`:`There are no tram tracks along ${r.n}${between(r)}.`});
  // Getting to and from Flinders St. William St is left out (turns there are restricted by signs) and so is Swanston St.
  for(const n of ["Queen Street","Elizabeth Street","Russell Street","Exhibition Street"]){
    const r=ROADS.ways.find(x=>x.n===n && x.from==="Flinders Street"); if(!r || r.v==="limited") continue;
    const yes=r.v==="both";
    out.push({t:"out", n, v:yes, l:yes?r.l.slice(0,5):r.l, key:`${n} onto Flinders St`, q:`Can you drive from ${n} onto Flinders Street?`, opts:["Yes","No"], right:yes?0:1,
      why: yes?`${n} is open all the way to Flinders Street.` : `${n} is physically blocked at Flinders Street.`});
  }
  return out;
})();
/* Which side the odd numbers are on. It's the same on all nine streets going each way, so there are two things to know, asked about a different street each time (Jack, 2027-01-02) */
const ODD_ITEMS=[true,false].map(ew=>{ const S=Object.keys(NUMBERS).filter(n=>isEW(n)===ew), sides=ew?["North","South"]:["West","East"], r={t:"odd",key:`Odd numbers, ${ew?"east to west":"north to south"} streets`,opts:sides.map(s=>s+" side")}; let last="";
  r.deal=()=>{ const a=S.filter(n=>n!==last), n=last=a[Math.floor(Math.random()*a.length)], side=ew?(NUMBERS[n].oddLeft?"South":"North"):(NUMBERS[n].oddLeft?"West":"East"), same=S.every(k=>NUMBERS[k].oddLeft===NUMBERS[n].oddLeft);
    Object.assign(r,{n,l:NUMBERS[n].pts,right:sides.indexOf(side),q:`Which side of ${n} are the odd numbers on?`,why:`Odd numbers are on the *${side.toLowerCase()} side* of ${n}.${same?` It's the same on every ${ew?"east to west":"north to south"} street.`:""}`}); return r; }; return r.deal(); });
