export interface Student {
  id: string;
  name: string;
  class: string;
  year: number; // 1-6
  isArchived: boolean;
  isKhatam: boolean;
  lastReading?: ReadingRecord;
}

export type ReadingType = 'IQRA' | 'QURAN';

export interface ReadingRecord {
  studentId: string;
  timestamp: number;
  type: ReadingType;
  level: string; // "Iqra 1", "Juz 1", etc.
  page: number;
  note?: string;
  teacherId: string;
}

export interface AppState {
  students: Student[];
  records: ReadingRecord[];
  gasUrl: string;
  lastSync: number;
  isDarkMode: boolean;
}

export const ADMIN_PASSWORD = "SERQI789";
