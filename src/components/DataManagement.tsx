
import React, { useState, useMemo } from 'react';
import { 
  Search, CloudDownload, Zap, 
  UserCheck, Archive, RotateCcw, UserMinus, Loader2,
  UserPlus, X, Save, Lock, KeyRound, AlertCircle, HardDriveDownload, ShieldCheck,
  FileSpreadsheet, Upload, Download, Eye, Pencil
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Student, ReadingRecord, CloudConfig, ClassOption, ReadingType, ReadingStatus } from '../types';
import { forceId } from '../utils';

interface DataManagementProps {
  students: Student[];
  records: ReadingRecord[];
  cloudConfig: CloudConfig;
  currentUser?: any; // To check Firebase Auth status
  onSaveStudent: (student: Student) => void;
  onUpdateStudents: (students: Student[]) => void;
  onUpdateRecords: (records: ReadingRecord[]) => void;
  onUpdateCloudConfig: (config: CloudConfig) => void;
  onSyncPull: () => void;
  onSyncPush: () => void;
  onClearData: () => void;
  onResetSystem: () => void;
  onDeleteStudent: (id: string) => void;
  onRestoreStudent: (id: string) => void;
  onHardDeleteStudent: (id: string) => void;
  onAddStudent: (student: Omit<Student, 'ID_MURID' | 'STATUS_MURID'>) => void;
  onBulkAddStudents: (students: Omit<Student, 'ID_MURID' | 'STATUS_MURID'>[]) => void;
  onBulkAddRecords: (records: ReadingRecord[]) => Promise<void>;
  availableClasses: ClassOption[];
  isSyncing?: boolean;
  onPreviewParent?: (child: Student) => void;
  isAdmin: boolean;
  setIsAdmin: (val: boolean) => void;
}

const DataManagement: React.FC<DataManagementProps> = ({ 
  students = [], records = [], cloudConfig, onUpdateCloudConfig,
  onSyncPull, onSyncPush, isSyncing = false,
  onUpdateStudents, currentUser, onSaveStudent,
  onDeleteStudent, onRestoreStudent, onHardDeleteStudent, onClearData, onResetSystem,
  onAddStudent, onBulkAddStudents, onBulkAddRecords, availableClasses, onPreviewParent,
  isAdmin, setIsAdmin
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'cloud' | 'students' | 'migrate' | 'archive'>('cloud');
  const [studentSearch, setStudentSearch] = useState('');
  const [procId, setProcId] = useState<string | null>(null);
  
  const [passwordInput, setPasswordInput] = useState('');
  const [passError, setPassError] = useState(false);
  
  const ADMIN_PASSWORD = "SERQI789"; 

  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [newStudent, setNewStudent] = useState({
    NAMA_MURID: '',
    KELAS: '',
    TAHAP: 1,
    EMEL_DELIMA: ''
  });

  // State untuk Migrasi Rekod
  const [isMigrating, setIsMigrating] = useState(false);
  const [migratePreview, setMigratePreview] = useState<any[]>([]);
  const [selectedMonitorClass, setSelectedMonitorClass] = useState<string>('SEMUA');

  // State untuk Penjanaan PDF
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [pdfProgressText, setPdfProgressText] = useState('');

  // Helpers untuk Migrasi Rekod Data
  const mapReadingType = (jenis: any): ReadingType => {
    const s = String(jenis || '').toUpperCase().trim();
    if (s.includes('IQRA 1') || s === 'IQRA1') return 'Iqra 1';
    if (s.includes('IQRA 2') || s === 'IQRA2') return 'Iqra 2';
    if (s.includes('IQRA 3') || s === 'IQRA3') return 'Iqra 3';
    if (s.includes('IQRA 4') || s === 'IQRA4') return 'Iqra 4';
    if (s.includes('IQRA 5') || s === 'IQRA5') return 'Iqra 5';
    if (s.includes('IQRA 6') || s === 'IQRA6') return 'Iqra 6';
    if (s.includes('AL-QURAN') || s.includes('QURAN') || s === 'QURAN') return 'Al-Quran';
    return 'Iqra 1'; // fallback
  };

  const mapReadingStatus = (status: any): ReadingStatus => {
    const s = String(status || '').toUpperCase().trim();
    if (s === 'LANCAR') return 'LANCAR';
    if (s.includes('KURANG') || s.includes('TAKLANCAR') || s === 'KURANG LANCAR') return 'KURANG LANCAR';
    if (s.includes('ULANG') || s.includes('REPLAY') || s === 'ULANG SEMULA') return 'ULANG SEMULA';
    return 'TIDAK DINYATAKAN';
  };

  const parseExcelDate = (val: any): string => {
    if (!val) return new Date().toISOString().split('T')[0];
    
    // Jika ia adalah nombor representation excel (e.g. 45230)
    if (typeof val === 'number') {
      const date = new Date((val - 25569) * 86400 * 1000);
      return date.toISOString().split('T')[0];
    }
    
    const str = String(val).trim();
    const parsed = Date.parse(str);
    if (!isNaN(parsed)) {
      return new Date(parsed).toISOString().split('T')[0];
    }
    
    // Mengendalikan format DD/MM/YYYY atau DD-MM-YYYY secara manual
    const parts = str.split(/[-/]/);
    if (parts.length === 3) {
      if (parts[0].length <= 2 && parts[2].length === 4) {
        const day = parts[0].padStart(2, '0');
        const month = parts[1].padStart(2, '0');
        const year = parts[2];
        return `${year}-${month}-${day}`;
      }
      if (parts[0].length === 4 && parts[2].length <= 2) {
        const year = parts[0];
        const month = parts[1].padStart(2, '0');
        const day = parts[2].padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    }
    
    return str; 
  };

  const activeStds = useMemo(() => {
    return (students || [])
      .filter(s => s && s.STATUS_MURID !== 'TIDAK_AKTIF' && s.STATUS_MURID !== 'TIDAK AKTIF')
      .filter(s => !studentSearch || s.NAMA_MURID.toLowerCase().includes(studentSearch.toLowerCase()) || forceId(s.ID_MURID).includes(forceId(studentSearch)))
      .sort((a, b) => (a.NAMA_MURID || '').localeCompare(b.NAMA_MURID || ''));
  }, [students, studentSearch]);

  const archiveStds = useMemo(() => {
    return (students || [])
      .filter(s => s && (s.STATUS_MURID === 'TIDAK_AKTIF' || s.STATUS_MURID === 'TIDAK AKTIF'))
      .filter(s => !studentSearch || s.NAMA_MURID.toLowerCase().includes(studentSearch.toLowerCase()) || forceId(s.ID_MURID).includes(forceId(studentSearch)))
      .sort((a, b) => (a.NAMA_MURID || '').localeCompare(b.NAMA_MURID || ''));
  }, [students, studentSearch]);

  const getDaysDifference = (dateStr: string) => {
    try {
      const cleanDateStr = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
      const parts = cleanDateStr.split('-');
      if (parts.length !== 3) return 999;
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]) - 1;
      const day = parseInt(parts[2]);
      
      const recordDate = new Date(year, month, day);
      const currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0);
      
      const diffTime = currentDate.getTime() - recordDate.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch (e) {
      return 999;
    }
  };

  const classUpdateStatus = useMemo(() => {
    const classGroups: Record<string, Student[]> = {};
    (students || []).forEach(s => {
      if (s && s.STATUS_MURID !== 'TIDAK_AKTIF' && s.STATUS_MURID !== 'TIDAK AKTIF') {
        const cls = s.KELAS || 'TIADA KELAS';
        if (!classGroups[cls]) {
          classGroups[cls] = [];
        }
        classGroups[cls].push(s);
      }
    });

    const result = Object.entries(classGroups).map(([className, classStudents]) => {
      let hasOverdue = false;
      const studentStatus = classStudents.map(std => {
        const latestRec = (records || []).find(r => forceId(r.studentId) === forceId(std.ID_MURID));
        let lastUpdateStr = 'Tiada Rekod';
        let isOverdue = true;

        if (latestRec && latestRec.timestamp) {
          lastUpdateStr = latestRec.timestamp;
          const daysDiff = getDaysDifference(latestRec.timestamp);
          if (daysDiff <= 14) {
            isOverdue = false;
          }
        }

        if (isOverdue) {
          hasOverdue = true;
        }

        return {
          student: std,
          lastUpdate: lastUpdateStr,
          isOverdue
        };
      });

      return {
        className,
        students: studentStatus,
        hasOverdue
      };
    }).sort((a, b) => a.className.localeCompare(b.className));

    return result;
  }, [students, records]);

  const allOverdueStudents = useMemo(() => {
    const list: { student: Student; lastUpdate: string; isOverdue: boolean; className: string }[] = [];
    classUpdateStatus.forEach(cls => {
      cls.students.forEach(stud => {
        if (stud.isOverdue) {
          list.push({
            ...stud,
            className: cls.className
          });
        }
      });
    });
    return list.sort((a, b) => a.className.localeCompare(b.className) || (a.student.NAMA_MURID || '').localeCompare(b.student.NAMA_MURID || ''));
  }, [classUpdateStatus]);

  const downloadOverduePDF = async () => {
    if (allOverdueStudents.length === 0) {
      alert("Tiada data murid belum dikemaskini.");
      return;
    }
    
    setIsGeneratingPDF(true);
    setPdfProgressText("Menyediakan fail laporan...");

    try {
      const currentYear = new Date().getFullYear();
      const dateStr = new Date().toLocaleString('ms-MY', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      
      const chunkSize = 22; // Safe pagination size for A4 pages
      const chunks: typeof allOverdueStudents[] = [];
      for (let i = 0; i < allOverdueStudents.length; i += chunkSize) {
        chunks.push(allOverdueStudents.slice(i, i + chunkSize));
      }

      const pagesHtml = chunks.map((chunk, chunkIdx) => {
        const rows = chunk.map((item, idx) => {
          const globalIdx = chunkIdx * chunkSize + idx + 1;
          const daysDiff = item.lastUpdate !== 'Tiada Rekod' ? getDaysDifference(item.lastUpdate) : 999;
          const dateDisplay = item.lastUpdate !== 'Tiada Rekod' 
            ? new Date(item.lastUpdate).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' })
            : 'TIADA REKOD';
          const daysDisplay = item.lastUpdate !== 'Tiada Rekod' ? `${daysDiff} Hari` : 'Belum diupdate';

          return `
            <tr style="border-bottom: 1px solid #f1f5f9;">
              <td style="padding: 10px; font-size: 9px; text-align: center; font-weight: bold; color: #64748b;">${globalIdx}</td>
              <td style="padding: 10px; font-size: 9px; text-align: center; font-weight: black; color: #4f46e5;">${item.className}</td>
              <td style="padding: 10px; font-size: 9px; text-transform: uppercase; font-weight: bold; color: #1e293b;">${item.student.NAMA_MURID}</td>
              <td style="padding: 10px; font-size: 9px; text-align: center; color: #e11d48; font-weight: bold;">${dateDisplay}</td>
              <td style="padding: 10px; font-size: 9px; text-align: center; font-weight: black; color: #be123c;">${daysDisplay}</td>
            </tr>
          `;
        }).join('');

        const pageLabel = `Halaman ${chunkIdx + 1} daripada ${chunks.length}`;

        return `
          <div class="print-page" style="width: 210mm; min-height: 294mm; padding: 15mm 15mm; margin: 0 auto; background: white; box-sizing: border-box; font-family: sans-serif; position: relative; color: #0f172a;">
            <div style="display: flex; align-items: center; gap: 20px; padding-bottom: 20px; border-bottom: 3px solid #f43f5e; margin-bottom: 30px;">
              <img src="/pwa-512x512.png" style="width: 60px; height: auto;" />
              <div>
                <h1 style="margin: 0; font-size: 18px; color: #0f172a; font-weight: 900; letter-spacing: 0.5px;">SK BUKIT RAMBAI</h1>
                <h2 style="margin: 4px 0; font-size: 11px; color: #f43f5e; font-weight: 800; letter-spacing: 0.5px;">LAPORAN MURID BELUM DIKEMASKINI (SERQI 360°)</h2>
                <p style="margin: 0; font-size: 9px; color: #64748b; font-weight: 600; text-transform: uppercase;">SEKTOR: TAHUN 1-6 • REKOD OVERDUE (>14 HARI) | ${pageLabel}</p>
              </div>
            </div>

            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
              <thead>
                <tr style="background: #fff1f2;">
                  <th style="padding: 12px; font-size: 8px; color: #f43f5e; text-transform: uppercase; border: 1px solid #ffe4e6; width: 40px; font-weight: 900;">BIL</th>
                  <th style="padding: 12px; font-size: 8px; color: #f43f5e; text-transform: uppercase; border: 1px solid #ffe4e6; width: 60px; font-weight: 900;">KELAS</th>
                  <th style="padding: 12px; font-size: 8px; color: #f43f5e; text-transform: uppercase; border: 1px solid #ffe4e6; text-align: left; font-weight: 900;">NAMA MURID</th>
                  <th style="padding: 12px; font-size: 8px; color: #f43f5e; text-transform: uppercase; border: 1px solid #ffe4e6; width: 110px; font-weight: 900;">KEMASKINI TERAKHIR</th>
                  <th style="padding: 12px; font-size: 8px; color: #f43f5e; text-transform: uppercase; border: 1px solid #ffe4e6; width: 80px; font-weight: 900;">TEMPOH SEPI</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>

            <div style="position: absolute; bottom: 12mm; left: 15mm; right: 15mm; text-align: center; font-size: 8px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 10px;">
              TARIKH DATA DI JANA: ${dateStr} | SERQI 360° © ${currentYear} | ${pageLabel}
            </div>
          </div>
        `;
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const renderContainer = document.createElement('div');
      renderContainer.style.position = 'fixed';
      renderContainer.style.left = '0';
      renderContainer.style.top = '0';
      renderContainer.style.width = '210mm';
      renderContainer.style.zIndex = '-9999';
      renderContainer.style.visibility = 'visible';
      renderContainer.style.display = 'block';
      renderContainer.style.background = 'white';
      document.body.appendChild(renderContainer);

      let isFirstPage = true;

      for (let i = 0; i < pagesHtml.length; i++) {
        setPdfProgressText(`Memproses Halaman ${i + 1} daripada ${pagesHtml.length}...`);
        
        renderContainer.innerHTML = pagesHtml[i];
        const pageEl = renderContainer.querySelector('.print-page') as HTMLElement;
        if (!pageEl) continue;

        pageEl.style.width = '210mm';
        pageEl.style.minHeight = '297mm';
        pageEl.style.margin = '0';
        pageEl.style.padding = '15mm 15mm';
        pageEl.style.boxSizing = 'border-box';

        const canvas = await html2canvas(pageEl, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);

        if (!isFirstPage) {
          pdf.addPage();
        } else {
          isFirstPage = false;
        }

        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }

      document.body.removeChild(renderContainer);
      pdf.save(`SERQI_BELUM_DIKEMASKINI_TAHUN_1-6_${Date.now()}.pdf`);

    } catch (e) {
      console.error("Gagal menjana PDF:", e);
      alert("Ralat berlaku ketika menjana fail PDF.");
    } finally {
      setIsGeneratingPDF(false);
      setPdfProgressText('');
    }
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsAdmin(true);
      setPassError(false);
      setPasswordInput('');
    } else {
      setPassError(true);
      setTimeout(() => setPassError(false), 2000);
    }
  };

  const handleArchive = (s: Student) => {
    const tid = s.ID_MURID;
    if (confirm(`PINDAHKAN KE ARKIB PINDAH?\n\nNAMA: ${s.NAMA_MURID}\nID: ${tid}\n\nMurid ini akan dialihkan ke senarai arkib.`)) {
      setProcId(tid);
      onDeleteStudent(tid);
      setTimeout(() => setProcId(null), 1000);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.NAMA_MURID || !newStudent.KELAS) {
      alert("Sila isi nama dan kelas murid.");
      return;
    }
    onAddStudent({
      NAMA_MURID: newStudent.NAMA_MURID.toUpperCase().trim(),
      KELAS: newStudent.KELAS.toUpperCase().trim(),
      TAHAP: newStudent.TAHAP,
      EMEL_DELIMA: newStudent.EMEL_DELIMA.toLowerCase().trim()
    });
    setNewStudent({ NAMA_MURID: '', KELAS: '', TAHAP: 1, EMEL_DELIMA: '' });
    setShowAddModal(false);
  };

  const handleDownloadTemplate = () => {
    const template = [
      { NAMA_MURID: 'AHMAD BIN ALI', KELAS: '1 CEMERLANG', TAHAP: 1, EMEL_DELIMA: 'm-1234567@moe-dl.edu.my' },
      { NAMA_MURID: 'SITI BINTI ABU', KELAS: '2 GEMILANG', TAHAP: 2, EMEL_DELIMA: 'm-7654321@moe-dl.edu.my' }
    ];
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, "Template_Import_SERQI.xlsx");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const data = new Uint8Array(event.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(worksheet);
      setImportPreview(json);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleBulkSubmit = () => {
    if (importPreview.length === 0) return;
    
    setIsImporting(true);
    const cleanedData = importPreview.map(item => {
      // Normalize keys to uppercase for easier lookup
      const normalizedItem: any = {};
      Object.keys(item).forEach(key => {
        normalizedItem[key.toUpperCase()] = item[key];
      });

      const nama = normalizedItem.NAMA_MURID || normalizedItem.NAMA || normalizedItem.STUDENT || normalizedItem.MURID || '';
      const kelas = normalizedItem.KELAS || normalizedItem.CLASS || '';
      const tahap = normalizedItem.TAHAP || normalizedItem.GRADE || normalizedItem.TAHUN || 1;
      const emel = normalizedItem.EMEL_DELIMA || normalizedItem.EMEL || normalizedItem.EMAIL || '';

      return {
        NAMA_MURID: String(nama).toUpperCase().trim(),
        KELAS: String(kelas).toUpperCase().trim(),
        TAHAP: parseInt(String(tahap)) || 1,
        EMEL_DELIMA: String(emel).toLowerCase().trim()
      };
    }).filter(s => s.NAMA_MURID && s.KELAS);

    if (cleanedData.length === 0) {
      alert("Tiada data sah dijumpai. Sila pastikan header NAMA_MURID dan KELAS wujud.");
      setIsImporting(false);
      return;
    }

    onBulkAddStudents(cleanedData);
    
    setTimeout(() => {
      setIsImporting(false);
      setShowBulkModal(false);
      setImportPreview([]);
    }, 1500);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    
    // Using saveStudentCloud which is passed via parent (onUpdateStudents handles it or I can reuse onAddStudent logic if it handles updates)
    // Actually DataManagement has access to saveStudentCloud via a generic callback?
    // Looking at props... it has onDeleteStudent, onRestoreStudent, etc.
    // I will add onEditStudent to props.
    onSaveStudent(editingStudent);
    setEditingStudent(null);
  };

  const handleDownloadMigrateTemplate = () => {
    const template = [
      { 'ID MURID': 'M0001', 'JENIS': 'Iqra 1', 'STATUS': 'LANCAR', 'MUKA SURAT': '15', 'JUZUK': '', 'KHATAM': 'TIDAK', 'TARIKH': '2026-02-15' },
      { 'ID MURID': 'M0002', 'JENIS': 'Al-Quran', 'STATUS': 'KURANG LANCAR', 'MUKA SURAT': '243', 'JUZUK': '12', 'KHATAM': 'TIDAK', 'TARIKH': '2026-02-16' },
      { 'ID MURID': 'M0001', 'JENIS': 'Iqra 1', 'STATUS': 'ULANG SEMULA', 'MUKA SURAT': '15', 'JUZUK': '', 'KHATAM': 'TIDAK', 'TARIKH': '2026-02-17' },
    ];
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Migrasi");
    XLSX.writeFile(wb, "Template_Migrasi_SERQI.xlsx");
  };

  const handleMigrateFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const data = new Uint8Array(event.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(worksheet);
      setMigratePreview(json);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleMigrateSubmit = async () => {
    if (migratePreview.length === 0) return;
    
    setIsMigrating(true);
    
    const formattedRecords: ReadingRecord[] = [];
    
    migratePreview.forEach((item, index) => {
      const normalizedItem: any = {};
      Object.keys(item).forEach(key => {
        normalizedItem[key.toUpperCase().replace(/\s+/g, ' ').trim()] = item[key];
      });

      const rawId = normalizedItem['ID MURID'] || normalizedItem['ID_MURID'] || normalizedItem['IDMURID'] || normalizedItem['STUDENT ID'] || '';
      const studentId = forceId(rawId);
      
      const jenis = normalizedItem['JENIS'] || normalizedItem['TYPE'] || '';
      const status = normalizedItem['STATUS'] || normalizedItem['KUALITI'] || '';
      const pageStr = String(normalizedItem['MUKA SURAT'] || normalizedItem['MUKA_SURAT'] || normalizedItem['MUKASURAT'] || normalizedItem['HALAMAN'] || normalizedItem['PAGE'] || '1');
      const rawJuzuk = normalizedItem['JUZUK'] || normalizedItem['JUZ'] || undefined;
      const isKhatamStr = String(normalizedItem['KHATAM'] || normalizedItem['TAMAT'] || '').toUpperCase().trim();
      const rawTarikh = normalizedItem['TARIKH'] || normalizedItem['TARIKHBACAAN'] || normalizedItem['DATE'] || undefined;
      
      if (!studentId || !jenis) return;

      const readingType = mapReadingType(jenis);
      const readingStatus = mapReadingStatus(status);
      const isKhatam = isKhatamStr === 'YA' || isKhatamStr === 'TRUE' || isKhatamStr === 'YES' || isKhatamStr === 'KHATAM';
      const timestamp = parseExcelDate(rawTarikh);
      const juzuk = rawJuzuk ? parseInt(String(rawJuzuk)) : undefined;

      const studentObj = students.find(s => forceId(s.ID_MURID) === forceId(studentId));
      const studentName = studentObj ? studentObj.NAMA_MURID : `MURID ID [${studentId}]`;
      const className = studentObj ? studentObj.KELAS : 'MIGRASI';

      const recordId = `REC-${studentId}-${timestamp}-${Math.floor(Date.now() / 1000)}-${index}-${Math.floor(Math.random() * 1000)}`;

      formattedRecords.push({
        id: recordId,
        studentId,
        studentName,
        className,
        readingType,
        readingStatus,
        page: pageStr,
        juzuk: readingType === 'Al-Quran' ? juzuk : undefined,
        isKhatam,
        notes: 'Data hasil migrasi fail lampau.',
        timestamp,
        teacherId: currentUser?.uid || 'anonymous'
      });
    });

    if (formattedRecords.length === 0) {
      alert("Tiada data rekod bacaan sah dijumpai. Sila pastikan kolum wajib [ID MURID, JENIS, STATUS, MUKA SURAT, TARIKH] ada.");
      setIsMigrating(false);
      return;
    }

    try {
      await onBulkAddRecords(formattedRecords);
      setMigratePreview([]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsMigrating(false);
    }
  };

  const isRestrictedTab = activeSubTab === 'cloud' || activeSubTab === 'students' || activeSubTab === 'migrate' || activeSubTab === 'archive';
  
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24 relative">
      <div className="flex p-1.5 bg-slate-100 rounded-2xl gap-1 shadow-inner">
        {[
          {id:'cloud',label:'Sync Cloud',icon:Zap, restricted: true},
          {id:'students',label:'Master Murid',icon:UserCheck, restricted: true},
          {id:'migrate',label:'Migrasi Rekod',icon:FileSpreadsheet, restricted: true},
          {id:'archive',label:'Arkib Pindah',icon:Archive, restricted: true}
        ].map(tab => (
          <button 
            key={tab.id} 
            onClick={() => setActiveSubTab(tab.id as any)} 
            className={`flex-1 py-4 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeSubTab === tab.id ? 'bg-white text-slate-900 shadow-md scale-[1.02]' : 'text-slate-400'}`}
          >
            <tab.icon size={14} /> 
            {tab.label}
            {tab.restricted && !isAdmin && <Lock size={10} className="text-rose-400 ml-1" />}
          </button>
        ))}
      </div>

      {isRestrictedTab && !isAdmin ? (
        <div className="bg-white p-10 rounded-[3.5rem] shadow-xl border border-slate-100 text-center animate-in zoom-in duration-300">
           <div className="w-24 h-24 bg-indigo-50 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-indigo-600 shadow-inner">
              <Lock size={48} />
           </div>
           <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Portal Pentadbir Cloud</h3>
           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2 mb-8 px-10">Sila masukkan kata laluan admin untuk akses sistem Cloud dan pengurusan murid.</p>
           
           <form onSubmit={handleAdminLogin} className="max-w-xs mx-auto space-y-4">
              <div className="relative">
                <input 
                  type="password" 
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="KATA LALUAN"
                  className={`w-full p-6 bg-slate-50 border-2 rounded-[1.5rem] text-center font-black text-sm outline-none transition-all ${passError ? 'border-rose-500 animate-shake' : 'border-slate-100 focus:border-indigo-500'}`}
                />
                {passError && <AlertCircle className="absolute right-5 top-1/2 -translate-y-1/2 text-rose-500" size={20} />}
              </div>
              <button type="submit" className="w-full py-6 bg-slate-900 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:bg-slate-800 transition-all active:scale-95">
                BUKA AKSES SISTEM
              </button>
           </form>
        </div>
      ) : (
        <>
          {activeSubTab === 'cloud' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="bg-emerald-600 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                 <div className="absolute -right-10 -top-10 opacity-10 rotate-12"><ShieldCheck size={200} /></div>
                 <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center">
                        <HardDriveDownload size={20} />
                      </div>
                      <h4 className="text-xl font-black uppercase tracking-tight">SafeSync Guard</h4>
                    </div>
                    
                    <div className="space-y-4 mb-8">
                       {!currentUser ? (
                         <div className="bg-rose-500/20 p-4 rounded-2xl border border-rose-300 flex items-center gap-3 animate-pulse">
                            <AlertCircle size={20} className="text-white" />
                            <p className="text-[9px] font-black uppercase leading-tight">
                               Anda belum log masuk Google. Sila guna Google Login untuk urusan Cloud.
                            </p>
                         </div>
                       ) : (
                         <div className="bg-emerald-500/20 p-4 rounded-2xl border border-emerald-300 flex items-center gap-3">
                            <ShieldCheck size={20} className="text-white" />
                            <p className="text-[9px] font-black uppercase leading-tight">
                               Identiti Disahkan: {currentUser.email}
                            </p>
                         </div>
                       )}
                       <div className="flex items-start gap-3 bg-white/10 p-4 rounded-2xl border border-white/10">
                          <div className="w-5 h-5 bg-white text-emerald-600 rounded-full flex items-center justify-center font-black text-[10px] shrink-0">1</div>
                          <p className="text-[10px] font-bold leading-relaxed uppercase tracking-wide">Tekan <b>AMBIL DATA (PULL)</b> untuk menyelaraskan UI dengan pangkalan data Cloud.</p>
                       </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-white/10">
                       <div>
                          <p className="text-[8px] font-black text-white/50 uppercase tracking-widest">Status Cloud Master</p>
                          <p className="text-[10px] font-black uppercase tracking-widest">{cloudConfig.lastSync ? new Date(cloudConfig.lastSync).toLocaleString('ms-MY') : 'BELUM SINKRON'}</p>
                       </div>
                       {isAdmin && (
                        <button onClick={() => setIsAdmin(false)} className="px-5 py-2.5 bg-rose-500 text-white rounded-xl text-[8px] font-black uppercase tracking-widest hover:bg-rose-600 transition-all shadow-lg">
                          LOGOUT ADMIN
                        </button>
                      )}
                    </div>
                 </div>
              </div>

              <div className="bg-white p-8 rounded-[3rem] shadow-xl border border-slate-100 space-y-6">
                 <div className="space-y-2">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Pautan WebApp SERQI</label>
                   <input type="text" value={cloudConfig.projectUrl} onChange={(e) => onUpdateCloudConfig({...cloudConfig, projectUrl: e.target.value.trim(), isEnabled: true})} placeholder="PASTE URL WEBAPP DI SINI" className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs text-indigo-600 outline-none focus:border-indigo-300 shadow-inner" />
                 </div>
                 <div className="grid grid-cols-1 gap-4">
                    <button onClick={onSyncPull} disabled={isSyncing || !cloudConfig.projectUrl} className="py-6 bg-indigo-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl hover:bg-indigo-700 transition-all disabled:opacity-30 active:scale-95">
                      {isSyncing ? <Loader2 size={24} className="animate-spin" /> : <CloudDownload size={24} />} MUAT TURUN DATA CLOUD (PULL)
                    </button>
                    {isAdmin && (
                    <div className="pt-4 border-t border-slate-100">
                      <div className="bg-rose-50 border border-rose-100 p-6 rounded-3xl mb-4">
                        <div className="flex items-center gap-3 mb-3">
                          <AlertCircle size={20} className="text-rose-500" />
                          <h4 className="text-[10px] font-black uppercase text-rose-900 tracking-tight">Kawasan Berbahaya</h4>
                        </div>
                        <p className="text-[8px] font-bold text-rose-400 uppercase leading-relaxed mb-6">
                          Gunakan butang di bawah untuk memadam SEMUA data murid dan rekod bacaan dalam sistem Cloud (Firebase). Tindakan ini tidak boleh dibatalkan.
                        </p>
                        <button 
                          onClick={() => {
                            if (confirm("AMARAN KERAS: Anda akan memadam SEMUA DATA murid dan rekod bacaan dari Cloud. Adakah anda pasti?")) {
                              if (confirm("SILA SAHKAN SEKALI LAGI: Semua data trial/cubaan akan dihapuskan secara kekal.")) {
                                onResetSystem();
                              }
                            }
                          }} 
                          disabled={isSyncing}
                          className="w-full py-6 bg-rose-600 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:bg-rose-700 active:scale-95 transition-all flex items-center justify-center gap-3"
                        >
                          {isSyncing ? <Loader2 size={24} className="animate-spin" /> : <UserMinus size={24} />} PADAM SEMUA DATA (RESET SISTEM)
                        </button>
                      </div>
                    </div>
                  )}
                 </div>
                 <button onClick={onClearData} className="w-full py-4 text-[9px] font-black text-rose-400 uppercase tracking-[0.2em] hover:text-rose-600 transition-all">Padam Cache Peranti Saja</button>
              </div>

              {/* PEMANTAUAN KEMASKINI GURU (ADMIN ONLY) */}
              {isAdmin && (
                <div className="bg-white p-8 rounded-[3rem] shadow-xl border border-slate-100 space-y-6 animate-in fade-in">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                      <ShieldCheck className="text-indigo-600 animate-pulse" size={18} />
                      Pemantauan Kemaskini Guru & Kelas
                    </h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                      Status kemaskini aktif murid mengikut kelas (Tempoh maksimum: 2 minggu)
                    </p>
                  </div>

                  {/* 1. INDIKATOR STATUS KELAS (SUMMARY GRID) */}
                  <div className="space-y-3">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Rumusan Status Semua Kelas:</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      <button
                        onClick={() => setSelectedMonitorClass('SEMUA')}
                        className={`p-4 rounded-2xl border text-left transition-all ${
                          selectedMonitorClass === 'SEMUA'
                            ? 'ring-2 ring-indigo-500 bg-indigo-50/50 border-indigo-200 shadow-sm'
                            : 'bg-slate-50 border-slate-100 hover:bg-slate-100/50 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase">SEMUA KELAS</span>
                          <span className="text-[8px] font-bold bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full">{classUpdateStatus.length}</span>
                        </div>
                        <p className="text-[8px] font-bold text-slate-400 uppercase mt-1">
                          LIHAT SEMUA
                        </p>
                        {classUpdateStatus.reduce((acc, cls) => acc + cls.students.filter(s => s.isOverdue).length, 0) > 0 ? (
                          <p className="text-[11px] font-black text-rose-600 uppercase tracking-wide mt-1">
                            {classUpdateStatus.reduce((acc, cls) => acc + cls.students.filter(s => s.isOverdue).length, 0)} Murid Belum Update
                          </p>
                        ) : (
                          <p className="text-[11px] font-black text-emerald-600 uppercase tracking-wide mt-1">
                            Semua Selesai
                          </p>
                        )}
                      </button>

                      {classUpdateStatus.map((cls) => {
                        const overdueCount = cls.students.filter(s => s.isOverdue).length;
                        return (
                          <button
                            key={cls.className}
                            onClick={() => setSelectedMonitorClass(cls.className)}
                            className={`p-4 rounded-2xl border text-left transition-all ${
                              selectedMonitorClass === cls.className
                                ? 'ring-2 ring-indigo-500 bg-indigo-50/50 border-indigo-200 shadow-sm'
                                : cls.hasOverdue
                                  ? 'bg-rose-50/30 border-rose-100 hover:bg-rose-50/70 text-rose-700'
                                  : 'bg-emerald-50/20 border-emerald-100/70 hover:bg-emerald-50/50 text-emerald-700'
                            }`}
                          >
                             <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-black uppercase truncate">{cls.className}</span>
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cls.hasOverdue ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />
                            </div>
                            <p className={`text-[8px] font-black uppercase mt-1 ${cls.hasOverdue ? 'text-rose-500' : 'text-emerald-600'}`}>
                              {cls.hasOverdue ? 'PERLU KEMASKINI' : '✔ SELESAI'}
                            </p>
                            <p className={`text-[11px] font-black uppercase mt-1 ${cls.hasOverdue ? 'text-rose-600' : 'text-emerald-600/80'}`}>
                              {overdueCount} Orang Murid
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. DROPDOWN PILIHAN KELAS */}
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-[10px] font-black text-slate-700 uppercase tracking-wider">Pilih Kelas Baru Paparan Maklumat</h4>
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Sila tapis kelas untuk melihat senarai murid secara terperinci.</p>
                    </div>
                    <select
                      value={selectedMonitorClass}
                      onChange={(e) => setSelectedMonitorClass(e.target.value)}
                      className="w-full md:w-64 p-3 bg-white border-2 border-slate-100 rounded-xl font-black text-[10px] text-slate-700 uppercase tracking-wider outline-none focus:border-indigo-300 shadow-inner"
                    >
                      <option value="SEMUA">📁 SEMUA KELAS ({classUpdateStatus.length})</option>
                      <option value="BELUM_KEMASKINI_SEMUA">⚠️ SENARAI BELUM DIKEMASKINI (TAHUN 1-6) ({allOverdueStudents.length})</option>
                      {classUpdateStatus.map((cls) => (
                        <option key={cls.className} value={cls.className}>
                          {cls.hasOverdue ? '❌' : '✅'} KELAS {cls.className} ({cls.hasOverdue ? 'BELUM KEMASKINI' : 'SELESAI'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3. PAPARAN MAKLUMAT MURID / DETAIL KELAS YANG DIPILIH */}
                  <div className="space-y-6">
                    {selectedMonitorClass === 'BELUM_KEMASKINI_SEMUA' ? (
                      <div className="p-6 rounded-[2.5rem] border bg-rose-50/30 border-rose-100/70">
                        {/* Class Header */}
                        <div className="flex items-center justify-between flex-wrap gap-4 mb-6 pb-4 border-b border-rose-100/50">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-black uppercase text-slate-800">
                              SENARAI MURID BELUM DIKEMASKINI (TAHUN 1-6)
                            </span>
                            <span className="text-[8px] font-black uppercase px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 animate-pulse">
                              Perlu Kemaskini
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-black text-rose-700 bg-rose-100/50 px-3 py-1.5 rounded-xl uppercase">
                              {allOverdueStudents.length} Orang Murid
                            </span>
                            {allOverdueStudents.length > 0 && (
                              <button
                                onClick={downloadOverduePDF}
                                disabled={isGeneratingPDF}
                                className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white font-black text-[9px] uppercase tracking-wider rounded-xl shadow-md transition-all duration-200 cursor-pointer"
                              >
                                {isGeneratingPDF ? (
                                  <>
                                    <Loader2 size={12} className="animate-spin" />
                                    <span>{pdfProgressText || 'Memproses...'}</span>
                                  </>
                                ) : (
                                  <>
                                    <Download size={12} />
                                    <span>MUAT TURUN PDF</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {allOverdueStudents.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {allOverdueStudents.map((studInfo) => {
                              const daysDiff = studInfo.lastUpdate !== 'Tiada Rekod' ? getDaysDifference(studInfo.lastUpdate) : 999;
                              return (
                                <div 
                                  key={studInfo.student.ID_MURID} 
                                  className="p-4 rounded-2xl border flex items-center justify-between gap-3 bg-rose-50/50 border-rose-100 text-rose-700 shadow-sm"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 mb-1">
                                      <span className="text-[8px] font-black px-1.5 py-0.5 bg-rose-100 text-rose-800 rounded uppercase">
                                        KELAS {studInfo.className}
                                      </span>
                                    </div>
                                    <p className="text-[10px] font-black uppercase truncate text-rose-700">
                                      {studInfo.student.NAMA_MURID}
                                    </p>
                                    <p className="text-[8px] font-bold uppercase mt-0.5 text-rose-400">
                                      ID: {studInfo.student.ID_MURID}
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <p className="text-[9px] font-black uppercase text-rose-600 animate-pulse">
                                      {studInfo.lastUpdate !== 'Tiada Rekod' 
                                        ? new Date(studInfo.lastUpdate).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' })
                                        : 'Tiada Rekod'}
                                    </p>
                                    <p className="text-[7px] font-bold uppercase mt-0.5 text-rose-400">
                                      {studInfo.lastUpdate !== 'Tiada Rekod' 
                                        ? `${daysDiff} Hari`
                                        : 'Belum diupdate'}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="py-10 text-center text-emerald-600 font-bold text-xs uppercase tracking-wider">
                            Tiada murid yang memerlukan kemaskini (Semua Selesai!)
                          </div>
                        )}
                      </div>
                    ) : classUpdateStatus.length > 0 ? (
                      classUpdateStatus
                        .filter(cls => selectedMonitorClass === 'SEMUA' || cls.className === selectedMonitorClass)
                        .map((cls) => (
                          <div 
                            key={cls.className} 
                            className={`p-6 rounded-[2.5rem] border transition-all ${
                              cls.hasOverdue 
                                ? 'bg-rose-50/30 border-rose-100/70' 
                                : 'bg-emerald-50/20 border-emerald-100/40'
                            }`}
                          >
                            {/* Class Header */}
                            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                              <div className="flex items-center gap-2.5">
                                <span className="text-xs font-black uppercase text-slate-800">
                                  KELAS {cls.className}
                                </span>
                                <span className={`text-[8px] font-black uppercase px-2.5 py-1 rounded-full ${
                                  cls.hasOverdue 
                                    ? 'bg-rose-100 text-rose-700' 
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}>
                                  {cls.hasOverdue ? 'Perlu Kemaskini' : 'Selesai'}
                                </span>
                              </div>
                              <span className="text-[9px] font-bold text-slate-400 uppercase">
                                {cls.students.length} Murid Aktif
                              </span>
                            </div>

                            {/* Student Grid / List */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {cls.students.map((studInfo) => {
                                const daysDiff = studInfo.lastUpdate !== 'Tiada Rekod' ? getDaysDifference(studInfo.lastUpdate) : 999;
                                const isOverdue = studInfo.isOverdue;
                                
                                return (
                                  <div 
                                    key={studInfo.student.ID_MURID} 
                                    className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                                      isOverdue 
                                        ? 'bg-rose-50/50 border-rose-100 text-rose-700 shadow-sm' 
                                        : 'bg-white border-slate-100 text-slate-700 shadow-sm'
                                    }`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className={`text-[10px] font-black uppercase truncate ${isOverdue ? 'text-rose-700' : 'text-slate-700'}`}>
                                        {studInfo.student.NAMA_MURID}
                                      </p>
                                      <p className={`text-[8px] font-bold uppercase mt-0.5 ${isOverdue ? 'text-rose-400' : 'text-slate-400'}`}>
                                        ID: {studInfo.student.ID_MURID}
                                      </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <p className={`text-[9px] font-black uppercase ${isOverdue ? 'text-rose-600 animate-pulse' : 'text-slate-500'}`}>
                                        {studInfo.lastUpdate !== 'Tiada Rekod' 
                                          ? new Date(studInfo.lastUpdate).toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' })
                                          : 'Tiada Rekod'}
                                      </p>
                                      <p className={`text-[7px] font-bold uppercase mt-0.5 ${isOverdue ? 'text-rose-400' : 'text-slate-400'}`}>
                                        {studInfo.lastUpdate !== 'Tiada Rekod' 
                                          ? `${daysDiff} Hari`
                                          : 'Belum diupdate'}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="py-10 text-center text-slate-300 font-bold text-xs uppercase tracking-wider">
                        Tiada kelas aktif ditemui
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'students' && (
            <div className="space-y-6 animate-in fade-in">
              {/* Management Help Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-indigo-50 p-6 rounded-[2.5rem] border border-indigo-100 flex items-start gap-4">
                  <div className="p-3 bg-white rounded-2xl text-indigo-600 shadow-sm"><Pencil size={20} /></div>
                  <div>
                    <h4 className="text-[10px] font-black uppercase text-indigo-900 tracking-tight">Tukar Kelas / Maklumat</h4>
                    <p className="text-[8px] font-bold text-indigo-400 uppercase leading-relaxed mt-1">Gunakan ikon <b>Pencil</b> pada senarai murid untuk mengemaskini Nama, Tahun, Kelas atau Emel Delima.</p>
                  </div>
                </div>
                <div className="bg-rose-50 p-6 rounded-[2.5rem] border border-rose-100 flex items-start gap-4">
                  <div className="p-3 bg-white rounded-2xl text-rose-500 shadow-sm"><Archive size={20} /></div>
                  <div>
                    <h4 className="text-[10px] font-black uppercase text-rose-900 tracking-tight">Murid Pindah Sekolah</h4>
                    <p className="text-[8px] font-bold text-rose-400 uppercase leading-relaxed mt-1">Gunakan ikon <b>Arkib (Peti)</b> untuk memindahkan murid ke <b>Arkib Pindah</b> jika mereka telah keluar sekolah.</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-[3.5rem] shadow-xl border border-slate-100 space-y-6">
                <div className="flex items-center justify-between px-2">
                   <h3 className="font-black text-slate-900 uppercase text-xs flex items-center gap-2">
                     <ShieldCheck size={14} className="text-emerald-500" /> Senarai Murid Aktif
                   </h3>
                   <div className="flex flex-wrap items-center gap-2">
                      <a 
                        href="https://console.firebase.google.com/project/vocal-sunspot-gcf5x/firestore/databases/ai-studio-001fe62b-02af-4ec8-a0ac-5b00bf37b624/data" 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-2 px-5 py-3 bg-slate-800 text-white rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-slate-900 shadow-lg transition-all active:scale-95"
                      >
                        <HardDriveDownload size={14} /> Pautan Cloud
                      </a>
                      <button onClick={() => setShowBulkModal(true)} className="flex items-center gap-2 px-5 py-3 bg-indigo-600 text-white rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-indigo-700 shadow-lg transition-all active:scale-95"><FileSpreadsheet size={14} /> Import Pukal</button>
                      <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-5 py-3 bg-emerald-600 text-white rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-emerald-700 shadow-lg transition-all active:scale-95"><UserPlus size={14} /> Tambah Murid</button>
                   </div>
                </div>
                <div className="relative">
                  <input type="text" value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder="Cari nama atau ID murid..." className="w-full p-6 pl-14 bg-slate-50 rounded-2xl font-bold text-xs outline-none border border-transparent focus:border-indigo-200 shadow-inner" />
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                    {activeStds.length > 0 ? activeStds.map(s => (
                      <div key={s.ID_MURID} className={`p-5 rounded-[2rem] flex items-center justify-between border transition-all duration-500 ${procId === s.ID_MURID ? 'opacity-0 scale-90 translate-x-10' : 'bg-slate-50/50 border-slate-100 hover:bg-white hover:shadow-md'}`}>
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 font-black text-[10px] shrink-0 uppercase shadow-sm">{forceId(s.ID_MURID).slice(-4)}</div>
                            <div>
                              <p className="font-black text-[11px] uppercase text-slate-800 truncate max-w-[150px]">{s.NAMA_MURID}</p>
                              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{s.KELAS}</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                           {onPreviewParent && (
                            <button onClick={() => onPreviewParent(s)} className="p-4 text-emerald-500 hover:text-emerald-700 transition-all hover:bg-emerald-50 rounded-2xl" title="Lihat Portal Ibu Bapa"><Eye size={22} /></button>
                           )}
                           <button onClick={() => setEditingStudent({...s})} className="p-4 text-indigo-500 hover:text-indigo-700 transition-all hover:bg-indigo-50 rounded-2xl" title="Kemaskini Data"><Pencil size={22} /></button>
                           <button onClick={() => handleArchive(s)} disabled={!!procId || isSyncing} className="p-4 text-rose-400 hover:text-rose-600 transition-all hover:bg-rose-50 rounded-2xl border border-transparent hover:border-rose-100 shadow-sm" title="Pindah ke Arkib (Murid Pindah/Keluar)"><Archive size={22} /></button>
                        </div>
                      </div>
                    )) : <div className="col-span-full py-20 text-center text-slate-300 font-black text-[10px] uppercase tracking-widest">Tiada murid aktif ditemui</div>}
                </div>
              </div>
            </div>
          )}

          {editingStudent && (
             <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-10">
                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setEditingStudent(null)}></div>
                <div className="relative bg-white w-full max-w-lg rounded-[3.5rem] shadow-2xl overflow-hidden animate-in zoom-in">
                   <div className="bg-indigo-600 p-8 text-white relative">
                      <button onClick={() => setEditingStudent(null)} className="absolute right-6 top-6 p-2 hover:bg-white/10 rounded-full transition-all"><X size={20} /></button>
                      <Zap size={32} className="mb-4" />
                      <h3 className="text-xl font-black uppercase tracking-tight">Kemaskini Murid</h3>
                      <p className="text-[10px] font-bold text-white/60 tracking-widest uppercase">ID: {editingStudent.ID_MURID}</p>
                   </div>
                   <form onSubmit={handleEditSubmit} className="p-8 space-y-6">
                      <div className="space-y-2">
                         <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Nama Penuh</label>
                         <input type="text" required value={editingStudent.NAMA_MURID} onChange={(e) => setEditingStudent({...editingStudent, NAMA_MURID: e.target.value.toUpperCase()})} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs text-slate-800 outline-none focus:border-indigo-500" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Emel Delima</label>
                        <input type="email" value={editingStudent.EMEL_DELIMA || ''} onChange={(e) => setEditingStudent({...editingStudent, EMEL_DELIMA: e.target.value.toLowerCase()})} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs text-slate-800 outline-none focus:border-indigo-500" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                           <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Tahap</label>
                           <select value={editingStudent.TAHAP} onChange={(e) => setEditingStudent({...editingStudent, TAHAP: parseInt(e.target.value)})} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs appearance-none">
                              {[1,2,3,4,5,6].map(t => <option key={t} value={t}>TAHUN {t}</option>)}
                           </select>
                        </div>
                        <div className="space-y-2">
                           <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Kelas</label>
                           <input type="text" required value={editingStudent.KELAS} onChange={(e) => setEditingStudent({...editingStudent, KELAS: e.target.value.toUpperCase()})} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs outline-none focus:border-indigo-500" />
                        </div>
                      </div>
                      <button type="submit" className="w-full py-6 bg-indigo-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:bg-indigo-700 active:scale-95 transition-all">SIMPAN PERUBAHAN</button>
                   </form>
                </div>
             </div>
          )}

          {activeSubTab === 'migrate' && (
            <div className="bg-white p-6 rounded-[3.5rem] shadow-xl border border-slate-100 space-y-6 animate-in fade-in">
              <div className="flex items-center justify-between px-4">
                 <h3 className="font-black text-slate-900 uppercase text-xs flex items-center gap-2">
                   <FileSpreadsheet size={16} className="text-indigo-600" /> Migrasi Data Rekod Bacaan Lampau
                 </h3>
                 <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{migratePreview.length} REKOD DIALIRKAN</p>
              </div>

               <div className="flex flex-col md:flex-row gap-4 items-center justify-between p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem]">
                  <div className="text-center md:text-left">
                     <p className="text-[11px] font-black uppercase text-slate-800">Langkah 1: Muat Turun Template Rekod</p>
                     <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                       Kolum wajib: ID MURID, JENIS, STATUS, MUKA SURAT, JUZUK, KHATAM, TARIKH
                     </p>
                  </div>
                  <button onClick={handleDownloadMigrateTemplate} className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-slate-100 text-slate-600 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-slate-50 transition-all shrink-0">
                     <Download size={14} /> Template Rekod
                  </button>
               </div>

               <div className="space-y-4">
                  <p className="text-[11px] font-black uppercase text-slate-800 px-2">Langkah 2: Pilih Fail Rekod Bacaan</p>
                  <label className={`w-full flex flex-col items-center justify-center p-10 border-4 border-dashed rounded-[2.5rem] cursor-pointer transition-all ${migratePreview.length > 0 ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50 border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30'}`}>
                     <Upload size={32} className={migratePreview.length > 0 ? 'text-emerald-500' : 'text-slate-300'} />
                     <span className="mt-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">
                        {migratePreview.length > 0 ? `${migratePreview.length} Rekod Bacaan Dikesan` : 'Klik untuk muat naik fail rekod lampau (.xlsx, .csv)'}
                     </span>
                     <input type="file" accept=".xlsx, .xls, .csv" onChange={handleMigrateFileChange} className="hidden" />
                  </label>
               </div>

               {migratePreview.length > 0 && (
                  <div className="space-y-3">
                     <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Pratonton Rekod (10 Teratas)</p>
                     <div className="max-h-56 overflow-y-auto rounded-3xl border border-slate-100 p-2 space-y-2 custom-scrollbar">
                        {migratePreview.slice(0, 10).map((row: any, i: number) => {
                          const idMuridRaw = row['ID MURID'] || row['ID_MURID'] || row['IDMURID'] || row['STUDENT ID'] || '';
                          const idMurid = forceId(idMuridRaw);
                          const studentObj = students.find(s => forceId(s.ID_MURID) === forceId(idMurid));
                          const studentName = studentObj ? studentObj.NAMA_MURID : `ID [${idMurid}] TIDAK DIKENALI`;
                          const statusColor = studentObj ? 'text-slate-700' : 'text-rose-500 font-bold';
                          
                          return (
                            <div key={i} className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-slate-50 rounded-2xl gap-2 md:gap-4 border border-slate-100">
                               <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-[9px] shrink-0">
                                    {idMurid || 'TIADA ID'}
                                  </div>
                                  <div className="min-w-0">
                                     <span className={`text-[10px] uppercase block truncate ${statusColor}`}>{studentName}</span>
                                     <span className="text-[8px] font-bold text-slate-400 uppercase">
                                       {row['JENIS'] || 'TIADA JENIS'} • MS {row['MUKA SURAT'] || row['MUKA_SURAT'] || '-'} 
                                       {row['JUZUK'] ? ` • JUZUK ${row['JUZUK']}` : ''}
                                     </span>
                                  </div>
                               </div>
                               <div className="flex items-center md:justify-end gap-3 shrink-0">
                                  <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-[8px] font-black uppercase text-slate-500 font-bold">
                                    {row['STATUS'] || 'TIADA STATUS'}
                                  </span>
                                  <span className="text-[8px] font-mono font-bold text-slate-400">
                                    {parseExcelDate(row['TARIKH'])}
                                  </span>
                               </div>
                            </div>
                          );
                        })}
                        {migratePreview.length > 10 && (
                          <p className="text-center text-[8px] font-black text-slate-300 uppercase py-3 border-t border-dashed border-slate-100">
                            ... Serta {migratePreview.length - 10} rekod lain yang akan diimport.
                          </p>
                        )}
                     </div>
                  </div>
               )}

               <button 
                onClick={handleMigrateSubmit}
                disabled={migratePreview.length === 0 || isMigrating}
                className={`w-full py-6 rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl transition-all flex items-center justify-center gap-3 ${migratePreview.length > 0 ? 'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95' : 'bg-slate-100 text-slate-300'}`}
               >
                 {isMigrating ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} SAHKAN MIGRASI ({migratePreview.length} REKOD)
               </button>
            </div>
          )}

          {activeSubTab === 'archive' && (
            <div className="bg-white p-6 rounded-[3.5rem] shadow-xl border border-slate-100 space-y-6 animate-in fade-in">
               <div className="flex items-center justify-between px-4">
                  <h3 className="font-black text-slate-900 uppercase text-xs flex items-center gap-2"><Lock size={14} className="text-rose-500" /> Arkib Pindah (TIDAK AKTIF)</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{archiveStds.length} MURID</p>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[550px] overflow-y-auto pr-2 custom-scrollbar">
                  {archiveStds.length > 0 ? archiveStds.map(s => (
                    <div key={s.ID_MURID} className="p-5 rounded-[2rem] flex items-center justify-between border border-rose-100 bg-rose-50/20">
                       <div className="flex items-center gap-4 min-w-0">
                          <div className="w-12 h-12 rounded-2xl bg-slate-400 flex items-center justify-center text-white font-black text-[10px] shrink-0 uppercase">{forceId(s.ID_MURID).slice(-4)}</div>
                          <div className="min-w-0">
                            <p className="font-black text-[11px] uppercase text-slate-800 truncate">{s.NAMA_MURID}</p>
                            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{s.KELAS}</p>
                          </div>
                       </div>
                       <div className="flex gap-2">
                          <button onClick={() => onRestoreStudent(s.ID_MURID)} disabled={isSyncing} className="p-4 bg-white text-emerald-600 border border-emerald-100 rounded-2xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"><RotateCcw size={18} /></button>
                       </div>
                    </div>
                  )) : <div className="col-span-full py-24 text-center"><Archive size={48} className="mx-auto text-slate-100 mb-6" /><p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Tiada rekod dalam arkib</p></div>}
               </div>
            </div>
          )}
        </>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-10">
           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setShowAddModal(false)}></div>
           <div className="relative bg-white w-full max-w-lg rounded-[3.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
              <div className="bg-emerald-600 p-8 text-white relative">
                 <button onClick={() => setShowAddModal(false)} className="absolute right-6 top-6 p-2 hover:bg-white/10 rounded-full transition-all"><X size={20} /></button>
                 <UserPlus size={32} className="mb-4" />
                 <h3 className="text-xl font-black uppercase tracking-tight leading-tight">Daftar Murid Baru</h3>
              </div>
              <form onSubmit={handleAddSubmit} className="p-8 space-y-6">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Nama Penuh Murid</label>
                    <input type="text" required value={newStudent.NAMA_MURID} onChange={(e) => setNewStudent({...newStudent, NAMA_MURID: e.target.value})} placeholder="CONTOH: AHMAD BIN ALI" className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs text-slate-800 outline-none focus:border-emerald-500 shadow-inner uppercase" />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Emel Delima Murid (Untuk Semakan Ibu Bapa)</label>
                    <input type="email" value={newStudent.EMEL_DELIMA} onChange={(e) => setNewStudent({...newStudent, EMEL_DELIMA: e.target.value})} placeholder="CONTOH: m-1234567@moe-dl.edu.my" className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs text-slate-800 outline-none focus:border-emerald-500 shadow-inner" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Tahap</label>
                       <select value={newStudent.TAHAP} onChange={(e) => setNewStudent({...newStudent, TAHAP: parseInt(e.target.value)})} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs text-slate-800 outline-none appearance-none shadow-inner">
                          {[1,2,3,4,5,6].map(t => <option key={t} value={t}>TAHUN {t}</option>)}
                       </select>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Kelas</label>
                       <input list="class-suggestions" required type="text" value={newStudent.KELAS} onChange={(e) => setNewStudent({...newStudent, KELAS: e.target.value})} placeholder="KELAS" className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-xs text-slate-800 outline-none focus:border-emerald-500 shadow-inner uppercase" />
                       <datalist id="class-suggestions">{availableClasses.map(c => <option key={c.id} value={c.name} />)}</datalist>
                    </div>
                 </div>
                 <button type="submit" disabled={isSyncing} className="w-full py-6 bg-emerald-600 text-white rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:bg-emerald-700 active:scale-95 transition-all flex items-center justify-center gap-3">
                   {isSyncing ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} SIMPAN KE CLOUD
                 </button>
              </form>
           </div>
        </div>
      )}

      {showBulkModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-10">
           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => !isImporting && setShowBulkModal(false)}></div>
           <div className="relative bg-white w-full max-w-2xl rounded-[3.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
              <div className="bg-indigo-600 p-8 text-white relative">
                 <button onClick={() => setShowBulkModal(false)} className="absolute right-6 top-6 p-2 hover:bg-white/10 rounded-full transition-all"><X size={20} /></button>
                 <FileSpreadsheet size={32} className="mb-4" />
                 <h3 className="text-xl font-black uppercase tracking-tight leading-tight">Import Pukal Murid</h3>
                 <p className="text-[10px] font-bold text-white/60 tracking-widest uppercase mt-2">Muat naik fail Excel atau CSV</p>
              </div>
              
              <div className="p-8 space-y-6">
                 <div className="flex flex-col md:flex-row gap-4 items-center justify-between p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem]">
                    <div className="text-center md:text-left">
                       <p className="text-[11px] font-black uppercase text-slate-800">Langkah 1: Muat Turun Template</p>
                       <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Gunakan format ini untuk import yang berjaya</p>
                    </div>
                    <button onClick={handleDownloadTemplate} className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-slate-100 text-slate-600 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-slate-50 transition-all">
                       <Download size={14} /> Template
                    </button>
                 </div>

                 <div className="space-y-4">
                    <p className="text-[11px] font-black uppercase text-slate-800 px-2">Langkah 2: Pilih Fail</p>
                    <label className={`w-full flex flex-col items-center justify-center p-10 border-4 border-dashed rounded-[2.5rem] cursor-pointer transition-all ${importPreview.length > 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30'}`}>
                       <Upload size={32} className={importPreview.length > 0 ? 'text-emerald-500' : 'text-slate-300'} />
                       <span className="mt-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                          {importPreview.length > 0 ? `${importPreview.length} Murid Dikesan` : 'Klik untuk muat naik fail (.xlsx, .csv)'}
                       </span>
                       <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileChange} className="hidden" />
                    </label>
                 </div>

                 {importPreview.length > 0 && (
                    <div className="max-h-48 overflow-y-auto rounded-2xl border border-slate-100 p-2 space-y-2">
                       {importPreview.slice(0, 10).map((row: any, i: number) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                             <div className="flex flex-col">
                                <span className="text-[10px] font-black uppercase text-slate-700">{row.NAMA_MURID}</span>
                                <span className="text-[8px] font-bold text-slate-400 uppercase">{row.KELAS} • TAHAP {row.TAHAP}</span>
                             </div>
                             <span className="text-[8px] font-bold text-indigo-400">{row.EMEL_DELIMA}</span>
                          </div>
                       ))}
                       {importPreview.length > 10 && <p className="text-center text-[8px] font-black text-slate-300 uppercase py-2">... dan {importPreview.length - 10} orang lagi</p>}
                    </div>
                 )}

                 <button 
                  onClick={handleBulkSubmit}
                  disabled={importPreview.length === 0 || isImporting}
                  className={`w-full py-6 rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl transition-all flex items-center justify-center gap-3 ${importPreview.length > 0 ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95' : 'bg-slate-100 text-slate-300'}`}
                 >
                   {isImporting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} SAHKAN IMPORT ({importPreview.length} MURID)
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default DataManagement;
