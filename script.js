let students = [];
let historyLogs = [];
let currentTeacher = null;

window.onload = () => {
    // ตั้งค่าวันที่ปัจจุบันเป็น Default
    const dateInput = document.getElementById('checkDate') || document.getElementById('inputDate');
    if(dateInput) dateInput.value = new Date().toISOString().split('T')[0];
    
    const saved = localStorage.getItem('activeTeacher') || localStorage.getItem('hiclass_session');
    if(saved) {
        currentTeacher = JSON.parse(saved);
        startApp();
    }
};

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

// --- AUTH SYSTEM ---
function register() {
    const data = {
        name: document.getElementById('rName').value,
        user: document.getElementById('rUser').value,
        pass: document.getElementById('rPass').value
    };
    if(!data.user || !data.pass) return alert("กรุณากรอกข้อมูลให้ครบ");
    let teachers = JSON.parse(localStorage.getItem('teachers') || '[]');
    teachers.push(data);
    localStorage.setItem('teachers', JSON.stringify(teachers));
    alert("สมัครสำเร็จ! เข้าสู่ระบบได้เลย");
    closeModal('regModal');
}

function login() {
    const user = document.getElementById('lUser').value;
    const pass = document.getElementById('lPass').value;
    const teachers = JSON.parse(localStorage.getItem('teachers') || '[]');
    const found = teachers.find(t => t.user === user && t.pass === pass);
    if(found) {
        currentTeacher = found;
        localStorage.setItem('activeTeacher', JSON.stringify(found));
        startApp();
        closeModal('loginModal');
    } else alert("ชื่อผู้ใช้หรือรหัสผ่านผิด");
}

function startApp() {
    // ปรับ ID ให้ตรงกับหน้า HTML
    const landing = document.getElementById('landingPage') || document.getElementById('authPage');
    const app = document.getElementById('mainApp');
    const header = document.getElementById('teacherHeader') || document.getElementById('teacherNameDisplay');

    if(landing) landing.classList.add('hidden');
    if(app) app.classList.remove('hidden');
    if(header) header.innerText = currentTeacher.name;

    students = JSON.parse(localStorage.getItem(`students_${currentTeacher.user}`) || '[]');
    historyLogs = JSON.parse(localStorage.getItem(`history_${currentTeacher.user}`) || '[]');
    renderTable();
}

function logout() {
    localStorage.removeItem('activeTeacher');
    localStorage.removeItem('hiclass_session');
    location.reload();
}

// --- STUDENT MGMT ---
function renderTable() {
    const list = document.getElementById('studentList') || document.getElementById('studentRows');
    if(!list) return;
    list.innerHTML = '';
    
    const emptyMsg = document.getElementById('noData') || document.getElementById('emptyMsg');
    if(emptyMsg) emptyMsg.classList.toggle('hidden', students.length > 0);

    students.forEach((s, i) => {
        const tr = document.createElement('tr');
        tr.className = "border-b hover:bg-gray-50 transition";
        tr.innerHTML = `
            <td class="p-4 font-medium text-gray-800">${s.name}</td>
            <td class="p-4 text-center text-gray-500">${s.class || s.level || '-'}</td>
            <td class="p-4 text-center font-bold text-gray-700">${s.no || '-'}</td>
            <td class="p-4">
                <div class="flex justify-center gap-1">
                    ${['มา','สาย','ลา','ป่วย','ขาด'].map(st => `
                        <button onclick="setStatus(${i},'${st}')" class="px-3 py-1.5 rounded-xl text-xs font-bold transition ${s.status === st ? getCol(st) : 'bg-gray-100 text-gray-400'}">${st}</button>
                    `).join('')}
                </div>
            </td>
            <td class="p-4 text-right"><button onclick="del(${i})" class="text-gray-200 hover:text-red-500"><i class="fas fa-trash"></i></button></td>
        `;
        list.appendChild(tr);
    });
}

function getCol(s) {
    if(s==='มา') return 'bg-green-500 text-white shadow-md shadow-green-100';
    if(s==='สาย') return 'bg-yellow-500 text-white shadow-md shadow-yellow-100';
    if(s==='ลา') return 'bg-blue-500 text-white shadow-md shadow-blue-100';
    if(s==='ป่วย') return 'bg-pink-500 text-white shadow-md shadow-pink-100'; // เพิ่มสีชมพูสำหรับป่วย
    return 'bg-red-500 text-white shadow-md shadow-red-100';
}

function setStatus(i, s) { students[i].status = s; save(); }
function del(i) { if(confirm('ลบรายชื่อนักเรียนคนนี้?')) { students.splice(i,1); save(); } }
function markAll() { students.forEach(s => s.status = 'มา'); save(); }
function save() { 
    localStorage.setItem(`students_${currentTeacher.user}`, JSON.stringify(students)); 
    renderTable(); 
}

// --- HISTORY & TABS ---
function saveToHistory() {
    if(students.length === 0) return alert("ยังไม่มีรายชื่อนักเรียน");
    const dateInput = document.getElementById('checkDate') || document.getElementById('inputDate');
    const date = dateInput.value;
    
    const log = {
        id: Date.now(),
        date: date,
        stats: {
            present: students.filter(s => s.status === 'มา').length,
            late: students.filter(s => s.status === 'สาย').length,
            leave: students.filter(s => s.status === 'ลา').length,
            sick: students.filter(s => s.status === 'ป่วย').length, // เพิ่มป่วย
            absent: students.filter(s => s.status === 'ขาด').length
        },
        total: students.length,
        details: JSON.parse(JSON.stringify(students))
    };
    
    historyLogs = historyLogs.filter(h => h.date !== date); 
    historyLogs.unshift(log);
    localStorage.setItem(`history_${currentTeacher.user}`, JSON.stringify(historyLogs));
    alert("บันทึกข้อมูลวันที่ " + date + " เรียบร้อย!");
}

function renderHistory() {
    const grid = document.getElementById('historyGrid') || document.getElementById('historyContainer');
    if(!grid) return;
    grid.innerHTML = historyLogs.map(h => `
        <div class="bg-white p-6 rounded-[2rem] border shadow-sm relative group overflow-hidden transition hover:shadow-md">
            <div class="absolute top-4 right-4"><button onclick="event.stopPropagation(); delHis(${h.id})" class="text-gray-200 hover:text-red-400"><i class="fas fa-times-circle"></i></button></div>
            <div class="text-xl font-bold text-gray-800 mb-4">${h.date}</div>
            <div class="grid grid-cols-2 gap-2 text-xs font-bold">
                <div class="p-2 bg-green-50 text-green-600 rounded-xl text-center">มา: ${h.stats.present}</div>
                <div class="p-2 bg-red-50 text-red-600 rounded-xl text-center">ขาด: ${h.stats.absent}</div>
                <div class="p-2 bg-blue-50 text-blue-600 rounded-xl text-center">ลา: ${h.stats.leave}</div>
                <div class="p-2 bg-pink-50 text-pink-600 rounded-xl text-center">ป่วย: ${h.stats.sick}</div>
            </div>
            <div class="mt-4 text-[10px] text-gray-400 text-center uppercase tracking-widest">นักเรียนทั้งหมด ${h.total} คน</div>
        </div>
    `).join('');
}

function delHis(id) { if(confirm('ลบประวัตินี้?')) { historyLogs = historyLogs.filter(h => h.id !== id); localStorage.setItem(`history_${currentTeacher.user}`, JSON.stringify(historyLogs)); renderHistory(); } }

// --- EXTRA TOOLS ---
function exportCSV() {
    let csv = "\uFEFFเลขที่,ชั้น,ชื่อ,สถานะ\n";
    students.forEach(s => csv += `${s.no},${s.class || s.level},${s.name},${s.status || '-'}\n`);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const date = (document.getElementById('checkDate') || document.getElementById('inputDate')).value;
    link.href = URL.createObjectURL(blob);
    link.download = `checkin_${date}.csv`;
    link.click();
}