/* النزلاء: عرض وإضافة وتعديل */
function guestById(id) {
  for (var i = 0; i < DB.guests.length; i++) { if (DB.guests[i].id === id) return DB.guests[i]; }
  return null;
}

function renderGuests() {
  var host = document.getElementById('panel-guests');
  if (!host) return;
  var rows = DB.guests.length ? DB.guests.map(function (g) {
    var active = DB.bookings.filter(function (b) { return b.guestId === g.id && b.status !== 'cancelled' && b.status !== 'out'; }).length;
    return '<tr>' +
      '<td>' + esc(g.name) + '</td>' +
      '<td>' + esc(g.phone || '—') + '</td>' +
      '<td>' + esc(g.notes || '—') + '</td>' +
      '<td>' + (active ? active + ' حجز' : '—') + '</td>' +
      '<td class="row-actions"><button class="btn ghost sm" data-guest-edit="' + esc(g.id) + '">تعديل</button></td>' +
      '</tr>';
  }).join('') : '<tr><td colspan="5" class="empty">مفيش نزلاء لسه.</td></tr>';

  host.innerHTML =
    '<h2>النزلاء</h2>' +
    '<p class="sub">' + DB.guests.length + ' نزيل مسجل</p>' +
    '<div class="grid">' +
      '<div><label>الاسم</label><input id="guest-name" placeholder="أحمد محمود"></div>' +
      '<div><label>التليفون</label><input id="guest-phone" placeholder="01000000000"></div>' +
      '<div><label>ملاحظات</label><input id="guest-notes" placeholder="يفضل دور عالي"></div>' +
      '<div style="display:flex;align-items:flex-end"><button class="btn" id="guest-add">إضافة نزيل</button></div>' +
    '</div>' +
    '<table><thead><tr><th>الاسم</th><th>التليفون</th><th>ملاحظات</th><th>حجوزات</th><th>إجراءات</th></tr></thead><tbody>' + rows + '</tbody></table>';

  document.getElementById('guest-add').onclick = function () {
    var name = val('guest-name');
    if (!name) { toast('اكتب اسم النزيل', true); return; }
    DB.guests.push({ id: uid('G'), name: name, phone: val('guest-phone'), notes: val('guest-notes') });
    save(); renderAll(); toast('اتضاف النزيل ' + name);
  };

  host.querySelectorAll('[data-guest-edit]').forEach(function (b) {
    b.onclick = function () {
      var g = guestById(b.getAttribute('data-guest-edit'));
      if (!g) return;
      var name = prompt('اسم النزيل', g.name);
      if (name === null) return;
      if (!name.trim()) { toast('الاسم مينفعش يبقى فاضي', true); return; }
      var phone = prompt('التليفون', g.phone || '');
      g.name = name.trim();
      if (phone !== null) g.phone = phone.trim();
      save(); renderAll(); toast('اتحدّث بيانات النزيل');
    };
  });
}
