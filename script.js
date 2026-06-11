let employees = [
  { name: "Иванов Иван Иванович", position: "Менеджер", department: "Продажи", start: "09:00", end: "18:00", status: "Активен", type: "success" },
  { name: "Петров Петр Петрович", position: "Бухгалтер", department: "Бухгалтерия", start: "09:00", end: "18:00", status: "5 опозданий", type: "danger" },
  { name: "Ахметова Алия Сериковна", position: "HR специалист", department: "HR", start: "10:00", end: "19:00", status: "Больничный", type: "info" }
];

let attendance = [
  ["Иванов Иван Иванович", "Продажи", "09:00–18:00", "08:56", "—", "Вовремя", "success"],
  ["Петров Петр Петрович", "Бухгалтерия", "09:00–18:00", "09:14", "—", "Опоздал на 14 мин", "danger"],
  ["Ахметова Алия Сериковна", "HR", "10:00–19:00", "—", "—", "Больничный", "info"],
  ["Сидоров Сергей Сергеевич", "Производство", "08:00–17:00", "07:59", "17:02", "Вовремя", "success"]
];

let cameraStream = null;

function showSection(id) {
  document.querySelectorAll(".section").forEach(section => {
    section.classList.remove("active-section");
  });

  document.getElementById(id).classList.add("active-section");

  document.querySelectorAll(".menu-item").forEach(item => {
    item.classList.remove("active");
  });

  const map = {
    dashboard: 0,
    employees: 1,
    timesheet: 2,
    departments: 3,
    analytics: 4,
    scanner: 5
  };

  document.querySelectorAll(".menu-item")[map[id]].classList.add("active");
}

function renderEmployees() {
  const grid = document.getElementById("employeeGrid");
  if (!grid) return;

  grid.innerHTML = employees.map(emp => `
    <div class="employee-card">
      <h3>${emp.name}</h3>
      <p>${emp.position} | ${emp.department} | Алматы</p>
      <div class="work-time">${emp.start} — ${emp.end}</div>
      <span class="badge ${emp.type}">${emp.status}</span>
    </div>
  `).join("");
}

function renderAttendance() {
  const body = document.getElementById("attendanceBody");
  if (!body) return;

  body.innerHTML = attendance.map(row => `
    <tr class="${row[6] === "danger" ? "late-row" : ""}">
      <td>${row[6] === "danger" ? "<b>" + row[0] + "</b>" : row[0]}</td>
      <td>${row[1]}</td>
      <td>${row[2]}</td>
      <td>${row[6] === "danger" ? "<b>" + row[3] + "</b>" : row[3]}</td>
      <td>${row[4]}</td>
      <td><span class="badge ${row[6]}">${row[5]}</span></td>
    </tr>
  `).join("");
}

function openEmployeeModal() {
  document.getElementById("employeeModal").classList.add("show");
}

function closeEmployeeModal() {
  document.getElementById("employeeModal").classList.remove("show");
}

function addEmployee(event) {
  event.preventDefault();

  const name = document.getElementById("empName").value.trim();
  const position = document.getElementById("empPosition").value.trim();
  const department = document.getElementById("empDepartment").value;
  const start = document.getElementById("empStart").value;
  const end = document.getElementById("empEnd").value;

  const employee = {
    name,
    position,
    department,
    start,
    end,
    status: "Активен",
    type: "success"
  };

  employees.push(employee);
  attendance.push([name, department, `${start}–${end}`, "—", "—", "Не отметился", "danger"]);

  localStorage.setItem("tabelproEmployees", JSON.stringify(employees));
  localStorage.setItem("tabelproAttendance", JSON.stringify(attendance));

  renderEmployees();
  renderAttendance();

  event.target.reset();
  closeEmployeeModal();
  showSection("employees");

  alert("Сотрудник добавлен");
}

function downloadCSV(filename, rows) {
  const csv = rows.map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(";")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

function tableToRows(tableId) {
  const table = document.getElementById(tableId);
  const rows = [];
  table.querySelectorAll("tr").forEach(tr => {
    const row = [];
    tr.querySelectorAll("th,td").forEach(cell => row.push(cell.innerText.trim()));
    rows.push(row);
  });
  return rows;
}

function downloadAttendanceReport() {
  downloadCSV("tabelpro-attendance-report.csv", tableToRows("attendanceTable"));
}

function downloadTimesheetCSV() {
  downloadCSV("tabelpro-timesheet.csv", tableToRows("timesheetTable"));
}

function downloadAbsenceAnalytics() {
  downloadCSV("tabelpro-absence-analytics.csv", tableToRows("absenceTable"));
}

function downloadTimesheetHTML() {
  const table = document.getElementById("timesheetTable").outerHTML;
  const html = `
    <html>
      <head>
        <title>TabelPro Timesheet</title>
        <style>
          body { font-family: Arial; padding: 30px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
          h1 { color: #0f3d2e; }
        </style>
      </head>
      <body>
        <h1>TabelPro — табель учета рабочего времени</h1>
        ${table}
        <script>window.print();<\/script>
      </body>
    </html>
  `;

  const win = window.open("", "_blank");
  win.document.write(html);
  win.document.close();
}

async function startScanner() {
  const video = document.getElementById("scannerVideo");
  const status = document.getElementById("scanStatus");

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    status.textContent = "Ваш браузер не поддерживает доступ к камере. Используйте Chrome или Edge.";
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });

    video.srcObject = cameraStream;
    status.textContent = "Камера включена. Наведите камеру на QR-код или нажмите «Тестовое сканирование».";
  } catch (error) {
    status.textContent = "Не удалось включить камеру. Разрешите доступ к камере в браузере.";
  }
}

function stopScanner() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  const video = document.getElementById("scannerVideo");
  video.srcObject = null;

  document.getElementById("scanStatus").textContent = "Камера остановлена.";
}

function simulateScan() {
  const now = new Date();
  const time = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

  document.getElementById("scanEmployee").textContent = "Петров Петр Петрович";
  document.getElementById("scanTime").textContent = time;
  document.getElementById("scanMark").textContent = "Вход отмечен — опоздание";
  document.getElementById("scanStatus").textContent = "QR-код успешно считан. Данные отправлены HR.";

  attendance[1] = ["Петров Петр Петрович", "Бухгалтерия", "09:00–18:00", time, "—", "Опоздал", "danger"];
  localStorage.setItem("tabelproAttendance", JSON.stringify(attendance));
  renderAttendance();
}

function loadSavedData() {
  const savedEmployees = localStorage.getItem("tabelproEmployees");
  const savedAttendance = localStorage.getItem("tabelproAttendance");

  if (savedEmployees) employees = JSON.parse(savedEmployees);
  if (savedAttendance) attendance = JSON.parse(savedAttendance);
}

loadSavedData();
renderEmployees();
renderAttendance();
