// Drone Delivery — Two-Stage Genetic Algorithm (VRPMV) Visualizer & Live Solver
// Built for pauldeng.me / py-ga-VRPMV

(function () {
  'use strict';

  // --- Unified VRPMV Cost Model (matches Python benchmark generator) ---
  const TRUCK_COST = 1.0;
  const DRONE_COST = 0.20;
  const DRONE_SPEED = 2.0;
  const HEAVY_SVC = 2.0;
  const SYNC_WAIT_COST = 0.10;

  const VEHICLE_COLORS = [
    '#38bdf8', // sky blue
    '#818cf8', // indigo
    '#f472b6', // pink
    '#fb923c', // orange
    '#a78bfa', // purple
    '#34d399', // emerald
    '#facc15', // yellow
    '#2dd4bf', // teal
  ];

  // --- App State ---
  const state = {
    currentTrack: 'small',       // 'small' | 'large'
    currentInstanceKey: 'P-n10-k2',
    instance: null,
    distMatrix: null,
    viewMode: 'split',           // 'split' (Side-by-Side on small) | 'overlay'
    // GA state
    gaRunning: false,
    gaRafId: null,
    gaRunToken: 0,
    gaStartTime: 0,
    gaElapsedMs: 0,
    gaGeneration: 0,
    gaMaxGen: 60,
    gaBestCost: Infinity,
    gaBestTruckOnlyCost: Infinity,
    gaBestRoutes: [],
    gaHistory: [],               // [{ gen, vrpmv, truckOnly }]
    // Display & animation
    activeVehicles: new Set(),
    isAnimating: false,
    animProgress: 0.0,
    animSpeed: 2,
    animRafId: null,
    // Pan & Zoom
    zoom: 1.0,
    panX: 0,
    panY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
  };

  // --- DOM Elements ---
  const trackSmallBtn = document.getElementById('trackSmallBtn');
  const trackLargeBtn = document.getElementById('trackLargeBtn');
  const trackDesc = document.getElementById('trackDesc');
  const datasetPills = document.getElementById('datasetPills');
  const instanceMeta = document.getElementById('instanceMeta');

  const genBadge = document.getElementById('genBadge');
  const runLiveGABtn = document.getElementById('runLiveGABtn');
  const RUN_GA_BTN_HTML = runLiveGABtn.innerHTML;
  const stopGABtn = document.getElementById('stopGABtn');
  const gaGenInput = document.getElementById('gaGenInput');
  const gaPopInput = document.getElementById('gaPopInput');
  const gaCxInput = document.getElementById('gaCxInput');
  const gaMutInput = document.getElementById('gaMutInput');
  const ga2OptCheck = document.getElementById('ga2OptCheck');

  const vehicleList = document.getElementById('vehicleList');
  const selectAllVehiclesBtn = document.getElementById('selectAllVehiclesBtn');

  // Scoreboard
  const smallScoreboard = document.getElementById('smallScoreboard');
  const largeScoreboard = document.getElementById('largeScoreboard');
  const smallScoreSubtitle = document.getElementById('smallScoreSubtitle');
  const largeScoreSubtitle = document.getElementById('largeScoreSubtitle');
  const heroGapBadge = document.getElementById('heroGapBadge');
  const scoreOptimal = document.getElementById('scoreOptimal');
  const scoreOptimalSub = document.getElementById('scoreOptimalSub');
  const scoreGABest = document.getElementById('scoreGABest');
  const scoreGABestSub = document.getElementById('scoreGABestSub');
  const scoreGapPct = document.getElementById('scoreGapPct');
  const scoreGapDelta = document.getElementById('scoreGapDelta');
  const scoreSmallSavings = document.getElementById('scoreSmallSavings');
  const scoreSmallSorties = document.getElementById('scoreSmallSorties');
  const proximityStatusText = document.getElementById('proximityStatusText');
  const proximityMarker = document.getElementById('proximityMarker');

  const largeStatusBadge = document.getElementById('largeStatusBadge');
  const scoreLargeTruck = document.getElementById('scoreLargeTruck');
  const scoreLargeVRPMV = document.getElementById('scoreLargeVRPMV');
  const scoreLargeBreakdown = document.getElementById('scoreLargeBreakdown');
  const scoreLargeSavings = document.getElementById('scoreLargeSavings');
  const scoreLargeSavingsDelta = document.getElementById('scoreLargeSavingsDelta');
  const scoreLargeFleet = document.getElementById('scoreLargeFleet');
  const scoreLargeTime = document.getElementById('scoreLargeTime');

  // Canvas & Controls
  const canvasTitleText = document.getElementById('canvasTitleText');
  const viewModeToggle = document.getElementById('viewModeToggle');
  const viewSplitBtn = document.getElementById('viewSplitBtn');
  const viewOverlayBtn = document.getElementById('viewOverlayBtn');
  const ghostLegendItem = document.getElementById('ghostLegendItem');
  const canvas = document.getElementById('routeCanvas');
  const ctx = canvas.getContext('2d');
  const nodeTooltip = document.getElementById('nodeTooltip');

  const playBtn = document.getElementById('playBtn');
  const resetAnimBtn = document.getElementById('resetAnimBtn');
  const timeSlider = document.getElementById('timeSlider');
  const timeLabel = document.getElementById('timeLabel');
  const animSpeedSelect = document.getElementById('animSpeedSelect');

  // Convergence Chart
  const convergenceTitle = document.getElementById('convergenceTitle');
  const convLegOptimal = document.getElementById('convLegOptimal');
  const convCanvas = document.getElementById('convergenceCanvas');
  const convCtx = convCanvas.getContext('2d');

  // Gantt
  const timelineContainer = document.getElementById('timelineContainer');

  // Modal
  const aboutModal = document.getElementById('aboutModal');
  const openAboutBtn = document.getElementById('openAboutBtn');
  const closeAboutBtn = document.getElementById('closeAboutBtn');

  // --- Math & Distance Matrix ---
  function computeDistanceMatrix(nodes) {
    const keys = ['deport'];
    let idx = 1;
    while (nodes[`customer_${idx}`]) {
      keys.push(`customer_${idx}`);
      idx++;
    }
    const size = keys.length;
    const mat = Array.from({ length: size }, () => new Float64Array(size));
    for (let i = 0; i < size; i++) {
      const n1 = nodes[keys[i]].coordinates;
      for (let j = 0; j < size; j++) {
        const n2 = nodes[keys[j]].coordinates;
        mat[i][j] = Math.hypot(n1.x - n2.x, n1.y - n2.y);
      }
    }
    return mat;
  }

  // --- Exact Stage-2 Drone Sortie DP (Partitions a truck subroute into optimal truck + drone sorties) ---
  function optimizeDroneSortiesDP(sub, inst, dm) {
    const n = sub.length;
    if (n === 0) {
      return { heavy: [], light: [], cost: 0, truckOnlyCost: 0, heavyDist: 0, lightDist: 0, wait: 0 };
    }

    let truckOnlyCost = dm[0][sub[0]] + dm[sub[n - 1]][0];
    for (let k = 0; k < n - 1; k++) truckOnlyCost += dm[sub[k]][sub[k + 1]];

    if (n < 3) {
      return {
        heavy: sub.slice(),
        light: [],
        cost: TRUCK_COST * truckOnlyCost,
        truckOnlyCost,
        heavyDist: truckOnlyCost,
        lightDist: 0,
        wait: 0
      };
    }

    const lightCap = inst.light_vehicle_capacity || 20;
    const lightRng = inst.light_vehicle_range || 150;
    const nodes = inst.nodes;

    const dem = new Float64Array(n);
    const svc = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const nd = nodes[`customer_${sub[i]}`];
      dem[i] = nd.demand;
      svc[i] = nd.service_time;
    }

    const INF = 1e18;
    const dpCost = new Float64Array(n).fill(INF);
    const dpParent = new Int32Array(n).fill(-1);
    const dpIsSortie = new Uint8Array(n); // 1 if edge parent->i uses a drone sortie

    dpCost[0] = TRUCK_COST * dm[0][sub[0]];

    for (let i = 0; i < n - 1; i++) {
      const base = dpCost[i];
      if (base >= INF) continue;

      // Option A: direct truck leg i -> i+1
      const cDir = base + TRUCK_COST * dm[sub[i]][sub[i + 1]];
      if (cDir < dpCost[i + 1]) {
        dpCost[i + 1] = cDir;
        dpParent[i + 1] = i;
        dpIsSortie[i + 1] = 0;
      }

      // Option B: drone sortie departing i, serving i+1..j-1, rejoining j
      let dLoad = 0;
      let dDistIn = 0;
      let dSvc = 0;
      let prev = sub[i];
      for (let j = i + 2; j < n; j++) {
        const mid = sub[j - 1];
        dLoad += dem[j - 1];
        if (dLoad > lightCap) break;
        dDistIn += dm[prev][mid];
        dSvc += svc[j - 1];
        prev = mid;
        const totalL = dDistIn + dm[mid][sub[j]];
        if (totalL > lightRng) break;

        const truckLeg = dm[sub[i]][sub[j]];
        const truckTime = svc[i] * HEAVY_SVC + truckLeg + svc[j] * HEAVY_SVC;
        const droneTime = totalL / DRONE_SPEED + dSvc;
        const wait = droneTime > truckTime ? (droneTime - truckTime) : 0;
        const cand = base + TRUCK_COST * truckLeg + DRONE_COST * totalL + SYNC_WAIT_COST * wait;
        if (cand < dpCost[j]) {
          dpCost[j] = cand;
          dpParent[j] = i;
          dpIsSortie[j] = 1;
        }
      }
    }

    const hIdx = [];
    const sorties = [];
    let cur = n - 1;
    while (cur !== -1) {
      hIdx.push(cur);
      const prevIdx = dpParent[cur];
      if (dpIsSortie[cur] === 1 && prevIdx !== -1) {
        sorties.push({
          depart: sub[prevIdx],
          rejoin: sub[cur],
          customers: sub.slice(prevIdx + 1, cur)
        });
      }
      cur = prevIdx;
    }
    hIdx.reverse();
    sorties.reverse();

    const heavy = hIdx.map(k => sub[k]);
    const totalCost = dpCost[n - 1] + TRUCK_COST * dm[sub[n - 1]][0];

    let heavyDist = dm[0][heavy[0]] + dm[heavy[heavy.length - 1]][0];
    for (let k = 0; k < heavy.length - 1; k++) heavyDist += dm[heavy[k]][heavy[k + 1]];

    let lightDist = 0;
    for (const s of sorties) {
      let prev = s.depart;
      for (const c of s.customers) { lightDist += dm[prev][c]; prev = c; }
      lightDist += dm[prev][s.rejoin];
    }
    const wait = Math.max(0, (totalCost - TRUCK_COST * heavyDist - DRONE_COST * lightDist) / SYNC_WAIT_COST);

    return { heavy, light: sorties, cost: totalCost, truckOnlyCost, heavyDist, lightDist, wait };
  }

  // --- Schedule & Metrics Computation ---
  function computeRouteSchedule(routeObj) {
    const nodes = state.instance.nodes;
    const dm = state.distMatrix;
    const heavyArrival = {};
    const heavyDeparture = {};
    let heavyDist = 0;
    let t = 0;
    let last = 0;

    (routeObj.heavy || []).forEach(cid => {
      const d = dm[last][cid];
      heavyDist += d;
      t += d;
      heavyArrival[cid] = t;
      t += (nodes[`customer_${cid}`]?.service_time || 0) * HEAVY_SVC;
      heavyDeparture[cid] = t;
      last = cid;
    });
    const retDist = dm[last][0];
    heavyDist += retDist;
    const heavyFinishTime = t + retDist;

    let lightDist = 0;
    const sorties = [];
    (routeObj.light || []).forEach(l => {
      const departTime = heavyArrival[l.depart] ?? 0;
      let lt = departTime;
      let prev = l.depart;
      let sDist = 0;
      (l.customers || []).forEach(cid => {
        const d = dm[prev][cid];
        sDist += d;
        lt += d / DRONE_SPEED + (nodes[`customer_${cid}`]?.service_time || 0);
        prev = cid;
      });
      const rejoinLeg = dm[prev][l.rejoin];
      sDist += rejoinLeg;
      lt += rejoinLeg / DRONE_SPEED;
      lightDist += sDist;

      const truckArr = heavyArrival[l.rejoin] ?? lt;
      const truckDep = heavyDeparture[l.rejoin] ?? lt;
      const syncWait = lt > truckDep ? (lt - truckDep) : 0;

      sorties.push({
        depart: l.depart,
        rejoin: l.rejoin,
        customers: l.customers || [],
        departTime,
        finishTime: lt,
        duration: Math.max(0, lt - departTime),
        rejoinTruckTime: truckDep,
        syncWait,
        dist: sDist
      });
    });

    const maxFinish = Math.max(heavyFinishTime, ...sorties.map(s => s.finishTime));
    return {
      vehicleId: routeObj.vehicleId || routeObj.vehicle_id,
      heavyDist,
      lightDist,
      heavyFinishTime,
      maxFinish,
      sorties
    };
  }

  function computeSolutionMetrics(routes) {
    let totalHeavyDist = 0;
    let totalLightDist = 0;
    let totalSorties = 0;
    let totalDroneCusts = 0;
    let totalWait = 0;
    const schedules = routes.map(r => {
      const sched = computeRouteSchedule(r);
      totalHeavyDist += sched.heavyDist;
      totalLightDist += sched.lightDist;
      totalSorties += sched.sorties.length;
      sched.sorties.forEach(s => {
        totalDroneCusts += s.customers.length;
        totalWait += s.syncWait;
      });
      return sched;
    });
    return {
      totalHeavyDist,
      totalLightDist,
      totalSorties,
      totalDroneCusts,
      totalWait,
      schedules
    };
  }

  // --- Track & Dataset Rendering ---
  function renderDatasetPills() {
    datasetPills.innerHTML = '';
    const entries = Object.values(window.VRPMV_DATA || {}).filter(d => d.tier === state.currentTrack);
    entries.forEach(inst => {
      const nCust = Object.keys(inst.nodes).filter(k => k.startsWith('customer_')).length;
      const btn = document.createElement('button');
      btn.className = `dataset-pill ${inst.name === state.currentInstanceKey ? 'active' : ''}`;
      btn.dataset.key = inst.name;
      const tagText = inst.benchmark
        ? `Opt: ${inst.benchmark.cost.toFixed(1)}`
        : `${nCust} nodes`;
      btn.innerHTML = `
        <div>
          <div class="dataset-pill-name">${inst.name}</div>
          <div class="dataset-pill-meta">${nCust} customers &bull; Cap ${inst.vehicle_capacity} &bull; Drone Cap ${inst.light_vehicle_capacity}</div>
        </div>
        <span class="dataset-pill-tag ${inst.tier === 'large' ? 'scale' : ''}">${tagText}</span>
      `;
      btn.addEventListener('click', () => loadInstance(inst.name, true));
      datasetPills.appendChild(btn);
    });
  }

  function setTrack(track, autoRun = true) {
    state.currentTrack = track;
    trackSmallBtn.classList.toggle('active', track === 'small');
    trackLargeBtn.classList.toggle('active', track === 'large');

    if (track === 'small') {
      trackDesc.textContent = 'On small problems (10–20 customers), we know the optimal Truck+Drone solution — watch how close our Two-Stage GA gets in real time.';
    } else {
      trackDesc.textContent = 'Past ~25 customers, exact MIP solvers become intractable. Watch the same Two-Stage GA scale to 31–100 customers live in your browser.';
    }

    const firstInTrack = Object.values(window.VRPMV_DATA || {}).find(d => d.tier === track);
    if (firstInTrack) {
      loadInstance(firstInTrack.name, autoRun);
    }
  }

  function stopLiveGA() {
    state.gaRunToken++;
    if (state.gaRafId !== null) {
      cancelAnimationFrame(state.gaRafId);
      state.gaRafId = null;
    }
    state.gaRunning = false;
    runLiveGABtn.disabled = false;
    runLiveGABtn.innerHTML = RUN_GA_BTN_HTML;
    stopGABtn.style.display = 'none';
  }

  function loadInstance(key, autoRun = false) {
    if (!window.VRPMV_DATA || !window.VRPMV_DATA[key]) return;
    stopLiveGA();
    resetAnimation();

    const inst = window.VRPMV_DATA[key];
    state.currentInstanceKey = key;
    state.currentTrack = inst.tier;
    state.instance = inst;
    state.distMatrix = computeDistanceMatrix(inst.nodes);

    // Sync track tabs
    trackSmallBtn.classList.toggle('active', inst.tier === 'small');
    trackLargeBtn.classList.toggle('active', inst.tier === 'large');
    renderDatasetPills();

    // Update default GA params for this problem size
    gaPopInput.value = inst.default_pop || 80;
    gaGenInput.value = inst.default_gen || 60;

    // Reset pan/zoom & GA state
    state.zoom = 1.0;
    state.panX = 0;
    state.panY = 0;
    state.gaGeneration = 0;
    state.gaMaxGen = parseInt(gaGenInput.value, 10) || 60;
    state.gaBestCost = Infinity;
    state.gaBestTruckOnlyCost = Infinity;
    state.gaBestRoutes = [];
    state.gaHistory = [];
    state.gaElapsedMs = 0;
    state.activeVehicles = new Set();

    const nCust = Object.keys(inst.nodes).filter(k => k.startsWith('customer_')).length;
    instanceMeta.innerHTML = `
      <strong>${inst.name}:</strong> ${inst.subtitle}<br>
      <span style="font-family: var(--font-mono); color: var(--text-main);">
        ${nCust} customers &bull; Truck Cap ${inst.vehicle_capacity} &bull; Drone Cap ${inst.light_vehicle_capacity}, Range ${inst.light_vehicle_range}
      </span>
    `;

    // Configure UI for Small Validation vs Large Scalability mode
    const hasBenchmark = !!inst.benchmark;
    smallScoreboard.style.display = hasBenchmark ? 'block' : 'none';
    largeScoreboard.style.display = hasBenchmark ? 'none' : 'block';
    viewModeToggle.style.display = hasBenchmark ? 'inline-flex' : 'none';
    convLegOptimal.style.display = hasBenchmark ? 'inline-flex' : 'none';

    if (hasBenchmark) {
      state.viewMode = 'split';
      viewSplitBtn.classList.add('active');
      viewOverlayBtn.classList.remove('active');
      ghostLegendItem.style.display = 'none';
      canvasTitleText.textContent = `${inst.name} — Side-by-Side: Live GA vs Optimal Benchmark`;
      convergenceTitle.textContent = `Live Convergence: GA Truck+Drone Cost vs Optimal Benchmark (${inst.benchmark.cost.toFixed(1)})`;

      const b = inst.benchmark;
      const bSorties = b.routes.reduce((a, r) => a + (r.light ? r.light.length : 0), 0);
      smallScoreSubtitle.textContent = `Validating Live Two-Stage GA against verified ${inst.name} Truck+Drone optimum`;
      scoreOptimal.textContent = b.cost.toFixed(1);
      scoreOptimalSub.textContent = `${b.routes.length} truck${b.routes.length > 1 ? 's' : ''} • ${bSorties} drone sorties`;
      scoreGABest.textContent = '-';
      scoreGABestSub.textContent = 'Starting...';
      scoreGapPct.textContent = '-';
      scoreGapPct.className = 'score-val';
      scoreGapDelta.textContent = '-';
      scoreSmallSavings.textContent = '-';
      scoreSmallSorties.textContent = '-';
      heroGapBadge.className = 'gap-badge';
      heroGapBadge.textContent = 'Ready';
      proximityMarker.style.display = 'none';
      proximityStatusText.textContent = 'Waiting to evolve...';
    } else {
      state.viewMode = 'overlay';
      ghostLegendItem.style.display = 'none';
      canvasTitleText.textContent = `${inst.name} — Live Large-Scale Truck + Drone GA`;
      convergenceTitle.textContent = `Live Convergence: Stage 1 Pure-Truck vs Stage 2 Truck+Drone Cost`;
      largeScoreSubtitle.textContent = `${nCust} customers — exact MIP solvers time out here; Two-Stage GA coordinates trucks + drones live`;
      largeStatusBadge.className = 'gap-badge good';
      largeStatusBadge.textContent = 'Ready';
      scoreLargeTruck.textContent = '-';
      scoreLargeVRPMV.textContent = '-';
      scoreLargeBreakdown.textContent = '-';
      scoreLargeSavings.textContent = '-';
      scoreLargeSavingsDelta.textContent = '-';
      scoreLargeFleet.textContent = '-';
      scoreLargeTime.textContent = '-';
    }

    genBadge.textContent = `Gen 0 / ${state.gaMaxGen}`;
    renderVehicleCheckboxes();
    renderTimelineGantt();
    drawCanvas();
    drawConvergenceChart();

    if (autoRun) {
      runLiveGA();
    }
  }

  // --- Update Scoreboard ---
  function updateScoreboard(isComplete = false) {
    const inst = state.instance;
    if (!inst || state.gaBestCost === Infinity) return;

    const metrics = computeSolutionMetrics(state.gaBestRoutes);
    const vrpmv = state.gaBestCost;
    const truckOnly = state.gaBestTruckOnlyCost;
    const saved = truckOnly - vrpmv;
    const savedPct = truckOnly > 0 ? (saved / truckOnly) * 100 : 0;
    const elapsedSec = (state.gaElapsedMs / 1000).toFixed(2);

    if (inst.benchmark) {
      const target = inst.benchmark.cost;
      const delta = vrpmv - target;
      const gapPct = (delta / target) * 100;
      const sign = delta > 0.05 ? '+' : (delta < -0.05 ? '' : '+');
      const displayGap = Math.abs(gapPct) < 0.05 ? '0.0' : gapPct.toFixed(1);
      const displayDelta = Math.abs(delta) < 0.05 ? '0.0' : delta.toFixed(1);

      scoreGABest.textContent = vrpmv.toFixed(1);
      scoreGABestSub.textContent = `${state.gaBestRoutes.length} truck${state.gaBestRoutes.length > 1 ? 's' : ''} • ${metrics.totalSorties} sorties (${elapsedSec}s)`;
      scoreGapPct.textContent = `${sign}${displayGap}%`;
      scoreGapDelta.textContent = `(${sign}${displayDelta} vs ${target.toFixed(1)})`;

      scoreSmallSavings.textContent = `-${savedPct.toFixed(1)}%`;
      scoreSmallSorties.textContent = `${metrics.totalDroneCusts} stops by drone (Truck-only: ${truckOnly.toFixed(1)})`;

      // Classify proximity
      let tierClass = 'poor';
      let badgeText = 'Converging...';
      let colorClass = 'text-rose';
      let statusMsg = `${sign}${displayGap}% above optimal — still searching...`;

      if (gapPct <= 0.5) {
        tierClass = 'optimal';
        badgeText = '★ Matches Optimal';
        colorClass = 'text-emerald';
        statusMsg = `Matched optimal Truck+Drone benchmark within ${Math.abs(gapPct).toFixed(1)}%!`;
      } else if (gapPct <= 3.0) {
        tierClass = 'optimal';
        badgeText = 'Near-Optimal (<3%)';
        colorClass = 'text-emerald';
        statusMsg = `Within +${gapPct.toFixed(1)}% of exact optimal in ${elapsedSec}s!`;
      } else if (gapPct <= 10.0) {
        tierClass = 'good';
        badgeText = 'Very Close (<10%)';
        colorClass = 'text-cyan';
        statusMsg = `+${gapPct.toFixed(1)}% from optimal (+${delta.toFixed(1)} cost)`;
      } else if (gapPct <= 20.0) {
        tierClass = 'moderate';
        badgeText = 'Moderate Gap';
        colorClass = 'text-amber';
        statusMsg = `+${gapPct.toFixed(1)}% from optimal — try higher Gen/Pop`;
      } else {
        tierClass = 'poor';
        badgeText = isComplete ? 'High Gap' : 'Evolving...';
        colorClass = 'text-rose';
      }

      scoreGapPct.className = `score-val ${colorClass}`;
      heroGapBadge.className = `gap-badge ${tierClass}`;
      heroGapBadge.textContent = badgeText;
      proximityStatusText.textContent = statusMsg;

      // Position marker along 0% -> 30% track
      const clampedGap = Math.max(0, Math.min(30, gapPct));
      const markerPct = (clampedGap / 30) * 100;
      proximityMarker.style.display = 'block';
      proximityMarker.style.left = `${markerPct.toFixed(1)}%`;
    } else {
      // Large Scalability Showcase
      scoreLargeTruck.textContent = truckOnly.toFixed(1);
      scoreLargeVRPMV.textContent = vrpmv.toFixed(1);
      scoreLargeBreakdown.textContent = `Truck ${metrics.totalHeavyDist.toFixed(0)} + Drone ${metrics.totalLightDist.toFixed(0)} mi`;
      scoreLargeSavings.textContent = `-${savedPct.toFixed(1)}%`;
      scoreLargeSavingsDelta.textContent = `Saved ${saved.toFixed(1)} vs pure truck`;
      scoreLargeFleet.textContent = `${state.gaBestRoutes.length} 🚚 • ${metrics.totalSorties} 🚁`;
      scoreLargeTime.textContent = `${metrics.totalDroneCusts} drone stops • ${elapsedSec}s`;

      largeStatusBadge.className = isComplete ? 'gap-badge optimal' : 'gap-badge good';
      largeStatusBadge.textContent = isComplete ? `Solved in ${elapsedSec}s` : `Evolving (${elapsedSec}s)`;
    }
  }

  // --- Vehicle Filters ---
  function renderVehicleCheckboxes() {
    vehicleList.innerHTML = '';
    if (!state.gaBestRoutes || state.gaBestRoutes.length === 0) {
      vehicleList.innerHTML = '<div style="font-size: 0.74rem; color: var(--text-muted);">Click "Run Live GA" to generate fleet routes.</div>';
      return;
    }
    state.gaBestRoutes.forEach(r => {
      const vid = r.vehicleId;
      const color = VEHICLE_COLORS[(vid - 1) % VEHICLE_COLORS.length];
      const item = document.createElement('label');
      item.className = 'vehicle-item';
      const nSorties = r.light ? r.light.length : 0;
      item.innerHTML = `
        <div class="vehicle-tag">
          <span class="color-dot" style="background: ${color}"></span>
          <span>Vehicle ${vid} ${nSorties > 0 ? `(+${nSorties} 🚁)` : ''}</span>
        </div>
        <input type="checkbox" data-vid="${vid}" ${state.activeVehicles.has(vid) ? 'checked' : ''}>
      `;
      item.querySelector('input').addEventListener('change', (e) => {
        if (e.target.checked) state.activeVehicles.add(vid);
        else state.activeVehicles.delete(vid);
        drawCanvas();
      });
      vehicleList.appendChild(item);
    });
  }

  // --- Canvas Rendering & Side-by-Side Projection ---
  function resizeAllCanvases() {
    const dpr = window.devicePixelRatio || 1;

    const rRect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rRect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rRect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cRect = convCanvas.getBoundingClientRect();
    convCanvas.width = Math.max(1, Math.floor(cRect.width * dpr));
    convCanvas.height = Math.max(1, Math.floor(cRect.height * dpr));
    convCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawCanvas();
    drawConvergenceChart();
  }

  function getBoundingBox(nodes) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    Object.values(nodes).forEach(n => {
      minX = Math.min(minX, n.coordinates.x);
      maxX = Math.max(maxX, n.coordinates.x);
      minY = Math.min(minY, n.coordinates.y);
      maxY = Math.max(maxY, n.coordinates.y);
    });
    return { minX, maxX, minY, maxY, width: maxX - minX || 1, height: maxY - minY || 1 };
  }

  function projectIntoRegion(x, y, box, region) {
    const padX = 36;
    const padTop = 44;
    const padBottom = 64; // leave space for bottom animation controls bar
    const availW = Math.max(40, region.w - padX * 2);
    const availH = Math.max(40, region.h - padTop - padBottom);
    const scale = Math.min(availW / box.width, availH / box.height) * state.zoom;
    const cx = region.x + padX + availW / 2 + state.panX;
    const cy = region.y + padTop + availH / 2 + state.panY;
    const origCx = box.minX + box.width / 2;
    const origCy = box.minY + box.height / 2;
    return {
      px: cx + (x - origCx) * scale,
      py: cy - (y - origCy) * scale
    };
  }

  function getActiveRegions(w, h) {
    const isSplit = !!(state.instance && state.instance.benchmark && state.viewMode === 'split');
    if (isSplit) {
      const half = w / 2;
      return [
        { id: 'ga', x: 0, y: 0, w: half, h },
        { id: 'benchmark', x: half, y: 0, w: half, h }
      ];
    }
    return [{ id: 'single', x: 0, y: 0, w, h }];
  }

  function drawRoutesInRegion(routes, nodes, box, region, options = {}) {
    const { isGhost = false, filterActive = false } = options;
    const showLabels = Object.keys(nodes).length <= 45;

    ctx.save();
    ctx.beginPath();
    ctx.rect(region.x, region.y, region.w, region.h);
    ctx.clip();

    // Draw routes
    (routes || []).forEach((routeObj, rIdx) => {
      const vid = routeObj.vehicleId || routeObj.vehicle_id || (rIdx + 1);
      if (filterActive && !state.activeVehicles.has(vid)) return;
      const color = isGhost
        ? 'rgba(148, 163, 184, 0.42)'
        : VEHICLE_COLORS[(vid - 1) % VEHICLE_COLORS.length];

      // Heavy Truck Route
      const heavyPath = [0, ...(routeObj.heavy || []), 0];
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = isGhost ? 2.2 : 2.6;
      ctx.lineJoin = 'round';
      if (isGhost) ctx.setLineDash([6, 6]);
      ctx.beginPath();
      heavyPath.forEach((cid, idx) => {
        const node = cid === 0 ? nodes.deport : nodes[`customer_${cid}`];
        if (!node) return;
        const { px, py } = projectIntoRegion(node.coordinates.x, node.coordinates.y, box, region);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      // Light Drone Sub-Routes
      if (routeObj.light && routeObj.light.length > 0) {
        routeObj.light.forEach(l => {
          const lPath = [l.depart, ...(l.customers || []), l.rejoin];
          ctx.save();
          ctx.strokeStyle = isGhost ? 'rgba(52, 211, 153, 0.35)' : '#10b981';
          ctx.lineWidth = isGhost ? 1.8 : 2.3;
          ctx.setLineDash([5, 4]);
          if (!isGhost) {
            ctx.shadowColor = 'rgba(16, 185, 129, 0.7)';
            ctx.shadowBlur = 6;
          }
          ctx.beginPath();
          lPath.forEach((cid, idx) => {
            const node = cid === 0 ? nodes.deport : nodes[`customer_${cid}`];
            if (!node) return;
            const { px, py } = projectIntoRegion(node.coordinates.x, node.coordinates.y, box, region);
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
          ctx.restore();

          // Rendezvous rings (launch & rejoin)
          if (!isGhost) {
            [l.depart, l.rejoin].forEach(cid => {
              const node = cid === 0 ? nodes.deport : nodes[`customer_${cid}`];
              if (!node) return;
              const { px, py } = projectIntoRegion(node.coordinates.x, node.coordinates.y, box, region);
              ctx.save();
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(px, py, showLabels ? 9.5 : 6.5, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            });
          }
        });
      }
    });

    if (isGhost) {
      ctx.restore();
      return;
    }

    // Collect drone-served customer IDs for styling
    const droneCustSet = new Set();
    (routes || []).forEach(r => {
      (r.light || []).forEach(l => (l.customers || []).forEach(c => droneCustSet.add(c)));
    });

    // Draw Nodes
    const nodeRadius = showLabels ? 5.5 : 3.5;
    Object.entries(nodes).forEach(([key, n]) => {
      const isDepot = key === 'deport';
      const cid = isDepot ? 0 : parseInt(key.replace('customer_', ''), 10);
      const { px, py } = projectIntoRegion(n.coordinates.x, n.coordinates.y, box, region);

      if (isDepot) {
        ctx.save();
        ctx.fillStyle = '#facc15';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(px, py - 8);
        ctx.lineTo(px + 8, py);
        ctx.lineTo(px, py + 8);
        ctx.lineTo(px - 8, py);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 10px -apple-system, sans-serif';
        ctx.fillText('DEPOT', px + 10, py + 3);
        ctx.restore();
      } else {
        ctx.save();
        const isDrone = droneCustSet.has(cid);
        ctx.fillStyle = isDrone ? '#064e3b' : '#1e293b';
        ctx.strokeStyle = isDrone ? '#34d399' : '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, nodeRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (showLabels) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '9px ui-monospace, monospace';
          ctx.fillText(cid, px + 7, py + 3);
        }
        ctx.restore();
      }
    });

    // Draw Animated Vehicles
    if (routes && routes.length > 0 && state.animProgress > 0) {
      routes.forEach((r, rIdx) => {
        const vid = r.vehicleId || r.vehicle_id || (rIdx + 1);
        if (filterActive && !state.activeVehicles.has(vid)) return;
        const heavyPath = [0, ...(r.heavy || []), 0];
        const posH = interpolatePathPosition(heavyPath, state.animProgress, nodes);
        if (posH) {
          const { px, py } = projectIntoRegion(posH.x, posH.y, box, region);
          ctx.save();
          ctx.fillStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '12px sans-serif';
          ctx.fillText('🚚', px - 7, py - 9);
          ctx.restore();
        }
        (r.light || []).forEach(l => {
          const lPath = [l.depart, ...(l.customers || []), l.rejoin];
          const posL = interpolatePathPosition(lPath, state.animProgress, nodes);
          if (posL) {
            const { px, py } = projectIntoRegion(posL.x, posL.y, box, region);
            ctx.save();
            ctx.fillStyle = '#10b981';
            ctx.shadowColor = '#10b981';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(px, py, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '11px sans-serif';
            ctx.fillText('🚁', px - 7, py - 8);
            ctx.restore();
          }
        });
      });
    }

    ctx.restore();
  }

  function drawCornerBadge(x, y, text, accentColor) {
    ctx.save();
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    const padX = 10;
    const textW = ctx.measureText(text).width;
    const pillW = textW + padX * 2;
    const pillH = 24;

    ctx.fillStyle = 'rgba(10, 14, 23, 0.84)';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, pillW, pillH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.fillText(text, x + padX, y + 15.5);
    ctx.restore();
  }

  function drawCanvas() {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    if (!state.instance) return;
    const nodes = state.instance.nodes;
    const box = getBoundingBox(nodes);

    // Subtle background dot grid
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    const gridSize = 36 * state.zoom;
    const startX = ((state.panX % gridSize) + gridSize) % gridSize;
    const startY = ((state.panY % gridSize) + gridSize) % gridSize;
    for (let x = startX; x < w; x += gridSize) {
      for (let y = startY; y < h; y += gridSize) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
    ctx.restore();

    const regions = getActiveRegions(w, h);
    if (regions.length === 2) {
      // Side-by-Side Mode (Small Validation Problems)
      const leftReg = regions[0];
      const rightReg = regions[1];

      // Draw Live GA on Left
      drawRoutesInRegion(state.gaBestRoutes, nodes, box, leftReg, { isGhost: false, filterActive: true });
      const gaText = state.gaBestCost < Infinity
        ? `LIVE GA  •  Cost ${state.gaBestCost.toFixed(1)} (${((state.gaBestCost - state.instance.benchmark.cost) / state.instance.benchmark.cost * 100) >= 0 ? '+' : ''}${((state.gaBestCost - state.instance.benchmark.cost) / state.instance.benchmark.cost * 100).toFixed(1)}%)`
        : 'LIVE GA  •  Waiting...';
      drawCornerBadge(leftReg.x + 12, 12, gaText, '#38bdf8');

      // Draw Optimal Benchmark on Right
      drawRoutesInRegion(state.instance.benchmark.routes, nodes, box, rightReg, { isGhost: false, filterActive: false });
      const optText = `OPTIMAL BENCHMARK  •  Cost ${state.instance.benchmark.cost.toFixed(1)}`;
      drawCornerBadge(rightReg.x + 12, 12, optText, '#34d399');

      // Center Divider Line
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
      ctx.restore();
    } else {
      // Single Full-Width Mode (Overlay Diff on Small OR Scalability Showcase on Large)
      const reg = regions[0];
      if (state.instance.benchmark && state.viewMode === 'overlay') {
        drawRoutesInRegion(state.instance.benchmark.routes, nodes, box, reg, { isGhost: true, filterActive: false });
      }
      drawRoutesInRegion(state.gaBestRoutes, nodes, box, reg, { isGhost: false, filterActive: true });

      if (state.gaBestCost < Infinity) {
        const badgeStr = state.instance.benchmark
          ? `LIVE GA: ${state.gaBestCost.toFixed(1)}  vs  OPTIMAL: ${state.instance.benchmark.cost.toFixed(1)}`
          : `LIVE GA (TRUCK + DRONE): ${state.gaBestCost.toFixed(1)}  •  TRUCK-ONLY: ${state.gaBestTruckOnlyCost.toFixed(1)}`;
        drawCornerBadge(14, 12, badgeStr, '#38bdf8');
      }
    }
  }

  function interpolatePathPosition(nodeIds, t, nodes) {
    if (nodeIds.length < 2) return null;
    const totalLegs = nodeIds.length - 1;
    const currT = t * totalLegs;
    const legIdx = Math.min(Math.floor(currT), totalLegs - 1);
    const legRatio = currT - legIdx;

    const fromKey = nodeIds[legIdx] === 0 ? 'deport' : `customer_${nodeIds[legIdx]}`;
    const toKey = nodeIds[legIdx + 1] === 0 ? 'deport' : `customer_${nodeIds[legIdx + 1]}`;
    const n1 = nodes[fromKey]?.coordinates;
    const n2 = nodes[toKey]?.coordinates;
    if (!n1 || !n2) return null;
    return { x: n1.x + (n2.x - n1.x) * legRatio, y: n1.y + (n2.y - n1.y) * legRatio };
  }

  // --- Live Convergence Chart ---
  function drawConvergenceChart() {
    const rect = convCanvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    convCtx.clearRect(0, 0, w, h);

    if (!state.instance) return;
    const padL = 52;
    const padR = 18;
    const padT = 18;
    const padB = 26;
    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(40, h - padT - padB);

    const hist = state.gaHistory;
    const benchCost = state.instance.benchmark ? state.instance.benchmark.cost : null;
    const maxGen = Math.max(state.gaMaxGen, hist.length, 10);

    if (hist.length === 0) {
      convCtx.save();
      convCtx.fillStyle = '#64748b';
      convCtx.font = '12px -apple-system, sans-serif';
      convCtx.textAlign = 'center';
      convCtx.fillText('Run the Live GA to watch Truck+Drone cost converge generation-by-generation...', w / 2, h / 2 + 4);
      convCtx.restore();
      return;
    }

    // Y bounds
    let minVal = Infinity;
    let maxVal = -Infinity;
    hist.forEach(pt => {
      minVal = Math.min(minVal, pt.vrpmv);
      maxVal = Math.max(maxVal, pt.vrpmv, pt.truckOnly);
    });
    if (benchCost !== null) {
      minVal = Math.min(minVal, benchCost);
      maxVal = Math.max(maxVal, benchCost);
    }
    const span = Math.max(1, maxVal - minVal);
    const yMin = Math.max(0, minVal - span * 0.12);
    const yMax = maxVal + span * 0.1;

    const toX = (gen) => padL + ((gen - 1) / Math.max(1, maxGen - 1)) * plotW;
    const toY = (val) => padT + plotH - ((val - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;

    // Gridlines + Y-axis labels
    convCtx.save();
    convCtx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    convCtx.fillStyle = '#94a3b8';
    convCtx.font = '10px ui-monospace, monospace';
    convCtx.textAlign = 'right';
    const ySteps = 4;
    for (let i = 0; i <= ySteps; i++) {
      const val = yMin + (i / ySteps) * (yMax - yMin);
      const y = toY(val);
      convCtx.beginPath();
      convCtx.moveTo(padL, y);
      convCtx.lineTo(padL + plotW, y);
      convCtx.stroke();
      convCtx.fillText(val.toFixed(val < 100 ? 1 : 0), padL - 7, y + 3);
    }

    // X-axis generation labels
    convCtx.textAlign = 'center';
    const xTicks = [1, Math.round(maxGen * 0.25), Math.round(maxGen * 0.5), Math.round(maxGen * 0.75), maxGen];
    xTicks.forEach(g => {
      const x = toX(g);
      convCtx.fillText(`G${g}`, x, h - 8);
    });
    convCtx.restore();

    // Shaded area:
    //   Small mode -> shade gap between GA VRPMV curve and Optimal Benchmark line
    //   Large mode -> shade savings between Truck-Only curve and GA VRPMV curve
    convCtx.save();
    if (benchCost !== null) {
      const benchY = toY(benchCost);
      convCtx.beginPath();
      hist.forEach((pt, idx) => {
        const x = toX(pt.gen);
        const y = toY(pt.vrpmv);
        if (idx === 0) convCtx.moveTo(x, y);
        else convCtx.lineTo(x, y);
      });
      convCtx.lineTo(toX(hist[hist.length - 1].gen), benchY);
      convCtx.lineTo(toX(hist[0].gen), benchY);
      convCtx.closePath();
      convCtx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      convCtx.fill();
    } else {
      convCtx.beginPath();
      hist.forEach((pt, idx) => {
        const x = toX(pt.gen);
        const y = toY(pt.truckOnly);
        if (idx === 0) convCtx.moveTo(x, y);
        else convCtx.lineTo(x, y);
      });
      for (let i = hist.length - 1; i >= 0; i--) {
        convCtx.lineTo(toX(hist[i].gen), toY(hist[i].vrpmv));
      }
      convCtx.closePath();
      convCtx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      convCtx.fill();
    }
    convCtx.restore();

    // Pure-Truck dashed reference curve
    convCtx.save();
    convCtx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    convCtx.lineWidth = 1.5;
    convCtx.setLineDash([4, 4]);
    convCtx.beginPath();
    hist.forEach((pt, idx) => {
      const x = toX(pt.gen);
      const y = toY(pt.truckOnly);
      if (idx === 0) convCtx.moveTo(x, y);
      else convCtx.lineTo(x, y);
    });
    convCtx.stroke();
    convCtx.restore();

    // Optimal Benchmark Horizontal Dashed Line (Small Mode)
    if (benchCost !== null) {
      const by = toY(benchCost);
      convCtx.save();
      convCtx.strokeStyle = '#34d399';
      convCtx.lineWidth = 2;
      convCtx.setLineDash([7, 5]);
      convCtx.beginPath();
      convCtx.moveTo(padL, by);
      convCtx.lineTo(padL + plotW, by);
      convCtx.stroke();

      // Inline label pill
      const lbl = `Optimal: ${benchCost.toFixed(1)}`;
      convCtx.font = 'bold 10px ui-monospace, monospace';
      const lw = convCtx.measureText(lbl).width + 10;
      const ly = Math.max(padT + 2, by - 19);
      convCtx.setLineDash([]);
      convCtx.fillStyle = 'rgba(6, 78, 59, 0.9)';
      convCtx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
      convCtx.lineWidth = 1;
      convCtx.beginPath();
      convCtx.roundRect(padL + plotW - lw - 4, ly, lw, 16, 4);
      convCtx.fill();
      convCtx.stroke();
      convCtx.fillStyle = '#a7f3d0';
      convCtx.textAlign = 'left';
      convCtx.fillText(lbl, padL + plotW - lw + 1, ly + 11.5);
      convCtx.restore();
    }

    // Live GA VRPMV Curve (Glowing Cyan)
    convCtx.save();
    convCtx.strokeStyle = '#38bdf8';
    convCtx.lineWidth = 2.5;
    convCtx.shadowColor = 'rgba(56, 189, 248, 0.6)';
    convCtx.shadowBlur = 8;
    convCtx.beginPath();
    hist.forEach((pt, idx) => {
      const x = toX(pt.gen);
      const y = toY(pt.vrpmv);
      if (idx === 0) convCtx.moveTo(x, y);
      else convCtx.lineTo(x, y);
    });
    convCtx.stroke();

    // Endpoint dot & live value label
    const lastPt = hist[hist.length - 1];
    const lx = toX(lastPt.gen);
    const ly = toY(lastPt.vrpmv);
    convCtx.fillStyle = '#fff';
    convCtx.beginPath();
    convCtx.arc(lx, ly, 4, 0, Math.PI * 2);
    convCtx.fill();
    convCtx.restore();
  }

  // --- Animation Loop ---
  function startAnimation() {
    state.isAnimating = true;
    playBtn.innerHTML = '<svg width="13" height="13" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> Pause';
    let lastTime = performance.now();

    function loop(now) {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      if (state.isAnimating) {
        state.animProgress += (dt * 0.12 * state.animSpeed);
        if (state.animProgress > 1.0) state.animProgress = 0.0;
        timeSlider.value = Math.floor(state.animProgress * 100);
        timeLabel.textContent = `${Math.floor(state.animProgress * 100)}%`;
        drawCanvas();
        state.animRafId = requestAnimationFrame(loop);
      }
    }
    state.animRafId = requestAnimationFrame(loop);
  }

  function pauseAnimation() {
    state.isAnimating = false;
    playBtn.innerHTML = '<svg width="13" height="13" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> Play';
    if (state.animRafId) cancelAnimationFrame(state.animRafId);
  }

  function resetAnimation() {
    pauseAnimation();
    state.animProgress = 0.0;
    timeSlider.value = 0;
    timeLabel.textContent = '0%';
    drawCanvas();
  }

  // --- Data-Driven Gantt Timeline ---
  function renderTimelineGantt() {
    timelineContainer.innerHTML = '';
    if (!state.gaBestRoutes || state.gaBestRoutes.length === 0) {
      timelineContainer.innerHTML = '<div style="font-size: 0.76rem; color: var(--text-muted); padding: 0.3rem 0;">Run the Live GA to inspect synchronized truck &amp; drone schedules.</div>';
      return;
    }

    const metrics = computeSolutionMetrics(state.gaBestRoutes);
    const maxMakespan = Math.max(1, ...metrics.schedules.map(s => s.maxFinish));

    metrics.schedules.forEach(sched => {
      const track = document.createElement('div');
      track.className = 'vehicle-track';

      const heavyPct = Math.min(100, Math.max(6, (sched.heavyFinishTime / maxMakespan) * 100));
      const sortieHtml = sched.sorties.map(s => {
        const leftPct = Math.min(95, (s.departTime / maxMakespan) * 100);
        const widthPct = Math.min(100 - leftPct, Math.max(4, (s.duration / maxMakespan) * 100));
        let waitHtml = '';
        if (s.syncWait > 0.5) {
          const wLeft = Math.min(97, (s.rejoinTruckTime / maxMakespan) * 100);
          const wWidth = Math.min(100 - wLeft, Math.max(2.5, (s.syncWait / maxMakespan) * 100));
          waitHtml = `
            <div class="bar-segment bar-sync-wait" style="left: ${wLeft.toFixed(1)}%; width: ${wWidth.toFixed(1)}%" title="Truck Sync Wait: ${s.syncWait.toFixed(1)} at C${s.rejoin}">
              ${wWidth >= 8 ? `Wait ${s.syncWait.toFixed(0)}` : ''}
            </div>
          `;
        }
        return `
          <div class="bar-segment bar-light" style="left: ${leftPct.toFixed(1)}%; width: ${widthPct.toFixed(1)}%" title="Drone Sortie: C${s.depart} → [${s.customers.join(', ')}] → C${s.rejoin} (${s.dist.toFixed(1)} mi)">
            ${widthPct >= 14 ? `🚁 (${s.customers.join(',')})` : '🚁'}
          </div>
          ${waitHtml}
        `;
      }).join('');

      track.innerHTML = `
        <div class="track-label">Vehicle ${sched.vehicleId}</div>
        <div class="track-bars">
          <div class="bar-segment bar-heavy" style="left: 0%; width: ${heavyPct.toFixed(1)}%" title="Heavy Truck: ${sched.heavyDist.toFixed(1)} mi">
            🚚 Truck (${sched.heavyDist.toFixed(0)} mi)
          </div>
          ${sortieHtml}
        </div>
      `;
      timelineContainer.appendChild(track);
    });
  }

  // --- Live Two-Stage Genetic Algorithm Engine (Stage 1 Routing + Stage 2 Exact Drone DP) ---
  function runLiveGA() {
    if (!state.instance) return;
    stopLiveGA();

    state.gaRunning = true;
    const runToken = ++state.gaRunToken;
    runLiveGABtn.disabled = true;
    runLiveGABtn.textContent = 'Evolving...';
    stopGABtn.style.display = 'inline-flex';

    const inst = state.instance;
    const dm = state.distMatrix;
    const parsedPop = parseInt(gaPopInput.value, 10);
    const parsedGen = parseInt(gaGenInput.value, 10);
    const parsedCx = parseFloat(gaCxInput.value);
    const parsedMut = parseFloat(gaMutInput.value);

    const popSize = Math.max(6, Number.isNaN(parsedPop) ? 80 : parsedPop);
    const maxGen = Math.max(5, Number.isNaN(parsedGen) ? 60 : parsedGen);
    const cxPb = Number.isNaN(parsedCx) ? 0.85 : Math.max(0, Math.min(1, parsedCx));
    const mutPb = Number.isNaN(parsedMut) ? 0.20 : Math.max(0, Math.min(1, parsedMut));
    const use2Opt = ga2OptCheck.checked;

    const numCustomers = Object.keys(inst.nodes).filter(k => k.startsWith('customer_')).length;
    const isLarge = numCustomers > 35;

    state.gaGeneration = 0;
    state.gaMaxGen = maxGen;
    state.gaBestCost = Infinity;
    state.gaBestTruckOnlyCost = Infinity;
    state.gaBestRoutes = [];
    state.gaHistory = [];
    state.gaStartTime = performance.now();
    state.gaElapsedMs = 0;
    genBadge.textContent = `Gen 0 / ${maxGen}`;

    // Initialize Random Permutation Population
    let pop = Array.from({ length: popSize }, () => {
      const arr = Array.from({ length: numCustomers }, (_, i) => i + 1);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    });

    function twoOptSubroute(route) {
      if (route.length < 4) return route;
      const full = [0, ...route, 0];
      let improved = true;
      let passes = 0;
      const maxPasses = isLarge ? 6 : 30;
      while (improved && passes < maxPasses) {
        improved = false;
        passes++;
        for (let i = 1; i < full.length - 2; i++) {
          for (let j = i + 1; j < full.length - 1; j++) {
            const dCurr = dm[full[i - 1]][full[i]] + dm[full[j]][full[j + 1]];
            const dNew = dm[full[i - 1]][full[j]] + dm[full[i]][full[j + 1]];
            if (dNew < dCurr - 1e-5) {
              const rev = full.slice(i, j + 1).reverse();
              full.splice(i, rev.length, ...rev);
              improved = true;
              break;
            }
          }
          if (improved) break;
        }
      }
      return full.slice(1, -1);
    }

    function splitPermutation(ind) {
      const routes = [];
      const cap = inst.vehicle_capacity;
      const due = inst.nodes.deport.due_time;
      let sub = [];
      let load = 0;
      let time = 0;
      let last = 0;

      for (let k = 0; k < ind.length; k++) {
        const cid = ind[k];
        const nd = inst.nodes[`customer_${cid}`];
        const d = nd.demand;
        const dist = dm[last][cid];
        const ret = dm[cid][0];
        const sTime = nd.service_time;
        if (load + d <= cap && time + dist + sTime + ret <= due) {
          sub.push(cid);
          load += d;
          time += dist + sTime;
          last = cid;
        } else {
          if (sub.length) routes.push(sub);
          sub = [cid];
          load = d;
          time = dm[0][cid] + sTime;
          last = cid;
        }
      }
      if (sub.length) routes.push(sub);
      return routes;
    }

    function evaluateIndividual(ind, apply2Opt) {
      let subroutes = splitPermutation(ind);
      if (apply2Opt) {
        subroutes = subroutes.map(twoOptSubroute);
      }

      let vrpmvCost = 0;
      let truckOnlyCost = 0;
      const routes = [];
      for (let i = 0; i < subroutes.length; i++) {
        const res = optimizeDroneSortiesDP(subroutes[i], inst, dm);
        vrpmvCost += res.cost;
        truckOnlyCost += res.truckOnlyCost;
        routes.push({
          vehicleId: i + 1,
          heavy: res.heavy,
          light: res.light
        });
      }
      const flatInd = apply2Opt ? subroutes.flat() : ind;
      return { cost: vrpmvCost, truckOnlyCost, routes, ind: flatInd };
    }

    // Fast VRPMV-aware local polish for elite on small/medium instances
    function polishEliteVRPMV(bestEval) {
      let cur = bestEval;
      const n = cur.ind.length;
      const trials = n <= 20 ? 28 : 10;
      for (let t = 0; t < trials; t++) {
        const cand = cur.ind.slice();
        const i = Math.floor(Math.random() * n);
        const j = Math.floor(Math.random() * n);
        if (i === j) continue;
        if (t % 2 === 0) {
          // Segment reversal
          const a = Math.min(i, j), b = Math.max(i, j);
          const slice = cand.slice(a, b + 1).reverse();
          cand.splice(a, slice.length, ...slice);
        } else {
          // Single-node relocate
          const [node] = cand.splice(i, 1);
          cand.splice(j, 0, node);
        }
        const ev = evaluateIndividual(cand, false);
        if (ev.cost < cur.cost - 1e-5) {
          cur = ev;
        }
      }
      return cur;
    }

    function pmxCrossover(p1, p2) {
      const len = p1.length;
      const c1 = new Array(len).fill(null);
      const c2 = new Array(len).fill(null);
      const cx1 = Math.floor(Math.random() * len);
      const cx2 = Math.floor(Math.random() * len);
      const start = Math.min(cx1, cx2);
      const end = Math.max(cx1, cx2);

      for (let i = start; i <= end; i++) {
        c1[i] = p2[i];
        c2[i] = p1[i];
      }

      function fillChild(c, p) {
        const present = new Set(c);
        const pos = new Map();
        for (let i = start; i <= end; i++) pos.set(c[i], i);
        for (let i = 0; i < len; i++) {
          if (c[i] === null) {
            let val = p[i];
            while (present.has(val)) {
              val = p[pos.get(val)];
            }
            c[i] = val;
            present.add(val);
            pos.set(val, i);
          }
        }
      }
      fillChild(c1, p1);
      fillChild(c2, p2);
      return [c1, c2];
    }

    function mutateInverse(ind) {
      const i = Math.floor(Math.random() * ind.length);
      const j = Math.floor(Math.random() * ind.length);
      const start = Math.min(i, j);
      const end = Math.max(i, j);
      const slice = ind.slice(start, end + 1).reverse();
      ind.splice(start, slice.length, ...slice);
      return ind;
    }

    function step() {
      if (runToken !== state.gaRunToken || !state.gaRunning) return;

      // Evaluate population
      // On large instances (>35 customers), apply selective memetic 2-opt to keep 60 FPS smooth
      const evaluated = pop.map((ind, idx) => {
        const do2Opt = use2Opt && (!isLarge || idx < Math.max(8, Math.floor(popSize * 0.25)));
        return evaluateIndividual(ind, do2Opt);
      });
      evaluated.sort((a, b) => a.cost - b.cost);

      // Polish top elite directly on exact VRPMV objective
      if (use2Opt) {
        evaluated[0] = polishEliteVRPMV(evaluated[0]);
      }

      const best = evaluated[0];
      let improved = false;
      if (best.cost < state.gaBestCost - 1e-5) {
        state.gaBestCost = best.cost;
        state.gaBestTruckOnlyCost = best.truckOnlyCost;
        state.gaBestRoutes = best.routes;
        state.activeVehicles = new Set(best.routes.map(r => r.vehicleId));
        improved = true;
      }

      state.gaGeneration++;
      state.gaElapsedMs = performance.now() - state.gaStartTime;
      state.gaHistory.push({
        gen: state.gaGeneration,
        vrpmv: state.gaBestCost,
        truckOnly: state.gaBestTruckOnlyCost
      });

      genBadge.textContent = `Gen ${state.gaGeneration} / ${maxGen}`;
      updateScoreboard(state.gaGeneration >= maxGen);
      drawConvergenceChart();
      if (improved || state.gaGeneration === 1) {
        renderVehicleCheckboxes();
        drawCanvas();
      }

      // Reproduce next generation
      const nextPop = [best.ind.slice()];
      const topCount = Math.max(2, Math.floor(popSize * 0.12));
      for (let i = 1; i < topCount && i < evaluated.length; i++) {
        nextPop.push(evaluated[i].ind.slice());
      }

      const poolSize = Math.max(2, Math.floor(popSize * 0.5));
      while (nextPop.length < popSize) {
        const p1 = evaluated[Math.floor(Math.random() * poolSize)].ind;
        const p2 = evaluated[Math.floor(Math.random() * poolSize)].ind;
        let [c1, c2] = Math.random() < cxPb ? pmxCrossover(p1, p2) : [p1.slice(), p2.slice()];
        if (Math.random() < mutPb) c1 = mutateInverse(c1);
        if (Math.random() < mutPb) c2 = mutateInverse(c2);
        nextPop.push(c1);
        if (nextPop.length < popSize) nextPop.push(c2);
      }
      pop = nextPop;

      if (state.gaGeneration < maxGen) {
        state.gaRafId = requestAnimationFrame(step);
      } else {
        state.gaRafId = null;
        state.gaRunning = false;
        runLiveGABtn.disabled = false;
        runLiveGABtn.innerHTML = RUN_GA_BTN_HTML;
        stopGABtn.style.display = 'none';
        updateScoreboard(true);
        renderTimelineGantt();
        renderVehicleCheckboxes();
        drawCanvas();
      }
    }

    state.gaRafId = requestAnimationFrame(step);
  }

  // --- Event Listeners ---
  trackSmallBtn.addEventListener('click', () => setTrack('small', true));
  trackLargeBtn.addEventListener('click', () => setTrack('large', true));

  runLiveGABtn.addEventListener('click', runLiveGA);
  stopGABtn.addEventListener('click', () => {
    stopLiveGA();
    updateScoreboard(true);
    renderTimelineGantt();
  });

  viewSplitBtn.addEventListener('click', () => {
    state.viewMode = 'split';
    viewSplitBtn.classList.add('active');
    viewOverlayBtn.classList.remove('active');
    ghostLegendItem.style.display = 'none';
    canvasTitleText.textContent = `${state.instance.name} — Side-by-Side: Live GA vs Optimal Benchmark`;
    drawCanvas();
  });

  viewOverlayBtn.addEventListener('click', () => {
    state.viewMode = 'overlay';
    viewOverlayBtn.classList.add('active');
    viewSplitBtn.classList.remove('active');
    ghostLegendItem.style.display = 'flex';
    canvasTitleText.textContent = `${state.instance.name} — Overlay Diff: Live GA over Optimal Benchmark`;
    drawCanvas();
  });

  playBtn.addEventListener('click', () => {
    if (state.isAnimating) pauseAnimation();
    else startAnimation();
  });

  resetAnimBtn.addEventListener('click', resetAnimation);

  timeSlider.addEventListener('input', (e) => {
    state.animProgress = e.target.value / 100;
    timeLabel.textContent = `${Math.floor(state.animProgress * 100)}%`;
    drawCanvas();
  });

  animSpeedSelect.addEventListener('change', (e) => {
    state.animSpeed = parseFloat(e.target.value) || 2;
  });

  selectAllVehiclesBtn.addEventListener('click', () => {
    if (state.activeVehicles.size === state.gaBestRoutes.length) {
      state.activeVehicles.clear();
    } else {
      state.gaBestRoutes.forEach(r => state.activeVehicles.add(r.vehicleId));
    }
    renderVehicleCheckboxes();
    drawCanvas();
  });

  openAboutBtn.addEventListener('click', () => { aboutModal.style.display = 'flex'; });
  closeAboutBtn.addEventListener('click', () => { aboutModal.style.display = 'none'; });
  aboutModal.addEventListener('click', (e) => {
    if (e.target === aboutModal) aboutModal.style.display = 'none';
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') aboutModal.style.display = 'none';
  });

  // Canvas Pan & Zoom
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    state.zoom = Math.max(0.6, Math.min(4.0, state.zoom * zoomFactor));
    drawCanvas();
  });

  canvas.addEventListener('mousedown', (e) => {
    state.isDragging = true;
    state.dragStartX = e.clientX - state.panX;
    state.dragStartY = e.clientY - state.panY;
  });

  window.addEventListener('mousemove', (e) => {
    if (state.isDragging) {
      state.panX = e.clientX - state.dragStartX;
      state.panY = e.clientY - state.dragStartY;
      drawCanvas();
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    if (mouseX >= 0 && mouseX <= rect.width && mouseY >= 0 && mouseY <= rect.height && state.instance) {
      const box = getBoundingBox(state.instance.nodes);
      const regions = getActiveRegions(rect.width, rect.height);
      const activeReg = regions.find(r => mouseX >= r.x && mouseX <= r.x + r.w) || regions[0];

      let found = null;
      Object.entries(state.instance.nodes).forEach(([key, n]) => {
        const { px, py } = projectIntoRegion(n.coordinates.x, n.coordinates.y, box, activeReg);
        if (Math.hypot(px - mouseX, py - mouseY) < 10) {
          found = { key, node: n, px, py };
        }
      });

      if (found) {
        const isDepot = found.key === 'deport';
        const cid = isDepot ? 'DEPOT (0)' : `Customer ${found.key.replace('customer_', '')}`;
        nodeTooltip.innerHTML = `
          <strong>${cid}</strong><br>
          Coords: (${found.node.coordinates.x}, ${found.node.coordinates.y})<br>
          Demand: ${found.node.demand} | Service: ${found.node.service_time}
        `;
        nodeTooltip.style.display = 'block';

        const cardRect = canvas.parentElement.getBoundingClientRect();
        const tipW = nodeTooltip.offsetWidth || 160;
        const tipH = nodeTooltip.offsetHeight || 60;
        const rawLeft = canvas.offsetLeft + found.px + 12;
        const rawTop = canvas.offsetTop + found.py - 10;
        const clampedLeft = Math.min(Math.max(8, rawLeft), Math.max(8, cardRect.width - tipW - 8));
        const clampedTop = Math.min(Math.max(canvas.offsetTop + 8, rawTop), Math.max(8, cardRect.height - tipH - 8));
        nodeTooltip.style.left = `${clampedLeft}px`;
        nodeTooltip.style.top = `${clampedTop}px`;
      } else {
        nodeTooltip.style.display = 'none';
      }
    } else {
      nodeTooltip.style.display = 'none';
    }
  });

  window.addEventListener('mouseup', () => {
    state.isDragging = false;
  });

  window.addEventListener('resize', resizeAllCanvases);

  // Initial Load — Auto-run Small Validation (P-n10-k2)
  window.addEventListener('DOMContentLoaded', () => {
    resizeAllCanvases();
    setTrack('small', true);
  });
})();
