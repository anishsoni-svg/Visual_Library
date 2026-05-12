// gen-keywords.mjs
// Generates 20 fintech-relevant keywords per icon and writes:
//   data/icon_keywords.json  — machine-readable, feeds manifest + search
//   data/icon_rules.md       — human-readable reference grouped by category
//
// Keyword slot layout per icon (all 20):
//   [0]        mintName (MDS/Mint Design System name)
//   [1-2]      icon-name-derived words (cleaned from kebab/snake)
//   [3-5]      icon-specific overrides (from ICON_OVERRIDES below)
//   [6-19]     category fintech pool, shuffled to fill remaining slots
//   → deduplicated, lowercased, trimmed to exactly 20

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'site/manifest.json'), 'utf8'));
const existing = JSON.parse(fs.readFileSync(path.join(root, 'data/icon_keywords.json'), 'utf8'));

// ─── Per-category fintech vocabulary pools ────────────────────────────────────
// Each pool has 30-40 terms; we pick from them to fill keyword slots after
// mintName + name-derived + icon-specific overrides.

const CATEGORY_POOLS = {

  'Arrows': [
    'price movement', 'directional', 'market trend', 'up/down', 'portfolio direction',
    'return indicator', 'NAV change', 'bullish', 'bearish', 'sort order',
    'navigation', 'scroll', 'expand', 'collapse', 'swipe',
    'P&L direction', 'index movement', 'stock tick', 'order flow', 'carousel',
    'pagination', 'back', 'forward', 'drill down', 'breadcrumb',
    'chart axis', 'data sort', 'price tick', 'yield direction', 'spread',
  ],

  'Charts': [
    'portfolio analytics', 'returns chart', 'SIP performance', 'NAV graph',
    'P&L chart', 'XIRR', 'CAGR', 'market trend', 'stock chart',
    'candlestick', 'line chart', 'bar chart', 'sector allocation',
    'asset allocation', 'holdings breakdown', 'gain/loss chart',
    'market cap chart', 'index performance', 'benchmark comparison',
    'mutual fund performance', 'ETF chart', 'bond yield curve',
    'intraday chart', 'historical returns', 'risk meter',
    'volatility', 'drawdown', 'rolling returns', 'analytics', 'insights',
  ],

  'Communication': [
    'support chat', 'customer care', 'KYC query', 'order notification',
    'price alert', 'SIP reminder', 'payment alert', 'transaction notification',
    'market news', 'research report', 'fund update', 'dividend announcement',
    'account alert', 'push notification', 'email communication',
    'helpdesk', 'grievance', 'SEBI complaint', 'broker communication',
    'nominee notification', 'mandate alert', 'autopay reminder',
    'statement delivery', 'tax document', 'CAS statement',
    'fund manager update', 'portfolio insight', 'news feed', 'market buzz', 'investor update',
  ],

  'Devices': [
    'mobile app', 'trading terminal', 'biometric login', 'device verification',
    'OTP device', 'authenticator', 'mobile banking', 'app notification',
    'screen lock', 'device trust', 'battery status', 'connectivity',
    'Bluetooth payment', 'NFC payment', 'tap to pay', 'wearable',
    'smart watch trading', 'laptop access', 'desktop platform',
    'two-factor auth', 'remote access', 'session management',
    'device limit', 'security device', 'network status', 'signal strength',
    'USB token', 'hardware token', 'GPS location', 'location verification', 'KYC device',
  ],

  'Edit & Tools': [
    'edit order', 'modify SIP', 'update nominee', 'change mandate',
    'edit profile', 'update bank', 'edit watchlist', 'rename folio',
    'copy ISIN', 'copy UPI ID', 'filter holdings', 'sort portfolio',
    'search stocks', 'search funds', 'AI recommendation', 'smart filter',
    'preference settings', 'tax settings', 'dividend option', 'growth option',
    'copyright', 'SEBI registration', 'regulatory', 'tool', 'utility',
    'calculator', 'SIP calculator', 'returns estimator', 'goal planner', 'risk profiler',
  ],

  'Files & Folders': [
    'account statement', 'P&L statement', 'tax P&L', 'capital gains statement',
    'CAS statement', 'portfolio report', 'trade confirmation', 'contract note',
    'fund factsheet', 'KYC document', 'PAN card', 'Aadhaar upload',
    'bank statement', 'cancelled cheque', 'NACH mandate', 'folio statement',
    'annual report', 'scheme document', 'SID', 'KIM', 'offer document',
    'attachment', 'upload document', 'download report', 'cloud backup',
    'data export', 'JSON export', 'CSV download', 'archive', 'document vault',
  ],

  'Layout': [
    'dashboard layout', 'portfolio view', 'watchlist layout', 'grid view',
    'list view', 'holdings layout', 'market depth', 'order book layout',
    'option chain', 'expanded view', 'collapsed view', 'sidebar navigation',
    'tab layout', 'bottom sheet', 'widget layout', 'card layout',
    'fullscreen chart', '3D view', 'split screen', 'column layout',
    'row layout', 'frame', 'window', 'panel', 'dock',
    'nav rail', 'app shell', 'home screen', 'discover feed', 'detail view',
  ],

  'Misc': [
    'Groww app', 'fintech', 'investing', 'trading', 'wealth management',
    'financial services', 'stock market', 'mutual funds', 'portfolio',
    'SIP', 'lumpsum', 'NAV', 'XIRR', 'CAGR', 'returns',
    'P&L', 'holdings', 'watchlist', 'order', 'transaction',
    'UPI', 'payment', 'KYC', 'SEBI', 'NSE', 'BSE',
    'demat', 'broker', 'AMC', 'ETF', 'bonds', 'FnO',
  ],

  'Money': [
    'rupee', 'INR', 'currency', 'investment amount', 'transaction value',
    'SIP amount', 'lumpsum', 'NAV', 'portfolio value', 'total returns',
    'P&L', 'XIRR', 'CAGR', 'dividend', 'capital gains', 'LTCG', 'STCG',
    'wallet balance', 'Groww Pay', 'UPI', 'bank transfer', 'NEFT', 'RTGS',
    'ATM withdrawal', 'payment', 'settlement', 'brokerage', 'STT', 'GST',
    'tax', 'TDS', 'redemption amount', 'credit limit', 'loan amount', 'EMI',
  ],

  'Products': [
    'Groww product', 'investment product', 'equity', 'mutual funds', 'ETF',
    'bonds', 'FnO', 'US stocks', 'loans', 'credit', 'Groww Pay',
    'SIP', 'lumpsum', 'portfolio', 'holdings', 'watchlist',
    'market depth', 'option chain', 'strategy basket', 'DLL',
    'unlisted shares', 'fixed income', 'buy', 'sell', 'order',
    'P&L', 'returns', 'NAV', 'XIRR', 'product navigation', 'product tile',
  ],

  'Security': [
    'account security', 'login protection', 'two-factor auth', 'biometric',
    'PIN', 'MPIN', 'password', 'OTP', 'KYC verified', 'safe transaction',
    'encrypted', 'SEBI regulated', 'CDSL verified', 'NSDL', 'trusted',
    'nominee', 'data privacy', 'fraud prevention', 'risk warning',
    'market risk disclaimer', 'SEBI warning', 'investment risk',
    'safe box', 'vault', 'secure transfer', 'verified account',
    'identity verification', 'document lock', 'session lock', 'logout',
  ],

  'Shapes': [
    'UI element', 'indicator', 'status dot', 'selection', 'toggle',
    'checkbox', 'radio button', 'badge', 'tag', 'pill',
    'progress ring', 'loading circle', 'completion circle', 'risk circle',
    'rating', 'score indicator', 'donut chart', 'pie chart',
    'portfolio allocation', 'sector bubble', 'asset dot', 'notification dot',
    'unread badge', 'alert dot', 'verified badge', 'new badge',
    'star rating', 'fund rating', 'CRISIL rating', 'risk label', 'category badge',
  ],

  'Status': [
    'order status', 'transaction status', 'KYC status', 'payment status',
    'SIP status', 'mandate status', 'verification status', 'delivery status',
    'order confirmed', 'order rejected', 'order pending', 'order executed',
    'payment success', 'payment failed', 'payment pending',
    'KYC approved', 'KYC rejected', 'KYC under review',
    'SIP active', 'SIP paused', 'SIP cancelled',
    'alert', 'warning', 'error', 'success', 'info',
    'SEBI alert', 'risk warning', 'market halt', 'circuit breaker', 'account blocked',
  ],

  'Symbols': [
    'rupee symbol', 'percentage', 'at sign', 'UPI ID', 'email address',
    'interest rate', 'return percentage', 'XIRR', 'CAGR', 'NAV',
    'P&L percentage', 'minus', 'debit', 'subtraction', 'expense ratio',
    'TER', 'exit load', 'brokerage percentage', 'STT rate', 'GST',
    'pathfinder', 'boolean', 'logic', 'formula', 'calculation',
    'math', 'operator', 'symbol', 'notation', 'label',
  ],

  'Time & Calendar': [
    'SIP date', 'SIP schedule', 'investment date', 'order time',
    'market hours', 'trading session', 'pre-market', 'post-market',
    'settlement date', 'T+1', 'T+2', 'ex-dividend date', 'record date',
    'NFO period', 'IPO date', 'lock-in period', 'maturity date',
    'redemption date', 'mandate date', 'EMI date', 'due date',
    'financial year', 'tax deadline', 'ELSS lock-in', 'calendar',
    'reminder', 'alarm', 'schedule', 'time stamp', 'expiry date',
  ],

  'Travel': [
    'home screen', 'portfolio home', 'discover', 'explore products',
    'financial journey', 'investment goal', 'destination goal',
    'gift', 'reward', 'cashback', 'referral', 'promotion',
    'flag', 'country', 'international investment', 'US stocks', 'global',
    'carousel', 'banner', 'promo card', 'offer', 'featured',
    'location', 'branch', 'KYC centre', 'ATM locator', 'bank locator',
    'navigate', 'map', 'directions', 'horizontal scroll', 'vertical scroll',
  ],

  'Users': [
    'investor profile', 'account', 'KYC', 'PAN', 'Aadhaar',
    'verified investor', 'demat holder', 'nominee', 'joint holder',
    'family account', 'multiple accounts', 'account switch',
    'identity card', 'CKYC', 'CAMS KRA', 'SEBI registered',
    'risk profile', 'investor category', 'retail investor', 'HNI',
    'user authentication', 'login', 'logout', 'profile settings',
    'contact details', 'bank linked', 'UPI linked', 'mandate registered',
  ],

};

// ─── Per-icon overrides ───────────────────────────────────────────────────────
// For icons with specific, non-obvious fintech use cases. These are inserted
// AFTER the mintName and BEFORE the category pool fill.
// Format: iconName → array of 3-8 specific keywords

const ICON_OVERRIDES = {

  // Arrows
  'arrow-down-01':  ['price drop', 'bearish', 'negative return', 'sell signal', 'market fall'],
  'arrow-up-01':    ['price rise', 'bullish', 'positive return', 'buy signal', 'market rally'],
  'arrow-down-02':  ['price drop', 'decline', 'lower NAV', 'negative P&L', 'downtrend'],
  'arrow-up-02':    ['price rise', 'gain', 'higher NAV', 'positive P&L', 'uptrend'],
  'arrow-left-01':  ['back navigation', 'previous screen', 'go back', 'breadcrumb'],
  'arrow-right-01': ['next screen', 'proceed', 'go forward', 'CTA arrow', 'link'],
  'arrow-left-02':  ['back', 'previous', 'step back', 'undo navigation'],
  'arrow-right-02': ['next', 'forward', 'proceed', 'drill in'],
  'mds_ic_huge_expand':    ['expand row', 'option chain expand', 'portfolio detail', 'show more'],
  'mds_ic_huge_collapse':  ['collapse row', 'minimize', 'hide detail', 'fold'],
  'mds_ic_huge_optionchain': ['option chain', 'double chevron', 'FnO', 'strike expand', 'options trading', 'derivatives'],
  'mds_ic_huge_expanded_layout': ['layout toggle', 'expanded view', 'option chain layout', 'full view'],
  'mds_ic_huge_product_unfold_more': ['show more', 'unfold', 'product card expand', 'read more'],

  // Charts
  'activity-spark': ['sparkline', 'mini chart', 'price trend', 'inline chart', 'watchlist chart'],
  'analytics-01':   ['portfolio analytics', 'performance report', 'returns analysis', 'P&L report'],
  'chart-01':       ['line chart', 'portfolio performance', 'NAV trend', 'returns graph'],
  'chart-02':       ['bar chart', 'sector allocation', 'asset breakdown', 'comparison chart'],
  'chart-03':       ['pie chart', 'portfolio allocation', 'donut chart', 'sector split'],
  'chart-04':       ['area chart', 'cumulative returns', 'wealth growth', 'SIP growth'],
  'adjust-position':['order adjustment', 'position sizing', 'lot size', 'quantity edit'],
  'mds_ic_huge_product_marketdepth': ['market depth', 'bid ask', 'order book', 'liquidity', 'FnO depth'],

  // Money
  'mds_ic_rupee':   ['rupee icon', 'INR', 'currency symbol', 'amount', 'investment value', 'portfolio value'],
  'wallet-01':      ['Groww Pay', 'digital wallet', 'wallet balance', 'UPI', 'payment'],
  'wallet-03':      ['wallet', 'balance', 'Pay', 'money stored', 'credit balance'],
  'bank':           ['bank account', 'IFSC', 'account number', 'bank linked', 'NEFT', 'RTGS'],
  'coins-02':       ['SIP coins', 'recurring investment', 'coin savings', 'small investment', 'micro-SIP'],
  'dollar-01':      ['US dollar', 'USD', 'US stocks', 'international', 'foreign investment'],
  'dollar-circle':  ['dollar', 'USD', 'US market', 'forex', 'international fund'],
  'dollar-square':  ['dollar', 'US stocks', 'USD amount', 'global investment'],
  'atm-02':         ['ATM', 'cash withdrawal', 'bank machine', 'debit card', 'withdrawal'],
  'invoice-03':     ['invoice', 'billing', 'receipt', 'transaction record', 'EMI invoice'],
  'tax-01':         ['tax P&L', 'capital gains tax', 'LTCG', 'STCG', 'ELSS', 'tax saving'],
  'tax-02':         ['tax filing', 'income tax', 'TDS', 'tax document', 'ITR'],
  'payment-01':     ['payment', 'UPI payment', 'online payment', 'transaction', 'pay now'],
  'gold-01':        ['gold investment', 'digital gold', 'sovereign gold bond', 'SGB', 'gold ETF'],

  // Products (all Groww-custom)
  'mds_ic_huge_product__mf':       ['mutual funds', 'AMC', 'NAV', 'SIP', 'lumpsum', 'folio', 'scheme'],
  'mds_ic_huge_product_stocks':    ['equity', 'NSE', 'BSE', 'share price', 'demat', 'delivery', 'intraday'],
  'mds_ic_huge_product_etf':       ['ETF', 'exchange traded fund', 'index ETF', 'NIFTY ETF', 'passive'],
  'mds_ic_huge_product_bonds':     ['bonds', 'fixed income', 'NCD', 'G-sec', 'yield', 'coupon', 'maturity'],
  'mds_ic_huge_product_fno':       ['FnO', 'futures', 'options', 'derivatives', 'FnO', 'lot size', 'expiry', 'open interest'],
  'mds_ic_huge_product_us_stocks': ['US stocks', 'NYSE', 'NASDAQ', 'international', 'USD', 'LRS', 'foreign'],
  'mds_ic_huge_product_loans':     ['personal loan', 'loan on MF', 'credit', 'EMI', 'NBFC', 'disbursement'],
  'mds_ic_huge_product_pay':       ['Groww Pay', 'UPI', 'payments', 'send money', 'bill pay', 'recharge'],
  'mds_ic_huge_product_dll':       ['DLL', 'day limit loan', 'intraday loan', 'margin', 'leverage', 'HDFC', 'safe exit'],
  'mds_ic_huge_product_strategy':  ['strategy', 'basket', 'thematic investing', 'smallcase', 'curated portfolio'],
  'mds_ic_huge_product_unlisted_icon': ['unlisted shares', 'pre-IPO', 'startup equity', 'unlisted market'],
  'mds_ic_huge_product_stocks_sip':['stocks SIP', 'equity SIP', 'recurring buy', 'systematic equity'],
  'mds_ic_stocks_sip_v3':          ['stocks SIP', 'SIP equity', 'auto-invest', 'recurring stock buy'],
  'mds_ic_huge_product_buy':       ['buy order', 'purchase', 'invest', 'long position', 'buy equity'],
  'mds_ic_huge_product_sell':      ['sell order', 'redeem', 'exit position', 'liquidate', 'sell equity'],
  'mds_ic_huge_product_search':    ['search stocks', 'search funds', 'discover', 'find investment', 'lookup'],
  'mds_ic_huge_stocks':            ['stocks', 'equity', 'share market', 'stock investment', 'NIFTY'],
  'mds_ic_dll_fill':               ['DLL active', 'intraday limit', 'HDFC DLL', 'credit line active', 'safe exit'],
  'mds_ic_huge_sort':              ['sort', 'order by', 'rank', 'filter order', 'table sort', 'watchlist sort'],
  'gr-1':                          ['Groww', 'brand', 'logo', 'internal', 'custom'],

  // Status
  'checkmark-circle-01': ['order confirmed', 'payment success', 'KYC approved', 'SIP active', 'verified'],
  'checkmark-circle-02': ['confirmation', 'success', 'completed order', 'mandate active', 'done'],
  'cancel-circle':       ['order rejected', 'payment failed', 'cancel SIP', 'delete', 'close'],
  'cancel-01':           ['dismiss', 'close modal', 'cancel order', 'clear', 'exit'],
  'alert-circle':        ['error', 'order failed', 'payment error', 'KYC error', 'invalid'],
  'alert-02':            ['warning', 'risk warning', 'market risk', 'SEBI disclaimer', 'caution'],
  'information-circle':  ['info', 'help tooltip', 'fund info', 'scheme detail', 'disclosure'],
  'information-square':  ['info box', 'advisory', 'regulatory note', 'SEBI info', 'disclaimer'],
  'tick-double-02':      ['double confirmed', 'delivered', 'seen', 'received', 'both ticks'],
  'security-warning':    ['security alert', 'fraud warning', 'suspicious activity', 'risk alert', 'SEBI warning'],
  'loading-01':          ['processing order', 'transaction processing', 'loading portfolio', 'fetching data'],

  // Security
  'shield-01':           ['account protection', 'secure investment', 'SEBI regulated', 'verified', 'trusted'],
  'circle-lock-check-02':['authenticated', 'verified login', 'secure session', '2FA confirmed'],
  'circle-unlock-01':    ['unlocked', 'access granted', 'open', 'unprotected'],
  'safe-box':            ['investment vault', 'secure holdings', 'protected assets', 'safe storage'],
  'square-lock-02':      ['locked account', 'blocked', 'restricted', 'frozen funds'],
  'security-warning':    ['security risk', 'account risk', 'fraud alert', 'phishing warning'],

  // Users
  'user':                ['investor profile', 'my account', 'logged in user', 'demat holder'],
  'user-check-01':       ['KYC verified', 'CKYC done', 'identity verified', 'nominee added'],
  'user-multiple':       ['joint account', 'family account', 'multiple holders', 'co-investor'],
  'identity-card':       ['PAN card', 'Aadhaar', 'KYC document', 'CKYC', 'identity proof'],
  'shield-user':         ['account security', 'secure profile', 'protected account', '2FA user'],
  'user-circle':         ['avatar', 'profile picture', 'account icon', 'user badge'],

  // Communication
  'notification-01':     ['price alert', 'SIP reminder', 'payment due', 'market news', 'order update'],
  'notification-02':     ['bell notification', 'push alert', 'news notification', 'fund update'],
  'bubble-chat':         ['support chat', 'customer care', 'helpdesk', 'query', 'chat support'],
  'bubble-chat-question':['FAQ', 'help', 'query', 'ask question', 'investor support'],
  'call':                ['call support', 'customer care number', 'helpline', 'phone support'],
  'mail-01':             ['email statement', 'account email', 'communication', 'newsletter'],
  'mail-02':             ['email', 'contact', 'correspondence', 'tax mail', 'statement email'],
  'share-01':            ['share portfolio', 'refer a friend', 'referral', 'social share'],

  // Time & Calendar
  'alarm-clock':         ['SIP reminder', 'payment due alert', 'market open', 'price alarm'],
  'calendar-03':         ['SIP date', 'investment schedule', 'mandate date', 'expiry calendar'],
  'calendar-04':         ['calendar', 'date picker', 'schedule', 'financial year', 'ex-date'],
  'clock-01':            ['market hours', 'order time', 'T+1', 'settlement time', 'session'],
  'clock-02':            ['time stamp', 'order placed time', 'market session', 'trading hours'],

  // Travel
  'home-11':             ['home screen', 'portfolio home', 'dashboard', 'main screen'],
  'flag-02':             ['country', 'US market', 'international', 'global fund', 'flag'],
  'gift-card':           ['referral reward', 'cashback', 'voucher', 'reward', 'Groww coins'],
  'gift-card-02':        ['gift', 'reward card', 'bonus', 'cashback offer', 'promo'],
  'carousel-horizontal-02': ['banner carousel', 'promo slider', 'discover carousel', 'offer banner'],

  // Devices
  'mobile-01':           ['mobile app', 'Groww app', 'trading on mobile', 'app interface'],
  'laptop-01':           ['Groww web', 'desktop trading', 'web platform', 'laptop access'],
  'battery-empty':       ['low battery', 'device warning', 'session expiring', 'logout warning'],

  // Files
  'attachment':          ['document upload', 'KYC file', 'attach proof', 'upload document'],
  'attachment-01':       ['attach document', 'KYC attachment', 'bank proof', 'file upload'],
  'cloud-download':      ['download statement', 'export P&L', 'download report', 'save file'],
  'cloud-upload':        ['upload KYC', 'submit document', 'upload proof', 'file submit'],

  // Edit & Tools
  'edit-01':             ['edit order', 'modify SIP', 'update profile', 'change mandate'],
  'copy-02':             ['copy ISIN', 'copy UPI ID', 'copy account number', 'copy IFSC'],
  'search-01':           ['search stocks', 'search funds', 'find icon', 'discover'],
  'filter':              ['filter portfolio', 'filter orders', 'sort by', 'refine results'],
  'ai-magic':            ['AI recommendation', 'smart invest', 'robo-advisor', 'AI picks'],
  'calculator':          ['SIP calculator', 'returns calculator', 'EMI calculator', 'goal planner'],

};

// ─── Derive name-based words ──────────────────────────────────────────────────
function nameWords(name) {
  return name
    .replace(/^mds_ic_(huge_)?/, '')
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 2 && !['the','and','for','with','from','01','02','03','04','05'].includes(w));
}

// ─── Build 20 keywords for one icon ──────────────────────────────────────────
function build20(icon) {
  const existing_entry = existing[icon.name] || {};
  const mintName = existing_entry.mintName || deriveMintName(icon.name);
  const category  = icon.category;
  const pool      = CATEGORY_POOLS[category] || CATEGORY_POOLS['Misc'];
  const overrides = ICON_OVERRIDES[icon.name] || [];
  const nameW     = nameWords(icon.name);

  const candidates = [
    mintName,
    ...nameW,
    ...overrides,
    category.toLowerCase(),
    ...(existing_entry.keywords || []),
    ...pool,
  ]
    .map(s => s.toLowerCase().trim())
    .filter(Boolean);

  // Deduplicate preserving order
  const seen = new Set();
  const deduped = [];
  for (const k of candidates) {
    if (!seen.has(k)) { seen.add(k); deduped.push(k); }
  }

  // Trim or pad to exactly 20
  const result = deduped.slice(0, 20);
  if (result.length < 20) {
    // Pull from extended misc pool to pad
    const pad = ['fintech','investing','groww','stock market','mutual funds','portfolio','returns','nav','sip','p&l','xirr','cagr','holdings','watchlist','order','payment','kyc','sebi','nse','bse'];
    for (const p of pad) {
      if (result.length >= 20) break;
      if (!seen.has(p)) { result.push(p); seen.add(p); }
    }
  }
  return { mintName, keywords: result };
}

function deriveMintName(name) {
  // Groww-custom icons keep their own name as mintName
  if (name.startsWith('mds_ic_') || name === 'gr-1') return name;
  return 'ic_' + name.replace(/-/g, '_').replace(/[^a-z0-9_]/g, '');
}

// ─── Generate all entries ─────────────────────────────────────────────────────
const output = {};
const icons = manifest.icons;

// Deduplicate icon names (manifest has both variants merged per icon name)
const seen = new Set();
const uniqueIcons = icons.filter(i => { if (seen.has(i.name)) return false; seen.add(i.name); return true; });

for (const icon of uniqueIcons) {
  const { mintName, keywords } = build20(icon);
  output[icon.name] = { mintName, keywords };
}

// ─── Write icon_keywords.json ─────────────────────────────────────────────────
const kwPath = path.join(root, 'data', 'icon_keywords.json');
fs.writeFileSync(kwPath, JSON.stringify(output, null, 2));
console.log(`icon_keywords.json: ${Object.keys(output).length} icons × 20 keywords`);

// ─── Write icon_rules.md ──────────────────────────────────────────────────────
const cats = {};
for (const icon of uniqueIcons) {
  if (!cats[icon.category]) cats[icon.category] = [];
  cats[icon.category].push(icon.name);
}

const categoryOrder = [
  'Arrows','Charts','Communication','Devices','Edit & Tools','Files & Folders',
  'Layout','Misc','Money','Products','Security','Shapes','Status','Symbols',
  'Time & Calendar','Travel','Users'
];

let md = `# Groww Huge Icon Keywords Reference

> Auto-generated by \`scripts/gen-keywords.mjs\` — do not edit manually.
> Re-run the script after any icon addition or keyword update.
>
> **Total:** ${Object.keys(output).length} icons · 20 fintech keywords each
> **Keyword slot 1:** Always the MDS/Mint Design System name (for backward-compatibility search)

---

`;

for (const cat of categoryOrder) {
  const iconNames = cats[cat];
  if (!iconNames) continue;
  md += `## ${cat}\n\n`;
  md += `| Icon | MDS Name | Keywords |\n`;
  md += `|---|---|---|\n`;
  for (const name of iconNames.sort()) {
    const e = output[name];
    const kws = e.keywords.slice(1).join(', '); // skip mintName (shown in column 2)
    md += `| \`${name}\` | \`${e.mintName}\` | ${kws} |\n`;
  }
  md += `\n`;
}

const mdPath = path.join(root, 'data', 'icon_rules.md');
fs.writeFileSync(mdPath, md);
console.log(`icon_rules.md: ${categoryOrder.length} categories → data/icon_rules.md`);
