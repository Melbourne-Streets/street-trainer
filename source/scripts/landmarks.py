import json, math, sys
from shapely.geometry import Polygon, Point
s=json.load(open(sys.argv[1]))
LAT0,LON0=-37.8136,144.9631; KX=math.cos(math.radians(LAT0))*111320; KY=110574
P=lambda lat,lon:((lon-LON0)*KX,(lat-LAT0)*KY)
grid=Polygon([P(*c) for c in s['grid']]); clip3=grid.buffer(1000)
# name, lat, lon, aliases
L=[
# police & justice
("Melbourne West Police Station",-37.81353,144.95120,["Melbourne West Police","Spencer Street Police Station","Spencer St Police","West Melbourne Police Station","313 Spencer Street"],"police"),
("Melbourne East Police Station",-37.81284,144.96728,["Melbourne East Police","Melbourne East"],"police"),
("Southbank Police Station",-37.82837,144.96085,["Southbank Police"],"police"),
("Melbourne North Police Station",-37.80035,144.95462,["Melbourne North Police","North Melbourne Police Station"],"police"),
("Fitzroy Police Station",-37.80222,144.97919,["Fitzroy Police"],"police"),
("AFP Southern Command",-37.80985,144.96745,["Australian Federal Police","AFP","Federal Police"],"police"),
("Melbourne Custody Centre",-37.81340,144.95700,["Custody Centre"],"police"),
("Melbourne Assessment Prison",-37.81273,144.95062,["MAP","Assessment Prison"],"court"),
("Melbourne Magistrates' Court",-37.81348,144.95677,["Magistrates Court","Melbourne Magistrates Court"],"court"),
("County Court of Victoria",-37.81301,144.95771,["County Court"],"court"),
("Supreme Court of Victoria",-37.81401,144.95809,["Supreme Court"],"court"),
("Children's Court of Victoria",-37.81257,144.95832,["Childrens Court","Children's Court"],"court"),
("Commonwealth Law Courts",-37.81250,144.95600,["Federal Court","Commonwealth Law Courts Building","Commonwealth Courts"],"court"),
# health & emergency
("Royal Melbourne Hospital",-37.79915,144.95604,["RMH","Royal Melbourne"],"health"),
("Royal Women's Hospital",-37.79885,144.95532,["Womens Hospital","Royal Womens","The Women's"],"health"),
("St Vincent's Hospital",-37.80647,144.97536,["St Vincents","Saint Vincents Hospital","St Vincent's"],"health"),
("Royal Victorian Eye and Ear Hospital",-37.80906,144.97619,["Eye and Ear","Eye and Ear Hospital","Eye & Ear"],"health"),
("Fire Station No. 1 (Eastern Hill)",-37.80887,144.97532,["Eastern Hill Fire Station","Fire Station 1","Eastern Hill"],"health"),
("Fire Station No. 2 (Spencer St)",-37.81052,144.95099,["Fire Station 2","Spencer Street Fire Station"],"health"),
("Fire Station No. 3 (Carlton)",-37.80385,144.96231,["Fire Station 3","Carlton Fire Station"],"health"),
("West Melbourne Ambulance Station",-37.80829,144.94658,["West Melbourne Ambulance"],"health"),
# transport
("Flinders Street Station",-37.8181,144.9668,["Flinders St Station","Flinders Station","Flinders Street"],"transport"),
("Southern Cross Station",-37.81847,144.95255,["Southern Cross","Spencer Street Station"],"transport"),
("Melbourne Central Station",-37.81014,144.96232,["Melbourne Central"],"transport"),
("Flagstaff Station",-37.81190,144.95618,["Flagstaff"],"transport"),
("Parliament Station",-37.81118,144.97307,["Parliament Stn"],"transport"),
("Town Hall Station",-37.81699,144.96726,["Town Hall Stn"],"transport"),
("State Library Station",-37.80821,144.96291,["State Library Stn"],"transport"),
("North Melbourne Station",-37.80761,144.94235,["North Melbourne"],"transport"),
# civic & crowd places
("Parliament House",-37.81118,144.97376,["Parliament","Parliament of Victoria","State Parliament"],"civic"),
("Melbourne Town Hall",-37.81501,144.96668,["Town Hall","City of Melbourne Town Hall"],"civic"),
("Federation Square",-37.8179,144.9690,["Fed Square","Fed Sq"],"civic"),
("State Library Victoria",-37.80981,144.96522,["State Library","State Library of Victoria"],"civic"),
("Queen Victoria Market",-37.80765,144.95775,["Queen Vic Market","QVM","Vic Market"],"civic"),
("Old Treasury Building",-37.81313,144.97439,["Old Treasury","Treasury Building"],"civic"),
("GPO",-37.81403,144.96331,["General Post Office","Melbourne GPO"],"civic"),
("Crown Casino",-37.82320,144.95871,["Crown","Crown Melbourne"],"civic"),
("Melbourne Cricket Ground",-37.82002,144.98335,["MCG","The G"],"civic"),
("Marvel Stadium",-37.81660,144.94757,["Docklands Stadium","Etihad Stadium","Marvel"],"civic"),
("Rod Laver Arena",-37.82160,144.97859,["Rod Laver"],"civic"),
("Arts Centre Melbourne",-37.82133,144.96846,["Arts Centre"],"civic"),
("Melbourne Convention and Exhibition Centre",-37.82560,144.95350,["MCEC","Exhibition Centre","Convention Centre","Jeff's Shed"],"civic"),
("Melbourne Museum",-37.80318,144.97184,["Royal Exhibition Building","Carlton Gardens"],"civic"),
]
NOT12={'Crown Casino','Melbourne Museum','Fire Station No. 3 (Carlton)'}
YES12={'Queen Victoria Market','Southern Cross Station','Flinders Street Station','Parliament House','Melbourne West Police Station','Fire Station No. 2 (Spencer St)','Melbourne Assessment Prison'}
out=[]
for n,la,lo,al,cat in L:
  p=Point(P(la,lo)); d=grid.exterior.distance(p) if not grid.contains(p) else 0
  lv=[]
  if n not in NOT12 and (d<=120 or n in YES12): lv+= [1,2]
  if clip3.buffer(700).contains(p): lv.append(3)
  if not lv: print('dropped',n,file=sys.stderr); continue
  out.append({'name':n,'lat':la,'lon':lo,'alias':al,'cat':cat,'levels':lv})
print(len(out),[ (o['name'],o['levels']) for o in out],file=sys.stderr)
json.dump(out,open(sys.argv[2],'w'))
