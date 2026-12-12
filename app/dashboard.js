/* لوحة المتابعة: إشغال الآن، وصول اليوم، مغادرة اليوم، إيراد الشهر */
function statsNow() {
  var today = todayISO();
  var month = today.slice(0, 7);
  var total = DB.rooms.length;
  var occupied = DB.rooms.filter(function (r) { return roomIsOccupied(r.id); }).length;
  var clean = DB.rooms.filter(function (r) { return !roomIsOccupied(r.id) && r.status === 'clean'; }).length;
  var arrivals = DB.bookings.filter(function (b) { return (b.status === 'booked' || b.status === 'in') && b.inDate === today; }).length;
  var departures = DB.bookings.filter(function (b) { return b.status === 'in' && b.outDate === today; }).length;
  var revenue = DB.bookings.filter(function (b) {
    if (b.status === 'cancelled') return false;
    var ref = b.status === 'out' ? (b.outAt || b.outDate) : b.inDate;
    return String(ref).slice(0, 7) === month;
  }).reduce(function (n, b) { return n + Number(b.total || 0); }, 0);
  var active = DB.bookings.filter(function (b) { return b.status === 'booked' || b.status === 'in'; }).length;
  return { total: total, occupied: occupied, free: total - occupied - clean, clean: clean, arrivals: arrivals, departures: departures, revenue: revenue, active: active };
}

function renderDashboard() {
  var host = document.getElementById('app');
  if (!host) return;
  var s = statsNow();
  var rate = s.total ? Math.round((s.occupied / s.total) * 100) : 0;
  host.innerHTML =
    kpi(s.occupied + ' / ' + s.total, 'غرف مشغولة الآن · إشغال ' + rate + '%') +
    kpi(String(s.free), 'غرف متاحة') +
    kpi(String(s.clean), 'غرف تحت التنظيف') +
    kpi(String(s.arrivals), 'وصول اليوم') +
    kpi(String(s.departures), 'مغادرة اليوم') +
    kpi(money(s.revenue), 'إيراد الشهر (حجوزات غير ملغاة)');
}

function kpi(n, label) {
  return '<div class="kpi"><div class="n">' + esc(n) + '</div><div class="l">' + esc(label) + '</div></div>';
}
