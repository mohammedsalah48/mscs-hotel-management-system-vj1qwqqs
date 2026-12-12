/* الحالة والتخزين وربط الشاشة */
var DB = { rooms: [], guests: [], bookings: [] };
var STORE_KEY = 'mscs_hotel_v1';

function uid(prefix) { return prefix + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); }
function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function money(n) { return Number(n || 0).toLocaleString('en-US') + ' ج.م'; }
function val(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }

function todayISO() { return isoOf(new Date()); }
function tomorrowISO() { var d = new Date(); d.setDate(d.getDate() + 1); return isoOf(d); }
function isoOf(d) {
  var m = String(d.getMonth() + 1); if (m.length < 2) m = '0' + m;
  var day = String(d.getDate()); if (day.length < 2) day = '0' + day;
  return d.getFullYear() + '-' + m + '-' + day;
}

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch (e) { /* التخزين مش متاح */ }
}

function load() {
  var raw = null;
  try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
  if (raw) {
    try {
      var data = JSON.parse(raw);
      if (data && data.rooms && data.guests && data.bookings) { DB = data; return true; }
    } catch (e) { /* البيانات تالفة، هنبدأ من جديد */ }
  }
  return false;
}

function seed() {
  DB = {
    rooms: [
      { id: 'R-101', number: '101', type: 'single', price: 700, status: 'free' },
      { id: 'R-102', number: '102', type: 'double', price: 1100, status: 'free' },
      { id: 'R-103', number: '103', type: 'double', price: 1100, status: 'free' },
      { id: 'R-201', number: '201', type: 'suite', price: 1900, status: 'free' },
      { id: 'R-202', number: '202', type: 'single', price: 750, status: 'free' }
    ],
    guests: [
      { id: 'G-1', name: 'أحمد محمود', phone: '01001234567', notes: 'يفضل دور عالي' },
      { id: 'G-2', name: 'منى عبد الله', phone: '01109876543', notes: 'وصول متأخر' }
    ],
    bookings: []
  };
  save();
}

function toast(msg, bad) {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = 'toast' + (bad ? ' bad' : '');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () { el.className = 'toast hidden'; }, 3200);
}

function renderAll() {
  renderDashboard();
  renderRooms();
  renderGuests();
  renderBookings();
}

function switchTab(name) {
  ['rooms', 'guests', 'bookings'].forEach(function (t) {
    var panel = document.getElementById('panel-' + t);
    if (panel) panel.className = 'panel' + (t === name ? '' : ' hidden');
  });
  var tabs = document.querySelectorAll('.tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].className = 'tab' + (tabs[i].getAttribute('data-tab') === name ? ' active' : '');
  }
}

function init() {
  if (!load()) seed();
  var label = document.getElementById('today-label');
  if (label) label.textContent = 'النهاردة ' + todayISO();
  var tabs = document.querySelectorAll('.tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].onclick = function (e) { switchTab(e.currentTarget.getAttribute('data-tab')); };
  }
  renderAll();
  switchTab('rooms');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
