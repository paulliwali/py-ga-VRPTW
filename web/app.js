// Drone Delivery — Two-Stage Genetic Algorithm (VRPMV) Solver
// Swiss Engineering / Monochrome Lab Interface for pauldeng.me

(function () {
  'use strict';

  // --- Unified VRPMV Cost Model ---
  const TRUCK_COST = 1.0;
  const DRONE_COST = 0.20;
  const DRONE_SPEED = 2.0;
  const HEAVY_SVC = 2.0;
  const SYNC_WAIT_COST = 0.10;

  // Restrained Swiss architectural inks for heavy trucks (drones always International Orange)
  const TRUCK_INKS = [
    '#111111', // primary stark black
    '#2563eb', // technical cobalt
    '#0f766e', // deep slate-teal
    '#475569', // architectural slate
    '#6d28d9', // deep indigo
    '#334155', // charcoal
  ];
  const DRONE_ACCENT = '#ea580c'; // International Orange

  const SHORT_NAMES = {
    'P-n10-k2': 'P-n10',
    'P-n15-0': 'P-n15',
    'P-n20-0': 'P-n20',
    'A-n32-k5': 'A-n32',
    'P-n50-0': 'P-n50',
    'P-n100-0': 'P-n100',
  };

  // --- State ---
  const state = {
    currentTrack: 'small',
    currentInstanceKey: 'P-n10-k2',
    instance: null,
    distMatrix: null,
    viewMode: 'split', // 'split' | 'overlay'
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
    gaHistory: [],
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
  const datasetPills = document.getElementById('datasetPills');

  const viewModeToggle = document.getElementById('viewModeToggle');
  const viewSplitBtn = document.getElementById('viewSplitBtn');
  const viewOverlayBtn = document.getElementById('viewOverlayBtn');
  const runLiveGABtn = document.getElementById('runLiveGABtn');
  const stopGABtn = document.getElementById('stopGABtn');
  const toggleParamsBtn = document.getElementById('toggleParamsBtn');
  const paramsDrawer = document.getElementById('paramsDrawer');

  const gaGenInput = document.getElementById('gaGenInput');
  const gaPopInput = document.getElementById('gaPopInput');
  const gaCxInput = document.getElementById('gaCxInput');
  const gaMutInput = document.getElementById('gaMutInput');
  const ga2OptCheck = document.getElementById('ga2OptCheck');

  // Readout Strip
  const smallReadout = document.getElementById('smallReadout');
  const largeReadout = document.getElementById('largeReadout');
  const scoreGABest = document.getElementById('scoreGABest');
  const scoreOptimal = document.getElementById('scoreOptimal');
  const scoreGapPct = document.getElementById('scoreGapPct');
  const scoreSmallSavings = document.getElementById('scoreSmallSavings');
  const scoreLargeVRPMV = document.getElementById('scoreLargeVRPMV');
  const scoreLargeTruck = document.getElementById('scoreLargeTruck');
  const scoreLargeSavings = document.getElementById('scoreLargeSavings');
  const scoreLargeFleet = document.getElementById('scoreLargeFleet');
  const readoutStatus = document.getElementById('readoutStatus');

  // Plot & Controls
  const canvas = document.getElementById('routeCanvas');
  const ctx = canvas.getContext('2d');
  const nodeTooltip = document.getElementById('nodeTooltip');
  const playBtn = document.getElementById('playBtn');
  const resetAnimBtn = document.getElementById('resetAnimBtn');
  const timeSlider = document.getElementById('timeSlider');
  const timeLabel = document.getElementById('timeLabel');
  const animSpeedSelect = document.getElementById('animSpeedSelect');
  const vehicleFilterBar = document.getElementById('vehicleFilterBar');
  const ghostLegendItem = document.getElementById('ghostLegendItem');

  // Convergence Chart
  const convLegOptimal = document.getElementById('convLegOptimal');
  const convCanvas = document.getElementById('convergenceCanvas');
  const convCtx = convCanvas.getContext('2d');

  // Schedule Toggle
  const toggleScheduleBtn = document.getElementById('toggleScheduleBtn');
  const scheduleBody = document.getElementById('scheduleBody');
  const scheduleArrow = document.getElementById('scheduleArrow');
  const timelineContainer = document.getElementById('timelineContainer');

  // Modal
  const aboutModal = document.getElementById('aboutModal');
  const openAboutBtn = document.getElementById('openAboutBtn');
  const closeAboutBtn = document.getElementById('closeAboutBtn');

  // --- Distance Matrix ---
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

  // --- Exact Stage-2 Drone Sortie DP ---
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
    const dpIsSortie = new Uint8Array(n);
    dpCost[0] = TRUCK_COST * dm[0][sub[0]];

    for (let i = 0; i < n - 1; i++) {
      const base = dpCost[i];
      if (base >= INF) continue;

      const cDir = base + TRUCK_COST * dm[sub[i]][sub[i + 1]];
      if (cDir < dpCost[i + 1]) {
        dpCost[i + 1] = cDir;
        dpParent[i + 1] = i;
        dpIsSortie[i + 1] = 0;
      }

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

  // --- Synchronized Schedule & Animation Timeline Simulator ---
  function getAnimServiceScale() {
    if (!state.instance || !state.distMatrix) return 1.0;
    const nodes = state.instance.nodes;
    const dm = state.distMatrix;
    let sumDist = 0;
    let sumSvc = 0;
    let count = 0;
    for (let i = 1; i < dm.length; i++) {
      sumDist += dm[0][i];
      sumSvc += (nodes[`customer_${i}`]?.service_time || 0);
      count++;
    }
    if (count === 0) return 1.0;
    const avgDist = sumDist / count;
    const avgHeavySvc = (sumSvc / count) * HEAVY_SVC;
    if (avgHeavySvc <= 0) return 1.0;
    return Math.min(1.0, (avgDist * 0.35) / avgHeavySvc);
  }

  function computeRouteSchedule(routeObj, svcScale = 1.0) {
    const nodes = state.instance.nodes;
    const dm = state.distMatrix;
    const heavy = routeObj.heavy || [];
    const lightList = routeObj.light || [];

    // Group sorties by depart node
    const departByNode = new Map();
    lightList.forEach(l => {
      if (!departByNode.has(l.depart)) departByNode.set(l.depart, []);
      departByNode.get(l.depart).push(l);
    });

    const truckSegments = [];
    const sorties = [];
    const activeFlights = []; // launched sorties awaiting rejoin

    let heavyDist = 0;
    let lightDist = 0;
    let t = 0;
    let last = 0;

    for (let idx = 0; idx < heavy.length; idx++) {
      const cid = heavy[idx];
      const d = dm[last][cid];
      heavyDist += d;
      if (d > 0) {
        truckSegments.push({ t0: t, t1: t + d, from: last, to: cid, kind: 'move' });
      }
      t += d;
      const truckArr = t;
      const svcDur = (nodes[`customer_${cid}`]?.service_time || 0) * HEAVY_SVC * svcScale;
      const tAfterSvc = truckArr + svcDur;

      let tLeave = tAfterSvc;
      let lastDockT = truckArr;

      // Synchronize any active drone flights rejoining at cid
      for (let fIdx = activeFlights.length - 1; fIdx >= 0; fIdx--) {
        const f = activeFlights[fIdx];
        if (f.rejoin !== cid) continue;
        activeFlights.splice(fIdx, 1);

        if (f.landT < truckArr) {
          // Drone arrived early: waits at rejoin node until truck arrives
          f.segments.push({ t0: f.landT, t1: truckArr, from: cid, to: cid, kind: 'wait' });
          f.dockT = truckArr;
          f.syncWait = 0;
          f.rejoinTruckTime = truckArr;
        } else if (f.landT <= tAfterSvc) {
          // Drone lands during truck's service window at cid
          f.dockT = f.landT;
          f.syncWait = 0;
          f.rejoinTruckTime = f.landT;
        } else {
          // Truck finished servicing early: truck waits at cid until drone lands
          f.dockT = f.landT;
          f.syncWait = f.landT - tAfterSvc;
          f.rejoinTruckTime = tAfterSvc;
          if (f.landT > tLeave) tLeave = f.landT;
        }
        if (f.dockT > lastDockT) lastDockT = f.dockT;
      }

      if (tLeave > truckArr) {
        truckSegments.push({
          t0: truckArr,
          t1: tLeave,
          from: cid,
          to: cid,
          kind: tLeave > tAfterSvc + 1e-6 ? 'wait' : 'service'
        });
      }

      // Launch any drone sorties departing from cid (truck is physically at cid during [truckArr, tLeave])
      const launches = departByNode.get(cid);
      if (launches) {
        for (const l of launches) {
          const launchT = Math.max(truckArr, lastDockT);
          let lt = launchT;
          let prev = cid;
          let sDist = 0;
          const segs = [];
          for (const dc of (l.customers || [])) {
            const leg = dm[prev][dc];
            sDist += leg;
            const flyDur = leg / DRONE_SPEED;
            if (flyDur > 0) segs.push({ t0: lt, t1: lt + flyDur, from: prev, to: dc, kind: 'move' });
            lt += flyDur;
            const dSvc = (nodes[`customer_${dc}`]?.service_time || 0) * svcScale;
            if (dSvc > 0) {
              segs.push({ t0: lt, t1: lt + dSvc, from: dc, to: dc, kind: 'service' });
              lt += dSvc;
            }
            prev = dc;
          }
          const rejoinLeg = dm[prev][l.rejoin];
          sDist += rejoinLeg;
          const rejoinDur = rejoinLeg / DRONE_SPEED;
          if (rejoinDur > 0) segs.push({ t0: lt, t1: lt + rejoinDur, from: prev, to: l.rejoin, kind: 'move' });
          lt += rejoinDur;
          lightDist += sDist;

          const flight = {
            depart: l.depart,
            rejoin: l.rejoin,
            customers: l.customers || [],
            departTime: launchT,
            launchT,
            landT: lt,
            finishTime: lt,
            dockT: lt,
            duration: Math.max(0, lt - launchT),
            rejoinTruckTime: lt,
            syncWait: 0,
            dist: sDist,
            segments: segs
          };
          sorties.push(flight);
          activeFlights.push(flight);
        }
      }

      t = tLeave;
      last = cid;
    }

    // Final truck leg back to Depot (0) — drone is docked onboard
    const retDist = dm[last][0];
    heavyDist += retDist;
    if (retDist > 0) {
      truckSegments.push({ t0: t, t1: t + retDist, from: last, to: 0, kind: 'move' });
    }
    t += retDist;
    const heavyFinishTime = t;
    const maxFinish = Math.max(heavyFinishTime, ...sorties.map(s => s.dockT));

    return {
      vehicleId: routeObj.vehicleId || routeObj.vehicle_id,
      heavyDist,
      lightDist,
      heavyFinishTime,
      maxFinish,
      truckSegments,
      sorties
    };
  }

  function sampleSegmentsPosition(segments, simTime, nodes) {
    if (!segments || segments.length === 0) {
      const dep = nodes.deport?.coordinates;
      return dep ? { x: dep.x, y: dep.y, kind: 'idle' } : null;
    }
    if (simTime <= segments[0].t0) {
      const k = segments[0].from === 0 ? 'deport' : `customer_${segments[0].from}`;
      const c = nodes[k]?.coordinates;
      return c ? { x: c.x, y: c.y, kind: segments[0].kind } : null;
    }
    const lastSeg = segments[segments.length - 1];
    if (simTime >= lastSeg.t1) {
      const k = lastSeg.to === 0 ? 'deport' : `customer_${lastSeg.to}`;
      const c = nodes[k]?.coordinates;
      return c ? { x: c.x, y: c.y, kind: 'done' } : null;
    }
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (simTime >= s.t0 && simTime <= s.t1) {
        const fromKey = s.from === 0 ? 'deport' : `customer_${s.from}`;
        const toKey = s.to === 0 ? 'deport' : `customer_${s.to}`;
        const n1 = nodes[fromKey]?.coordinates;
        const n2 = nodes[toKey]?.coordinates;
        if (!n1 || !n2) return null;
        const dur = s.t1 - s.t0;
        const ratio = dur > 1e-9 ? (simTime - s.t0) / dur : 1.0;
        return {
          x: n1.x + (n2.x - n1.x) * ratio,
          y: n1.y + (n2.y - n1.y) * ratio,
          kind: s.kind
        };
      }
    }
    return null;
  }

  function computeSolutionMetrics(routes, svcScale = 1.0) {
    let totalSorties = 0;
    const schedules = routes.map(r => {
      const s = computeRouteSchedule(r, svcScale);
      totalSorties += s.sorties.length;
      return s;
    });
    return { totalSorties, schedules };
  }

  // --- Track & Instance Controls ---
  function renderDatasetPills() {
    datasetPills.innerHTML = '';
    const entries = Object.values(window.VRPMV_DATA || {}).filter(d => d.tier === state.currentTrack);
    entries.forEach(inst => {
      const btn = document.createElement('button');
      btn.className = `inst-btn ${inst.name === state.currentInstanceKey ? 'active' : ''}`;
      btn.dataset.key = inst.name;
      btn.textContent = SHORT_NAMES[inst.name] || inst.name;
      btn.title = inst.label;
      btn.addEventListener('click', () => loadInstance(inst.name, true));
      datasetPills.appendChild(btn);
    });
  }

  function setTrack(track, autoRun = true) {
    state.currentTrack = track;
    trackSmallBtn.classList.toggle('active', track === 'small');
    trackLargeBtn.classList.toggle('active', track === 'large');

    const first = Object.values(window.VRPMV_DATA || {}).find(d => d.tier === track);
    if (first) loadInstance(first.name, autoRun);
  }

  function stopLiveGA() {
    state.gaRunToken++;
    if (state.gaRafId !== null) {
      cancelAnimationFrame(state.gaRafId);
      state.gaRafId = null;
    }
    state.gaRunning = false;
    runLiveGABtn.disabled = false;
    runLiveGABtn.textContent = 'RUN GA';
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

    trackSmallBtn.classList.toggle('active', inst.tier === 'small');
    trackLargeBtn.classList.toggle('active', inst.tier === 'large');
    renderDatasetPills();

    gaPopInput.value = inst.default_pop || 80;
    gaGenInput.value = inst.default_gen || 60;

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

    const hasBenchmark = !!inst.benchmark;
    smallReadout.style.display = hasBenchmark ? 'flex' : 'none';
    largeReadout.style.display = hasBenchmark ? 'none' : 'flex';
    viewModeToggle.style.display = hasBenchmark ? 'inline-flex' : 'none';
    convLegOptimal.style.display = hasBenchmark ? 'inline-flex' : 'none';

    if (hasBenchmark) {
      state.viewMode = 'split';
      viewSplitBtn.classList.add('active');
      viewOverlayBtn.classList.remove('active');
      ghostLegendItem.style.display = 'none';
      scoreOptimal.textContent = inst.benchmark.cost.toFixed(1);
      scoreGABest.textContent = '—';
      scoreGapPct.textContent = '—';
      scoreGapPct.className = 'm-val';
      scoreSmallSavings.textContent = '—';
    } else {
      state.viewMode = 'overlay';
      ghostLegendItem.style.display = 'none';
      scoreLargeVRPMV.textContent = '—';
      scoreLargeTruck.textContent = '—';
      scoreLargeSavings.textContent = '—';
      scoreLargeFleet.textContent = '—';
    }

    readoutStatus.textContent = `GEN 0 / ${state.gaMaxGen}`;
    renderVehicleChips();
    renderTimelineGantt();
    drawCanvas();
    drawConvergenceChart();

    if (autoRun) runLiveGA();
  }

  // --- Update Readout Strip (Strictly 4 Clean Numbers) ---
  function updateReadout(isComplete = false) {
    const inst = state.instance;
    if (!inst || state.gaBestCost === Infinity) return;

    const vrpmv = state.gaBestCost;
    const truckOnly = state.gaBestTruckOnlyCost;
    const savedPct = truckOnly > 0 ? ((truckOnly - vrpmv) / truckOnly) * 100 : 0;
    const elapsedSec = (state.gaElapsedMs / 1000).toFixed(2);
    const totalSorties = state.gaBestRoutes.reduce((a, r) => a + (r.light ? r.light.length : 0), 0);

    if (inst.benchmark) {
      const target = inst.benchmark.cost;
      const gapPct = ((vrpmv - target) / target) * 100;
      const sign = gapPct >= 0.05 ? '+' : (gapPct <= -0.05 ? '' : '+');
      const gapStr = Math.abs(gapPct) < 0.05 ? '0.0' : gapPct.toFixed(1);

      scoreGABest.textContent = vrpmv.toFixed(1);
      scoreOptimal.textContent = target.toFixed(1);
      scoreGapPct.textContent = `${sign}${gapStr}%`;
      scoreGapPct.className = `m-val ${gapPct <= 1.0 ? 'm-ok' : (gapPct <= 10.0 ? '' : 'm-accent')}`;
      scoreSmallSavings.textContent = `-${Math.round(savedPct)}%`;
    } else {
      scoreLargeVRPMV.textContent = vrpmv.toFixed(1);
      scoreLargeTruck.textContent = truckOnly.toFixed(1);
      scoreLargeSavings.textContent = `-${Math.round(savedPct)}%`;
      scoreLargeFleet.textContent = `${state.gaBestRoutes.length}T · ${totalSorties}D`;
    }

    readoutStatus.textContent = isComplete
      ? `GEN ${state.gaGeneration} · ${elapsedSec}S`
      : `GEN ${state.gaGeneration} / ${state.gaMaxGen} · ${elapsedSec}S`;
  }

  // --- Inline Minimal Vehicle Chips (only shown for multi-truck fleets) ---
  function renderVehicleChips() {
    vehicleFilterBar.innerHTML = '';
    if (!state.gaBestRoutes || state.gaBestRoutes.length <= 1) return;

    state.gaBestRoutes.forEach(r => {
      const vid = r.vehicleId;
      const color = TRUCK_INKS[(vid - 1) % TRUCK_INKS.length];
      const chip = document.createElement('button');
      chip.className = `veh-chip ${state.activeVehicles.has(vid) ? '' : 'off'}`;
      chip.innerHTML = `<span class="veh-dot" style="background:${color}"></span>T${vid}`;
      chip.addEventListener('click', () => {
        if (state.activeVehicles.has(vid)) state.activeVehicles.delete(vid);
        else state.activeVehicles.add(vid);
        renderVehicleChips();
        drawCanvas();
      });
      vehicleFilterBar.appendChild(chip);
    });
  }

  // --- Canvas Sizing & Coordinate Projection ---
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
    const padX = 40;
    const padTop = 44;
    const padBottom = 32;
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

  // --- Draw Swiss Technical Routes ---
  function drawRoutesInRegion(routes, nodes, box, region, options = {}) {
    const { isGhost = false, filterActive = false } = options;
    const nNodes = Object.keys(nodes).length;
    const showLabels = nNodes <= 45;
    const multiTruck = (routes || []).length > 1;

    ctx.save();
    ctx.beginPath();
    ctx.rect(region.x, region.y, region.w, region.h);
    ctx.clip();

    (routes || []).forEach((routeObj, rIdx) => {
      const vid = routeObj.vehicleId || routeObj.vehicle_id || (rIdx + 1);
      if (filterActive && !state.activeVehicles.has(vid)) return;

      const truckColor = isGhost
        ? '#d4d4d4'
        : (multiTruck ? TRUCK_INKS[(vid - 1) % TRUCK_INKS.length] : '#111111');

      // Heavy Truck Route (crisp solid ink)
      const heavyPath = [0, ...(routeObj.heavy || []), 0];
      ctx.save();
      ctx.strokeStyle = truckColor;
      ctx.lineWidth = isGhost ? 1.8 : 1.9;
      ctx.lineJoin = 'miter';
      if (isGhost) ctx.setLineDash([5, 5]);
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

      // Light Drone Sub-Routes (International Orange dashed)
      if (routeObj.light && routeObj.light.length > 0) {
        routeObj.light.forEach(l => {
          const lPath = [l.depart, ...(l.customers || []), l.rejoin];
          ctx.save();
          ctx.strokeStyle = isGhost ? 'rgba(234, 88, 12, 0.25)' : DRONE_ACCENT;
          ctx.lineWidth = isGhost ? 1.4 : 1.7;
          ctx.setLineDash([5, 4]);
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

          // Rendezvous rings (crisp orange outer ring)
          if (!isGhost) {
            [l.depart, l.rejoin].forEach(cid => {
              const node = cid === 0 ? nodes.deport : nodes[`customer_${cid}`];
              if (!node) return;
              const { px, py } = projectIntoRegion(node.coordinates.x, node.coordinates.y, box, region);
              ctx.save();
              ctx.strokeStyle = DRONE_ACCENT;
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.arc(px, py, showLabels ? 8.5 : 5.5, 0, Math.PI * 2);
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

    const droneCustSet = new Set();
    (routes || []).forEach(r => {
      (r.light || []).forEach(l => (l.customers || []).forEach(c => droneCustSet.add(c)));
    });

    // Draw Nodes (hollow crisp technical circles + solid black square depot)
    const rNode = showLabels ? 4.5 : 2.8;
    Object.entries(nodes).forEach(([key, n]) => {
      const isDepot = key === 'deport';
      const cid = isDepot ? 0 : parseInt(key.replace('customer_', ''), 10);
      const { px, py } = projectIntoRegion(n.coordinates.x, n.coordinates.y, box, region);

      if (isDepot) {
        ctx.save();
        ctx.fillStyle = '#111111';
        ctx.fillRect(px - 5.5, py - 5.5, 11, 11);
        ctx.fillStyle = '#111111';
        ctx.font = '700 9px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText('DEPOT (0)', px + 9, py + 3);
        ctx.restore();
      } else {
        ctx.save();
        const isDrone = droneCustSet.has(cid);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = isDrone ? DRONE_ACCENT : '#111111';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, rNode, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (showLabels) {
          ctx.fillStyle = isDrone ? '#9a3412' : '#525252';
          ctx.font = '500 9px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillText(cid, px + 7, py + 3);
        }
        ctx.restore();
      }
    });

    // Draw Synchronized Animated Markers (truck + docked/deployed drone)
    if (routes && routes.length > 0 && state.animProgress > 0 && options.schedules && options.globalMakespan > 0) {
      const simTime = state.animProgress * options.globalMakespan;
      options.schedules.forEach((sched, rIdx) => {
        const vid = sched.vehicleId || (rIdx + 1);
        if (filterActive && !state.activeVehicles.has(vid)) return;

        // Find if this vehicle's drone is currently airborne / awaiting docking
        let deployedFlight = null;
        for (let i = 0; i < sched.sorties.length; i++) {
          const fl = sched.sorties[i];
          if (simTime > fl.launchT && simTime < fl.dockT) {
            deployedFlight = fl;
            break;
          }
        }

        const posH = sampleSegmentsPosition(sched.truckSegments, simTime, nodes);
        if (posH) {
          const { px, py } = projectIntoRegion(posH.x, posH.y, box, region);
          const truckFill = multiTruck ? TRUCK_INKS[(vid - 1) % TRUCK_INKS.length] : '#111111';
          ctx.save();
          if (posH.kind === 'wait') {
            // Subtle sync-hold ring when truck is waiting at rendezvous for drone
            ctx.strokeStyle = DRONE_ACCENT;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.arc(px, py, 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.fillStyle = truckFill;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.fillRect(px - 5.5, py - 5.5, 11, 11);
          ctx.strokeRect(px - 5.5, py - 5.5, 11, 11);

          // If this vehicle carries a drone and it is currently docked onboard, show orange core inside truck
          if (sched.sorties.length > 0 && !deployedFlight) {
            ctx.fillStyle = DRONE_ACCENT;
            ctx.fillRect(px - 2.2, py - 2.2, 4.4, 4.4);
          }
          ctx.restore();
        }

        if (deployedFlight) {
          const posL = sampleSegmentsPosition(deployedFlight.segments, simTime, nodes);
          if (posL) {
            const { px, py } = projectIntoRegion(posL.x, posL.y, box, region);
            ctx.save();
            if (posL.kind === 'wait') {
              // Subtle hover ring when drone arrived early and waits at rendezvous for truck
              ctx.strokeStyle = DRONE_ACCENT;
              ctx.lineWidth = 1.2;
              ctx.setLineDash([2, 2]);
              ctx.beginPath();
              ctx.arc(px, py, 8.5, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
            }
            ctx.fillStyle = DRONE_ACCENT;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(px, py, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
      });
    }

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

    // Subtle 40px architectural grid
    ctx.save();
    ctx.strokeStyle = '#f5f5f5';
    ctx.lineWidth = 1;
    const grid = 40 * state.zoom;
    const ox = ((state.panX % grid) + grid) % grid;
    const oy = ((state.panY % grid) + grid) % grid;
    ctx.beginPath();
    for (let x = ox; x < w; x += grid) {
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, h);
    }
    for (let y = oy; y < h; y += grid) {
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(w, Math.round(y) + 0.5);
    }
    ctx.stroke();
    ctx.restore();

    const regions = getActiveRegions(w, h);
    const svcScale = state.animProgress > 0 ? getAnimServiceScale() : 1.0;

    if (regions.length === 2) {
      const [leftReg, rightReg] = regions;
      const gaScheds = state.animProgress > 0 ? computeSolutionMetrics(state.gaBestRoutes, svcScale).schedules : null;
      const benchScheds = state.animProgress > 0 ? computeSolutionMetrics(state.instance.benchmark.routes, svcScale).schedules : null;
      const globalMakespan = state.animProgress > 0
        ? Math.max(
            1e-6,
            ...(gaScheds || []).map(s => s.maxFinish),
            ...(benchScheds || []).map(s => s.maxFinish)
          )
        : 0;

      drawRoutesInRegion(state.gaBestRoutes, nodes, box, leftReg, {
        isGhost: false,
        filterActive: true,
        schedules: gaScheds,
        globalMakespan
      });
      drawRoutesInRegion(state.instance.benchmark.routes, nodes, box, rightReg, {
        isGhost: false,
        filterActive: false,
        schedules: benchScheds,
        globalMakespan
      });

      // Crisp 1px vertical split hairline
      ctx.save();
      ctx.strokeStyle = '#e5e5e5';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(w / 2) + 0.5, 0);
      ctx.lineTo(Math.round(w / 2) + 0.5, h);
      ctx.stroke();

      // Minimal Swiss corner captions
      ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = '#111111';
      ctx.fillText('LIVE GA', 14, 22);
      ctx.fillStyle = '#525252';
      ctx.fillText('OPTIMAL BENCHMARK', Math.round(w / 2) + 14, 22);
      ctx.restore();
    } else {
      const reg = regions[0];
      const gaScheds = state.animProgress > 0 ? computeSolutionMetrics(state.gaBestRoutes, svcScale).schedules : null;
      const globalMakespan = state.animProgress > 0
        ? Math.max(1e-6, ...(gaScheds || []).map(s => s.maxFinish))
        : 0;

      if (state.instance.benchmark && state.viewMode === 'overlay') {
        drawRoutesInRegion(state.instance.benchmark.routes, nodes, box, reg, { isGhost: true, filterActive: false });
      }
      drawRoutesInRegion(state.gaBestRoutes, nodes, box, reg, {
        isGhost: false,
        filterActive: true,
        schedules: gaScheds,
        globalMakespan
      });

      ctx.save();
      ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = '#111111';
      const label = state.instance.benchmark
        ? `${state.instance.name} — OVERLAY (LIVE GA VS OPTIMAL)`
        : `${state.instance.name} — LIVE TRUCK + DRONE GA`;
      ctx.fillText(label, 14, 22);
      ctx.restore();
    }
  }

  // --- Razor-Thin Swiss Convergence Chart ---
  function drawConvergenceChart() {
    const rect = convCanvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    convCtx.clearRect(0, 0, w, h);

    if (!state.instance) return;
    const padL = 52;
    const padR = 16;
    const padT = 16;
    const padB = 24;
    const plotW = Math.max(40, w - padL - padR);
    const plotH = Math.max(40, h - padT - padB);

    const hist = state.gaHistory;
    const benchCost = state.instance.benchmark ? state.instance.benchmark.cost : null;
    const maxGen = Math.max(state.gaMaxGen, hist.length, 10);

    if (hist.length === 0) {
      convCtx.save();
      convCtx.fillStyle = '#a3a3a3';
      convCtx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
      convCtx.textAlign = 'center';
      convCtx.fillText('AWAITING EVOLUTION...', w / 2, h / 2 + 4);
      convCtx.restore();
      return;
    }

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
    const yMin = Math.max(0, minVal - span * 0.14);
    const yMax = maxVal + span * 0.1;

    const toX = (gen) => padL + ((gen - 1) / Math.max(1, maxGen - 1)) * plotW;
    const toY = (val) => padT + plotH - ((val - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;

    // Crisp hairline grid + axis ticks
    convCtx.save();
    convCtx.strokeStyle = '#f0f0f0';
    convCtx.lineWidth = 1;
    convCtx.fillStyle = '#737373';
    convCtx.font = '500 9.5px "JetBrains Mono", ui-monospace, monospace';
    convCtx.textAlign = 'right';
    const ySteps = 3;
    for (let i = 0; i <= ySteps; i++) {
      const val = yMin + (i / ySteps) * (yMax - yMin);
      const y = Math.round(toY(val)) + 0.5;
      convCtx.beginPath();
      convCtx.moveTo(padL, y);
      convCtx.lineTo(padL + plotW, y);
      convCtx.stroke();
      convCtx.fillText(val.toFixed(val < 100 ? 1 : 0), padL - 7, y + 3);
    }

    convCtx.textAlign = 'center';
    const xTicks = [1, Math.round(maxGen * 0.25), Math.round(maxGen * 0.5), Math.round(maxGen * 0.75), maxGen];
    xTicks.forEach(g => {
      const x = toX(g);
      convCtx.fillText(`${g}`, x, h - 7);
    });
    convCtx.restore();

    // Pure-Truck dashed reference curve
    convCtx.save();
    convCtx.strokeStyle = '#a3a3a3';
    convCtx.lineWidth = 1.2;
    convCtx.setLineDash([3, 3]);
    convCtx.beginPath();
    hist.forEach((pt, idx) => {
      const x = toX(pt.gen);
      const y = toY(pt.truckOnly);
      if (idx === 0) convCtx.moveTo(x, y);
      else convCtx.lineTo(x, y);
    });
    convCtx.stroke();
    convCtx.restore();

    // Optimal Benchmark dashed International Orange line (Small Mode)
    if (benchCost !== null) {
      const by = Math.round(toY(benchCost)) + 0.5;
      convCtx.save();
      convCtx.strokeStyle = DRONE_ACCENT;
      convCtx.lineWidth = 1.4;
      convCtx.setLineDash([5, 4]);
      convCtx.beginPath();
      convCtx.moveTo(padL, by);
      convCtx.lineTo(padL + plotW, by);
      convCtx.stroke();

      convCtx.setLineDash([]);
      convCtx.font = '700 9.5px "JetBrains Mono", ui-monospace, monospace';
      convCtx.fillStyle = DRONE_ACCENT;
      convCtx.textAlign = 'right';
      convCtx.fillText(`OPTIMAL ${benchCost.toFixed(1)}`, padL + plotW - 4, Math.max(padT + 10, by - 5));
      convCtx.restore();
    }

    // Live GA Curve (Stark Black)
    convCtx.save();
    convCtx.strokeStyle = '#111111';
    convCtx.lineWidth = 1.9;
    convCtx.beginPath();
    hist.forEach((pt, idx) => {
      const x = toX(pt.gen);
      const y = toY(pt.vrpmv);
      if (idx === 0) convCtx.moveTo(x, y);
      else convCtx.lineTo(x, y);
    });
    convCtx.stroke();

    const lastPt = hist[hist.length - 1];
    convCtx.fillStyle = '#111111';
    convCtx.fillRect(toX(lastPt.gen) - 2.5, toY(lastPt.vrpmv) - 2.5, 5, 5);
    convCtx.restore();
  }

  // --- Animation Loop ---
  function startAnimation() {
    state.isAnimating = true;
    playBtn.textContent = 'PAUSE';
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
    playBtn.textContent = 'PLAY';
    if (state.animRafId) cancelAnimationFrame(state.animRafId);
  }

  function resetAnimation() {
    pauseAnimation();
    state.animProgress = 0.0;
    timeSlider.value = 0;
    timeLabel.textContent = '0%';
    drawCanvas();
  }

  // --- Optional Collapsed Gantt Schedule ---
  function renderTimelineGantt() {
    timelineContainer.innerHTML = '';
    if (!state.gaBestRoutes || state.gaBestRoutes.length === 0) {
      timelineContainer.innerHTML = '<div style="font-family:var(--font-mono);font-size:0.7rem;color:#737373;">RUN GA TO GENERATE SCHEDULE</div>';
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
        const widthPct = Math.min(100 - leftPct, Math.max(3.5, (s.duration / maxMakespan) * 100));
        let waitHtml = '';
        if (s.syncWait > 0.5) {
          const wLeft = Math.min(97, (s.rejoinTruckTime / maxMakespan) * 100);
          const wWidth = Math.min(100 - wLeft, Math.max(2.5, (s.syncWait / maxMakespan) * 100));
          waitHtml = `
            <div class="bar-segment bar-sync-wait" style="left:${wLeft.toFixed(1)}%;width:${wWidth.toFixed(1)}%" title="Sync Wait: ${s.syncWait.toFixed(1)}">
              ${wWidth >= 8 ? `W ${s.syncWait.toFixed(0)}` : ''}
            </div>
          `;
        }
        return `
          <div class="bar-segment bar-light" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%" title="Drone: ${s.depart}→[${s.customers.join(',')}]→${s.rejoin}">
            ${widthPct >= 11 ? `D(${s.customers.join(',')})` : 'D'}
          </div>
          ${waitHtml}
        `;
      }).join('');

      track.innerHTML = `
        <div class="track-label">TRUCK ${sched.vehicleId}</div>
        <div class="track-bars">
          <div class="bar-segment bar-heavy" style="left:0%;width:${heavyPct.toFixed(1)}%">
            TRUCK (${sched.heavyDist.toFixed(0)})
          </div>
          ${sortieHtml}
        </div>
      `;
      timelineContainer.appendChild(track);
    });
  }

  // --- Live Two-Stage GA Engine ---
  function runLiveGA() {
    if (!state.instance) return;
    stopLiveGA();

    state.gaRunning = true;
    const runToken = ++state.gaRunToken;
    runLiveGABtn.disabled = true;
    runLiveGABtn.textContent = 'RUNNING...';
    stopGABtn.style.display = 'inline-block';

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
      if (apply2Opt) subroutes = subroutes.map(twoOptSubroute);

      let vrpmvCost = 0;
      let truckOnlyCost = 0;
      const routes = [];
      for (let i = 0; i < subroutes.length; i++) {
        const res = optimizeDroneSortiesDP(subroutes[i], inst, dm);
        vrpmvCost += res.cost;
        truckOnlyCost += res.truckOnlyCost;
        routes.push({ vehicleId: i + 1, heavy: res.heavy, light: res.light });
      }
      return { cost: vrpmvCost, truckOnlyCost, routes, ind: apply2Opt ? subroutes.flat() : ind };
    }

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
          const a = Math.min(i, j), b = Math.max(i, j);
          const slice = cand.slice(a, b + 1).reverse();
          cand.splice(a, slice.length, ...slice);
        } else {
          const [node] = cand.splice(i, 1);
          cand.splice(j, 0, node);
        }
        const ev = evaluateIndividual(cand, false);
        if (ev.cost < cur.cost - 1e-5) cur = ev;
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
            while (present.has(val)) val = p[pos.get(val)];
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

      const evaluated = pop.map((ind, idx) => {
        const do2Opt = use2Opt && (!isLarge || idx < Math.max(8, Math.floor(popSize * 0.25)));
        return evaluateIndividual(ind, do2Opt);
      });
      evaluated.sort((a, b) => a.cost - b.cost);
      if (use2Opt) evaluated[0] = polishEliteVRPMV(evaluated[0]);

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

      updateReadout(state.gaGeneration >= maxGen);
      drawConvergenceChart();
      if (improved || state.gaGeneration === 1) {
        renderVehicleChips();
        drawCanvas();
      }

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
        runLiveGABtn.textContent = 'RUN GA';
        stopGABtn.style.display = 'none';
        updateReadout(true);
        renderTimelineGantt();
        renderVehicleChips();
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
    updateReadout(true);
    renderTimelineGantt();
  });

  toggleParamsBtn.addEventListener('click', () => {
    const open = paramsDrawer.style.display !== 'none';
    paramsDrawer.style.display = open ? 'none' : 'block';
    toggleParamsBtn.setAttribute('aria-expanded', String(!open));
    toggleParamsBtn.textContent = open ? 'PARAMS ▾' : 'PARAMS ▴';
  });

  toggleScheduleBtn.addEventListener('click', () => {
    const open = scheduleBody.style.display !== 'none';
    scheduleBody.style.display = open ? 'none' : 'block';
    toggleScheduleBtn.setAttribute('aria-expanded', String(!open));
    scheduleArrow.textContent = open ? '▾' : '▴';
    if (!open) renderTimelineGantt();
  });

  viewSplitBtn.addEventListener('click', () => {
    state.viewMode = 'split';
    viewSplitBtn.classList.add('active');
    viewOverlayBtn.classList.remove('active');
    ghostLegendItem.style.display = 'none';
    drawCanvas();
  });

  viewOverlayBtn.addEventListener('click', () => {
    state.viewMode = 'overlay';
    viewOverlayBtn.classList.add('active');
    viewSplitBtn.classList.remove('active');
    ghostLegendItem.style.display = 'inline-flex';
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
        const cid = isDepot ? 'DEPOT (0)' : `C${found.key.replace('customer_', '')}`;
        nodeTooltip.innerHTML = `<strong>${cid}</strong> (${found.node.coordinates.x}, ${found.node.coordinates.y})<br>DEMAND ${found.node.demand} · SVC ${found.node.service_time}`;
        nodeTooltip.style.display = 'block';

        const frameRect = canvas.parentElement.getBoundingClientRect();
        const tipW = nodeTooltip.offsetWidth || 150;
        const tipH = nodeTooltip.offsetHeight || 44;
        const rawLeft = canvas.offsetLeft + found.px + 12;
        const rawTop = canvas.offsetTop + found.py - 10;
        nodeTooltip.style.left = `${Math.min(Math.max(8, rawLeft), Math.max(8, frameRect.width - tipW - 8))}px`;
        nodeTooltip.style.top = `${Math.min(Math.max(8, rawTop), Math.max(8, frameRect.height - tipH - 44))}px`;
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

  // Initial Load
  window.addEventListener('DOMContentLoaded', () => {
    resizeAllCanvases();
    setTrack('small', true);
  });
})();
