/* الغرف: عرض وإضافة وتعديل وحذف */
var ROOM_TYPES = { single: 'فردية', double: 'مزدوجة', suite: 'جناح' };
var ROOM_STATUS = { free: 'متاحة', busy: 'مشغولة', clean: 'تنظيف' };

function roomTypeLabel(t) { return ROOM_TYPES[t] || t; }

function roomById(id) {
  for (var i = 0; i < DB.rooms.length; i++) { if (DB.rooms[i].id === id) return DB.rooms[i]; }
  return null;
}

function roomIsOccupied(roomId) {
  var today = todayISO();
  for (var i = 0; i < DB.bookings.length; i++) {
    var b = DB.bookings[i];
    if (b.roomId !== roomId || b.status === 'cancelled' || b.status === 'out') continue;
    if (b.status === 'in') return true;
    if (b.inDate <= today && today < b.outDate) return true;
  }
  return false;
}

function roomCurrentStatus(room) {
  if (roomIsOccupied(room.id)) return 'busy';
  return room.status === 'clean' ? 'clean' : 'free';
}

function renderRooms() {
  var host = document.getElementById('panel-rooms');
  if (!host) return;
  var rows = DB.rooms.slice().sort(function (a, b) { return String(a.number).localeCompare(String(b.number), 'en', { numeric: true }); });
  var body = rows.length ? rows.map(function (r) {
    var st = roomCurrentStatus(r);
    return '<tr>' +
      '<td>' + esc(r.number) + '</td>' +
      '<td>' + esc(roomTypeLabel(r.type)) + '</td>' +
      '<td>' + money(r.price) + '</td>' +
      '<td><span class="pill ' + (st === 'busy' ? 'busy' : st === 'clean' ? 'clean' : 'free') + '">' + ROOM_STATUS[st] + '</span></td>' +
      '<td class="row-actions">' +
        '<button class="btn ghost sm" data-room-edit="' + esc(r.id) + '">تعديل</button>' +
        (st === 'clean' ? '<button class="btn ghost sm" data-room-ready="' + esc(r.id) + '">خلصت تنظيف</button>' : '') +
        '<button class="btn bad sm" data-room-del="' + esc(r.id) + '">حذف</button>' +
      '</td></tr>';
  }).join('') : '<tr><td colspan="5" class="empty">مفيش غرف لسه. ضيف أول غرفة من فوق.</td></tr>';

  host.innerHTML =
    '<h2>الغرف</h2>' +
    '<p class="sub">' + DB.rooms.length + ' غرفة مسجلة · المتاح بيتحسب من الحجوزات الفعلية</p>' +
    '<div class="grid">' +
      '<div><label>رقم الغرفة</label><input id="room-number" placeholder="101"></div>' +
      '<div><label>النوع</label><select id="room-type"><option value="single">فردية</option><option value="double">مزدوجة</option><option value="suite">جناح</option></select></div>' +
      '<div><label>السعر لليلة</label><input id="room-price" type="number" min="0" step="50" placeholder="900"></div>' +
      '<div style="display:flex;align-items:flex-end"><button class="btn" id="room-add">إضافة غرفة</button></div>' +
    '</div>' +
    '<table><thead><tr><th>الرقم</th><th>النوع</th><th>السعر/ليلة</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>' + body + '</tbody></table>';

  document.getElementById('room-add').onclick = function () {
    var number = val('room-number');
    var type = val('room-type');
    var price = Number(val('room-price'));
    if (!number) { toast('اكتب رقم الغرفة', true); return; }
    if (!(price > 0)) { toast('السعر لازم يكون أكبر من صفر', true); return; }
    var dup = DB.rooms.some(function (r) { return String(r.number) === String(number); });
    if (dup) { toast('فيه غرفة بنفس الرقم ' + number, true); return; }
    DB.rooms.push({ id: uid('R'), number: String(number), type: type, price: price, status: 'free' });
    save(); renderAll(); toast('اتضافت الغرفة ' + number);
  };

  host.querySelectorAll('[data-room-del]').forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-room-del');
      if (roomIsOccupied(id)) { toast('الغرفة مشغولة، مقدرش أحذفها', true); return; }
      var hasFuture = DB.bookings.some(function (x) { return x.roomId === id && x.status !== 'cancelled' && x.status !== 'out'; });
      if (hasFuture) { toast('عليها حجز قادم، الغِ الحجز الأول', true); return; }
      DB.rooms = DB.rooms.filter(function (r) { return r.id !== id; });
      save(); renderAll(); toast('الغرفة اتحذفت');
    };
  });

  host.querySelectorAll('[data-room-ready]').forEach(function (b) {
    b.onclick = function () {
      var r = roomById(b.getAttribute('data-room-ready'));
      if (!r) return;
      r.status = 'free'; save(); renderAll(); toast('الغرفة ' + r.number + ' بقت متاحة');
    };
  });

  host.querySelectorAll('[data-room-edit]').forEach(function (b) {
    b.onclick = function () {
      var r = roomById(b.getAttribute('data-room-edit'));
      if (!r) return;
      var price = prompt('السعر الجديد لليلة للغرفة ' + r.number, String(r.price));
      if (price === null) return;
      var n = Number(price);
      if (!(n > 0)) { toast('السعر غير صالح', true); return; }
      r.price = n; save(); renderAll(); toast('اتحدّث سعر الغرفة ' + r.number);
    };
  });
}
