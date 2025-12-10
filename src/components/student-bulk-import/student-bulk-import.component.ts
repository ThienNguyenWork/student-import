
import { Component, ChangeDetectionStrategy, signal, computed, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Student, createDefaultStudent, Gender, VaccinationStatus, Diet, Vaccination, defaultVaccinations, AllFamilyContacts, FamilyContact, HealthCheckup, HealthIncident, NutritionalStatus, createDefaultIncident } from '../../models/student.model';

type ManagedFieldKey = 
  // Info
  'birthOrder' | 'totalChildrenInFamily' |
  // Medical History (individual flags, not shown in left panel but used for config)
  'medicalHistory_isFullTerm' | 'medicalHistory_isPremature' | 'medicalHistory_isOverdue' |
  'medicalHistory_needsIntervention' | 'medicalHistory_isAsphyxiated' | 'medicalHistory_hasNosebleeds' |
  'medicalHistory_hasAsthma' | 'medicalHistory_hasAllergies' | 'medicalHistory_hasCongenitalHeartDisease' |
  'medicalHistory_hasSleepIssues' | 'medicalHistory_hasEpilepsy' |
  // Medical History (grouping fields)
  'medicalHistory_group' | 'currentIllnessAndMedication' |
  // Diet
  'mealsPerDay' | 'eatingHabit' | 'mainFoods' | 'likedFoods' | 'dislikedFoods' | 'allergicFoods' |
  // Family
  'familyContacts';


interface ManagedField {
  label: string;
  type: 'single' | 'multiple' | 'boolean' | 'radio' | 'checkbox-group' | 'medical-history-group';
  inputType?: 'text' | 'number';
  path?: string; 
  options?: { label: string; value: any }[];
}

@Component({
  selector: 'app-student-bulk-import',
  templateUrl: './student-bulk-import.component.html',
  styleUrls: ['./student-bulk-import.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class StudentBulkImportComponent {
  // Main state
  students = signal<Student[]>([]);
  selectedStudentIds = signal<Set<number>>(new Set());
  isSaving = signal<boolean>(false);
  successMessage = signal<string | null>(null);

  // Modal states
  isBulkEditModalOpen = signal<boolean>(false);
  openSections = signal<Set<string>>(new Set(['Thông tin về trẻ']));
  
  // State for the new bulk edit modal
  bulkEditStudents = signal<Student[]>([]);
  vaccinationMaps = signal<Map<string, Map<number, VaccinationStatus>>>(new Map());
  activeAssignment = signal<{ fieldKey: ManagedFieldKey | 'vaccination'; value?: any } | null>(null);

  // Health Monitoring UI State
  isHealthSectionActive = signal<boolean>(false);
  activeHealthStudentId = signal<number | null>(null);
  activeCheckupTab = signal<number>(1);
  readonly nutritionalStatusOptions = Object.values(NutritionalStatus);

  managedFieldsConfig: { [key in ManagedFieldKey]: ManagedField } = {
    // Info
    birthOrder: { label: 'Con thứ mấy', type: 'single', inputType: 'number', path: 'birthOrder' },
    totalChildrenInFamily: { label: 'Tổng số con trong gia đình', type: 'single', inputType: 'number', path: 'totalChildrenInFamily' },
    
    // Medical History Grouping
    medicalHistory_group: { label: 'Tiền sử bệnh / tật', type: 'medical-history-group' },
    currentIllnessAndMedication: { label: 'Bệnh đang điều trị & thuốc đang dùng', type: 'multiple', inputType: 'text', path: 'currentIllnessAndMedication' },
    
    // Medical History Flags (for metadata)
    medicalHistory_isFullTerm: { label: 'Đẻ đủ tháng', type: 'boolean', path: 'medicalHistory.isFullTerm' },
    medicalHistory_isPremature: { label: 'Đẻ thiếu tháng', type: 'boolean', path: 'medicalHistory.isPremature' },
    medicalHistory_isOverdue: { label: 'Đẻ thừa tháng', type: 'boolean', path: 'medicalHistory.isOverdue' },
    medicalHistory_needsIntervention: { label: 'Đẻ có can thiệp', type: 'boolean', path: 'medicalHistory.needsIntervention' },
    medicalHistory_isAsphyxiated: { label: 'Đẻ ngạt', type: 'boolean', path: 'medicalHistory.isAsphyxiated' },
    medicalHistory_hasNosebleeds: { label: 'Chảy máu cam', type: 'boolean', path: 'medicalHistory.hasNosebleeds' },
    medicalHistory_hasAsthma: { label: 'Hen', type: 'boolean', path: 'medicalHistory.hasAsthma' },
    medicalHistory_hasAllergies: { label: 'Dị ứng', type: 'boolean', path: 'medicalHistory.hasAllergies' },
    medicalHistory_hasCongenitalHeartDisease: { label: 'Tim bẩm sinh', type: 'boolean', path: 'medicalHistory.hasCongenitalHeartDisease' },
    medicalHistory_hasSleepIssues: { label: 'Khó ngủ', type: 'boolean', path: 'medicalHistory.hasSleepIssues' },
    medicalHistory_hasEpilepsy: { label: 'Động kinh', type: 'boolean', path: 'medicalHistory.hasEpilepsy' },

    // Diet
    mealsPerDay: { label: 'Số bữa ăn/ngày', type: 'single', inputType: 'number', path: 'diet.mealsPerDay' },
    eatingHabit: { label: 'Thói quen ăn uống', type: 'radio', path: 'diet.eatingHabit', options: [{label: 'Dễ ăn', value: 'easy'}, {label: 'Khó ăn', value: 'picky'}]},
    mainFoods: { label: 'Món ăn chính hiện nay', type: 'checkbox-group', path: 'diet.mainFoods', options: [{label: 'Sữa', value: 'milk'}, {label: 'Bột', value: 'flour'}, {label: 'Cháo', value: 'congee'}, {label: 'Cơm', value: 'rice'}]},
    likedFoods: { label: 'Thích ăn món', type: 'multiple', inputType: 'text', path: 'diet.likedFoods' },
    dislikedFoods: { label: 'Không thích ăn món', type: 'multiple', inputType: 'text', path: 'diet.dislikedFoods' },
    allergicFoods: { label: 'Món ăn dị ứng', type: 'multiple', inputType: 'text', path: 'diet.allergicFoods' },
    
    // Family
    familyContacts: { label: 'Người thường xuyên tiếp xúc', type: 'checkbox-group', path: 'familyContacts', options: AllFamilyContacts.map(c => ({label: c, value: c})) }
  };

  infoFieldKeys: ManagedFieldKey[] = ['birthOrder', 'totalChildrenInFamily'];
  medicalHistoryFieldKeys: ManagedFieldKey[] = ['medicalHistory_group'];
  dietFieldKeys: ManagedFieldKey[] = ['mealsPerDay', 'eatingHabit', 'mainFoods', 'likedFoods', 'dislikedFoods', 'allergicFoods'];
  familyFieldKeys: ManagedFieldKey[] = ['familyContacts'];
  
  readonly medicalHistoryBooleanKeys: ManagedFieldKey[] = ['medicalHistory_isFullTerm', 'medicalHistory_isPremature', 'medicalHistory_isOverdue', 'medicalHistory_needsIntervention', 'medicalHistory_isAsphyxiated', 'medicalHistory_hasNosebleeds', 'medicalHistory_hasAsthma', 'medicalHistory_hasAllergies', 'medicalHistory_hasCongenitalHeartDisease', 'medicalHistory_hasSleepIssues', 'medicalHistory_hasEpilepsy'];
  
  sections = [
    { id: 'info', title: 'Thông tin về trẻ', keys: this.infoFieldKeys },
    { id: 'medical', title: 'Tiền sử bệnh / tật', keys: this.medicalHistoryFieldKeys },
    { id: 'diet', title: 'Dinh dưỡng', subtitle: 'Những vấn đề cần lưu ý khác về sức khoẻ của trẻ:', keys: this.dietFieldKeys },
    { id: 'family', title: 'Thông tin gia đình', keys: this.familyFieldKeys },
    { id: 'vaccination', title: 'Tiêm chủng', keys: ['vaccination'] }
  ];

  readonly defaultVaccinationsList = defaultVaccinations();
  readonly VaccinationStatus = VaccinationStatus;

  // Computed signals
  selectedStudentCount = computed(() => this.selectedStudentIds().size);
  isAllSelected = computed(() => this.students().length > 0 && this.selectedStudentCount() === this.students().length);
  
  fieldCompletionStatus = computed(() => {
    const statusMap = new Map<string, boolean>();
    const students = this.bulkEditStudents();
    if (students.length === 0) return statusMap;

    // Check regular fields
    for (const key of Object.keys(this.managedFieldsConfig) as ManagedFieldKey[]) {
      const fieldConfig = this.managedFieldsConfig[key];
      
      if (key === 'medicalHistory_group') {
        let isFieldComplete = true;
        for (const student of students) {
          const hasAtLeastOneChecked = Object.values(student.medicalHistory).some(value => value === true);
          if (!hasAtLeastOneChecked) {
            isFieldComplete = false;
            break;
          }
        }
        statusMap.set(key, isFieldComplete);
        continue;
      }

      if (!fieldConfig.path) continue;

      let isFieldComplete = true;
      for (const student of students) {
        const value = this.getStudentValueByPath(student, fieldConfig.path);
        let isIncomplete = false;
        
        if (value === null) {
          isIncomplete = true;
        } else if (Array.isArray(value) && value.length === 0) {
          isIncomplete = true;
        } else if (key === 'mainFoods' && !Object.values(value).some(v => v)) {
          isIncomplete = true;
        }

        if (isIncomplete) {
          isFieldComplete = false;
          break;
        }
      }
      statusMap.set(key, isFieldComplete);
    }
    
    // Check vaccinations
    for (const vaxDef of this.defaultVaccinationsList) {
      let isVaxComplete = true;
      for (const student of students) {
        const status = this.vaccinationMaps().get(vaxDef.name)?.get(student.id);
        if (status === VaccinationStatus.Unknown) {
          isVaxComplete = false;
          break;
        }
      }
      statusMap.set(vaxDef.name, isVaxComplete);
    }
    
    return statusMap;
  });
  
  sectionCompletionStatus = computed(() => {
    const statusMap = new Map<string, boolean>();
    const students = this.bulkEditStudents();

    if (students.length === 0) {
      return statusMap;
    }

    const fieldStatus = this.fieldCompletionStatus();

    for (const section of this.sections) {
      let isSectionComplete = true;
      if (section.id === 'vaccination') {
        for (const vaxDef of this.defaultVaccinationsList) {
          if (!fieldStatus.get(vaxDef.name)) {
            isSectionComplete = false;
            break;
          }
        }
      } else {
        for (const fieldKey of section.keys as ManagedFieldKey[]) {
          if (!fieldStatus.get(fieldKey)) {
            isSectionComplete = false;
            break;
          }
        }
      }
      statusMap.set(section.title, isSectionComplete);
    }
    return statusMap;
  });

  // Computed signals for Health Monitoring
  activeHealthStudent = computed(() => {
    const studentId = this.activeHealthStudentId();
    if (!studentId) return null;
    return this.bulkEditStudents().find(s => s.id === studentId) ?? null;
  });

  activeCheckup = computed(() => {
    const student = this.activeHealthStudent();
    if (!student) return null;
    return student.healthCheckups.find(c => c.id === this.activeCheckupTab()) ?? null;
  });

  activeBmi = computed(() => {
    const checkup = this.activeCheckup();
    if (!checkup || !checkup.heightCm || !checkup.weightKg) return null;
    const heightM = checkup.heightCm / 100;
    if (heightM <= 0) return null;
    const bmi = checkup.weightKg / (heightM * heightM);
    return parseFloat(bmi.toFixed(2));
  });

  constructor() {
    this.students.set(this.createMockStudents());
  }

  toggleSection(title: string): void {
    this.openSections.update(current => {
      const newSet = new Set(current);
      if (newSet.has(title)) {
        newSet.delete(title);
      } else {
        newSet.add(title);
      }
      return newSet;
    });
  }

  // --- Main Page Logic ---
  toggleStudentSelection(id: number): void {
    this.selectedStudentIds.update(ids => {
      const newIds = new Set(ids);
      newIds.has(id) ? newIds.delete(id) : newIds.add(id);
      return newIds;
    });
  }
  
  toggleSelectAll(): void {
    const allIds = this.students().map(s => s.id);
    this.selectedStudentIds.update(ids => ids.size === allIds.length ? new Set() : new Set(allIds));
  }

  // --- Bulk Edit Modal Logic ---
  openBulkEditModal(): void {
    if (this.selectedStudentCount() === 0) return;
    
    const selectedIds = this.selectedStudentIds();
    const studentsToEdit = this.students().filter(s => selectedIds.has(s.id));
    this.bulkEditStudents.set(JSON.parse(JSON.stringify(studentsToEdit)));
    
    // Process vaccinations
    const vaxMaps = new Map<string, Map<number, VaccinationStatus>>();
    for (const vax of this.defaultVaccinationsList) {
        const studentStatusMap = new Map<number, VaccinationStatus>();
        for (const student of this.bulkEditStudents()) {
            const studentVax = student.vaccinations.find(sv => sv.name === vax.name);
            studentStatusMap.set(student.id, studentVax?.status || VaccinationStatus.Unknown);
        }
        vaxMaps.set(vax.name, studentStatusMap);
    }
    this.vaccinationMaps.set(vaxMaps);

    // Reset UI state
    this.activeAssignment.set(null);
    this.isHealthSectionActive.set(false);
    this.activeHealthStudentId.set(studentsToEdit[0]?.id ?? null);
    this.activeCheckupTab.set(1);
    this.isBulkEditModalOpen.set(true);
  }

  closeBulkEditModal(): void {
    this.isBulkEditModalOpen.set(false);
  }
  
  applyBulkEdit(): void {
    const vaxMaps = this.vaccinationMaps();
    
    const editedStudents = this.bulkEditStudents().map(student => {
      const updatedStudent = JSON.parse(JSON.stringify(student));
      updatedStudent.vaccinations = updatedStudent.vaccinations.map(vax => {
          const studentStatusMap = vaxMaps.get(vax.name);
          if(studentStatusMap && studentStatusMap.has(student.id)) {
              return { ...vax, status: studentStatusMap.get(student.id)! };
          }
          return vax;
      });
      return updatedStudent;
    });

    const editedStudentsById = new Map(editedStudents.map(s => [s.id, s]));
    this.students.update(allStudents => allStudents.map(s => editedStudentsById.get(s.id) || s));

    this.successMessage.set(`Đã cập nhật thông tin cho ${this.selectedStudentCount()} học sinh.`);
    setTimeout(() => this.successMessage.set(null), 3000);
    
    this.closeBulkEditModal();
    this.selectedStudentIds.set(new Set());
  }
  
  // --- Interactive Assignment Logic ---
  selectForAssignment(fieldKey: ManagedFieldKey | 'vaccination', value?: any): void {
    this.isHealthSectionActive.set(false);
    this.activeAssignment.set({ fieldKey, value });
  }

  selectHealthSection(): void {
    this.isHealthSectionActive.set(true);
    this.activeAssignment.set(null);
  }

  selectHealthStudent(studentId: number): void {
    this.activeHealthStudentId.set(studentId);
    this.activeCheckupTab.set(1);
  }

  updateStudentValue(studentId: number, fieldKey: ManagedFieldKey, event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const field = this.managedFieldsConfig[fieldKey];
    if (!field.path) return;

    const stringValue = inputElement.value;
    let finalValue: any;

    if (field.type === 'multiple') {
      finalValue = stringValue.split(',').map(s => s.trim()).filter(s => s.length > 0);
    } else { // 'single'
      if (field.inputType === 'number') {
        if (stringValue === '') {
          finalValue = null;
        } else {
          const num = Number(stringValue);
          finalValue = !isNaN(num) && num >= 1 ? Math.floor(num) : null;
        }
      } else {
        finalValue = stringValue;
      }
    }
    this.updateStudentData(studentId, field.path, finalValue);
  }
  
  updateStudentBooleanValue(studentId: number, fieldKey: ManagedFieldKey, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    const field = this.managedFieldsConfig[fieldKey];
    if (!field.path) return;
    this.updateStudentData(studentId, field.path, isChecked);
  }

  updateStudentRadioValue(studentId: number, fieldKey: ManagedFieldKey, value: any): void {
    const field = this.managedFieldsConfig[fieldKey];
    if (!field.path) return;
    this.updateStudentData(studentId, field.path, value);
  }

  updateStudentCheckboxGroupValue(studentId: number, fieldKey: ManagedFieldKey, optionValue: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    const field = this.managedFieldsConfig[fieldKey];
    if (!field.path) return;
    
    this.bulkEditStudents.update(students => {
        const studentToUpdate = students.find(s => s.id === studentId);
        if (!studentToUpdate) return students;

        const group = this.getStudentValueByPath(studentToUpdate, field.path);
        
        if (Array.isArray(group)) { // For familyContacts
            const newGroup = isChecked 
                ? [...group, optionValue]
                : group.filter(item => item !== optionValue);
            this.setStudentValueByPath(studentToUpdate, field.path, newGroup);
        } else if (typeof group === 'object' && group !== null) { // For mainFoods
            const newGroup = { ...group, [optionValue]: isChecked };
            this.setStudentValueByPath(studentToUpdate, field.path, newGroup);
        }
        return [...students];
    });
  }

  private updateStudentData(studentId: number, path: string, value: any): void {
     this.bulkEditStudents.update(students => {
        const studentToUpdate = students.find(s => s.id === studentId);
        if (studentToUpdate) {
            this.setStudentValueByPath(studentToUpdate, path, value);
        }
        return [...students];
    });
  }

  setVaccinationStatus(studentId: number, vaccineName: string, status: VaccinationStatus): void {
    this.vaccinationMaps.update(vaxMaps => {
        const studentStatusMap = vaxMaps.get(vaccineName);
        if (studentStatusMap) {
            studentStatusMap.set(studentId, status);
        }
        return new Map(vaxMaps);
    });
  }

  // --- Health Data Update Handlers ---

  updateHealthData(updater: (student: Student) => void): void {
    const studentId = this.activeHealthStudentId();
    if (!studentId) return;

    this.bulkEditStudents.update(students => {
      const studentIndex = students.findIndex(s => s.id === studentId);
      if (studentIndex === -1) return students;

      const updatedStudent = { ...students[studentIndex] };
      updater(updatedStudent);

      const newStudents = [...students];
      newStudents[studentIndex] = updatedStudent;
      return newStudents;
    });
  }

  updateCheckupField(event: Event, field: keyof HealthCheckup, checkupId: number): void {
    const input = event.target as HTMLInputElement;
    const value = input.type === 'number' ? (input.value === '' ? null : +input.value) : input.value;
    
    this.updateHealthData(student => {
        const checkup = student.healthCheckups.find(c => c.id === checkupId);
        if(checkup) {
            (checkup as any)[field] = value;
        }
    });
  }

  updateVisionField(event: Event, checkupId: number, glasses: 'With' | 'Without', eye: 'left' | 'right'): void {
      const value = (event.target as HTMLInputElement).value;
      const visionProp = glasses === 'With' ? 'visionWithGlasses' : 'visionWithoutGlasses';
      this.updateHealthData(student => {
          const checkup = student.healthCheckups.find(c => c.id === checkupId);
          if (checkup) {
              checkup[visionProp][eye] = value === '' ? null : +value;
          }
      });
  }

  updateIncidentField(event: Event, incidentId: number, field: keyof HealthIncident): void {
      const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
      this.updateHealthData(student => {
          const incident = student.healthIncidents.find(i => i.id === incidentId);
          if (incident) {
              (incident as any)[field] = value;
          }
      });
  }
  
  addIncident(): void {
      this.updateHealthData(student => {
          student.healthIncidents = [...student.healthIncidents, createDefaultIncident()];
      });
  }

  removeIncident(incidentId: number): void {
      this.updateHealthData(student => {
          if (student.healthIncidents.length > 1) {
              student.healthIncidents = student.healthIncidents.filter(i => i.id !== incidentId);
          }
      });
  }

  // --- Helpers & Mock Data ---
  getStudentValueAsString(student: Student, fieldKey: ManagedFieldKey): string {
    const field = this.managedFieldsConfig[fieldKey];
    if (!field.path) return '';
    const value = this.getStudentValueByPath(student, field.path);
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    return value !== null && value !== undefined ? String(value) : '';
  }

  getStudentValueByPath(student: any, path: string): any {
    return path.split('.').reduce((o, i) => o?.[i], student);
  }

  isCheckboxGroupChecked(student: Student, field: ManagedField, optionValue: string): boolean {
    if (!field.path) return false;
    const value = this.getStudentValueByPath(student, field.path);
    if (Array.isArray(value)) {
        return value.includes(optionValue);
    }
    if (typeof value === 'object' && value !== null) {
        return !!value[optionValue];
    }
    return false;
  }

  private setStudentValueByPath(student: any, path: string, value: any): void {
    const keys = path.split('.');
    let current = student;
    for (let i = 0; i < keys.length - 1; i++) {
      if (current[keys[i]] === undefined || current[keys[i]] === null) current[keys[i]] = {};
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
  }
  
  private createMockStudents(): Student[] {
    return ["Nguyễn Văn An", "Trần Thị Bình", "Lê Minh Cường", "Phạm Thị Dung", "Hoàng Văn Em"]
      .map((name, index) => ({
        ...createDefaultStudent(),
        id: index + 1,
        fullName: name,
        dob: `2015-0${index + 1}-15`,
        gender: index % 2 === 0 ? Gender.Male : Gender.Female,
      }));
  }

  saveAll(): void {
    this.isSaving.set(true);
    this.successMessage.set(null);
    console.log('Saving data:', this.students());
    setTimeout(() => {
      this.isSaving.set(false);
      this.successMessage.set('Đã lưu thành công tất cả thông tin học sinh!');
      setTimeout(() => this.successMessage.set(null), 3000);
    }, 1500);
  }
}
