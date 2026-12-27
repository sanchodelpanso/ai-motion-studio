import torch,time,glob,os
from transformers import AutoTokenizer,AutoModelForCausalLM
t0=time.time()
p=glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--meta-llama--Meta-Llama-3-8B-Instruct/snapshots/*'))[0]
tok=AutoTokenizer.from_pretrained(p); m=AutoModelForCausalLM.from_pretrained(p,dtype=torch.float16,attn_implementation='eager',low_cpu_mem_usage=True).to('mps').eval()
L=m.model.layers
B="The Eiffel Tower is in the city of"; x=tok(B,return_tensors='pt').input_ids.to('mps'); par=tok.encode(' Paris',add_special_tokens=False)[0]
@torch.no_grad()
def run():
    lg=m(x,use_cache=False).logits[0,-1].float(); pr=lg.softmax(-1); return '%5.1f%% Paris, top %r %.0f%%'%(100*pr[par],tok.decode([pr.argmax().item()]),100*pr.max())
def mlp_off(layers,pos):
    def hk(mod,i,o): o=o.clone(); o[:,pos]=0; return o
    return [L[i].mlp.register_forward_hook(hk) for i in layers]
def cut(layers,rows,cols):
    def pre(mod,args,kw):
        am=kw['attention_mask'].clone()
        for r in rows:
            for c in cols: am[:,:,r,c]=torch.finfo(am.dtype).min
        kw['attention_mask']=am; return args,kw
    return [L[i].self_attn.register_forward_pre_hook(pre,with_kwargs=True) for i in layers]
def t(name,hs): print('  %-58s %s'%(name,run())); [h.remove() for h in hs]
print('whole',run())
W=[(0,8),(8,16),(16,24),(24,32),(0,16),(16,32),(0,32)]
for a,b in W: t('MLP off on "Eiffel Tower" (4 pieces), layers %d-%d'%(a+1,b),mlp_off(range(a,b),[2,3,4,5]))
for a,b in W: t('MLP off on "is in the city" (4 pieces), layers %d-%d'%(a+1,b),mlp_off(range(a,b),[6,7,8,9]))
for a,b in W: t('MLP off on the last piece "of", layers %d-%d'%(a+1,b),mlp_off(range(a,b),[10]))
for a,b in [(0,8),(8,16),(16,24),(24,32),(0,16),(16,32),(0,32)]: t('"of" cannot see "Eiffel Tower", layers %d-%d'%(a+1,b),cut(range(a,b),[10],[2,3,4,5]))
for a,b in [(0,16),(16,32),(0,32)]: t('"is in the city of" cannot see "Eiffel Tower", layers %d-%d'%(a+1,b),cut(range(a,b),[6,7,8,9,10],[2,3,4,5]))
print('total %.0fs'%(time.time()-t0))
