import torch,time,glob,os
from transformers import AutoTokenizer,AutoModelForCausalLM
t0=time.time()
p=glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--meta-llama--Meta-Llama-3-8B-Instruct/snapshots/*'))[0]
tok=AutoTokenizer.from_pretrained(p); m=AutoModelForCausalLM.from_pretrained(p,dtype=torch.float16,attn_implementation='eager',low_cpu_mem_usage=True).to('mps').eval()
L=m.model.layers; NL=len(L)
def ids(s): return tok(s,return_tensors='pt').input_ids.to('mps')
def top(lg,k=5):
    pr=lg.float().softmax(-1); v,i=pr.topk(k); return ' '.join('%r %.1f%%'%(tok.decode([a]),100*b) for a,b in zip(i.tolist(),v.tolist()))
@torch.no_grad()
def nxt(s,noorder=False):
    x=ids(s); kw={'position_ids':torch.zeros_like(x)} if noorder else {}
    return m(x,use_cache=False,**kw).logits[0,-1]
@torch.no_grad()
def gen(s,n=8):
    x=ids(s); a=x.shape[1]
    for _ in range(n): x=torch.cat([x,m(x,use_cache=False).logits[:,-1:].argmax(-1)],1)
    return tok.decode(x[0,a:])
B="The Eiffel Tower is in the city of"; x=ids(B); tk=[tok.decode([t]) for t in x[0]]; n=len(tk)
print('tokens',tk,[int(t) for t in x[0]]); print('final:',top(nxt(B),6))
with torch.no_grad():
    # parts' direct push on Paris
    outs={}
    hs=[]
    for i,l in enumerate(L):
        hs.append(l.self_attn.register_forward_hook(lambda mod,i_,o,i=i:outs.__setitem__(('attn',i),o[0][0,-1].float().cpu())))
        hs.append(l.mlp.register_forward_hook(lambda mod,i_,o,i=i:outs.__setitem__(('mlp',i),o[0,-1].float().cpu())))
    o=m(x,output_attentions=True,output_hidden_states=True,use_cache=False); [h.remove() for h in hs]
    fin=o.hidden_states[-1][0,-1].float().cpu(); rms=fin.pow(2).mean().sqrt()
    w=m.model.norm.weight.float().cpu(); U=m.lm_head.weight.float().cpu(); par=tok.encode(' Paris',add_special_tokens=False)[0]
    d=(U[par]-U.mean(0))*w/rms
    ca=[float(outs[('attn',i)]@d) for i in range(NL)]; cm=[float(outs[('mlp',i)]@d) for i in range(NL)]
    print('\npush toward Paris (logit above average). attention total %.1f, MLP total %.1f, start %.1f'%(sum(ca),sum(cm),float(o.hidden_states[0][0,-1].float().cpu()@d)))
    print(' attn:',' '.join('%d:%.1f'%(i+1,v) for i,v in enumerate(ca))); print(' mlp :',' '.join('%d:%.1f'%(i+1,v) for i,v in enumerate(cm)))
    a=torch.stack([q[0].float().cpu() for q in o.attentions])  # layer,head,q,k
    print('\nwhat " of" looks at, mean of all 1,024 heads:',' '.join('%s %.1f%%'%(repr(tk[j]),100*a[:,:,-1,j].mean()) for j in range(n)))
    print('same without the start marker, renormalised:',' '.join('%s %.0f%%'%(repr(tk[j]),100*a[:,:,-1,j].mean()/a[:,:,-1,1:].mean(dim=(0,1)).sum()) for j in range(1,n)))
    for q,ks in ((n-1,[2,3,4,5]),(5,[2,3,4]),(4,[2,3])):
        for k in ks:
            v=a[:,:,q,k]; j=v.argmax().item(); print('  %r -> %r strongest head %.0f%% (layer %d, head %d); heads over 30%%: %d'%(tk[q],tk[k],100*v.max(),j//32+1,j%32+1,(v>0.3).sum()))
# hide Eiffel
hooks=[]
def cut(rows,cols):
    def pre(mod,args,kw):
        am=kw['attention_mask'].clone(); nn=am.shape[-1]
        for r in rows:
            for c in cols:
                if r<nn: am[:,:,r,c]=torch.finfo(am.dtype).min
        kw['attention_mask']=am; return args,kw
    return [l.self_attn.register_forward_pre_hook(pre,with_kwargs=True) for l in L]
h=cut(range(5,40),[2,3,4]); print('\nEiffel hidden from later words:',top(nxt(B),6),'|',repr(gen(B))); [q.remove() for q in h]
for s in ("The Tower is in the city of","The tower is in the city of","The Leaning Tower is in the city of","The Space Needle is in the city of","The Colosseum is in the city of"): print('  %-42s %s'%(s,top(nxt(s),3)))
print('\norder tests')
for s in ("The dog bit the man. Who was bitten? The","The man bit the dog. Who was bitten? The","Dog bites man. The victim is the","Man bites dog. The victim is the","Anna is taller than Ben. The shorter one is","Ben is taller than Anna. The shorter one is","of city the in is Tower Eiffel The","The Eiffel Tower is in the city of"):
    print('  %-46s %s || no order: %s'%(s,top(nxt(s),3),top(nxt(s,True),2)))
print('total %.0fs'%(time.time()-t0))
