import torch,time,glob,os,random
from transformers import AutoTokenizer,AutoModelForCausalLM
t0=time.time()
p=glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--meta-llama--Meta-Llama-3-8B-Instruct/snapshots/*'))[0]
tok=AutoTokenizer.from_pretrained(p); m=AutoModelForCausalLM.from_pretrained(p,dtype=torch.float16,attn_implementation='eager',low_cpu_mem_usage=True).to('mps').eval()
L=m.model.layers; NL=len(L); print('loaded %.0fs'%(time.time()-t0),flush=True)
def ids(s): return tok(s,return_tensors='pt').input_ids.to('mps')
def top(lg,k=3):
    pr=lg.float().softmax(-1); v,i=pr.topk(k); return ' '.join('%r %.0f%%'%(tok.decode([a]),100*b) for a,b in zip(i.tolist(),v.tolist()))
@torch.no_grad()
def nxt(s): return m(ids(s),use_cache=False).logits[0,-1]
@torch.no_grad()
def gen(s,n=8,noorder=False):
    x=ids(s); a=x.shape[1]
    for _ in range(n):
        kw={'position_ids':torch.zeros_like(x)} if noorder else {}
        x=torch.cat([x,m(x,use_cache=False,**kw).logits[:,-1:].argmax(-1)],1)
    return tok.decode(x[0,a:])
class H:
    def __init__(s): s.h=[]
    def __enter__(s): return s
    def __exit__(s,*a): [h.remove() for h in s.h]
    def no_attn(s,ls): s.h+=[L[i].self_attn.register_forward_hook(lambda mod,i_,o:(torch.zeros_like(o[0]),)+tuple(o[1:])) for i in ls]; return s
    def no_mlp(s,ls): s.h+=[L[i].mlp.register_forward_hook(lambda mod,i_,o:torch.zeros_like(o)) for i in ls]; return s
    def skip(s,ls): s.h+=[L[i].register_forward_hook(lambda mod,i_,o:((i_[0],)+tuple(o[1:])) if isinstance(o,tuple) else i_[0]) for i in ls]; return s
    def heads(s,keep,seed=0):
        r=random.Random(seed)
        for l in L:
            dead=r.sample(range(32),32-keep)
            def pre(mod,inp,dead=dead):
                x=inp[0].clone(); 
                for d in dead: x[...,d*128:(d+1)*128]=0
                return (x,)
            s.h.append(l.self_attn.o_proj.register_forward_pre_hook(pre))
        return s
    def cut(s,rows,cols):
        st={'ok':0}
        def pre(mod,args,kw):
            am=kw.get('attention_mask')
            if am is None or am.dim()!=4: return None
            am=am.clone(); n=am.shape[-1]
            for r_ in rows:
                for c in cols:
                    if c<n and (r_ if r_>=0 else n+r_)<n: am[:,:,r_,c]=torch.finfo(am.dtype).min
            kw['attention_mask']=am; st['ok']=1; return args,kw
        s.h+=[l.self_attn.register_forward_pre_hook(pre,with_kwargs=True) for l in L]; s.st=st; return s
B="The Eiffel Tower is in the city of"; x=ids(B); tk=[tok.decode([t]) for t in x[0]]; print(tk)
par=tok.encode(' Paris',add_special_tokens=False)[0]
pp=lambda lg:100*lg.float().softmax(-1)[par].item()
print('whole: Paris %.0f%%'%pp(nxt(B)))
print('\n== leave out ONE layer (Paris %):'); print(' '.join('%d:%.0f'%(i+1,pp(H().skip([i]).__enter__() and nxt(B))) if False else '' for i in []),end='')
r=[]
for i in range(NL):
    with H().skip([i]): r.append('%d:%.0f'%(i+1,pp(nxt(B))))
print(' '.join(r))
r=[]
for i in range(NL):
    with H().no_mlp([i]): r.append('%d:%.0f'%(i+1,pp(nxt(B))))
print('== MLP off in ONE layer:\n'+' '.join(r))
r=[]
for i in range(NL):
    with H().no_attn([i]): r.append('%d:%.0f'%(i+1,pp(nxt(B))))
print('== attention off in ONE layer:\n'+' '.join(r))
print('\n== bigger cuts')
for name,ls in (('layers 9-16 left out',range(8,16)),('layers 17-24 left out',range(16,24)),('every second layer left out',range(1,NL,2))):
    with H().skip(list(ls)): print('  %-28s %r'%(name,gen(B)))
for a,b in ((0,16),(16,32)):
    with H().no_attn(range(a,b)): print('  attention off in layers %d-%d  %r'%(a+1,b,gen(B)))
    with H().no_mlp(range(a,b)): print('  MLP off in layers %d-%d        %r'%(a+1,b,gen(B)))
for k in (16,8,4,1):
    with H().heads(k): print('  %2d of 32 heads kept          %r'%(k,gen(B)))
ei=[i for i,t in enumerate(tk) if 'E' in t or 'iff' in t or 'el' ==t.strip()]; tw=[i for i,t in enumerate(tk) if 'Tower' in t]; print('\n== cut one link. Eiffel tokens',ei,'Tower',tw)
with H().cut([-1],ei) as h: print('  last word cannot see "Eiffel":           %r (hook used: %d)'%(gen(B),h.st['ok']))
with H().cut([-1],ei+tw) as h: print('  last word cannot see "Eiffel Tower":     %r'%gen(B))
with H().cut(range(ei[-1]+1,len(tk)),ei) as h: print('  nothing after can see "Eiffel":          %r'%gen(B))
with H().cut([-1],list(range(1,len(tk)-1))) as h: print('  last word sees only itself:              %r'%gen(B))
print('\n== order: who got bitten')
for s in ("Dog bites man. The one who got bitten is the","Man bites dog. The one who got bitten is the"):
    print('  %-48s %s | no order: %r'%(s,top(nxt(s)),gen(s,3,noorder=True)))
print('\n== same cuts, other sentences')
for s in ("The opposite of hot is","Two plus two equals","Once upon a time, there was a"):
    print(' ',repr(s)); print('    whole   ',repr(gen(s)))
    with H().no_attn(range(NL)): print('    no attn ',repr(gen(s)))
    with H().no_mlp(range(NL)): print('    no mlp  ',repr(gen(s)))
    print('    no order',repr(gen(s,noorder=True)))
    with H().skip(range(24,NL)): pass
print('total %.0fs'%(time.time()-t0))
