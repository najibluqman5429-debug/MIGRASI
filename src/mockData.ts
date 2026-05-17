import { Student, ReadingRecord } from './types';

export const MOCK_STUDENTS: Student[] = [
  { id: '1', name: 'Ahmad Faiz', class: '6 Bijak', year: 6, isArchived: false, isKhatam: false },
  { id: '2', name: 'Siti Nurhaliza', class: '6 Bijak', year: 6, isArchived: false, isKhatam: true },
  { id: '3', name: 'Zaim Rashid', class: '6 Amanah', year: 6, isArchived: false, isKhatam: false },
  { id: '4', name: 'Nurul Izzah', class: '5 Bijak', year: 5, isArchived: false, isKhatam: false },
  { id: '5', name: 'Muhammad Ali', class: '6 Bijak', year: 6, isArchived: false, isKhatam: false },
  { id: '6', name: 'Fatimah Az-Zahra', class: '4 Bijak', year: 4, isArchived: false, isKhatam: false },
  { id: '7', name: 'Umar Khayyam', class: '6 Amanah', year: 6, isArchived: false, isKhatam: false },
];

export const MOCK_RECORDS: ReadingRecord[] = [
  { studentId: '1', timestamp: Date.now() - 86400000, type: 'IQRA', level: 'Iqra 3', page: 15, teacherId: 'T1' },
  { studentId: '3', timestamp: Date.now(), type: 'QURAN', level: 'Juz 15', page: 300, teacherId: 'T1' },
  { studentId: '5', timestamp: Date.now() - 43200000, type: 'IQRA', level: 'Iqra 1', page: 5, teacherId: 'T1' },
  { studentId: '7', timestamp: Date.now() - 172800000, type: 'IQRA', level: 'Iqra 2', page: 20, teacherId: 'T1' },
];
