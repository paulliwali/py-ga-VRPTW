// VRPMV Interactive Visualizer & Live Solver
// Built for pauldeng.me / py-ga-VRPMV

(function () {
  'use strict';

  // --- Theme Colors ---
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
    currentInstanceKey: 'A-n32-k5',
    instance: null,
    distMatrix: null,
    currentMode: 'solutions', // 'solutions' | 'liveGA'
    currentStage: 'stage2',   // 'stage1' (VRPTW) | 'stage2' (VRPMV)
    routes: [],               // Active display routes
    activeVehicles: new Set(),
    isAnimating: false,
    animProgress: 0.0,        // 0.0 to 1.0
    animSpeed: 2,
    rafId: null,
    hoveredNode: null,
    // Live GA state
    gaRunning: false,
    gaRafId: null,
    gaRunToken: 0,
    gaPopulation: [],
    gaGeneration: 0,
    gaMaxGen: 100,
    gaBestInd: null,
    gaBestCost: Infinity,
    gaBestRoutes: null,
    gaUsed2Opt: true,
    // Pan & Zoom
    zoom: 1.0,
    panX: 0,
    panY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    showBenchmarkGhost: true
  };

  // --- DOM Elements ---
  const instanceSelect = document.getElementById('instanceSelect');
  const tabSolutions = document.getElementById('tabSolutions');
  const tabLiveGA = document.getElementById('tabLiveGA');
  const panelSolutions = document.getElementById('panelSolutions');
  const panelLiveGA = document.getElementById('panelLiveGA');
  const stage1Btn = document.getElementById('stage1Btn');
  const stage2Btn = document.getElementById('stage2Btn');
  const canvas = document.getElementById('routeCanvas');
  const ctx = canvas.getContext('2d');
  const nodeTooltip = document.getElementById('nodeTooltip');
  const canvasTitleText = document.getElementById('canvasTitleText');
  const metricCost = document.getElementById('metricCost');
  const metricVehicles = document.getElementById('metricVehicles');
  const metricDrones = document.getElementById('metricDrones');
  const metricSyncWait = document.getElementById('metricSyncWait');
  const metricSavings = document.getElementById('metricSavings');
  const savingsBox = document.getElementById('savingsBox');
  const savingsLabel = document.getElementById('savingsLabel');
  const vehicleList = document.getElementById('vehicleList');
  const selectAllVehiclesBtn = document.getElementById('selectAllVehiclesBtn');
  const timelineContainer = document.getElementById('timelineContainer');
  const playBtn = document.getElementById('playBtn');
  const resetAnimBtn = document.getElementById('resetAnimBtn');
  const timeSlider = document.getElementById('timeSlider');
  const timeLabel = document.getElementById('timeLabel');
  const maxTimeLabel = document.getElementById('maxTimeLabel');
  const animSpeedSelect = document.getElementById('animSpeedSelect');
  const runLiveGABtn = document.getElementById('runLiveGABtn');
  const RUN_GA_BTN_HTML = runLiveGABtn.innerHTML;
  const gaProgressText = document.getElementById('gaProgressText');
  const curGenVal = document.getElementById('curGenVal');
  const totGenVal = document.getElementById('totGenVal');
  const curBestVal = document.getElementById('curBestVal');
  const curTargetVal = document.getElementById('curTargetVal');
  const curGapVal = document.getElementById('curGapVal');
  const benchmarkTargetVal = document.getElementById('benchmarkTargetVal');
  const gaComparisonBox = document.getElementById('gaComparisonBox');
  const gapBadge = document.getElementById('gapBadge');
  const metricGapVal = document.getElementById('metricGapVal');
  const metricGapDelta = document.getElementById('metricGapDelta');
  const gapBarFill = document.getElementById('gapBarFill');
  const barTargetVal = document.getElementById('barTargetVal');
  const barCurrentVal = document.getElementById('barCurrentVal');
  const openCompareBtn = document.getElementById('openCompareBtn');
  const compareModal = document.getElementById('compareModal');
  const closeCompareBtn = document.getElementById('closeCompareBtn');
  const compareModalInstanceName = document.getElementById('compareModalInstanceName');
  const compareTableBody = document.getElementById('compareTableBody');
  const compareAnalysisBox = document.getElementById('compareAnalysisBox');
  const toggleGhostCheckbox = document.getElementById('toggleGhostCheckbox');
  const ghostOverlayLabel = document.getElementById('ghostOverlayLabel');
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
      t += (nodes[`customer_${cid}`]?.service_time || 0);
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
        lt += d + (nodes[`customer_${cid}`]?.service_time || 0);
        prev = cid;
      });
      const rejoinLeg = dm[prev][l.rejoin];
      sDist += rejoinLeg;
      lt += rejoinLeg;
      lightDist += sDist;

      const truckArr = heavyArrival[l.rejoin] ?? lt;
      const truckDep = heavyDeparture[l.rejoin] ?? lt;
      const diffArr = lt - truckArr;
      const diffDep = lt - truckDep;
      const syncWait = (lt >= truckArr && lt <= truckDep)
        ? 0
        : Math.min(Math.abs(diffArr), Math.abs(diffDep));

      sorties.push({
        depart: l.depart,
        rejoin: l.rejoin,
        customers: l.customers || [],
        departTime,
        finishTime: lt,
        duration: Math.max(0, lt - departTime),
        rejoinTruckTime: truckArr,
        syncWait,
        dist: sDist
      });
    });

    const maxFinish = Math.max(
      heavyFinishTime,
      ...sorties.map(s => s.finishTime)
    );

    return {
      vehicleId: routeObj.vehicleId,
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
    let totalSyncWait = 0;
    const schedules = routes.map(r => {
      const sched = computeRouteSchedule(r);
      totalHeavyDist += sched.heavyDist;
      totalLightDist += sched.lightDist;
      totalSorties += sched.sorties.length;
      sched.sorties.forEach(s => { totalSyncWait += s.syncWait; });
      return sched;
    });
    return {
      totalHeavyDist,
      totalLightDist,
      totalCombinedDist: totalHeavyDist + totalLightDist,
      totalSorties,
      avgSyncWait: totalSorties > 0 ? totalSyncWait / totalSorties : 0,
      schedules
    };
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
  }

  // --- Benchmark Comparison Helpers ---
  function getBenchmarkCost() {
    if (!state.instance || !state.instance.solutions) return null;
    if (state.instance.solutions.vrptw) return state.instance.solutions.vrptw.cost;
    if (state.instance.solutions.vrpmv) return state.instance.solutions.vrpmv.cost;
    return null;
  }

  function getBenchmarkSolution() {
    if (!state.instance || !state.instance.solutions) return null;
    return state.instance.solutions.vrptw || state.instance.solutions.vrpmv || null;
  }

  function updateOptimalityGap(currentCost) {
    const target = getBenchmarkCost();
    if (!target || !currentCost || currentCost === Infinity) {
      gaComparisonBox.style.display = 'none';
      return;
    }

    gaComparisonBox.style.display = 'block';
    savingsBox.style.display = 'none';

    const delta = currentCost - target;
    const gapPct = (delta / target) * 100;
    const sign = delta > 0 ? '+' : '';

    metricGapVal.textContent = `${sign}${gapPct.toFixed(1)}%`;
    metricGapDelta.textContent = `(${sign}${delta.toFixed(1)} vs ${target.toFixed(1)})`;
    barTargetVal.textContent = target.toFixed(1);
    barCurrentVal.textContent = currentCost.toFixed(1);

    const qualityRatio = Math.min(100, Math.max(10, (target / currentCost) * 100));
    gapBarFill.style.width = `${qualityRatio}%`;

    if (gapPct <= 0.5) {
      gapBadge.className = 'gap-badge optimal';
      gapBadge.textContent = '★ Optimal BKS';
      metricGapVal.style.color = 'var(--accent-emerald)';
      gapBarFill.style.background = 'var(--accent-emerald)';
    } else if (gapPct <= 10.0) {
      gapBadge.className = 'gap-badge good';
      gapBadge.textContent = 'Competitive';
      metricGapVal.style.color = 'var(--accent-cyan)';
      gapBarFill.style.background = 'var(--accent-cyan)';
    } else if (gapPct <= 25.0) {
      gapBadge.className = 'gap-badge moderate';
      gapBadge.textContent = 'Moderate Gap';
      metricGapVal.style.color = 'var(--accent-amber)';
      gapBarFill.style.background = 'var(--accent-amber)';
    } else {
      gapBadge.className = 'gap-badge poor';
      gapBadge.textContent = 'Sub-optimal';
      metricGapVal.style.color = '#fb7185';
      gapBarFill.style.background = '#fb7185';
    }
  }

  // --- Initialization ---
  function loadInstance(key) {
    if (!window.VRPMV_DATA || !window.VRPMV_DATA[key]) return;
    stopLiveGA();

    state.currentInstanceKey = key;
    state.instance = window.VRPMV_DATA[key];
    state.distMatrix = computeDistanceMatrix(state.instance.nodes);

    // Reset pan & zoom
    state.zoom = 1.0;
    state.panX = 0;
    state.panY = 0;

    // Reset GA best for new instance
    state.gaBestCost = Infinity;
    state.gaBestInd = null;
    state.gaBestRoutes = null;
    state.gaGeneration = 0;
    curGenVal.textContent = '0';
    curBestVal.textContent = '0.0';
    gaProgressText.style.display = 'none';

    const target = getBenchmarkCost();
    benchmarkTargetVal.textContent = target ? target.toFixed(1) : 'N/A';
    curTargetVal.textContent = target ? target.toFixed(1) : '-';
    curGapVal.textContent = '-';

    applySolutionMode();
  }

  function applySolutionMode() {
    const inst = state.instance;
    if (!inst) return;

    if (state.currentMode === 'solutions') {
      ghostOverlayLabel.style.display = 'none';
      gaComparisonBox.style.display = 'none';
      const solType = state.currentStage === 'stage1' ? 'vrptw' : 'vrpmv';
      const sol = inst.solutions[solType];

      if (sol) {
        canvasTitleText.textContent = sol.name;
        if (solType === 'vrptw') {
          state.routes = sol.routes.map((r, i) => ({
            vehicleId: i + 1,
            heavy: r,
            light: []
          }));
          metricCost.textContent = sol.cost.toFixed(1);
          metricVehicles.textContent = `${sol.routes.length}`;
          metricDrones.textContent = '0 (Trucks Only)';
          metricSyncWait.textContent = '0.0';
          savingsBox.style.display = 'none';
        } else {
          state.routes = sol.routes.map(r => ({
            vehicleId: r.vehicle_id,
            heavy: r.heavy,
            light: r.light || []
          }));
          const metrics = computeSolutionMetrics(state.routes);
          metricCost.textContent = sol.cost.toFixed(1);
          metricVehicles.textContent = `${sol.routes.length}`;
          metricDrones.textContent = `${metrics.totalSorties} sorties`;
          metricSyncWait.textContent = metrics.totalSorties > 0
            ? `${metrics.avgSyncWait.toFixed(1)} avg`
            : '0.0';

          // Compare Stage 2 vs Stage 1 accurately
          if (inst.solutions.vrptw) {
            savingsBox.style.display = 'block';
            const c1 = inst.solutions.vrptw.cost;
            const c2 = sol.cost;
            const truckSaved = c1 - metrics.totalHeavyDist;
            const truckSavedPct = (truckSaved / c1) * 100;
            if (c2 < c1) {
              savingsLabel.textContent = 'Efficiency Gain (Truck + Drone vs Pure Truck)';
              metricSavings.style.color = 'var(--accent-emerald)';
              metricSavings.textContent = `-${(c1 - c2).toFixed(1)} (${((c1 - c2) / c1 * 100).toFixed(1)}% saved)`;
            } else {
              savingsLabel.textContent = 'Truck Distance Saved vs Combined Dist (1:1 Cost)';
              metricSavings.style.color = 'var(--accent-cyan)';
              metricSavings.textContent = `-${truckSaved.toFixed(1)} truck (-${truckSavedPct.toFixed(1)}%) | +${(c2 - c1).toFixed(1)} total`;
            }
          } else {
            savingsBox.style.display = 'none';
          }
        }
      } else {
        // Fallback if no precomputed solution
        state.routes = [];
        metricCost.textContent = '-';
        metricVehicles.textContent = '-';
        metricDrones.textContent = '-';
        metricSyncWait.textContent = '-';
        savingsBox.style.display = 'none';
        canvasTitleText.textContent = `${inst.name} — Run Live GA`;
      }
    } else {
      // Live GA mode
      ghostOverlayLabel.style.display = 'flex';
      savingsBox.style.display = 'none';
      canvasTitleText.textContent = `${inst.name} — Live In-Browser GA`;

      if (state.gaBestRoutes && state.gaBestCost !== Infinity) {
        state.routes = state.gaBestRoutes;
        metricCost.textContent = state.gaBestCost.toFixed(1);
        metricVehicles.textContent = `${state.routes.length}`;
        metricDrones.textContent = '0 (Stage 1 Truck GA)';
        metricSyncWait.textContent = '0.0';
        updateOptimalityGap(state.gaBestCost);
      } else {
        state.routes = [];
        metricCost.textContent = '-';
        metricVehicles.textContent = '-';
        metricDrones.textContent = '0 (Stage 1 Truck GA)';
        metricSyncWait.textContent = '0.0';
        gaComparisonBox.style.display = 'none';
      }
    }

    // Populate active vehicles
    state.activeVehicles = new Set(state.routes.map(r => r.vehicleId));
    renderVehicleCheckboxes();
    renderTimelineGantt();
    resetAnimation();
    drawCanvas();
  }

  // --- Vehicle Filters ---
  function renderVehicleCheckboxes() {
    vehicleList.innerHTML = '';
    state.routes.forEach(r => {
      const color = VEHICLE_COLORS[(r.vehicleId - 1) % VEHICLE_COLORS.length];
      const item = document.createElement('label');
      item.className = 'vehicle-item';
      const hasDrone = r.light && r.light.length > 0;
      item.innerHTML = `
        <div class="vehicle-tag">
          <span class="color-dot" style="background: ${color}"></span>
          <span>Vehicle ${r.vehicleId} ${hasDrone ? '(+ 🚁 Drone)' : ''}</span>
        </div>
        <input type="checkbox" data-vid="${r.vehicleId}" ${state.activeVehicles.has(r.vehicleId) ? 'checked' : ''}>
      `;
      item.querySelector('input').addEventListener('change', (e) => {
        if (e.target.checked) {
          state.activeVehicles.add(r.vehicleId);
        } else {
          state.activeVehicles.delete(r.vehicleId);
        }
        drawCanvas();
      });
      vehicleList.appendChild(item);
    });
  }

  // --- Canvas Rendering & Projections ---
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    drawCanvas();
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

  function projectCoord(x, y, box, w, h) {
    const pad = 50;
    const scale = Math.min((w - pad * 2) / box.width, (h - pad * 2) / box.height) * state.zoom;
    const centerX = pad + (w - pad * 2) / 2 + state.panX;
    const centerY = pad + (h - pad * 2) / 2 + state.panY;
    const origCenterX = box.minX + box.width / 2;
    const origCenterY = box.minY + box.height / 2;
    return {
      px: centerX + (x - origCenterX) * scale,
      py: centerY - (y - origCenterY) * scale // flip Y so positive is up
    };
  }

  function drawCanvas() {
    const w = canvas.getBoundingClientRect().width;
    const h = canvas.getBoundingClientRect().height;
    ctx.clearRect(0, 0, w, h);

    if (!state.instance) return;
    const nodes = state.instance.nodes;
    const box = getBoundingBox(nodes);

    // Draw background grid dots
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    const gridSize = 40 * state.zoom;
    for (let x = (state.panX % gridSize); x < w; x += gridSize) {
      for (let y = (state.panY % gridSize); y < h; y += gridSize) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
    ctx.restore();

    // 0. Draw Benchmark Ghost Routes (dashed reference)
    if (state.showBenchmarkGhost && state.currentMode === 'liveGA') {
      const bks = getBenchmarkSolution();
      if (bks && bks.routes) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.lineJoin = 'round';
        bks.routes.forEach(r => {
          const heavy = Array.isArray(r) ? r : (r.heavy || []);
          const path = [0, ...heavy, 0];
          ctx.beginPath();
          path.forEach((cid, idx) => {
            const node = cid === 0 ? nodes.deport : nodes[`customer_${cid}`];
            if (!node) return;
            const { px, py } = projectCoord(node.coordinates.x, node.coordinates.y, box, w, h);
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
        });
        ctx.restore();
      }
    }

    // 1. Draw Routes
    state.routes.forEach(routeObj => {
      if (!state.activeVehicles.has(routeObj.vehicleId)) return;
      const color = VEHICLE_COLORS[(routeObj.vehicleId - 1) % VEHICLE_COLORS.length];

      // Draw Heavy Truck Route (Solid)
      const heavyPath = [0, ...routeObj.heavy, 0];
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      heavyPath.forEach((cid, idx) => {
        const node = cid === 0 ? nodes.deport : nodes[`customer_${cid}`];
        const { px, py } = projectCoord(node.coordinates.x, node.coordinates.y, box, w, h);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Flow pulse on heavy line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 12]);
      ctx.lineDashOffset = -(Date.now() / 60) % 18;
      ctx.stroke();
      ctx.restore();

      // Draw Light Drone Sub-Routes (Dashed Green)
      if (routeObj.light) {
        routeObj.light.forEach(l => {
          const lPath = [l.depart, ...l.customers, l.rejoin];
          ctx.save();
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 5]);
          ctx.shadowColor = 'rgba(16, 185, 129, 0.8)';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          lPath.forEach((cid, idx) => {
            const node = cid === 0 ? nodes.deport : nodes[`customer_${cid}`];
            const { px, py } = projectCoord(node.coordinates.x, node.coordinates.y, box, w, h);
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
          ctx.restore();

          // Highlight Launch Point (🛫) & Reunion Point (🛬)
          [l.depart, l.rejoin].forEach(cid => {
            const node = cid === 0 ? nodes.deport : nodes[`customer_${cid}`];
            const { px, py } = projectCoord(node.coordinates.x, node.coordinates.y, box, w, h);
            ctx.save();
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(px, py, 11, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          });
        });
      }
    });

    // 2. Draw Customer Nodes
    Object.entries(nodes).forEach(([key, n]) => {
      const isDepot = key === 'deport';
      const cid = isDepot ? 0 : parseInt(key.replace('customer_', ''));
      const { px, py } = projectCoord(n.coordinates.x, n.coordinates.y, box, w, h);

      if (isDepot) {
        // Depot (Gold Diamond)
        ctx.save();
        ctx.fillStyle = '#facc15';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(px, py - 9);
        ctx.lineTo(px + 9, py);
        ctx.lineTo(px, py + 9);
        ctx.lineTo(px - 9, py);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px -apple-system, sans-serif';
        ctx.fillText('DEPOT', px + 12, py + 4);
        ctx.restore();
      } else {
        // Customer Node
        ctx.save();
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;

        // Check if served by drone
        let isDroneCust = false;
        state.routes.forEach(r => {
          if (r.light) {
            r.light.forEach(l => {
              if (l.customers.includes(cid)) isDroneCust = true;
            });
          }
        });

        if (isDroneCust) {
          ctx.fillStyle = '#064e3b';
          ctx.strokeStyle = '#34d399';
        }

        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '9px ui-monospace, sans-serif';
        ctx.fillText(cid, px + 8, py + 3);
        ctx.restore();
      }
    });

    // 3. Draw Animated Vehicles
    if (state.routes.length > 0) {
      renderAnimatedVehicles(box, w, h);
    }
  }

  function renderAnimatedVehicles(box, w, h) {
    const nodes = state.instance.nodes;
    const progress = state.animProgress; // 0.0 to 1.0

    state.routes.forEach(r => {
      if (!state.activeVehicles.has(r.vehicleId)) return;
      const heavyPath = [0, ...r.heavy, 0];
      const posH = interpolatePathPosition(heavyPath, progress, nodes);
      if (posH) {
        const { px, py } = projectCoord(posH.x, posH.y, box, w, h);
        ctx.save();
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '12px sans-serif';
        ctx.fillText('🚚', px - 8, py - 10);
        ctx.restore();
      }

      if (r.light) {
        r.light.forEach(l => {
          const lPath = [l.depart, ...l.customers, l.rejoin];
          const posL = interpolatePathPosition(lPath, progress, nodes);
          if (posL) {
            const { px, py } = projectCoord(posL.x, posL.y, box, w, h);
            ctx.save();
            ctx.fillStyle = '#10b981';
            ctx.shadowColor = '#10b981';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '12px sans-serif';
            ctx.fillText('🚁', px - 8, py - 10);
            ctx.restore();
          }
        });
      }
    });
  }

  function interpolatePathPosition(nodeIds, t, nodes) {
    if (nodeIds.length < 2) return null;
    const totalLegs = nodeIds.length - 1;
    const currT = t * totalLegs;
    const legIdx = Math.min(Math.floor(currT), totalLegs - 1);
    const legRatio = currT - legIdx;

    const fromKey = nodeIds[legIdx] === 0 ? 'deport' : `customer_${nodeIds[legIdx]}`;
    const toKey = nodeIds[legIdx + 1] === 0 ? 'deport' : `customer_${nodeIds[legIdx + 1]}`;
    const n1 = nodes[fromKey].coordinates;
    const n2 = nodes[toKey].coordinates;

    return {
      x: n1.x + (n2.x - n1.x) * legRatio,
      y: n1.y + (n2.y - n1.y) * legRatio
    };
  }

  // --- Animation Loop ---
  function startAnimation() {
    state.isAnimating = true;
    playBtn.innerHTML = '<svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> Pause';
    let lastTime = performance.now();

    function loop(now) {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      if (state.isAnimating) {
        state.animProgress += (dt * 0.1 * state.animSpeed);
        if (state.animProgress > 1.0) state.animProgress = 0.0;
        timeSlider.value = Math.floor(state.animProgress * 100);
        timeLabel.textContent = `${(state.animProgress * 8.0).toFixed(1)}h`;
        drawCanvas();
        state.rafId = requestAnimationFrame(loop);
      }
    }
    state.rafId = requestAnimationFrame(loop);
  }

  function pauseAnimation() {
    state.isAnimating = false;
    playBtn.innerHTML = '<svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> Play';
    if (state.rafId) cancelAnimationFrame(state.rafId);
  }

  function resetAnimation() {
    pauseAnimation();
    state.animProgress = 0.0;
    timeSlider.value = 0;
    timeLabel.textContent = '0.0h';
    drawCanvas();
  }

  // --- Gantt Timeline View ---
  function renderTimelineGantt() {
    timelineContainer.innerHTML = '';
    if (!state.routes || state.routes.length === 0) {
      timelineContainer.innerHTML = '<div style="font-size: 0.78rem; color: var(--text-muted); padding: 0.4rem 0;">Run the solver or select a benchmark solution to view vehicle schedules.</div>';
      return;
    }

    const metrics = computeSolutionMetrics(state.routes);
    const maxMakespan = Math.max(1, ...metrics.schedules.map(s => s.maxFinish));

    metrics.schedules.forEach(sched => {
      const track = document.createElement('div');
      track.className = 'vehicle-track';

      const heavyPct = Math.min(100, Math.max(6, (sched.heavyFinishTime / maxMakespan) * 100));
      const sortieHtml = sched.sorties.map(s => {
        const leftPct = Math.min(96, (s.departTime / maxMakespan) * 100);
        const widthPct = Math.min(100 - leftPct, Math.max(4, (s.duration / maxMakespan) * 100));
        let waitHtml = '';
        if (s.syncWait > 0.5) {
          const waitStart = Math.min(s.finishTime, s.rejoinTruckTime);
          const wLeft = Math.min(97, (waitStart / maxMakespan) * 100);
          const wWidth = Math.min(100 - wLeft, Math.max(2.5, (s.syncWait / maxMakespan) * 100));
          waitHtml = `
            <div class="bar-segment bar-sync-wait" style="left: ${wLeft.toFixed(1)}%; width: ${wWidth.toFixed(1)}%" title="Sync Wait: ${s.syncWait.toFixed(1)} at Customer ${s.rejoin}">
              ${wWidth >= 8 ? `Wait ${s.syncWait.toFixed(0)}` : ''}
            </div>
          `;
        }
        return `
          <div class="bar-segment bar-light" style="left: ${leftPct.toFixed(1)}%; width: ${widthPct.toFixed(1)}%" title="Drone Sortie: ${s.depart} → [${s.customers.join(', ')}] → ${s.rejoin} (dist ${s.dist.toFixed(1)})">
            ${widthPct >= 14 ? `🚁 (${s.customers.join(', ')})` : '🚁'}
          </div>
          ${waitHtml}
        `;
      }).join('');

      track.innerHTML = `
        <div class="track-label">Vehicle ${sched.vehicleId}</div>
        <div class="track-bars">
          <div class="bar-segment bar-heavy" style="left: 0%; width: ${heavyPct.toFixed(1)}%" title="Heavy Truck Tour: dist ${sched.heavyDist.toFixed(1)}, finish ${sched.heavyFinishTime.toFixed(1)}">
            🚚 Truck (${sched.heavyDist.toFixed(0)})
          </div>
          ${sortieHtml}
        </div>
      `;
      timelineContainer.appendChild(track);
    });
  }

  // --- Live Genetic Algorithm Engine ---
  function runLiveGA() {
    if (state.gaRunning) return;
    state.gaRunning = true;
    const runToken = ++state.gaRunToken;
    runLiveGABtn.disabled = true;
    runLiveGABtn.textContent = 'Evolving...';
    gaProgressText.style.display = 'block';

    const parsedPop = parseInt(document.getElementById('gaPopInput').value, 10);
    const parsedGen = parseInt(document.getElementById('gaGenInput').value, 10);
    const parsedCx = parseFloat(document.getElementById('gaCxInput').value);
    const parsedMut = parseFloat(document.getElementById('gaMutInput').value);

    const popSize = Math.max(4, Number.isNaN(parsedPop) ? 100 : parsedPop);
    const maxGen = Math.max(1, Number.isNaN(parsedGen) ? 100 : parsedGen);
    const cxPb = Number.isNaN(parsedCx) ? 0.85 : Math.max(0, Math.min(1, parsedCx));
    const mutPb = Number.isNaN(parsedMut) ? 0.15 : Math.max(0, Math.min(1, parsedMut));
    const use2Opt = document.getElementById('ga2OptCheck').checked;
    state.gaUsed2Opt = use2Opt;

    totGenVal.textContent = maxGen;
    const numCustomers = Object.keys(state.instance.nodes).filter(k => k.startsWith('customer_')).length;

    // Initialize Random Permutation Population
    let pop = Array.from({ length: popSize }, () => {
      const arr = Array.from({ length: numCustomers }, (_, i) => i + 1);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    });

    state.gaGeneration = 0;
    state.gaBestCost = Infinity;
    state.gaBestInd = null;
    state.gaBestRoutes = null;
    const target = getBenchmarkCost();
    curTargetVal.textContent = target ? target.toFixed(1) : '-';
    curGapVal.textContent = '-';

    function twoOptSubroute(route) {
      if (route.length < 4) return route;
      const full = [0, ...route, 0];
      let improved = true;
      while (improved) {
        improved = false;
        for (let i = 1; i < full.length - 2; i++) {
          for (let j = i + 1; j < full.length - 1; j++) {
            const dCurr = state.distMatrix[full[i - 1]][full[i]] + state.distMatrix[full[j]][full[j + 1]];
            const dNew = state.distMatrix[full[i - 1]][full[j]] + state.distMatrix[full[i]][full[j + 1]];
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

    function evaluateIndividual(ind) {
      let routes = [];
      const cap = state.instance.vehicle_capacity;
      const due = state.instance.nodes.deport.due_time;
      let sub = [];
      let load = 0;
      let time = 0;
      let last = 0;

      for (const cid of ind) {
        const d = state.instance.nodes[`customer_${cid}`].demand;
        const dist = state.distMatrix[last][cid];
        const ret = state.distMatrix[cid][0];
        const sTime = state.instance.nodes[`customer_${cid}`].service_time;
        if (load + d <= cap && time + dist + sTime + ret <= due) {
          sub.push(cid);
          load += d;
          time += dist + sTime;
          last = cid;
        } else {
          routes.push(sub);
          sub = [cid];
          load = d;
          time = state.distMatrix[0][cid] + sTime;
          last = cid;
        }
      }
      if (sub.length) routes.push(sub);

      if (use2Opt) {
        routes = routes.map(twoOptSubroute);
      }

      let totalDist = 0;
      routes.forEach(r => {
        const full = [0, ...r, 0];
        for (let i = 0; i < full.length - 1; i++) {
          totalDist += state.distMatrix[full[i]][full[i + 1]];
        }
      });
      return { cost: totalDist, routes };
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
        for (let i = 0; i < len; i++) {
          if (c[i] === null) {
            let val = p[i];
            while (c.includes(val)) {
              val = p[c.indexOf(val)];
            }
            c[i] = val;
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

      // Evaluate
      const evaluated = pop.map(ind => ({ ind, ...evaluateIndividual(ind) }));
      evaluated.sort((a, b) => a.cost - b.cost);
      if (evaluated[0].cost < state.gaBestCost) {
        if (use2Opt) evaluated[0].ind = evaluated[0].routes.flat();
        state.gaBestCost = evaluated[0].cost;
        state.gaBestInd = evaluated[0].ind.slice();

        // Keep Stage 1 pure-truck routes so cost, fleet size, and optimality gap are apples-to-apples
        const bestRoutes = evaluated[0].routes.map((sub, i) => ({
          vehicleId: i + 1,
          heavy: sub.slice(),
          light: []
        }));
        state.gaBestRoutes = bestRoutes;
        state.routes = bestRoutes;
        state.activeVehicles = new Set(bestRoutes.map(r => r.vehicleId));

        metricCost.textContent = state.gaBestCost.toFixed(1);
        metricVehicles.textContent = `${state.routes.length}`;
        metricDrones.textContent = '0 (Stage 1 Truck GA)';
        metricSyncWait.textContent = '0.0';
        updateOptimalityGap(state.gaBestCost);
        renderVehicleCheckboxes();
        drawCanvas();
      }

      state.gaGeneration++;
      curGenVal.textContent = state.gaGeneration;
      curBestVal.textContent = state.gaBestCost.toFixed(1);
      const bksCost = getBenchmarkCost();
      if (bksCost && state.gaBestCost !== Infinity) {
        const gapPct = ((state.gaBestCost - bksCost) / bksCost) * 100;
        const sign = gapPct >= 0 ? '+' : '';
        curGapVal.textContent = `(${sign}${gapPct.toFixed(1)}%)`;
      } else {
        curGapVal.textContent = '-';
      }

      // Reproduce
      const nextPop = [evaluated[0].ind.slice()]; // Elite 1
      const topCount = Math.floor(popSize * 0.1);
      for (let i = 1; i < topCount; i++) nextPop.push(evaluated[i].ind.slice());

      const poolSize = Math.max(1, Math.floor(popSize * 0.5));
      while (nextPop.length < popSize) {
        const p1 = evaluated[Math.floor(Math.random() * poolSize)].ind;
        const p2 = evaluated[Math.floor(Math.random() * poolSize)].ind;
        let [child1, child2] = Math.random() < cxPb ? pmxCrossover(p1, p2) : [p1.slice(), p2.slice()];
        if (Math.random() < mutPb) child1 = mutateInverse(child1);
        if (Math.random() < mutPb) child2 = mutateInverse(child2);
        nextPop.push(child1);
        if (nextPop.length < popSize) nextPop.push(child2);
      }

      pop = nextPop;

      if (state.gaGeneration < maxGen) {
        state.gaRafId = requestAnimationFrame(step);
      } else {
        state.gaRafId = null;
        state.gaRunning = false;
        runLiveGABtn.disabled = false;
        runLiveGABtn.innerHTML = RUN_GA_BTN_HTML;
        renderTimelineGantt();
        renderVehicleCheckboxes();
      }
    }

    state.gaRafId = requestAnimationFrame(step);
  }

  // --- Event Listeners ---
  instanceSelect.addEventListener('change', (e) => loadInstance(e.target.value));

  tabSolutions.addEventListener('click', () => {
    stopLiveGA();
    tabSolutions.classList.add('active');
    tabLiveGA.classList.remove('active');
    panelSolutions.style.display = 'block';
    panelLiveGA.style.display = 'none';
    state.currentMode = 'solutions';
    applySolutionMode();
  });

  tabLiveGA.addEventListener('click', () => {
    tabLiveGA.classList.add('active');
    tabSolutions.classList.remove('active');
    panelLiveGA.style.display = 'block';
    panelSolutions.style.display = 'none';
    state.currentMode = 'liveGA';
    applySolutionMode();
  });

  stage1Btn.addEventListener('click', () => {
    stage1Btn.className = 'btn btn-primary';
    stage2Btn.className = 'btn btn-ghost';
    state.currentStage = 'stage1';
    applySolutionMode();
  });

  stage2Btn.addEventListener('click', () => {
    stage2Btn.className = 'btn btn-primary';
    stage1Btn.className = 'btn btn-ghost';
    state.currentStage = 'stage2';
    applySolutionMode();
  });

  playBtn.addEventListener('click', () => {
    if (state.isAnimating) pauseAnimation();
    else startAnimation();
  });

  resetAnimBtn.addEventListener('click', resetAnimation);

  timeSlider.addEventListener('input', (e) => {
    state.animProgress = e.target.value / 100;
    timeLabel.textContent = `${(state.animProgress * 8.0).toFixed(1)}h`;
    drawCanvas();
  });

  animSpeedSelect.addEventListener('change', (e) => {
    state.animSpeed = parseFloat(e.target.value) || 2;
  });

  selectAllVehiclesBtn.addEventListener('click', () => {
    if (state.activeVehicles.size === state.routes.length) {
      state.activeVehicles.clear();
    } else {
      state.routes.forEach(r => state.activeVehicles.add(r.vehicleId));
    }
    renderVehicleCheckboxes();
    drawCanvas();
  });

  runLiveGABtn.addEventListener('click', runLiveGA);

  openAboutBtn.addEventListener('click', () => aboutModal.style.display = 'flex');
  closeAboutBtn.addEventListener('click', () => aboutModal.style.display = 'none');
  aboutModal.addEventListener('click', (e) => {
    if (e.target === aboutModal) aboutModal.style.display = 'none';
  });

  // --- Comparison Modal & Ghost Toggle ---
  function openCompareModal() {
    if (!state.instance) return;
    const inst = state.instance;
    compareModalInstanceName.textContent = inst.name;

    const bks = getBenchmarkSolution();
    const bksCost = getBenchmarkCost();
    const gaCost = state.gaBestCost !== Infinity ? state.gaBestCost : null;
    const gaRoutes = state.gaBestRoutes || [];

    const bksVehicles = bks && bks.routes ? bks.routes.length : '-';
    const gaVehicles = gaRoutes.length > 0 ? gaRoutes.length : '-';

    const bksDrones = bks && bks.routes ? bks.routes.reduce((acc, r) => acc + (r.light ? r.light.length : 0), 0) : 0;
    const gaDrones = gaRoutes.reduce((acc, r) => acc + (r.light ? r.light.length : 0), 0);

    let costDelta = '-';
    let costGap = '-';
    let gapColor = 'var(--text-muted)';
    if (bksCost && gaCost) {
      const d = gaCost - bksCost;
      const pct = (d / bksCost) * 100;
      const sign = d > 0 ? '+' : '';
      costDelta = `${sign}${d.toFixed(1)}`;
      costGap = `${sign}${pct.toFixed(1)}%`;
      if (pct <= 0.5) gapColor = 'var(--accent-emerald)';
      else if (pct <= 10.0) gapColor = 'var(--accent-cyan)';
      else if (pct <= 25.0) gapColor = 'var(--accent-amber)';
      else gapColor = '#fb7185';
    }

    const vehDelta = (typeof bksVehicles === 'number' && typeof gaVehicles === 'number')
      ? `${gaVehicles - bksVehicles > 0 ? '+' : ''}${gaVehicles - bksVehicles}`
      : '-';

    const droneDelta = gaCost
      ? `${gaDrones - bksDrones > 0 ? '+' : ''}${gaDrones - bksDrones}`
      : '-';

    compareTableBody.innerHTML = `
      <tr>
        <td><strong>Total Distance (Cost)</strong></td>
        <td><strong style="color: var(--accent-emerald);">${bksCost ? bksCost.toFixed(1) : 'N/A'}</strong></td>
        <td><strong style="color: var(--accent-cyan);">${gaCost ? gaCost.toFixed(1) : 'Run GA First'}</strong></td>
        <td><span style="font-weight: 600; color: ${gapColor}">${costGap} (${costDelta})</span></td>
      </tr>
      <tr>
        <td><strong>Fleet Size (Trucks)</strong></td>
        <td>${bksVehicles}</td>
        <td>${gaVehicles}</td>
        <td>${vehDelta}</td>
      </tr>
      <tr>
        <td><strong>Drone Sorties</strong></td>
        <td>${bksDrones}</td>
        <td>${gaCost ? gaDrones : '-'}</td>
        <td>${droneDelta}</td>
      </tr>
      <tr>
        <td><strong>Algorithm Paradigm</strong></td>
        <td>Stage 1 Precomputed Reference</td>
        <td>In-Browser Single Permutation GA</td>
        <td>Stage 1 Apples-to-Apples</td>
      </tr>
      <tr>
        <td><strong>Local Search</strong></td>
        <td>Verified Benchmark Tour</td>
        <td>${state.gaUsed2Opt ? 'Active Intra-Route 2-Opt' : 'Disabled (Raw Order)'}</td>
        <td>-</td>
      </tr>
    `;

    // Diagnostic Analysis text
    if (!gaCost) {
      compareAnalysisBox.innerHTML = `
        <div style="color: var(--text-muted);">
          ℹ️ No live GA solution computed yet. Click <strong>"Run In-Browser GA"</strong> to evolve tours and inspect the gap in real time.
        </div>
      `;
    } else {
      const gapPct = bksCost ? ((gaCost - bksCost) / bksCost) * 100 : 0;
      let diagnosis = '';
      if (gapPct <= 0.5) {
        diagnosis = `
          <span style="color: var(--accent-emerald); font-weight: 600;">Outstanding Convergence (★ Optimal BKS):</span>
          The in-browser genetic algorithm discovered a solution matching the benchmark within <strong>${gapPct.toFixed(1)}%</strong>. Vehicle clustering and customer ordering effectively match optimal perimeter sweeping.
        `;
      } else if (gapPct <= 10.0) {
        diagnosis = `
          <span style="color: var(--accent-cyan); font-weight: 600;">Competitive Solution:</span>
          The GA achieved a solution within <strong>+${gapPct.toFixed(1)}%</strong> of the benchmark target. Route partitions are well-formed with minor localized sub-optimality in crossover joins.
        `;
      } else if (gapPct <= 25.0) {
        diagnosis = `
          <span style="color: var(--accent-amber); font-weight: 600;">Moderate Optimality Gap (+${gapPct.toFixed(1)}%):</span>
          The single-permutation capacity-split representation explores a subset of the multi-vehicle space. Turning on <strong>Intra-Route 2-Opt</strong> and increasing population size to <strong>150+</strong> typically closes this gap by 5–10%. Toggle the <em>Overlay Benchmark Ghost</em> on the canvas to see which clusters cross.
        `;
      } else {
        diagnosis = `
          <span style="color: #fb7185; font-weight: 600;">Sub-optimal Convergence (+${gapPct.toFixed(1)}%):</span>
          The population has premature convergence or needs more generations to escape local minima. Try increasing <strong>Generations (150+)</strong>, enabling <strong>2-Opt Local Search</strong>, and increasing <strong>Mutation Probability (0.2)</strong>.
        `;
      }
      compareAnalysisBox.innerHTML = diagnosis;
    }

    compareModal.style.display = 'flex';
  }

  openCompareBtn.addEventListener('click', openCompareModal);
  closeCompareBtn.addEventListener('click', () => { compareModal.style.display = 'none'; });
  compareModal.addEventListener('click', (e) => {
    if (e.target === compareModal) compareModal.style.display = 'none';
  });

  toggleGhostCheckbox.addEventListener('change', (e) => {
    state.showBenchmarkGhost = e.target.checked;
    drawCanvas();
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
    } else {
      // Hover tooltip check
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      if (mouseX >= 0 && mouseX <= rect.width && mouseY >= 0 && mouseY <= rect.height && state.instance) {
        const box = getBoundingBox(state.instance.nodes);
        let found = null;
        Object.entries(state.instance.nodes).forEach(([key, n]) => {
          const { px, py } = projectCoord(n.coordinates.x, n.coordinates.y, box, rect.width, rect.height);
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
            Demand: ${found.node.demand}<br>
            Ready: ${found.node.ready_time} | Due: ${found.node.due_time}
          `;
          nodeTooltip.style.display = 'block';

          const cardRect = canvas.parentElement.getBoundingClientRect();
          const tipW = nodeTooltip.offsetWidth || 160;
          const tipH = nodeTooltip.offsetHeight || 72;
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
    }
  });

  window.addEventListener('mouseup', () => {
    state.isDragging = false;
  });

  window.addEventListener('resize', resizeCanvas);

  // Initial Load
  window.addEventListener('DOMContentLoaded', () => {
    resizeCanvas();
    loadInstance('A-n32-k5');
  });

})();
