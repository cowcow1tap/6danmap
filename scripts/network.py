"""Deterministic network drawing. Layout uses only explanatory links as visible edges."""
import math
import random
import unicodedata


def width(s):
    return math.ceil(sum(1 if unicodedata.east_asian_width(c) in 'WF' else .64 for c in s)*15.5+36)


def arrange(nodes, links, aspect=2.24):
    rng = random.Random(13)
    size = len(nodes)
    index = {n['id']: i for i,n in enumerate(nodes)}
    # Reorder on a collision-free rectangular lattice. Parent proximity is only a soft prior.
    step = max(144, max(width(n['title']) for n in nodes)+22)
    rise = max(68, round(step*.423))
    cols = max(2,round(math.sqrt(size*rise*aspect/step)))
    rows = math.ceil(size/cols)
    coords = [(x*step+(y%2)*step*.19, y*rise) for y in range(rows) for x in range(cols)]
    adj = [[] for _ in coords]
    def pair(i,j,weight):
        adj[i].append((j,weight))
        adj[j].append((i,weight))
    for i,n in enumerate(nodes):
        if 'parent' in n:
            pair(i,index[n['parent']],.28)
    for e in links:
        pair(index[e['from']],index[e['to']],1.0)
    def distance(a,b):
        dx=abs(coords[a][0]-coords[b][0])/step
        dy=abs(coords[a][1]-coords[b][1])/rise
        direct=math.hypot(dx*1.12,dy*.84)
        return direct**1.32+(.85 if (dy==0 and dx>1.1) or (dx==0 and dy>1) else 0)
    table=([[distance(i,j) for j in range(len(coords))] for i in range(len(coords))]
           if size<420 else None)
    def cost(i,place,where,omit):
        if table is None:
            return sum(weight*distance(place,where[j]) for j,weight in adj[i] if j!=omit)
        row=table[place]
        return sum(weight*row[where[j]] for j,weight in adj[i] if j!=omit)
    best_cost=float('inf')
    count=len(coords)
    for _ in range(3 if size<180 else 1):
        where=list(range(count))
        rng.shuffle(where)
        rounds=min(170000,max(4500,650*size))
        for i in range(rounds):
            a,b=rng.randrange(count),rng.randrange(count)
            if a==b:continue
            u,v=where[a],where[b]
            gap=(cost(a,v,where,b)+cost(b,u,where,a)
                 -cost(a,u,where,b)-cost(b,v,where,a))
            if gap<=0 or rng.random()<math.exp(-gap/(4.6*.004**(i/rounds))):
                where[a],where[b]=v,u
        score=sum(cost(a,where[a],where,None) for a in range(count))
        if score<best_cost:
            best,best_cost=where[:],score
    loc={}
    for i,n in enumerate(nodes):
        x,y=coords[best[i]]
        loc[n['id']]=[round(x+step/2+4), round(y+rise/2+rng.uniform(-5,5)),width(n['title'])]
    return dict(w=round(step*(cols+.19)+8),h=rows*rise,points=loc)
