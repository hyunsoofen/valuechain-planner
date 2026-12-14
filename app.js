(function () {
  'use strict';

  const DATA = window.VALUE_CHAIN_DATA;
  const CAT_META = window.CATEGORY_META;
  const COMPANIES_DB = window.COMPANY_VALUATIONS || {};
  const STAGE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  // Layout geometry constants
  const NODE_W = 264;
  const NODE_H = 152;
  const COL_PAD_X = 14;
  const COL_W = NODE_W + COL_PAD_X * 2;
  const COL_GAP = 64;
  const ROW_GAP = 20;
  const STAGE_HEADER_H = 92;
  const WORLD_PAD = 28;

  // Application state
  const state = {
    industryId: 'humanoid',
    activeScenarioId: 'baseline',
    overrides: {}, // { [nodeId]: { valueAddPct: number, shockPct: number } }
    selectedNodeId: null,
    hoveredNodeId: null,
    vaSpotlight: true,
    weightedEdges: true,
    panelCollapsed: false,
    companyModalOpen: false,
    companyStageFilter: 'all',
    companySortBy: 'stage', // 'stage' | 'cap_desc' | 'per_asc' | 'ey_desc' | 'opm_desc'
    liveQuotes: {}, // { [ticker]: { price, changePct, per, eps, marketCap, currency, marketTime, source } }
    liveStatus: 'idle', // 'idle' | 'loading' | 'live' | 'fallback'
    liveFetchedAt: null,
    mobileView: 'map', // 'map' | 'panel'
    activeMobileStage: 0,
    isPlaying: true,
    simMode: 'flow', // 'flow' | 'wave'
    speed: 1.0,
    waveRunning: false,
    waveStage: -1,
    // Camera transform
    tx: 0,
    ty: 0,
    scale: 1,
    isPanning: false,
    panStartX: 0,
    panStartY: 0,
    panOriginTx: 0,
    panOriginTy: 0,
    // Touch pinch state
    pinchStartDist: 0,
    pinchStartScale: 1
  };

  let layout = null;
  let valuation = null;
  let baselineValuation = null;
  let edgePathEls = new Map();
  let particles = [];
  let lastFrameTs = 0;
  let waveTimers = [];

  const els = {
    industryTabs: document.getElementById('industryTabs'),
    btnCompanyDrawer: document.getElementById('btnCompanyDrawer'),
    btnVaSpotlight: document.getElementById('btnVaSpotlight'),
    btnWeightToggle: document.getElementById('btnWeightToggle'),
    btnTogglePanel: document.getElementById('btnTogglePanel'),
    panelToggleLabel: document.getElementById('panelToggleLabel'),
    btnResetOverrides: document.getElementById('btnResetOverrides'),
    companyOverlay: document.getElementById('companyOverlay'),
    companyModal: document.getElementById('companyModal'),
    workspace: document.getElementById('workspace'),
    btnMobileMap: document.getElementById('btnMobileMap'),
    btnMobilePanel: document.getElementById('btnMobilePanel'),
    mobileStageBar: document.getElementById('mobileStageBar'),
    viewport: document.getElementById('viewport'),
    world: document.getElementById('world'),
    topoSvg: document.getElementById('topoSvg'),
    stageColumns: document.getElementById('stageColumns'),
    edgesSvg: document.getElementById('edgesSvg'),
    labelsSvg: document.getElementById('labelsSvg'),
    svgDefs: document.getElementById('svgDefs'),
    edgesGroup: document.getElementById('edgesGroup'),
    edgeLabelsGroup: document.getElementById('edgeLabelsGroup'),
    particlesGroup: document.getElementById('particlesGroup'),
    nodesLayer: document.getElementById('nodesLayer'),
    canvasLegend: document.getElementById('canvasLegend'),
    waveBanner: document.getElementById('waveBanner'),
    waveBannerText: document.getElementById('waveBannerText'),
    btnZoomOut: document.getElementById('btnZoomOut'),
    btnZoomIn: document.getElementById('btnZoomIn'),
    btnZoom100: document.getElementById('btnZoom100'),
    btnFitView: document.getElementById('btnFitView'),
    zoomPercent: document.getElementById('zoomPercent'),
    inspectorContent: document.getElementById('inspectorContent')
  };

  /* ==================== HELPERS ==================== */
  function fmtMoney(val, currency = '$', withSign = false) {
    const abs = Math.abs(Math.round(val));
    const formatted = abs.toLocaleString('en-US');
    if (withSign) {
      return (val >= 0 ? '+' : '-') + currency + formatted;
    }
    return (val < 0 ? '-' : '') + currency + formatted;
  }

  function getIndustry() {
    return DATA[state.industryId];
  }

  function isMobileViewport() {
    return window.innerWidth <= 920;
  }

  function setMobileView(view) {
    state.mobileView = view;
    if (els.workspace) {
      els.workspace.classList.toggle('mobile-show-map', view === 'map');
      els.workspace.classList.toggle('mobile-show-panel', view === 'panel');
    }
    if (els.btnMobileMap) els.btnMobileMap.classList.toggle('active', view === 'map');
    if (els.btnMobilePanel) els.btnMobilePanel.classList.toggle('active', view === 'panel');
    if (view === 'map') {
      requestAnimationFrame(() => applyTransform());
    }
  }

  function updateMobilePanelLabel() {
    if (!els.btnMobilePanel) return;
    if (state.selectedNodeId && valuation && valuation.byId[state.selectedNodeId]) {
      const name = valuation.byId[state.selectedNodeId].node.productName;
      const short = name.length > 11 ? name.slice(0, 11) + '…' : name;
      els.btnMobilePanel.textContent = `${short} 상세`;
    } else {
      els.btnMobilePanel.textContent = '분석 · 시뮬레이터';
    }
  }

  function renderMobileStageBar() {
    if (!els.mobileStageBar) return;
    const ind = getIndustry();
    els.mobileStageBar.innerHTML = ind.stages
      .map(
        (st, idx) =>
          `<button class="m-stage-btn ${state.activeMobileStage === idx ? 'active' : ''}" data-mstage="${idx}" title="${st.title}">${STAGE_LETTERS[idx]}</button>`
      )
      .join('');
    els.mobileStageBar.querySelectorAll('[data-mstage]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        focusStageOnMobile(Number(btn.dataset.mstage));
      });
    });
  }

  function focusStageOnMobile(stageIdx) {
    if (!layout || !layout.stageRects[stageIdx]) return;
    const rect = els.viewport.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    state.activeMobileStage = stageIdx;
    renderMobileStageBar();

    const sr = layout.stageRects[stageIdx];
    const scaleByWidth = (rect.width - 20) / (sr.w + 18);
    const scaleByHeight = (rect.height - 64) / sr.h;
    state.scale = Math.max(0.62, Math.min(1.0, Math.min(scaleByWidth, scaleByHeight * 1.2)));
    state.tx = (rect.width - sr.w * state.scale) / 2 - sr.x * state.scale;
    state.ty = Math.max(10, (rect.height - sr.h * state.scale) / 2 - sr.y * state.scale - 14);
    applyTransform();
    pulseSingleStage(stageIdx);
  }

  function isPublicTicker(ticker) {
    return Boolean(ticker && /^[A-Za-z0-9.\-^=]{1,16}$/.test(ticker));
  }

  function currencySymbol(cur) {
    const map = {
      USD: '$',
      KRW: '₩',
      JPY: '¥',
      CNY: '¥',
      EUR: '€',
      HKD: 'HK$',
      TWD: 'NT$',
      CHF: 'CHF '
    };
    return map[cur] || (cur ? `${cur} ` : '$');
  }

  function fmtPrice(price, cur) {
    if (price === null || price === undefined || !Number.isFinite(price)) return '—';
    const sym = currencySymbol(cur);
    if (cur === 'KRW' || cur === 'JPY') {
      return `${sym}${Math.round(price).toLocaleString('en-US')}`;
    }
    return `${sym}${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function fmtEpsValue(eps, cur) {
    if (eps === null || eps === undefined || !Number.isFinite(eps)) return 'N/A';
    const sign = eps < 0 ? '-' : '';
    const abs = Math.abs(eps);
    const sym = currencySymbol(cur);
    if (cur === 'KRW' || cur === 'JPY') {
      return `${sign}${sym}${Math.round(abs).toLocaleString('en-US')}`;
    }
    return `${sign}${sym}${abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function fmtMarketCap(cap, cur) {
    if (!cap || !Number.isFinite(cap) || cap <= 0) return '—';
    if (cur === 'KRW') {
      if (cap >= 1e12) return `₩${(cap / 1e12).toFixed(1)}조`;
      if (cap >= 1e8) return `₩${Math.round(cap / 1e8).toLocaleString('en-US')}억`;
      return `₩${Math.round(cap).toLocaleString('en-US')}`;
    }
    const sym = currencySymbol(cur);
    if (cap >= 1e12) return `${sym}${(cap / 1e12).toFixed(2)}T`;
    if (cap >= 1e9) return `${sym}${(cap / 1e9).toFixed(1)}B`;
    if (cap >= 1e6) return `${sym}${(cap / 1e6).toFixed(0)}M`;
    return `${sym}${Math.round(cap).toLocaleString('en-US')}`;
  }

  function fmtChangeSpan(pct) {
    if (pct === null || pct === undefined || !Number.isFinite(pct)) return '';
    const cls = pct > 0.05 ? 'up' : pct < -0.05 ? 'down' : 'flat';
    const sign = pct > 0 ? '+' : '';
    return `<span class="chg-badge ${cls}">${sign}${pct.toFixed(1)}%</span>`;
  }

  function fmtLiveTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function buildLiveStatusHtml(compact = false) {
    if (state.liveStatus === 'loading') {
      return `<span class="live-pill is-loading"><span class="live-dot"></span>실시간 연동 중…</span>`;
    }
    if (state.liveStatus === 'live') {
      const t = fmtLiveTime(state.liveFetchedAt);
      return `
        <span class="live-pill is-live"><span class="live-dot"></span>LIVE ${compact ? '' : '· ' + t}</span>
        <button class="refresh-mini-btn" data-live-refresh="1" title="실시간 시세·PER 새로고침">↻ 갱신</button>
      `;
    }
    return `
      <span class="live-pill"><span class="live-dot"></span>기준치</span>
      <button class="refresh-mini-btn" data-live-refresh="1" title="실시간 시세 다시 시도">↻ 연동</button>
    `;
  }

  async function fetchLiveQuotes(forceRefresh = false) {
    if (window.location.protocol === 'file:') {
      state.liveStatus = 'fallback';
      return;
    }

    const ind = getIndustry();
    const raw = COMPANIES_DB[ind.id] || [];
    const tickers = [...new Set(raw.map((c) => c.ticker).filter(isPublicTicker))];
    if (!tickers.length) return;

    const needed = forceRefresh
      ? tickers
      : tickers.filter((t) => !state.liveQuotes[t]);

    if (!needed.length) {
      state.liveStatus = 'live';
      return;
    }

    state.liveStatus = 'loading';
    renderInspector();
    if (state.companyModalOpen) renderCompanyModal();

    try {
      const qs = `symbols=${encodeURIComponent(needed.join(','))}${forceRefresh ? '&refresh=1' : ''}`;
      const res = await fetch(`/api/quotes?${qs}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const map = json?.quotes || {};
      let hitCount = 0;
      for (const [sym, q] of Object.entries(map)) {
        if (q && q.price !== null) {
          state.liveQuotes[sym] = q;
          hitCount++;
        }
      }
      state.liveFetchedAt = json?.fetchedAt || Date.now();
      state.liveStatus = hitCount > 0 || tickers.some((t) => state.liveQuotes[t]) ? 'live' : 'fallback';
    } catch (err) {
      state.liveStatus = tickers.some((t) => state.liveQuotes[t]) ? 'live' : 'fallback';
    }

    renderInspector();
    if (state.companyModalOpen) renderCompanyModal();
  }

  function getIndustryCompanies() {
    const ind = getIndustry();
    const raw = COMPANIES_DB[ind.id] || [];
    const byId = {};
    ind.nodes.forEach((n) => (byId[n.id] = n));

    return raw.map((c) => {
      const node = byId[c.nodeId];
      const valRes = valuation && valuation.byId ? valuation.byId[c.nodeId] : null;
      const q = isPublicTicker(c.ticker) ? state.liveQuotes[c.ticker] : null;

      const isLive = Boolean(q && q.price !== null);
      const livePer =
        q && q.per && q.per > 0
          ? q.per
          : q && q.price && q.eps && q.eps > 0
            ? q.price / q.eps
            : null;
      const effectivePer = livePer !== null ? livePer : c.per;
      const effectiveEps =
        q && typeof q.eps === 'number' ? fmtEpsValue(q.eps, q.currency) : c.eps;
      const earningsYield = effectivePer && effectivePer > 0 ? 100 / effectivePer : null;

      return {
        ...c,
        node,
        stage: node ? node.stage : 0,
        productName: node ? node.productName : '-',
        globalVaShare: valRes ? valRes.globalVaShare : 0,
        isLive,
        price: q ? q.price : null,
        changePct: q ? q.changePct : null,
        currency: q ? q.currency : null,
        marketCap: q ? q.marketCap : null,
        quoteSource: q ? q.source : null,
        per: effectivePer,
        eps: effectiveEps,
        earningsYield
      };
    });
  }

  function fmtPer(c) {
    if (c.per && c.per > 0) return `${c.per.toFixed(1)}x`;
    return c.status || 'N/A';
  }

  function fmtEy(c) {
    if (c.earningsYield !== null) return `${c.earningsYield.toFixed(1)}%`;
    return '—';
  }

  function getEdgeKey(fromId, toId) {
    return `${fromId}__${toId}`;
  }

  function hasAnyOverrides() {
    return Object.values(state.overrides).some(
      (o) => o && ((o.valueAddPct && o.valueAddPct !== 0) || (o.shockPct && o.shockPct !== 0))
    );
  }

  /* ==================== VALUATION ENGINE ==================== */
  function computeValuation(industry, overrides) {
    const byId = {};
    industry.nodes.forEach((n) => (byId[n.id] = n));

    const sorted = [...industry.nodes].sort((a, b) => a.stage - b.stage || a.order - b.order);
    const results = {};
    const stageAdded = industry.stages.map(() => 0);

    for (const node of sorted) {
      const ov = (overrides && overrides[node.id]) || {};
      const vaPct = Number(ov.valueAddPct || 0);
      const shockPct = Number(ov.shockPct || 0);

      const inputItems = node.inputs.map((inp) => {
        const upRes = results[inp.from];
        const upNode = byId[inp.from];
        const contributed = upRes ? upRes.outputValue * inp.share : 0;
        return {
          fromId: inp.from,
          fromNode: upNode,
          share: inp.share,
          role: inp.role,
          contributedValue: contributed
        };
      });

      const inputCost = inputItems.reduce((sum, i) => sum + i.contributedValue, 0);
      const normalValueAdd = Math.max(0, node.baseValueAdd * (1 + vaPct / 100));
      const shockValueAdd = Math.max(0, node.baseValueAdd * (shockPct / 100));
      const totalValueAdd = normalValueAdd + shockValueAdd;
      const outputValue = inputCost + totalValueAdd;
      const vaRatio = outputValue > 0 ? (totalValueAdd / outputValue) * 100 : 0;

      results[node.id] = {
        node,
        inputItems,
        inputCost,
        normalValueAdd,
        shockValueAdd,
        totalValueAdd,
        outputValue,
        vaRatio,
        vaPct,
        shockPct,
        isConverging: node.inputs.length >= 2
      };

      stageAdded[node.stage] += totalValueAdd;
    }

    const stageCumulative = [];
    let running = 0;
    for (let i = 0; i < stageAdded.length; i++) {
      running += stageAdded[i];
      stageCumulative.push(running);
    }

    const downstreamMap = {};
    industry.nodes.forEach((n) => (downstreamMap[n.id] = []));
    industry.nodes.forEach((n) => {
      n.inputs.forEach((inp) => {
        if (downstreamMap[inp.from]) {
          downstreamMap[inp.from].push({
            toId: n.id,
            toNode: n,
            share: inp.share,
            role: inp.role
          });
        }
      });
    });

    const baseStageTotal = stageAdded[0];
    const finalNodes = industry.nodes.filter((n) => n.stage === industry.stages.length - 1);
    const finalTotal = finalNodes.reduce((s, n) => s + results[n.id].outputValue, 0);
    const addedAfterBase = finalTotal - baseStageTotal;
    const multiplier = baseStageTotal > 0 ? finalTotal / baseStageTotal : 1;

    // Compute each node's share of total industry value & identify top value-add hubs
    const rankedNodes = Object.values(results).sort((a, b) => b.totalValueAdd - a.totalValueAdd);
    const topHotspotIds = new Set(rankedNodes.slice(0, 2).map((r) => r.node.id));
    Object.values(results).forEach((r) => {
      r.globalVaShare = finalTotal > 0 ? (r.totalValueAdd / finalTotal) * 100 : 0;
      r.isHotspot = topHotspotIds.has(r.node.id) || r.globalVaShare >= 18;
    });

    return {
      byId: results,
      rankedNodes,
      downstreamMap,
      stageAdded,
      stageCumulative,
      baseStageTotal,
      addedAfterBase,
      finalTotal,
      multiplier
    };
  }

  /* ==================== LAYOUT ENGINE ==================== */
  function computeLayout(industry) {
    const stageBuckets = industry.stages.map(() => []);
    industry.nodes.forEach((n) => stageBuckets[n.stage].push(n));
    stageBuckets.forEach((b) => b.sort((a, b) => a.order - b.order));

    const maxNodesInStage = Math.max(...stageBuckets.map((b) => b.length));
    const colContentH = maxNodesInStage * NODE_H + (maxNodesInStage - 1) * ROW_GAP;
    const colTotalH = STAGE_HEADER_H + colContentH + 36;

    const stageRects = [];
    const nodePos = {};

    industry.stages.forEach((st, sIdx) => {
      const colX = WORLD_PAD + sIdx * (COL_W + COL_GAP);
      const colY = WORLD_PAD;
      stageRects.push({ stage: st, x: colX, y: colY, w: COL_W, h: colTotalH });

      const bucket = stageBuckets[sIdx];
      const bucketH = bucket.length * NODE_H + Math.max(0, bucket.length - 1) * ROW_GAP;
      const startY = colY + STAGE_HEADER_H + 16 + (colContentH - bucketH) / 2;

      bucket.forEach((node, idx) => {
        nodePos[node.id] = {
          x: colX + COL_PAD_X,
          y: startY + idx * (NODE_H + ROW_GAP),
          w: NODE_W,
          h: NODE_H
        };
      });
    });

    const incomingByNode = {};
    const outgoingByNode = {};
    industry.nodes.forEach((n) => {
      incomingByNode[n.id] = [];
      outgoingByNode[n.id] = [];
    });

    industry.nodes.forEach((n) => {
      n.inputs.forEach((inp) => {
        const edge = {
          key: getEdgeKey(inp.from, n.id),
          from: inp.from,
          to: n.id,
          share: inp.share,
          role: inp.role
        };
        incomingByNode[n.id].push(edge);
        outgoingByNode[inp.from].push(edge);
      });
    });

    Object.keys(incomingByNode).forEach((id) => {
      incomingByNode[id].sort((a, b) => nodePos[a.from].y - nodePos[b.from].y);
    });
    Object.keys(outgoingByNode).forEach((id) => {
      outgoingByNode[id].sort((a, b) => nodePos[a.to].y - nodePos[b.to].y);
    });

    const edges = [];
    const inputPorts = {};
    const outputPorts = {};

    industry.nodes.forEach((n) => {
      const inList = incomingByNode[n.id];
      const outList = outgoingByNode[n.id];
      const pos = nodePos[n.id];

      inputPorts[n.id] = inList.map((e, i) => {
        const frac = inList.length === 1 ? 0.5 : 0.24 + (0.52 * i) / (inList.length - 1);
        return { edgeKey: e.key, yOffset: pos.h * frac };
      });

      outputPorts[n.id] = outList.map((e, i) => {
        const frac = outList.length === 1 ? 0.5 : 0.34 + (0.32 * i) / (outList.length - 1);
        return { edgeKey: e.key, yOffset: pos.h * frac };
      });
    });

    industry.nodes.forEach((n) => {
      n.inputs.forEach((inp) => {
        const key = getEdgeKey(inp.from, n.id);
        const fromPos = nodePos[inp.from];
        const toPos = nodePos[n.id];
        const outPort = outputPorts[inp.from].find((p) => p.edgeKey === key);
        const inPort = inputPorts[n.id].find((p) => p.edgeKey === key);

        edges.push({
          key,
          from: inp.from,
          to: n.id,
          share: inp.share,
          role: inp.role,
          x1: fromPos.x + fromPos.w,
          y1: fromPos.y + (outPort ? outPort.yOffset : fromPos.h / 2),
          x2: toPos.x,
          y2: toPos.y + (inPort ? inPort.yOffset : toPos.h / 2)
        });
      });
    });

    const worldW = WORLD_PAD * 2 + industry.stages.length * COL_W + (industry.stages.length - 1) * COL_GAP;
    const worldH = WORLD_PAD * 2 + colTotalH;

    return { stageRects, nodePos, edges, inputPorts, outputPorts, worldW, worldH };
  }

  /* ==================== TOPOGRAPHIC CONTOUR RELIEF ==================== */
  function renderTopographicRelief() {
    const w = layout.worldW;
    const h = layout.worldH;
    els.topoSvg.setAttribute('width', w);
    els.topoSvg.setAttribute('height', h);

    // Build subtle architectural topographic contour loops ascending toward Stage 4/5 summit
    const summitX = w * 0.86;
    const summitY = h * 0.5;
    const rings = [];
    const ringCount = 9;

    for (let i = 1; i <= ringCount; i++) {
      const rx = i * (w * 0.115);
      const ry = i * (h * 0.088);
      const opacity = (0.13 - i * 0.011).toFixed(3);
      const fillOp = (0.028 - i * 0.0022).toFixed(4);
      // Organic slightly contoured alpine ellipse path
      const d = buildContourPath(summitX - i * 28, summitY + Math.sin(i * 1.4) * 16, rx, ry, i);
      rings.push(
        `<path d="${d}" fill="rgba(180, 198, 228, ${Math.max(0.004, fillOp)})" stroke="rgba(203, 218, 240, ${Math.max(0.03, opacity)})" stroke-width="1.2" />`
      );
    }

    els.topoSvg.innerHTML = rings.join('');
  }

  function buildContourPath(cx, cy, rx, ry, seed) {
    const pts = [];
    const steps = 48;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        1 +
        0.045 * Math.sin(a * 3 + seed) +
        0.03 * Math.cos(a * 5 - seed * 0.7);
      pts.push([cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble]);
    }
    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i <= steps; i++) {
      const p = pts[i % steps];
      d += ` L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }
    return d + ' Z';
  }

  /* ==================== ANCESTOR / DESCENDANT TRACING ==================== */
  function getRelatedSets(nodeId) {
    if (!nodeId) return null;
    const industry = getIndustry();
    const byId = {};
    industry.nodes.forEach((n) => (byId[n.id] = n));

    const nodes = new Set([nodeId]);
    const edges = new Set();

    const upQueue = [nodeId];
    while (upQueue.length) {
      const curr = upQueue.shift();
      const node = byId[curr];
      if (!node) continue;
      for (const inp of node.inputs) {
        edges.add(getEdgeKey(inp.from, curr));
        if (!nodes.has(inp.from)) {
          nodes.add(inp.from);
          upQueue.push(inp.from);
        }
      }
    }

    const downQueue = [nodeId];
    while (downQueue.length) {
      const curr = downQueue.shift();
      const downs = valuation.downstreamMap[curr] || [];
      for (const d of downs) {
        edges.add(getEdgeKey(curr, d.toId));
        if (!nodes.has(d.toId)) {
          nodes.add(d.toId);
          downQueue.push(d.toId);
        }
      }
    }

    return { nodes, edges };
  }

  /* ==================== RENDERING ==================== */
  function renderIndustryTabs() {
    els.industryTabs.innerHTML = '';
    Object.values(DATA).forEach((ind) => {
      const btn = document.createElement('button');
      btn.className = `industry-tab ${ind.id === state.industryId ? 'active' : ''}`;
      btn.textContent = ind.shortName;
      btn.addEventListener('click', () => selectIndustry(ind.id));
      els.industryTabs.appendChild(btn);
    });
  }

  function renderLegend() {
    els.canvasLegend.innerHTML = Object.entries(CAT_META)
      .map(
        ([, meta]) =>
          `<span class="legend-item"><span class="legend-swatch" style="background:${meta.color}"></span>${meta.label}</span>`
      )
      .join('');
  }

  function buildWorldGraph() {
    const ind = getIndustry();
    layout = computeLayout(ind);

    els.world.style.width = `${layout.worldW}px`;
    els.world.style.height = `${layout.worldH}px`;
    els.edgesSvg.setAttribute('width', layout.worldW);
    els.edgesSvg.setAttribute('height', layout.worldH);
    els.labelsSvg.setAttribute('width', layout.worldW);
    els.labelsSvg.setAttribute('height', layout.worldH);

    renderTopographicRelief();

    // 1. Render Stepped Elevation Stage Slabs
    els.stageColumns.innerHTML = '';
    layout.stageRects.forEach((r, idx) => {
      const col = document.createElement('div');
      col.className = 'stage-col-bg';
      col.dataset.stage = r.stage.id;
      col.style.left = `${r.x}px`;
      col.style.top = `${r.y}px`;
      col.style.width = `${r.w}px`;
      col.style.height = `${r.h}px`;
      const letter = STAGE_LETTERS[idx] || String(idx + 1);
      col.innerHTML = `
        <div class="stage-col-header">
          <div class="stage-col-top">
            <div class="stage-col-meta">
              <div class="stage-col-tier">
                <span class="stage-letter-dot">${letter}</span>
                <span>TIER 0${idx + 1} · ${r.stage.subtitle.split(' ')[0]}</span>
              </div>
              <h3>${r.stage.title.replace(/^\d+단계\s*·\s*/, '')}</h3>
            </div>
            <div class="stage-col-va-box">
              <span class="stage-col-added" data-stage-added="${idx}">+$0</span>
              <span class="stage-col-elev" data-stage-elev="${idx}">누적 $0</span>
            </div>
          </div>
          <div class="stage-va-bar-row">
            <div class="stage-va-track">
              <div class="stage-va-fill" data-stage-fill="${idx}" style="width:0%"></div>
            </div>
            <span class="stage-va-share-txt" data-stage-share="${idx}">0%</span>
          </div>
        </div>
      `;
      els.stageColumns.appendChild(col);
    });

    // 2. Render Warm Alpine Vermilion Trail Paths
    els.svgDefs.innerHTML = '';
    els.edgesGroup.innerHTML = '';
    els.edgeLabelsGroup.innerHTML = '';
    els.particlesGroup.innerHTML = '';
    edgePathEls.clear();

    const byId = {};
    ind.nodes.forEach((n) => (byId[n.id] = n));

    layout.edges.forEach((edge) => {
      const fromNode = byId[edge.from];
      const toNode = byId[edge.to];

      const gradId = `grad_${edge.key}`;
      const grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      grad.setAttribute('id', gradId);
      grad.setAttribute('gradientUnits', 'userSpaceOnUse');
      grad.setAttribute('x1', edge.x1);
      grad.setAttribute('y1', edge.y1);
      grad.setAttribute('x2', edge.x2);
      grad.setAttribute('y2', edge.y2);

      // Cohesive warm Alpine trail palette: sunrise amber -> vermilion coral
      const s1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      s1.setAttribute('offset', '0%');
      s1.setAttribute('stop-color', '#E59B65');
      const s2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      s2.setAttribute('offset', '100%');
      s2.setAttribute('stop-color', '#E85E3B');
      grad.appendChild(s1);
      grad.appendChild(s2);
      els.svgDefs.appendChild(grad);

      const dx = edge.x2 - edge.x1;
      const stageSpan = toNode.stage - fromNode.stage;
      const cOffset = Math.max(36, dx * 0.44);
      const archY = stageSpan > 1 ? (edge.y1 < edge.y2 ? -36 : 36) : 0;
      const d = `M ${edge.x1} ${edge.y1} C ${edge.x1 + cOffset} ${edge.y1 + archY}, ${edge.x2 - cOffset} ${edge.y2 + archY}, ${edge.x2} ${edge.y2}`;

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', 'edge-path');
      path.setAttribute('stroke', `url(#${gradId})`);
      if (stageSpan > 1) {
        path.setAttribute('stroke-dasharray', '6 5');
      }
      path.dataset.edgeKey = edge.key;
      els.edgesGroup.appendChild(path);

      const totalLen = path.getTotalLength();
      const labelT = stageSpan > 1 ? 0.72 : 0.5;
      const midPt = path.getPointAtLength(totalLen * labelT);

      const labelG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      labelG.setAttribute('class', 'edge-label-group hidden');
      labelG.dataset.edgeKey = edge.key;

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('class', 'edge-label-bg');
      rect.setAttribute('rx', '10');
      rect.setAttribute('ry', '10');

      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('class', 'edge-label-text');
      txt.setAttribute('x', midPt.x);
      txt.setAttribute('y', midPt.y);

      labelG.appendChild(rect);
      labelG.appendChild(txt);
      els.edgeLabelsGroup.appendChild(labelG);

      edgePathEls.set(edge.key, {
        pathEl: path,
        labelG,
        labelRect: rect,
        labelText: txt,
        midPt,
        edge,
        totalLen
      });
    });

    // 3. Render Matte Alabaster Waypoint Cards
    els.nodesLayer.innerHTML = '';
    ind.nodes.forEach((node) => {
      const pos = layout.nodePos[node.id];
      const cat = CAT_META[node.category];
      const isConverging = node.inputs.length >= 2;

      const card = document.createElement('div');
      card.className = `vc-node ${isConverging ? 'converge-node' : ''}`;
      card.dataset.nodeId = node.id;
      card.dataset.stage = node.stage;
      card.style.left = `${pos.x}px`;
      card.style.top = `${pos.y}px`;
      card.style.width = `${pos.w}px`;
      card.style.height = `${pos.h}px`;

      const inPortsHtml = (layout.inputPorts[node.id] || [])
        .map((p) => `<span class="port-dot input-port" style="top:${p.yOffset}px"></span>`)
        .join('');
      const outPortsHtml = (layout.outputPorts[node.id] || [])
        .map((p) => `<span class="port-dot output-port" style="top:${p.yOffset}px"></span>`)
        .join('');

      card.innerHTML = `
        <div class="node-cat-bar" style="background:${cat.color}"></div>
        ${inPortsHtml}
        ${outPortsHtml}
        <div>
          <div class="node-header-row">
            <span class="node-company" title="${node.company}">${node.company}</span>
            <div style="display:flex;align-items:center;gap:4px;">
              <span class="override-dot hidden" data-role="ovDot" title="시뮬레이션 값 조정됨"></span>
              <span class="va-star-badge hidden" data-role="vaStar" title="이 인더스트리의 핵심 부가가치 창출 거점">★ 핵심</span>
              ${isConverging ? `<span class="converge-badge">✦ ${node.inputs.length}조합</span>` : ''}
            </div>
          </div>
          <div class="node-product">${node.productName}</div>
        </div>
        <div class="node-economics">
          <div class="econ-flow-row" data-role="flowRow"></div>
          <div class="value-stack-bar">
            <div class="vs-input" data-role="barIn"></div>
            <div class="vs-added" data-role="barAdd"></div>
            <div class="vs-shock" data-role="barShock"></div>
          </div>
          <div class="node-footer-meta">
            <span class="va-share-global" data-role="globalShare"></span>
            <span class="va-ratio-tag" data-role="vaRatio"></span>
          </div>
        </div>
      `;

      card.addEventListener('click', (e) => {
        e.stopPropagation();
        selectNode(node.id);
      });
      card.addEventListener('mouseenter', () => {
        state.hoveredNodeId = node.id;
        updateHighlightStates();
      });
      card.addEventListener('mouseleave', () => {
        if (state.hoveredNodeId === node.id) {
          state.hoveredNodeId = null;
          updateHighlightStates();
        }
      });

      els.nodesLayer.appendChild(card);
    });

    initParticles();
    renderMobileStageBar();
    updateDynamicValues();
  }

  function updateDynamicValues(opts = {}) {
    const ind = getIndustry();
    const cur = ind.currency;
    valuation = computeValuation(ind, state.overrides);
    baselineValuation = computeValuation(ind, {});

    els.btnResetOverrides.classList.toggle('hidden', !hasAnyOverrides());

    // Update Stage Slab Value-Add Headers & Share Bars
    const totalVal = Math.max(1, valuation.finalTotal);
    els.stageColumns.querySelectorAll('[data-stage-elev]').forEach((el) => {
      const sIdx = Number(el.dataset.stageElev);
      const stAdded = valuation.stageAdded[sIdx];
      const stShare = (stAdded / totalVal) * 100;
      const addedEl = els.stageColumns.querySelector(`[data-stage-added="${sIdx}"]`);
      const fillEl = els.stageColumns.querySelector(`[data-stage-fill="${sIdx}"]`);
      const shareEl = els.stageColumns.querySelector(`[data-stage-share="${sIdx}"]`);

      if (addedEl) {
        addedEl.textContent = sIdx === 0 ? `원천 ${fmtMoney(stAdded, cur)}` : `+${fmtMoney(stAdded, cur)}`;
      }
      el.textContent = `누적 ${fmtMoney(valuation.stageCumulative[sIdx], cur)}`;
      if (fillEl) fillEl.style.width = `${Math.min(100, stShare)}%`;
      if (shareEl) shareEl.textContent = `${stShare.toFixed(1)}%`;
    });

    // Update Alabaster Node Cards
    els.nodesLayer.querySelectorAll('.vc-node').forEach((card) => {
      const id = card.dataset.nodeId;
      const res = valuation.byId[id];
      if (!res) return;

      const flowRowEl = card.querySelector('[data-role="flowRow"]');
      const barIn = card.querySelector('[data-role="barIn"]');
      const barAdd = card.querySelector('[data-role="barAdd"]');
      const barShock = card.querySelector('[data-role="barShock"]');
      const globalShareEl = card.querySelector('[data-role="globalShare"]');
      const vaRatioEl = card.querySelector('[data-role="vaRatio"]');
      const ovDot = card.querySelector('[data-role="ovDot"]');
      const vaStar = card.querySelector('[data-role="vaStar"]');

      ovDot.classList.toggle('hidden', res.vaPct === 0 && res.shockPct === 0);
      const showHotspot = state.vaSpotlight && res.isHotspot;
      card.classList.toggle('va-hotspot', showHotspot);
      vaStar.classList.toggle('hidden', !showHotspot);

      const shockTag =
        res.shockValueAdd > 0
          ? `<span class="econ-shock-tag">(충격+${fmtMoney(res.shockValueAdd, cur)})</span>`
          : '';

      if (res.inputCost > 0) {
        flowRowEl.innerHTML = `
          <span class="econ-in">${fmtMoney(res.inputCost, cur)}</span>
          <span class="econ-arrow">→</span>
          <span class="econ-va-pill">+${fmtMoney(res.totalValueAdd, cur)}</span>
          <span class="econ-arrow">→</span>
          <span class="econ-total">${fmtMoney(res.outputValue, cur)}${shockTag}</span>
        `;
      } else {
        flowRowEl.innerHTML = `
          <span class="econ-in">초기 원천</span>
          <span class="econ-va-pill base-origin">+${fmtMoney(res.totalValueAdd, cur)}</span>
          <span class="econ-total">${fmtMoney(res.outputValue, cur)}${shockTag}</span>
        `;
      }

      const denom = Math.max(1, res.outputValue);
      barIn.style.width = `${(res.inputCost / denom) * 100}%`;
      barAdd.style.width = `${(res.normalValueAdd / denom) * 100}%`;
      barShock.style.width = `${(res.shockValueAdd / denom) * 100}%`;

      globalShareEl.textContent = `전체 가치 기여 ${res.globalVaShare.toFixed(1)}%`;
      vaRatioEl.textContent =
        res.inputCost > 0 ? `자체 부가가치 ${res.vaRatio.toFixed(0)}%` : '기초 원가 100%';
    });

    // Update Trail Thicknesses & Floating Callout Labels
    const maxFlow = Math.max(
      1,
      ...layout.edges.map((e) => valuation.byId[e.from].outputValue * e.share)
    );

    edgePathEls.forEach((item) => {
      const flowVal = valuation.byId[item.edge.from].outputValue * item.edge.share;
      const strokeW = state.weightedEdges
        ? 2.2 + Math.sqrt(flowVal / maxFlow) * 5.2
        : 2.6;
      item.pathEl.setAttribute('stroke-width', strokeW.toFixed(2));
      item.pathEl.setAttribute('opacity', '0.68');

      const labelStr = `${item.edge.role} · ${fmtMoney(flowVal, cur)}`;
      item.labelText.textContent = labelStr;
      const estW = Math.max(96, labelStr.length * 8.2 + 24);
      item.labelRect.setAttribute('x', item.midPt.x - estW / 2);
      item.labelRect.setAttribute('y', item.midPt.y - 12);
      item.labelRect.setAttribute('width', estW);
      item.labelRect.setAttribute('height', 24);
    });

    updateHighlightStates();
    if (opts.liveSliderUpdate) {
      updateNodeInspectorLive();
    } else {
      renderInspector();
    }
  }

  function updateHighlightStates() {
    const focusId = state.hoveredNodeId || state.selectedNodeId;
    const related = getRelatedSets(focusId);

    els.nodesLayer.querySelectorAll('.vc-node').forEach((card) => {
      const id = card.dataset.nodeId;
      card.classList.toggle('selected', id === state.selectedNodeId);
      if (!related) {
        card.classList.remove('dimmed', 'related');
      } else {
        const isRel = related.nodes.has(id);
        card.classList.toggle('dimmed', !isRel);
        card.classList.toggle('related', isRel && id !== state.selectedNodeId);
      }
    });

    edgePathEls.forEach((item, key) => {
      if (!related) {
        item.pathEl.classList.remove('dimmed', 'highlighted');
        item.labelG.classList.add('hidden');
      } else {
        const isRel = related.edges.has(key);
        item.pathEl.classList.toggle('dimmed', !isRel);
        item.pathEl.classList.toggle('highlighted', isRel);
        const isDirect = item.edge.from === focusId || item.edge.to === focusId;
        item.labelG.classList.toggle('hidden', !isDirect);
      }
    });
  }

  /* ==================== VALUE ASCENT PROFILE SVG CHART ==================== */
  function buildAscentChartSvg(highlightStageIdx = -1) {
    const vals = valuation.stageCumulative;
    const maxVal = Math.max(1, vals[vals.length - 1]);
    const w = 340;
    const h = 72;
    const padX = 14;
    const padTop = 12;
    const padBot = 12;
    const usableW = w - padX * 2;
    const usableH = h - padTop - padBot;

    const pts = vals.map((v, i) => {
      const x = padX + (usableW * i) / (vals.length - 1);
      const y = h - padBot - (v / maxVal) * usableH;
      return { x, y, v, i };
    });

    // Smooth polyline
    const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(h - padBot).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(h - padBot).toFixed(1)} Z`;

    const dots = pts
      .map((p) => {
        const isHi = p.i === highlightStageIdx;
        const r = isHi ? 9.5 : 7.5;
        const fill = isHi ? '#141D2F' : '#E85E3B';
        return `
          <g class="ascent-dot" data-pulse-stage="${p.i}">
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="#EFF3F9" stroke-width="1.6" />
            <text x="${p.x.toFixed(1)}" y="${(p.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="central" fill="#FFFFFF" font-size="8.5" font-weight="800">${STAGE_LETTERS[p.i]}</text>
          </g>
        `;
      })
      .join('');

    return `
      <svg class="ascent-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="ascentFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E85E3B" stop-opacity="0.28" />
            <stop offset="100%" stop-color="#E85E3B" stop-opacity="0.03" />
          </linearGradient>
        </defs>
        <line x1="${padX}" y1="${h - padBot}" x2="${w - padX}" y2="${h - padBot}" stroke="rgba(20,29,47,0.12)" stroke-width="1" />
        <path d="${areaD}" fill="url(#ascentFill)" />
        <path d="${lineD}" fill="none" stroke="#E85E3B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        ${dots}
      </svg>
    `;
  }

  /* ==================== FLOATING ALABASTER INSPECTOR STACK ==================== */
  function renderInspector() {
    const ind = getIndustry();
    if (!state.selectedNodeId || !valuation.byId[state.selectedNodeId]) {
      renderOverviewCards(ind);
      return;
    }
    renderNodeCards(ind, valuation.byId[state.selectedNodeId]);
  }

  function renderDeltaSpan(diff, base) {
    if (Math.abs(diff) < 1 || base <= 0) return '';
    const pct = (diff / base) * 100;
    return `<span class="metric-delta ${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '+' : ''}${pct.toFixed(1)}%</span>`;
  }

  function renderOverviewCards(ind) {
    const cur = ind.currency;
    const addedDiff = valuation.addedAfterBase - baselineValuation.addedAfterBase;
    const finalDiff = valuation.finalTotal - baselineValuation.finalTotal;

    const convergingNodes = ind.nodes
      .filter((n) => n.inputs.length >= 2)
      .sort((a, b) => a.stage - b.stage);

    const scenarioChipsHtml = ind.scenarios
      .map(
        (sc) =>
          `<button class="scenario-chip ${sc.id === state.activeScenarioId ? 'active' : ''}" data-scenario="${sc.id}" title="${sc.desc}">${sc.name}</button>`
      )
      .join('');

    const waypointsHtml = convergingNodes
      .map((n, idx) => {
        const res = valuation.byId[n.id];
        const letter = STAGE_LETTERS[idx] || String(idx + 1);
        return `
          <button class="waypoint-item" data-jump="${n.id}">
            <span class="wp-circle">${letter}</span>
            <div class="wp-texts">
              <div class="wp-name">${n.productName}</div>
              <div class="wp-sub">${n.inputs.length}개 조합 · ${fmtMoney(res.outputValue, cur)}</div>
            </div>
          </button>
        `;
      })
      .join('');

    const STAGE_DIST_COLORS = ['#64748B', '#D49A6A', '#E67E50', '#E85E3B', '#B83B24'];
    const totalFinal = Math.max(1, valuation.finalTotal);
    const stageDistSegs = valuation.stageAdded
      .map((amt, i) => {
        const pct = (amt / totalFinal) * 100;
        return `<div class="stage-dist-seg" data-pulse-stage="${i}" style="width:${pct}%;background:${STAGE_DIST_COLORS[i]}" title="${ind.stages[i].title}: +${fmtMoney(amt, cur)} (${pct.toFixed(1)}%)"></div>`;
      })
      .join('');

    const stageDistCells = valuation.stageAdded
      .map((amt, i) => {
        const pct = (amt / totalFinal) * 100;
        return `
          <div class="stage-dist-cell" data-pulse-stage="${i}" title="${ind.stages[i].title}">
            <span class="stage-dist-lbl">${STAGE_LETTERS[i]}단계</span>
            <span class="stage-dist-pct">${pct.toFixed(0)}%</span>
            <span class="stage-dist-amt">+${fmtMoney(amt, cur)}</span>
          </div>
        `;
      })
      .join('');

    const topCreatorsHtml = valuation.rankedNodes
      .slice(0, 3)
      .map((r, idx) => {
        const pct = r.globalVaShare;
        return `
          <button class="rank-item" data-jump="${r.node.id}">
            <div class="rank-top">
              <span class="rank-name">${idx + 1}. ${r.node.productName}</span>
              <span class="rank-val">+${fmtMoney(r.totalValueAdd, cur)}</span>
            </div>
            <div class="rank-bar-track">
              <div class="rank-bar-fill" style="width:${Math.min(100, pct * 2.2)}%"></div>
            </div>
            <div class="rank-sub">
              <span>${r.node.company}</span>
              <span>전체 가치의 <strong>${pct.toFixed(1)}%</strong> 창출</span>
            </div>
          </button>
        `;
      })
      .join('');

    const companies = getIndustryCompanies();
    const miniCoHtml = companies
      .map((c) => {
        const letter = STAGE_LETTERS[c.stage] || 'A';
        const priceLine = c.isLive
          ? `${fmtPrice(c.price, c.currency)}${fmtChangeSpan(c.changePct)}${c.marketCap ? ` · 시총 ${fmtMarketCap(c.marketCap, c.currency)}` : ''}`
          : `${c.ticker} · ${c.productName}`;
        return `
          <button class="mini-co-row" data-jump="${c.nodeId}" title="${c.productName} 노드로 이동">
            <div class="mini-co-left">
              <span class="wp-circle navy">${letter}</span>
              <div class="wp-texts">
                <div class="mini-co-name">${c.name} <span class="co-ticker">${c.ticker}</span></div>
                <div class="mini-co-sub">${priceLine}</div>
              </div>
            </div>
            <div class="mini-co-metrics">
              <div class="metric-chip">
                <span class="metric-chip-lbl">PER</span>
                <span class="metric-chip-val">${fmtPer(c)}</span>
              </div>
              <div class="metric-chip ey">
                <span class="metric-chip-lbl">주당이익률</span>
                <span class="metric-chip-val">${fmtEy(c)}</span>
              </div>
            </div>
          </button>
        `;
      })
      .join('');

    els.inspectorContent.innerHTML = `
      <!-- Card 1: Tour Planner Style Header -->
      <div class="paper-card">
        <div class="card-meta-bar">
          <span class="card-meta-left">▲ ValueChain Planner</span>
          <span class="card-meta-right">${ind.unitLabel}</span>
        </div>
        <div>
          <div class="micro-label">INDUSTRY ROUTE</div>
          <h2 class="editorial-title kr-title" style="margin-top:3px;">${ind.name}</h2>
        </div>
        <p class="card-subtitle">${ind.description}</p>
      </div>

      <!-- Card 2: DISTANCE / ASCENT / SUMMIT + Elevation Profile & Stage Value-Add Distribution -->
      <div class="paper-card">
        <div class="metrics-trio">
          <div class="metric-col">
            <span class="micro-label">BASE INPUT</span>
            <div class="metric-num">${fmtMoney(valuation.baseStageTotal, cur)}</div>
          </div>
          <div class="metric-col">
            <span class="micro-label">VALUE ASCENT</span>
            <div class="metric-num coral">
              ${fmtMoney(valuation.addedAfterBase, cur, true)}
              ${renderDeltaSpan(addedDiff, baselineValuation.addedAfterBase)}
            </div>
          </div>
          <div class="metric-col">
            <span class="micro-label">SUMMIT · ${valuation.multiplier.toFixed(1)}x</span>
            <div class="metric-num">
              ${fmtMoney(valuation.finalTotal, cur)}
              ${renderDeltaSpan(finalDiff, baselineValuation.finalTotal)}
            </div>
          </div>
        </div>
        <div class="ascent-chart-wrap" title="각 단계(A~E)를 클릭하면 해당 단계의 부가가치 창출을 강조합니다">
          ${buildAscentChartSvg(state.waveStage)}
        </div>
        <div class="stage-va-dist">
          <div class="micro-label">단계별 부가가치 점유 비중 (VALUE CAPTURE BY TIER)</div>
          <div class="stage-dist-bar">${stageDistSegs}</div>
          <div class="stage-dist-legend">${stageDistCells}</div>
        </div>
      </div>

      <!-- Card 3: Value Chain Company List (PER & Earnings Yield) -->
      <div class="paper-card">
        <div class="card-meta-bar">
          <span class="micro-label">COMPANY LIST · LIVE VALUATION</span>
          <div style="display:flex;align-items:center;gap:5px;">
            ${buildLiveStatusHtml(true)}
          </div>
        </div>
        <div class="mini-co-list">${miniCoHtml}</div>
        <button class="open-full-list-btn" id="btnOpenCompanyModal">
          📋 전체 기업 표 보기 (실시간 주가 · 시총 · PER · 주당 이익률)
        </button>
      </div>

      <!-- Card 4: Top Value-Add Capture Ranking -->
      <div class="paper-card">
        <div class="card-meta-bar">
          <span class="micro-label">TOP VALUE-ADD CREATORS</span>
          <span class="card-meta-right">최대 부가가치 창출 거점</span>
        </div>
        <div class="rank-list">${topCreatorsHtml}</div>
      </div>

      <!-- Card 4: SUN-Style Flow Slider + Winter/Summer Mode Switch + Scenarios -->
      <div class="paper-card">
        <div class="sun-slider-block">
          <div class="sun-slider-head">
            <span class="micro-label">FLOW VELOCITY</span>
            <span class="sun-readout" id="speedReadout">${state.speed.toFixed(1)}x</span>
          </div>
          <input type="range" min="0.4" max="2.2" step="0.2" value="${state.speed}" class="alpine-slider" id="speedSlider" />
          <div class="sun-slider-ends">
            <span>Slow</span>
            <span>Fast</span>
          </div>
        </div>

        <div class="segmented-control">
          <button class="seg-btn ${state.simMode === 'flow' ? 'active' : ''}" id="btnModeFlow">
            ${state.isPlaying ? '⏸ 연속 흐름' : '▶ 흐름 재생'}
          </button>
          <button class="seg-btn ${state.simMode === 'wave' ? 'active' : ''}" id="btnModeWave">
            ⏭ 단계별 전파
          </button>
        </div>

        <div>
          <div class="micro-label" style="margin-bottom:6px;">SCENARIO PRESETS</div>
          <div class="scenario-grid">${scenarioChipsHtml}</div>
        </div>
      </div>

      <!-- Card 5: WAYPOINTS A B C D (Convergence Hubs) -->
      <div class="paper-card">
        <div class="card-meta-bar">
          <span class="micro-label">CONVERGENCE WAYPOINTS</span>
          <span class="card-meta-right">클릭해 조합 구조(BOM) 분석</span>
        </div>
        <div class="waypoints-grid">
          ${waypointsHtml}
        </div>
      </div>
    `;

    // Bind Overview Events
    document.getElementById('speedSlider').addEventListener('input', (e) => {
      state.speed = Number(e.target.value);
      document.getElementById('speedReadout').textContent = `${state.speed.toFixed(1)}x`;
    });

    document.getElementById('btnModeFlow').addEventListener('click', () => {
      if (state.waveRunning) {
        clearWaveTimers();
        state.simMode = 'flow';
        state.isPlaying = true;
      } else {
        state.simMode = 'flow';
        state.isPlaying = !state.isPlaying;
      }
      renderInspector();
    });

    document.getElementById('btnModeWave').addEventListener('click', () => {
      state.simMode = 'wave';
      if (isMobileViewport()) {
        setMobileView('map');
        fitToViewport(true);
      }
      runStepWave();
      renderInspector();
    });

    els.inspectorContent.querySelectorAll('[data-scenario]').forEach((btn) => {
      btn.addEventListener('click', () => applyScenario(btn.dataset.scenario));
    });

    els.inspectorContent.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => selectNode(btn.dataset.jump));
    });

    els.inspectorContent.querySelectorAll('[data-pulse-stage]').forEach((dot) => {
      dot.addEventListener('click', () => pulseSingleStage(Number(dot.dataset.pulseStage)));
    });

    const openModalBtn = document.getElementById('btnOpenCompanyModal');
    if (openModalBtn) {
      openModalBtn.addEventListener('click', openCompanyModal);
    }

    els.inspectorContent.querySelectorAll('[data-live-refresh]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        fetchLiveQuotes(true);
      });
    });
  }

  function buildNodeLiveMetricsHtml(ind, res) {
    const node = res.node;
    const cur = ind.currency;
    const baseRes = baselineValuation.byId[node.id];
    const diffOut = res.outputValue - baseRes.outputValue;

    const denom = Math.max(1, res.outputValue);
    const bomSegments = [];
    const bomItemsHtml = [];

    res.inputItems.forEach((inp, idx) => {
      const pct = (inp.contributedValue / denom) * 100;
      const upCat = CAT_META[inp.fromNode.category];
      const letter = STAGE_LETTERS[idx] || String(idx + 1);
      bomSegments.push(
        `<div class="bom-seg" style="width:${pct}%;background:${upCat.color}" title="${inp.fromNode.productName}"></div>`
      );
      bomItemsHtml.push(`
        <button class="waypoint-item full-row" data-jump="${inp.fromId}">
          <div class="waypoint-left">
            <span class="wp-circle navy">${letter}</span>
            <div class="wp-texts">
              <div class="wp-name">${inp.fromNode.productName}</div>
              <div class="wp-sub">${inp.role}${inp.share < 1 ? ` (${Math.round(inp.share * 100)}% 분배)` : ''} · ${inp.fromNode.company}</div>
            </div>
          </div>
          <div class="wp-val-col">
            <span class="wp-val">${fmtMoney(inp.contributedValue, cur)}</span>
            <span class="wp-pct">${pct.toFixed(1)}%</span>
          </div>
        </button>
      `);
    });

    const vaPctShare = (res.totalValueAdd / denom) * 100;
    bomSegments.push(
      `<div class="bom-seg" style="width:${vaPctShare}%;background:#E85E3B" title="당사 부가가치"></div>`
    );
    bomItemsHtml.push(`
      <div class="waypoint-item full-row self-va">
        <div class="waypoint-left">
          <span class="wp-circle">+</span>
          <div class="wp-texts">
            <div class="wp-name">당사 창출 부가가치${res.shockValueAdd > 0 ? ' (병목 포함)' : ''}</div>
            <div class="wp-sub">${node.company}</div>
          </div>
        </div>
        <div class="wp-val-col">
          <span class="wp-val" style="color:var(--coral);">+${fmtMoney(res.totalValueAdd, cur)}</span>
          <span class="wp-pct">${vaPctShare.toFixed(1)}%</span>
        </div>
      </div>
    `);

    const downstreams = valuation.downstreamMap[node.id] || [];
    const downstreamHtml = downstreams.length
      ? downstreams
          .map((d) => {
            const sentVal = res.outputValue * d.share;
            return `
              <button class="waypoint-item full-row" data-jump="${d.toId}">
                <div class="waypoint-left">
                  <span class="wp-circle">→</span>
                  <div class="wp-texts">
                    <div class="wp-name">${d.toNode.productName}</div>
                    <div class="wp-sub">${d.role}${d.share < 1 ? ` (${Math.round(d.share * 100)}% 공급)` : ''} · ${d.toNode.stage + 1}단계</div>
                  </div>
                </div>
                <div class="wp-val-col">
                  <span class="wp-val">${fmtMoney(sentVal, cur)}</span>
                  <span class="wp-pct">TIER 0${d.toNode.stage + 1}</span>
                </div>
              </button>
            `;
          })
          .join('')
      : `<p class="card-subtitle">최종 시장 가치 실현 정점(Summit) 단계입니다.</p>`;

    return {
      ascentCard: `
        <div class="paper-card">
          <div class="metrics-trio">
            <div class="metric-col">
              <span class="micro-label">UPSTREAM</span>
              <div class="metric-num">${fmtMoney(res.inputCost, cur)}</div>
            </div>
            <div class="metric-col">
              <span class="micro-label">VALUE ADD</span>
              <div class="metric-num coral">+${fmtMoney(res.totalValueAdd, cur)}</div>
            </div>
            <div class="metric-col">
              <span class="micro-label">OUTPUT</span>
              <div class="metric-num">
                ${fmtMoney(res.outputValue, cur)}
                ${renderDeltaSpan(diffOut, baseRes.outputValue)}
              </div>
            </div>
          </div>
          <div class="ascent-chart-wrap">
            ${buildAscentChartSvg(node.stage)}
          </div>
        </div>
      `,
      bomCard: `
        <div class="paper-card">
          <div class="card-meta-bar">
            <span class="micro-label">${res.isConverging ? 'CONVERGENCE BOM WAYPOINTS' : 'VALUE COMPOSITION'}</span>
            <span class="card-meta-right">${res.inputItems.length}개 투입 + 부가가치</span>
          </div>
          <div class="bom-stacked">${bomSegments.join('')}</div>
          <div class="waypoints-grid">${bomItemsHtml.join('')}</div>
        </div>
      `,
      downstreamHtml
    };
  }

  function updateNodeInspectorLive() {
    if (!state.selectedNodeId || !valuation.byId[state.selectedNodeId]) return;
    const ind = getIndustry();
    const res = valuation.byId[state.selectedNodeId];
    const parts = buildNodeLiveMetricsHtml(ind, res);

    const ascentSlot = document.getElementById('insAscentSlot');
    const bomSlot = document.getElementById('insBomSlot');
    const downSlot = document.getElementById('insDownstreamList');
    const resetNodeBtn = document.getElementById('btnResetNode');

    if (ascentSlot) {
      ascentSlot.innerHTML = parts.ascentCard;
      ascentSlot.querySelectorAll('[data-pulse-stage]').forEach((dot) => {
        dot.addEventListener('click', () => pulseSingleStage(Number(dot.dataset.pulseStage)));
      });
    }
    if (bomSlot) {
      bomSlot.innerHTML = parts.bomCard;
      bomSlot.querySelectorAll('[data-jump]').forEach((btn) => {
        btn.addEventListener('click', () => selectNode(btn.dataset.jump));
      });
    }
    if (downSlot) {
      downSlot.innerHTML = parts.downstreamHtml;
      downSlot.querySelectorAll('[data-jump]').forEach((btn) => {
        btn.addEventListener('click', () => selectNode(btn.dataset.jump));
      });
    }
    if (resetNodeBtn) {
      resetNodeBtn.classList.toggle('hidden', res.vaPct === 0 && res.shockPct === 0);
    }
  }

  function renderNodeCards(ind, res) {
    const node = res.node;
    const stageInfo = ind.stages[node.stage];
    const parts = buildNodeLiveMetricsHtml(ind, res);
    const nodeCompanies = getIndustryCompanies().filter((c) => c.nodeId === node.id);

    const nodeCoCardHtml = nodeCompanies.length
      ? `
      <div class="paper-card">
        <div class="card-meta-bar">
          <span class="micro-label">LINKED COMPANIES · PER &amp; 주당 이익률</span>
          <button class="reset-inline" id="btnOpenCompanyModalFromNode">전체 기업 리스트 →</button>
        </div>
        <div class="mini-co-list">
          ${nodeCompanies
            .map(
              (c) => `
            <div class="mini-co-row" style="cursor:default;">
              <div class="mini-co-left">
                <div class="wp-texts">
                  <div class="mini-co-name">${c.name} <span class="co-ticker">${c.ticker}</span></div>
                  <div class="mini-co-sub">${
                    c.isLive
                      ? `${fmtPrice(c.price, c.currency)}${fmtChangeSpan(c.changePct)}${c.marketCap ? ` · 시총 ${fmtMarketCap(c.marketCap, c.currency)}` : ''} · EPS ${c.eps}`
                      : `EPS ${c.eps} · 영업이익률 ${c.opm !== null && c.opm !== undefined ? c.opm.toFixed(1) + '%' : 'N/A'}`
                  }</div>
                </div>
              </div>
              <div class="mini-co-metrics">
                <div class="metric-chip">
                  <span class="metric-chip-lbl">PER</span>
                  <span class="metric-chip-val">${fmtPer(c)}</span>
                </div>
                <div class="metric-chip ey">
                  <span class="metric-chip-lbl">주당이익률</span>
                  <span class="metric-chip-val">${fmtEy(c)}</span>
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
      `
      : '';

    els.inspectorContent.innerHTML = `
      <!-- Card 1: Node Header -->
      <div class="paper-card">
        <div class="card-meta-bar">
          <span class="card-meta-left">
            <span class="stage-letter-dot">${STAGE_LETTERS[node.stage]}</span>
            <span>${stageInfo.title}</span>
            ${res.isConverging ? `<span class="converge-badge">✦ ${res.inputItems.length}조합</span>` : ''}
          </span>
          <button class="back-chip" id="btnBackOverview">← 전체 요약</button>
        </div>
        <div>
          <div class="micro-label">${node.company}</div>
          <h2 class="editorial-title kr-title" style="margin-top:3px;">${node.productName}</h2>
        </div>
        <p class="card-subtitle">${node.valueAddActivity}</p>
      </div>

      <!-- Node Companies Valuation Card -->
      ${nodeCoCardHtml}

      <!-- Card 2: Live Ascent & Equation -->
      <div id="insAscentSlot">${parts.ascentCard}</div>

      <!-- Card 3: Warm Gradient What-If Sliders -->
      <div class="paper-card">
        <div class="card-meta-bar">
          <span class="micro-label">WHAT-IF SIMULATION</span>
          <button class="reset-inline ${res.vaPct === 0 && res.shockPct === 0 ? 'hidden' : ''}" id="btnResetNode">이 노드 초기화</button>
        </div>

        <div class="sun-slider-block">
          <div class="sun-slider-head">
            <span style="font-size:11.5px;font-weight:700;">부가가치 · 기술 프리미엄 변동</span>
            <span class="sun-readout" id="vaSliderVal">${res.vaPct > 0 ? '+' : ''}${res.vaPct}%</span>
          </div>
          <input type="range" min="-50" max="100" step="5" value="${res.vaPct}" class="alpine-slider" id="vaSlider" />
          <div class="sun-slider-ends">
            <span>원가절감 -50%</span>
            <span>기본 0%</span>
            <span>고부가 +100%</span>
          </div>
        </div>

        <div class="sun-slider-block" style="margin-top:4px;">
          <div class="sun-slider-head">
            <span style="font-size:11.5px;font-weight:700;">공급 병목 · 원가 충격</span>
            <span class="sun-readout" style="color:var(--coral);" id="shockSliderVal">+${res.shockPct}%</span>
          </div>
          <input type="range" min="0" max="100" step="5" value="${res.shockPct}" class="alpine-slider shock-track" id="shockSlider" />
          <div class="sun-slider-ends">
            <span>정상 0%</span>
            <span>병목 충격 +100%</span>
          </div>
        </div>
      </div>

      <!-- Card 4: BOM Composition -->
      <div id="insBomSlot">${parts.bomCard}</div>

      <!-- Card 5: Downstream Trail -->
      <div class="paper-card">
        <div class="card-meta-bar">
          <span class="micro-label">NEXT TRAIL (DOWNSTREAM)</span>
        </div>
        <div class="waypoints-grid" id="insDownstreamList">${parts.downstreamHtml}</div>
      </div>
    `;

    document.getElementById('btnBackOverview').addEventListener('click', () => selectNode(null));

    els.inspectorContent.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => selectNode(btn.dataset.jump));
    });
    els.inspectorContent.querySelectorAll('[data-pulse-stage]').forEach((dot) => {
      dot.addEventListener('click', () => pulseSingleStage(Number(dot.dataset.pulseStage)));
    });

    document.getElementById('vaSlider').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      setNodeOverride(node.id, { valueAddPct: v }, true);
      document.getElementById('vaSliderVal').textContent = `${v > 0 ? '+' : ''}${v}%`;
    });

    document.getElementById('shockSlider').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      setNodeOverride(node.id, { shockPct: v }, true);
      document.getElementById('shockSliderVal').textContent = `+${v}%`;
    });

    document.getElementById('btnResetNode').addEventListener('click', () => {
      delete state.overrides[node.id];
      state.activeScenarioId = hasAnyOverrides() ? 'custom' : 'baseline';
      updateDynamicValues();
    });

    const nodeModalBtn = document.getElementById('btnOpenCompanyModalFromNode');
    if (nodeModalBtn) {
      nodeModalBtn.addEventListener('click', openCompanyModal);
    }
  }

  /* ==================== FULL COMPANY VALUATION MODAL ==================== */
  function openCompanyModal() {
    state.companyModalOpen = true;
    els.companyOverlay.classList.remove('hidden');
    renderCompanyModal();
  }

  function closeCompanyModal() {
    state.companyModalOpen = false;
    els.companyOverlay.classList.add('hidden');
  }

  function renderCompanyModal() {
    if (!state.companyModalOpen) return;
    const ind = getIndustry();
    const allCompanies = getIndustryCompanies();

    // Summary stats across listed profitable companies
    const validPer = allCompanies.filter((c) => c.per && c.per > 0);
    const avgPer = validPer.length
      ? validPer.reduce((s, c) => s + c.per, 0) / validPer.length
      : null;
    const avgEy = validPer.length
      ? validPer.reduce((s, c) => s + c.earningsYield, 0) / validPer.length
      : null;
    const validOpm = allCompanies.filter((c) => typeof c.opm === 'number');
    const avgOpm = validOpm.length
      ? validOpm.reduce((s, c) => s + c.opm, 0) / validOpm.length
      : null;

    // Filter by stage
    let list =
      state.companyStageFilter === 'all'
        ? [...allCompanies]
        : allCompanies.filter((c) => c.stage === Number(state.companyStageFilter));

    // Sort
    if (state.companySortBy === 'cap_desc') {
      list.sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0));
    } else if (state.companySortBy === 'per_asc') {
      list.sort((a, b) => (a.per || 9999) - (b.per || 9999));
    } else if (state.companySortBy === 'ey_desc') {
      list.sort((a, b) => (b.earningsYield ?? -1) - (a.earningsYield ?? -1));
    } else if (state.companySortBy === 'opm_desc') {
      list.sort((a, b) => (b.opm ?? -999) - (a.opm ?? -999));
    } else {
      list.sort((a, b) => a.stage - b.stage);
    }

    const maxEy = Math.max(8, ...allCompanies.map((c) => c.earningsYield || 0));

    const stageFilterHtml = [
      `<button class="scenario-chip ${state.companyStageFilter === 'all' ? 'active' : ''}" data-co-stage="all">전체 (${allCompanies.length})</button>`,
      ...ind.stages.map((st, idx) => {
        const cnt = allCompanies.filter((c) => c.stage === idx).length;
        return `<button class="scenario-chip ${String(state.companyStageFilter) === String(idx) ? 'active' : ''}" data-co-stage="${idx}">${STAGE_LETTERS[idx]}단계 (${cnt})</button>`;
      })
    ].join('');

    const sortOptions = [
      { id: 'stage', label: '단계순' },
      { id: 'cap_desc', label: '시총순' },
      { id: 'per_asc', label: 'PER 낮은순' },
      { id: 'ey_desc', label: '주당 이익률순' },
      { id: 'opm_desc', label: '영업이익률순' }
    ];
    const sortHtml = sortOptions
      .map(
        (o) =>
          `<button class="scenario-chip ${state.companySortBy === o.id ? 'active' : ''}" data-co-sort="${o.id}">${o.label}</button>`
      )
      .join('');

    const rowsHtml = list
      .map((c) => {
        const eyPct = c.earningsYield !== null ? Math.min(100, (c.earningsYield / maxEy) * 100) : 0;
        const perDisplay =
          c.per && c.per > 0
            ? `<strong>${c.per.toFixed(1)}x</strong>`
            : `<span class="status-pill">${c.status || 'N/A'}</span>`;
        const eyDisplay =
          c.earningsYield !== null
            ? `<div class="ey-cell-wrap">
                 <div class="ey-mini-track"><div class="ey-mini-fill" style="width:${eyPct.toFixed(0)}%"></div></div>
                 <span class="ey-strong">${c.earningsYield.toFixed(1)}%</span>
               </div>`
            : `<span style="color:var(--ink-muted);">—</span>`;
        const opmDisplay =
          typeof c.opm === 'number'
            ? `<span style="font-weight:700;color:${c.opm >= 15 ? '#C74626' : c.opm < 0 ? '#B91C1C' : 'var(--ink-primary)'};">${c.opm.toFixed(1)}%</span>`
            : `<span style="color:var(--ink-muted);">—</span>`;
        const priceDisplay = c.isLive
          ? `<strong>${fmtPrice(c.price, c.currency)}</strong>${fmtChangeSpan(c.changePct)}`
          : `<span style="color:var(--ink-muted);">—</span>`;
        const capDisplay = c.marketCap
          ? `<span style="font-weight:700;">${fmtMarketCap(c.marketCap, c.currency)}</span>`
          : `<span style="color:var(--ink-muted);">—</span>`;

        return `
          <tr data-co-jump="${c.nodeId}">
            <td><span class="stage-letter-dot">${STAGE_LETTERS[c.stage]}</span></td>
            <td>
              <strong>${c.name}</strong>
              <span class="co-ticker">${c.ticker}</span>
            </td>
            <td>
              <div style="font-weight:700;">${c.productName}</div>
              <div style="font-size:10px;color:var(--ink-muted);">전체 부가가치 기여 ${c.globalVaShare.toFixed(1)}%</div>
            </td>
            <td class="num">${priceDisplay}</td>
            <td class="num">${capDisplay}</td>
            <td class="num">${perDisplay}</td>
            <td class="num">${eyDisplay}</td>
            <td class="num" style="font-weight:700;">${c.eps}</td>
            <td class="num">${opmDisplay}</td>
          </tr>
        `;
      })
      .join('');

    const mobileCardsHtml = list
      .map((c) => {
        const perTxt = c.per && c.per > 0 ? `PER ${c.per.toFixed(1)}x` : c.status || 'N/A';
        const eyTxt = c.earningsYield !== null ? `이익률 ${c.earningsYield.toFixed(1)}%` : '이익률 —';
        const opmTxt = typeof c.opm === 'number' ? `OPM ${c.opm.toFixed(1)}%` : 'OPM —';
        const livePriceHtml = c.isLive
          ? `<div class="co-m-price-row">
               <span>현재가 <strong>${fmtPrice(c.price, c.currency)}</strong>${fmtChangeSpan(c.changePct)}</span>
               <span class="co-m-cap">${c.marketCap ? `시총 ${fmtMarketCap(c.marketCap, c.currency)}` : ''}</span>
             </div>`
          : '';
        return `
          <button class="co-m-card" data-co-jump="${c.nodeId}">
            <div class="co-m-top">
              <div class="co-m-title-wrap">
                <span class="stage-letter-dot">${STAGE_LETTERS[c.stage]}</span>
                <span class="co-m-name">${c.name}</span>
                <span class="co-ticker">${c.ticker}</span>
              </div>
              <div class="co-m-badges">
                <span class="co-m-pill">${perTxt}</span>
                <span class="co-m-pill ey">${eyTxt}</span>
              </div>
            </div>
            ${livePriceHtml}
            <div class="co-m-bottom">
              <span class="co-m-prod">${c.productName} · 기여 ${c.globalVaShare.toFixed(1)}%</span>
              <span class="co-m-subnums">EPS ${c.eps} · ${opmTxt}</span>
            </div>
          </button>
        `;
      })
      .join('');

    els.companyModal.innerHTML = `
      <div class="co-modal-head">
        <div>
          <div class="micro-label">VALUE CHAIN LIVE EQUITY DIRECTORY</div>
          <h2 class="editorial-title kr-title" style="margin-top:2px;">${ind.name} — 기업 리스트 &amp; 실시간 가치</h2>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
          ${buildLiveStatusHtml(isMobileViewport())}
          <button class="back-chip" id="btnCloseCompanyModal">✕ 닫기</button>
        </div>
      </div>

      <div class="co-modal-summary">
        <div class="co-kpi-box">
          <div class="micro-label">기업 수</div>
          <div class="metric-num" style="margin-top:3px;">${validPer.length}<span class="metric-unit">/${allCompanies.length}</span></div>
        </div>
        <div class="co-kpi-box">
          <div class="micro-label">평균 PER</div>
          <div class="metric-num" style="margin-top:3px;">${avgPer ? avgPer.toFixed(1) + 'x' : '—'}</div>
        </div>
        <div class="co-kpi-box">
          <div class="micro-label">주당 이익률</div>
          <div class="metric-num coral" style="margin-top:3px;">${avgEy ? avgEy.toFixed(1) + '%' : '—'}</div>
        </div>
        <div class="co-kpi-box">
          <div class="micro-label">영업이익률</div>
          <div class="metric-num" style="margin-top:3px;">${avgOpm !== null ? avgOpm.toFixed(1) + '%' : '—'}</div>
        </div>
      </div>

      <div class="co-toolbar">
        <div class="co-filter-group">${stageFilterHtml}</div>
        <div class="co-filter-group">${sortHtml}</div>
      </div>

      <div class="co-table-wrap">
        <table class="co-table">
          <thead>
            <tr>
              <th style="width:48px;">단계</th>
              <th>기업명 · 티커</th>
              <th>밸류체인 담당 제품</th>
              <th class="num">현재가 (등락)</th>
              <th class="num">시가총액</th>
              <th class="num">PER</th>
              <th class="num">주당 이익률</th>
              <th class="num">EPS</th>
              <th class="num">영업이익률</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--ink-muted);">해당 단계에 등록된 기업이 없습니다.</td></tr>'}
          </tbody>
        </table>
      </div>

      <div class="co-mobile-list">
        ${mobileCardsHtml || '<div style="text-align:center;padding:24px;color:var(--ink-muted);font-size:12px;">해당 단계에 등록된 기업이 없습니다.</div>'}
      </div>

      <div class="co-footnote">
        <span>* 실시간 주가·시가총액·PER·EPS는 Yahoo Finance / Naver Finance API 연동(60초 캐시)이며, 주당 이익률(E/P) = 1 ÷ PER (%) 자동 산출됩니다.</span>
        <span>${state.liveStatus === 'live' ? `마지막 갱신: ${fmtLiveTime(state.liveFetchedAt)}` : '오프라인/미지원 종목은 기준치 표시'}</span>
      </div>
    `;

    document.getElementById('btnCloseCompanyModal').addEventListener('click', closeCompanyModal);

    els.companyModal.querySelectorAll('[data-live-refresh]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        fetchLiveQuotes(true);
      });
    });

    els.companyModal.querySelectorAll('[data-co-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.companyStageFilter = btn.dataset.coStage;
        renderCompanyModal();
      });
    });

    els.companyModal.querySelectorAll('[data-co-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.companySortBy = btn.dataset.coSort;
        renderCompanyModal();
      });
    });

    els.companyModal.querySelectorAll('[data-co-jump]').forEach((row) => {
      row.addEventListener('click', () => {
        const targetId = row.dataset.coJump;
        closeCompanyModal();
        selectNode(targetId);
        if (isMobileViewport() && valuation && valuation.byId[targetId]) {
          setMobileView('map');
          focusStageOnMobile(valuation.byId[targetId].node.stage);
        }
      });
    });
  }

  /* ==================== SUNLIT BEACON PARTICLE ENGINE ==================== */
  function initParticles() {
    els.particlesGroup.innerHTML = '';
    particles = [];

    edgePathEls.forEach((item, key) => {
      const count = 2;
      for (let i = 0; i < count; i++) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        halo.setAttribute('r', '7.5');
        halo.setAttribute('fill', 'rgba(247, 201, 126, 0.32)');
        const core = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        core.setAttribute('r', '3.6');
        core.setAttribute('fill', '#FFF7EE');
        core.setAttribute('stroke', '#E85E3B');
        core.setAttribute('stroke-width', '1.6');

        g.appendChild(halo);
        g.appendChild(core);
        els.particlesGroup.appendChild(g);

        particles.push({
          edgeKey: key,
          el: g,
          t: (i / count + Math.random() * 0.28) % 1,
          speed: 0.2 + Math.random() * 0.07
        });
      }
    });
  }

  function animateLoop(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    const dt = Math.min(0.05, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;

    if (state.isPlaying && !state.waveRunning) {
      const focusId = state.hoveredNodeId || state.selectedNodeId;
      const related = getRelatedSets(focusId);

      for (const p of particles) {
        const item = edgePathEls.get(p.edgeKey);
        if (!item) continue;

        p.t += dt * p.speed * state.speed;
        if (p.t >= 1) p.t -= 1;

        const pt = item.pathEl.getPointAtLength(p.t * item.totalLen);
        p.el.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);

        if (related && !related.edges.has(p.edgeKey)) {
          p.el.setAttribute('opacity', '0.1');
        } else {
          p.el.setAttribute('opacity', '0.96');
        }
      }
    }

    requestAnimationFrame(animateLoop);
  }

  /* ==================== STEP-BY-STEP WAVE PROPAGATION ==================== */
  function clearWaveTimers() {
    waveTimers.forEach((id) => clearTimeout(id));
    waveTimers = [];
    state.waveRunning = false;
    state.waveStage = -1;
    els.waveBanner.classList.add('hidden');
    els.stageColumns.querySelectorAll('.stage-col-bg').forEach((c) => c.classList.remove('wave-lit'));
  }

  function spawnValuePopup(nodeId) {
    const ind = getIndustry();
    const res = valuation.byId[nodeId];
    const card = els.nodesLayer.querySelector(`.vc-node[data-node-id="${nodeId}"]`);
    if (!card || !res) return;

    card.classList.remove('pulse-hit');
    void card.offsetWidth;
    card.classList.add('pulse-hit');

    const pop = document.createElement('div');
    pop.className = 'value-popup';
    pop.textContent = res.isConverging
      ? `조합 +${fmtMoney(res.totalValueAdd, ind.currency)}`
      : `+${fmtMoney(res.totalValueAdd, ind.currency)}`;
    card.appendChild(pop);

    setTimeout(() => pop.remove(), 1550);
  }

  function animateWaveEdges(targetStage, durationMs) {
    const ind = getIndustry();
    const byId = {};
    ind.nodes.forEach((n) => (byId[n.id] = n));

    const activeEdges = layout.edges.filter((e) => byId[e.to].stage === targetStage);
    const waveOrbs = activeEdges.map((e) => {
      const item = edgePathEls.get(e.key);
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const glow = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      glow.setAttribute('r', '13');
      glow.setAttribute('fill', 'rgba(247, 201, 126, 0.48)');
      const core = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      core.setAttribute('r', '6');
      core.setAttribute('fill', '#FFFFFF');
      core.setAttribute('stroke', '#E85E3B');
      core.setAttribute('stroke-width', '2.5');
      g.appendChild(glow);
      g.appendChild(core);
      els.particlesGroup.appendChild(g);
      return { el: g, item };
    });

    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      for (const orb of waveOrbs) {
        const pt = orb.item.pathEl.getPointAtLength(eased * orb.item.totalLen);
        orb.el.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
      }

      if (progress < 1 && state.waveRunning) {
        requestAnimationFrame(tick);
      } else {
        waveOrbs.forEach((o) => o.el.remove());
      }
    }
    requestAnimationFrame(tick);
  }

  function runStepWave() {
    clearWaveTimers();
    const ind = getIndustry();
    state.waveRunning = true;
    particles.forEach((p) => p.el.setAttribute('opacity', '0.12'));

    const stepMs = Math.round(1350 / state.speed);
    const travelMs = Math.round(780 / state.speed);

    ind.stages.forEach((st, sIdx) => {
      const t = setTimeout(() => {
        state.waveStage = sIdx;
        els.waveBanner.classList.remove('hidden');

        const stageNodes = ind.nodes.filter((n) => n.stage === sIdx);
        const hasConverge = stageNodes.some((n) => n.inputs.length >= 2);
        const stageAdded = valuation.stageAdded[sIdx];
        const cumVal = valuation.stageCumulative[sIdx];

        els.waveBannerText.textContent = `[${STAGE_LETTERS[sIdx]}] ${st.title} — ${
          hasConverge ? '하위 제품 다중 조합 · ' : ''
        }부가가치 +${fmtMoney(stageAdded, ind.currency)} (누적 고도 ${fmtMoney(cumVal, ind.currency)})`;

        els.stageColumns.querySelectorAll('.stage-col-bg').forEach((col) => {
          col.classList.toggle('wave-lit', Number(col.dataset.stage) === sIdx);
        });

        stageNodes.forEach((n) => spawnValuePopup(n.id));

        if (!state.selectedNodeId) renderInspector();

        if (sIdx < ind.stages.length - 1) {
          const edgeTimer = setTimeout(() => {
            if (state.waveRunning) animateWaveEdges(sIdx + 1, travelMs);
          }, Math.round(320 / state.speed));
          waveTimers.push(edgeTimer);
        }
      }, sIdx * stepMs);

      waveTimers.push(t);
    });

    const endTimer = setTimeout(() => {
      clearWaveTimers();
      state.simMode = 'flow';
      if (!state.selectedNodeId) renderInspector();
    }, ind.stages.length * stepMs + 950);
    waveTimers.push(endTimer);
  }

  function pulseSingleStage(stageIdx) {
    const ind = getIndustry();
    const nodes = ind.nodes.filter((n) => n.stage === stageIdx);
    nodes.forEach((n) => spawnValuePopup(n.id));
    els.stageColumns.querySelectorAll('.stage-col-bg').forEach((col) => {
      const lit = Number(col.dataset.stage) === stageIdx;
      col.classList.toggle('wave-lit', lit);
      if (lit) setTimeout(() => col.classList.remove('wave-lit'), 1200);
    });
  }

  /* ==================== ACTIONS ==================== */
  function selectIndustry(industryId) {
    if (!DATA[industryId]) return;
    clearWaveTimers();
    state.industryId = industryId;
    state.activeScenarioId = 'baseline';
    state.overrides = {};
    state.selectedNodeId = null;
    state.hoveredNodeId = null;
    state.simMode = 'flow';
    state.companyStageFilter = 'all';
    closeCompanyModal();

    renderIndustryTabs();
    buildWorldGraph();
    fitToViewport();
    fetchLiveQuotes(false);
  }

  function applyScenario(scenarioId) {
    const ind = getIndustry();
    const sc = ind.scenarios.find((s) => s.id === scenarioId);
    if (!sc) return;

    state.activeScenarioId = scenarioId;
    state.overrides = JSON.parse(JSON.stringify(sc.overrides || {}));
    updateDynamicValues();
    Object.keys(state.overrides).forEach((id) => spawnValuePopup(id));
  }

  function setNodeOverride(nodeId, partial, liveSliderUpdate = false) {
    if (!state.overrides[nodeId]) {
      state.overrides[nodeId] = { valueAddPct: 0, shockPct: 0 };
    }
    Object.assign(state.overrides[nodeId], partial);
    state.activeScenarioId = hasAnyOverrides() ? 'custom' : 'baseline';
    updateDynamicValues({ liveSliderUpdate });
  }

  function selectNode(nodeId) {
    const alreadySelected = nodeId && state.selectedNodeId === nodeId;
    state.selectedNodeId = nodeId;
    updateHighlightStates();
    renderInspector();
    updateMobilePanelLabel();

    if (isMobileViewport() && alreadySelected) {
      setMobileView('panel');
    }
  }

  /* ==================== CAMERA: PAN, ZOOM, FIT ==================== */
  function applyTransform() {
    const rx = Math.round(state.tx);
    const ry = Math.round(state.ty);
    const isNativeOne = Math.abs(state.scale - 1) < 0.005;
    if (isNativeOne) {
      els.world.style.transform = `translate(${rx}px, ${ry}px)`;
    } else {
      els.world.style.transform = `translate(${rx}px, ${ry}px) scale(${state.scale.toFixed(4)})`;
    }
    els.zoomPercent.textContent = `${Math.round(state.scale * 100)}%`;
    if (els.btnZoom100) {
      els.btnZoom100.classList.toggle('active', Math.abs(state.scale - 1) < 0.02);
    }
  }

  function zoomTo100() {
    if (!layout) return;
    const rect = els.viewport.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    state.scale = 1;
    if (state.selectedNodeId && layout.nodePos[state.selectedNodeId]) {
      const pos = layout.nodePos[state.selectedNodeId];
      state.tx = rect.width / 2 - (pos.x + pos.w / 2);
      state.ty = rect.height / 2 - (pos.y + pos.h / 2);
    } else {
      state.tx = layout.worldW <= rect.width ? (rect.width - layout.worldW) / 2 : 16;
      state.ty =
        layout.worldH <= rect.height
          ? (rect.height - layout.worldH) / 2
          : 14;
    }
    applyTransform();
  }

  function toggleInspectorPanel() {
    state.panelCollapsed = !state.panelCollapsed;
    if (els.workspace) {
      els.workspace.classList.toggle('panel-collapsed', state.panelCollapsed);
    }
    if (els.btnTogglePanel) {
      els.btnTogglePanel.classList.toggle('active', state.panelCollapsed);
    }
    if (els.panelToggleLabel) {
      els.panelToggleLabel.textContent = state.panelCollapsed ? '패널 열기' : '패널 접기';
    }
    requestAnimationFrame(() => fitToViewport(false));
  }

  function fitToViewport(forceWhole = false) {
    if (!layout) return;
    const rect = els.viewport.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    if (isMobileViewport() && !forceWhole) {
      // On mobile initial load, focus cleanly on Stage A at a crisp near-native scale
      const sr = layout.stageRects[0];
      const scaleByWidth = (rect.width - 20) / (sr.w + 20);
      const scaleByHeight = (rect.height - 64) / sr.h;
      state.scale = Math.max(0.62, Math.min(1.0, Math.min(scaleByWidth, scaleByHeight * 1.2)));
      state.tx = 12 - sr.x * state.scale;
      state.ty = Math.max(8, (rect.height - sr.h * state.scale) / 2 - sr.y * state.scale - 14);
      state.activeMobileStage = 0;
      renderMobileStageBar();
      applyTransform();
      return;
    }

    const padX = isMobileViewport() ? 10 : 18;
    const padY = isMobileViewport() ? 18 : 20;
    const scaleX = (rect.width - padX * 2) / layout.worldW;
    const scaleY = (rect.height - padY * 2) / layout.worldH;
    const minScale = isMobileViewport() ? 0.16 : 0.34;
    let targetScale = Math.max(minScale, Math.min(1.02, Math.min(scaleX, scaleY)));
    // Snap near-100% fits to exact 1.0 for native razor-sharp text rendering
    if (targetScale >= 0.96 && targetScale <= 1.04) {
      targetScale = 1;
    }
    state.scale = targetScale;
    state.tx = (rect.width - layout.worldW * state.scale) / 2;
    state.ty = Math.max(10, (rect.height - layout.worldH * state.scale) / 2 - 4);
    applyTransform();
  }

  function zoomBy(factor, cx, cy) {
    const rect = els.viewport.getBoundingClientRect();
    const px = cx !== undefined ? cx - rect.left : rect.width / 2;
    const py = cy !== undefined ? cy - rect.top : rect.height / 2;

    const minScale = isMobileViewport() ? 0.16 : 0.32;
    const nextScale = Math.max(minScale, Math.min(1.8, state.scale * factor));
    const ratio = nextScale / state.scale;
    state.tx = px - (px - state.tx) * ratio;
    state.ty = py - (py - state.ty) * ratio;
    state.scale = nextScale;
    applyTransform();
  }

  function bindEvents() {
    els.btnCompanyDrawer.addEventListener('click', openCompanyModal);
    els.companyOverlay.addEventListener('click', (e) => {
      if (e.target === els.companyOverlay) closeCompanyModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.companyModalOpen) closeCompanyModal();
    });

    els.btnVaSpotlight.addEventListener('click', () => {
      state.vaSpotlight = !state.vaSpotlight;
      els.btnVaSpotlight.classList.toggle('active', state.vaSpotlight);
      updateDynamicValues();
    });

    els.btnWeightToggle.addEventListener('click', () => {
      state.weightedEdges = !state.weightedEdges;
      els.btnWeightToggle.classList.toggle('active', state.weightedEdges);
      updateDynamicValues();
    });

    if (els.btnTogglePanel) {
      els.btnTogglePanel.addEventListener('click', toggleInspectorPanel);
    }

    els.btnResetOverrides.addEventListener('click', () => applyScenario('baseline'));

    els.btnZoomIn.addEventListener('click', () => zoomBy(1.18));
    els.btnZoomOut.addEventListener('click', () => zoomBy(1 / 1.18));
    if (els.btnZoom100) {
      els.btnZoom100.addEventListener('click', zoomTo100);
    }
    els.btnFitView.addEventListener('click', () => fitToViewport(true));

    if (els.btnMobileMap) {
      els.btnMobileMap.addEventListener('click', () => setMobileView('map'));
    }
    if (els.btnMobilePanel) {
      els.btnMobilePanel.addEventListener('click', () => setMobileView('panel'));
    }

    // Touch pan (1-finger) & pinch-zoom (2-finger) for mobile
    els.viewport.addEventListener(
      'touchstart',
      (e) => {
        if (e.target.closest('.zoom-controls') || e.target.closest('.mobile-stage-bar')) return;
        if (e.touches.length === 1) {
          state.isPanning = true;
          state.panStartX = e.touches[0].clientX;
          state.panStartY = e.touches[0].clientY;
          state.panOriginTx = state.tx;
          state.panOriginTy = state.ty;
        } else if (e.touches.length === 2) {
          state.isPanning = false;
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          state.pinchStartDist = Math.hypot(dx, dy);
          state.pinchStartScale = state.scale;
        }
      },
      { passive: true }
    );

    els.viewport.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length === 1 && state.isPanning) {
          e.preventDefault();
          state.tx = state.panOriginTx + (e.touches[0].clientX - state.panStartX);
          state.ty = state.panOriginTy + (e.touches[0].clientY - state.panStartY);
          applyTransform();
        } else if (e.touches.length === 2 && state.pinchStartDist > 0) {
          e.preventDefault();
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          const dist = Math.hypot(dx, dy);
          const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
          const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          const targetScale = Math.max(0.16, Math.min(1.8, state.pinchStartScale * (dist / state.pinchStartDist)));
          const factor = targetScale / state.scale;
          zoomBy(factor, midX, midY);
        }
      },
      { passive: false }
    );

    els.viewport.addEventListener('touchend', (e) => {
      if (e.touches.length === 0) {
        state.isPanning = false;
        state.pinchStartDist = 0;
      }
    });

    els.viewport.addEventListener('mousedown', (e) => {
      if (e.target.closest('.vc-node') || e.target.closest('.zoom-controls') || e.target.closest('.mobile-stage-bar')) return;
      state.isPanning = true;
      state.panStartX = e.clientX;
      state.panStartY = e.clientY;
      state.panOriginTx = state.tx;
      state.panOriginTy = state.ty;
      els.viewport.classList.add('panning');
    });

    window.addEventListener('mousemove', (e) => {
      if (!state.isPanning) return;
      state.tx = state.panOriginTx + (e.clientX - state.panStartX);
      state.ty = state.panOriginTy + (e.clientY - state.panStartY);
      applyTransform();
    });

    window.addEventListener('mouseup', (e) => {
      if (!state.isPanning) return;
      const moved =
        Math.hypot(e.clientX - state.panStartX, e.clientY - state.panStartY) > 5;
      state.isPanning = false;
      els.viewport.classList.remove('panning');
      if (!moved && !e.target.closest('.vc-node')) {
        selectNode(null);
      }
    });

    els.viewport.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        zoomBy(factor, e.clientX, e.clientY);
      },
      { passive: false }
    );

    window.addEventListener('resize', () => fitToViewport(false));
  }

  /* ==================== INIT ==================== */
  function init() {
    setMobileView('map');
    renderLegend();
    renderIndustryTabs();
    bindEvents();
    buildWorldGraph();
    fitToViewport(false);
    requestAnimationFrame(() => fitToViewport(false));
    requestAnimationFrame(animateLoop);
    fetchLiveQuotes(false);
  }

  init();
})();
