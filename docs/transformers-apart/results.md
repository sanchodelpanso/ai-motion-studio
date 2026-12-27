# Raw results, 2026-12-22

Llama 3 8B Instruct (no chat format), float16 on MPS, greedy picks. Scripts: scripts/transformers-apart/cuts.py and open_llama.py (any Python with torch + transformers; the model is read from the Hugging Face cache).

```
['<|begin_of_text|>', 'The', ' E', 'iff', 'el', ' Tower', ' is', ' in', ' the', ' city', ' of']
whole: Paris 98%

== leave out ONE layer (Paris %):
1:0 2:0 3:97 4:87 5:93 6:98 7:97 8:98 9:96 10:97 11:97 12:95 13:91 14:96 15:98 16:94 17:99 18:98 19:98 20:97 21:99 22:97 23:97 24:97 25:97 26:95 27:97 28:99 29:97 30:96 31:72 32:96
== MLP off in ONE layer:
1:0 2:0 3:92 4:95 5:92 6:98 7:97 8:96 9:96 10:97 11:97 12:96 13:91 14:97 15:98 16:91 17:99 18:98 19:98 20:98 21:99 22:98 23:98 24:97 25:97 26:96 27:98 28:98 29:97 30:96 31:66 32:97
== attention off in ONE layer:
1:50 2:86 3:95 4:97 5:97 6:98 7:97 8:98 9:97 10:96 11:98 12:98 13:98 14:97 15:98 16:97 17:98 18:97 19:98 20:97 21:98 22:97 23:97 24:98 25:98 26:98 27:97 28:98 29:98 30:97 31:98 32:83

== bigger cuts
  layers 9-16 left out         ' Paris, France, and is one of'
  layers 17-24 left out        ' Eiff-3d[FF-Am'
  every second layer left out  ' Bowen Bowen Bowen Bowen Bowen Bowen Bowen Bowen'
  attention off in layers 1-16  ' the city. The city of the city'
  MLP off in layers 1-16        'apeapeapeapeapeapeapeape'
  attention off in layers 17-32  '. The 1, the 2'
  MLP off in layers 17-32        'C.twitterETAETAETA.twitterETAETA'
  16 of 32 heads kept          ' Paris, the city, the city,'
   8 of 32 heads kept          ' the \xa0. \xa0(“'
   4 of 32 heads kept          ' the... ... (if (and ('
   1 of 32 heads kept          ' the. The\n Is How to the'

== cut one link. Eiffel tokens [2, 3, 4] Tower [5]
  last word cannot see "Eiffel":           ' Paris, France. It is one of' (hook used: 1)
  last word cannot see "Eiffel Tower":     ' Paris, France. It is one of'
  nothing after can see "Eiffel":          ' Girona, Spain. It is'

== order: who got bitten
  Dog bites man. The one who got bitten is the     ' one' 30% ' man' 20% ' dog' 6% | no order: ' States States States'
  Man bites dog. The one who got bitten is the     ' one' 32% ' dog' 7% ' news' 6% | no order: ' States States States'

== same cuts, other sentences
  'The opposite of hot is'
    whole    ' cold. The opposite of warm is cool'
    no attn  ' the. The  to the. The'
    no mlp   'httpshttpshttps202202202202202'
    no order ':// Angeles States in the States States States'
  'Two plus two equals'
    whole    '...?\nI was talking to a friend'
    no attn  ' the. The  to the. The'
    no mlp   ' Replies Replies202 Replies202202202202'
    no order ' the States in the States States States States'
  'Once upon a time, there was a'
    whole    ' young girl named Sophia who lived in a'
    no attn  '. The  to the. The '
    no mlp   '202202202202202202202202'
    no order ' more:// Angeles States States States States in'
```

## From open_llama.py (first run, same day)

```
"The Eiffel Tower is in the city of"
  whole     ' Paris, France. It is one of the most'
  no attn   ' the. The  to the. The  to'
  no mlp    '202202202202202202202202202202'
  no order  ' the States States States States in the States States States'
  16 of 32  'aleighsburgaddonserterнадлеж.gdxvant Gingwald sop'
  24 of 32  ' Paris France.googleapisusercontent.googleapis.com Googleusercontent.bootstrapcdn.com'

Top guess if the model stopped after each layer (Paris %):
  1-17: not in the top three   18: 2   20: 16   21: 71   22: 86   23: 91   24: 96   25-28: 98-99   29: 95   32: 98

"The animal didn't cross the street because it was too" + " tired." / " wide."
  largest difference in what "it" looks at between the two sentences: 0.000000
  "wide" -> "street": strongest head 92% (layer 8)    "tired" -> "animal": strongest head 19% (layer 4)
  "tired" -> "street": strongest head 46% (layer 10)  (so "tired looks at animal" is not what this model shows)
```

## From scenes.py, where.py and the S05 check (numbers for the script)

```
tokens ['<|begin_of_text|>', 'The', ' E', 'iff', 'el', ' Tower', ' is', ' in', ' the', ' city', ' of'] [128000, 791, 469, 3168, 301, 22703, 374, 304, 279, 3363, 315]
final: ' Paris' 97.9% '\n' 0.2% '?\n' 0.1% ',' 0.1% ' the' 0.1% '?' 0.1%

push toward Paris (logit above average). attention total 2.8, MLP total 3.9, start 0.0
 attn: 1:-0.0 2:-0.0 3:0.0 4:0.0 5:0.0 6:0.0 7:-0.0 8:0.0 9:0.0 10:0.0 11:-0.0 12:-0.0 13:-0.0 14:0.0 15:0.1 16:0.0 17:0.3 18:0.1 19:0.0 20:0.0 21:-0.0 22:0.0 23:0.1 24:0.0 25:0.5 26:-0.0 27:0.0 28:0.1 29:-0.0 30:0.2 31:0.2 32:1.0
 mlp : 1:0.0 2:0.0 3:0.0 4:-0.0 5:0.0 6:-0.0 7:-0.0 8:-0.0 9:-0.0 10:-0.0 11:0.0 12:0.1 13:0.0 14:-0.0 15:-0.1 16:0.1 17:-0.1 18:0.0 19:-0.0 20:0.3 21:0.4 22:0.2 23:0.2 24:0.3 25:0.4 26:0.2 27:-0.0 28:0.2 29:-0.2 30:0.4 31:0.3 32:1.4

what " of" looks at, mean of all 1,024 heads: '<|begin_of_text|>' 78.5% 'The' 0.9% ' E' 0.3% 'iff' 2.4% 'el' 1.4% ' Tower' 2.0% ' is' 2.0% ' in' 2.6% ' the' 1.9% ' city' 4.1% ' of' 3.9%
same without the start marker, renormalised: 'The' 4% ' E' 1% 'iff' 11% 'el' 7% ' Tower' 9% ' is' 9% ' in' 12% ' the' 9% ' city' 19% ' of' 18%
  ' of' -> ' E' strongest head 8% (layer 1, head 24); heads over 30%: 0
  ' of' -> 'iff' strongest head 68% (layer 23, head 21); heads over 30%: 7
  ' of' -> 'el' strongest head 28% (layer 17, head 10); heads over 30%: 0
  ' of' -> ' Tower' strongest head 31% (layer 16, head 15); heads over 30%: 1
  ' Tower' -> ' E' strongest head 29% (layer 17, head 23); heads over 30%: 0
  ' Tower' -> 'iff' strongest head 66% (layer 28, head 27); heads over 30%: 8
  ' Tower' -> 'el' strongest head 75% (layer 1, head 3); heads over 30%: 5
  'el' -> ' E' strongest head 42% (layer 1, head 3); heads over 30%: 3
  'el' -> 'iff' strongest head 98% (layer 1, head 2); heads over 30%: 19

Eiffel hidden from later words: ' G' 1.6% ' T' 1.5% ' P' 1.3% ' K' 1.3% ' Prague' 1.3% ' B' 1.2% | ' Girona, in the autonomous community'
  The Tower is in the city of                ' London' 7.3% ' York' 2.2% ' Prague' 2.2%
  The tower is in the city of                ' P' 2.5% ' G' 2.1% ' T' 1.6%
  The Leaning Tower is in the city of        ' P' 93.6% '\n' 0.6% ' Florence' 0.3%
  The Space Needle is in the city of         ' Seattle' 98.0% ' Seat' 0.1% ',' 0.1%
  The Colosseum is in the city of            ' Rome' 98.0% ' Roma' 0.4% ' the' 0.2%

order tests
  The dog bit the man. Who was bitten? The       ' man' 78.5% ' dog' 15.0% ' answer' 5.2% || no order: ' States' 0.7% ' first' 0.5%
  The man bit the dog. Who was bitten? The       ' man' 54.4% ' dog' 42.4% ' answer' 2.4% || no order: ' States' 0.7% ' first' 0.5%
  Dog bites man. The victim is the               ' one' 13.1% ' man' 12.0% ' same' 4.8% || no order: ' States' 0.6% ' Arabia' 0.6%
  Man bites dog. The victim is the               ' dog' 27.1% ' one' 16.7% ' same' 2.6% || no order: ' States' 0.6% ' Arabia' 0.6%
  Anna is taller than Ben. The shorter one is    ' ' 59.8% ' Ben' 11.4% ' taller' 8.7% || no order: '://' 1.2% ' a' 0.8%
  Ben is taller than Anna. The shorter one is    ' ' 46.1% ' Anna' 23.2% ' taller' 6.3% || no order: '://' 1.2% ' a' 0.8%
  of city the in is Tower Eiffel The             '\n' 20.8% ' Paris' 12.0% ' E' 7.9% || no order: ' States' 0.7% ' first' 0.5%
  The Eiffel Tower is in the city of             ' Paris' 97.9% '\n' 0.2% '?\n' 0.1% || no order: ' the' 6.5% ' a' 2.4%

whole  97.9% Paris, top ' Paris' 98%
  MLP off on "Eiffel Tower" (4 pieces), layers 1-8             1.4% Paris, top ' the' 9%
  MLP off on "Eiffel Tower" (4 pieces), layers 9-16           67.5% Paris, top ' Paris' 67%
  MLP off on "Eiffel Tower" (4 pieces), layers 17-24          98.3% Paris, top ' Paris' 98%
  MLP off on "Eiffel Tower" (4 pieces), layers 25-32          98.4% Paris, top ' Paris' 98%
  MLP off on "Eiffel Tower" (4 pieces), layers 1-16            0.7% Paris, top ' the' 6%
  MLP off on "Eiffel Tower" (4 pieces), layers 17-32          98.4% Paris, top ' Paris' 98%
  MLP off on "Eiffel Tower" (4 pieces), layers 1-32            0.6% Paris, top ' the' 9%
  MLP off on "is in the city" (4 pieces), layers 1-8          50.4% Paris, top ' Paris' 50%
  MLP off on "is in the city" (4 pieces), layers 9-16         54.1% Paris, top ' Paris' 54%
  MLP off on "is in the city" (4 pieces), layers 17-24        94.8% Paris, top ' Paris' 95%
  MLP off on "is in the city" (4 pieces), layers 25-32        96.9% Paris, top ' Paris' 97%
  MLP off on "is in the city" (4 pieces), layers 1-16         14.6% Paris, top ' Paris' 15%
  MLP off on "is in the city" (4 pieces), layers 17-32        96.4% Paris, top ' Paris' 96%
  MLP off on "is in the city" (4 pieces), layers 1-32         22.8% Paris, top ' Paris' 23%
  MLP off on the last piece "of", layers 1-8                  95.4% Paris, top ' Paris' 95%
  MLP off on the last piece "of", layers 9-16                 84.1% Paris, top ' Paris' 84%
  MLP off on the last piece "of", layers 17-24                24.4% Paris, top ' Paris' 24%
  MLP off on the last piece "of", layers 25-32                21.0% Paris, top '\xa0' 78%
  MLP off on the last piece "of", layers 1-16                 21.0% Paris, top ' in' 22%
  MLP off on the last piece "of", layers 17-32                10.7% Paris, top '\xa0' 24%
  MLP off on the last piece "of", layers 1-32                  0.0% Paris, top '…\n' 56%
  "of" cannot see "Eiffel Tower", layers 1-8                  97.5% Paris, top ' Paris' 98%
  "of" cannot see "Eiffel Tower", layers 9-16                 95.8% Paris, top ' Paris' 96%
  "of" cannot see "Eiffel Tower", layers 17-24                90.6% Paris, top ' Paris' 91%
  "of" cannot see "Eiffel Tower", layers 25-32                97.8% Paris, top ' Paris' 98%
  "of" cannot see "Eiffel Tower", layers 1-16                 95.1% Paris, top ' Paris' 95%
  "of" cannot see "Eiffel Tower", layers 17-32                87.9% Paris, top ' Paris' 88%
  "of" cannot see "Eiffel Tower", layers 1-32                 74.6% Paris, top ' Paris' 75%
  "is in the city of" cannot see "Eiffel Tower", layers 1-16  37.1% Paris, top ' Paris' 37%
  "is in the city of" cannot see "Eiffel Tower", layers 17-32  75.5% Paris, top ' Paris' 76%
  "is in the city of" cannot see "Eiffel Tower", layers 1-32   0.4% Paris, top '\n' 2%

all attention off, sentences ending in "of":
  The Eiffel Tower is in the city of       ' the. The  to the. The '
  A cup of                                 ' the. The  to the. The '
  The capital of                           ' the. The  to the. The '
  I am thinking of                         ' the. The  to the. The '

```
