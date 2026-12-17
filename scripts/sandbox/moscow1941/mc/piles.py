"""The 1,679 wars after the fall sorted into piles, the sliders that split them, and who holds each city at the end.
  mc/piles.py   (writes renders/sandbox/moscow1941/full2/piles.pkl)"""
from what_breaks import *
def one(s):
    o={}
    for n,sc in (('real',H),('rules',scenario('rules_only')),('fall',F),('fallreal',REAL)):
        w=run(sc,s,P(s)); x=facts(w); x['own']=''.join(w.owner); o[n]=x
        o[n]['ch']=[(t,i,sd) for t,i,sd in w.changes if sd in 'SWG'] if n=='fall' else None
    return s,P(s),o
if __name__=='__main__':
    K=[r['seed'] for r in map(json.loads,open(R.parents[2]/'renders/sandbox/moscow1941/full2/runs.jsonl')) if r['ok']]
    with Pool() as p: T=p.map(one,K,chunksize=4)
    import pickle; pickle.dump(T,open(R.parents[2]/'renders/sandbox/moscow1941/full2/piles.pkl','wb'))
    F_=[(s,p,o['fall']) for s,p,o in T]; hold=[x for x in F_ if x[2]['ussr']=='fighting']; out=[x for x in F_ if x[2]['ussr']!='fighting']
    C=collections.Counter
    for nm,L in (('hold',hold),('out',out)):
        print('\n',nm,len(L),'state',C(x[2]['ussr'] for x in L),'berlin',C(x[2]['berlin'] for x in L),'how',C(x[2]['how'] for x in L),'japan',sum(bool(x[2]['japan']) for x in L),'turkey',sum(bool(x[2]['turkey']) for x in L),'baku',sum(bool(x[2]['baku']) for x in L),'gorky',sum(bool(x[2]['gorky']) for x in L),'len',sum(bool(x[2]['leningrad']) for x in L),'back',sum(bool(x[2]['moscow_back']) for x in L),'put off',sum(bool(x[2]['put_off']) for x in L),'landing',sorted(C((x[2]['landing'] or 'none')[:4] for x in L).items()),'leader',C(x[2]['leader'] for x in L))
        print('  own at end: Soviet regions median',st.median(x[2]['own'].count('S') for x in L))
    print('\nsliders that split hold/out (standardised gap):'); g=[]
    for k in F_[0][1]:
        v=[x[1][k] for x in F_]
        if not isinstance(v[0],(int,float)) or st.pstdev(v)==0: continue
        g.append(((st.mean(x[1][k] for x in hold)-st.mean(x[1][k] for x in out))/st.pstdev(v),k))
    print([(round(a,2),k) for a,k in sorted(g,key=lambda z:-abs(z[0]))[:12]],[ (round(a,2),k) for a,k in g if 'truck' in k])
    print('\ncity owner at the end, % S/W/G')
    for c in ('warsaw','konigsberg','danzig','berlin','breslau','prague','vienna','budapest','bucharest','belgrade','riga','minsk','kiev','leningrad','moscow','hamburg','munich','leipzig','krakow','lvov','smolensk'):
        if c in I: print(c,{n:[round(100*sum(o[n]['own'][I[c]]==q for s,p,o in T)/len(T)) for q in 'SWG'] for n in ('real','rules','fall','fallreal')},'hold',[round(100*sum(x[2]['own'][I[c]]==q for x in hold)/len(hold)) for q in 'SWG'])
    print('\nlate enders',[(s,x['ussr'],x['end'],x['how'],x['japan'],x['moscow_back'],x['landing']) for s,p,x in sorted(F_,key=lambda z:z[2]['end'] or '1949')[-6:]])
    print('Moscow retaken',[(s,x['moscow'],x['moscow_back'],x['end'],x['berlin'],x['soviet_irrec']) for s,p,x in hold if x['moscow_back']])
    print('ends by year hold/out',[sorted(C((x[2]['end'] or 'none')[:7] for x in L).items()) for L in (hold,out)])
