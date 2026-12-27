import torch,time,glob,os
from transformers import AutoTokenizer,AutoModelForCausalLM
t0=time.time()
p=glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--meta-llama--Meta-Llama-3-8B-Instruct/snapshots/*'))[0]
tok=AutoTokenizer.from_pretrained(p); m=AutoModelForCausalLM.from_pretrained(p,dtype=torch.float16,attn_implementation='eager',low_cpu_mem_usage=True).to('mps').eval()
L=m.model.layers; print('loaded %.0fs, %d layers'%(time.time()-t0,len(L)),flush=True)
def top(lg,k=5):
    pr=lg.float().softmax(-1); v,i=pr.topk(k); return ' '.join('%r %.0f%%'%(tok.decode([a]),100*b) for a,b in zip(i.tolist(),v.tolist()))
def ids(s): return tok(s,return_tensors='pt').input_ids.to('mps')
@torch.no_grad()
def gen(s,n=10,cut=None,**kw):
    x=ids(s); a=x.shape[1]
    for _ in range(n):
        k=dict(kw)
        if k.pop('noorder',0): k['position_ids']=torch.zeros_like(x)
        h=m.model(x,use_cache=False,output_hidden_states=cut is not None,**k)
        z=h.last_hidden_state if cut is None else m.model.norm(h.hidden_states[cut])
        x=torch.cat([x,m.lm_head(z[:,-1:]).argmax(-1)],1)
    return tok.decode(x[0,a:])
def ablate(which,fn):
    hs=[]
    for l in L:
        if which=='attn': hs.append(l.self_attn.register_forward_hook(lambda mod,i,o:(torch.zeros_like(o[0]),)+tuple(o[1:])))
        if which=='mlp': hs.append(l.mlp.register_forward_hook(lambda mod,i,o:torch.zeros_like(o)))
    try: return fn()
    finally: [h.remove() for h in hs]
A="The animal didn't cross the street because it was too"; B="The Eiffel Tower is in the city of"; C="The chef put the soup in the fridge because it was too"
with torch.no_grad():
    for s in (A,C,B):
        o=m(ids(s),output_hidden_states=True,use_cache=False); print('\n##',s,'\n full :',top(o.logits[0,-1]))
        last=None
        for i,h in enumerate(o.hidden_states[1:],1):
            z=m.lm_head(h[0,-1] if i==len(L) else m.model.norm(h[:,-1:])[0,0]); t=top(z,3)
            print('  L%02d %s'%(i,t))
    print('\n== parts removed (greedy, 10 tokens)')
    for s in (A,B):
        print(repr(s)); print('  whole   ',repr(gen(s)))
        print('  no attn ',repr(ablate('attn',lambda:gen(s)))); print('  no mlp  ',repr(ablate('mlp',lambda:gen(s))))
        print('  no order',repr(gen(s,noorder=1))); print('  16 of 32',repr(gen(s,cut=16)),' 24 of 32',repr(gen(s,cut=24)))
    print("\n== can 'it' see the last word?")
    at={}
    for w in ('tired','wide'):
        x=ids(A+' '+w+'.'); tk=[tok.decode([t]) for t in x[0]]; o=m(x,output_attentions=True,use_cache=False)
        a=torch.stack([q[0].float().cpu() for q in o.attentions]); at[w]=a; n={k:tk.index(k) for k in (' animal',' street',' it',' '+w)}
        for q in (' it',' '+w): 
            for k in (' animal',' street'): v=a[:,:,n[q],n[k]]; j=v.argmax().item(); print('  %s: %r -> %r mean %.1f%%  strongest head %.0f%% (layer %d)'%(w,q,k,100*v.mean(),100*v.max(),j//v.shape[1]+1))
    i=n[' it']; print("  largest difference in what 'it' looks at, tired vs wide: %.6f"%(at['tired'][:,:,i,:i+1]-at['wide'][:,:,i,:i+1]).abs().max())
print('total %.0fs'%(time.time()-t0))
