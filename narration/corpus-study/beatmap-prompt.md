You are studying the narration craft of an educational YouTube video so a scriptwriter can learn its techniques. Below is a cleaned caption transcript with [mm:ss] markers. It is captions, not a script: there may be dialogue, interviews, or field audio mixed in, and the visuals are not described. Infer what the viewer is likely seeing only where the narration clearly depends on it.

Describe HOW the video works, not just what it says. Write everything in your own words. Do not copy sentences from the transcript; the only verbatim text allowed is the `key_lines` field (at most 3 lines, each 12 words or fewer).

Reply with a single JSON object and nothing else, with exactly these fields:

{
  "premise": "one sentence: what the video ultimately explains or argues",
  "central_question": "the question the video makes the viewer want answered, as the viewer would phrase it",
  "hook": {
    "type": "one of: paradox | counterintuitive_claim | cold_open_scene | demonstration | puzzle | mystery | stakes | personal_story | question | historical_moment | other",
    "description": "what happens in the opening, paraphrased",
    "seconds_to_central_question": 0,
    "why_it_works": "the psychological mechanism that makes the viewer keep watching"
  },
  "beats": [
    {
      "start": "mm:ss",
      "role": "one of: hook | setup | question | intuition | misconception | complication | mechanism | analogy | demonstration | history | reveal | payoff | generalization | aside | sponsor | recap | outro",
      "summary": "what this beat does, paraphrased, one or two sentences",
      "technique": "the narrative or teaching move used, e.g. 'withholds the answer and raises a second question'"
    }
  ],
  "curiosity_gaps": ["each open question the narration deliberately plants, and roughly when it is paid off"],
  "analogies": [{"concept": "...", "analogy": "...", "how_it_is_used": "introduced before or after the formal idea, extended, broken on purpose, etc."}],
  "misconceptions": ["wrong intuitions the video sets up or confronts, and how"],
  "rhetorical_moves": [{"move": "short name", "how": "how it is executed here, paraphrased"}],
  "voice": {
    "person": "how the narrator refers to self and viewer (I / we / you)",
    "tone": "a few words",
    "sentence_style": "length, rhythm, use of fragments or questions",
    "humor": "none | light | frequent, and of what kind",
    "signature_habits": ["recurring verbal habits of this narrator, described not quoted"]
  },
  "visual_dependence": "low | medium | high, and how the narration hands off to visuals (e.g. 'notice how...', silent beats)",
  "numbers_and_evidence": "how quantities, data, experts or sources are introduced",
  "ending": {"type": "one of: callback | big_picture | open_question | call_to_action | summary | abrupt | other", "description": "paraphrased"},
  "transferable_lessons": ["4 to 6 imperative rules a writer could apply to a different topic, specific to what this video does well"],
  "weaknesses": ["anything that drags or confuses, if present"],
  "key_lines": ["up to 3 short verbatim lines (12 words or fewer each) that carry the hook or the reveal"]
}

Use 6 to 18 beats depending on length. Skip sponsor reads in the other fields. Be concrete and specific to this video; generic advice like "use clear explanations" is useless.
