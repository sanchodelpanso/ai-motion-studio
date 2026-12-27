import torch,glob,os
from transformers import AutoTokenizer,AutoModelForCausalLM
p=glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--meta-llama--Meta-Llama-3-8B-Instruct/snapshots/*'))[0]
tok=AutoTokenizer.from_pretrained(p); m=AutoModelForCausalLM.from_pretrained(p,dtype=torch.float16,attn_implementation='eager',low_cpu_mem_usage=True).to('mps').eval()
hs=[l.self_attn.register_forward_hook(lambda mod,i,o:(torch.zeros_like(o[0]),)+tuple(o[1:])) for l in m.model.layers]
print('all attention off, sentences ending in "of":')
with torch.no_grad():
    for s in ("The Eiffel Tower is in the city of","A cup of","The capital of","I am thinking of"):
        x=tok(s,return_tensors='pt').input_ids.to('mps'); a=x.shape[1]
        for _ in range(9): x=torch.cat([x,m(x,use_cache=False).logits[:,-1:].argmax(-1)],1)
        print('  %-40s %r'%(s,tok.decode(x[0,a:])))
