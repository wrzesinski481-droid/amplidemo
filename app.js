/* Ampli click-demo (no build tools). Open index.html.
   High-fidelity clickable mock for your developer.
*/

const $ = (sel, root=document)=>root.querySelector(sel);
const $$ = (sel, root=document)=>Array.from(root.querySelectorAll(sel));

// ---------------- DATA ----------------
const projects = [
  {
    id: 1,
    artist: "Young Shadow",
    projectNo: "Debiut",
    album: null,
    genre: "Rap",
    price: 1.42,
    progress: 72,
    daysLeft: 12,
    sharesLeft: 2800,
    change24h: 12.4,
    popularity: 5,
    plannedRelease: "Q3 2026",
    status: "Nagrywki",
  },
  {
    id: 2,
    artist: "Neon Wave",
    projectNo: "Projekt #2",
    album: "Second Light",
    genre: "Alt / Pop",
    price: 0.86,
    progress: 45,
    daysLeft: 21,
    sharesLeft: 5500,
    change24h: -3.2,
    popularity: 3,
    plannedRelease: "Q4 2026",
    status: "Mix/Master",
  },
  {
    id: 3,
    artist: "Crystal Axis",
    projectNo: "Debiut",
    album: "Glass Heart",
    genre: "Electronic / Pop",
    price: 2.05,
    progress: 100,
    daysLeft: 0,
    sharesLeft: 0,
    change24h: 6.8,
    popularity: 4,
    plannedRelease: "Wydany",
    status: "Wydane",
  },
];

const splitsFor = (p) => {
  if (p.id === 1) return { artist: 60, investors: 40 };
  if (p.id === 2) return { artist: 55, investors: 45 };
  return { artist: 50, investors: 50 };
};

// ---------------- STATE ----------------
const state = {
  page: "landing", // landing | ipos | ipo | market | marketArtist | dashboard | artistApply | about | news | contact | privacy
  walletConnected: false,
  hasUnreadNews: true,
  menuOpen: false,
  ipoSort: "ending", // ending | popular | new | raised
  ipoQuery: "",
  marketSort: "gainers", // gainers | popular | new
  marketQuery: "",
  selectedId: null,
  selectedMarketId: null,
  labelName: "Twój Label",
  wishlistOpen: true,
  expandedLineupId: null,
  tradeSide: "buy", // buy | sell
  timeframe: "24h", // 24h | 7d | all
  whitepaperOpen: false,
  buyQty: 250,
  votes: {
    1: { hot: 62, meh: 24, cold: 14, mine: null },
    2: { hot: 38, meh: 44, cold: 18, mine: null },
    3: { hot: 71, meh: 21, cold: 8, mine: null },
  },
  announcements: {
    1: [
      { t: "Update", body: "Wokal dograny. Lecimy dalej z produkcją." },
      { t: "Studio", body: "Wchodzimy w miks w przyszłym tygodniu." },
    ],
    2: [
      { t: "Mix", body: "Mamy 3/10 numerów po miksie." },
      { t: "Teaser", body: "Wrzucam snippet na IG w piątek." },
    ],
    3: [
      { t: "Wydane", body: "Album jest już na streamingach." },
      { t: "Dywidendy", body: "Pierwsze wypłaty w tym miesiącu." },
    ],
  },
};

const lineup = [
  { projectId: 1, owned: 420, valuePLN: 596, dayChangePct: 6.4 },
  { projectId: 2, owned: 1200, valuePLN: 1032, dayChangePct: -1.8 },
];

const wishlist = [3, 2];

// ---------- helpers ----------
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const fmtPL = (n) => n.toLocaleString("pl-PL");
const pct = (n) => `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
const byId = (id) => projects.find(p => p.id === id);

const rarityForPrice = (price) => {
  const prices = projects.map(p => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const t = max === min ? 0 : (price - min) / (max - min);
  if (t < 0.2) return "common";
  if (t < 0.45) return "uncommon";
  if (t < 0.7) return "rare";
  if (t < 0.9) return "epic";
  return "legendary";
};

const rarityMeta = {
  common: { label: "Common", border: "border-white/15", gem: "bg-white/30" },
  uncommon: { label: "Uncommon", border: "border-white/25", gem: "bg-white/45" },
  rare: { label: "Rare", border: "border-[#8b5cf6]/40", gem: "bg-[#8b5cf6]/70" },
  epic: { label: "Epic", border: "border-[#b07aa1]/45", gem: "bg-[#b07aa1]/80" },
  legendary: { label: "Legendary", border: "border-amber-300/40", gem: "bg-amber-300/80" },
};

const setPage = (page, opts={}) => {
  state.page = page;
  if (opts.selectedId !== undefined) state.selectedId = opts.selectedId;
  if (opts.selectedMarketId !== undefined) state.selectedMarketId = opts.selectedMarketId;
  state.menuOpen = false;
  render();
  window.scrollTo({top:0, behavior:"instant"});
};

const portfolioValue = () => lineup.reduce((s, x) => s + x.valuePLN, 0);
const portfolioChange = () => {
  const total = portfolioValue() || 1;
  return lineup.reduce((s, x) => s + x.valuePLN * x.dayChangePct, 0) / total;
};

const shareLineup = async () => {
  const text = `Mój ${state.labelName} • ${lineup.map(x => `${byId(x.projectId).artist} (${x.owned})`).join(", ")}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: state.labelName, text });
    } else {
      await navigator.clipboard.writeText(text);
      alert("Skopiowano Lineup do schowka!");
    }
  } catch {
    alert(text);
  }
};

// ---------- fake chart ----------
const fakeSeries = (seed, points) => {
  // deterministic-ish pseudo noise
  let x = seed * 997;
  const out = [];
  let v = 50 + (seed % 17);
  for (let i=0;i<points;i++){
    x = (x * 48271) % 2147483647;
    const r = (x / 2147483647) - 0.5;
    v = clamp(v + r*8, 10, 95);
    out.push(v);
  }
  return out;
};

const sparklinePath = (vals, w=120, h=44, pad=4) => {
  const min = Math.min(...vals), max = Math.max(...vals);
  const dx = (w - pad*2) / (vals.length - 1);
  const norm = (v) => {
    if (max === min) return h/2;
    return pad + (h - pad*2) * (1 - (v - min) / (max - min));
  };
  return vals.map((v,i)=>`${i===0?"M":"L"}${(pad + dx*i).toFixed(1)} ${norm(v).toFixed(1)}`).join(" ");
};

const bigChartSVG = (seed, timeframe) => {
  const pts = timeframe === "24h" ? 36 : timeframe === "7d" ? 54 : 90;
  const vals = fakeSeries(seed, pts);
  const w = 720, h = 260, pad = 14;
  const min = Math.min(...vals), max = Math.max(...vals);
  const dx = (w - pad*2) / (vals.length - 1);
  const y = (v) => pad + (h - pad*2) * (1 - (v - min) / (max - min || 1));
  const d = vals.map((v,i)=>`${i===0?"M":"L"}${(pad+dx*i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const area = `${d} L ${pad+dx*(vals.length-1)} ${h-pad} L ${pad} ${h-pad} Z`;
  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="260" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color="rgba(176,122,161,0.35)" />
          <stop offset="1" stop-color="rgba(176,122,161,0.0)" />
        </linearGradient>
        <linearGradient id="l" x1="0" x2="1">
          <stop offset="0" stop-color="rgba(240,183,208,0.0)" />
          <stop offset="0.5" stop-color="rgba(240,183,208,0.45)" />
          <stop offset="1" stop-color="rgba(240,183,208,0.0)" />
        </linearGradient>
      </defs>
      <path d="${area}" fill="url(#g)" />
      <path d="${d}" fill="none" stroke="rgba(240,183,208,0.70)" stroke-width="2.2" />
      <path d="M 0 ${h*0.36} L ${w} ${h*0.36}" stroke="rgba(255,255,255,0.06)" />
      <path d="M 0 ${h*0.62} L ${w} ${h*0.62}" stroke="rgba(255,255,255,0.06)" />
      <rect x="-120" y="0" width="180" height="${h}" fill="url(#l)" opacity="0.16">
        <animate attributeName="x" from="-220" to="${w+100}" dur="4.8s" repeatCount="indefinite" />
      </rect>
    </svg>
  `;
};

// ---------------- ROUTING ----------------
// Hash routes:
// #/           landing
// #/ipos       IPO list
// #/ipos/1     IPO project
// #/market     market list
// #/market/1   market artist
// #/dashboard  dashboard
// #/artist     artist apply
// #/news       news
// #/about      about

const parseRoute = () => {
  const raw = (location.hash || "#/").replace(/^#/, "");
  const clean = raw.startsWith("/") ? raw : `/${raw}`;
  const parts = clean.split("/").filter(Boolean);
  if (parts.length === 0) return { page: "landing" };
  const [a, b] = parts;
  if (a === "ipos" && b) return { page: "ipo", id: Number(b) };
  if (a === "ipos") return { page: "ipos" };
  if (a === "market" && b) return { page: "marketArtist", id: Number(b) };
  if (a === "market") return { page: "market" };
  if (a === "dashboard") return { page: "dashboard" };
  if (a === "artist") return { page: "artistApply" };
  if (a === "news") return { page: "news" };
  if (a === "about") return { page: "about" };
  if (a === "contact") return { page: "contact" };
  if (a === "privacy") return { page: "privacy" };
  return { page: "landing" };
};

const go = (hash) => {
  if (!hash.startsWith("#/")) hash = `#/${hash.replace(/^\//, "")}`;
  location.hash = hash;
};

// ---------------- TEMPLATES ----------------
const iconBell = () => `
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Z" stroke="currentColor" stroke-width="1.6" />
  <path d="M18 16v-5.2c0-3.1-1.9-5.7-5.4-6.3V3a.6.6 0 0 0-1.2 0v1.5C7.9 5.1 6 7.7 6 10.8V16l-1.2 1.2c-.4.4-.1 1.1.5 1.1h13.4c.6 0 .9-.7.5-1.1L18 16Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
</svg>`;

const stars = (n) => {
  const full = "★".repeat(clamp(n, 0, 5));
  const empty = "☆".repeat(clamp(5 - n, 0, 5));
  return `<span class="stars" aria-label="Popularność: ${n}/5">${full}${empty}</span>`;
};

const sortSelect = (value, opts) => {
  const items = opts
    .map(
      (o) =>
        `<option value="${o.value}" ${o.value === value ? "selected" : ""}>${o.label}</option>`
    )
    .join("");
  return `<select class="select" data-action="sort">${items}</select>`;
};

const searchBox = (value, placeholder, action) => {
  const v = escapeHtml(value || "");
  return `
    <div class="search">
      <span class="sIcon">${iconSearch()}</span>
      <input class="sInput" type="text" value="${v}" placeholder="${placeholder}" data-action="${action}" />
    </div>
  `;
};


const progressBar = (p) => {
  const done = p.progress >= 100;
  const pctVal = clamp(p.progress, 0, 100);
  return `
    <div class="progress">
      <div class="progressFill ${done ? "done" : ""}" style="width:${pctVal}%"></div>
    </div>
  `;
};

const coverBox = (seed) => `
  <div class="cover" style="background-image:
    radial-gradient(circle at 20% 20%, rgba(240,183,208,.18), transparent 40%),
    radial-gradient(circle at 70% 55%, rgba(139,92,246,.22), transparent 45%),
    linear-gradient(135deg, rgba(42,22,47,.80), rgba(176,122,161,.18), rgba(0,0,0,.92));
  ">
    <div class="coverNoise"></div>
    <div class="coverTag">#${seed}</div>
  </div>
`;

const ipoCard = (p) => {
  const done = p.progress >= 100;
  const splits = splitsFor(p);
  const cta = done ? "Zobacz na rynku wtórnym" : "Zobacz projekt";
  const ctaHash = done ? `#/market/${p.id}` : `#/ipos/${p.id}`;
  return `
    <div class="hCard" data-action="open" data-hash="${ctaHash}">
      <div class="hImg">${coverBox(p.id)}</div>
      <div class="hBody">
        <div class="hTop">
          <div>
            <div class="hTitle">${p.artist}</div>
            <div class="hSub">${p.genre} <span class="sep">•</span> ${p.projectNo}${p.album ? ` <span class="sep">•</span> <span class="muted">${p.album}</span>` : ""}</div>
          </div>
          <div class="hRight">
            ${stars(p.popularity)}
            <div class="mini">Plan: <b>${p.plannedRelease}</b></div>
          </div>
        </div>
        <div class="hMid">
          <div class="chips">
            <span class="chip">Pozostało <b>${done ? "0" : p.daysLeft}</b> dni</span>
            <span class="chip">${done ? "0" : fmtPL(p.sharesLeft)} shares left</span>
            <span class="chip">Split: <b>${splits.artist}%</b> artysta / <b>${splits.investors}%</b> inwestorzy</span>
          </div>
          <div class="ctaRow">
            <button class="btn ${done ? "primary" : "solid"}" data-action="go" data-hash="${ctaHash}">${cta}</button>
          </div>
        </div>
        <div class="hBottom">
          <div class="mini">Zebrane: <b>${p.progress}%</b> ${done ? "• IPO zakończone" : ""}</div>
          ${progressBar(p)}
        </div>
      </div>
    </div>
  `;
};

const marketCard = (p) => {
  const seed = p.id * 11;
  const vals = fakeSeries(seed, 26);
  const path = sparklinePath(vals);
  const done = p.progress >= 100;
  const album = p.album || "—";
  const badge = done ? `<span class="badge done">Wydany</span>` : `<span class="badge live">Live</span>`;
  return `
    <div class="hCard marketCard" data-action="go" data-hash="#/market/${p.id}">
      <div class="hImg">
        ${coverBox(p.id)}
      </div>

      <div class="hBody">
        <div class="sparkBg" aria-hidden="true">
          <svg viewBox="0 0 220 70" preserveAspectRatio="none">
            <path d="${path}" fill="none" stroke="rgba(240,183,208,.55)" stroke-width="2.2" />
            <path d="${path}" fill="none" stroke="rgba(139,92,246,.25)" stroke-width="6" opacity=".35" />
          </svg>
        </div>

        <div class="hTop">
          <div class="left">
            <div class="row1">
              <div class="hTitle">${p.artist}</div>
              ${badge}
            </div>
            <div class="hSub">
              ${album !== "—" ? album : p.projectNo}
              <span class="sep">•</span> ${p.genre}
            </div>
          </div>
          <div class="hRight">
            <div class="price">${p.price.toFixed(2)} <span class="muted">PLN</span></div>
            <div class="chg ${p.change24h >= 0 ? "pos" : "neg"}">${pct(p.change24h)}</div>
          </div>
        </div>

        <div class="hMid">
          <div class="chips">
            <span class="chip">DPS <b>${done ? (p.price * 0.08).toFixed(2) : "—"}</b></span>
            <span class="chip">Vol 24h <b>${(p.popularity * 143).toLocaleString("pl-PL")}</b></span>
            <span class="chip">Status <b>${p.status}</b></span>
          </div>
          <div class="ctaRow">
            <button class="btn solid" data-action="go" data-hash="#/market/${p.id}">Trade</button>
            <button class="btn ghost" data-action="wish" data-id="${p.id}">Wishlist</button>
          </div>
        </div>

        <div class="hBottom">
          <div class="mini muted2">Aktualizacja: <b class="${p.change24h >= 0 ? "pos" : "neg"}">${pct(p.change24h)}</b> / 24h</div>
          <div class="mini muted2">${done ? "Album wydany" : "Przed wydaniem"}</div>
        </div>
      </div>
    </div>
  `;
};

const backBtn = (fallbackHash) => `
  <button class="btn" data-action="back" data-hash="${fallbackHash}">← Cofnij</button>
`;

const whitepaperText = (p) => {
  return `
    <p><b>Koncept:</b> ${p.artist} buduje projekt oparty o mocny motyw przewodni i spójny świat. W tym demo whitepaper jest skrótem, a pełna wersja będzie PDF.</p>
    <p><b>Budżet (demo):</b> Studio 3 000 PLN • Mix/Master 5 000 PLN • Grafika 1 500 PLN • Promo 4 000 PLN</p>
    <p><b>Roadmap:</b> Nagrywki → Mix/Master → Premiera → Dywidendy (miesięcznie)</p>
    <p class="muted">Uwaga: to jest tekst przykładowy. Docelowo wyświetlamy PDF w drawerze lub osadzonym viewerze.</p>
  `;
};

const pageLanding = () => {
  return `
    <section class="stack">
      <div class="hero">
        <div class="heroBg"></div>
        <div class="heroInner">
          <div class="pill"><span class="dot"></span> Platforma finansowania albumów • IPO + Rynek wtórny</div>
          <h1>Zarabiaj na artystach,<br/><span class="muted">których słuchasz</span></h1>
          <p>Finansuj albumy, zarabiaj na dywidendach i handluj udziałami na rynku wtórnym. Mainstream w rękach słuchaczy.</p>
          <div class="heroBtns">
            <button class="btn solid" data-action="go" data-hash="#/ipos">Nowe projekty</button>
            <button class="btn" data-action="go" data-hash="#/market">Rynek wtórny</button>
            <button class="btn" data-action="go" data-hash="#/artist">Jesteś artystą?</button>
          </div>
          <div class="heroGrid">
            <div class="kpi"><div class="k">Mechanika</div><div class="v">1 token = 1 udział</div></div>
            <div class="kpi"><div class="k">Wejście</div><div class="v">IPO od 1 PLN</div></div>
            <div class="kpi"><div class="k">Płynność</div><div class="v">Rynek wtórny</div></div>
          </div>
        </div>
      </div>

      <div class="grid2">
        <div>
          <h2>Jak to działa?</h2>
          <p class="muted">Prosty flow: artysta → IPO → inwestorzy → dywidendy / rynek wtórny.</p>
        </div>
        <div class="cards3">
          <div class="card"><div class="k">Krok 1</div><div class="v">Artysta zgłasza album</div><p>Whitepaper + budżet. Projekt trafia na listę IPO.</p></div>
          <div class="card"><div class="k">Krok 2</div><div class="v">Słuchacz kupuje udziały</div><p>Finansujesz to, w co wierzysz. Im lepszy projekt — tym większy popyt.</p></div>
          <div class="card"><div class="k">Krok 3</div><div class="v">Dywidendy lub sprzedaż</div><p>Zysk z albumu → dywidendy. Możesz też sprzedać udział na rynku wtórnym.</p></div>
        </div>
      </div>

      <div class="panel">
        <div class="panelHead">
          <div>
            <h2>Dlaczego to działa?</h2>
            <p class="muted">Finansowanie bez labeli, przejrzystość oraz rynek wtórny tworzą network effect.</p>
          </div>
          <button class="btn" data-action="go" data-hash="#/ipos">Zobacz projekty →</button>
        </div>
        <div class="cards3">
          <div class="card dark"><div class="v">Finansowanie bez wytwórni</div><p>Artyści nie muszą „sprzedać duszy”, żeby wydać projekt na poziomie.</p></div>
          <div class="card dark"><div class="v">Transparentność</div><p>Blockchain ułatwia kontrolę przepływu środków i rozliczeń.</p></div>
          <div class="card dark"><div class="v">Rynek wtórny</div><p>Dywidendy i hype wpływają na cenę udziałów — można zarobić na spekulacji.</p></div>
        </div>
      </div>

      
      
      <div class="newsHero">
        <div class="newsHeroBg"></div>
        <div class="newsHeroInner">
          <div class="nhLeft">
            <div class="kicker">Aktualności</div>
            <div class="nhTitle">Zobacz co nowego</div>
            <div class="nhBody">
              <span class="badgePill">Nowe IPO</span>
              Do listy dołączył projekt <b>Young Shadow — Debiut</b>. Sprawdź splity i status zbiórki.
            </div>
          </div>
          <div class="nhRight">
            <button class="btn pri" data-action="go" data-hash="#/news">Przejdź do aktualności</button>
            <button class="btn" data-action="go" data-hash="#/ipos">Zobacz IPOs</button>
          </div>
        </div>
      </div>

      <footer class="footer">
        <div class="muted"><b>AMPLI</b> • demo klikalne</div>
        <div class="muted2">Legal • Socials • Contact (placeholder)</div>
      </footer>
    </section>
  `;
};

const iposSorted = () => {
  const q = (state.ipoQuery || "").trim().toLowerCase();
  let arr = [...projects];
  if (q) arr = arr.filter(p => (`${p.artist} ${p.album||""} ${p.projectNo} ${p.genre}`).toLowerCase().includes(q));
  switch (state.ipoSort) {
    case "popular": return arr.sort((a,b)=>b.popularity-a.popularity);
    case "raised": return arr.sort((a,b)=>b.progress-a.progress);
    case "new": return arr.sort((a,b)=>b.id-a.id);
    case "ending":
    default:
      return arr.sort((a,b)=> (a.progress>=100?999:a.daysLeft) - (b.progress>=100?999:b.daysLeft));
  }
};

const marketSorted = () => {
  const q = (state.marketQuery || "").trim().toLowerCase();
  let arr = [...projects];
  if (q) arr = arr.filter(p => (`${p.artist} ${p.album||""} ${p.projectNo} ${p.genre}`).toLowerCase().includes(q));
  switch (state.marketSort) {
    case "popular": return arr.sort((a,b)=>b.popularity-a.popularity);
    case "new": return arr.sort((a,b)=>b.id-a.id);
    case "gainers":
    default:
      return arr.sort((a,b)=>b.change24h-a.change24h);
  }
};

const pageIPOs = () => {
  const cards = iposSorted().map(ipoCard).join("");
  return `
    <section class="stack">
      <div class="headRow">
        <div>
          <h2>IPOs</h2>
          <p class="muted">Lista projektów do finansowania (2 aktywne + 1 zakończone).</p>
        </div>
        <div class="sortRow">
          <span class="muted2">Sortuj:</span>
          ${sortSelect(state.ipoSort, [
            {value:"ending",label:"Bliżej końca"},
            {value:"popular",label:"Popularne"},
            {value:"new",label:"Nowe"},
            {value:"raised",label:"Najwięcej zebrane"},
          ])}
        </div>
      </div>
      <div class="list">${cards}</div>
    </section>
  `;
};

const emojiBlock = (p) => {
  const v = state.votes[p.id] || {hot:0,meh:0,cold:0,mine:null};
  const total = v.hot+v.meh+v.cold || 1;
  const pctHot = Math.round((v.hot/total)*100);
  const pctMeh = Math.round((v.meh/total)*100);
  const pctCold = Math.round((v.cold/total)*100);
  const btn = (k, label, pctVal) => {
    const active = v.mine === k ? "active" : "";
    return `<button class="emoji ${active}" data-action="vote" data-id="${p.id}" data-v="${k}" title="${label}"><span>${label}</span><span class="muted2">${pctVal}%</span></button>`;
  };
  return `
    <div class="emojiRow">
      ${btn("hot","🔥",pctHot)}
      ${btn("meh","😐",pctMeh)}
      ${btn("cold","❄️",pctCold)}
    </div>
  `;
};

const pageIPOProject = (id) => {
  const p = byId(id) || projects[0];
  const done = p.progress >= 100;
  const splits = splitsFor(p);
  return `
    <section class="stack">
      <div class="headRow">
        ${backBtn("#/ipos")}
        <div class="muted2">IPOs / ${p.artist}</div>
      </div>

      <div class="projectGrid">
        <div class="projectLeft">
          <div class="projectHero">
            ${coverBox(p.id)}
            <div class="projectMeta">
              <div class="title">${p.artist}</div>
              <div class="sub">${p.genre} <span class="sep">•</span> ${p.projectNo} ${p.album ? `<span class="sep">•</span> ${p.album}` : ""}</div>
              <div class="mini">Planowana premiera: <b>${p.plannedRelease}</b></div>
            </div>
          </div>

          <div class="panel">
            <div class="panelHead">
              <div>
                <h3>Informacje</h3>
                <p class="muted">Social links + streamingi (placeholder)</p>
              </div>
              <div class="icons">
                <a class="iconBtn" href="#" onclick="return false">IG</a>
                <a class="iconBtn" href="#" onclick="return false">SC</a>
                <a class="iconBtn" href="#" onclick="return false">YT</a>
              </div>
            </div>

            <div class="chips">
              <span class="chip">Projekt: <b>${p.projectNo}</b></span>
              <span class="chip">Popularność: ${stars(p.popularity)}</span>
              <span class="chip">Status: <b>${p.status}</b></span>
            </div>

            <div class="hr"></div>
            <div class="row2">
              <div>
                <div class="mini">Postęp zbiórki</div>
                <div class="big">${p.progress}%</div>
                <div class="muted2">Pozostało: <b>${done ? 0 : p.daysLeft}</b> dni • <b>${done ? 0 : fmtPL(p.sharesLeft)}</b> udziałów</div>
              </div>
              <div class="progressWrap">${progressBar(p)}</div>
            </div>
          </div>

          <div class="panel">
            <div class="panelHead">
              <div>
                <h3>Whitepaper</h3>
                <p class="muted">Długie dokumenty → w drawerze, nie jako ściana tekstu.</p>
              </div>
              <button class="btn primary" data-action="whitepaper">Otwórz drawer</button>
            </div>
            <div class="notice">Tip: tu docelowo PDF viewer. Teraz demo tekst + TOC.</div>
          </div>

          <div class="panel">
            <div class="panelHead">
              <div>
                <h3>Głos społeczności</h3>
                <p class="muted">Subtelne emoji-vote (DEX style).</p>
              </div>
            </div>
            ${emojiBlock(p)}
          </div>
        </div>

        <div class="projectRight">
          <div class="buyBox">
            <div class="buyHead">
              <div>
                <div class="muted2">Cena</div>
                <div class="priceBig">1 PLN <span class="muted">/ token</span></div>
              </div>
              <div class="splits">
                <div class="muted2">Podział przychodów</div>
                <div class="splitRow">
                  <span>Artysta</span><b>${splits.artist}%</b>
                </div>
                <div class="splitRow">
                  <span>Inwestorzy</span><b>${splits.investors}%</b>
                </div>
              </div>
            </div>

            <div class="buyRow">
              <div class="field">
                <div class="label">Ilość tokenów</div>
                <input class="input" type="number" min="1" value="${state.buyQty}" data-action="buyQty" />
              </div>
              <div class="field">
                <div class="label">Wartość</div>
                <div class="calc">${fmtPL(state.buyQty)} PLN</div>
              </div>
            </div>
            <div class="buyBtns">
              ${done
                ? `<button class="btn solid" data-action="go" data-hash="#/market/${p.id}">Zobacz na rynku wtórnym</button>`
                : `<button class="btn solid" data-action="buy">Kup</button>`}
              <button class="btn" data-action="wish" data-id="${p.id}">Dodaj do Wishlist</button>
            </div>
            <div class="mini">${done ? "IPO zakończone" : `Zostało ${fmtPL(p.sharesLeft)} udziałów`}</div>
            <div class="hr"></div>
            <button class="btn" data-action="go" data-hash="#/dashboard">Zobacz swoje udziały →</button>
          </div>

          <div class="panel">
            <h3>Podgląd (MVP)</h3>
            <p class="muted">Tu w przyszłości: orderbook, ostatnie transakcje, itd.</p>
          </div>
        </div>
      </div>

      <div class="drawerOverlay" data-action="closeDrawer"></div>
      <aside class="drawer" aria-label="Whitepaper drawer">
        <div class="drawerHeader">
          <div class="t">Whitepaper — ${p.artist}</div>
          <button class="btn" data-action="closeDrawer">Zamknij</button>
        </div>
        <div class="drawerBody">
          <div class="toc"><span>Koncept</span><span>Budżet</span><span>Roadmap</span><span>Ryzyka</span></div>
          ${whitepaperText(p)}
        </div>
      </aside>
    </section>
  `;
};

const pageMarket = () => {
  const cards = marketSorted().map(marketCard).join("");
  return `
    <section class="stack">
      <div class="headRow">
        <div>
          <h2>Rynek wtórny</h2>
          <p class="muted">Lista tokenów (stocks style). Największe wzrosty domyślnie.</p>
        </div>
        <div class="sortRow">
          <span class="muted2">Sortuj:</span>
          ${sortSelect(state.marketSort, [
            {value:"gainers",label:"Największe wzrosty (24h)"},
            {value:"popular",label:"Popularne (wolumen)"},
            {value:"new",label:"Nowe"},
          ])}
        </div>
      </div>
      <div class="list">${cards}</div>
    </section>
  `;
};

const pageMarketArtist = (id) => {
  const p = byId(id) || projects[0];
  const seed = p.id * 13;
  const announcements = (state.announcements[p.id] || []).map(a => `
    <div class="post"><div class="postT">${a.t}</div><div class="muted">${a.body}</div></div>
  `).join("");
  const albumLink = p.progress>=100 ? `<a class="btn" href="#" onclick="return false">Otwórz album w streamingach</a>` : `<div class="notice">Album jeszcze nie wydany. Link pojawi się po premierze.</div>`;
  return `
    <section class="stack">
      <div class="headRow">
        ${backBtn("#/market")}
        <div class="muted2">Rynek / ${p.artist}</div>
      </div>

      <div class="marketGrid">
        <div class="panel">
          <div class="panelHead">
            <div>
              <h2 class="m0">${p.artist}</h2>
              <p class="muted m0">${p.album || p.projectNo} • ${p.genre}</p>
            </div>
            <div class="tf">
              <button class="btn ${state.timeframe==="24h"?"primary":""}" data-action="tf" data-t="24h">24h</button>
              <button class="btn ${state.timeframe==="7d"?"primary":""}" data-action="tf" data-t="7d">7d</button>
              <button class="btn ${state.timeframe==="all"?"primary":""}" data-action="tf" data-t="all">all</button>
            </div>
          </div>
          <div class="chartWrap">
            ${bigChartSVG(seed, state.timeframe)}
          </div>
          <div class="chips">
            <span class="chip">Cena: <b>${p.price.toFixed(2)} PLN</b></span>
            <span class="chip">24h: <b class="${p.change24h>=0?"pos":"neg"}">${pct(p.change24h)}</b></span>
            <span class="chip">Status: <b>${p.status}</b></span>
          </div>
        </div>

        <div class="panel">
          <div class="panelHead">
            <h3 class="m0">Trade</h3>
            <div class="toggle">
              <button class="btn ${state.tradeSide==="buy"?"primary":""}" data-action="side" data-s="buy">Buy</button>
              <button class="btn ${state.tradeSide==="sell"?"primary":""}" data-action="side" data-s="sell">Sell</button>
            </div>
          </div>
          <div class="buyRow">
            <div class="field">
              <div class="label">Ilość</div>
              <input class="input" type="number" min="1" value="${state.buyQty}" data-action="buyQty" />
            </div>
            <div class="field">
              <div class="label">Slippage</div>
              <div class="calc">0.5% (demo)</div>
            </div>
          </div>
          <button class="btn solid" data-action="trade">${state.tradeSide === "buy" ? "Kup" : "Sprzedaj"}</button>
          <button class="btn" data-action="wish" data-id="${p.id}">Dodaj do Wishlist</button>
          <div class="hr"></div>
          <div class="muted2">Ostatnie transakcje (demo): #1241 • #1240 • #1239</div>
        </div>

        <div class="panel">
          <h3>Info</h3>
          ${albumLink}
          <div class="hr"></div>
          <div class="chips">
            <span class="chip">Whitepaper: <b>drawer</b></span>
            <span class="chip">DPS: <b>${p.progress>=100 ? (p.price*0.08).toFixed(2) : "—"}</b></span>
          </div>
          <button class="btn primary" data-action="whitepaper">Whitepaper drawer</button>
        </div>

        <div class="panel">
          <h3>Ogłoszenia artysty</h3>
          <div class="feed">${announcements}</div>
        </div>
      </div>

      <div class="drawerOverlay" data-action="closeDrawer"></div>
      <aside class="drawer" aria-label="Whitepaper drawer">
        <div class="drawerHeader">
          <div class="t">Whitepaper — ${p.artist}</div>
          <button class="btn" data-action="closeDrawer">Zamknij</button>
        </div>
        <div class="drawerBody">
          <div class="toc"><span>Koncept</span><span>Budżet</span><span>Roadmap</span><span>Ryzyka</span></div>
          ${whitepaperText(p)}
        </div>
      </aside>
    </section>
  `;
};

const pageDashboard = () => {
  const pv = portfolioValue();
  const pc = portfolioChange();

  const lineupCards = lineup.map((x) => {
    const p = byId(x.projectId);
    const r = rarityForPrice(p.price);
    const meta = rarityMeta[r];
    return `
      <div class="tCard" data-action="expand" data-id="${p.id}">
        <div class="tFrame ${meta.border}">
          <div class="tImg">
            <div class="rarity"><span class="gem ${meta.gem}"></span>${meta.label}</div>
          </div>
          <div class="tInfo">
            <div class="tName">${p.artist}</div>
            <div class="tMini"><span>${x.owned} udziałów</span><span>${x.valuePLN} PLN</span></div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  const wishRows = wishlist.map((id) => {
    const p = byId(id);
    return `
      <div class="wCard" data-action="go" data-hash="#/market/${p.id}">
        <div class="wCover"></div>
        <div class="wBody">
          <div class="wTitle">${p.artist}</div>
          <div class="muted">${p.genre} • ${p.projectNo}</div>
        </div>
        <div class="wRight"><div class="muted2">PLN/share</div><div class="wPrice">${p.price.toFixed(2)}</div><div class="wChg ${p.change24h>=0?"pos":"neg"}">${p.change24h>=0?"+":""}${p.change24h.toFixed(1)}%</div></div>
      </div>
    `;
  }).join("");

  const expanded = state.expandedLineupId ? byId(state.expandedLineupId) : null;
  const modal = expanded ? `
    <div class="modalOverlay" data-action="closeModal"></div>
    <div class="modal">
      <div class="modalCard">
        <div class="modalHead">
          <div>
            <div class="muted2">Karta artysty</div>
            <div style="font-weight:900;font-size:22px">${expanded.artist}</div>
            <div class="muted">${expanded.genre} • ${expanded.projectNo}</div>
          </div>
          <button class="x" data-action="closeModal">✕</button>
        </div>
        <div class="hr"></div>
        <div class="row" style="justify-content:flex-start;gap:10px;flex-wrap:wrap">
          <button class="btn solid" data-action="share">Share</button>
          <button class="btn" data-action="go" data-hash="#/market/${expanded.id}">Przejdź do rynku</button>
        </div>
      </div>
    </div>
  ` : "";

  return `
    <section class="stack ${expanded ? "modalOpen" : ""}">
      <div class="headRow">
        <div>
          <h2 data-role="labelTitle">${state.labelName}</h2>
          <p class="muted">Zbieraj udziały jak karty. Buduj lineup.</p>
        </div>
        <div class="right">
          <div class="muted2">Wartość Labelu</div>
          <div class="big">${fmtPL(pv)} PLN</div>
          <div class="muted">24h: ${pc>=0?"+":""}${pc.toFixed(1)}%</div>
        </div>
      </div>

      <div class="row" style="justify-content:flex-start;flex-wrap:wrap;gap:10px">
        <button class="btn solid" data-action="share">Share Lineup</button>
        <div class="rename">
          <span class="muted2">Nazwa:</span>
          <input class="input" value="${state.labelName}" data-action="label" data-role="labelInput" />
        </div>
        <button class="btn" data-action="go" data-hash="#/ipos">Rekrutuj artystów</button>
      </div>

      <div>
        <div class="row" style="justify-content:space-between">
          <h3 class="m0">Lineup</h3>
          <div class="muted2">Kliknij kartę</div>
        </div>
        <div class="cardRow">${lineupCards}</div>
      </div>

      <div class="panel">
        <div class="row" style="justify-content:space-between">
          <h3 class="m0">Wishlist</h3>
          <button class="btn ghost" data-action="toggleWishlist">${state.wishlistOpen ? "Zwiń" : "Rozwiń"}</button>
        </div>
        ${state.wishlistOpen ? `<div class="wishList">${wishRows}</div>` : ``}
      </div>

      ${modal}
    </section>
  `;
};

const pageArtistApply = () => {
  return `
    <section class="stack applyWrap">
      <div class="applyBg"></div>
      <div class="applyGrid">
        <div class="panel applyIntro">
          <h2>Ujawniamy ukryte talenty — zostań jednym z nich</h2>
          <p class="muted">
            Aplikuj, aby mieć szansę na fundusze nie od labelów, tylko prosto od słuchaczy.
            W MVP rekrutujemy ręcznie — dobry whitepaper = większa szansa na akceptację.
          </p>

          <div class="ctaRow">
            <a class="btn" href="./requirements-whitepaper.pdf" download>Wymagania Whitepaper (PDF)</a>
            <button class="btn ghost" data-action="goIpos">Zobacz aktywne IPOs</button>
          </div>

          <div class="hr"></div>
          <div class="notice">
            Masz problem z napisaniem whitepaper? Napisz do nas: <b>kontakt@ampli.demo</b>
          </div>
        </div>

        <div class="panel">
          <div class="panelHead">
            <div>
              <h3>Formularz zgłoszeniowy</h3>
              <div class="muted">Uzupełnij dane — linki + status + kontakt.</div>
            </div>
          </div>

          <div class="hr"></div>

          <div class="formGrid">
            <div class="field">
              <div class="label">Nazwa artysty</div>
              <input class="input" data-form="name" placeholder="np. Young Shadow" />
            </div>
            <div class="field">
              <div class="label">Genre</div>
              <input class="input" data-form="genre" placeholder="Rap / Alt / Pop" />
            </div>

            <div class="field">
              <div class="label">Spotify</div>
              <input class="input" data-form="spotify" placeholder="link" />
            </div>
            <div class="field">
              <div class="label">SoundCloud</div>
              <input class="input" data-form="soundcloud" placeholder="link" />
            </div>

            <div class="field">
              <div class="label">YouTube</div>
              <input class="input" data-form="youtube" placeholder="link" />
            </div>
            <div class="field">
              <div class="label">Instagram</div>
              <input class="input" data-form="instagram" placeholder="link" />
            </div>

            <div class="field">
              <div class="label">Status albumu</div>
              <select class="select" data-form="albumStatus">
                <option value="idea">Idea</option>
                <option value="in_progress">W trakcie</option>
                <option value="ready">Gotowy</option>
              </select>
            </div>
            <div class="field">
              <div class="label">Kontakt — e-mail</div>
              <input class="input" data-form="email" placeholder="mail@" />
            </div>

            <div class="field full">
              <div class="label">Upload Whitepaper (PDF)</div>
              <div class="dropzone">
                <div class="dzLeft">
                  <div class="dzIcon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M12 16V4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
                      <path d="M8 8l4-4 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
                      <path d="M4 20h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
                    </svg>
                  </div>
                  <div class="dzMeta">
                    <div class="dzTitle">Przeciągnij plik albo wybierz</div>
                    <div class="dzHint">PDF, max ~10MB (demo)</div>
                  </div>
                </div>
                <input class="input" type="file" accept="application/pdf" />
              </div>
            </div>
          </div>

          <div class="hr"></div>
          <button class="btn solid" data-action="submitApply">Zgłoś projekt</button>
        </div>
      </div>
    </section>
  `;
};

const pageNews = () => {
  const posts = [
    { t: "Nowe IPO", body: "Do listy dołączył projekt Young Shadow — Debiut." },
    { t: "Update rynku", body: "Crystal Axis (Glass Heart) wypłaca pierwsze dywidendy." },
    { t: "Feature", body: "Whitepaper w drawerze — lepszy UX dla długich dokumentów." },
  ];
  const feed = posts.map(p => `<div class="post"><div class="postT">${p.t}</div><div class="muted">${p.body}</div></div>`).join("");
  return `
    <section class="stack">
      <div class="headRow">
        <div>
          <h2>Aktualności</h2>
          <p class="muted">Powiadomienia i update’y od platformy oraz artystów.</p>
        </div>
      </div>
      <div class="panel"><div class="feed">${feed}</div></div>
    </section>
  `;
};


const pageContact = () => {
  return `
    <section class="stack">
      <div class="headRow">
        <div>
          <h2>Kontakt</h2>
          <p class="muted">Masz pytanie? Pisz śmiało — odpowiadamy w 24–48h.</p>
        </div>
      </div>

      <div class="panel contactGrid">
        <div class="contactCard">
          <div class="kicker">E-mail</div>
          <div class="big">kontakt@ampli.io</div>
          <div class="muted">Dla artystów, słuchaczy i partnerów.</div>
        </div>

        <div class="contactCard">
          <div class="kicker">Social</div>
          <div class="big">@ampli</div>
          <div class="muted">Instagram / TikTok / X (placeholder)</div>
        </div>

        <div class="contactCard">
          <div class="kicker">Wsparcie</div>
          <div class="big">Pomoc</div>
          <div class="muted">FAQ i onboarding (na MVP: placeholder).</div>
        </div>
      </div>

      <div class="panel">
        <div class="muted">To jest demo klikalne. Dane kontaktowe są placeholderem.</div>
      </div>
    </section>
  `;
};

const pagePrivacy = () => {
  return `
    <section class="stack">
      <div class="headRow">
        <div>
          <h2>Polityka prywatności</h2>
          <p class="muted">Skrócona wersja do demo — finalną wersję dopracuje prawnik.</p>
        </div>
      </div>

      <div class="panel doc">
        <h3>1. Jakie dane zbieramy</h3>
        <p class="muted">W demo: brak realnego zbierania danych. W produkcie: konto, e-mail, podstawowe logi techniczne.</p>

        <h3>2. Po co</h3>
        <p class="muted">Utrzymanie konta, bezpieczeństwo, komunikacja o projektach i dywidendach.</p>

        <h3>3. Pliki cookies</h3>
        <p class="muted">W demo: tylko localStorage (np. nieprzeczytane aktualności, nazwa labelu).</p>

        <h3>4. Kontakt w sprawie danych</h3>
        <p class="muted">kontakt@ampli.io</p>

        <div class="note">
          To jest placeholder na potrzeby prototypu.
        </div>
      </div>
    </section>
  `;
};


const pageAbout = () => {
  return `
    <section class="stack">
      <div class="panel aboutPanel">
        <div class="aboutHero">
          <div class="aboutBg"></div>
          <div class="aboutHeroInner">
            <div class="pill"><span class="dot"></span> O nas</div>
            <h2>Ampli: mainstream w rękach słuchaczy.</h2>
            <p class="muted">
              Platforma łącząca przyszłych artystów z ich przyszłymi słuchaczami — przez finansowanie albumów,
              rynek wtórny oraz społeczność wokół premier.
            </p>
            <div class="aboutCtas">
              <button class="btn primary" data-action="go" data-hash="#/ipos">Zobacz IPOs</button>
              <button class="btn" data-action="go" data-hash="#/artist">Jesteś artystą?</button>
            </div>
          </div>
        </div>

        <div class="aboutGrid">
          <div class="aboutCard">
            <div class="pill"><span class="dot"></span> Dla słuchaczy</div>
            <h3>Demokratyzacja sceny + potencjał zarobku.</h3>
            <p class="muted">
              Jako słuchacz masz okazję znaleźć ukryte talenty, inwestować w nie, zarabiać na nich,
              oraz demokratycznie wybrać kto będzie w mainstreamie. Ampli to koniec ery labeli,
              które kontrolują przepływ artystów na rynku muzycznym — teraz to ty decydujesz czy ktoś się nadaje czy nie.
              Ty jesteś labelem.
            </p>
            <div class="miniList">
              <div class="miniItem"><span class="miniDot"></span>Udziały albumów (IPO)</div>
              <div class="miniItem"><span class="miniDot"></span>Dywidendy i spekulacja</div>
              <div class="miniItem"><span class="miniDot"></span>Rynek wtórny jak „Stocks”</div>
            </div>
          </div>

          <div class="aboutCard">
            <div class="pill"><span class="dot"></span> Dla artystów</div>
            <h3>Fundusze od słuchaczy, nie od wytwórni.</h3>
            <p class="muted">
              Jako artysta masz okazję zdobyć fundusze na swój projekt bezpośrednio od słuchaczy —
              nie musisz myśleć o wytwórniach, zrób to niezależnie. Wybierz ile przychodów trafia do ciebie,
              a ile do inwestorów, ale uważaj: słuchacze widzą jakie są splity i mogą nie chcieć inwestować.
              Skorzystaj na dodatkowym rozgłosie jaki przynosi rynek wtórny i pnij się do góry.
              Twórz z myślą o ludziach, nie o krawatach.
            </p>
            <div class="quote">
              „Twórz z myślą o ludziach, nie o krawatach.”
            </div>
          </div>
        </div>

        <div class="aboutBottom">
          <div class="aboutBottomCard">
            <div class="kicker">Dlaczego to jest spójne?</div>
            <div class="h">Network effects</div>
            <p class="muted">
              Im więcej projektów i inwestorów, tym większy hype i płynność na rynku wtórnym — a to z kolei przyciąga kolejnych artystów.
            </p>
          </div>
          <div class="aboutBottomCard">
            <div class="kicker">Co dalej</div>
            <div class="h">Etap II i III</div>
            <p class="muted">
              Eventy, społeczność, ekskluzywne releasy i narzędzia dla artystów (mix/master, visual, dystrybucja) — ale MVP zaczyna od IPO + rynku.
            </p>
          </div>
        </div>
      </div>
    </section>
  `;
};

// ---------------- LAYOUT & RENDER ----------------
const topNav = () => {
  const active = (state.page === "market" || state.page === "marketArtist") ? "market" : "ipos";
  const showSwitch = ["landing","ipos","market"].includes(state.page);
  const unread = state.hasUnreadNews ? `<span class="badge"></span>` : ``;
  const walletLabel = state.walletConnected ? "Portfel" : "Połącz portfel";

  return `
    <div class="navWrap">
      <div class="bar sticky">
        <div class="row">
          <div class="menuWrap">
            <button class="btn" data-action="menu">☰ Menu</button>
            ${state.menuOpen ? `
              <div class="menu">
                <button class="mItem" data-action="go" data-hash="#/">Home</button>
                <button class="mItem" data-action="go" data-hash="#/about">O nas</button>
                <button class="mItem" data-action="go" data-hash="#/artist">Artysta – aplikuj</button>
                <div class="mSep"></div>
                <button class="mItem" data-action="go" data-hash="#/contact">Kontakt</button>
                <button class="mItem" data-action="go" data-hash="#/privacy">Polityka prywatności</button>
              </div>
            ` : ``}
          </div>
          <button class="brand" data-action="go" data-hash="#/" aria-label="Ampli">
            <span class="brandGlow"></span>
            <span class="wordmark"><span class="wmA">AM</span><span class="wmB">PLI</span></span>
            <span class="sub">klikany prototyp</span>
          </button>
<div class="row" style="justify-content:flex-end;gap:10px">
            <button class="btn ${state.page === "dashboard" ? "primary" : ""}" data-action="go" data-hash="#/dashboard">Dashboard</button>
            <button class="btn bell ${state.page === "news" ? "primary" : ""}" data-action="go" data-hash="#/news" aria-label="Aktualności">
              ${iconBell()}
              ${unread}
            </button>
            <button class="btn primary" data-action="wallet">
              <span class="led ${state.walletConnected ? "on" : ""}"></span>
              ${walletLabel}
            </button>
          </div>
        </div>
      </div>

      ${showSwitch ? `
      <div class="bar switchBar">
        <div class="row" style="justify-content:center">
          <div class="switch" data-active="${active}">
            <div class="thumb" style="left:${active === "ipos" ? "4px" : "50%"}"></div>
            <button class="${active === "ipos" ? "active" : ""}" data-action="go" data-hash="#/ipos">IPOs</button>
            <button class="${active === "market" ? "active" : ""}" data-action="go" data-hash="#/market">Rynek</button>
          </div>
        </div>
      </div>
      ` : ``}
    </div>
  `;
};

const pageContent = () => {
  switch (state.page) {
    case "landing": return pageLanding();
    case "ipos": return pageIPOs();
    case "ipo": return pageIPOProject(state.selectedId || 1);
    case "market": return pageMarket();
    case "marketArtist": return pageMarketArtist(state.selectedMarketId || 1);
    case "dashboard": return pageDashboard();
    case "artistApply": return pageArtistApply();
    case "news": return pageNews();
    case "about": return pageAbout();
    case "contact": return pageContact();
    case "privacy": return pagePrivacy();
    default: return pageLanding();
  }
};

const render = () => {
  const app = $("#app");
  if (!app) return;

  // persist unread news
  localStorage.setItem("ampli_unread", state.hasUnreadNews ? "1" : "0");
  localStorage.setItem("ampli_label", state.labelName);

  app.innerHTML = `
    <div class="container">
      ${topNav()}
      ${pageContent()}
    </div>
  `;
};

// ---------------- EVENTS ----------------
const closeDrawer = () => {
  document.body.classList.remove("drawerOpen");
};

const openDrawer = () => {
  document.body.classList.add("drawerOpen");
};

const closeModal = () => {
  state.expandedLineupId = null;
  render();
};

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-action]");
  if (!t) return;
  const action = t.getAttribute("data-action");
  const hash = t.getAttribute("data-hash");
  const id = Number(t.getAttribute("data-id"));

  if (action === "go") {
    e.preventDefault();
    if (hash) go(hash);
    return;
  }
  if (action === "open") {
    e.preventDefault();
    if (hash) go(hash);
    return;
  }
  if (action === "goIpos") {
    e.preventDefault();
    go("#/ipos");
    return;
  }
  if (action === "menu") {
    state.menuOpen = !state.menuOpen;
    render();
    return;
  }
  if (action === "wallet") {
    state.walletConnected = !state.walletConnected;
    render();
    return;
  }
  if (action === "sort") {
    // handled via change event
    return;
  }
  if (action === "back") {
    e.preventDefault();
    if (hash) go(hash);
    return;
  }
  if (action === "whitepaper") {
    openDrawer();
    return;
  }
  if (action === "closeDrawer") {
    closeDrawer();
    return;
  }
  if (action === "vote") {
    const pid = Number(t.getAttribute("data-id"));
    const v = t.getAttribute("data-v");
    const cur = state.votes[pid];
    if (!cur) return;
    if (cur.mine === v) return;
    if (cur.mine) cur[cur.mine] = Math.max(0, cur[cur.mine] - 1);
    cur[v] += 1;
    cur.mine = v;
    render();
    return;
  }
  if (action === "buyQty") return;
  if (action === "buy") {
    alert("Demo: Kupno tokenów (połącz portfel w MVP). ");
    return;
  }
  if (action === "wish") {
    if (!wishlist.includes(id)) wishlist.unshift(id);
    alert("Dodano do Wishlist (demo). ");
    return;
  }
  if (action === "tf") {
    state.timeframe = t.getAttribute("data-t");
    render();
    return;
  }
  if (action === "side") {
    state.tradeSide = t.getAttribute("data-s");
    render();
    return;
  }
  if (action === "trade") {
    alert(`Demo: ${state.tradeSide === "buy" ? "Kup" : "Sprzedaj"} (orderbook w pełnej wersji).`);
    return;
  }
  if (action === "toggleWishlist") {
    state.wishlistOpen = !state.wishlistOpen;
    render();
    return;
  }
  if (action === "expand") {
    state.expandedLineupId = id;
    render();
    return;
  }
  if (action === "closeModal") {
    closeModal();
    return;
  }
  if (action === "share") {
    shareLineup();
    return;
  }
  if (action === "submitApply") {
    alert("Demo: zgłoszenie wysłane (placeholder). ");
    return;
  }
});


// CLOSE_MENU_OUTSIDE
document.addEventListener("click", (e) => {
  if (!state.menuOpen) return;
  const inside = e.target.closest(".menuWrap");
  const isAction = e.target.closest("[data-action]");
  // if click was on another action inside menuWrap, the main handler will toggle/go; don't double-close here.
  if (inside) return;
  if (isAction) return;
  state.menuOpen = false;
  render();
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (!(el instanceof HTMLElement)) return;
  if (el.matches("select[data-action='sort']")) {
    const v = el.value;
    if (state.page === "ipos") state.ipoSort = v;
    if (state.page === "market") state.marketSort = v;
    render();
  }
});

document.addEventListener("input", (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement)) return;
  if (el.matches("input[data-action='buyQty']")) {
    state.buyQty = Math.max(1, Number(el.value || 1));
  }
  if (el.matches("input[data-action='label']")) {
    state.labelName = el.value || "Twój Label";
    localStorage.setItem("ampli_label", state.labelName);
    const t = document.querySelector('[data-role="labelTitle"]');
    if (t) t.textContent = state.labelName;
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeDrawer();
    closeModal();
    state.menuOpen = false;
    render();
  }
});

window.addEventListener("hashchange", () => {
  const r = parseRoute();
  state.menuOpen = false;
  closeDrawer();
  closeModal();
  if (r.page === "ipo") {
    state.page = "ipo";
    state.selectedId = r.id;
  } else if (r.page === "marketArtist") {
    state.page = "marketArtist";
    state.selectedMarketId = r.id;
  } else {
    state.page = r.page;
  }
  if (state.page === "news") state.hasUnreadNews = false;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
});

// ---------------- INIT ----------------
(() => {
  state.hasUnreadNews = (localStorage.getItem("ampli_unread") ?? "1") === "1";
  state.labelName = localStorage.getItem("ampli_label") || state.labelName;
  if (!location.hash) go("#/");
  const r = parseRoute();
  if (r.page === "ipo") {
    state.page = "ipo";
    state.selectedId = r.id;
  } else if (r.page === "marketArtist") {
    state.page = "marketArtist";
    state.selectedMarketId = r.id;
  } else {
    state.page = r.page;
  }
  if (state.page === "news") state.hasUnreadNews = false;
  render();
})();

function iconSearch() {
  return `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" stroke="currentColor" stroke-width="1.7"/>
    <path d="M16.5 16.5 21 21" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
  </svg>`;
}


