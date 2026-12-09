// ================= БАГШИЙН ЭРЭМБЭ (index.js болон admin.js-д ИЖИЛ байна) =================
// Эрэмбийг өөрчлөх бол ORDER жагсаалтыг ХОЁР файлд (index.js, admin.js) ижилхэн засна.
(function () {
  const ORDER = [
    "М.Болор", "Ц.Дэлгэрмаа", "Г.Нэргүй", "Тү.Оюунтуяа", "Ц.Наранцацрал",
    "Г.Аззаяа", "Ц.Энхчимэг", "А.Соёлмаа", "Ж.Отгонбилэг", "Э.Батболд",
    "Б.Мөнхбаяр", "Н.Мөнх-Од", "Н.Цолмон", "Д.Ариунтуул", "Б.Одмаа",
    "С.Мөнхцэцэг", "С.Шүрэнцэцэг", "Э.Цогзолмаа", "Б.Ариунцэцэг", "Л.Авирмэд",
    "Г.Одмаа", "Л.Бямбадорж", "З.Наранцацрал", "Д.Ариумаа", "Э.Ганцэцэг",
    "Ө.Цолмонбаатар", "А.Ууганбаяр", "Б.Үүрийнтуяа", "Г.Ундрахбаяр", "М.Оюунсарнай",
    "Б.Алтанчимэг", "А.Доржпүрэв", "Н.Нандинцэцэг", "Ү.Магсармаа", "Тө.Оюунтуяа",
    "М.Хонгорзул", "О.Ганбаяр", "Д.Жаргалсайхан", "Н.Хулан", "Н.Жавзан",
    "Э.Түмэндэмбэрэл", "М.Аззаяа", "Э.Отгонпүрэв", "М.Түвшинбат", "Э.Уртнасан",
    "Д.Алтанцоож", "П.Эрдэнэцэцэг", "Л.Мөнхбаяр", "Ч.Төмөрбаатар", "М.Хулан",
    "М.Мөнхбаяр", "Д.Хулан", "Б.Гэрэлмандах", "П.Мөнхтайван", "Г.Мөнгөнбаясгалан",
    "Э.Лундаажанцан", "Ц.Отгонбат", "Ц.Ариунтуяа", "Г.Наранзул", "П.Мөнхсайхан", "М.Оюунсүх"
  ];
  const LATIN = { A:'А', B:'В', C:'С', E:'Е', H:'Н', K:'К', M:'М', O:'О', P:'Р', T:'Т', X:'Х', Y:'У' };

  // Зай, цэг хасаж, том үсэг болгож, латин төстэй үсгийг кирилл болгоно
  function norm(s) {
    return String(s || '').replace(/[\s.]+/g, '').toUpperCase()
      .replace(/[ABCEHKMOPTXY]/g, ch => LATIN[ch]);
  }

  // Levenshtein зай (хоёр нэр хэд хэдэн үсгээр л зөрж байгааг мэдэх)
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  let lastLogSig = '';

  // 1) Нэр яг таарвал (нормчилсон) тэр байрлалд орно.
  // 2) Таараагүй үлдсэн багш нарыг, ЭЗЭНГҮЙ үлдсэн жагсаалтын нэртэй ойролцоо (1-3 үсгийн зөрүү)
  //    байвал тааруулна. Тү./Тө.Оюунтуяа зэрэг хоёулаа яг таарсан хүмүүс бие биедээ тааруулагдахгүй.
  // 3) Үлдсэн нь араас нь, өгөгдсөн дарааллаараа орно.
  function sortTeachersBySchoolOrder(list) {
    const teachers = Array.isArray(list) ? list : [];
    const keys = ORDER.map(norm);
    const rank = new Map();           // teacher -> ORDER index
    const claimed = new Set();        // ашиглагдсан ORDER index

    teachers.forEach(t => {
      const i = keys.indexOf(norm(t && t.name));
      if (i >= 0) { rank.set(t, i); claimed.add(i); }
    });

    const pairs = [];
    teachers.forEach(t => {
      if (rank.has(t)) return;
      const k = norm(t && t.name);
      if (!k) return;
      keys.forEach((ok, i) => {
        if (claimed.has(i)) return;
        const d = lev(k, ok);
        const limit = Math.max(ok.length, k.length) >= 10 ? 3 : 2;
        if (d <= limit) pairs.push({ t, i, d });
      });
    });
    pairs.sort((a, b) => a.d - b.d);
    const fuzzy = [];
    pairs.forEach(p => {
      if (rank.has(p.t) || claimed.has(p.i)) return;
      rank.set(p.t, p.i); claimed.add(p.i);
      fuzzy.push(`${p.t.name}  →  ${ORDER[p.i]}`);
    });

    const known = teachers.filter(t => rank.has(t)).sort((a, b) => rank.get(a) - rank.get(b));
    const unknown = teachers.filter(t => !rank.has(t));

    const sig = teachers.map(t => t && t.name).join('|');
    if (sig !== lastLogSig && teachers.length) {
      lastLogSig = sig;
      if (fuzzy.length) console.info('[Эрэмбэ] Ойролцоо нэрээр тааруулсан (DB-н нэрийг засвал зөв болно):\n' + fuzzy.join('\n'));
      if (unknown.length) console.warn('[Эрэмбэ] Жагсаалтад олдоогүй багш (төгсгөлд орно):', unknown.map(t => JSON.stringify(t && t.name)));
    }
    return known.concat(unknown);
  }

  window.sortTeachersBySchoolOrder = sortTeachersBySchoolOrder;
  window.TEACHER_ORDER_LIST = ORDER;
})();

let roomsData = [];
let teachersData = [];
let currentPano = "";
let activeDay = getTodayName();
let currentRoomImages = []; 
let currentImageIndex = 0;
let roomsVersion = 0;
let lastMarkerKey = "";
let panoViewer = null;   // Pannellum viewer-ийн лавлагаа (санах ой алдагдахаас сэргийлнэ)   

function getTodayName() {
  const days = { 1: "Даваа", 2: "Мягмар", 3: "Лхагва", 4: "Пүрэв", 5: "Баасан" };
  return days[new Date().getDay()] || "Даваа";
}

function changeDay(day) {
  activeDay = day;
  updateDayBtns();
  renderCurrentRoom();
}

function updateDayBtns() {
  document.querySelectorAll('.day-btn').forEach(b => {
    b.classList.toggle('active', b.innerText.trim() === activeDay);
  });
}

let lastSelectedRoom = ""; 

async function fetchData() {
  try {
    const setRes = await fetch('/api/school-settings');
    if (setRes.ok) {
      const s = await setRes.json();
      const floor1 = document.getElementById('floor1Image');
      const floor2 = document.getElementById('floor2Image');
      const model3d = document.getElementById('model3DViewer');

      if (floor1 && s.floor1Image && floor1.getAttribute('src') !== s.floor1Image) floor1.src = s.floor1Image;
      if (floor2 && s.floor2Image && floor2.getAttribute('src') !== s.floor2Image) floor2.src = s.floor2Image;
      if (model3d && s.model3d && s.model3d.trim() !== '' && model3d.getAttribute('src') !== s.model3d) {
        model3d.src = s.model3d;
      }
    }

    const [res, tRes] = await Promise.all([fetch('/api/rooms'), fetch('/api/teachers')]);
    if (res.ok) {
      const newRoomsData = await res.json();
      const newTeachersData = tRes.ok ? await tRes.json() : teachersData;

      if (JSON.stringify(roomsData) !== JSON.stringify(newRoomsData) ||
          JSON.stringify(teachersData) !== JSON.stringify(newTeachersData)) {
        roomsData = newRoomsData;
        teachersData = newTeachersData;
        roomsVersion++;
        updateDropdown();
        updateDayBtns();

        const select = document.getElementById('kioskRoomSelect');
        lastSelectedRoom = select ? select.value : "";
        renderCurrentRoom();
        if (typeof svRefreshAll === 'function') svRefreshAll();
        if (mainView === 'phones') renderPhonesView();
      }
      checkLiveTeacherStatus();
    }
  } catch (e) {
    console.error('Мэдээлэл ачаалахад алдаа гарлаа:', e);
  }
}

function updateDropdown() {
  const select = document.getElementById('kioskRoomSelect');
  if (!select) return;
  const curVal = select.value;
  select.innerHTML = "";

  const sortedRooms = [...roomsData].sort((a, b) => 
    String(a.roomNumber || '').localeCompare(String(b.roomNumber || ''), undefined, { numeric: true, sensitivity: 'base' })
  );

  sortedRooms.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.roomNumber;
    opt.innerText = `${r.roomNumber} тоот ${r.name ? '(' + r.name + ')' : ''}`;
    select.appendChild(opt);
  });

  if (curVal && sortedRooms.some(r => String(r.roomNumber) === String(curVal))) {
    select.value = curVal;
  }
}

function onRoomChange() {
  currentPano = "";
  renderCurrentRoom();
}

function renderCurrentRoom() {
  const select = document.getElementById('kioskRoomSelect');
  if (!select) return;
  const num = select.value;
  const room = roomsData.find(r => String(r.roomNumber) === String(num));
  if (!room) return;

  const detailInfoEl = document.getElementById('roomDetailInfo');
  if (detailInfoEl) {
    detailInfoEl.innerHTML = `
      <div class="item-card">
        <b style="color: #38bdf8; font-size:15px;">${escapeHtml(room.roomNumber)} тоот кабинет</b>
        <div style="margin-top:4px; font-size:12px; color:#cbd5e1;">${escapeHtml(room.name || '')}</div>
        
        <div style="margin-top:8px; padding:6px 8px; background:#0f172a; border-radius:4px; font-size:12px; border-left:3px solid #38bdf8;">
          <div style="display:flex; justify-content:space-between;">
            <span style="color:#94a3b8; font-weight:bold;">1-р ээлж:</span>
            <b style="color:#38bdf8;">${escapeHtml(room.class1Group || 'Бүртгэгдээгүй')}</b>
          </div>
          ${room.class1Info ? `<div style="color:#f8fafc; margin-top:4px; border-top:1px solid #1e293b; padding-top:4px;">${escapeHtml(room.class1Info)}</div>` : ''}
        </div>

        <div style="margin-top:6px; padding:6px 8px; background:#0f172a; border-radius:4px; font-size:12px; border-left:3px solid #fbbf24;">
          <div style="display:flex; justify-content:space-between;">
            <span style="color:#94a3b8; font-weight:bold;">2-р ээлж:</span>
            <b style="color:#fbbf24;">${escapeHtml(room.class2Group || 'Бүртгэгдээгүй')}</b>
          </div>
          ${room.class2Info ? `<div style="color:#f8fafc; margin-top:4px; border-top:1px solid #1e293b; padding-top:4px;">${escapeHtml(room.class2Info)}</div>` : ''}
        </div>
      </div>
    `;
  }

  renderTeacherList(room);

  if (room.panorama && room.panorama.trim() !== "") {
    if (room.panorama !== currentPano) {
      currentPano = room.panorama;
      const panoContainer = document.getElementById('panorama-container');
      if (panoContainer) {
        destroyPanoViewer();
        panoContainer.innerHTML = '';
        panoViewer = pannellum.viewer('panorama-container', { 
          type: 'equirectangular', 
          panorama: room.panorama, 
          autoLoad: true 
        });
      }
    }
  } else {
    currentPano = "";
    destroyPanoViewer();
    const panoContainer = document.getElementById('panorama-container');
    if (panoContainer) {
      panoContainer.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:center; height:100%; color:#64748b; font-size:12px;">
          📷 360° Панорама зураг оруулаагүй байна
        </div>`;
    }
  }

  displayRoomImages(room);

  const schedTitleEl = document.getElementById('schedTitle');
  if (schedTitleEl) schedTitleEl.innerText = `📋 ${room.roomNumber} тоот - ${activeDay} гараг`;
  renderScheduleTable(room);
}

function destroyPanoViewer() {
  if (panoViewer) {
    try { panoViewer.destroy(); } catch (e) { /* аль хэдийн устсан */ }
    panoViewer = null;
  }
}

function renderScheduleTable(room) {
  const s1 = room.scheduleClass1 || {};
  const s2 = room.scheduleClass2 || {};

  let html = `<table class="mini-table"><thead><tr><th>Цаг</th><th>1-р ээлж (${escapeHtml(room.class1Group||'-')})</th><th>2-р ээлж (${escapeHtml(room.class2Group||'-')})</th></tr></thead><tbody>`;

  for (let i = 1; i <= 7; i++) {
    const pKey = `${i}-р цаг`;
    const subj1 = s1[pKey]?.[activeDay] || '-';
    const subj2 = s2[pKey]?.[activeDay] || '-';
    html += `<tr><td><b>${i}</b></td><td${isElectiveText(subj1) ? ' class="sv-elective"' : ''}>${escapeHtml(subj1)}</td><td${isElectiveText(subj2) ? ' class="sv-elective"' : ''}>${escapeHtml(subj2)}</td></tr>`;
  }
  html += `</tbody></table>`;
  const schedBox = document.getElementById('schedTableBox');
  if (schedBox) schedBox.innerHTML = html;
}

function displayRoomImages(room) {
  if (room.images && room.images.length > 0) {
    currentRoomImages = room.images;
  } else if (room.image && room.image.trim() !== "") {
    currentRoomImages = [room.image];
  } else {
    currentRoomImages = [];
  }

  currentImageIndex = 0;
  renderSlider();
}

function renderSlider() {
  const imgElement = document.getElementById('kioskRoomImg') || document.getElementById('realImg');
  const dotsContainer = document.getElementById('sliderDots');
  const prevBtn = document.getElementById('prevImgBtn');
  const nextBtn = document.getElementById('nextImgBtn');

  if (!imgElement) return;

  if (currentRoomImages.length === 0) {
    imgElement.src = '';
    imgElement.style.display = 'none';
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    if (dotsContainer) dotsContainer.innerHTML = '';
    return;
  }

  imgElement.src = currentRoomImages[currentImageIndex];
  imgElement.style.display = 'inline-block';

  if (currentRoomImages.length <= 1) {
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    if (dotsContainer) dotsContainer.innerHTML = '';
    return;
  }

  if (prevBtn) prevBtn.style.display = 'block';
  if (nextBtn) nextBtn.style.display = 'block';

  if (dotsContainer) {
    dotsContainer.innerHTML = '';
    currentRoomImages.forEach((_, idx) => {
      const dot = document.createElement('div');
      dot.className = `dot ${idx === currentImageIndex ? 'active' : ''}`;
      dot.onclick = () => {
        currentImageIndex = idx;
        renderSlider();
      };
      dotsContainer.appendChild(dot);
    });
  }
}

function changeImage(direction) {
  if (currentRoomImages.length === 0) return;
  currentImageIndex += direction;

  if (currentImageIndex < 0) {
    currentImageIndex = currentRoomImages.length - 1;
  } else if (currentImageIndex >= currentRoomImages.length) {
    currentImageIndex = 0;
  }

  renderSlider();
}

function toggleImg(type) {
  const btns = document.querySelectorAll('.img-btn');
  if (type === 'pano') {
    btns[0].classList.add('active'); btns[1].classList.remove('active');
    document.getElementById('panoBox').style.display = 'block';
    document.getElementById('realBox').style.display = 'none';
  } else {
    btns[1].classList.add('active'); btns[0].classList.remove('active');
    document.getElementById('panoBox').style.display = 'none';
    document.getElementById('realBox').style.display = 'block';
  }
}

function checkLiveTeacherStatus() {
  const now = new Date();
  const clockEl = document.getElementById('clock');
  if (clockEl) clockEl.innerText = now.toTimeString().split(' ')[0];
  if (typeof updateDutyStrip === 'function') updateDutyStrip(now);

  const select = document.getElementById('kioskRoomSelect');
  if (!select) return;
  const num = select.value;
  const room = roomsData.find(r => String(r.roomNumber) === String(num));
  if (room) updateTeacherStatuses(room, now);

  const key = now.getHours() + ':' + now.getMinutes() + '|' + roomsVersion;
  if (key !== lastMarkerKey) {
    lastMarkerKey = key;
    updateLiveMapMarkers(now);
  }
}

function normText(s) {
  const map = { A:'А', B:'В', C:'С', E:'Е', H:'Н', K:'К', M:'М', O:'О', P:'Р', T:'Т', X:'Х', Y:'У' };
  return String(s || '')
    .toUpperCase()
    .replace(/[ABCEHKMOPTXY]/g, ch => map[ch])
    .replace(/(\d)\s+(\p{L})/gu, '$1$2')
    .trim();
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWord(text, word) {
  if (!word) return false;
  const re = new RegExp('(?<![\\p{L}\\d])' + escapeRegExp(word) + '(?![\\p{L}\\d])', 'u');
  return re.test(text);
}

function cleanGroup(g) {
  return normText(g).replace(/АНГИ|БАЙХГҮЙ/g, '').replace(/\s+/g, '');
}

function findRoomsForLesson(lessonText) {
  const text = normText(lessonText);
  if (!text) return [];

  const tokens = svClassTokens(lessonText);   // 11аб -> 11А, 11Б
  const found = [];
  for (const r of roomsData) {
    for (const g of [r.class1Group, r.class2Group]) {
      const grp = cleanGroup(g);
      if (grp && (containsWord(text, grp) || tokens.includes(grp))) {
        found.push({ room: r, group: g });
        break;
      }
    }
  }
  if (found.length) return found;

  for (const r of roomsData) {
    const num = normText(r.roomNumber).replace(/\s+/g, '');
    if (num && containsWord(text, num)) return [{ room: r, group: '' }];
  }
  return [];
}

function findRoomForLesson(lessonText) {
  const all = findRoomsForLesson(lessonText);
  return all.length ? all[0] : null;
}

function padTime(t) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim());
  return m ? m[1].padStart(2, '0') + ':' + m[2] : String(t || '').trim();
}

function getCurrentLessonInfo(sched, curDay, curTimeStr) {
  if (!sched) return null;
  for (let i = 1; i <= 14; i++) {
    const rowData = sched[`${i}-р цаг`];
    if (!rowData || !rowData.time) continue;
    const parts = String(rowData.time).split('-').map(s => padTime(s));
    if (parts.length < 2 || !parts[0] || !parts[1]) continue;
    if (curTimeStr >= parts[0] && curTimeStr <= parts[1]) {
      const lesson = String(rowData[curDay] || '').trim();
      if (lesson && lesson !== '-') return { period: i, time: rowData.time, text: lesson };
    }
  }
  return null;
}

const AVATAR_FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#475569"/>' +
  '<circle cx="20" cy="15" r="7" fill="#cbd5e1"/><path d="M6 36c2-9 9-12 14-12s12 3 14 12z" fill="#cbd5e1"/></svg>'
);

// 111 тоот кабинетыг хариуцсан багш нар (нэрний хэсгээр таних, жижиг үсгээр).
// Эдгээр багш өөр багштай кабинет (эсвэл анги) давхцвал 2D зураг дээр 111-д гарна.
const ROOM_111_OWNERS = ['мөнхтайван', 'оюунсүх', 'мөнгөнбаясгалан'];
// true бол кабинет давхцахаас гадна ижил анги давхцсан ч 111 руу шилжинэ (өмнөх Мөнхтайванын дүрэм шиг).
// Зөвхөн кабинет давхцалд хязгаарлах бол false болгоно.
const ROOM_111_CONFLICT_BY_CLASS = true;

function isRoom111Owner(teacher) {
  const n = String((teacher && teacher.name) || '').toLowerCase();
  return ROOM_111_OWNERS.some(k => n.includes(k));
}

// Кабинетийг дугаараар нь олно ("207" эсвэл "Д207" гэж бүртгэгдсэн байж болно)
function findRoomByNumber(num) {
  const want = String(num).toUpperCase();
  return roomsData.find(r => {
    const n = String(r.roomNumber == null ? '' : r.roomNumber).replace(/\s+/g, '').toUpperCase();
    return n === want || n === 'Д' + want || n === 'D' + want;
  }) || null;
}

// Тухайн цагт өөр багштай ижил кабинет (эсвэл byClass үед ижил анги) давхцаж байгаа эсэх
function teacherHasConflict(teacher, lesson, targetRooms, curDay, curTimeStr, byClass) {
  const myTokens = svClassTokens(lesson);
  const myRooms = targetRooms.map(tr => String(tr.room.roomNumber));
  return teachersData.some(other => {
    if (!other || other === teacher || !other.name) return false;
    const oInfo = getCurrentLessonInfo(other.schedule, curDay, curTimeStr);
    if (!oInfo) return false;
    const oRooms = findRoomsForLesson(oInfo.text).map(m => String(m.room.roomNumber));
    if (myRooms.some(r => oRooms.includes(r))) return true;
    return !!byClass && svClassTokens(oInfo.text).some(tok => myTokens.includes(tok));
  });
}

// Бямбадорж багш өөр хүнтэй кабинет (эсвэл анги) давхцвал 2D зураг дээр 207-д гарна
const BYAMBADORJ_CONFLICT_BY_CLASS = true;

function updateLiveMapMarkers(now) {
  const floor1Container = document.getElementById('floor1Markers');
  const floor2Container = document.getElementById('floor2Markers');
  if (!floor1Container || !floor2Container) return;

  floor1Container.innerHTML = '';
  floor2Container.innerHTML = '';

  const daysMap = { 1: "Даваа", 2: "Мягмар", 3: "Лхагва", 4: "Пүрэв", 5: "Баасан" };
  const curDay = daysMap[now.getDay()];
  if (!curDay) return;

  const curTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const specialActiveRooms = new Set();
  teachersData.forEach(teacher => {
    if (!teacher || !teacher.name) return;
    const tName = (teacher.name || '').toLowerCase();
    if (tName.includes('доржпүрэв') || tName.includes('ууганбаяр') || tName.includes('отгонбат') || tName.includes('наранзул')) {
      const lessonInfo = getCurrentLessonInfo(teacher.schedule, curDay, curTimeStr);
      if (lessonInfo) {
        const matchedRooms = findRoomsForLesson(lessonInfo.text);
        matchedRooms.forEach(m => specialActiveRooms.add(String(m.room.roomNumber)));
      }
    }
  });

  const byRoom = new Map();
  teachersData.forEach(teacher => {
    if (!teacher || !teacher.name) return;
    const lessonInfo = getCurrentLessonInfo(teacher.schedule, curDay, curTimeStr);
    if (!lessonInfo) return;

    const lesson = lessonInfo.text;
    let targetRooms = findRoomsForLesson(lesson);

    const tName = (teacher.name || '').toLowerCase();
    const isSpecialTeacher = tName.includes('доржпүрэв') || tName.includes('ууганбаяр') || tName.includes('отгонбат') || tName.includes('наранзул');
    const isByambadorj = tName.includes('бямбадорж');
    const isRoom111Teacher = isRoom111Owner(teacher);
    let movedTo111 = false;

    if (isByambadorj) {
      if (teacherHasConflict(teacher, lesson, targetRooms, curDay, curTimeStr, BYAMBADORJ_CONFLICT_BY_CLASS)) {
        const room207 = findRoomByNumber('207');
        if (room207 && room207.coords && typeof room207.coords.x === 'number') {
          targetRooms = [{ room: room207, group: '' }];
        }
      }
    }

    if (isRoom111Teacher) {
      if (teacherHasConflict(teacher, lesson, targetRooms, curDay, curTimeStr, ROOM_111_CONFLICT_BY_CLASS)) {
        const room111 = findRoomByNumber('111');
        if (room111 && room111.coords && typeof room111.coords.x === 'number') {
          targetRooms = [{ room: room111, group: '' }];
          movedTo111 = true;
        }
      }
    }

    if (!isSpecialTeacher && !isByambadorj && !movedTo111 && targetRooms.some(tr => specialActiveRooms.has(String(tr.room.roomNumber)))) {
      const room108 = roomsData.find(r => String(r.roomNumber) === '108' || String(r.roomNumber).toUpperCase() === 'Д108');
      if (room108) {
        targetRooms = [{ room: room108, group: '' }];
      }
    }

    targetRooms.forEach(({ room, group }) => {
      const c = room.coords;
      if (!c || typeof c.x !== 'number' || typeof c.y !== 'number') return;
      const key = String(room.roomNumber);
      if (!byRoom.has(key)) byRoom.set(key, { room, items: [] });
      byRoom.get(key).items.push({ teacher, group, elective: isElectiveText(lesson) });
    });
  });

  byRoom.forEach(({ room, items: allItems }) => {
    // Нэг кабинетэд 2+ багш давхцвал, сонгон ("с") хичээлтэй багшийг нууна (2D зураг дээр шигдэхээс сэргийлнэ).
    // Бүгд сонгон бол өрөө хоосон үлдэхгүйн тулд хэвээр үлдээнэ.
    const regular = allItems.filter(i => !i.elective);
    const items = (allItems.length > 1 && regular.length > 0) ? regular : allItems;

    const cluster = document.createElement('div');
    cluster.className = 'teacher-map-cluster';
    cluster.style.cssText =
      `position:absolute;left:${room.coords.x}%;top:${room.coords.y}%;` +
      'transform:translate(-50%,-50%);display:flex;flex-direction:row;' +
      'align-items:flex-start;gap:6px;z-index:5;pointer-events:none;';

    items.forEach(({ teacher, group }) => {
      const pin = document.createElement('div');
      pin.className = 'teacher-map-pin';
      pin.style.cssText =
        'position:static;transform:none;display:flex;flex-direction:column;' +
        'align-items:center;pointer-events:auto;cursor:pointer;';

      const avatarSrc = teacher.image || AVATAR_FALLBACK;
      const subjectText = teacher.subject && teacher.subject.trim() ? abbreviateSubject(teacher.subject.trim()) : '';
      const pinTitle = `${room.roomNumber} тоот${group ? ' [' + group + ']' : ''}: ${teacher.name}`;

      pin.innerHTML = `
        <img src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(teacher.name)}" title="${escapeHtml(pinTitle)}"
             style="width:20px;height:20px;border-radius:50%;object-fit:cover;"
             onerror="this.onerror=null;this.src=AVATAR_FALLBACK">
        <div class="pin-badge">
          <span class="pin-teacher-name">${escapeHtml(teacher.name)}</span>
          ${subjectText ? `<span class="pin-subject-name">${formatSubjectForPin(subjectText)}</span>` : ''}
        </div>
      `;

      pin.onclick = () => {
        const sel = document.getElementById('kioskRoomSelect');
        if (sel) {
          sel.value = room.roomNumber;
          onRoomChange();
        }
      };
      cluster.appendChild(pin);
    });

    const floorVal = String(room.coords.floor);
    if (floorVal === '1') floor1Container.appendChild(cluster);
    else if (floorVal === '2') floor2Container.appendChild(cluster);
  });
}

const SUBJECT_ABBREVIATIONS = {
  "монгол хэл, уран зохиол, үндэсний бичиг": "МХУЗ"
};

function formatSubjectForPin(text) {
  if (!text) return '';
  return escapeHtml(text);
}

function abbreviateSubject(text) {
  if (!text) return text;
  const key = String(text).trim().toLowerCase();
  return SUBJECT_ABBREVIATIONS[key] || text;
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function getTeacherRooms(t) {
  if (!t) return [];
  const arr = Array.isArray(t.roomNumbers) ? t.roomNumbers : (t.roomNumber ? [t.roomNumber] : []);
  return [...new Set(arr.map(x => String(x).trim()).filter(Boolean))];
}

function getRoomTeachers(room) {
  const num = String(room.roomNumber).trim();
  return teachersData.filter(t => getTeacherRooms(t).includes(num));
}

function renderTeacherList(room) {
  const box = document.getElementById('teacherList');
  if (!box) return;

  const list = getRoomTeachers(room);
  if (list.length === 0) {
    box.innerHTML = '<div style="color:#64748b; font-size:12px; text-align:center; padding:15px;">👨‍🏫 Энэ кабинетад багш бүртгээгүй байна</div>';
    return;
  }

  box.innerHTML = list.map(t => `
    <div class="item-card">
      <div class="teacher-profile">
        <div class="teacher-avatar">${t.image ? `<img src="${escapeHtml(t.image)}">` : '👨‍🏫'}</div>
        <div class="teacher-info">
          <div style="font-weight: bold; font-size: 15px; color: #f8fafc; margin-bottom: 4px;">${escapeHtml(t.name)}</div>
          <div style="font-size: 12px; color: #94a3b8;">📚 Хичээл: ${escapeHtml(abbreviateSubject(t.subject) || '-')}</div>
          <div style="font-size: 12px; color: #38bdf8; margin-top: 2px;">🏫 Даасан анги: ${escapeHtml(t.homeroomClass || '-')}</div>
          ${getTeacherRooms(t).length > 1 ? `<div style="font-size: 12px; color: #a5b4fc; margin-top: 2px;">🏢 Кабинет: ${escapeHtml(getTeacherRooms(t).join(', '))}</div>` : ''}
          <div style="font-size: 12px; color: #cbd5e1; margin-top: 2px;">📱 Утас: ${escapeHtml(t.phone || '-')}</div>
        </div>
      </div>
      <div id="tstatus_${escapeHtml(t.id)}" class="status-badge status-free">🟢 Хичээлгүй байна</div>
    </div>
  `).join('');

  updateTeacherStatuses(room, new Date());
}

function updateTeacherStatuses(room, now) {
  getRoomTeachers(room).forEach(t => {
    evaluateTeacher('tstatus_' + t.id, t.schedule, now);
  });
}

function evaluateTeacher(elemId, sched, now) {
  const el = document.getElementById(elemId);
  if (!el) return;

  const daysMap = { 1: "Даваа", 2: "Мягмар", 3: "Лхагва", 4: "Пүрэв", 5: "Баасан" };
  const curDay = daysMap[now.getDay()];

  if (!curDay || !sched) {
    el.className = "status-badge status-free";
    el.innerText = "🟢 Хичээлгүй байна";
    return;
  }

  const curTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  let busyText = "";

  for (let i = 1; i <= 14; i++) {
    const rowData = sched[`${i}-р цаг`];
    if (!rowData || !rowData.time) continue;

    const [start, end] = String(rowData.time).split('-').map(s => padTime(s));
    if (start && end && curTimeStr >= start && curTimeStr <= end) {
      const lesson = rowData[curDay];
      if (lesson && lesson !== '-' && lesson !== '') {
        busyText = lesson;
        break;
      }
    }
  }

  if (busyText) {
    el.className = "status-badge status-busy";
    el.innerText = `🔴 ${busyText}-д хичээлтэй`;
  } else {
    el.className = "status-badge status-free";
    el.innerText = "🟢 Хичээлгүй байна";
  }
}

function fitMarkerLayer(imgId, layerId) {
  const img = document.getElementById(imgId);
  const layer = document.getElementById(layerId);
  if (!img || !layer || !img.naturalWidth || !img.clientWidth) return;

  const boxW = img.clientWidth;
  const boxH = img.clientHeight;
  const scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;

  layer.style.left = ((boxW - w) / 2) + 'px';
  layer.style.top = ((boxH - h) / 2) + 'px';
  layer.style.width = w + 'px';
  layer.style.height = h + 'px';
  layer.style.right = 'auto';
  layer.style.bottom = 'auto';
}

function fitAllMarkerLayers() {
  fitMarkerLayer('floor1Image', 'floor1Markers');
  fitMarkerLayer('floor2Image', 'floor2Markers');
}

function initMarkerLayers() {
  ['floor1Image', 'floor2Image'].forEach(id => {
    const img = document.getElementById(id);
    if (img) img.addEventListener('load', fitAllMarkerLayers);
  });
  window.addEventListener('resize', fitAllMarkerLayers);
  fitAllMarkerLayers();
}

function init2DPanzoom() {
  const w1 = document.getElementById('floor1Wrapper');
  const w2 = document.getElementById('floor2Wrapper');

  if (w1 && typeof Panzoom !== 'undefined') {
    const pz1 = Panzoom(w1, { maxScale: 5, minScale: 1, contain: 'outside' });
    w1.parentElement.addEventListener('wheel', pz1.zoomWithWheel);
    pz1.zoom(1.6);
    pz1.pan(-120, -80);
  }

  if (w2 && typeof Panzoom !== 'undefined') {
    const pz2 = Panzoom(w2, { maxScale: 5, minScale: 1, contain: 'outside' });
    w2.parentElement.addEventListener('wheel', pz2.zoomWithWheel);
    pz2.zoom(1.6);
    pz2.pan(-120, -80);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initScheduleView();
  fetchData();
  init2DPanzoom();
  initMarkerLayers();
  setInterval(checkLiveTeacherStatus, 1000);
  setInterval(fetchData, 4000);
});

const SV_DAYS = ["Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан"];
const SV_DEFAULT_TIMES = [
  "07:50 - 08:30", "08:35 - 09:15", "09:20 - 10:00", "10:20 - 11:00", "11:05 - 11:45", "11:50 - 12:30", "12:35 - 13:15",
  "13:30 - 14:10", "14:15 - 14:55", "15:00 - 15:40", "16:00 - 16:40", "16:45 - 17:25", "17:30 - 18:10", "18:15 - 18:55"
];

let mainView = 'home';
let svState = {
  sub: 'teacher',
  teacherId: '',
  className: '',
  day: '',
  shift: 1,
  dutyMonth: '',   // жижүүрийн календарь: 'YYYY-MM'
  filter: { teacher: '', class: '', day: '', weekly: '' }
};
let svIndex = null;
let svIndexVersion = -1;
let svLastMinuteKey = '';

function showMainView(name) {
  if (name === 'web') {
    window.open('https://sites.google.com/view/temuujinschool/%D0%BD%D2%AF%D2%AF%D1%80?authuser=0', '_blank');
    return;
  }

  mainView = name;
  const home = document.querySelector('.dashboard-grid');
  const view = document.getElementById('scheduleView');
  const phonesView = document.getElementById('phonesView');
  const kherlenView = document.getElementById('kherlenView');

  if (kherlenView) kherlenView.style.display = (name === 'kherlen') ? 'grid' : 'none';
  if (home) home.style.display = (name === 'home') ? '' : 'none';
  if (view) view.style.display = (name === 'schedule') ? 'grid' : 'none';
  if (phonesView) phonesView.style.display = (name === 'phones') ? 'block' : 'none';

  const navHome = document.getElementById('navHome');
  const navSch = document.getElementById('navSchedule');
  const navPhones = document.getElementById('navPhones');

  if (navHome) navHome.classList.toggle('active', name === 'home');
  if (navSch) navSch.classList.toggle('active', name === 'schedule');
  if (navPhones) navPhones.classList.toggle('active', name === 'phones');
  const navKherlen = document.getElementById('navKherlen');
  if (navKherlen) navKherlen.classList.toggle('active', name === 'kherlen');

  if (name === 'kherlen') {
    setKherlenMap('k');
  } else if (name === 'phones') {
    renderPhonesView();
  } else if (name === 'schedule') {
    renderScheduleView();
  } else {
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
      if (typeof fitAllMarkerLayers === 'function') fitAllMarkerLayers();
    }, 60);
  }
}

// Утасны жагсаалтыг шинэ шаардлагаар render хийх функц
function renderPhonesView() {
  const grid = document.getElementById('phonesGrid');
  if (!grid) return;

  if (!teachersData || teachersData.length === 0) {
    grid.innerHTML = '<div style="color:#64748b; text-align:center; padding:20px;">Бүртгэлтэй багш байхгүй байна.</div>';
    return;
  }

  // Цэгийн хойд талын нэрээр эрэмбэлэх функц (Жишээ нь: "Б.Ариунцэцэг" -> "Ариунцэцэг")
  const givenName = (full) => {
    const s = String(full || '').trim();
    const i = s.lastIndexOf('.');
    return (i >= 0 ? s.slice(i + 1) : s).trim();
  };
  const collator = new Intl.Collator('mn', { sensitivity: 'base' });

  const sorted = [...teachersData].sort((a, b) =>
    collator.compare(givenName(a.name), givenName(b.name)) ||
    collator.compare(String(a.name || ''), String(b.name || ''))
  );

  grid.innerHTML = sorted.map(t => `
    <div style="background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 15px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px;">
      <!-- Багшийн утасны дугаар бусад мэдээллээс том -->
      <div style="font-size: 22px; font-weight: bold; color: #38bdf8; background: rgba(56, 189, 248, 0.1); padding: 8px 14px; border-radius: 6px; border: 1px dashed #38bdf8; width: 100%; letter-spacing: 0.5px;">
        📱 ${escapeHtml(t.phone || 'Дугаар байхгүй')}
      </div>

      <!-- Доод талд нь багшийн аватар, нэр, заадаг хичээл, даасан анги жижгээр -->
      <div style="display: flex; align-items: center; gap: 12px; width: 100%; text-align: left;">
        <div style="width: 50px; height: 70px; border-radius: 6px; background: #334155; overflow: hidden; flex-shrink: 0; display: flex; align-items: center; justify-content: center;">
          ${t.image ? `<img src="${escapeHtml(t.image)}" style="width: 100%; height: 100%; object-fit: cover;">` : '👨‍🏫'}
        </div>
        <div style="display: flex; flex-direction: column; gap: 2px; min-width: 0;">
          <div style="font-size: 14px; font-weight: bold; color: #f8fafc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(t.name)}</div>
          <div style="font-size: 11px; color: #94a3b8;">📚 Хичээл: ${escapeHtml(abbreviateSubject(t.subject) || '-')}</div>
          <div style="font-size: 11px; color: #fbbf24;">🏫 Даасан анги: ${escapeHtml(t.homeroomClass || '-')}</div>
        </div>
      </div>
    </div>
  `).join('');
}

function svNowInfo() {
  const now = new Date();
  const names = { 1: "Даваа", 2: "Мягмар", 3: "Лхагва", 4: "Пүрэв", 5: "Баасан" };
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return { now, dayName: names[now.getDay()] || '', hhmm };
}

function svTimes() {
  const times = SV_DEFAULT_TIMES.slice();
  for (let p = 1; p <= 14; p++) {
    for (const t of teachersData) {
      const row = t.schedule && t.schedule[`${p}-р цаг`];
      if (row && row.time) { times[p - 1] = row.time; break; }
    }
  }
  return times;
}

function svCurrentPeriod(times, hhmm) {
  for (let p = 1; p <= 14; p++) {
    const parts = String(times[p - 1] || '').split('-').map(s => padTime(s));
    if (parts.length === 2 && hhmm >= parts[0] && hhmm <= parts[1]) return p;
  }
  return 0;
}

function svLesson(t, day, p) {
  const row = t && t.schedule && t.schedule[`${p}-р цаг`];
  const v = row ? String(row[day] || '').trim() : '';
  return v === '-' ? '' : v;
}

function svTeacherLessonCount(t) {
  let n = 0;
  SV_DAYS.forEach(d => { for (let p = 1; p <= 14; p++) if (svLesson(t, d, p)) n++; });
  return n;
}

function svGivenName(full) {
  const s = String(full || '').trim();
  const i = s.lastIndexOf('.');
  return (i >= 0 ? s.slice(i + 1) : s).trim();
}
const svCollator = new Intl.Collator('mn', { sensitivity: 'base' });

function svSortedTeachers() {
  return [...teachersData].sort((a, b) =>
    svCollator.compare(svGivenName(a.name), svGivenName(b.name)) ||
    svCollator.compare(String(a.name || ''), String(b.name || '')));
}

function svMatches(text, query) {
  const q = String(query || '').replace(/\s+/g, '').toLowerCase();
  if (!q) return true;
  return String(text || '').replace(/\s+/g, '').toLowerCase().includes(q);
}

function svAvatar(t, cls) {
  return `<div class="${cls || 'sv-avatar'}">${t.image ? `<img src="${escapeHtml(t.image)}" alt="">` : '👨‍🏫'}</div>`;
}

// "11а" -> ["11А"], "11аб" -> ["11А","11Б"] (нэг тоонд хэд хэдэн ангийн үсэг залгаж бичиж болно)
function svClassTokens(text) {
  return svClassTokensDetailed(text).map(x => x.label);
}

// ================= СОНГОН СУДЛАХ ХИЧЭЭЛ =================
// "11а"   -> үндсэн хичээл
// "11а-с" -> сонгон судлах хичээл (ангийн ард "-с"), мөн "сонгон" гэсэн үг орсон бол
// Сонгон судлах хичээл хуваарь харах бүх хэсэгт шар дэвсгэртэй харагдана.
const ELECTIVE_INLINE_STYLE = 'background:#facc15; color:#1e293b; font-weight:bold;';

function isElectiveText(text) {
  const n = normText(text);
  if (!n) return false;
  if (n.includes('СОНГОН')) return true;
  return /(?<![\p{L}\d])\d{1,2}\p{L}{0,4}\s*[-\u2013\u2014]\s*С(?![\p{L}\d])/u.test(n);
}

// Ангийн токен бүрийг (11А, 9Д ...) сонгон судлах эсэхтэй нь хамт буцаана
function svClassTokensDetailed(text) {
  const out = [];
  const norm = normText(text);
  const wordElective = norm.includes('СОНГОН');
  const re = /(?<![\p{L}\d])(\d{1,2})(\p{L}{1,4})(?![\p{L}\d])/gu;   // 11а, 11аб, 11абв
  let m;
  while ((m = re.exec(norm)) !== null) {
    const rest = norm.slice(m.index + m[0].length);
    const elective = wordElective || /^\s*[-\u2013\u2014]\s*С(?![\p{L}\d])/u.test(rest);
    for (const ch of m[2]) out.push({ label: m[1] + ch, elective });   // 11аб -> 11А, 11Б
  }
  return out;
}

// "12-с", "11-с", "10-с" (ангийн үсэггүй) -> тухайн түвшний БҮХ ангид орох сонгон судлах хичээл.
// Буцаах утга: түвшний тоонуудын жагсаалт, жишээ нь "12-с" -> [12]
function svGradeElectives(text) {
  const out = [];
  const norm = normText(text);
  const re = /(?<![\p{L}\d])(\d{1,2})\s*[-\u2013\u2014]\s*С(?![\p{L}\d])/gu;
  let m;
  while ((m = re.exec(norm)) !== null) {
    const g = parseInt(m[1], 10);
    if (!out.includes(g)) out.push(g);
  }
  return out;
}

function svLegendHtml() {
  return '<div class="sv-legend"><span class="sv-legend-box"></span> Сонгон судлах хичээл (жишээ нь: 11а-с — нэг анги, 12-с — 12-р ангийн бүгд)</div>';
}

function svBuildIndex() {
  if (svIndex && svIndexVersion === roomsVersion) return svIndex;

  const classes = new Map();
  const ensure = (label) => {
    if (!classes.has(label)) classes.set(label, { label, grid: {}, lessons: 0, teachers: new Set() });
    return classes.get(label);
  };

  const gradeWide = [];   // "12-с" төрлийн хичээлүүд: нэг түвшний бүх ангид хамаарна

  teachersData.forEach(t => {
    SV_DAYS.forEach(day => {
      for (let p = 1; p <= 14; p++) {
        const text = svLesson(t, day, p);
        if (!text) continue;
        svGradeElectives(text).forEach(grade => gradeWide.push({ t, text, day, p, grade }));
        svClassTokensDetailed(text).forEach(({ label: tok, elective }) => {
          const entry = ensure(tok);
          if (!entry.grid[day]) entry.grid[day] = {};
          if (!entry.grid[day][p]) entry.grid[day][p] = [];
          entry.grid[day][p].push({ t, text, elective });
          entry.lessons++;
          entry.teachers.add(String(t.id));
        });
      }
    });
  });

  roomsData.forEach(r => [r.class1Group, r.class2Group].forEach(g => svClassTokens(g).forEach(ensure)));

  // Түвшний сонгон ("12-с"): тухайн түвшний (12А, 12Б, 12В ...) бүх ангид нэмнэ
  gradeWide.forEach(({ t, text, day, p, grade }) => {
    classes.forEach(entry => {
      if (parseInt(entry.label, 10) !== grade) return;
      if (!entry.grid[day]) entry.grid[day] = {};
      if (!entry.grid[day][p]) entry.grid[day][p] = [];
      entry.grid[day][p].push({ t, text, elective: true, gradeWide: grade });
      entry.lessons++;
      entry.teachers.add(String(t.id));
    });
  });

  const list = Array.from(classes.values()).sort((a, b) => {
    const ga = parseInt(a.label, 10), gb = parseInt(b.label, 10);
    if (ga !== gb) return ga - gb;
    return a.label.localeCompare(b.label);
  });

  svIndex = { classes, list };
  svIndexVersion = roomsVersion;
  return svIndex;
}

function svRoomsOfClass(label) {
  return roomsData.filter(r => [r.class1Group, r.class2Group].some(g => svClassTokens(g).includes(label)));
}

function svTableHtml(cellFn, times, info, curP, clsFn) {
  const blocks = [{ name: '🌅 1-р ээлж', from: 1 }, { name: '🌇 2-р ээлж', from: 8 }];
  let body = '';

  blocks.forEach(b => {
    let rowsHtml = '';
    let any = false;
    for (let i = 0; i < 7; i++) {
      const p = b.from + i;
      let tds = '';
      SV_DAYS.forEach(day => {
        const inner = cellFn(day, p);
        if (inner) any = true;
        const isNow = curP === p && info.dayName === day;
        const extra = clsFn ? clsFn(day, p) : '';
        tds += `<td class="sv-cell${isNow ? ' sv-now' : ''}${extra ? ' ' + extra : ''}">${inner || ''}</td>`;
      });
      const isCur = curP === p && info.dayName;
      rowsHtml += `<tr class="${isCur ? 'sv-cur-row' : ''}"><td class="sv-pnum">${i + 1}</td><td class="sv-time">${escapeHtml(times[p - 1])}</td>${tds}</tr>`;
    }
    if (any) body += `<tr class="sv-shift-row"><td colspan="7">${b.name}</td></tr>` + rowsHtml;
  });

  if (!body) return '';
  const head = SV_DAYS.map(d => `<th class="${info.dayName === d ? 'sv-today' : ''}">${d}</th>`).join('');
  return `<div class="sv-table-wrap"><table class="sv-table"><thead><tr><th>Цаг</th><th>Хугацаа</th>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function renderScheduleView() {
  const content = document.getElementById('svContent');
  if (!content) return;

  document.querySelectorAll('.sv-menu-btn').forEach(b => b.classList.toggle('active', b.dataset.sub === svState.sub));

  if (svState.sub === 'teacher') renderSvTeacherShell(content);
  else if (svState.sub === 'class') renderSvClassShell(content);
  else if (svState.sub === 'day') renderSvDayShell(content);
  else if (svState.sub === 'now') renderSvNowShell(content);
  else if (svState.sub === 'weekly') renderSvWeeklyShell(content); // <-- Энэ мөрийг нэмнэ
  else if (svState.sub === 'duty') renderSvDutyShell(content);
}

function svRefreshAll() {
  if (mainView !== 'schedule') return;
  if (svState.sub === 'teacher') { renderSvTeacherChips(); renderSvTeacherDetail(); }
  else if (svState.sub === 'class') { renderSvClassChips(); renderSvClassDetail(); }
  else if (svState.sub === 'day') { renderSvDayDetail(); }
  else if (svState.sub === 'weekly') { renderSvWeeklyDetail(); }
  else if (svState.sub === 'duty') { renderSvDutyCal(); }
  else { renderSvNow(); }
}

function renderSvTeacherShell(box) {
  box.innerHTML = `
    <div class="sv-title">👨‍🏫 Багшаар харах</div>
    <div class="sv-teacher-layout">
      <div id="svChips" class="sv-teacher-list"></div>
      <div id="svDetail" class="sv-teacher-detail"></div>
    </div>`;
  renderSvTeacherChips();
  renderSvTeacherDetail();
  svFitTeacherList();
}

function svFitTeacherList() {
  const list = document.getElementById('svChips');
  if (!list || !list.classList || !list.classList.contains('sv-teacher-list')) return;
  if (window.innerWidth <= 800) { list.style.maxHeight = ''; return; }
  const absTop = list.getBoundingClientRect().top + (window.scrollY || 0);
  list.style.maxHeight = Math.max(300, window.innerHeight - absTop - 16) + 'px';
}

function renderSvTeacherChips() {
  const box = document.getElementById('svChips');
  if (!box) return;
  const prevScroll = box.scrollTop;

  const list = svSortedTeachers();
  if (!list.length) {
    box.innerHTML = '<div class="sv-empty">Багш бүртгэгдээгүй байна</div>';
    return;
  }
  box.innerHTML = list.map(t => {
    const none = svTeacherLessonCount(t) === 0;
    const active = String(t.id) === String(svState.teacherId);
    return `<button type="button" class="sv-teacher-item${active ? ' active' : ''}${none ? ' dim' : ''}" data-action="pick-teacher" data-id="${escapeHtml(t.id)}" title="${escapeHtml(t.name)}">${escapeHtml(t.name)}</button>`;
  }).join('');
  box.style.gridTemplateRows = `repeat(${Math.ceil(list.length / 3)}, auto)`;
  box.scrollTop = prevScroll;
}

function renderSvTeacherDetail() {
  const box = document.getElementById('svDetail');
  if (!box) return;
  const t = teachersData.find(x => String(x.id) === String(svState.teacherId));
  if (!t) {
    box.innerHTML = '<div class="sv-empty">👈 Зүүн талаас багшаа сонгоно уу</div>';
    return;
  }

  const info = svNowInfo();
  const times = svTimes();
  const curP = info.dayName ? svCurrentPeriod(times, info.hhmm) : 0;
  const cur = info.dayName ? getCurrentLessonInfo(t.schedule, info.dayName, info.hhmm) : null;
  const total = svTeacherLessonCount(t);

  const badge = cur
    ? `<span class="sv-badge busy">🔴 Яг одоо ${escapeHtml(cur.text)} ангид хичээлтэй</span>`
    : `<span class="sv-badge free">🟢 Одоо хичээлгүй</span>`;

  const table = svTableHtml((day, p) => {
    const text = svLesson(t, day, p);
    return text ? `<span class="sv-lesson">${escapeHtml(text)}</span>` : '';
  }, times, info, curP, (day, p) => isElectiveText(svLesson(t, day, p)) ? 'sv-elective' : '');

  box.innerHTML = `
    <div class="sv-info">
      ${svAvatar(t, 'sv-avatar big')}
      <div class="sv-info-text">
        <div class="sv-info-name">${escapeHtml(t.name)}</div>
        <div>${escapeHtml(t.subject || '-')}${t.homeroomClass ? ' · Даасан анги: <b>' + escapeHtml(t.homeroomClass) + '</b>' : ''}</div>
        <div>${t.phone ? '📱 ' + escapeHtml(t.phone) + ' · ' : ''}📚 7 хоногт <b>${total}</b> цаг</div>
        <div style="margin-top:6px;">${badge}</div>
      </div>
    </div>
    ${table ? svLegendHtml() + table : '<div class="sv-empty">Энэ багшийн хичээлийн хуваарь оруулаагүй байна</div>'}`;
}

function renderSvClassShell(box) {
  box.innerHTML = `
    <div class="sv-title">🏫 Ангиар харах</div>
    <div class="sv-teacher-layout sv-layout-class">
      <div id="svChips" class="sv-teacher-list sv-cols-2"></div>
      <div id="svDetail" class="sv-class-detail"></div>
    </div>`;
  renderSvClassChips();
  renderSvClassDetail();
  svFitTeacherList();
}

function renderSvClassChips() {
  const box = document.getElementById('svChips');
  if (!box) return;
  const prevScroll = box.scrollTop;

  const list = svBuildIndex().list;
  if (!list.length) {
    box.innerHTML = '<div class="sv-empty">Анги бүртгэгдээгүй байна</div>';
    return;
  }
  box.innerHTML = list.map(c =>
    `<button type="button" class="sv-teacher-item${c.label === svState.className ? ' active' : ''}${c.lessons === 0 ? ' dim' : ''}" data-action="pick-class" data-label="${escapeHtml(c.label)}" title="${escapeHtml(c.label)}">${escapeHtml(c.label)}</button>`
  ).join('');
  box.style.gridTemplateRows = `repeat(${Math.ceil(list.length / 2)}, auto)`;
  box.scrollTop = prevScroll;
}

function renderSvClassDetail() {
  const box = document.getElementById('svDetail');
  if (!box) return;
  const entry = svBuildIndex().classes.get(svState.className);
  if (!entry) {
    box.innerHTML = '<div class="sv-empty">👈 Зүүн талаас ангиа сонгоно уу</div>';
    return;
  }

  const info = svNowInfo();
  const times = svTimes();
  const curP = info.dayName ? svCurrentPeriod(times, info.hhmm) : 0;
  const rooms = svRoomsOfClass(entry.label);
  const roomText = rooms.length ? rooms.map(r => `🏫 ${escapeHtml(r.roomNumber)} тоот`).join(', ') : 'Өрөө заагаагүй';

  const table = svTableHtml((day, p) => {
    const list = (entry.grid[day] && entry.grid[day][p]) || [];
    return list.map(x =>
      `<div class="sv-tline${x.elective ? ' sv-elective' : ''}"><b>${escapeHtml(x.t.name)}</b>${x.t.subject ? `<small>${escapeHtml(x.t.subject)}</small>` : ''}${x.gradeWide ? `<small>🎓 ${x.gradeWide}-р ангийн бүгд</small>` : ''}</div>`
    ).join('');
  }, times, info, curP);

  box.innerHTML = `
    <div class="sv-info">
      <div class="sv-avatar big class">${escapeHtml(entry.label)}</div>
      <div class="sv-info-text">
        <div class="sv-info-name">${escapeHtml(entry.label)} анги</div>
        <div>${roomText}</div>
        <div>📚 7 хоногт <b>${entry.lessons}</b> цаг · 👨‍🏫 <b>${entry.teachers.size}</b> багш</div>
      </div>
    </div>
    ${table ? svLegendHtml() + table : '<div class="sv-empty">Энэ ангийн хичээл олдсонгүй</div>'}`;
}

function renderSvDayShell(box) {
  if (!svState.day) svState.day = svNowInfo().dayName || 'Даваа';
  const today = svNowInfo().dayName;

  const dayBtns = SV_DAYS.map(d =>
    `<button type="button" class="sv-seg-btn${d === svState.day ? ' active' : ''}" data-action="pick-day" data-day="${d}">${d}${d === today ? ' •' : ''}</button>`
  ).join('');
  const shiftBtns = [1, 2].map(s =>
    `<button type="button" class="sv-seg-btn${s === svState.shift ? ' active' : ''}" data-action="pick-shift" data-shift="${s}">${s === 1 ? '🌅 1-р ээлж' : '🌇 2-р ээлж'}</button>`
  ).join('');

  box.innerHTML = `
    <div class="sv-title">📆 Өдрөөр харах</div>
    <div class="sv-toolbar"><div class="sv-seg">${dayBtns}</div><div class="sv-seg">${shiftBtns}</div></div>
    <input type="text" class="sv-search" data-role="search" placeholder="🔍 Багшийн нэрээр шүүх..." value="${escapeHtml(svState.filter.day)}">
    <div id="svDetail"></div>`;
  renderSvDayDetail();
}

function renderSvDayDetail() {
  const box = document.getElementById('svDetail');
  if (!box) return;

  const info = svNowInfo();
  const times = svTimes();
  const curP = info.dayName ? svCurrentPeriod(times, info.hhmm) : 0;
  const from = svState.shift === 1 ? 1 : 8;
  const isToday = svState.day === info.dayName;

  const rows = svSortedTeachers()
    .filter(t => svMatches(t.name, svState.filter.day))
    .map(t => {
      const cells = [];
      let count = 0;
      for (let i = 0; i < 7; i++) {
        const text = svLesson(t, svState.day, from + i);
        if (text) count++;
        cells.push(text);
      }
      return { t, cells, count };
    })
    .filter(r => r.count > 0);

  if (!rows.length) {
    box.innerHTML = `<div class="sv-empty">${escapeHtml(svState.day)} гарагийн ${svState.shift}-р ээлжид хичээлтэй багш олдсонгүй</div>`;
    return;
  }

  const head = Array.from({ length: 7 }, (_, i) => {
    const p = from + i;
    const now = isToday && curP === p;
    return `<th class="${now ? 'sv-today' : ''}">${i + 1}<small>${escapeHtml(times[p - 1])}</small></th>`;
  }).join('');

  const body = rows.map(r => {
    const tds = r.cells.map((text, i) => {
      const now = isToday && curP === from + i;
      return `<td class="sv-cell${now && text ? ' sv-now' : ''}${isElectiveText(text) ? ' sv-elective' : ''}">${text ? `<span class="sv-lesson">${escapeHtml(text)}</span>` : ''}</td>`;
    }).join('');
    return `<tr><td class="sv-name-col" data-action="open-teacher" data-id="${escapeHtml(r.t.id)}"><b>${escapeHtml(r.t.name)}</b>${r.t.subject ? `<small>${escapeHtml(r.t.subject)}</small>` : ''}</td>${tds}</tr>`;
  }).join('');

  box.innerHTML = `
    <div class="sv-summary">📅 <b>${escapeHtml(svState.day)}</b> · ${svState.shift}-р ээлж · <b>${rows.length}</b> багш хичээлтэй</div>
    ${svLegendHtml()}
    <div class="sv-table-wrap"><table class="sv-table sv-day-table"><thead><tr><th class="sv-name-col">Багш</th>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function renderSvNowShell(box) {
  box.innerHTML = `
    <div class="sv-title">🟢 Яг одоо хичээлтэй байгаа багш нар</div>
    <div id="svDetail"></div>`;
  renderSvNow();
}

function renderSvNow() {
  const box = document.getElementById('svDetail');
  if (!box) return;

  const info = svNowInfo();
  const dayLabel = info.dayName ? `${info.dayName} гараг` : (info.now.getDay() === 6 ? 'Бямба гараг' : 'Ням гараг');

  if (!info.dayName) {
    box.innerHTML = `<div class="sv-summary">🕒 ${dayLabel} ${info.hhmm}</div><div class="sv-empty">Өнөөдөр хичээлтэй өдөр биш байна 🎉</div>`;
    return;
  }

  const teaching = svSortedTeachers()
    .map(t => ({ t, cur: getCurrentLessonInfo(t.schedule, info.dayName, info.hhmm) }))
    .filter(x => x.cur);

  const summary = `<div class="sv-summary">🕒 ${dayLabel} <b>${info.hhmm}</b> · Хичээлтэй багш: <b>${teaching.length}</b></div>`;

  if (!teaching.length) {
    box.innerHTML = summary + '<div class="sv-empty">Одоогоор хичээлтэй багш алга байна (завсарлага эсвэл хичээлийн бус цаг)</div>';
    return;
  }

  const cards = teaching.map(({ t, cur }) => {
    const found = findRoomForLesson(cur.text);
    const room = found ? found.room.roomNumber : (getTeacherRooms(t)[0] || '');
    const p = cur.period;
    const periodText = p <= 7 ? `1-р ээлж · ${p}-р цаг` : `2-р ээлж · ${p - 7}-р цаг`;
    return `
      <div class="sv-now-card" data-action="open-teacher" data-id="${escapeHtml(t.id)}" title="Хуваарийг нь харах">
        ${svAvatar(t, 'sv-avatar')}
        <div class="sv-now-info">
          <div class="sv-now-name">${escapeHtml(t.name)}</div>
          <div class="sv-now-sub">${escapeHtml(t.subject || '-')}</div>
          <div class="sv-now-lesson${isElectiveText(cur.text) ? ' sv-elective' : ''}">📚 <b>${escapeHtml(cur.text)}</b> ангид${room ? ' · 🏫 ' + escapeHtml(room) + ' тоот' : ''}</div>
          <div class="sv-now-time">🕒 ${escapeHtml(periodText)} · ${escapeHtml(cur.time)}</div>
        </div>
      </div>`;
  }).join('');

  box.innerHTML = summary + `<div class="sv-now-grid">${cards}</div>`;
}

function initScheduleView() {
  const view = document.getElementById('scheduleView');
  if (!view) return;

  view.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;

    if (action === 'sub') {
      svState.sub = el.dataset.sub;
      renderScheduleView();
    } else if (action === 'pick-teacher') {
      svState.teacherId = el.dataset.id;
      renderSvTeacherChips();
      renderSvTeacherDetail();
    } else if (action === 'pick-class') {
      svState.className = el.dataset.label;
      renderSvClassChips();
      renderSvClassDetail();
    } else if (action === 'pick-day') {
      svState.day = el.dataset.day;
      renderScheduleView();
    } else if (action === 'pick-shift') {
      svState.shift = Number(el.dataset.shift) === 2 ? 2 : 1;
      renderScheduleView();
    } else if (action === 'duty-nav') {
      svDutyNav(Number(el.dataset.dir));
    } else if (action === 'open-teacher') {
      svState.teacherId = el.dataset.id;
      svState.filter.teacher = '';
      svState.sub = 'teacher';
      renderScheduleView();
    }
  });

  window.addEventListener('resize', svFitTeacherList);

view.addEventListener('input', (e) => {
  const role = e.target.dataset && e.target.dataset.role;
  if (role === 'search-weekly') {
    svState.filter.weekly = e.target.value;
    renderSvWeeklyDetail();
  } else if (role === 'search') {
    svState.filter.day = e.target.value;
    renderSvDayDetail();
  }
});

  setInterval(() => {
    if (mainView !== 'schedule') return;
    if (svState.sub === 'now') { renderSvNow(); return; }
    const info = svNowInfo();
    const key = info.dayName + info.hhmm;
    if (key !== svLastMinuteKey) {
      svLastMinuteKey = key;
      if (svState.sub === 'teacher') renderSvTeacherDetail();
      else if (svState.sub === 'class') renderSvClassDetail();
      else if (svState.sub === 'day') renderSvDayDetail();
    }
  }, 5000);
}

function renderSvWeeklyShell(box) {
  const query = svState.filter.weekly || '';
  box.innerHTML = `
    <div class="sv-title">📅 7 хоногоор харах (Бүх өдөр)</div>
    <input type="text" class="sv-search" data-role="search-weekly" placeholder="🔍 Багшийн нэрээр шүүх..." value="${escapeHtml(query)}">
    <div id="svWeeklyDetail"></div>`;
  renderSvWeeklyDetail();
}

function renderSvWeeklyDetail() {
  const box = document.getElementById('svWeeklyDetail');
  if (!box) return;

  const query = (svState.filter.weekly || '').trim();
  
  // Эрэмбийг teacher-order.js дахь TEACHER_ORDER-ээс авна (нэрийг нормчилж харьцуулна)
  let teachers = sortTeachersBySchoolOrder(svSortedTeachers());

  // Хэрэв хайлтын утга бичсэн байвал шүүх
  if (query) {
    teachers = teachers.filter(t => svMatches(t.name, query));
  }

  if (!teachers.length) {
    box.innerHTML = `<div class="sv-empty">Багш олдсонгүй</div>`;
    return;
  }

  const days = ['Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан'];

  let dayHeaderHtml = '';
  let subHeaderHtml = '';

  days.forEach((day, dIndex) => {
    const isLastDay = dIndex === days.length - 1;
    const dayBorderRight = isLastDay ? '1px solid #334155' : '3px solid #38bdf8';

    dayHeaderHtml += `<th colspan="14" style="border: 1px solid #334155; border-right: ${dayBorderRight}; background: #0f172a; color: #38bdf8; text-align: center; padding: 0 6px; height: 30px; font-size: 13px;">${escapeHtml(day)}</th>`;
    
    for (let i = 1; i <= 2; i++) {
      for (let p = 1; p <= 7; p++) {
        let subBorderRight = '1px solid #334155';
        if (p === 7 && i === 1) {
          subBorderRight = '2px solid #64748b';
        } else if (p === 7 && i === 2) {
          subBorderRight = dayBorderRight;
        }

        subHeaderHtml += `<th style="border: 1px solid #334155; border-right: ${subBorderRight}; background: #1e293b; color: #38bdf8; text-align: center; width: 30px; font-size: 10px; padding: 0 2px; height: 26px;">${p}</th>`;
      }
    }
  });

  let rowsHtml = '';
  teachers.forEach((t) => {
    let cellsHtml = '';
    days.forEach((day, dIndex) => {
      const isLastDay = dIndex === days.length - 1;
      const dayBorderRight = isLastDay ? '1px solid #334155' : '3px solid #38bdf8';

      for (let p = 1; p <= 7; p++) {
        const val = svLesson(t, day, p);
        const cellBorderRight = (p === 7) ? '2px solid #64748b' : '1px solid #334155';
        cellsHtml += `<td style="border: 1px solid #334155; border-right: ${cellBorderRight}; text-align: center; padding: 6px 2px; font-size: 11px;${isElectiveText(val) ? ' ' + ELECTIVE_INLINE_STYLE : ''}">${escapeHtml(val)}</td>`;
      }
      for (let p = 8; p <= 14; p++) {
        const val = svLesson(t, day, p);
        const isEndOfDay = (p === 14);
        const cellBorderRight = isEndOfDay ? dayBorderRight : '1px solid #334155';
        cellsHtml += `<td style="border: 1px solid #334155; border-right: ${cellBorderRight}; text-align: center; padding: 6px 2px; font-size: 11px;${isElectiveText(val) ? ' ' + ELECTIVE_INLINE_STYLE : ''}">${escapeHtml(val)}</td>`;
      }
    });

    rowsHtml += `
      <tr>
        <td style="border: 1px solid #334155; border-right: 3px solid #38bdf8; padding: 8px; font-weight: bold; text-align: left; background: #1e293b; white-space: nowrap; position: sticky; left: 0; z-index: 2;">${escapeHtml(t.name)}</td>
        ${cellsHtml}
      </tr>
    `;
  });

  box.innerHTML = `
    <div class="sv-summary" style="margin-bottom: 10px;">📅 <b>Бүх багш нарын 7 хоногийн нэгдсэн хуваарь</b></div>
    ${svLegendHtml()}
    <div class="sv-table-wrap">
      <table class="sv-table" style="border-collapse: collapse; width: max-content; min-width: 100%;">
        <thead>
          <tr>
            <th rowspan="2" style="border: 1px solid #334155; border-right: 3px solid #38bdf8; background: #0f172a; color: #38bdf8; vertical-align: middle; text-align: center; padding: 8px; position: sticky; top: 0; left: 0; z-index: 6;">Багш нар</th>
            ${dayHeaderHtml}
          </tr>
          <tr class="sv-week-r2">
            ${subHeaderHtml}
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>`;
}

// =====================================================================
// 🧑‍🏫 ЖИЖҮҮР БАГШ (нүүр хуудасны толгойн доор, НЭГ мөрөнд)
// Өгөгдөл: серверийн duty-schedule.json (/api/duty-schedule), байхгүй бол энэ хөтчийн хуулбар.
// Нэг мөрөнд: Өнөөдөр (1-р ээлж | 2-р ээлж) + Маргааш / дараагийн ажлын өдөр (1-р ээлж | 2-р ээлж)
// =====================================================================
const DUTY_KEY = 'dutyScheduleV1';
const DUTY_WEEKDAYS = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
const DUTY_REFRESH_MS = 30000;
let dutySig = '';
let dutyRemoteRaw = '';   // серверээс авсан жижүүрийн хуваарь (JSON текст)
let dutyDebug = '';       // оношилгооны мэдээлэл (хаягийн ард ?debug=1 нэмэхэд харагдана)
const DUTY_DEBUG = /(^|[?&])debug(=|&|$)/.test(location.search);

async function dutyFetchRemote() {
  try {
    const r = await fetch('/api/duty-schedule', { cache: 'no-store' });
    if (!r.ok) { dutyDebug = `GET /api/duty-schedule → HTTP ${r.status} (сервер шинэ биш эсвэл endpoint алга)`; return; }
    const j = await r.json();
    if (!j || !Array.isArray(j.teachers) || !j.teachers.length) {
      dutyDebug = `Сервер хариу өгсөн боловч багшгүй байна: ${JSON.stringify(j).slice(0, 80)} (duty-schedule.json серверт алга эсвэл хоосон)`;
      return;
    }
    dutyDebug = `Серверээс авлаа: ${j.teachers.length} багш, ${Object.keys(j.checks || {}).length} тэмдэглэгээ`;
    const raw = JSON.stringify(j);
    if (raw !== dutyRemoteRaw) {
      dutyRemoteRaw = raw; dutySig = '';
      if (typeof svDutyRefresh === 'function') svDutyRefresh();
    }
  } catch (e) {
    dutyDebug = `Алдаа: ${e && e.message ? e.message : e}`;
  }
}

function dutyFmt(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dutyNorm(s) {
  const map = { A:'А', B:'В', C:'С', E:'Е', H:'Н', K:'К', M:'М', O:'О', P:'Р', T:'Т', X:'Х', Y:'У' };
  return String(s || '').replace(/[\s.]+/g, '').toUpperCase().replace(/[ABCEHKMOPTXY]/g, ch => map[ch]);
}

function dutyLoadData() {
  // Эхлээд серверийн өгөгдөл, байхгүй бол энэ хөтчийн (localStorage) өгөгдөл
  let raw = dutyRemoteRaw;
  if (!raw) {
    try { raw = localStorage.getItem(DUTY_KEY) || ''; } catch (e) { /* хандах эрхгүй */ }
  }
  const byShift = { 1: {}, 2: {} };
  let off = new Set();
  if (!raw) return { raw: '', byShift, off };
  try {
    const st = JSON.parse(raw);
    const order = Array.isArray(st.teachers) ? st.teachers : [];
    off = new Set(Array.isArray(st.off) ? st.off : []);
    Object.keys(st.checks || {}).forEach(k => {
      if (!st.checks[k]) return;
      const [date, name, shift] = k.split('|');
      if ((shift !== '1' && shift !== '2') || !date || !name || off.has(date)) return;
      (byShift[shift][date] = byShift[shift][date] || []).push(name);
    });
    // Админ дахь мөрийн дарааллаар эрэмбэлнэ
    [1, 2].forEach(s => Object.keys(byShift[s]).forEach(d => {
      byShift[s][d].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    }));
  } catch (e) { console.warn('Жижүүрийн хуваарь уншиж чадсангүй:', e); }
  return { raw, byShift, off };
}

// Маргааш (амралтын өдөр бол дараагийн ажлын өдөр)
function dutyNextWorkday(now, off) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < 14; i++) {
    d.setDate(d.getDate() + 1);
    const wd = d.getDay();
    if (wd === 0 || wd === 6 || off.has(dutyFmt(d))) continue;
    return new Date(d);
  }
  return null;
}

function dutyPeopleHtml(names) {
  if (!names || !names.length) return '<span class="duty-none">—</span>';
  const byNorm = new Map();
  (teachersData || []).forEach(t => { if (t && t.name) byNorm.set(dutyNorm(t.name), t); });
  return names.map(n => {
    const t = byNorm.get(dutyNorm(n));
    const src = (t && t.image) || AVATAR_FALLBACK;
    return `<span class="duty-person"><img src="${escapeHtml(src)}" alt="" onerror="this.onerror=null;this.src=AVATAR_FALLBACK"><span class="duty-pname">${escapeHtml(n)}</span></span>`;
  }).join('');
}

function dutyDayHtml(label, date, data, activeShift) {
  if (!date) return '';
  const key = dutyFmt(date);
  const sub = `${date.getMonth() + 1}/${date.getDate()} ${DUTY_WEEKDAYS[date.getDay()]}`;
  const shifts = [1, 2].map(s => `
      <div class="duty-shift shift-${s}${activeShift === s ? ' is-active' : ''}">
        <span class="duty-shift-tag">${s}-р ээлж</span>
        <span class="duty-people">${dutyPeopleHtml(data.byShift[s][key])}</span>
      </div>`).join('');
  return `
    <div class="duty-daybox">
      <div class="duty-day-label"><b>${escapeHtml(label)}</b><small>${escapeHtml(sub)}</small></div>
      ${shifts}
    </div>`;
}

function updateDutyStrip(now) {
  const box = document.getElementById('dutyStrip');
  if (!box) return;

  const data = dutyLoadData();
  const today = dutyFmt(now);
  const isWeekday = now.getDay() >= 1 && now.getDay() <= 5;
  const activeShift = isWeekday ? ((now.getHours() * 60 + now.getMinutes()) < (13 * 60 + 30) ? 1 : 2) : 0;

  const sig = [today, activeShift, data.raw, roomsVersion, (teachersData || []).length, DUTY_DEBUG ? dutyDebug : ''].join('|');
  if (sig === dutySig) return;
  dutySig = sig;

  const debugHtml = DUTY_DEBUG
    ? `<div class="duty-debug">🛠 ${escapeHtml(dutyDebug || 'сервертэй холбогдож байна...')} · эх сурвалж: ${dutyRemoteRaw ? 'сервер' : (data.raw ? 'энэ хөтчийн хуулбар' : 'алга')}</div>`
    : '';

  if (!data.raw) {
    if (DUTY_DEBUG) {
      box.style.display = 'flex';
      box.innerHTML = '<div class="duty-strip-title">🧑‍🏫 Жижүүр багш</div>' + debugHtml;
    } else {
      box.style.display = 'none';
    }
    return;
  }
  box.style.display = 'flex';

  const next = dutyNextWorkday(now, data.off);
  let nextLabel = 'Дараагийн өдөр';
  if (next) {
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    nextLabel = dutyFmt(next) === dutyFmt(tomorrow) ? 'Маргааш' : `${DUTY_WEEKDAYS[next.getDay()]} гараг`;
  }

  box.innerHTML = `
    <div class="duty-strip-title">🧑‍🏫 Жижүүр багш</div>
    ${dutyDayHtml('Өнөөдөр', new Date(now.getFullYear(), now.getMonth(), now.getDate()), data, activeShift)}
    <div class="duty-sep"></div>
    ${dutyDayHtml(nextLabel, next, data, 0)}
    ${debugHtml}`;
}

(function initDutyStrip() {
  const box = document.getElementById('dutyStrip');
  if (!box) return;

  // Серверийн өгөгдлийг үе үе шинэчилнэ
  setInterval(dutyFetchRemote, DUTY_REFRESH_MS);

  // Админ өөр табд өөрчлөлт хийвэл шууд шинэчилнэ
  window.addEventListener('storage', e => { if (e.key === DUTY_KEY) dutySig = ''; });

  dutyFetchRemote().then(() => updateDutyStrip(new Date()));
  updateDutyStrip(new Date());
})();

// =====================================================================
// 📅 ЖИЖҮҮР БАГШИЙН ХУВААРЬ — Google Calendar маягийн сарын календарь
// (Хуваарь харах → "Жижүүр багшийн хуваарь")
// Өдөр бүр дээр тухайн өдрийн жижүүр багшийн зураг, нэр, утас гарна.
// Мөн Монгол Улсын баяр, тэмдэглэлт өдрүүд (доорх жагсаалтаас) харагдана.
// Гадны сан ашиглаагүй (CDN-ээс хамаарахгүй) тул kiosk дээр найдвартай ажиллана.
// =====================================================================
const DCAL_MONTH_WEEKDAYS = ['Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба', 'Ням'];

// --- Жил бүр ижил өдөр тохиодог (сар-өдөр) ---
// type: 'holiday' = бүх нийтийн амралтын өдөр (хар ногоон), 'special' = тэмдэглэлт өдөр (цайвар ногоон)
const DCAL_FIXED = [
  { md: '01-01', title: 'Шинэ жил', type: 'holiday' },
  { md: '01-13', title: 'Үндсэн хуулийн өдөр', type: 'special' },
  { md: '03-01', title: 'Эх орончдын өдөр', type: 'special' },
  { md: '03-08', title: 'Олон улсын эмэгтэйчүүдийн өдөр', type: 'holiday' },
  { md: '03-18', title: 'Монгол цэргийн өдөр', type: 'special' },
  { md: '04-07', title: 'Эрүүл мэндийн өдөр', type: 'special' },
  { md: '06-01', title: 'Хүүхдийн баяр', type: 'holiday' },
  { md: '07-10', title: 'Төрийн далбааны өдөр', type: 'special' },
  { md: '07-11', title: 'Наадам', type: 'holiday' },
  { md: '07-12', title: 'Наадам', type: 'holiday' },
  { md: '07-13', title: 'Наадам', type: 'holiday' },
  { md: '08-25', title: 'Залуучуудын өдөр', type: 'special' },
  { md: '09-01', title: 'Мэдлэгийн өдөр', type: 'special' },
  { md: '09-10', title: 'Улс төрийн хэлмэгдэгсдийн дурсгалын өдөр', type: 'special' },
  { md: '10-01', title: 'Ахмадын өдөр', type: 'special' },
  { md: '10-29', title: 'Нийслэл хотын өдөр', type: 'special' },
  { md: '11-26', title: 'Бүгд Найрамдах Улс тунхагласан өдөр', type: 'holiday' },
  { md: '12-10', title: 'Ардчилал, хүний эрхийн өдөр', type: 'special' },
  { md: '12-29', title: 'Үндэсний эрх чөлөөний баярын өдөр', type: 'holiday' }
];

// --- Сарын тооллоор (жил бүр өөр) тохиодог өдрүүд: ЖИЛ БҮРИЙН ӨДРИЙГ ЭНД НЭМНЭ ---
// Цагаан сар, Чингис хааны өдөр, Бурхан багшийн Дүйчин өдөр зэрэг. { from, to (заавал биш), title, type }
const DCAL_LUNAR = [
  { from: '2026-02-17', title: 'Цагаан сарын битүүн', type: 'special' },
  { from: '2026-02-18', to: '2026-02-20', title: 'Цагаан сар', type: 'holiday' },
  { from: '2026-05-31', title: 'Бурхан багшийн Дүйчин өдөр', type: 'special' },
  { from: '2026-11-10', title: 'Их эзэн Чингис хааны өдөр', type: 'holiday' }
  // 2027 оны Цагаан сар, Чингис хааны өдрийг батлагдсан даруйд энд нэмнэ. Жишээ:
  // { from: '2027-02-07', to: '2027-02-09', title: 'Цагаан сар', type: 'holiday' },
];

// --- Сургуулийн өөрийн арга хэмжээ (эцэг эхийн хурал, шалгалт гэх мэт) ---
// type: 'event' (шар). Жишээ: { from: '2026-11-05', title: 'Эцэг эхийн хурал', type: 'event' }
const DCAL_CUSTOM = [];

function dcalEventsFor(key) {
  const out = [];
  const md = key.slice(5);
  DCAL_FIXED.forEach(e => { if (e.md === md) out.push(e); });
  DCAL_LUNAR.concat(DCAL_CUSTOM).forEach(e => {
    if (key >= e.from && key <= (e.to || e.from)) out.push(e);
  });
  // амралтын өдөр эхэнд, дараа нь тэмдэглэлт өдөр, сургуулийн арга хэмжээ
  const rank = { holiday: 0, special: 1, event: 2 };
  return out.sort((a, b) => (rank[a.type] ?? 3) - (rank[b.type] ?? 3));
}

function svDutyMonthKey() {
  if (!/^\d{4}-\d{2}$/.test(svState.dutyMonth || '')) {
    const n = new Date();
    svState.dutyMonth = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
  }
  return svState.dutyMonth;
}

function svDutyNav(dir) {
  const [y, m] = svDutyMonthKey().split('-').map(Number);
  const d = dir === 0 ? new Date() : new Date(y, m - 1 + dir, 1);
  svState.dutyMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  renderSvDutyCal();
}

function svDutyRefresh() {
  if (typeof mainView !== 'undefined' && mainView === 'schedule' && svState.sub === 'duty') renderSvDutyCal();
}

function renderSvDutyShell(box) {
  box.innerHTML = `
    <div class="sv-title">🧑‍🏫 Жижүүр багшийн хуваарь</div>
    <div class="dcal-toolbar">
      <button type="button" class="dcal-btn" data-action="duty-nav" data-dir="0">Өнөөдөр</button>
      <button type="button" class="dcal-nav" data-action="duty-nav" data-dir="-1" title="Өмнөх сар">‹</button>
      <button type="button" class="dcal-nav" data-action="duty-nav" data-dir="1" title="Дараагийн сар">›</button>
      <div id="dcalTitle" class="dcal-title"></div>
      <div class="dcal-legend">
        <span class="dcal-dot shift-1"></span>1-р ээлж (Ү/ө)
        <span class="dcal-dot shift-2"></span>2-р ээлж (Ү/х)
        <span class="dcal-dot ev-holiday"></span>Баярын өдөр
        <span class="dcal-dot ev-special"></span>Тэмдэглэлт өдөр
      </div>
    </div>
    <div id="svDutyCal"></div>`;
  renderSvDutyCal();
}

function svDutyPill(name, shift, byNorm) {
  const t = byNorm.get(dutyNorm(name));
  const src = (t && t.image) || AVATAR_FALLBACK;
  const phone = t && t.phone ? String(t.phone) : '';
  const open = t ? ` data-action="open-teacher" data-id="${escapeHtml(t.id)}"` : '';
  return `<div class="dcal-pill shift-${shift}"${open} title="${escapeHtml(name)} · ${shift}-р ээлж${phone ? ' · ' + escapeHtml(phone) : ''}">
      <img src="${escapeHtml(src)}" alt="" onerror="this.onerror=null;this.src=AVATAR_FALLBACK">
      <span class="dcal-ptxt"><b>${escapeHtml(name)}</b>${phone ? `<small>📱 ${escapeHtml(phone)}</small>` : ''}</span>
    </div>`;
}

function renderSvDutyCal() {
  const box = document.getElementById('svDutyCal');
  if (!box) return;

  const [y, m] = svDutyMonthKey().split('-').map(Number);
  const titleEl = document.getElementById('dcalTitle');
  if (titleEl) titleEl.textContent = `${y} оны ${m}-р сар`;

  const data = dutyLoadData();
  const byNorm = new Map();
  (teachersData || []).forEach(t => { if (t && t.name) byNorm.set(dutyNorm(t.name), t); });

  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  const lead = (first.getDay() + 6) % 7;                    // Даваа гаригаас эхэлнэ
  const total = Math.ceil((lead + last.getDate()) / 7) * 7;
  const todayKey = dutyFmt(new Date());

  const head = DCAL_MONTH_WEEKDAYS.map(d => `<div class="dcal-wd">${d}</div>`).join('');
  let cells = '';
  for (let i = 0; i < total; i++) {
    const d = new Date(y, m - 1, 1 - lead + i);
    const key = dutyFmt(d);
    const inMonth = d.getMonth() === m - 1;
    const wd = (d.getDay() + 6) % 7;                         // 0..6 (Да..Ня)
    const isToday = key === todayKey;
    const label = d.getDate() === 1 ? `${d.getMonth() + 1}-р сарын 1` : String(d.getDate());

    const evs = dcalEventsFor(key);
    const evHtml = evs.map(e =>
      `<div class="dcal-ev ev-${e.type}" title="${escapeHtml(e.title)}">${escapeHtml(e.title)}</div>`).join('');
    const pills = [1, 2].map(s =>
      (data.byShift[s][key] || []).map(n => svDutyPill(n, s, byNorm)).join('')).join('');
    const isHoliday = evs.some(e => e.type === 'holiday');

    cells += `
      <div class="dcal-cell${inMonth ? '' : ' other'}${wd >= 5 ? ' weekend' : ''}${isToday ? ' today' : ''}${isHoliday ? ' holiday' : ''}">
        <div class="dcal-num"><span>${label}</span></div>
        <div class="dcal-events">${evHtml}${pills}</div>
      </div>`;
  }

  const empty = data.raw ? '' : '<div class="dcal-note">Жижүүрийн хуваарь одоогоор оруулаагүй байна.</div>';
  box.innerHTML = `${empty}<div class="dcal"><div class="dcal-head">${head}</div><div class="dcal-grid">${cells}</div></div>`;
}


// 📍 Хэрлэн сум — Google Maps дэд цэс (чингис хот)
const KHERLEN_LAT = 47.3194554, KHERLEN_LNG = 110.6585068;
const KHERLEN_MAPS_URL = 'https://www.google.com/maps/@47.3194554,110.6585068,2248m/data=!3m1!1e3!5m1!1e2?entry=ttu&g_ep=EgoyMDI2MTAyMC4wIKXMDSoASAFQAw%3D%3D';

function setKherlenMap(type) {
  if (type === 'open') {
    window.open(KHERLEN_MAPS_URL, '_blank', 'noopener');
    return;
  }
  const frame = document.getElementById('kherlenMap');
  if (frame) {
    frame.src = 'https://maps.google.com/maps?q=' + KHERLEN_LAT + ',' + KHERLEN_LNG +
      '&z=15&t=' + (type === 'k' ? 'k' : 'm') + '&hl=mn&output=embed';
  }
  document.querySelectorAll('#kherlenView .sv-menu-btn[data-kmap]').forEach(b => {
    if (b.dataset.kmap !== 'open') b.classList.toggle('active', b.dataset.kmap === type);
  });
}

document.addEventListener('click', function (e) {
  const b = e.target.closest('#kherlenView .sv-menu-btn[data-kmap]');
  if (b) setKherlenMap(b.dataset.kmap);
});


// =====================================================================
// 📋 ӨНӨӨДРИЙН ИРЦ — жижүүр багш гар утаснаасаа (/irts.html) оруулсан мэдээллийг 5 секунд тутам шинэчилнэ
// =====================================================================
let attSig = '';

function attActiveShift(now) {
  return (now.getHours() * 60 + now.getMinutes()) < (13 * 60 + 30) ? 1 : 2;
}

async function fetchAttendance() {
  try {
    const r = await fetch('/api/attendance/today', { cache: 'no-store' });
    if (!r.ok) return;
    const d = await r.json();
    const active = attActiveShift(new Date());
    const sig = d.date + '|' + active + '|' + JSON.stringify(d.day);
    if (sig === attSig) return;
    attSig = sig;
    renderAttendance(d, active);
  } catch (e) { /* сүлжээний алдааг үл тоомсорлоно */ }
}

function renderAttendance(d, active) {
  const box = document.getElementById('attendanceBody');
  if (!box) return;
  const dt = document.getElementById('attDate');
  if (dt) dt.textContent = String(d.date || '').replace(/-/g, '.');
  const order = active === 1 ? [1, 2] : [2, 1];
  box.innerHTML = order.map(s => attShiftHtml(s, d, s === active)).join('');
}

function attShiftHtml(s, d, isActive) {
  const labels = (d.classes && d.classes[s]) || [];
  const sh = d.day && d.day[s];
  const rows = (sh && sh.rows) || {};
  let total = 0, sick = 0, leave = 0, abs = 0, n = 0;
  const absent = [], missing = [];

  labels.forEach(l => {
    const r = rows[l];
    if (!r) { missing.push(l); return; }
    n++;
    total += r.total; sick += r.sick; leave += r.leave; abs += r.abs;
    if (r.sick + r.leave + r.abs > 0) absent.push({ l, r });
  });

  const head = `<div class="att-head"><b>${s}-р ээлж</b><span>${n}/${labels.length} анги оруулсан${sh && sh.by ? ' · ' + escapeHtml(sh.by) : ''}${sh && sh.at ? ' · ' + new Date(sh.at).toTimeString().slice(0, 5) : ''}</span></div>`;
  const cls = `att-shift${isActive ? ' att-active' : ''}`;

  if (!n) {
    return `<div class="${cls}">${head}<div class="att-empty">Ирц оруулаагүй байна</div></div>`;
  }

  const away = sick + leave + abs;
  const came = total - away;
  const pct = total ? (came / total * 100).toFixed(1) : '0';

  const absHtml = absent.map(({ l, r }) => {
    const parts = [];
    if (r.sick) parts.push('өвч ' + r.sick);
    if (r.leave) parts.push('чөл ' + r.leave);
    if (r.abs) parts.push('тас ' + r.abs);
    const names = [];
    if (r.absNames) names.push('Тасалсан: ' + escapeHtml(r.absNames));
    if (r.lateNames) names.push('Хоцорсон: ' + escapeHtml(r.lateNames));
    return `<div class="att-abs"><b>${escapeHtml(l)}</b> — ${parts.join(' · ')}${names.length ? `<small>${names.join(' · ')}</small>` : ''}</div>`;
  }).join('');

  const noteHtml = sh && sh.note ? `<div class="att-abs">📝 ${escapeHtml(sh.note)}</div>` : '';
  const missHtml = missing.length ? `<div class="att-missing">Оруулаагүй: ${missing.map(escapeHtml).join(', ')}</div>` : '';

  return `<div class="${cls}">${head}
    <div class="att-big">${came} / ${total}<small>${pct}%</small></div>
    <div class="att-stats">Өвчтэй <b>${sick}</b> · Чөлөөтэй <b>${leave}</b> · Тасалсан <b>${abs}</b></div>
    ${absHtml}${noteHtml}${missHtml}</div>`;
}

window.addEventListener('DOMContentLoaded', () => {
  fetchAttendance();
  setInterval(fetchAttendance, 5000);
});


// =====================================================================
// 📅 КАЛЕНДАР (сараар харагдана) + real time цаг
// =====================================================================
const CAL_DOW = ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'];
const CAL_DOW_FULL = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба']; // getDay(): 0 = Ням
// Тэмдэглэлт өдрүүд ("сар-өдөр"). Хүсвэл энд нэмж/засаж болно.
const CAL_NOTABLE = {
  '01-01': 'Шинэ жил',
  '03-08': 'Олон улсын эмэгтэйчүүдийн өдөр',
  '06-01': 'Эх, хүүхдийн баяр',
  '07-11': 'Үндэсний их баяр наадам',
  '11-26': 'Бүгд Найрамдах Улс тунхагласан өдөр',
  '12-29': 'Үндэсний эрх чөлөөний өдөр'
};
let calY = new Date().getFullYear(), calM = new Date().getMonth(), calLastDay = '';

function calPad(n) { return String(n).padStart(2, '0'); }

function calRender() {
  const grid = document.getElementById('calGrid');
  if (!grid) return;
  const now = new Date();
  const startOffset = (new Date(calY, calM, 1).getDay() + 6) % 7;   // Даваагаас эхэлнэ
  const dim = new Date(calY, calM + 1, 0).getDate();
  let html = CAL_DOW.map((d, i) => `<div class="cal-h${i > 4 ? ' we' : ''}">${d}</div>`).join('');
  for (let i = 0; i < startOffset; i++) html += '<div class="cal-c off"></div>';
  const notes = [];
  for (let d = 1; d <= dim; d++) {
    const dow = (startOffset + d - 1) % 7;
    const key = calPad(calM + 1) + '-' + calPad(d);
    const isToday = d === now.getDate() && calM === now.getMonth() && calY === now.getFullYear();
    const hol = CAL_NOTABLE[key];
    if (hol) notes.push(`<b>${d}</b> — ${hol}`);
    html += `<div class="cal-c${dow > 4 ? ' we' : ''}${hol ? ' hol' : ''}${isToday ? ' today' : ''}"${hol ? ` title="${hol}"` : ''}>${d}</div>`;
  }
  grid.innerHTML = html;
  document.getElementById('calMonthTitle').textContent = `${calY} оны ${calM + 1}-р сар`;
  document.getElementById('calNotes').innerHTML = notes.join(' · ');
}

function calMove(delta) {
  calM += delta;
  if (calM < 0) { calM = 11; calY--; }
  if (calM > 11) { calM = 0; calY++; }
  calRender();
}
function calToday() {
  const n = new Date();
  calY = n.getFullYear(); calM = n.getMonth();
  calRender();
}

function calTick() {
  const t = document.getElementById('calTime');
  if (!t) return;
  const n = new Date();
  t.textContent = n.toTimeString().slice(0, 8);
  const dayKey = `${n.getFullYear()}.${calPad(n.getMonth() + 1)}.${calPad(n.getDate())}`;
  if (dayKey !== calLastDay) {
    calLastDay = dayKey;
    document.getElementById('calDate').textContent = `${dayKey} · ${CAL_DOW_FULL[n.getDay()]} гараг`;
    calRender();   // шөнө дунд өдөр солигдоход өнөөдрийг шинэчилнэ
  }
}

window.addEventListener('DOMContentLoaded', () => {
  calTick();
  setInterval(calTick, 1000);
});

// =====================================================================
// 🌤️ ЦАГ АГААР + АГААРЫН ЧАНАР — Хэнтий аймаг, Хэрлэн сум (Чингис хот, Өндөрхаан)
// Эх сурвалж: Open-Meteo (API түлхүүр шаардахгүй, үнэгүй)
// =====================================================================
const WX_LAT = 47.3167, WX_LON = 110.65;
const WX_REFRESH_MS = 10 * 60 * 1000;

function wxInfo(code, isDay) {
  if (code === 0) return isDay === 0 ? ['🌙', 'Цэлмэг'] : ['☀️', 'Цэлмэг'];
  if (code === 1) return ['🌤️', 'Голдуу цэлмэг'];
  if (code === 2) return ['⛅', 'Багавтар үүлтэй'];
  if (code === 3) return ['☁️', 'Үүлэрхэг'];
  if (code === 45 || code === 48) return ['🌫️', 'Манантай'];
  if (code >= 51 && code <= 57) return ['🌦️', 'Шиврээ бороо'];
  if (code >= 61 && code <= 67) return ['🌧️', 'Бороотой'];
  if (code >= 71 && code <= 77) return ['❄️', 'Цастай'];
  if (code >= 80 && code <= 82) return ['🌧️', 'Аадар бороо'];
  if (code === 85 || code === 86) return ['🌨️', 'Цасан шуурга'];
  if (code >= 95) return ['⛈️', 'Аянга цахилгаантай'];
  return ['🌡️', '—'];
}

// АНУ-ын AQI шкал
function aqiInfo(v) {
  if (v == null) return ['#475569', '—'];
  if (v <= 50) return ['#4ade80', 'Сайн'];
  if (v <= 100) return ['#facc15', 'Дунд'];
  if (v <= 150) return ['#fb923c', 'Мэдрэмтгий хүмүүст муу'];
  if (v <= 200) return ['#f87171', 'Муу'];
  if (v <= 300) return ['#c084fc', 'Маш муу'];
  return ['#be123c', 'Аюултай'];
}

async function fetchWeather() {
  const body = document.getElementById('weatherBody');
  if (!body) return;
  const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${WX_LAT}&longitude=${WX_LON}`
    + `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day`
    + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max`
    + `&wind_speed_unit=ms&timezone=Asia%2FUlaanbaatar&forecast_days=4`;
  const aUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${WX_LAT}&longitude=${WX_LON}`
    + `&current=us_aqi,pm2_5,pm10&timezone=Asia%2FUlaanbaatar`;

  const [w, a] = await Promise.allSettled([
    fetch(wUrl).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch(aUrl).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  ]);

  if (w.status !== 'fulfilled' && a.status !== 'fulfilled') {
    if (!body.dataset.ok) body.innerHTML = '<div class="att-empty">⚠ Цаг агаарын мэдээлэл авч чадсангүй (интернэт холболтыг шалгана уу)</div>';
    setTimeout(fetchWeather, 60 * 1000);   // 1 минутын дараа дахин оролдоно
    return;
  }

  let html = `<div class="wx-loc">📍 Хэнтий аймаг, Хэрлэн сум <small>(Чингис хот · Өндөрхаан)</small></div>`;

  if (w.status === 'fulfilled' && w.value.current) {
    const c = w.value.current, dly = w.value.daily;
    const [ico, desc] = wxInfo(c.weather_code, c.is_day);
    html += `<div class="wx-now"><div class="wx-ico">${ico}</div>
      <div class="wx-temp">${Math.round(c.temperature_2m)}°</div>
      <div class="wx-desc">${desc}<small>Мэдрэгдэх ${Math.round(c.apparent_temperature)}° · Чийг ${Math.round(c.relative_humidity_2m)}%<br>Салхи ${Number(c.wind_speed_10m).toFixed(1)} м/с</small></div></div>`;
    if (dly && dly.time) {
      html += '<div class="wx-days">' + dly.time.map((t, i) => {
        const [wi] = wxInfo(dly.weather_code[i], 1);
        const [yy, mm, dd] = t.split('-').map(Number);
        const label = i === 0 ? 'Өнөөдөр' : CAL_DOW_FULL[new Date(yy, mm - 1, dd).getDay()];
        const pop = dly.precipitation_probability_max ? dly.precipitation_probability_max[i] : null;
        return `<div class="wx-day"><b>${label}</b><span class="e">${wi}</span>
          <span class="hi">${Math.round(dly.temperature_2m_max[i])}°</span> / <span class="lo">${Math.round(dly.temperature_2m_min[i])}°</span>
          ${pop != null ? `<br>💧${pop}%` : ''}</div>`;
      }).join('') + '</div>';
    }
  } else {
    html += '<div class="att-empty">Цаг агаарын мэдээлэл түр авагдсангүй</div>';
  }

  if (a.status === 'fulfilled' && a.value.current && a.value.current.us_aqi != null) {
    const c = a.value.current;
    const [col, txt] = aqiInfo(c.us_aqi);
    html += `<div class="wx-aqi" style="border-left-color:${col}"><b>🌫️ Агаарын чанар</b>
      <span class="wx-aqi-n" style="color:${col}">AQI ${Math.round(c.us_aqi)}</span>${txt}
      <small>PM2.5: ${c.pm2_5 != null ? Math.round(c.pm2_5) : '—'} · PM10: ${c.pm10 != null ? Math.round(c.pm10) : '—'} мкг/м³</small></div>`;
  } else {
    html += '<div class="wx-aqi"><b>🌫️ Агаарын чанар</b> — мэдээлэл түр авагдсангүй</div>';
  }

  html += `<div class="wx-foot">Шинэчилсэн ${new Date().toTimeString().slice(0, 5)} · Open-Meteo (загварчилсан мэдээлэл)</div>`;
  body.innerHTML = html;
  body.dataset.ok = '1';
}

window.addEventListener('DOMContentLoaded', () => {
  fetchWeather();
  setInterval(fetchWeather, WX_REFRESH_MS);
});
