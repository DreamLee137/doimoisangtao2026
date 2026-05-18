const express = require('express');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;
const DB   = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(__dirname));

/* ── JSON file database ── */
function readDB() {
  try { return JSON.parse(fs.readFileSync(DB, 'utf8')); }
  catch { return { reports: [], alerts: [], nextReportId: 1 }; }
}
function saveDB(data) {
  fs.writeFileSync(DB, JSON.stringify(data, null, 2));
}

/* ── Helpers ── */
function relTime(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 120)   return `${Math.round(diff)} giây`;
  if (diff < 3600)  return `${Math.round(diff / 60)} ph`;
  if (diff < 86400) return `${Math.round(diff / 3600)} giờ`;
  return `${Math.round(diff / 86400)} ngày`;
}

function dayGroup(iso) {
  const now  = new Date();
  const d    = new Date(iso);
  const diff = now - d;
  if (diff < 3 * 3600 * 1000) return 'Vừa xảy ra';
  const today    = new Date(now.getFullYear(),   now.getMonth(),   now.getDate()).getTime();
  const alertDay = new Date(d.getFullYear(),     d.getMonth(),     d.getDate()).getTime();
  return alertDay === today ? 'Hôm nay trước đó' : 'Hôm qua';
}

function enrich(a) {
  return { ...a, rel_time: relTime(a.created_at), day_group: dayGroup(a.created_at) };
}

/* ── Seed alerts on first run ── */
function seedAlerts() {
  const now = Date.now();
  const mins = (n) => new Date(now - n * 60 * 1000).toISOString();
  const hrs  = (n) => new Date(now - n * 3600 * 1000).toISOString();
  const days = (n) => new Date(now - n * 86400 * 1000).toISOString();

  return [
    { id:1, cat:'accident', title:'Tai nạn trên Đường Láng',       sub_title:'Tai nạn giao thông · 2 phút trước',
      gradient:'linear-gradient(135deg,#ef4444,#dc2626)', icon:'🚨', icon_bg:'#fee2e2',
      desc_text:'Va chạm giữa 2 xe máy tại km 7+500 đường Láng. 1 người bị thương nhẹ, đã được sơ cứu tại chỗ.',
      loc:'Đường Láng, gần cầu vượt Ô Chợ Dừa', display_time:'08:42 · 17/05/2026',
      sev:'Cao', sev_color:'#ef4444',
      impact:[['Độ trễ','20–30 phút'],['Tốc độ TB','8 km/h'],['Làn bị chặn','1/3 làn'],['Đề xuất','Đi Láng Hạ thay thế']],
      is_unread:true, created_at: mins(2) },

    { id:2, cat:'traffic', title:'Ùn tắc nặng trên lộ trình của bạn', sub_title:'Giao thông · 5 phút trước',
      gradient:'linear-gradient(135deg,#f59e0b,#d97706)', icon:'🚦', icon_bg:'#fef3c7',
      desc_text:'Kim Liên – Ô Chợ Dừa ùn tắc nghiêm trọng do lượng xe giờ cao điểm sáng.',
      loc:'Kim Liên – Ô Chợ Dừa, Đống Đa', display_time:'08:37 · 17/05/2026',
      sev:'Cao', sev_color:'#ef4444',
      impact:[['Độ trễ','15–25 phút'],['Tốc độ TB','9 km/h'],['Chiều dài ùn','2.3 km'],['Đề xuất','Dùng đường Tây Sơn']],
      is_unread:true, created_at: mins(5) },

    { id:3, cat:'weather', title:'Cảnh báo mưa to — Cầu Giấy',   sub_title:'Thời tiết · 12 phút trước',
      gradient:'linear-gradient(135deg,#3b82f6,#1d4ed8)', icon:'🌧️', icon_bg:'#dbeafe',
      desc_text:'Mưa to kèm giông, khả năng ngập cục bộ một số điểm thấp trũng. Lái xe chú ý.',
      loc:'Quận Cầu Giấy, Hà Nội', display_time:'08:30 · 17/05/2026',
      sev:'Vừa', sev_color:'#f59e0b',
      impact:[['Thời gian','10:00 – 13:00'],['Lượng mưa','25–40 mm'],['Điểm nguy cơ','Trần Duy Hưng, Nguyễn Phong Sắc'],['Khuyến nghị','Tránh khu vực thấp trũng']],
      is_unread:true, created_at: mins(12) },

    { id:4, cat:'system', title:'Báo cáo của bạn đã được xác minh', sub_title:'Hệ thống · 1 giờ trước',
      gradient:'linear-gradient(135deg,#22c55e,#16a34a)', icon:'✅', icon_bg:'#d1fae5',
      desc_text:'Cảm ơn bạn! Báo cáo sự cố ùn tắc của bạn đã được 12 người dùng khác xác nhận.',
      loc:'Đại Cồ Việt – Xã Đàn', display_time:'07:20 · 17/05/2026',
      sev:'Thấp', sev_color:'#22c55e',
      impact:[['Mã báo cáo','#SM-2026-00841'],['Xác nhận','12 người dùng'],['Điểm cộng','+50 điểm'],['Xếp hạng','Tăng từ 23 → 18']],
      is_unread:true, created_at: hrs(1) },

    { id:5, cat:'traffic', title:'Cập nhật thi công đường',         sub_title:'Thi công · 2 giờ trước',
      gradient:'linear-gradient(135deg,#8b5cf6,#7c3aed)', icon:'🚧', icon_bg:'#ede9fe',
      desc_text:'Công trình mở rộng đường Hoàng Quốc Việt giai đoạn 2. Làn đường phải bị thu hẹp.',
      loc:'Hoàng Quốc Việt, Cầu Giấy', display_time:'06:00 · 17/05/2026',
      sev:'Vừa', sev_color:'#f59e0b',
      impact:[['Thời gian thi công','Đến 31/12/2026'],['Làn bị ảnh hưởng','Làn phải (hướng Cầu Giấy)'],['Độ trễ TB','8–12 phút'],['Đề xuất','Đường Xuân Thủy hoặc Phạm Văn Đồng']],
      is_unread:true, created_at: hrs(2) },

    { id:6, cat:'system', title:'Bạn đạt Reporter Cấp 3!',         sub_title:'Hệ thống · 1 ngày trước',
      gradient:'linear-gradient(135deg,#f59e0b,#d97706)', icon:'🏆', icon_bg:'#f1f5f9',
      desc_text:'Chúc mừng Thu Ha! Bạn đã gửi 25 báo cáo được xác minh. Cộng đồng cảm ơn bạn!',
      loc:'N/A', display_time:'09:15 · 16/05/2026',
      sev:'Thấp', sev_color:'#22c55e',
      impact:[['Cấp độ mới','Reporter Cấp 3'],['Tổng báo cáo','25 báo cáo'],['Điểm tích lũy','1.250 điểm'],['Quyền lợi','Ưu tiên xem xét báo cáo']],
      is_unread:false, created_at: days(1) },

    { id:7, cat:'traffic', title:'Diễu hành trên Đinh Tiên Hoàng', sub_title:'Sự kiện · 1 ngày trước',
      gradient:'linear-gradient(135deg,#ef4444,#dc2626)', icon:'📣', icon_bg:'#f1f5f9',
      desc_text:'Sự kiện quốc gia: Lễ diễu hành kỷ niệm. Toàn tuyến Đinh Tiên Hoàng bị cấm.',
      loc:'Đinh Tiên Hoàng, Hoàn Kiếm', display_time:'07:00 · 16/05/2026',
      sev:'Cao', sev_color:'#ef4444',
      impact:[['Thời gian cấm','07:00–10:00 ngày 10/05'],['Khu vực cấm','Hoàn Kiếm – Hồ Gươm'],['Tuyến thay thế','Hàng Bài, Bà Triệu'],['Phương tiện OK','Đi bộ, xe đạp']],
      is_unread:false, created_at: days(1) },

    { id:8, cat:'traffic', title:'Dự báo giao thông ngày mai',      sub_title:'Dự báo · 1 ngày trước',
      gradient:'linear-gradient(135deg,#6366f1,#4f46e5)', icon:'💡', icon_bg:'#f1f5f9',
      desc_text:'Dựa trên lịch sử và sự kiện, các tuyến Khuất Duy Tiến và Lê Văn Lương dự kiến ùn nặng.',
      loc:'Khuất Duy Tiến, Lê Văn Lương', display_time:'18:00 · 16/05/2026',
      sev:'Vừa', sev_color:'#f59e0b',
      impact:[['Giờ cao điểm','7:00 – 9:00'],['Tuyến nặng nhất','Khuất Duy Tiến'],['Độ trễ dự kiến','18–25 phút'],['Đề xuất','Xuất phát trước 6:45']],
      is_unread:false, created_at: days(1) },
  ];
}

/* ── Initialize db.json if missing ── */
if (!fs.existsSync(DB)) {
  saveDB({ reports: [], alerts: seedAlerts(), nextReportId: 1 });
  console.log('db.json created with seed data.');
}

/* ── API: GET /api/alerts ── */
app.get('/api/alerts', (req, res) => {
  const { cat } = req.query;
  const db = readDB();
  const list = cat ? db.alerts.filter(a => a.cat === cat) : db.alerts;
  res.json(list.map(enrich));
});

/* ── API: GET /api/alerts/:id ── */
app.get('/api/alerts/:id', (req, res) => {
  const db = readDB();
  const a  = db.alerts.find(x => x.id === Number(req.params.id));
  if (!a) return res.status(404).json({ error: 'Not found' });
  res.json(enrich(a));
});

/* ── API: POST /api/reports ── */
app.post('/api/reports', (req, res) => {
  const db = readDB();
  const { type = 'Tai nạn', location = '', description = '', severity = 'Thấp' } = req.body;
  const id = db.nextReportId++;
  db.reports.unshift({ id, type, location, description, severity, created_at: new Date().toISOString() });
  saveDB(db);
  res.json({ id });
});

/* ── API: GET /api/reports ── */
app.get('/api/reports', (req, res) => {
  res.json(readDB().reports.slice(0, 50));
});

/* ── API: GET /api/geocode  (Nominatim proxy) ── */
/* ── API: GET /api/reverse-geocode  (Nominatim reverse) ── */
app.get('/api/reverse-geocode', async (req, res) => {
  const { lat, lng } = req.query;
  if (!lat || !lng) return res.status(400).json({ error: 'Missing lat/lng' });
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=vi`;
    const r = await fetch(url, { headers: { 'User-Agent': 'SmartMove-Hanoi/1.0 (dreamnguyen1997@gmail.com)' } });
    const d = await r.json();
    const a = d.address || {};
    const name = [a.road, a.suburb || a.quarter || a.neighbourhood, a.city_district]
      .filter(Boolean).slice(0, 2).join(', ') || d.display_name?.split(',').slice(0, 2).join(',').trim() || 'Vị trí hiện tại';
    res.json({ name, lat: parseFloat(lat), lng: parseFloat(lng) });
  } catch {
    res.status(500).json({ error: 'Reverse geocoding unavailable' });
  }
});

app.get('/api/geocode', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Missing query' });
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q + ', Hà Nội, Việt Nam')}&format=json&limit=3&countrycodes=vn`;
    const r = await fetch(url, { headers: { 'User-Agent': 'SmartMove-Hanoi/1.0 (dreamnguyen1997@gmail.com)' } });
    res.json(await r.json());
  } catch {
    res.status(500).json({ error: 'Geocoding unavailable' });
  }
});

/* ── API: GET /api/route  (OSRM proxy) ── */
app.get('/api/route', async (req, res) => {
  const { fromLat, fromLng, toLat, toLng } = req.query;
  if (!fromLat || !fromLng || !toLat || !toLng)
    return res.status(400).json({ error: 'Missing coordinates' });
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const r = await fetch(url);
    res.json(await r.json());
  } catch {
    res.status(500).json({ error: 'Routing unavailable' });
  }
});

/* ════════════════════════════════════════════════════════════
   TRANSIT — metro station data + route building
════════════════════════════════════════════════════════════ */
const METRO = {
  '2A': {
    badge: '2A', color: '#16a34a', name: 'Metro 2A',
    gradient: 'linear-gradient(135deg,#16a34a,#15803d)',
    tips: '• Tàu chạy 05:30–22:00 · Mỗi 3–5 phút<br>• Thẻ 10 lượt: 120.000đ (tiết kiệm 20%)<br>• Mua vé tại quầy hoặc máy tự động tại ga',
    stations: [
      { id:'cat-linh',      name:'Ga Cát Linh',      lat:21.02814, lng:105.84140, inter:'3' },
      { id:'la-thanh',      name:'Ga La Thành',      lat:21.02397, lng:105.83932 },
      { id:'thai-ha',       name:'Ga Thái Hà',       lat:21.01940, lng:105.82990 },
      { id:'lang',          name:'Ga Láng',          lat:21.01482, lng:105.82180 },
      { id:'thuong-dinh',   name:'Ga Thượng Đình',   lat:21.00313, lng:105.81550 },
      { id:'vanh-dai-3',    name:'Ga Vành Đai 3',    lat:20.99350, lng:105.80710 },
      { id:'phung-khoang',  name:'Ga Phùng Khoang',  lat:20.98320, lng:105.80090 },
      { id:'van-khe',       name:'Ga Văn Khê',       lat:20.97460, lng:105.79630 },
      { id:'ha-dong',       name:'Ga Hà Đông',       lat:20.96010, lng:105.78360 },
      { id:'yen-nghia',     name:'Ga Yên Nghĩa',     lat:20.94830, lng:105.78000 },
    ],
  },
  '3': {
    badge: 'M3', color: '#f97316', name: 'Metro 3',
    gradient: 'linear-gradient(135deg,#f97316,#ea580c)',
    tips: '• Đoạn trên cao Nhổn–Cầu Giấy đang khai thác<br>• Đoạn ngầm đến Ga Hà Nội hoàn thiện 2026<br>• Thẻ tháng có thể dùng cả 2 tuyến',
    stations: [
      { id:'m3-nhon',       name:'Ga Nhổn',          lat:21.04340, lng:105.75370 },
      { id:'m3-minh-khai',  name:'Ga Minh Khai',     lat:21.04220, lng:105.76320 },
      { id:'m3-phu-dien',   name:'Ga Phú Diễn',      lat:21.04060, lng:105.77360 },
      { id:'m3-cau-dien',   name:'Ga Cầu Diễn',      lat:21.03920, lng:105.78250 },
      { id:'m3-le-duc-tho', name:'Ga Lê Đức Thọ',    lat:21.03700, lng:105.79280 },
      { id:'m3-dhqg',       name:'Ga ĐH Quốc Gia',   lat:21.03560, lng:105.80130 },
      { id:'m3-cau-giay',   name:'Ga Cầu Giấy',      lat:21.02950, lng:105.80220 },
      { id:'m3-kim-ma',     name:'Ga Kim Mã',        lat:21.03050, lng:105.82170 },
      { id:'m3-cat-linh',   name:'Ga Cát Linh',      lat:21.02814, lng:105.84140, inter:'2A' },
      { id:'m3-ga-hn',      name:'Ga Hà Nội',        lat:21.02440, lng:105.84150 },
    ],
  },
};

/* Haversine distance in km */
function hav(lat1, lng1, lat2, lng2) {
  const R = 6371, d2r = Math.PI / 180;
  const dLat = (lat2 - lat1) * d2r, dLng = (lng2 - lng1) * d2r;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*d2r)*Math.cos(lat2*d2r)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}
const walkMin  = (km) => Math.max(1, Math.round(km * 12.5));   /* 80 m/min */
const metroMin = (n)  => Math.round(3 + n * 2.5);              /* 3 min wait + 2.5/station */

function nearestOnLine(lat, lng, line) {
  return METRO[line].stations
    .map((s, i) => ({ ...s, line, order: i, dist: hav(lat, lng, s.lat, s.lng) }))
    .sort((a, b) => a.dist - b.dist)[0];
}

/* Build a step object */
function step(ico, bg, color, title, detail, timeMin, pillTxt, lineColor, isTransit = false) {
  return {
    ico, bg, c: color,
    fz: isTransit ? '10px' : '13px',
    fw: isTransit ? '900'  : 'normal',
    title, sub: detail,
    pill: { bg: isTransit ? bg + '33' : bg, c: color, txt: pillTxt },
    line: lineColor,
  };
}

function buildRoute(fromSt, toSt, fromKm, toKm, originName, destName) {
  const FL = fromSt.line, TL = toSt.line;
  const FD = METRO[FL],   TD = METRO[TL];
  const wFrom = walkMin(fromKm), wTo = walkMin(toKm);
  const walkTotal = (fromKm + toKm).toFixed(1);

  const steps = [];
  let metroT, stCount, transfers = 0, fare = 15000, gradient = FD.gradient;
  let routeId, routeName, routeVia;

  if (FL === TL) {
    /* ── Direct on same line ── */
    stCount  = Math.abs(toSt.order - fromSt.order);
    metroT   = metroMin(stCount);
    routeId  = `metro-${FL}-direct`;
    routeName = `${FD.name} trực tiếp`;
    routeVia  = `${fromSt.name} → ${stCount} ga → ${toSt.name}`;
    if (fromKm > 0.05) steps.push(step('🚶','#f0fdf4','#15803d',
      `Đi bộ đến ${fromSt.name}`, `${fromKm.toFixed(1)} km từ điểm xuất phát`,
      wFrom, `🚶 ${wFrom} ph · ${fromKm.toFixed(1)} km`, '#d1fae5'));
    steps.push(step(FD.badge, FD.color, '#fff',
      `${FD.name} — ${stCount} ga`, `${fromSt.name} → ${toSt.name}`,
      metroT, `🚇 ${metroT} ph · 15.000đ · ${stCount} ga`, FD.color + '55', true));
  } else {
    /* ── Transfer via Cát Linh ── */
    const catFrom = METRO[FL].stations.findIndex(s => s.inter === TL);
    const catTo   = METRO[TL].stations.findIndex(s => s.inter === FL);
    if (catFrom < 0 || catTo < 0) return null;
    const seg1 = Math.abs(catFrom - fromSt.order);
    const seg2 = Math.abs(toSt.order - catTo);
    metroT    = metroMin(seg1) + 5 + metroMin(seg2);
    stCount   = seg1 + seg2;
    transfers = 1;
    fare      = 30000;
    gradient  = `linear-gradient(135deg,${FD.color},${TD.color})`;
    routeId   = `metro-${FL}${TL}-transfer`;
    routeName = `${FD.name} + ${TD.name}`;
    routeVia  = `Chuyển tuyến tại Ga Cát Linh`;
    if (fromKm > 0.05) steps.push(step('🚶','#f0fdf4','#15803d',
      `Đi bộ đến ${fromSt.name}`, `${fromKm.toFixed(1)} km`,
      wFrom, `🚶 ${wFrom} ph · ${fromKm.toFixed(1)} km`, '#d1fae5'));
    steps.push(step(FD.badge, FD.color, '#fff',
      `${FD.name} — ${seg1} ga`, `${fromSt.name} → Ga Cát Linh`,
      metroMin(seg1), `🚇 ${metroMin(seg1)} ph · 15.000đ · ${seg1} ga`, FD.color + '55', true));
    steps.push(step('🔄','#fef3c7','#a16207',
      'Chuyển tuyến tại Ga Cát Linh', `${FD.name} → ${TD.name} · Tầng B2`,
      5, '⏱ Chờ ~5 phút tại sảnh trung chuyển', '#fde68a'));
    steps.push(step(TD.badge, TD.color, '#fff',
      `${TD.name} — ${seg2} ga`, `Ga Cát Linh → ${toSt.name}`,
      metroMin(seg2), `🚇 ${metroMin(seg2)} ph · 15.000đ · ${seg2} ga`, TD.color + '55', true));
  }

  if (toKm > 0.05) steps.push(step('🚶','#f0fdf4','#15803d',
    `Đi bộ đến ${destName}`, `${toKm.toFixed(1)} km từ ${toSt.name}`,
    wTo, `🚶 ${wTo} ph · ${toKm.toFixed(1)} km`, '#d1fae5'));
  steps.push(step('🏁','#fee2e2','#b91c1c', `Đến ${destName}`, '', 0, '🏁 Điểm đến cuối', null));

  const totalMin = wFrom + metroT + wTo;
  const fareStr  = fare.toLocaleString('vi-VN') + 'đ';
  const strip = [
    ...(wFrom > 0 ? [{ ico:'🚶', bg:'#f0fdf4', dur: wFrom + ' ph' }] : []),
    { ico: FD.badge, bg: FD.color, dur: (transfers ? metroMin(Math.abs(METRO[FL].stations.findIndex(s=>s.inter===TL) - fromSt.order)) : metroT) + ' ph', isLabel: true },
    ...(transfers ? [{ ico:'🔄', bg:'#fef3c7', dur:'5 ph' }, { ico: TD.badge, bg: TD.color, dur: metroMin(Math.abs(toSt.order - METRO[TL].stations.findIndex(s=>s.inter===FL))) + ' ph', isLabel: true }] : []),
    ...(wTo > 0 ? [{ ico:'🚶', bg:'#f0fdf4', dur: wTo + ' ph' }] : []),
  ];

  const fareRows = transfers
    ? [{ l: `${FD.name}`, v:'15.000đ' }, { l: `${TD.name}`, v:'15.000đ' }, { l:'Tổng cộng', v:'30.000đ', total:true }]
    : [{ l: `${FD.name} (flat rate)`, v:'15.000đ' }, { l:'Tổng cộng', v: fareStr, total:true }];

  return {
    id: routeId, mode: 'metro',
    badges: transfers ? [{ text: FD.badge, color: FD.color }, { text: TD.badge, color: TD.color }]
                      : [{ text: FD.badge, color: FD.color }],
    title: routeName, name: routeName,
    sub: `${originName} → ${destName}`, via: routeVia,
    totalTimeMin: totalMin, totalTime: totalMin + ' ph',
    cost: fareStr, transfers, walkDist: walkTotal + ' km',
    savings: `Nhanh hơn xe buýt ~${Math.round(totalMin * 0.2)} phút`,
    gradient, summary: { time: String(totalMin), cost: fareStr, transfers: String(transfers), walk: walkTotal + ' km' },
    strip, steps, fare: fareRows,
    tips: { bg: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', border: '#bbf7d0', c: '#15803d', txt: METRO[FL].tips },
  };
}

/* ── Transerco bus zone lookup table ── */
const BUS_ZONES = [
  {
    name: 'Hoàn Kiếm / Bờ Hồ', lat: 21.0313, lng: 105.8524,
    keywords: ['hoàn kiếm','hoan kiem','bờ hồ','bo ho','hàng ngang','đinh tiên hoàng','hàng đào','phố cổ'],
    routes: [
      { num:'09', color:'#16a34a', name:'Bus 09 — Cầu Giấy → Bờ Hồ', via:'Nguyễn Chí Thanh · Kim Mã · Giảng Võ · Bờ Hồ', freq:'10 phút' },
      { num:'34', color:'#7c3aed', name:'Bus 34 — Mỹ Đình → Bờ Hồ', via:'Cầu Giấy · Kim Mã · Lý Thường Kiệt · Bờ Hồ', freq:'15 phút' },
    ],
  },
  {
    name: 'Ga Hà Nội', lat: 21.0241, lng: 105.8413,
    keywords: ['ga hà nội','ga ha noi','trần hưng đạo','tran hung dao','ga tàu','ga tau'],
    routes: [
      { num:'09', color:'#16a34a', name:'Bus 09 — Cầu Giấy → Ga Hà Nội', via:'Nguyễn Chí Thanh · Giảng Võ · Ga Hà Nội', freq:'10 phút' },
      { num:'32', color:'#0891b2', name:'Bus 32 — Nhổn → Giáp Bát', via:'Kim Mã · Giảng Võ · Ga Hà Nội · Giáp Bát', freq:'10 phút' },
    ],
  },
  {
    name: 'Hà Đông', lat: 20.9704, lng: 105.7742,
    keywords: ['hà đông','ha dong','yên nghĩa','yen nghia','hà cầu','ha cau','văn quán'],
    routes: [
      { num:'09', color:'#16a34a', name:'Bus 09 — Bờ Hồ → Hà Đông', via:'Giảng Võ · Nguyễn Chí Thanh · Hà Đông', freq:'10 phút' },
      { num:'60A', color:'#dc2626', name:'BRT 60A — Kim Mã → Yên Nghĩa', via:'Kim Mã · Cát Linh · Hà Đông · Yên Nghĩa', freq:'5 phút' },
    ],
  },
  {
    name: 'Mỹ Đình', lat: 21.0227, lng: 105.7732,
    keywords: ['mỹ đình','my dinh','bến xe mỹ đình','ben xe my dinh','mễ trì'],
    routes: [
      { num:'34', color:'#7c3aed', name:'Bus 34 — Bờ Hồ → Mỹ Đình', via:'Lý Thường Kiệt · Kim Mã · Cầu Giấy · Mỹ Đình', freq:'15 phút' },
      { num:'49', color:'#ea580c', name:'Bus 49 — Kim Mã → Mỹ Đình', via:'Kim Mã · Cầu Giấy · Mỹ Đình', freq:'15 phút' },
    ],
  },
  {
    name: 'Long Biên / Gia Lâm', lat: 21.0394, lng: 105.8873,
    keywords: ['long biên','long bien','gia lâm','gia lam'],
    routes: [
      { num:'01', color:'#0891b2', name:'Bus 01 — Bờ Hồ → Gia Lâm', via:'Đinh Tiên Hoàng · Cầu Long Biên · Gia Lâm', freq:'10 phút' },
      { num:'55', color:'#7c3aed', name:'Bus 55 — Mỹ Đình → Long Biên', via:'Cầu Thăng Long · Đông Ngạc · Long Biên', freq:'20 phút' },
    ],
  },
  {
    name: 'Cầu Giấy', lat: 21.0295, lng: 105.8022,
    keywords: ['cầu giấy','cau giay','dịch vọng','dich vong','xuân thủy','xuan thuy','đại học quốc gia','dhqg'],
    routes: [
      { num:'32', color:'#0891b2', name:'Bus 32 — Nhổn → Giáp Bát', via:'Nhổn · Cầu Diễn · Cầu Giấy · Kim Mã', freq:'10 phút' },
      { num:'16', color:'#16a34a', name:'Bus 16 — Cầu Giấy → Hàng Đậu', via:'Xuân Thủy · Kim Mã · Hàng Đậu', freq:'15 phút' },
    ],
  },
  {
    name: 'Tây Hồ / Nhật Tân', lat: 21.0656, lng: 105.8231,
    keywords: ['tây hồ','tay ho','nhật tân','nhat tan','hồ tây','ho tay','quảng bá'],
    routes: [
      { num:'33', color:'#ea580c', name:'Bus 33 — Long Biên → Cầu Giấy', via:'Long Biên · Nhật Tân · Tây Hồ · Cầu Giấy', freq:'15 phút' },
      { num:'45', color:'#0891b2', name:'Bus 45 — Cầu Giấy → Nội Bài', via:'Cầu Giấy · Tây Hồ · Nhật Tân · Nội Bài', freq:'30 phút' },
    ],
  },
  {
    name: 'Ba Đình / Lăng Bác', lat: 21.0353, lng: 105.8340,
    keywords: ['ba đình','ba dinh','lăng','lang bac','hồ chí minh','ho chi minh','độc lập'],
    routes: [
      { num:'22A', color:'#7c3aed', name:'Bus 22A — Kim Mã → Bắc Thăng Long', via:'Kim Mã · Liễu Giai · Ba Đình · Tây Hồ', freq:'20 phút' },
      { num:'09', color:'#16a34a', name:'Bus 09 — Cầu Giấy → Bờ Hồ', via:'Nguyễn Chí Thanh · Ba Đình · Giảng Võ · Bờ Hồ', freq:'10 phút' },
    ],
  },
  {
    name: 'Văn Miếu / Đống Đa', lat: 21.0279, lng: 105.8357,
    keywords: ['văn miếu','van mieu','quốc tử giám','quoc tu giam','đống đa','dong da','ô chợ dừa'],
    routes: [
      { num:'09', color:'#16a34a', name:'Bus 09 — Cầu Giấy → Bờ Hồ', via:'Nguyễn Chí Thanh · Giảng Võ · Khâm Thiên · Bờ Hồ', freq:'10 phút' },
      { num:'32', color:'#0891b2', name:'Bus 32 — Giáp Bát → Nhổn', via:'Giáp Bát · Kim Liên · Đống Đa · Kim Mã', freq:'10 phút' },
    ],
  },
  {
    name: 'Thanh Xuân / Giáp Bát', lat: 20.9900, lng: 105.8190,
    keywords: ['thanh xuân','thanh xuan','nguyễn trãi','nguyen trai','giáp bát','giap bat'],
    routes: [
      { num:'32', color:'#0891b2', name:'Bus 32 — Nhổn → Giáp Bát', via:'Nhổn · Kim Mã · Nguyễn Trãi · Giáp Bát', freq:'10 phút' },
      { num:'26', color:'#7c3aed', name:'Bus 26 — Long Biên → Yên Nghĩa', via:'Long Biên · Giảng Võ · Nguyễn Trãi · Yên Nghĩa', freq:'15 phút' },
    ],
  },
];

function findBuses(toLat, toLng, toNameRaw, drivingKm, drivingMin, shortFrom, shortDest) {
  const q = toNameRaw.toLowerCase();
  let zone = BUS_ZONES.find(z => z.keywords.some(k => q.includes(k)));
  if (!zone) {
    zone = BUS_ZONES.map(z => ({ ...z, dist: hav(toLat, toLng, z.lat, z.lng) }))
                    .sort((a, b) => a.dist - b.dist)[0];
  }
  const busT = Math.round(drivingMin * 1.9 + 7);
  if (!zone) return [];

  return zone.routes.slice(0, 2).map((b, idx) => {
    const timeMin = Math.max(10, busT + idx * 3);
    return {
      id: `bus-${b.num}`, mode: 'bus',
      badges: [{ text: b.num, color: b.color }],
      title: b.name, name: b.name,
      sub: `${shortFrom} → ${shortDest}`, via: b.via,
      totalTimeMin: timeMin, totalTime: timeMin + ' ph',
      cost: '9.000đ', transfers: 0, walkDist: '0.5 km',
      savings: `Vé chỉ 9.000đ · Tần suất ${b.freq}`,
      gradient: `linear-gradient(135deg,${b.color},${b.color}bb)`,
      summary: { time: String(timeMin), cost: '9.000đ', transfers: '0', walk: '0.5 km' },
      strip: [
        { ico:'🚶', bg:'#f0fdf4', dur:'5 ph' },
        { ico: b.num, bg: b.color, dur: (timeMin - 10) + ' ph', isLabel: true },
        { ico:'🚶', bg:'#f0fdf4', dur:'5 ph' },
      ],
      steps: [
        step('🚶','#f0fdf4','#15803d','Đi bộ đến trạm xe buýt','~300m từ vị trí của bạn',5,'🚶 5 ph · 0.3 km','#d1fae5'),
        step(b.num, b.color,'#fff', b.name, b.via, timeMin-10, `🚌 ${timeMin-10} ph · 9.000đ · ${b.freq}`, b.color+'55', true),
        step('🚶','#f0fdf4','#15803d',`Đi bộ đến ${shortDest}`,'~200m từ điểm dừng cuối',5,'🚶 5 ph · 0.2 km','#d1fae5'),
        step('🏁','#fee2e2','#b91c1c',`Đến ${shortDest}`,'',0,'🏁 Điểm đến cuối',null),
      ],
      fare: [{ l:`Bus ${b.num} (flat rate)`, v:'9.000đ' }, { l:'Tổng cộng', v:'9.000đ', total:true }],
      tips: { bg:'linear-gradient(135deg,#eff6ff,#dbeafe)', border:'#bfdbfe', c:'#1d4ed8',
        txt:`• Bus ${b.num}: tần suất ${b.freq} · Tra giờ thực tế tại <b>busmap.vn</b><br>• Vé: 9.000đ/lượt · Thẻ tháng: 100.000đ không giới hạn<br>• Lộ trình: ${b.via}` },
    };
  });
}

async function geocodeAddr(q) {
  if (/v[iị] tr[ií]|hi[eệ]n t[aạ]i/i.test(q)) return [21.0282, 105.8355];
  const coord = q.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);
  if (coord) return [parseFloat(coord[1]), parseFloat(coord[2])]; /* GPS coords passed directly */
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q + ', Hà Nội, Việt Nam')}&format=json&limit=1&countrycodes=vn`;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'SmartMove-Hanoi/1.0 (dreamnguyen1997@gmail.com)' } });
    const d = await r.json();
    return d.length ? [parseFloat(d[0].lat), parseFloat(d[0].lon)] : null;
  } catch { return null; }
}

/* ── API: GET /api/transit ── */
app.get('/api/transit', async (req, res) => {
  const { from = '149 Giảng Võ', to, mode = 'combine' } = req.query;
  if (!to) return res.status(400).json({ error: 'Missing destination' });

  const [geoFrom, geoTo] = await Promise.all([geocodeAddr(from), geocodeAddr(to)]);
  if (!geoFrom) return res.json({ error: 'Không tìm thấy điểm xuất phát. Hãy thử địa chỉ cụ thể hơn.' });
  if (!geoTo)   return res.json({ error: 'Không tìm thấy điểm đến. Hãy thử địa chỉ cụ thể hơn.' });

  const [fromLat, fromLng] = geoFrom;
  const [toLat, toLng]     = geoTo;

  /* driving baseline */
  let drivingKm = 5, drivingMin = 20;
  try {
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=false`);
    const d = await r.json();
    if (d.routes?.length) { drivingKm = d.routes[0].distance/1000; drivingMin = d.routes[0].duration/60; }
  } catch {}

  const isAirport = /nội bài|sân bay|noi bai|airport/i.test(to);
  const shortDest = to.length > 22 ? to.slice(0,22)+'…' : to;
  const shortFrom = from.length > 22 ? from.slice(0,22)+'…' : from;
  const MAX_WALK  = 2.0; /* km */

  const routes = [];

  if (isAirport) {
    /* Airport: Bus 86 express + Metro combo */
    routes.push({
      id:'airport-bus86', mode:'bus',
      badges:[{text:'86',color:'#0891b2'}],
      title:'Bus 86 — Nội Bài Express', name:'Bus 86 — Nội Bài Express',
      sub:`${shortFrom} → Sân bay Nội Bài`, via:'Bến xe Mỹ Đình → Không dừng → T1/T2',
      totalTimeMin:95, totalTime:'~95 ph', cost:'9.000đ', transfers:0, walkDist:'0.3 km',
      savings:'Rẻ nhất · Không dừng dọc đường',
      gradient:'linear-gradient(135deg,#0891b2,#0e7490)',
      summary:{time:'95',cost:'9.000đ',transfers:'0',walk:'0.3 km'},
      strip:[{ico:'🚶',bg:'#f0fdf4',dur:'5 ph'},{ico:'86',bg:'#0891b2',dur:'85 ph',isLabel:true}],
      steps:[
        step('🚶','#f0fdf4','#15803d','Đi bộ / đi đến Bến xe Mỹ Đình','Xuất phát sớm 15 phút trước giờ xe chạy',5,'🚶 5 ph · 0.3 km','#d1fae5'),
        step('86','#0891b2','#fff','Bus 86 — Nội Bài Airport Express','Mỹ Đình → Sân bay T1/T2 · Không dừng · Mỗi 30 phút',85,'🚌 85 ph · 9.000đ · Không dừng','#bae6fd',true),
        step('✈️','#fee2e2','#b91c1c','Đến Sân bay Nội Bài','Nhà ga T1 (nội địa) · T2 (quốc tế)',0,'🏁 Điểm đến cuối',null),
      ],
      fare:[{l:'Bus 86 Airport Express',v:'9.000đ'},{l:'Tổng cộng',v:'9.000đ',total:true}],
      tips:{bg:'linear-gradient(135deg,#eff6ff,#dbeafe)',border:'#bfdbfe',c:'#1d4ed8',
        txt:'• Bus 86 chạy 05:00–23:00 · Mỗi 30 phút<br>• Đến sớm 2h (nội địa) / 3h (quốc tế) trước giờ bay<br>• Mua vé trực tiếp trên xe'},
    });
    routes.push({
      id:'airport-metro-bus', mode:'combine',
      badges:[{text:'2A',color:'#16a34a'},{text:'86',color:'#0891b2'}],
      title:'Metro 2A + Bus 86', name:'Metro 2A + Bus 86',
      sub:`${shortFrom} → Sân bay Nội Bài`, via:'Chuyển tại Ga Thượng Đình → Bus 86',
      totalTimeMin:100, totalTime:'~100 ph', cost:'24.000đ', transfers:1, walkDist:'0.8 km',
      savings:'Tiết kiệm ~170.000đ so với taxi',
      gradient:'linear-gradient(135deg,#16a34a,#0891b2)',
      summary:{time:'100',cost:'24.000đ',transfers:'1',walk:'0.8 km'},
      strip:[{ico:'🚶',bg:'#f0fdf4',dur:'8 ph'},{ico:'2A',bg:'#16a34a',dur:'22 ph',isLabel:true},{ico:'🔄',bg:'#fef3c7',dur:'5 ph'},{ico:'86',bg:'#0891b2',dur:'55 ph',isLabel:true}],
      steps:[
        step('🚶','#f0fdf4','#15803d','Đi bộ đến Ga Cát Linh','Từ điểm xuất phát ~400m',8,'🚶 8 ph · 0.4 km','#d1fae5'),
        step('2A','#16a34a','#fff','Metro 2A — hướng Yên Nghĩa','Cát Linh → Thượng Đình · 4 ga',22,'🚇 22 ph · 15.000đ · 4 ga','#16a34a55',true),
        step('🔄','#fef3c7','#a16207','Chuyển tại Ga Thượng Đình','Ra cổng A → Bến xe buýt 120m',5,'⏱ Chờ ~5 phút','#fde68a'),
        step('86','#0891b2','#fff','Bus 86 — Nội Bài Airport Express','Thượng Đình → Sân bay T1/T2 · Không dừng',55,'🚌 55 ph · 9.000đ · Không dừng','#bae6fd',true),
        step('✈️','#fee2e2','#b91c1c','Đến Sân bay Nội Bài','Nhà ga T1/T2 · Theo biển Departures',0,'🏁 Điểm đến cuối',null),
      ],
      fare:[{l:'Metro 2A',v:'15.000đ'},{l:'Bus 86',v:'9.000đ'},{l:'Tổng cộng',v:'24.000đ',total:true}],
      tips:{bg:'linear-gradient(135deg,#f0fdf4,#dcfce7)',border:'#bbf7d0',c:'#15803d',
        txt:'• Metro 2A: 05:30–22:00 · Bus 86: 05:00–23:00<br>• Đặt vé Metro bằng thẻ từ hoặc QR tại cổng<br>• Thẻ 10 lượt Metro: 120.000đ'},
    });
  } else {
    /* General Hanoi destinations */
    const near2A_from = nearestOnLine(fromLat, fromLng, '2A');
    const near2A_to   = nearestOnLine(toLat,   toLng,   '2A');
    const near3_from  = nearestOnLine(fromLat, fromLng, '3');
    const near3_to    = nearestOnLine(toLat,   toLng,   '3');

    const seen = new Set();
    const tryRoute = (fSt, tSt) => {
      if (!fSt || !tSt) return;
      if (fSt.dist > MAX_WALK || tSt.dist > MAX_WALK) return;
      if (fSt.line === tSt.line && Math.abs(fSt.order - tSt.order) < 1) return;
      const r = buildRoute(fSt, tSt, fSt.dist, tSt.dist, shortFrom, shortDest);
      if (r && !seen.has(r.id)) { seen.add(r.id); routes.push(r); }
    };

    tryRoute(near2A_from, near2A_to);   /* Metro 2A direct */
    tryRoute(near3_from,  near3_to);    /* Metro 3 direct */
    tryRoute(near3_from,  near2A_to);   /* Metro 3 → 2A via Cát Linh */
    tryRoute(near2A_from, near3_to);    /* Metro 2A → 3 via Cát Linh */

    findBuses(toLat, toLng, to, drivingKm, drivingMin, shortFrom, shortDest)
      .forEach(r => { if (!seen.has(r.id)) { seen.add(r.id); routes.push(r); } });
    routes.sort((a, b) => a.totalTimeMin - b.totalTimeMin);
  }

  if (!routes.length)
    return res.json({ error: 'Không tìm thấy hành trình phù hợp.' });

  res.json({
    origin:  { name: from,  lat: fromLat, lng: fromLng },
    dest:    { name: to,    lat: toLat,   lng: toLng },
    driving: { km: drivingKm.toFixed(1), min: Math.round(drivingMin) },
    routes,
  });
});

/* ─────────────────────────────────────────────────────────── */

app.listen(PORT, () => {
  console.log(`SmartMove running → http://localhost:${PORT}`);
});
