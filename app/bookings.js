/* الحجوزات: حساب الليالي والسعر، ومنع التعارض */
function nightsBetween(inDate, outDate) {
  var a = Date.parse(inDate + 'T00:00:00Z');
  var b = Date.parse(outDate + 'T00:00:00Z');
  if (isNaN(a) || isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

function bookingTotal(room, inDate, outDate) {
  var n = nightsBetween(inDate, outDate);
  if (n <= 0 || !room) return { nights: 0, total: 0 };
  return { nights: n, total: n * Number(room.price || 0) };
}

function bookingOverlaps(roomId, inDate, outDate, ignoreId) {
  for (var i = 0; i < DB.bookings.length; i++) {
    var b = DB.bookings[i];
    if (b.id === ignoreId || b.roomId !== roomId) continue;
    if (b.status === 'cancelled' || b.status === 'out') continue;
    if (inDate < b.outDate && b.inDate < outDate) return b;
  }
  return null;
}

function bookingStatusLabel(b) {
  if (b.status === 'in') return 'نازل';
  if (b.status === 'out') return 'خرج';
  if (b.status === 'cancelled') return 'ملغي';
  return b.inDate < todayISO() ? 'متأخر عن الوصول' : 'محجوز';
}

function renderBookings() {
  var host = document.getElementById('panel-bookings');
  if (!host) return;
  var roomOpts = DB.rooms.slice().sort(function (a, b) { return String(a.number).localeCompare(String(b.number), 'en', { numeric: true }); })
    .map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.number) + ' · ' + esc(roomTypeLabel(r.type)) + ' · ' + money(r.price) + '</option>'; }).join('');
  var guestOpts = DB.guests.map(function (g) { return '<option value="' + esc(g.id) + '">' + esc(g.name) + '</option>'; }).join('');

  var list = DB.bookings.slice().sort(function (a, b) { return a.inDate < b.inDate ? 1 : -1; });
  var rows = list.length ? list.map(function (b) {
    var room = roomById(b.roomId);
    var guest = guestById(b.guestId);
    var actions = '';
    if (b.status === 'booked') {
      actions = '<button class="btn ok sm" data-bk-in="' + esc(b.id) + '">تسجيل وصول</button>' +
                '<button class="btn bad sm" data-bk-cancel="' + esc(b.id) + '">إلغاء</button>';
    } else if (b.status === 'in') {
      actions = '<button class="btn sm" data-bk-out="' + esc(b.id) + '">تسجيل خروج</button>';
    }
    return '<tr>' +
      '<td>' + esc(guest ? guest.name : '—') + '</td>' +
      '<td>' + esc(room ? room.number : '—') + '</td>' +
      '<td>' + esc(b.inDate) + '</td>' +
      '<td>' + esc(b.outDate) + '</td>' +
      '<td>' + b.nights + '</td>' +
      '<td>' + money(b.total) + '</td>' +
      '<td><span class="pill ' + (b.status === 'in' ? 'busy' : b.status === 'booked' ? 'free' : 'clean') + '">' + bookingStatusLabel(b) + '</span></td>' +
      '<td class="row-actions">' + actions + '</td>' +
      '</tr>';
  }).join('') : '<tr><td colspan="8" class="empty">مفيش حجوزات لسه.</td></tr>';

  host.innerHTML =
    '<h2>الحجوزات</h2>' +
    '<p class="sub">السعر بيتحسب من الليالي تلقائياً، والحجز المتعارض على نفس الغرفة بيترفض</p>' +
    '<div class="grid">' +
      '<div><label>النزيل</label><select id="bk-guest">' + guestOpts + '</select></div>' +
      '<div><label>الغرفة</label><select id="bk-room">' + roomOpts + '</select></div>' +
      '<div><label>تاريخ الوصول</label><input id="bk-in" type="date" value="' + todayISO() + '"></div>' +
      '<div><label>تاريخ الخروج</label><input id="bk-out" type="date" value="' + tomorrowISO() + '"></div>' +
      '<div><label>الليالي</label><input id="bk-nights" value="1" readonly></div>' +
      '<div><label>الإجمالي</label><input id="bk-total" value="0" readonly></div>' +
      '<div style="display:flex;align-items:flex-end"><button class="btn" id="bk-add">حجز</button></div>' +
    '</div>' +
    '<table><thead><tr><th>النزيل</th><th>الغرفة</th><th>من</th><th>إلى</th><th>ليالي</th><th>الإجمالي</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>' + rows + '</tbody></table>';

  var inEl = document.getElementById('bk-in');
  var outEl = document.getElementById('bk-out');
  var roomEl = document.getElementById('bk-room');
  function refreshQuote() {
    var room = roomById(roomEl.value);
    var q = bookingTotal(room, inEl.value, outEl.value);
    document.getElementById('bk-nights').value = String(q.nights);
    document.getElementById('bk-total').value = String(q.total);
  }
  inEl.onchange = refreshQuote; outEl.onchange = refreshQuote; roomEl.onchange = refreshQuote;
  refreshQuote();

  document.getElementById('bk-add').onclick = function () {
    var guestId = val('bk-guest');
    var roomId = val('bk-room');
    var inDate = val('bk-in');
    var outDate = val('bk-out');
    if (!guestId || !roomId) { toast('اختار نزيل وغرفة الأول', true); return; }
    var room = roomById(roomId);
    var q = bookingTotal(room, inDate, outDate);
    if (q.nights <= 0) { toast('تاريخ الخروج لازم يكون بعد الوصول', true); return; }
    var clash = bookingOverlaps(roomId, inDate, outDate, null);
    if (clash) {
      var who = guestById(clash.guestId);
      toast('الغرفة ' + room.number + ' محجوزة في نفس المدة لـ ' + (who ? who.name : 'نزيل') + ' (' + clash.inDate + ' إلى ' + clash.outDate + ')', true);
      return;
    }
    DB.bookings.push({ id: uid('B'), guestId: guestId, roomId: roomId, inDate: inDate, outDate: outDate, nights: q.nights, total: q.total, status: 'booked', createdAt: new Date().toISOString() });
    save(); renderAll(); toast('اتعمل الحجز: ' + q.nights + ' ليلة بإجمالي ' + money(q.total));
  };

  host.querySelectorAll('[data-bk-in]').forEach(function (btn) {
    btn.onclick = function () {
      var b = DB.bookings.filter(function (x) { return x.id === btn.getAttribute('data-bk-in'); })[0];
      if (!b) return;
      var room = roomById(b.roomId);
      if (room) room.status = 'busy';
      b.status = 'in'; save(); renderAll(); toast('اتسجل وصول ' + (guestById(b.guestId) || {}).name);
    };
  });

  host.querySelectorAll('[data-bk-out]').forEach(function (btn) {
    btn.onclick = function () {
      var b = DB.bookings.filter(function (x) { return x.id === btn.getAttribute('data-bk-out'); })[0];
      if (!b) return;
      var room = roomById(b.roomId);
      if (room) room.status = 'clean';
      b.status = 'out'; b.outAt = todayISO(); save(); renderAll();
      toast('اتسجل خروج · الغرفة ' + (room ? room.number : '') + ' بقت تنظيف');
    };
  });

  host.querySelectorAll('[data-bk-cancel]').forEach(function (btn) {
    btn.onclick = function () {
      var b = DB.bookings.filter(function (x) { return x.id === btn.getAttribute('data-bk-cancel'); })[0];
      if (!b) return;
      b.status = 'cancelled'; save(); renderAll(); toast('الحجز اتلغى');
    };
  });
}
