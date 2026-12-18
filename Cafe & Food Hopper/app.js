// 1) TREE (4 ระดับ: Root -> หมวดหมู่ -> ประเภท -> ร้าน Leaf)
const foodTree = {
  id: "root",
  label: "ทั้งหมด",
  children: [
    {
      id: "drink-dessert",
      label: "คาเฟ่ & ของหวาน",
      children: [
        {
          id: "cafe",
          label: "ร้านกาแฟ / ชา",
          children: [
            { id: "roast", label: "กาแฟคั่วหอม", x: 110, y: 80 },
            { id: "matcha", label: "บ้านมัทฉะ", x: 470, y: 75 }
          ]
        },
        {
          id: "sweet",
          label: "เบเกอรี่ & น้ำแข็งไส",
          children: [
            { id: "bakery", label: "ขนมปังอบใหม่", x: 290, y: 65 },
            { id: "bingsu", label: "บิงซูหิมะ", x: 520, y: 245 }
          ]
        }
      ]
    },
    {
      id: "savory",
      label: "อาหารคาว",
      children: [
        {
          id: "thai",
          label: "อาหารไทย",
          children: [
            { id: "noodle", label: "ก๋วยเตี๋ยวเรือ", x: 130, y: 255 },
            { id: "rice", label: "ข้าวแกงปักษ์ใต้", x: 310, y: 265 }
          ]
        },
        {
          id: "fastfood",
          label: "ฟาสต์ฟู้ด",
          children: [
            { id: "burger", label: "เบอร์เกอร์ย่าง", x: 320, y: 165 }
          ]
        }
      ]
    }
  ]
};

// เก็บข้อมูล Leaf Nodes (ร้านทั้งหมด 7 จุด)
const shopMeta = {};
function indexLeaves(node) {
  if (!node.children || node.children.length === 0) {
    shopMeta[node.id] = node;
    return;
  }
  node.children.forEach(indexLeaves);
}
indexLeaves(foodTree);

// 2) WEIGHTED GRAPH (7 Vertices, 9 Edges แบบ Adjacency List)
const graphEdges = [
  { from: "roast", to: "bakery", dist: 250, time: 4, cost: 80 },
  { from: "roast", to: "noodle", dist: 350, time: 6, cost: 60 },
  { from: "roast", to: "burger", dist: 420, time: 7, cost: 120 },
  { from: "bakery", to: "matcha", dist: 300, time: 5, cost: 110 },
  { from: "bakery", to: "burger", dist: 200, time: 3, cost: 90 },
  { from: "matcha", to: "bingsu", dist: 380, time: 6, cost: 150 },
  { from: "burger", to: "rice", dist: 240, time: 4, cost: 70 },
  { from: "noodle", to: "rice", dist: 280, time: 5, cost: 55 },
  { from: "rice", to: "bingsu", dist: 330, time: 5, cost: 130 }
];

const foodGraph = {};
Object.keys(shopMeta).forEach((id) => { foodGraph[id] = []; });
graphEdges.forEach((e) => {
  foodGraph[e.from].push({ to: e.to, dist: e.dist, time: e.time, cost: e.cost });
  foodGraph[e.to].push({ to: e.from, dist: e.dist, time: e.time, cost: e.cost });
});

// 3) DIJKSTRA'S ALGORITHM
function runDijkstra(sourceId, targetId, costFn) {
  const dist = {};
  const prev = {};
  const prevEdge = {};
  const queue = new Set(Object.keys(foodGraph));

  Object.keys(foodGraph).forEach((v) => { dist[v] = Infinity; });
  dist[sourceId] = 0;

  while (queue.size > 0) {
    let u = null;
    queue.forEach((v) => {
      if (u === null || dist[v] < dist[u]) u = v;
    });
    if (u === null || dist[u] === Infinity) break;
    queue.delete(u);
    if (u === targetId) break;

    for (const edge of foodGraph[u]) {
      if (!queue.has(edge.to)) continue;
      const alt = dist[u] + costFn(edge);
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = u;
        prevEdge[edge.to] = edge;
      }
    }
  }

  if (dist[targetId] === Infinity) return null;

  const path = [];
  const edges = [];
  let cur = targetId;
  while (cur) {
    path.unshift(cur);
    if (prevEdge[cur]) edges.unshift({ from: prev[cur], ...prevEdge[cur] });
    cur = prev[cur];
  }

  return {
    path,
    edges,
    totalDist: edges.reduce((s, e) => s + e.dist, 0),
    totalTime: edges.reduce((s, e) => s + e.time, 0),
    totalCost: edges.reduce((s, e) => s + e.cost, 0)
  };
}

// Bonus: Tree Traversal
function preorder(node, out = []) {
  out.push(node.label);
  (node.children || []).forEach((c) => preorder(c, out));
  return out;
}
function postorder(node, out = []) {
  (node.children || []).forEach((c) => postorder(c, out));
  out.push(node.label);
  return out;
}
function bfsTree(root) {
  const q = [root];
  const out = [];
  while (q.length > 0) {
    const cur = q.shift();
    out.push(cur.label);
    (cur.children || []).forEach((c) => q.push(c));
  }
  return out;
}

// State ของแอป
const DEFAULT_ORIGIN = "roast";
const DEFAULT_DEST = "matcha";
let originId = DEFAULT_ORIGIN;
let destId = DEFAULT_DEST;
let activePickerField = "origin";
let pickerPath = [foodTree];
let selectedRoute = null;

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.screen === screenId));
  document.getElementById(`screen-${screenId}`).classList.add("active");
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => showScreen(btn.dataset.screen));
});

// Tree Picker UI
function openPicker(field) {
  activePickerField = field;
  pickerPath = [foodTree];
  document.getElementById("picker-title").textContent = field === "origin" ? "เลือกร้านเริ่มต้น (เดินจาก Root)" : "เลือกร้านปลายทาง (เดินจาก Root)";
  document.getElementById("tree-picker").classList.remove("hidden");
  renderPicker();
}

function renderPicker() {
  const current = pickerPath[pickerPath.length - 1];
  const crumbsEl = document.getElementById("picker-breadcrumbs");
  crumbsEl.innerHTML = "";

  pickerPath.forEach((node, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "crumb";
    btn.textContent = `${node.label} (Lv.${idx})`;
    btn.onclick = () => {
      pickerPath = pickerPath.slice(0, idx + 1);
      renderPicker();
    };
    crumbsEl.appendChild(btn);
  });

  const nodesEl = document.getElementById("picker-nodes");
  nodesEl.innerHTML = "";
  (current.children || []).forEach((child) => {
    const isLeaf = !child.children || child.children.length === 0;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "node-btn";
    btn.innerHTML = `<strong>${child.label}</strong><small>${isLeaf ? "Leaf (เลือกร้านนี้)" : "Internal Node → เข้าไปต่อ"}</small>`;
    btn.onclick = () => {
      if (!isLeaf) {
        pickerPath = [...pickerPath, child];
        renderPicker();
      } else {
        if (activePickerField === "origin") originId = child.id;
        else destId = child.id;
        document.getElementById("tree-path-display").textContent = [...pickerPath, child].map((n) => n.label).join(" → ");
        document.getElementById("tree-picker").classList.add("hidden");
        updateShopLabels();
      }
    };
    nodesEl.appendChild(btn);
  });
}

function updateShopLabels() {
  document.getElementById("btn-origin").textContent = shopMeta[originId]?.label || "เลือกร้านเริ่มต้น";
  document.getElementById("btn-dest").textContent = shopMeta[destId]?.label || "เลือกร้านปลายทาง";
}

// Compute Routes (หน้า 2)
function computeAndCompare() {
  if (originId === destId) {
    alert("กรุณาเลือกร้านเริ่มต้นและปลายทางคนละร้านครับ");
    return;
  }

  const routes = [
    { key: "fast", label: "เดินใกล้/เร็วสุด", data: runDijkstra(originId, destId, (e) => e.dist) },
    { key: "budget", label: "ประหยัดงบสุด", data: runDijkstra(originId, destId, (e) => e.cost) },
    { key: "balanced", label: "แนะนำ (สมดุล)", data: runDijkstra(originId, destId, (e) => e.time * 15 + e.cost) }
  ].filter((r) => r.data !== null);

  document.getElementById("compare-summary").textContent = `${shopMeta[originId].label} → ${shopMeta[destId].label}`;

  const container = document.getElementById("route-cards");
  container.innerHTML = "";

  routes.forEach((r) => {
    const card = document.createElement("div");
    card.className = "route-card";
    card.innerHTML = `
      <div><span class="badge">${r.label}</span></div>
      <h3>${r.data.totalDist} ม. · ${r.data.totalTime} นาที · ${r.data.totalCost} บาท</h3>
      <div>Path: ${r.data.path.map((id) => shopMeta[id].label).join(" → ")}</div>
      <button type="button" class="btn-primary">ดูแผนที่และขั้นตอน</button>
    `;
    card.querySelector("button").onclick = () => {
      selectedRoute = r;
      renderDetail();
      showScreen("detail");
    };
    container.appendChild(card);
  });

  document.getElementById("graph-stats").textContent =
    `Vertices (V) = ${Object.keys(foodGraph).length} ร้าน | Edges (E) = ${graphEdges.length} เส้นทาง (เชื่อมแบบ 2 ทิศทางใน Adjacency List)`;
  showScreen("compare");
}

// Detail + SVG Map (หน้า 3)
function renderDetail() {
  if (!selectedRoute) return;
  const { label, data } = selectedRoute;
  document.getElementById("detail-summary").textContent =
    `${label}: ${data.path.map((id) => shopMeta[id].label).join(" → ")}`;

  const stepsEl = document.getElementById("itinerary-steps");
  stepsEl.innerHTML = "";
  data.edges.forEach((edge, i) => {
    const li = document.createElement("li");
    li.textContent = `ช่วงที่ ${i + 1}: ${shopMeta[edge.from].label} → ${shopMeta[edge.to].label} (${edge.dist} ม., เดิน ${edge.time} นาที, งบ ${edge.cost} บาท)`;
    stepsEl.appendChild(li);
  });

  drawNetworkSvg(data.edges);
}

function drawNetworkSvg(activeEdges) {
  const svg = document.getElementById("network-svg");
  svg.innerHTML = "";

  const isActive = (a, b) => activeEdges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));

  graphEdges.forEach((e) => {
    const p1 = shopMeta[e.from];
    const p2 = shopMeta[e.to];
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", p1.x);
    line.setAttribute("y1", p1.y);
    line.setAttribute("x2", p2.x);
    line.setAttribute("y2", p2.y);
    const active = isActive(e.from, e.to);
    line.setAttribute("stroke", active ? "#8b4c24" : "#d9c6b4");
    line.setAttribute("stroke-width", active ? "5" : "2");
    svg.appendChild(line);
  });

  Object.values(shopMeta).forEach((shop) => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", shop.x);
    circle.setAttribute("cy", shop.y);
    circle.setAttribute("r", 8);
    circle.setAttribute("fill", "#fff");
    circle.setAttribute("stroke", "#2c1e16");
    circle.setAttribute("stroke-width", "2.5");

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", shop.x + 12);
    text.setAttribute("y", shop.y + 4);
    text.setAttribute("font-size", "12");
    text.setAttribute("fill", "#2c1e16");
    text.textContent = shop.label;

    g.appendChild(circle);
    g.appendChild(text);
    svg.appendChild(g);
  });
}

// Summary (หน้า 4)
function renderSummary() {
  if (!selectedRoute) return;
  const { label, data } = selectedRoute;
  document.getElementById("trip-id").textContent = `HOP-${Date.now().toString().slice(-5)}`;
  document.getElementById("trip-route").textContent =
    `${shopMeta[originId].label} → ${shopMeta[destId].label} (${label})`;

  const tbody = document.getElementById("summary-rows");
  tbody.innerHTML = "";
  data.edges.forEach((edge, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${shopMeta[edge.from].label} → ${shopMeta[edge.to].label}</td>
      <td>${edge.dist}</td>
      <td>${edge.time}</td>
      <td>${edge.cost}</td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("summary-total-dist").innerHTML = `<strong>${data.totalDist}</strong>`;
  document.getElementById("summary-total-time").innerHTML = `<strong>${data.totalTime}</strong>`;
  document.getElementById("summary-total-cost").innerHTML = `<strong>${data.totalCost}</strong>`;
}

// รีเซ็ตกลับไปจุดเริ่มต้นเมื่อกดหัวเว็บ
function resetToStart() {
  originId = DEFAULT_ORIGIN;
  destId = DEFAULT_DEST;
  activePickerField = "origin";
  pickerPath = [foodTree];
  selectedRoute = null;

  document.getElementById("tree-picker").classList.add("hidden");
  document.getElementById("tree-path-display").textContent = "ทั้งหมด";
  document.getElementById("traversal-output").textContent = "กดปุ่มเพื่อแสดงลำดับโหนดทั้งหมด";

  document.getElementById("compare-summary").textContent = "เลือกร้านเริ่มต้นและปลายทางเพื่อคำนวณ";
  document.getElementById("route-cards").innerHTML = "";
  document.getElementById("graph-stats").textContent = "";

  document.getElementById("detail-summary").textContent = "";
  document.getElementById("itinerary-steps").innerHTML = "";
  document.getElementById("network-svg").innerHTML = "";

  document.getElementById("trip-id").textContent = "-";
  document.getElementById("trip-route").textContent = "-";
  document.getElementById("summary-rows").innerHTML = "";
  document.getElementById("summary-total-dist").innerHTML = "<strong>0</strong>";
  document.getElementById("summary-total-time").innerHTML = "<strong>0</strong>";
  document.getElementById("summary-total-cost").innerHTML = "<strong>0</strong>";

  updateShopLabels();
  showScreen("explore");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Events
const brandHomeEl = document.getElementById("brand-home");
brandHomeEl.addEventListener("click", resetToStart);
brandHomeEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    resetToStart();
  }
});

document.getElementById("btn-origin").onclick = () => openPicker("origin");
document.getElementById("btn-dest").onclick = () => openPicker("dest");
document.getElementById("btn-close-picker").onclick = () => document.getElementById("tree-picker").classList.add("hidden");
document.getElementById("btn-swap").onclick = () => {
  [originId, destId] = [destId, originId];
  updateShopLabels();
};
document.querySelectorAll(".chip").forEach((chip) => {
  chip.onclick = () => {
    originId = chip.dataset.from;
    destId = chip.dataset.to;
    updateShopLabels();
    computeAndCompare();
  };
});
document.getElementById("btn-search").onclick = computeAndCompare;
document.getElementById("btn-go-summary").onclick = () => {
  renderSummary();
  showScreen("summary");
};

// Bonus Traversal Events
document.getElementById("btn-preorder").onclick = () => {
  document.getElementById("traversal-output").textContent = "Preorder: " + preorder(foodTree).join(" → ");
};
document.getElementById("btn-postorder").onclick = () => {
  document.getElementById("traversal-output").textContent = "Postorder: " + postorder(foodTree).join(" → ");
};
document.getElementById("btn-bfs").onclick = () => {
  document.getElementById("traversal-output").textContent = "BFS (Level-order): " + bfsTree(foodTree).join(" → ");
};

updateShopLabels();