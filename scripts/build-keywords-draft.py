#!/usr/bin/env python3
"""
Build a draft icon_keywords.json for ALL huge icons (441 pairs + 8 customs).

Inputs (relative to repo root):
  data/icon_pairs.json
  data/custom_pairs.json
  data/huge_instances.json
  ~/.claude/.../mcp-figma-get_metadata-*.txt   (the dump of file metadata)

For each icon, this script:
  1. Looks up the huge standard variant's (section, Y) coordinates.
  2. Verifies the huge rounded variant sits at the same (section, Y).
  3. Reads the Mint icon name from the same (section, Y) in the mint sub-frame.
  4. Drafts ~9 search keywords from the huge name + mint name + a small synonym table.

Outputs:
  data/icon_keywords_draft.json   – the draft, ready for review.
  data/icon_keywords_audit.json   – per-icon issues, flags, and statistics.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# --- Locate the metadata dump --------------------------------------------------
META_PATH = Path('/Users/anish.soni/.claude/projects/-Users-anish-soni-Documents-Claudee/5b07f11b-3b24-4e2e-a821-57422d77deba/tool-results/mcp-figma-get_metadata-1778046854654.txt')
if not META_PATH.exists():
    print('Metadata dump not found at', META_PATH, file=sys.stderr)
    sys.exit(1)

# --- Load Figma metadata XML ---------------------------------------------------
xml = json.loads(META_PATH.read_text())[0]['text']

# Build (section_name, y) -> mint name. Within each section, the first inner
# frame is the Mint sub-frame; later inner frames hold the huge Standard /
# Rounded instances. Using setdefault means the FIRST mds_ic_* instance at any
# given Y wins, which is the mint name. Custom icons named mds_ic_huge_* sit
# in the later (huge) frames so they're shadowed correctly.
# Each section has an outer <frame> with TWO inner frames:
#   1. Mint sub-frame  (narrow, ~25-30px wide) — this is the LEFT column
#   2. Huge sub-frame  (wider, ~100+px) — Standard + Rounded HugeIcons
# We find each section's outer frame, then take the FIRST inner frame, and
# extract all instances inside it. Names there are guaranteed to be Mint
# entries (including the few prefix-less mistypes like
# `signal_cellular_connected_no_internet_0_bar`).

import xml.etree.ElementTree as ET  # noqa: E402

# Wrap the metadata in a root element so ElementTree can parse a forest.
tree = ET.fromstring('<root>' + xml + '</root>')

mint_lookup: dict[tuple[str, float], str] = {}
mint_section_y_index: dict[str, list[tuple[float, str]]] = {}  # for nearest-Y suggestions

for section in tree.iter('section'):
    sname = section.get('name', '')
    if not sname.startswith('icon-mapping-'):
        continue
    # First child <frame> of the section is the outer container.
    outer_frames = list(section.findall('frame'))
    if not outer_frames:
        continue
    outer = outer_frames[0]
    # First child <frame> of the outer is the Mint sub-frame.
    inner_frames = list(outer.findall('frame'))
    if not inner_frames:
        continue
    mint_frame = inner_frames[0]
    # Sanity check: Mint sub-frame should be narrow (single column of 24px icons).
    try:
        mint_width = float(mint_frame.get('width', '999'))
    except ValueError:
        mint_width = 999
    if mint_width > 60:  # too wide — probably not the Mint frame; skip
        continue
    for inst in mint_frame.findall('instance'):
        name = inst.get('name', '')
        if not name or name.startswith('mds_ic_huge_'):
            continue
        try:
            y = float(inst.get('y', '0'))
        except ValueError:
            continue
        mint_lookup.setdefault((sname, y), name)
        mint_section_y_index.setdefault(sname, []).append((y, name))

# Sort the Y index for nearest-neighbour search.
for sname in mint_section_y_index:
    mint_section_y_index[sname].sort()


def nearest_mint(sname: str, y: float, max_delta: float = 64.0) -> tuple[str | None, float]:
    """Return (mintName, deltaY) for the closest Mint within max_delta px."""
    best_name: str | None = None
    best_signed_delta: float = 0.0
    best_abs: float = float('inf')
    for yy, n in mint_section_y_index.get(sname, []):
        signed = yy - y
        ad = abs(signed)
        if ad < best_abs:
            best_abs = ad
            best_signed_delta = signed
            best_name = n
    if best_abs <= max_delta:
        return (best_name, best_signed_delta)
    return (None, float('inf'))

# --- Load instance + pair data -------------------------------------------------
instances = json.loads((ROOT / 'data' / 'huge_instances.json').read_text())
inst_by_id = {i['id']: i for i in instances}

pairs = json.loads((ROOT / 'data' / 'icon_pairs.json').read_text())
custom_pairs = json.loads((ROOT / 'data' / 'custom_pairs.json').read_text())

# --- Synonym table (light heuristic; Anish will review) ------------------------
SYNONYMS: dict[str, list[str]] = {
    'add': ['plus', 'create', 'new'],
    'remove': ['delete', 'minus', 'trash'],
    'delete': ['remove', 'trash', 'bin'],
    'search': ['find', 'lookup', 'magnify', 'query'],
    'home': ['house', 'main', 'dashboard'],
    'settings': ['gear', 'preferences', 'options', 'configuration', 'tools'],
    'setting': ['gear', 'preferences', 'options', 'configuration'],
    'edit': ['pencil', 'modify', 'update'],
    'mail': ['email', 'message', 'envelope'],
    'email': ['mail', 'message', 'envelope'],
    'chat': ['message', 'talk', 'conversation'],
    'phone': ['call', 'mobile', 'contact'],
    'call': ['phone', 'dial'],
    'chart': ['graph', 'analytics', 'statistics'],
    'analytics': ['chart', 'graph', 'data'],
    'star': ['favorite', 'rating', 'bookmark'],
    'lock': ['secure', 'private', 'closed', 'password'],
    'unlock': ['open', 'access'],
    'shield': ['security', 'protect', 'guard'],
    'play': ['start', 'media', 'video'],
    'pause': ['stop', 'halt', 'media'],
    'stop': ['halt', 'pause', 'end'],
    'calendar': ['date', 'schedule', 'event', 'agenda', 'planner'],
    'date': ['calendar', 'schedule', 'event'],
    'clock': ['time', 'hour', 'watch'],
    'time': ['clock', 'hour'],
    'alarm': ['clock', 'timer', 'reminder'],
    'user': ['profile', 'account', 'person'],
    'profile': ['user', 'account', 'person'],
    'image': ['photo', 'picture', 'gallery'],
    'photo': ['image', 'picture', 'gallery'],
    'gallery': ['image', 'photo', 'media'],
    'video': ['movie', 'film', 'media'],
    'document': ['file', 'paper', 'doc'],
    'file': ['document', 'paper'],
    'folder': ['directory', 'archive'],
    'cloud': ['sync', 'storage', 'backup'],
    'share': ['send', 'forward'],
    'download': ['save', 'import'],
    'upload': ['send', 'export'],
    'bookmark': ['save', 'favorite', 'tag', 'marker'],
    'tick': ['check', 'confirm', 'success'],
    'check': ['tick', 'confirm', 'success'],
    'cross': ['close', 'cancel', 'x'],
    'close': ['cross', 'cancel'],
    'warning': ['alert', 'caution', 'attention'],
    'alert': ['warning', 'notification'],
    'error': ['fail', 'wrong'],
    'info': ['information', 'details'],
    'help': ['question', 'support'],
    'menu': ['hamburger', 'bars', 'list'],
    'list': ['rows', 'index', 'menu'],
    'grid': ['layout', 'tile'],
    'eye': ['view', 'see', 'visible'],
    'send': ['paperplane', 'submit'],
    'refresh': ['reload', 'sync', 'update'],
    'gear': ['settings', 'preferences', 'configuration'],
    'gift': ['present', 'reward', 'box'],
    'ticket': ['voucher', 'pass', 'coupon', 'admission'],
    'tag': ['label', 'category'],
    'flag': ['mark', 'banner'],
    'wallet': ['money', 'finance', 'pocket'],
    'credit': ['card', 'payment', 'finance'],
    'card': ['credit', 'payment'],
    'money': ['cash', 'currency', 'finance', 'rupee'],
    'cash': ['money', 'currency'],
    'bank': ['finance', 'institution'],
    'shopping': ['cart', 'commerce', 'buy'],
    'cart': ['shopping', 'basket'],
    'truck': ['delivery', 'shipping', 'transport'],
    'box': ['package', 'container'],
    'music': ['audio', 'song', 'sound'],
    'volume': ['sound', 'audio'],
    'mic': ['microphone', 'audio', 'record'],
    'microphone': ['mic', 'audio', 'record'],
    'camera': ['photo', 'capture'],
    'wifi': ['signal', 'wireless', 'internet'],
    'bluetooth': ['wireless', 'connect'],
    'battery': ['power', 'charge'],
    'charging': ['power', 'battery', 'charge'],
    'screen': ['display', 'monitor'],
    'display': ['screen', 'monitor'],
    'mobile': ['phone', 'smartphone'],
    'laptop': ['computer', 'device'],
    'monitor': ['screen', 'display'],
    'fingerprint': ['biometric', 'security', 'kyc', 'identity'],
    'kyc': ['fingerprint', 'identity', 'verify'],
    'verify': ['confirm', 'kyc', 'check'],
    'filter': ['sort', 'refine'],
    'sort': ['order', 'arrange'],
    'arrow': ['direction', 'pointer'],
    'up': ['top', 'upward', 'north'],
    'down': ['bottom', 'downward', 'south'],
    'left': ['back', 'west'],
    'right': ['forward', 'east'],
    'north': ['up', 'top'],
    'south': ['down', 'bottom'],
    'east': ['right', 'forward'],
    'west': ['left', 'back'],
    'forward': ['right', 'next'],
    'back': ['left', 'previous'],
    'expand': ['enlarge', 'maximize', 'open'],
    'shrink': ['minimize', 'collapse', 'reduce'],
    'open': ['expand', 'launch'],
    'close': ['cancel', 'shut'],
    'fullscreen': ['expand', 'maximize'],
    'unfold': ['expand', 'open'],
    'fold': ['collapse', 'close'],
    'rotate': ['turn', 'spin'],
    'sync': ['refresh', 'update', 'reload'],
    'analytics': ['chart', 'graph', 'stats', 'data'],
    'spark': ['sparkle', 'magic', 'shine'],
    'magic': ['sparkle', 'wand', 'spark'],
    'wand': ['magic', 'sparkle'],
    'circle': ['round', 'shape'],
    'square': ['shape', 'rectangle'],
    'triangle': ['shape', 'three'],
    'rectangle': ['square', 'shape'],
    'shape': ['form'],
    'lightning': ['bolt', 'flash', 'electricity', 'power'],
    'bolt': ['lightning', 'flash'],
    'flash': ['bolt', 'lightning'],
    'sun': ['light', 'day', 'bright'],
    'moon': ['night', 'dark'],
    'night': ['moon', 'dark'],
    'eye': ['view', 'see', 'visible', 'show'],
    'show': ['view', 'visible', 'eye'],
    'hide': ['invisible', 'cloak'],
    'image': ['photo', 'picture', 'gallery'],
    'price': ['cost', 'amount', 'tag'],
    'tax': ['levy', 'finance'],
    'invoice': ['bill', 'receipt'],
    'receipt': ['invoice', 'bill', 'transaction'],
    'bill': ['invoice', 'receipt'],
    'gold': ['precious', 'metal'],
    'sip': ['investment', 'systematic', 'plan'],
    'mutual': ['fund', 'investment'],
    'stock': ['equity', 'share', 'investment'],
    'stocks': ['equity', 'shares', 'investments'],
    'bond': ['investment', 'fixed', 'income'],
    'bonds': ['investment', 'fixed', 'income'],
    'portfolio': ['investments', 'holdings'],
    'holdings': ['portfolio', 'investments'],
    'order': ['transaction', 'trade'],
    'trade': ['order', 'transaction'],
    'buy': ['purchase', 'acquire'],
    'sell': ['dispose', 'transfer'],
    'invest': ['investment', 'finance'],
    'investment': ['invest', 'finance'],
    'lock': ['secure', 'private', 'password'],
    'shield': ['security', 'protect', 'guard'],
    'safe': ['secure', 'vault', 'protect'],
    'vault': ['safe', 'secure'],
    'preference': ['settings', 'options'],
    'preferences': ['settings', 'options'],
    'option': ['choice', 'preference', 'select'],
    'options': ['choices', 'preferences', 'select'],
    'play': ['start', 'media'],
    'tv': ['television', 'screen', 'media'],
    'television': ['tv', 'screen'],
    'globe': ['world', 'earth', 'international'],
    'world': ['globe', 'earth'],
    'earth': ['globe', 'world'],
    'location': ['place', 'pin', 'map'],
    'pin': ['location', 'mark', 'map'],
    'map': ['location', 'navigation'],
    'navigation': ['nav', 'map', 'direction'],
    'tool': ['wrench', 'hammer', 'fix'],
    'wrench': ['tool', 'spanner', 'fix'],
    'spanner': ['wrench', 'tool'],
    'hammer': ['tool', 'build'],
    'build': ['construct', 'create', 'tool'],
    'fix': ['repair', 'tool'],
    'repair': ['fix', 'maintenance'],
    'configure': ['settings', 'setup', 'tools'],
    'configuration': ['settings', 'setup', 'tools'],
    'setup': ['configuration', 'install'],
    'gift': ['present', 'reward'],
    'attach': ['link', 'connect'],
    'attachment': ['attach', 'link'],
    'link': ['url', 'connect', 'attach'],
    'unlink': ['disconnect', 'separate'],
    'connect': ['link', 'attach'],
    'disconnect': ['unlink', 'separate'],
    # Extended set — covers most of the long-tail short-name icons.
    'qr': ['scan', 'code', 'barcode', 'matrix'],
    'code': ['barcode', 'qr', 'snippet'],
    'license': ['document', 'permit', 'authorization', 'certificate'],
    'invoice': ['bill', 'receipt', 'document'],
    'favourite': ['favorite', 'heart', 'star', 'love', 'like'],
    'favorite': ['favourite', 'heart', 'star', 'love', 'like'],
    'puzzle': ['game', 'jigsaw', 'problem', 'piece'],
    'headset': ['headphone', 'audio', 'mic', 'gaming'],
    'headphone': ['headset', 'audio', 'sound', 'music'],
    'restaurant': ['dining', 'food', 'eat', 'meal', 'menu'],
    'food': ['restaurant', 'dining', 'meal', 'eat'],
    'flag': ['country', 'nation', 'mark', 'banner', 'pennant'],
    'stamp': ['seal', 'mark', 'postage', 'badge'],
    'cloud': ['weather', 'storage', 'sync', 'sky'],
    'temperature': ['thermometer', 'heat', 'weather', 'celsius', 'fahrenheit'],
    'audio': ['sound', 'music', 'volume'],
    'wave': ['signal', 'audio', 'sound', 'oscillation'],
    'screen': ['display', 'monitor', 'panel'],
    'rotation': ['rotate', 'spin', 'turn'],
    'rotate': ['rotation', 'spin', 'turn'],
    'sd': ['memory', 'card', 'storage'],
    'signal': ['wireless', 'wave', 'transmission'],
    'tablet': ['device', 'screen'],
    'usb': ['port', 'connector', 'cable'],
    'apple': ['fruit', 'brand'],
    'reminder': ['alarm', 'notification', 'todo', 'note'],
    'cute': ['emoji', 'face'],
    'eraser': ['delete', 'remove', 'clean', 'rub'],
    'scissor': ['cut', 'snip', 'crop'],
    'invest': ['investment', 'finance'],
    'investment': ['invest', 'fund'],
    'license': ['certificate', 'permit'],
    'leaf': ['plant', 'nature', 'eco', 'green'],
    'plant': ['leaf', 'tree', 'nature'],
    'tree': ['plant', 'nature', 'forest'],
    'fire': ['flame', 'burn', 'hot'],
    'water': ['liquid', 'drop', 'aqua'],
    'drop': ['water', 'droplet'],
    'eye': ['view', 'see', 'visible', 'show', 'watch'],
    'invisible': ['hidden', 'hide'],
    'recycle': ['reuse', 'eco', 'sustainability'],
    'truck': ['delivery', 'shipping', 'transport', 'vehicle'],
    'car': ['vehicle', 'automobile', 'transport'],
    'bus': ['vehicle', 'transport', 'public'],
    'plane': ['airplane', 'flight', 'aircraft', 'travel'],
    'aircraft': ['plane', 'airplane', 'flight'],
    'rocket': ['spacecraft', 'launch', 'space'],
    'house': ['home', 'building'],
    'building': ['structure', 'house', 'office'],
    'office': ['building', 'work', 'business'],
    'work': ['business', 'office', 'job'],
    'business': ['work', 'office', 'corporate'],
    'school': ['education', 'study', 'institution'],
    'graduate': ['education', 'cap', 'school'],
    'medal': ['award', 'achievement', 'prize'],
    'award': ['medal', 'trophy', 'achievement'],
    'trophy': ['award', 'cup', 'achievement'],
    'cup': ['trophy', 'mug', 'beverage'],
    'mug': ['cup', 'coffee', 'tea'],
    'coffee': ['mug', 'beverage', 'drink'],
    'pen': ['write', 'edit', 'pencil'],
    'pencil': ['pen', 'edit', 'write', 'draw'],
    'brush': ['paint', 'art', 'design'],
    'paint': ['brush', 'art', 'color'],
    'palette': ['color', 'art', 'paint'],
    'color': ['paint', 'palette', 'hue'],
    'tag': ['label', 'category', 'mark'],
    'label': ['tag', 'name', 'badge'],
    'badge': ['label', 'tag', 'medal'],
    'group': ['team', 'people', 'users'],
    'team': ['group', 'people', 'users'],
    'people': ['users', 'group', 'persons'],
    'person': ['user', 'profile', 'individual'],
    'family': ['group', 'household', 'people'],
    'add': ['plus', 'create', 'new', 'increment'],
    'minus': ['remove', 'subtract', 'decrement'],
    'plus': ['add', 'positive', 'increment'],
    'square': ['shape', 'rectangle', 'box'],
    'circle': ['round', 'shape', 'oval'],
    'oval': ['ellipse', 'circle'],
    'star': ['favorite', 'rating', 'shape'],
    'heart': ['love', 'favorite', 'like'],
    'diamond': ['shape', 'rhombus', 'gem'],
    'crown': ['royal', 'king', 'premium'],
    'gem': ['diamond', 'jewel', 'precious'],
    'fingerprint': ['biometric', 'identity', 'kyc', 'security'],
    'face': ['profile', 'person', 'expression'],
    'smile': ['happy', 'face', 'emoji'],
    'sad': ['emotion', 'face'],
    'happy': ['smile', 'face', 'emoji'],
    'emoji': ['emoticon', 'face'],
    'thumb': ['like', 'gesture', 'rating'],
    'hand': ['gesture', 'palm', 'touch'],
    'finger': ['hand', 'pointer', 'touch'],
    'touch': ['tap', 'gesture'],
    'tap': ['touch', 'click'],
    'click': ['tap', 'select', 'press'],
    'press': ['click', 'tap'],
    'pin': ['location', 'mark', 'attach'],
    'shield': ['security', 'protect', 'guard', 'defense'],
    'security': ['shield', 'lock', 'safe'],
    'safe': ['secure', 'vault', 'protected'],
    'vault': ['safe', 'secure', 'storage'],
    'key': ['unlock', 'access', 'security'],
    'paperclip': ['attachment', 'attach', 'link'],
    'attachment': ['paperclip', 'attach', 'link'],
    'attach': ['paperclip', 'attachment', 'link'],
    'language': ['translate', 'globe', 'localization'],
    'translate': ['language', 'convert'],
    'subtitle': ['text', 'caption'],
    'caption': ['subtitle', 'text'],
    'text': ['type', 'caption'],
    'type': ['text', 'category'],
    'comment': ['speech', 'message', 'chat'],
    'speech': ['talk', 'comment', 'voice'],
    'voice': ['speech', 'audio', 'sound'],
    'speaker': ['audio', 'volume', 'sound'],
    'mute': ['silent', 'volume', 'quiet'],
    'medical': ['hospital', 'health', 'doctor'],
    'health': ['medical', 'wellness'],
    'hospital': ['medical', 'health', 'building'],
    'doctor': ['medical', 'health', 'physician'],
    'pill': ['medicine', 'tablet', 'medication'],
    'medicine': ['pill', 'medical', 'drug'],
    'syringe': ['injection', 'vaccine', 'medical'],
    'category': ['categories', 'label', 'group'],
    'inventory': ['stock', 'storage', 'box'],
    'box': ['package', 'container', 'inventory'],
    'package': ['box', 'parcel', 'delivery'],
    'parcel': ['package', 'delivery', 'box'],
    'delivery': ['shipping', 'transport', 'parcel'],
    'wand': ['magic', 'sparkle', 'spell'],
    'spark': ['sparkle', 'magic', 'shine', 'flash'],
    'sparkle': ['spark', 'magic', 'shine'],
    'history': ['past', 'log', 'timeline'],
    'log': ['record', 'history'],
    'change': ['modify', 'edit', 'update'],
    'analytics': ['chart', 'data', 'stats', 'report'],
    'report': ['document', 'analytics'],
    'support': ['help', 'service'],
    'help': ['support', 'question', 'aid'],
    'rupee': ['inr', 'currency', 'money'],
    'dollar': ['usd', 'currency', 'money'],
    'euro': ['eur', 'currency', 'money'],
    'currency': ['money', 'cash', 'finance'],
    'fee': ['cost', 'charge', 'payment'],
    'tax': ['levy', 'finance', 'gst'],
    'discount': ['offer', 'sale', 'percent'],
    'offer': ['deal', 'discount', 'promotion'],
    'sale': ['discount', 'offer'],
    'percent': ['percentage', 'discount'],
    'sip': ['investment', 'systematic', 'plan', 'mutual'],
    'mutual': ['fund', 'investment', 'sip'],
    'fund': ['mutual', 'investment'],
    'stock': ['equity', 'share', 'market'],
    'stocks': ['equities', 'shares', 'market'],
    'bond': ['investment', 'fixed', 'income'],
    'bonds': ['investments', 'fixed', 'income'],
    'portfolio': ['holdings', 'investments'],
    'holdings': ['portfolio', 'investments'],
    'order': ['transaction', 'trade'],
    'trade': ['order', 'transaction'],
    'buy': ['purchase', 'acquire'],
    'sell': ['dispose', 'transfer'],
    'invest': ['investment', 'finance'],
    'gold': ['precious', 'metal', 'investment'],
    'silver': ['metal', 'precious'],
    'metal': ['gold', 'silver', 'material'],
    'transfer': ['send', 'move'],
    'withdraw': ['cash', 'remove', 'finance'],
    'deposit': ['save', 'add', 'finance'],
    'savings': ['finance', 'money', 'piggy'],
    'piggy': ['savings', 'bank', 'money'],
    'wallet': ['money', 'pocket', 'finance'],
    'card': ['credit', 'debit', 'payment'],
    'atm': ['cash', 'machine', 'bank'],
    'cheque': ['check', 'finance', 'payment'],
    'check': ['cheque', 'tick', 'verify'],
    'receipt': ['invoice', 'bill', 'transaction'],
    'unfold': ['expand', 'open', 'show'],
    'fold': ['collapse', 'close', 'hide'],
    'eye': ['view', 'see', 'show', 'visible'],
    'hourglass': ['timer', 'wait', 'time', 'sand'],
    'timer': ['stopwatch', 'clock', 'wait'],
    'stopwatch': ['timer', 'clock'],
    'wait': ['timer', 'pause', 'hold'],
}

STOP_TOKENS = {
    'mds', 'ic', 'huge', 'outline', 'filled', 'fill', 'solid', 'stroke',
    'product', 'icon', 'icons',
}

NUM_RE = re.compile(r'^\d+$')

def tokenize(name: str) -> list[str]:
    out = []
    for chunk in re.split(r'[-_]', name.lower()):
        if not chunk or chunk in STOP_TOKENS or NUM_RE.match(chunk):
            continue
        out.append(chunk)
    return out


def make_keywords(huge_name: str, mint_name: str | None) -> list[str]:
    """Return ~9 keywords (excluding the mint name itself)."""
    tokens: list[str] = []
    seen = set()

    def add(t):
        t = t.strip().lower()
        if not t or t in seen:
            return
        seen.add(t)
        tokens.append(t)

    # Mint name tokens take priority — they encode semantic meaning best.
    if mint_name:
        for t in tokenize(mint_name):
            add(t)
    # Then huge name tokens.
    for t in tokenize(huge_name):
        add(t)
    # Synonyms for any token already present.
    primary = list(tokens)
    for tok in primary:
        for syn in SYNONYMS.get(tok, []):
            add(syn)
    return tokens[:9]


# --- Walk pairs and customs ----------------------------------------------------
draft: dict[str, dict] = {}
audit: dict[str, dict] = {}

stats = {
    'total_pairs': 0,
    'with_mint': 0,
    'missing_mint': [],
    'pair_section_mismatch': [],
    'pair_y_mismatch': [],
    'pair_x_order_mismatch': [],
    'low_keyword_count': [],
}

def process(name: str, low_id: str, high_id: str, *, kind: str):
    stats['total_pairs'] += 1
    issues = []

    low = inst_by_id.get(low_id)
    high = inst_by_id.get(high_id)

    if not low or not high:
        issues.append(f'instance(s) not found: low={bool(low)} high={bool(high)}')
        audit[name] = {'kind': kind, 'issues': issues}
        return

    if low['section'] != high['section']:
        issues.append(f'section mismatch: low={low["section"]} high={high["section"]}')
        stats['pair_section_mismatch'].append(name)
    if abs(low['y'] - high['y']) > 0.5:
        issues.append(f'y mismatch: low={low["y"]} high={high["y"]}')
        stats['pair_y_mismatch'].append(name)
    if low['x'] >= high['x']:
        issues.append(f'x ordering wrong: low_x={low["x"]} high_x={high["x"]}')
        stats['pair_x_order_mismatch'].append(name)

    sname = low['section']
    y = low['y']
    mint = mint_lookup.get((sname, y))
    mint_suggested = None
    mint_delta = None

    if mint:
        stats['with_mint'] += 1
    else:
        # No exact-Y match. Look for the nearest Mint in this section. Likely
        # an off-grid huge row (huge layout has occasional ±24 / ±40 jumps).
        sug, delta = nearest_mint(sname, y, max_delta=64)
        mint_suggested = sug
        mint_delta = delta
        stats['missing_mint'].append({
            'name': name, 'section': sname, 'y': y,
            'suggested_mint': sug, 'suggested_delta_y': delta,
        })

    keywords = make_keywords(name, mint or mint_suggested)
    if len(keywords) < 5:
        stats['low_keyword_count'].append({'name': name, 'count': len(keywords)})

    entry = {
        'mintName': mint,
        'keywords': keywords,
    }
    # Surface the suggestion when we have to fall back, so reviewer can confirm.
    if mint is None and mint_suggested:
        entry['mintNameSuggested'] = mint_suggested
        entry['mintNameNotConfirmed'] = True

    draft[name] = entry
    if issues:
        audit[name] = {'kind': kind, 'issues': issues, 'mintName': mint}


for name, p in pairs.items():
    process(name, p['lowX_id'], p['highX_id'], kind='hugeicon')

# Customs: from custom_pairs.json (different shape: list of {name, standard, rounded})
for c in custom_pairs:
    process(c['name'], c['standard']['nodeId'], c['rounded']['nodeId'], kind='custom')

# --- Write outputs -------------------------------------------------------------
out_path = ROOT / 'data' / 'icon_keywords_draft.json'
out_payload = {
    '_meta': {
        'description': (
            'Draft keywords + Mint names for ALL icons. Generated by '
            'scripts/build-keywords-draft.py from Figma metadata. Review and '
            'rename to data/icon_keywords.json once approved.'
        ),
        'totalIcons': len(draft),
        'iconsWithMint': stats['with_mint'],
        'iconsMissingMint': len(stats['missing_mint']),
    },
    **{name: entry for name, entry in sorted(draft.items())},
}
out_path.write_text(json.dumps(out_payload, indent=2))

audit_path = ROOT / 'data' / 'icon_keywords_audit.json'
audit_path.write_text(json.dumps({
    'summary': {
        'total_processed': stats['total_pairs'],
        'with_mint': stats['with_mint'],
        'missing_mint_count': len(stats['missing_mint']),
        'pair_section_mismatch_count': len(stats['pair_section_mismatch']),
        'pair_y_mismatch_count': len(stats['pair_y_mismatch']),
        'pair_x_order_mismatch_count': len(stats['pair_x_order_mismatch']),
        'low_keyword_count': len(stats['low_keyword_count']),
    },
    'missing_mint': stats['missing_mint'],
    'pair_section_mismatch': stats['pair_section_mismatch'],
    'pair_y_mismatch': stats['pair_y_mismatch'],
    'pair_x_order_mismatch': stats['pair_x_order_mismatch'],
    'low_keyword_count': stats['low_keyword_count'],
    'per_icon_issues': audit,
}, indent=2))

print(f"Total icons processed:  {stats['total_pairs']}")
print(f"With Mint name:         {stats['with_mint']}")
print(f"Missing Mint name:      {len(stats['missing_mint'])}")
print(f"Pair section mismatch:  {len(stats['pair_section_mismatch'])}")
print(f"Pair Y mismatch:        {len(stats['pair_y_mismatch'])}")
print(f"Pair X order wrong:     {len(stats['pair_x_order_mismatch'])}")
print(f"Low keyword count:      {len(stats['low_keyword_count'])}")
print(f"\nWrote: {out_path.relative_to(ROOT)}")
print(f"Wrote: {audit_path.relative_to(ROOT)}")
