
export enum Gender {
  Male = 'Nam',
  Female = 'Nữ',
  Other = ''
}

export enum VaccinationStatus {
  Yes = 'Có',
  No = 'Không',
  Unknown = 'Không nhớ rõ'
}

export interface Vaccination {
  name: string;
  status: VaccinationStatus;
}

export interface Diet {
  mealsPerDay: number | null;
  eatingHabit: 'easy' | 'picky' | null; // Dễ ăn, Khó ăn
  mainFoods: {
    milk: boolean;
    flour: boolean; // Bột
    congee: boolean; // Cháo
    rice: boolean; // Cơm
  };
  likedFoods: string[];
  dislikedFoods: string[];
  allergicFoods: string[];
}

export const FamilyContacts = {
    ONG: 'Ông',
    BA: 'Bà',
    CO: 'Cô',
    DI: 'Dì',
    CHU: 'Chú',
    BAC: 'Bác',
    NGUOI_GIUP_VIEC: 'Người giúp việc'
} as const;

export type FamilyContact = typeof FamilyContacts[keyof typeof FamilyContacts];
export const AllFamilyContacts = Object.values(FamilyContacts);


// --- Health Monitoring Models ---
export enum NutritionalStatus {
  Normal = 'Bình thường',
  Wasting = 'Suy DD thể gầy còm',
  Underweight = 'Suy DD thể nhẹ cân',
  Stunting = 'Suy DD thể thấp còi',
  Overweight = 'Thừa cân',
  Obese = 'Béo phì'
}

export interface Vision {
  right: number | null;
  left: number | null;
}

export interface HealthCheckup {
  id: number; // 1, 2, 3, 4 for the 4 checkups
  date: string | null;
  examiner: string;
  heightCm: number | null;
  weightKg: number | null;
  nutritionalStatus: NutritionalStatus;
  bloodPressureSystolic: number | null;
  bloodPressureDiastolic: number | null;
  heartRate: number | null;
  visionWithoutGlasses: Vision;
  visionWithGlasses: Vision;
}

export interface HealthIncident {
  id: number; // unique id
  time: string | null;
  initialDiagnosis: string;
  treatment: string;
  transferLocation: string;
  notes: string;
}
// --- End Health Monitoring Models ---


export interface Student {
  id: number;
  fullName: string;
  dob: string;
  gender: Gender;
  birthOrder: number | null;
  totalChildrenInFamily: number | null;
  
  // Medical History Flags
  medicalHistory: {
    isFullTerm: boolean;
    isPremature: boolean;
    isOverdue: boolean;
    needsIntervention: boolean;
    isAsphyxiated: boolean;
    hasAsthma: boolean;
    hasSleepIssues: boolean;
    hasAllergies: boolean;
    hasNosebleeds: boolean;
    hasEpilepsy: boolean;
    hasCongenitalHeartDisease: boolean;
  };
  
  currentIllnessAndMedication: string[];
  otherHealthConcerns: string[];
  
  // Family
  fatherName: string;
  fatherPhone: string;
  fatherOccupation: string;
  motherName: string;
  motherPhone: string;
  motherOccupation: string;
  familyAddress: string;
  familyContacts: FamilyContact[];
  
  // Diet
  diet: Diet;

  // Vaccinations
  vaccinations: Vaccination[];

  // Health Monitoring
  healthCheckups: HealthCheckup[];
  healthIncidents: HealthIncident[];
}


export function createDefaultCheckup(id: number): HealthCheckup {
  return {
    id,
    date: null,
    examiner: '',
    heightCm: null,
    weightKg: null,
    nutritionalStatus: NutritionalStatus.Normal,
    bloodPressureSystolic: null,
    bloodPressureDiastolic: null,
    heartRate: null,
    visionWithoutGlasses: { right: null, left: null },
    visionWithGlasses: { right: null, left: null },
  };
}

export function createDefaultIncident(): HealthIncident {
  return {
    id: Date.now() + Math.random(),
    time: null,
    initialDiagnosis: '',
    treatment: '',
    transferLocation: '',
    notes: '',
  };
}


export function createDefaultStudent(): Student {
  return {
    id: Date.now() + Math.random(),
    fullName: '',
    dob: '',
    gender: Gender.Other,
    birthOrder: null,
    totalChildrenInFamily: null,
    medicalHistory: {
      isFullTerm: false,
      isPremature: false,
      isOverdue: false,
      needsIntervention: false,
      isAsphyxiated: false,
      hasAsthma: false,
      hasSleepIssues: false,
      hasAllergies: false,
      hasNosebleeds: false,
      hasEpilepsy: false,
      hasCongenitalHeartDisease: false,
    },
    currentIllnessAndMedication: [],
    otherHealthConcerns: [],
    fatherName: '',
    fatherPhone: '',
    fatherOccupation: '',
    motherName: '',
    motherPhone: '',
    motherOccupation: '',
    familyAddress: '',
    familyContacts: [],
    diet: {
        mealsPerDay: null,
        eatingHabit: null,
        mainFoods: {
            milk: false,
            flour: false,
            congee: false,
            rice: false
        },
        likedFoods: [],
        dislikedFoods: [],
        allergicFoods: []
    },
    vaccinations: defaultVaccinations(),
    healthCheckups: [
      createDefaultCheckup(1),
      createDefaultCheckup(2),
      createDefaultCheckup(3),
      createDefaultCheckup(4),
    ],
    healthIncidents: [createDefaultIncident()],
  };
}

export function defaultVaccinations(): Vaccination[] {
    return [
        { name: 'BCG (phòng lao)', status: VaccinationStatus.Unknown },
        { name: 'Bạch hầu, ho gà, uốn ván - Mũi 1', status: VaccinationStatus.Unknown },
        { name: 'Bạch hầu, ho gà, uốn ván - Mũi 2', status: VaccinationStatus.Unknown },
        { name: 'Bạch hầu, ho gà, uốn ván - Mũi 3', status: VaccinationStatus.Unknown },
        { name: 'Bại liệt - Mũi 1', status: VaccinationStatus.Unknown },
        { name: 'Bại liệt - Mũi 2', status: VaccinationStatus.Unknown },
        { name: 'Bại liệt - Mũi 3', status: VaccinationStatus.Unknown },
        { name: 'Viêm gan B - Sơ sinh', status: VaccinationStatus.Unknown },
        { name: 'Viêm gan B - Mũi 1', status: VaccinationStatus.Unknown },
        { name: 'Viêm gan B - Mũi 2', status: VaccinationStatus.Unknown },
        { name: 'Viêm gan B - Mũi 3', status: VaccinationStatus.Unknown },
        { name: 'Sởi', status: VaccinationStatus.Unknown },
        { name: 'Viêm não Nhật Bản B - Mũi 1', status: VaccinationStatus.Unknown },
        { name: 'Viêm não Nhật Bản B - Mũi 2', status: VaccinationStatus.Unknown },
        { name: 'Viêm não Nhật Bản B - Mũi 3', status: VaccinationStatus.Unknown },
    ];
}
