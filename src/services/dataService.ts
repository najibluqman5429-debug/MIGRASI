
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  onSnapshot, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  orderBy,
  getDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Student, ReadingRecord } from '../types';
import { forceId } from '../utils';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const dataService = {
  // --- Students ---
  async getStudents(): Promise<Student[]> {
    const path = 'students';
    try {
      const q = query(collection(db, path), orderBy('NAMA_MURID', 'asc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => {
        const data = doc.data() as Student;
        const rawStatus = (data.STATUS_MURID as string) || 'AKTIF';
        const STATUS_MURID = (rawStatus === 'TIDAK AKTIF' || rawStatus === 'TIDAK_AKTIF') ? 'TIDAK_AKTIF' : 'AKTIF';
        return { 
          ...data, 
          ID_MURID: doc.id,
          STATUS_MURID
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async saveStudent(student: Student): Promise<void> {
    const docId = student.ID_MURID;
    const path = `students/${docId}`;
    try {
      const data = { ...student, ID_MURID: docId };
      // Remove undefined fields
      Object.keys(data).forEach(key => (data as any)[key] === undefined && delete (data as any)[key]);
      
      await setDoc(doc(db, 'students', docId), data);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  // --- Records ---
  async getRecords(): Promise<ReadingRecord[]> {
    const path = 'records';
    try {
      const q = query(collection(db, path), orderBy('timestamp', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ ...doc.data() } as ReadingRecord));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async saveRecord(record: ReadingRecord): Promise<void> {
    const path = `records/${record.id}`;
    try {
      const data = { ...record };
      // Remove undefined fields which cause Firestore to fail
      Object.keys(data).forEach(key => (data as any)[key] === undefined && delete (data as any)[key]);
      
      await setDoc(doc(db, 'records', record.id), data);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async resetSystem(onProgress?: (msg: string) => void): Promise<void> {
    try {
      const { writeBatch, limit, getDocs, collection, doc, query } = await import('firebase/firestore');
      
      const collections = ['records', 'students'];
      let totalDeleted = 0;
      
      for (const colName of collections) {
        if (onProgress) onProgress(`Membersihkan koleksi ${colName.toUpperCase()}...`);
        let hasMore = true;
        
        while (hasMore) {
          const q = query(collection(db, colName), limit(50));
          const snapshot = await getDocs(q);
          
          if (snapshot.empty) {
            hasMore = false;
            break;
          }

          const batch = writeBatch(db);
          snapshot.docs.forEach(d => {
            batch.delete(doc(db, colName, d.id));
          });
          
          await batch.commit();
          totalDeleted += snapshot.docs.length;
          
          if (onProgress) onProgress(`Memadam ${colName.toUpperCase()}: ${totalDeleted} dokumen...`);
          
          await new Promise(resolve => setTimeout(resolve, 500));
          
          if (snapshot.docs.length < 50) {
            hasMore = false;
          }
        }
      }
      
      if (onProgress) onProgress(`Selesai! Sistem telah bersih.`);
    } catch (error) {
      console.error("Critical Reset Error:", error);
      handleFirestoreError(error, OperationType.DELETE, 'bulk-reset-failed');
    }
  },

  // Real-time listeners
  subscribeToStudents(callback: (students: Student[]) => void) {
    const q = query(collection(db, 'students'), orderBy('NAMA_MURID', 'asc'));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(doc => {
        const data = doc.data() as Student;
        const rawStatus = (data.STATUS_MURID as string) || 'AKTIF';
        const STATUS_MURID = (rawStatus === 'TIDAK AKTIF' || rawStatus === 'TIDAK_AKTIF') ? 'TIDAK_AKTIF' : 'AKTIF';
        return { 
          ...data, 
          ID_MURID: doc.id,
          STATUS_MURID
        };
      }));
    }, (error) => {
      if (!error.message.includes("permissions")) {
        handleFirestoreError(error, OperationType.LIST, 'students');
      }
    });
  },

  subscribeToRecords(callback: (records: ReadingRecord[]) => void, filterStudentId?: string) {
    let q = query(collection(db, 'records'), orderBy('timestamp', 'desc'));
    if (filterStudentId) {
      // Remove orderBy when filtering to avoid needing a composite index in Firestore
      q = query(collection(db, 'records'), where('studentId', '==', filterStudentId));
    }
    return onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => ({ ...doc.data() } as ReadingRecord));
      // Re-sort on client if we removed server-side sort
      if (filterStudentId) {
        data = data.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      }
      callback(data);
    }, (error) => {
      // Log all errors for easier debugging
      console.error("Subscription Error for records:", error);
      if (!error.message.includes("permissions")) {
        handleFirestoreError(error, OperationType.LIST, 'records');
      }
    });
  }
};
