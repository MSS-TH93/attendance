// หน้าลาและปฏิทิน
document.head.insertAdjacentHTML('beforeend', '<style>#more select,#more textarea,#more input{box-sizing:border-box;width:100%;padding:12px;margin:4px 0;font:18px system-ui}#more label{display:block;text-align:left}#more .card{background:#fff;border-radius:10px;padding:12px;margin:8px 0;text-align:left;white-space:pre-line}</style>');
const more = document.body.appendChild(document.createElement('div'));
more.id = 'more';
more.hidden = true;
const el = (tag, text, parent, props) => parent.appendChild(Object.assign(document.createElement(tag), {textContent: text}, props));
const nav = el('div', '', more);
const box = el('div', '', more);

async function safe(fn, button) {
  $('msg').textContent = '';
  if (button) button.disabled = true;
  try { await fn(); } catch (e) { $('msg').textContent = e.message; }
  if (button) button.disabled = false;
}
const btn = (text, parent, fn) => { const b = el('button', text, parent); b.onclick = () => safe(fn, b); return b; };

async function send(text) {
  try {
    await liff.sendMessages([{type: 'text', text: text + '\nhttps://liff.line.me/' + LIFF_ID}]);
    alert('ส่งเข้าแชทแล้ว');
  } catch (e) {
    alert('บันทึกแล้ว แต่ส่งข้อความไม่ได้ กรุณาเปิดจากลิงก์ในกลุ่ม หรือแจ้งในกลุ่มเอง');
  }
}

function field(label, tag, parent, options, props) {
  const l = el('label', label, parent);
  const f = el(tag, '', l, props);
  (options || []).forEach(o => el('option', o[1], f, {value: o[0]}));
  return f;
}

async function leavePage() {
  const d = await api('leaveInfo');
  box.textContent = '';
  if (!d.boss) {
    el('div', Object.entries(d.left).map(([t, h]) => t + ' เหลือ ' + h / 8 + ' วัน').join('\n'), box, {className: 'card'});
    const type = field('ประเภท', 'select', box, ['ลาป่วย', 'ลากิจ', 'ลาพักร้อน'].map(x => [x, x]));
    const from = field('วันเริ่ม', 'input', box, null, {type: 'date'});
    const to = field('วันสิ้นสุด', 'input', box, null, {type: 'date'});
    const hours = field('จำนวนชั่วโมง (ลาวันเดียว)', 'select', box, Array.from({length: 16}, (_, i) => [(i + 1) / 2, (i + 1) / 2 + ' ชม.']));
    const times = [];
    for (let m = 480; m < 1020; m += 30) {
      const t = String(Math.floor(m / 60)).padStart(2, '0') + ':' + (m % 60 ? '30' : '00');
      times.push([t, t]);
    }
    const time = field('เวลาเริ่ม (ถ้าลาไม่เต็มวัน)', 'select', box, times);
    hours.value = 8;
    from.onchange = () => to.value = from.value;
    const reason = field('เหตุผล', 'textarea', box);
    btn('ยื่นใบลา', box, async () => {
      const r = await api('leaveAdd', {type: type.value, from: from.value, to: to.value, hours: hours.value, time: time.value, reason: reason.value});
      await send(r.notice);
      await leavePage();
    });
  }
  el('h3', d.boss ? 'รออนุมัติ' : 'ประวัติการลา', box);
  if (!d.list.length) el('p', 'ไม่มีรายการ', box);
  d.list.forEach(x => {
    const c = el('div', x.name + ' | ' + x.type + '\n' + x.from + ' ถึง ' + x.to + ' | ' + x.hours + ' ชม. เริ่ม ' + x.time + '\nเหตุผล: ' + (x.reason || '-') + '\n' + x.status, box, {className: 'card'});
    if (d.boss) [['อนุมัติ', true], ['ไม่อนุมัติ', false]].forEach(([label, ok]) => btn(label, c, async () => {
      if (!confirm(label + ' ใบลาของ ' + x.name + '?')) return;
      const r = await api('leaveDecide', {id: x.id, ok});
      await send(r.notice);
      await leavePage();
    }));
  });
}

async function calendarPage(month) {
  month = month || new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Bangkok'}).slice(0, 7);
  const d = await api('calendar', {month});
  box.textContent = '';
  const pick = field('เดือน', 'input', box, null, {type: 'month', value: month});
  pick.onchange = () => safe(() => calendarPage(pick.value));
  const lines = d.events.map(([date, text]) => Number(date.slice(8)) + '/' + Number(date.slice(5, 7)) + ' ' + text);
  const text = lines.join('\n') || 'ไม่มีวันหยุดหรือวันลา';
  el('div', text, box, {className: 'card'});
  btn('ส่งปฏิทินเดือนนี้เข้าแชท', box, () => send('📅 ปฏิทิน ' + month + '\n' + text));
}

btn('ใบลา', nav, leavePage);
btn('ปฏิทินวันหยุดและวันลา', nav, () => calendarPage());

const oldShow = show, oldRun = run;
show = s => { oldShow(s); if (s.state === 'ok' || s.state === 'exec') more.hidden = false; };
run = async task => { await oldRun(task); nav.querySelectorAll('button').forEach(b => b.disabled = false); };
