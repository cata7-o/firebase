// SISTEMA DE CALIFICACIONES MEJORADO - 2025
// ⚠️ MANTIENE COMPATIBILIDAD TOTAL CON FIREBASE EXISTENTE
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- CONFIGURACIÓN DE FIREBASE (SIN CAMBIOS) ---
const firebaseConfig = {
  apiKey: "AIzaSyCFHdhTIL-_Ic--itOf2puwtnuY-vlaa2E",
  authDomain: "sistemacalificaciones-6116b.firebaseapp.com",
  projectId: "sistemacalificaciones-6116b",
  storageBucket: "sistemacalificaciones-6116b.firebasestorage.app",
  messagingSenderId: "743937455512",
  appId: "1:743937455512:web:9afde9fc771e96682ca7ed"
};

const appFirebase = initializeApp(firebaseConfig);
const db = getFirestore(appFirebase);

class GradingSystem {
  constructor() {
    this.currentUser = null;
    this.subjects = [];
    this.students = {};
    this.grades = {};
    this.saving = false;
    window.app = this;
    this.init();
  }

  init() {
    this.checkLogin();
  }

  // ===== MÉTODOS DE AUTENTICACIÓN =====
  async login() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!username || !password) {
      this.showAlert('Por favor ingresa usuario y contraseña', 'error');
      return;
    }

    try {
      const docRef = doc(db, "users", username);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const userData = docSnap.data();
        if (userData.password === password) {
          this.currentUser = {
            username: username,
            fullName: userData.fullName
          };
          sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
          this.showAlert('Bienvenido ' + this.currentUser.fullName, 'success');
          await this.showMainApp();
        } else {
          this.showAlert('Contraseña incorrecta', 'error');
        }
      } else {
        this.showAlert('El usuario no existe', 'error');
      }
    } catch (error) {
      console.error("Error en login:", error);
      this.showAlert('Error de conexión', 'error');
    }
  }

  async register() {
    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value.trim();
    const fullName = document.getElementById('registerFullName').value.trim();

    if (!username || !password || !fullName) {
      this.showAlert('Por favor completa todos los campos', 'error');
      return;
    }

    try {
      const docRef = doc(db, "users", username);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        this.showAlert('El usuario ya existe', 'error');
        return;
      }

      await setDoc(doc(db, "users", username), {
        password: password,
        fullName: fullName
      });

      await setDoc(doc(db, "data", username), {
        subjects: [],
        students: {},
        grades: {}
      });

      this.showAlert('Usuario registrado exitosamente', 'success');
      this.showLogin();
    } catch (error) {
      console.error("Error en registro:", error);
      this.showAlert('Error al registrar usuario', 'error');
    }
  }

  logout() {
    this.currentUser = null;
    sessionStorage.removeItem('currentUser');
    this.subjects = [];
    this.students = {};
    this.grades = {};
    this.showLoginForm();
  }

  checkLogin() {
    const savedUser = sessionStorage.getItem('currentUser');
    if (savedUser) {
      this.currentUser = JSON.parse(savedUser);
      this.showMainApp();
    } else {
      this.showLoginForm();
    }
  }

  // ===== GESTIÓN DE UI =====
  showLogin() {
    document.getElementById('loginSection').classList.remove('hidden');
    document.getElementById('registerSection').classList.add('hidden');
  }

  showRegister() {
    document.getElementById('loginSection').classList.add('hidden');
    document.getElementById('registerSection').classList.remove('hidden');
  }

  showLoginForm() {
    document.getElementById('loginForm').classList.remove('hidden');
    document.getElementById('mainApp').classList.add('hidden');
  }

  async showMainApp() {
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    
    // Mostrar nombre del usuario
    const userDisplay = document.getElementById('userDisplay');
    if (userDisplay) {
      userDisplay.textContent = `${this.currentUser.fullName}`;
    }
    
    await this.loadData();
    this.setupEventListeners();
    this.updateAllUI();
  }

  // ===== GESTIÓN DE DATOS EN LA NUBE (SIN CAMBIOS EN ESTRUCTURA) =====
  async loadData() {
    if (!this.currentUser) return;

    try {
      const docRef = doc(db, "data", this.currentUser.username);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        this.subjects = Array.isArray(data.subjects) ? data.subjects : [];
        this.students = typeof data.students === 'object' ? data.students : {};
        this.grades = typeof data.grades === 'object' ? data.grades : {};
      }
    } catch (error) {
      console.error("Error cargando datos:", error);
      this.showAlert('Error cargando tus datos', 'error');
    }
  }

  async saveData() {
    if (!this.currentUser) return;

    this.setSavingState(true);

    const data = {
      subjects: this.subjects,
      students: this.students,
      grades: this.grades
    };

    try {
      await setDoc(doc(db, "data", this.currentUser.username), data);
      setTimeout(() => this.setSavingState(false), 800);
    } catch (error) {
      console.error("Error guardando datos:", error);
      this.showAlert('Error al guardar en la nube', 'error');
      this.setSavingState(false);
    }
  }

  setSavingState(state) {
    this.saving = state;
    const saveIndicator = document.getElementById('saveIndicator');
    if (saveIndicator) {
      if (state) {
        saveIndicator.classList.remove('hidden');
        saveIndicator.textContent = '💾 Guardando...';
      } else {
        saveIndicator.textContent = '✓ Guardado';
        setTimeout(() => saveIndicator.classList.add('hidden'), 2000);
      }
    }
  }

  // ===== GESTIÓN DE MATERIAS =====
  async addSubject() {
    const subjectName = document.getElementById('subjectName').value.trim();

    if (!subjectName) {
      this.showAlert('Por favor ingresa el nombre de la materia', 'error');
      return;
    }

    if (this.subjects.includes(subjectName)) {
      this.showAlert('La materia ya existe', 'error');
      return;
    }

    const newIndex = this.subjects.length;
    this.subjects.push(subjectName);
    this.students[newIndex] = [];
    
    await this.saveData();
    this.updateAllUI();
    document.getElementById('subjectName').value = '';
    this.showAlert('Materia agregada correctamente', 'success');
  }

  async removeSubject(index) {
    const confirmDelete = confirm(
      `¿Estás seguro de que quieres eliminar "${this.subjects[index]}"? Se eliminarán todos los datos.`
    );

    if (confirmDelete) {
      this.subjects.splice(index, 1);

      const newStudents = {};
      for (let i = 0; i < this.subjects.length; i++) {
        newStudents[i] = this.students[i < index ? i : i + 1] || [];
      }
      this.students = newStudents;

      const keysToDelete = [];
      for (let key in this.grades) {
        if (key.startsWith(`subject_${index}_`)) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach(key => delete this.grades[key]);

      await this.saveData();
      this.updateAllUI();
      this.showAlert('Materia eliminada correctamente', 'success');
    }
  }

  // ===== GESTIÓN DE ESTUDIANTES =====
  async addStudent() {
    const studentName = document.getElementById('studentName').value.trim();
    const selectedSubjectIndex = parseInt(document.getElementById('studentSubjectSelect').value);

    if (!studentName || isNaN(selectedSubjectIndex)) {
      this.showAlert('Por favor selecciona una materia e ingresa el nombre del estudiante', 'error');
      return;
    }

    if (this.students[selectedSubjectIndex]?.includes(studentName)) {
      this.showAlert('Este estudiante ya existe en esta materia', 'error');
      return;
    }

    if (!this.students[selectedSubjectIndex]) {
      this.students[selectedSubjectIndex] = [];
    }

    this.students[selectedSubjectIndex].push(studentName);
    await this.saveData();
    this.updateAllUI();
    document.getElementById('studentName').value = '';
    this.showAlert('Estudiante agregado correctamente', 'success');
  }

  async removeStudent(subjectIndex, studentIndex) {
    const studentName = this.students[subjectIndex][studentIndex];
    const confirmDelete = confirm(`¿Eliminar a "${studentName}"?`);

    if (confirmDelete) {
      this.students[subjectIndex].splice(studentIndex, 1);

      const keysToDelete = [];
      for (let key in this.grades) {
        if (key === `subject_${subjectIndex}_student_${studentIndex}_partial_1` ||
            key === `subject_${subjectIndex}_student_${studentIndex}_partial_2` ||
            key === `subject_${subjectIndex}_student_${studentIndex}_partial_3`) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach(key => delete this.grades[key]);

      await this.saveData();
      this.updateAllUI();
      this.showAlert('Estudiante eliminado correctamente', 'success');
    }
  }

  // ===== IMPORTAR DESDE EXCEL =====
  async importStudentsFromFile() {
    const fileInput = document.getElementById('studentFileInput');
    const selectedSubjectIndex = parseInt(document.getElementById('importSubjectSelect').value);

    if (!fileInput.files[0]) {
      this.showAlert('Por favor selecciona un archivo', 'error');
      return;
    }

    if (isNaN(selectedSubjectIndex)) {
      this.showAlert('Por favor selecciona una materia', 'error');
      return;
    }

    const file = fileInput.files[0];
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const data = e.target.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        if (!this.students[selectedSubjectIndex]) {
          this.students[selectedSubjectIndex] = [];
        }

        let addedCount = 0;
        for (let i = 1; i < rows.length; i++) {
          const studentName = rows[i][0]?.toString().trim();
          if (studentName && !this.students[selectedSubjectIndex].includes(studentName)) {
            this.students[selectedSubjectIndex].push(studentName);
            addedCount++;
          }
        }

        if (addedCount > 0) {
          await this.saveData();
          this.updateAllUI();
          this.showAlert(`${addedCount} estudiante(s) importado(s) correctamente`, 'success');
          document.getElementById('studentFileInput').value = '';
        } else {
          this.showAlert('No se encontraron estudiantes nuevos para importar', 'error');
        }
      } catch (error) {
        console.error("Error importando archivo:", error);
        this.showAlert('Error al importar el archivo. Asegúrate de que sea un Excel válido', 'error');
      }
    };

    reader.readAsArrayBuffer(file);
  }

  // ===== GESTIÓN DE CALIFICACIONES =====
  async updateGrade(subjectIndex, studentIndex, partial, value) {
    const grade = parseFloat(value);

    if (isNaN(grade) || grade < 0 || grade > 10) {
      this.showAlert('La calificación debe ser un número entre 0 y 10', 'error');
      return;
    }

    const key = `subject_${subjectIndex}_student_${studentIndex}_partial_${partial}`;
    this.grades[key] = grade;
    await this.saveData();
    this.renderGradesMatrix();
  }

  getGrade(subjectIndex, studentIndex, partial) {
    const key = `subject_${subjectIndex}_student_${studentIndex}_partial_${partial}`;
    return this.grades[key] || '';
  }

  calculateAverage(subjectIndex, studentIndex) {
    const g1 = parseFloat(this.getGrade(subjectIndex, studentIndex, 1)) || 0;
    const g2 = parseFloat(this.getGrade(subjectIndex, studentIndex, 2)) || 0;
    const g3 = parseFloat(this.getGrade(subjectIndex, studentIndex, 3)) || 0;

    if (g1 === 0 && g2 === 0 && g3 === 0) return '';
    return ((g1 + g2 + g3) / 3).toFixed(1);
  }

  calculateTotal(subjectIndex, studentIndex) {
    const g1 = parseFloat(this.getGrade(subjectIndex, studentIndex, 1)) || 0;
    const g2 = parseFloat(this.getGrade(subjectIndex, studentIndex, 2)) || 0;
    const g3 = parseFloat(this.getGrade(subjectIndex, studentIndex, 3)) || 0;

    if (g1 === 0 && g2 === 0 && g3 === 0) return '';
    return (g1 + g2 + g3).toFixed(1);
  }

  getStatus(subjectIndex, studentIndex) {
    const g1 = parseFloat(this.getGrade(subjectIndex, studentIndex, 1)) || 0;
    const g2 = parseFloat(this.getGrade(subjectIndex, studentIndex, 2)) || 0;
    const g3 = parseFloat(this.getGrade(subjectIndex, studentIndex, 3)) || 0;

    if (g1 === 0 && g2 === 0 && g3 === 0) return '';

    const total = g1 + g2 + g3;
    const failedPartials = [g1, g2, g3].filter(g => g < 6).length;

    if (total >= 18 && failedPartials <= 1) return 'APROBADO';
    if (total >= 17 || failedPartials >= 2) return 'EXTRAORDINARIO';
    return 'NO APROBADO';
  }

  // ===== NAVEGACIÓN DE PESTAÑAS =====
  showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));

    const tabElement = document.getElementById(tabName + 'Tab');
    if (tabElement) {
      tabElement.classList.add('active');
    }

    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(btn => {
      const text = btn.textContent.toLowerCase();
      let matches = false;

      if (tabName === 'subjects' && text.includes('materia')) matches = true;
      if (tabName === 'students' && text.includes('estudiante')) matches = true;
      if (tabName === 'grades' && text.includes('calificación')) matches = true;
      if (tabName === 'reports' && text.includes('reporte')) matches = true;

      if (matches) btn.classList.add('active');
    });

    this.updateAllUI();
  }

  setupEventListeners() {
    const studentSelect = document.getElementById('studentSubjectSelect');
    const gradesSelect = document.getElementById('gradesSubjectSelect');

    if (studentSelect) {
      studentSelect.addEventListener('change', (e) => {
        const section = document.getElementById('studentNameSection');
        if (section) {
          if (e.target.value === '') {
            section.classList.add('hidden');
          } else {
            section.classList.remove('hidden');
          }
        }
      });
    }

    if (gradesSelect) {
      gradesSelect.addEventListener('change', () => {
        this.renderGradesMatrix();
      });
    }
  }

  updateAllUI() {
    this.renderSubjects();
    this.renderStudents();
    this.populateSubjectSelectors();
    this.renderGradesMatrix();
  }

  populateSubjectSelectors() {
    const selectors = [
      'studentSubjectSelect',
      'gradesSubjectSelect',
      'reportSubjectSelect',
      'importSubjectSelect'
    ];

    selectors.forEach(selectorId => {
      const select = document.getElementById(selectorId);
      if (select) {
        const currentValue = select.value;
        let html = '<option value="">-- Selecciona una materia --</option>';

        this.subjects.forEach((subject, index) => {
          html += `<option value="${index}">${subject}</option>`;
        });

        select.innerHTML = html;

        if (currentValue && this.subjects[currentValue]) {
          select.value = currentValue;
        }
      }
    });

    const formSection = document.getElementById('studentFormSection');
    const noSubjectsMsg = document.getElementById('noSubjectsMessage');

    if (this.subjects.length === 0) {
      if (formSection) formSection.classList.add('hidden');
      if (noSubjectsMsg) noSubjectsMsg.classList.remove('hidden');
    } else {
      if (formSection) formSection.classList.remove('hidden');
      if (noSubjectsMsg) noSubjectsMsg.classList.add('hidden');
    }
  }

  renderSubjects() {
    const container = document.getElementById('subjectsList');
    if (!container) return;

    if (this.subjects.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>📚 Sin materias</h4>
          <p>Crea tu primera materia para comenzar</p>
        </div>
      `;
      return;
    }

    let html = '';
    this.subjects.forEach((subject, index) => {
      const studentCount = (this.students[index] || []).length;
      html += `
        <div class="subject-item card">
          <div style="flex: 1;">
            <h4>${subject}</h4>
            <p class="text-secondary">${studentCount} estudiante(s)</p>
          </div>
          <button class="btn btn--sm btn--secondary" onclick="app.removeSubject(${index})">
            Eliminar
          </button>
        </div>
      `;
    });

    container.innerHTML = html;
  }

  renderStudents() {
    const container = document.getElementById('studentsList');
    if (!container) return;

    if (this.subjects.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>👥 Sin estudiantes</h4>
          <p>Crea una materia primero</p>
        </div>
      `;
      return;
    }

    let html = '';

    this.subjects.forEach((subject, subjectIndex) => {
      const studentsInSubject = this.students[subjectIndex] || [];

      html += `
        <div class="subject-group">
          <div class="subject-group-header">${subject}</div>
          <div class="students-for-subject">
      `;

      if (studentsInSubject.length === 0) {
        html += `<div class="empty-state"><p>Sin estudiantes</p></div>`;
      } else {
        studentsInSubject.forEach((student, studentIndex) => {
          html += `
            <div class="student-item card" style="margin: 8px;">
              <span>${student}</span>
              <button class="btn btn--sm btn--secondary" onclick="app.removeStudent(${subjectIndex}, ${studentIndex})">
                Eliminar
              </button>
            </div>
          `;
        });
      }

      html += `
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
  }

  renderGradesMatrix() {
    const container = document.getElementById('gradesMatrixContainer');
    if (!container) return;

    const selectedSubjectIndex = parseInt(document.getElementById('gradesSubjectSelect').value);

    if (isNaN(selectedSubjectIndex)) {
      container.innerHTML = '<p class="text-secondary">Selecciona una materia</p>';
      return;
    }

    const subject = this.subjects[selectedSubjectIndex];
    const studentsInSubject = this.students[selectedSubjectIndex] || [];

    if (studentsInSubject.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>Sin estudiantes en ${subject}</p></div>`;
      return;
    }

    let html = `
      <h3>${subject}</h3>
      <div style="overflow-x: auto;">
        <table class="grades-table">
          <thead>
            <tr>
              <th>Estudiante</th>
              <th>P1</th>
              <th>P2</th>
              <th>P3</th>
              <th>Promedio</th>
              <th>Total</th>
              <th>Estatus</th>
            </tr>
          </thead>
          <tbody>
    `;

    studentsInSubject.forEach((student, studentIndex) => {
      const avg = this.calculateAverage(selectedSubjectIndex, studentIndex);
      const total = this.calculateTotal(selectedSubjectIndex, studentIndex);
      const status = this.getStatus(selectedSubjectIndex, studentIndex);

      const statusClass = status === 'APROBADO' ? 'status--success' :
                          status === 'EXTRAORDINARIO' ? 'status--warning' : 'status--error';

      html += `
        <tr>
          <td><strong>${student}</strong></td>
          <td><input class="grade-input" type="number" min="0" max="10" value="${this.getGrade(selectedSubjectIndex, studentIndex, 1)}" onchange="app.updateGrade(${selectedSubjectIndex}, ${studentIndex}, 1, this.value)"></td>
          <td><input class="grade-input" type="number" min="0" max="10" value="${this.getGrade(selectedSubjectIndex, studentIndex, 2)}" onchange="app.updateGrade(${selectedSubjectIndex}, ${studentIndex}, 2, this.value)"></td>
          <td><input class="grade-input" type="number" min="0" max="10" value="${this.getGrade(selectedSubjectIndex, studentIndex, 3)}" onchange="app.updateGrade(${selectedSubjectIndex}, ${studentIndex}, 3, this.value)"></td>
          <td>${avg}</td>
          <td>${total}</td>
          <td><span class="status ${statusClass}">${status}</span></td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </div>
    `;

    container.innerHTML = html;
  }

  // ===== REPORTES Y EXPORTACIÓN =====
  async generateReport() {
    const selectedSubjectIndex = parseInt(document.getElementById('reportSubjectSelect').value);

    if (isNaN(selectedSubjectIndex)) {
      this.showAlert('Por favor selecciona una materia', 'error');
      return;
    }

    const subject = this.subjects[selectedSubjectIndex];
    const studentsInSubject = this.students[selectedSubjectIndex] || [];

    let html = `
      <h2>${subject}</h2>
      <p>Generado el: ${new Date().toLocaleDateString('es-MX')}</p>
      <table class="report-table">
        <thead>
          <tr>
            <th>Estudiante</th>
            <th>P1</th>
            <th>P2</th>
            <th>P3</th>
            <th>Promedio</th>
            <th>Total</th>
            <th>Estatus</th>
          </tr>
        </thead>
        <tbody>
    `;

    studentsInSubject.forEach((student, studentIndex) => {
      const g1 = this.getGrade(selectedSubjectIndex, studentIndex, 1) || '-';
      const g2 = this.getGrade(selectedSubjectIndex, studentIndex, 2) || '-';
      const g3 = this.getGrade(selectedSubjectIndex, studentIndex, 3) || '-';
      const avg = this.calculateAverage(selectedSubjectIndex, studentIndex) || '-';
      const total = this.calculateTotal(selectedSubjectIndex, studentIndex) || '-';
      const status = this.getStatus(selectedSubjectIndex, studentIndex) || '-';

      html += `
        <tr>
          <td>${student}</td>
          <td>${g1}</td>
          <td>${g2}</td>
          <td>${g3}</td>
          <td>${avg}</td>
          <td>${total}</td>
          <td>${status}</td>
        </tr>
      `;
    });

    html += `
        </tbody>
      </table>
    `;

    const reportContainer = document.getElementById('reportOutput');
    if (reportContainer) {
      reportContainer.innerHTML = html;
    }
  }

  printReport() {
    window.print();
  }

  exportToCSV() {
    const selectedSubjectIndex = parseInt(document.getElementById('reportSubjectSelect').value);

    if (isNaN(selectedSubjectIndex)) {
      this.showAlert('Por favor selecciona una materia', 'error');
      return;
    }

    const subject = this.subjects[selectedSubjectIndex];
    const studentsInSubject = this.students[selectedSubjectIndex] || [];

    let csv = 'Estudiante,P1,P2,P3,Promedio,Total,Estatus\n';

    studentsInSubject.forEach((student, studentIndex) => {
      const g1 = this.getGrade(selectedSubjectIndex, studentIndex, 1) || '';
      const g2 = this.getGrade(selectedSubjectIndex, studentIndex, 2) || '';
      const g3 = this.getGrade(selectedSubjectIndex, studentIndex, 3) || '';
      const avg = this.calculateAverage(selectedSubjectIndex, studentIndex) || '';
      const total = this.calculateTotal(selectedSubjectIndex, studentIndex) || '';
      const status = this.getStatus(selectedSubjectIndex, studentIndex) || '';

      csv += `"${student}",${g1},${g2},${g3},${avg},${total},${status}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `calificaciones_${subject}_${new Date().getTime()}.csv`;
    link.click();
  }

  // ===== UTILIDADES =====
  showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert--${type}`;
    alertDiv.textContent = message;

    document.body.appendChild(alertDiv);

    setTimeout(() => {
      alertDiv.classList.add('show');
    }, 10);

    setTimeout(() => {
      alertDiv.classList.remove('show');
      setTimeout(() => alertDiv.remove(), 300);
    }, 3000);
  }
}

// Inicializar cuando carga el DOM
document.addEventListener('DOMContentLoaded', () => {
  window.app = new GradingSystem();
});
