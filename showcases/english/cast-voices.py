# The airport lesson's three voices, designed with VoxCPM2 in VoiceStudio and saved there as voice profiles, so that
# voices.ts can clone every line from one fixed reference (a designed voice drifts from line to line; a cloned one
# does not). A role's description is read in character with a seed; the take is saved as a VoiceStudio profile
# ("Airport lesson · Amy", …) with its words as the transcript, and voice-cast.json records the profile.
#   ~/Desktop/VoiceStudio/.venv/bin/python -I showcases/english/cast-voices.py amy=22 you=33 pa=11
# Takes of a role are tried with several seeds first (the seeds are written next to each take in .scratch/airport-vox/cast
# by the trial script); VoiceStudio must be open with VoxCPM2 installed.
import sys, os, json, urllib.request
import requests

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
API = os.environ.get('VOICESTUDIO_URL', 'http://127.0.0.1:3900').rstrip('/')
TAKES = os.path.join(ROOT, '.scratch', 'airport-vox', 'cast')
CAST = os.path.join(HERE, 'voice-cast.json')
ROLES = {
    'amy': {
        'name': 'Airport lesson · Amy (check-in agent)',
        'description': 'A friendly British woman in her thirties, an airline check-in agent at a London airport. Warm, clear and professional voice, standard southern English accent, natural pace.',
        'text': "Good morning, and welcome to Heathrow. Could I see your passport, please? Lovely, thank you. You're all checked in, and boarding starts at ten past ten. Have a lovely flight!",
    },
    'you': {
        'name': 'Airport lesson · Traveller (model lines)',
        'description': 'A young British man in his twenties, a traveller at the airport. Clear, friendly and relaxed voice, standard southern English accent, natural pace.',
        'text': "Good morning. I'm flying to Lisbon today. Could I possibly have a window seat, please? And could you tell me what time boarding starts? Thank you very much.",
    },
    'pa': {
        'name': 'Airport lesson · Announcer',
        'description': 'A calm middle-aged British man, an airport public address announcer. Formal, clear and steady voice, standard English accent, measured pace.',
        'text': 'Good morning, ladies and gentlemen. This is an announcement for passengers on flight B A four seven two to Madrid. Please make your way to gate twelve, where boarding will begin shortly. Thank you.',
    },
}

def take(role, seed):
    """The role's reading with this seed: the trial's file when there is one, else spoken now."""
    os.makedirs(TAKES, exist_ok=True)
    f = os.path.join(TAKES, f'{role}-{seed}.wav')
    if not os.path.exists(f):
        r = ROLES[role]
        body = json.dumps({'model': 'voxcpm2', 'voice': 'default', 'input': r['text'], 'description': r['description'], 'seed': seed, 'response_format': 'wav'}).encode()
        req = urllib.request.Request(f'{API}/v1/audio/speech', data=body, headers={'Content-Type': 'application/json'})
        open(f, 'wb').write(urllib.request.urlopen(req, timeout=900).read())
    return f

cast = json.load(open(CAST)) if os.path.exists(CAST) else {'model': 'voxcpm2', 'voices': {}, 'seeds': {}}
for arg in sys.argv[1:]:
    role, seed = arg.split('=')
    seed = int(seed)
    r, f = ROLES[role], take(role, int(seed))
    old = cast['voices'].get(role)
    with open(f, 'rb') as audio:
        res = requests.post(f'{API}/profiles', data={'name': r['name'], 'ref_text': r['text'], 'language': 'English', 'kind': 'clone'}, files={'ref_audio': (os.path.basename(f), audio, 'audio/wav')}, timeout=120)
    res.raise_for_status()
    profile = res.json()['id']
    cast['voices'][role] = {'profile': profile, 'name': r['name'], 'seed': seed, 'description': r['description']}
    print(f'{role}: profile {profile} ({r["name"]}) from seed {seed}' + (f', replacing {old["profile"]}' if old else ''))
cast.setdefault('model', 'voxcpm2'); cast.setdefault('seeds', {})
json.dump(cast, open(CAST, 'w'), indent=1, ensure_ascii=False)
open(CAST, 'a').write('\n')
