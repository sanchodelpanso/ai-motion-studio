"""mlx-vlm's LoRA trainer (python -m mlx_vlm.lora, same arguments) made to fit long text examples in memory.

Two changes, both for text-only training on long prompts:
- The loss scores only the trained tokens (the answer): the stock loss turns every position of a 10-16k token
  sequence into logits over the whole vocabulary (248k for Qwen3.5), many GB per copy, and runs out of GPU memory.
- Gradient checkpointing reaches the decoder layers: the stock trainer looks for `.layers` on the model's top-level
  children only, which a VLM keeps one level deeper (language_model.model.layers), so it was silently off.
"""
import sys

import mlx.core as mx
import mlx.nn as nn
import numpy as np

from mlx_vlm import lora as stock
from mlx_vlm.trainer import sft_trainer
from mlx_vlm.trainer.utils import grad_checkpoint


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


def train(model, *args, **kwargs):
    layers = getattr(getattr(getattr(model, "language_model", None), "model", None), "layers", None)
    if layers:
        grad_checkpoint(layers[0])
    kwargs["loss_fn"] = lean_loss
    return sft_trainer.train(model, *args, **kwargs)


if __name__ == "__main__":
    # The stock command line, run in the stock module with its train patched: its parser lives in its __main__ block.
    import textwrap
    stock.train = train
    source = open(stock.__file__).read().split('if __name__ == "__main__":', 1)[1]
    sys.argv[0] = stock.__file__
    exec(textwrap.dedent(source), vars(stock))
