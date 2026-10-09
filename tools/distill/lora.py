"""mlx-vlm's LoRA trainer (python -m mlx_vlm.lora, same arguments) made to fit long text examples in memory.

Two changes, both for text-only training on long prompts:
- The loss scores only the trained tokens (the answer): the stock loss turns every position of a 10-16k token
  sequence into logits over the whole vocabulary (248k for Qwen3.5), many GB per copy, and runs out of GPU memory.
- Gradient checkpointing reaches the decoder layers: the stock trainer looks for `.layers` on the model's top-level
  children only, which a VLM keeps one level deeper (language_model.model.layers), so it was silently off.

And one addition: with PROBE_FILE set (a JSON {"prompt", "system"}), the model in training draws that one scene
before its first step, every PROBE_MINUTES (30) and after its last, into PROBE_DIR/<iter>.json. It is the same
model in memory, so a probe costs no second copy of the weights: loading one beside the run would not fit.
"""
import json
import os
import sys
import time

import mlx.core as mx
import mlx.nn as nn
import numpy as np

from mlx_vlm import lora as stock
from mlx_vlm.trainer import sft_trainer
from mlx_vlm.generate.dispatch import generate
from mlx_vlm.prompt_utils import apply_chat_template


def lean_loss(model, batch, train_on_completions=False, assistant_id=77091):
    input_ids = batch["input_ids"]
    inputs, labels = input_ids[:, :-1], input_ids[:, 1:]
    mask = batch["attention_mask"][:, 1:]
    if train_on_completions and "completion_mask" in batch:
        mask = mask * batch["completion_mask"][:, 1:]
    lm = model.language_model
    out = lm(inputs, return_hidden=True, skip_logits=True)
    hidden = out.hidden_states[-1]
    # Only the positions trained on reach the vocabulary head (batches here are one example).
    rows, cols = np.nonzero(np.array(mask))
    if cols.size == 0:
        return mx.array(0.0)
    picked = hidden[mx.array(rows), mx.array(cols)]
    head = lm.model.embed_tokens.as_linear if lm.args.tie_word_embeddings else lm.lm_head
    logits = head(picked).astype(mx.float32)
    return nn.losses.cross_entropy(logits, labels[mx.array(rows), mx.array(cols)]).mean()


def checkpointed(layer):
    """mlx-vlm's grad_checkpoint, also handing back the layer's own __call__: a probe generates without it, since
    the checkpointed one updates the layer's weights on every call (every layer, every token)."""
    kind, own = type(layer), type(layer).__call__

    def call(model, *args, **kwargs):
        def inner(params, *args, **kwargs):
            model.update(params)
            return own(model, *args, **kwargs)
        return mx.checkpoint(inner)(model.trainable_parameters(), *args, **kwargs)

    kind.__call__ = call
    return lambda on: setattr(kind, "__call__", call if on else own)


class Probe:
    def __init__(self, model, dataset, checkpoint):
        self.model, self.dataset, self.checkpoint = model, dataset, checkpoint
        self.scene = json.load(open(os.environ["PROBE_FILE"]))
        self.dir = os.environ["PROBE_DIR"]
        self.every = float(os.environ.get("PROBE_MINUTES", "30")) * 60
        self.last = 0.0
        os.makedirs(self.dir, exist_ok=True)

    def due(self):
        return time.time() - self.last >= self.every

    def run(self, step, loss=None):
        self.last = time.time()
        messages = ([{"role": "system", "content": self.scene["system"]}] if self.scene.get("system") else []) + [
            {"role": "user", "content": self.scene["prompt"]}]
        prompt = apply_chat_template(self.dataset.processor, self.dataset.config, messages, add_generation_prompt=True)
        print(f"Probe at iter {step}: drawing the probe scene…", flush=True)
        self.model.eval()
        self.checkpoint(False)
        started = time.time()
        try:
            out = generate(self.model, self.dataset.processor, prompt, max_tokens=int(os.environ.get("PROBE_TOKENS", "7000")),
                           temperature=0.3, prefill_step_size=2048, verbose=False)
            record = {"iter": step, "at": int(started * 1000), "seconds": round(time.time() - started),
                      "tokens": out.generation_tokens, "text": out.text}
        except Exception as e:  # a failed probe is a result to see, never the end of the run
            record = {"iter": step, "at": int(started * 1000), "seconds": round(time.time() - started), "error": str(e)}
        finally:
            self.checkpoint(True)
            self.model.train()
            mx.clear_cache()
        tmp = os.path.join(self.dir, f"{step:05d}.json.tmp")
        json.dump(record, open(tmp, "w"))
        os.replace(tmp, tmp[:-4])
        print(f"Probe at iter {step}: {record.get('tokens', 0)} tokens in {record['seconds']} s"
              f"{' — ' + record['error'] if 'error' in record else ''}", flush=True)
        self.last = time.time()


def train(model, *args, **kwargs):
    layers = getattr(getattr(getattr(model, "language_model", None), "model", None), "layers", None)
    checkpoint = checkpointed(layers[0]) if layers else (lambda on: None)
    kwargs["loss_fn"] = lean_loss
    if not os.environ.get("PROBE_FILE"):
        return sft_trainer.train(model, *args, **kwargs)
    dataset = kwargs.get("train_dataset", args[1] if len(args) > 1 else None)
    probe, stock_batches, step = Probe(model, dataset, checkpoint), sft_trainer.iterate_batches, [0]

    # Between two steps: the batches are drawn lazily, after the previous step has been evaluated.
    def batches(*a, **k):
        for batch in stock_batches(*a, **k):
            if k.get("train") and probe.due():
                probe.run(step[0])
            step[0] += 1
            yield batch

    sft_trainer.iterate_batches = batches
    result = sft_trainer.train(model, *args, **kwargs)
    probe.run(step[0])
    return result


if __name__ == "__main__":
    # The stock command line, run in the stock module with its train patched: its parser lives in its __main__ block.
    import textwrap
    stock.train = train
    source = open(stock.__file__).read().split('if __name__ == "__main__":', 1)[1]
    sys.argv[0] = stock.__file__
    exec(textwrap.dedent(source), vars(stock))
