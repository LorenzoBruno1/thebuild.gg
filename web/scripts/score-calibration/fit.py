import json,sys,math
m=json.load(open(sys.argv[1]));ps=m['info']['participants'];mins=m['info']['gameDuration']/60
dpm=[73,53,83,45,65,64,46,55,60,73]
EXP={ # expected share of the team total, per role
 'dmg':   dict(TOP=.22,JUNGLE=.17,MIDDLE=.27,BOTTOM=.25,UTILITY=.09),
 'gold':  dict(TOP=.21,JUNGLE=.20,MIDDLE=.22,BOTTOM=.23,UTILITY=.14),
 'vision':dict(TOP=.13,JUNGLE=.20,MIDDLE=.13,BOTTOM=.14,UTILITY=.40),
 'tank':  dict(TOP=.27,JUNGLE=.26,MIDDLE=.17,BOTTOM=.15,UTILITY=.15),
}
def team(k,p): return sum(q[k] for q in ps if q['teamId']==p['teamId'])
F=lambda p:dict(totalDamageDealtToChampions=p['totalDamageDealtToChampions'])
raw=[]
for p in ps:
  r=p['teamPosition']; tk=team('kills',p)
  raw.append(dict(
    kda=min(8,(p['kills']+p['assists'])/max(1,p['deaths'])),
    kp=(p['kills']+p['assists'])/max(1,tk),
    dmg=p['totalDamageDealtToChampions']/team('totalDamageDealtToChampions',p)/EXP['dmg'][r],
    gold=p['goldEarned']/team('goldEarned',p)/EXP['gold'][r],
    vision=p['visionScore']/max(1,team('visionScore',p))/EXP['vision'][r],
    tank=(p['totalDamageTaken'])/team('totalDamageTaken',p)/EXP['tank'][r],
  ))
keys=list(raw[0])
st={k:(sum(x[k] for x in raw)/10, math.sqrt(sum((x[k]-sum(y[k] for y in raw)/10)**2 for x in raw)/10) or 1) for k in keys}
def run(W,SW,res,scale):
  out=[]
  for p,x in zip(ps,raw):
    w=SW if p['teamPosition']=='UTILITY' else W
    z=sum(w.get(k,0)*(x[k]-st[k][0])/st[k][1] for k in keys)
    out.append(round(min(99,max(1,50+scale*z+(res if p['win'] else -res)))))
  mae=sum(abs(a-b) for a,b in zip(out,dpm))/10
  return out,mae
W=dict(kda=.25,kp=.15,dmg=.35,gold=.1,vision=.05,tank=.1); SW=dict(kda=.25,kp=.25,dmg=.2,gold=.05,vision=.2,tank=.05)
for res in (0,2,5):
  for sc in (20,25):
    o,mae=run(W,SW,res,sc); print(res,sc,'MAE',round(mae,1),o)
print('dpm     ',dpm)
for p,x in zip(ps,raw): print(p['championName'][:8].ljust(8),' '.join(f"{k}{v:.2f}" for k,v in x.items()))
