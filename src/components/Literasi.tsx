import React, { useState, useMemo } from 'react';
import { 
  Search, BookOpen, GraduationCap, LayoutGrid, AlertCircle, 
  HelpCircle, CheckCircle, ChevronRight, X, Clock, Calendar, MessageSquare, AlertTriangle,
  Download, Loader2, FileText
} from 'lucide-react';
import { ReadingRecord, Student, ClassOption, ReadingType } from '../types';
import { forceId } from '../utils';

interface LiterasiProps {
  students: Student[];
  records: ReadingRecord[];
  availableClasses: ClassOption[];
  isDarkMode?: boolean;
}

const READING_ORDER: Record<ReadingType, number> = {
  'Iqra 1': 1,
  'Iqra 2': 2,
  'Iqra 3': 3,
  'Iqra 4': 4,
  'Iqra 5': 5,
  'Iqra 6': 6,
  'Al-Quran': 7
};

export const Literasi: React.FC<LiterasiProps> = ({ 
  students, 
  records, 
  availableClasses, 
  isDarkMode = false 
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedYearFilter, setSelectedYearFilter] = useState<string>('ALL'); // ALL, 2, 3, 4, 5, 6
  const [activeStudentHistory, setActiveStudentHistory] = useState<Student | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState<boolean>(false);

  // 1. Get the latest reading record for each student
  const latestStudentsMap = useMemo(() => {
    const map = new Map<string, ReadingRecord>();
    // Sort chronologically so the last one in loop is the latest
    [...records]
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .forEach(rec => {
        map.set(forceId(rec.studentId), rec);
      });
    return map;
  }, [records]);

  // 2. Identify students loaded under Literasi
  const literacyData = useMemo(() => {
    const list: Array<{
      student: Student;
      latestRecord: ReadingRecord | null;
      currentLevel: ReadingType;
      levelOrder: number;
      isLiteracyCase: boolean;
      statusLabel: string;
    }> = [];

    students.forEach(std => {
      // Exclude inactive students
      if (std.STATUS_MURID === 'TIDAK_AKTIF') return;

      const latestRec = latestStudentsMap.get(forceId(std.ID_MURID)) || null;
      let currentLevel: ReadingType = 'Iqra 1';
      let levelOrder = 1;

      if (latestRec) {
        currentLevel = latestRec.readingType;
        levelOrder = READING_ORDER[currentLevel] || 1;
      }

      // Check criteria
      let isLiteracyCase = false;
      let statusLabel = '';

      if (std.TAHAP === 1) {
        // Year 1 excluded from Literacy screen
        isLiteracyCase = false;
      } else if (std.TAHAP === 2) {
        // Year 2: Still reading Iqra 1
        isLiteracyCase = levelOrder === 1; // Iqra 1
        statusLabel = 'Keperluan: Perlu melepasi Iqra 1';
      } else if (std.TAHAP === 3) {
        // Year 3: Still reading Iqra 1
        isLiteracyCase = levelOrder === 1; // Iqra 1
        statusLabel = 'Keperluan: Perlu melepasi Iqra 1';
      } else if (std.TAHAP === 4) {
        // Year 4: Still reading Iqra 3 and below (Order <= 3)
        isLiteracyCase = levelOrder <= 3;
        statusLabel = 'Keperluan: Perlu melepasi Iqra 3';
      } else if (std.TAHAP === 5) {
        // Year 5: Still reading Iqra 3 and below (Order <= 3)
        isLiteracyCase = levelOrder <= 3;
        statusLabel = 'Keperluan: Perlu melepasi Iqra 3';
      } else if (std.TAHAP === 6) {
        // Year 6: Still reading Iqra 3 and below (Order <= 3)
        isLiteracyCase = levelOrder <= 3;
        statusLabel = 'Keperluan: Perlu melepasi Iqra 3';
      }

      list.push({
        student: std,
        latestRecord: latestRec,
        currentLevel,
        levelOrder,
        isLiteracyCase,
        statusLabel
      });
    });

    return list;
  }, [students, latestStudentsMap]);

  // 3. Filtered list for UI view
  const filteredLiteracyList = useMemo(() => {
    return literacyData
      .filter(item => item.isLiteracyCase)
      .filter(item => {
        // Grade / Year filter
        if (selectedYearFilter !== 'ALL' && String(item.student.TAHAP) !== selectedYearFilter) {
          return false;
        }

        // Class Filter
        if (selectedClassId) {
          const selectedClassName = availableClasses.find(c => c.id === selectedClassId)?.name;
          if (item.student.KELAS !== selectedClassName) {
            return false;
          }
        }

        // Search Term
        if (searchTerm.trim()) {
          const query = searchTerm.toLowerCase();
          return (
            item.student.NAMA_MURID.toLowerCase().includes(query) ||
            item.student.ID_MURID.toLowerCase().includes(query) ||
            item.student.KELAS.toLowerCase().includes(query)
          );
        }

        return true;
      })
      .sort((a, b) => a.student.NAMA_MURID.localeCompare(b.student.NAMA_MURID));
  }, [literacyData, selectedYearFilter, selectedClassId, searchTerm, availableClasses]);

  // 4. Summarize statistics
  const statsSummary = useMemo(() => {
    const totalListed = literacyData.filter(item => item.isLiteracyCase).length;
    const year2Count = literacyData.filter(item => item.isLiteracyCase && item.student.TAHAP === 2).length;
    const year3Count = literacyData.filter(item => item.isLiteracyCase && item.student.TAHAP === 3).length;
    const year4Count = literacyData.filter(item => item.isLiteracyCase && item.student.TAHAP === 4).length;
    const year5Count = literacyData.filter(item => item.isLiteracyCase && item.student.TAHAP === 5).length;
    const year6Count = literacyData.filter(item => item.isLiteracyCase && item.student.TAHAP === 6).length;

    return {
      totalListed,
      year2Count,
      year3Count,
      year4Count,
      year5Count,
      year6Count
    };
  }, [literacyData]);

  // 5. History records of the currently selected student modal
  const studentHistoryRecords = useMemo(() => {
    if (!activeStudentHistory) return [];
    return records
      .filter(r => forceId(r.studentId) === forceId(activeStudentHistory.ID_MURID))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activeStudentHistory, records]);

  // 6. Generate PDF report
  const generatePDF = async (mode: 'CURRENT' | 'BULK') => {
    setIsGenerating(true);
    setShowDownloadMenu(false);
    
    try {
      const currentYear = new Date().getFullYear();
      const dateStr = new Date().toLocaleString('ms-MY', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });

      let targetItems: Array<any> = [];
      let titleHeader = '';
      let scopeLabel = '';

      if (mode === 'CURRENT') {
        targetItems = filteredLiteracyList;
        const yrLabel = selectedYearFilter === 'ALL' ? 'Semua Tahun (Tahun 2 - 6)' : `Tahun ${selectedYearFilter}`;
        const classLabel = selectedClassId 
          ? `Kelas ${availableClasses.find(c => c.id === selectedClassId)?.name || ''}` 
          : 'Semua Kelas';
        titleHeader = `LAPORAN SARINGAN LITERASI QURAN IQRA (SERQI)`;
        scopeLabel = `KUMPULAN TARGET: ${yrLabel} | ${classLabel}`;
      } else {
        // Bulk combines ALL literacy cases regardless of local filters, sorted by Stage/Class
        targetItems = literacyData
          .filter(item => item.isLiteracyCase)
          .sort((a, b) => {
            if (a.student.TAHAP !== b.student.TAHAP) {
              return a.student.TAHAP - b.student.TAHAP;
            }
            if (a.student.KELAS !== b.student.KELAS) {
              return a.student.KELAS.localeCompare(b.student.KELAS);
            }
            return a.student.NAMA_MURID.localeCompare(b.student.NAMA_MURID);
          });
        titleHeader = `LAPORAN PUKAL SARINGAN LITERASI QURAN IQRA (SERQI)`;
        scopeLabel = `KUMPULAN TARGET: SEMUA TAHUN AKTIF (TAHUN 2 - TAHUN 6)`;
      }

      const htmlParts: string[] = [];

      // If mode is BULK, we want to group students of Year 2, Year 3, Year 4, Year 5, Year 6 in separate pages where possible
      const gradesToDisplay = mode === 'BULK' ? [2, 3, 4, 5, 6] : [null];

      gradesToDisplay.forEach((targetTahap) => {
        let segmentItems = targetItems;
        let pageTitleModifier = '';
        
        if (targetTahap !== null) {
          segmentItems = targetItems.filter(item => item.student.TAHAP === targetTahap);
          pageTitleModifier = ` - TAHUN ${targetTahap}`;
          if (segmentItems.length === 0) return; // Skip page if no student in this level
        }

        const segmentTotal = segmentItems.length;

        const rowsHtml = segmentItems.map((item, idx) => {
          const lastRec = item.latestRecord;
          const readingDisplay = lastRec 
            ? (lastRec.readingType === 'Al-Quran' 
                ? `AL-QURAN (J${lastRec.juzuk}, MS${lastRec.page})` 
                : `${lastRec.readingType} (MS${lastRec.page})`) 
            : 'Iqra 1 (Mula) / Tiada Rekod';

          const statusLabelText = item.statusLabel;
          const rawNote = lastRec?.notes;
          const noteDisplay = (!rawNote || rawNote === 'Data hasil migrasi fail lampau.') 
            ? '<span style="color: #94a3b8; font-style: italic;">belum ada catatan</span>' 
            : rawNote;

          return `
            <tr style="border-bottom: 1px solid #cbd5e1; page-break-inside: avoid;">
              <td style="padding: 10px; font-size: 9px; text-align: center; border: 1px solid #cbd5e1;">${idx + 1}</td>
              <td style="padding: 10px; font-size: 9.5px; text-transform: uppercase; font-weight: bold; border: 1px solid #cbd5e1; color: #1e293b;">${item.student.NAMA_MURID}</td>
              <td style="padding: 10px; font-size: 9px; text-align: center; border: 1px solid #cbd5e1; font-weight: bold; color: #475569;">${item.student.KELAS} (T${item.student.TAHAP})</td>
              <td style="padding: 10px; font-size: 9.5px; color: #4338ca; text-align: center; border: 1px solid #cbd5e1; font-weight: bold;">${readingDisplay}</td>
              <td style="padding: 10px; font-size: 9px; text-align: center; color: #e11d48; border: 1px solid #cbd5e1; font-weight: bold; text-transform: uppercase;">${statusLabelText}</td>
              <td style="padding: 10px; font-size: 9px; border: 1px solid #cbd5e1; color: #334155; line-height: 1.3;">${noteDisplay}</td>
            </tr>
          `;
        }).join('');

        htmlParts.push(`
          <div style="width: 210mm; min-height: 297mm; padding: 20mm 15mm; margin: 0 auto; background: white; box-sizing: border-box; font-family: 'Helvetica Neue', Arial, sans-serif; page-break-after: always; position: relative; color: #0f172a; box-shadow: none;">
            <!-- Header Panel -->
            <div style="display: flex; align-items: center; gap: 20px; padding-bottom: 20px; border-bottom: 4px solid #7c3aed; margin-bottom: 25px;">
              <img src="/pwa-512x512.png" style="width: 65px; height: 65px; object-fit: contain; border-radius: 12px;" onerror="this.style.display='none'" />
              <div style="flex: 1;">
                <h1 style="margin: 0; font-size: 17px; font-weight: 900; letter-spacing: -0.025em; color: #1e1b4b; text-transform: uppercase;">SK BUKIT RAMBAI, MELAKA</h1>
                <h2 style="margin: 4px 0; font-size: 11px; font-weight: 800; color: #7c3aed; text-transform: uppercase; letter-spacing: 0.05em;">${titleHeader}${pageTitleModifier}</h2>
                <p style="margin: 0; font-size: 8px; font-weight: bold; color: #64748b; text-transform: uppercase; letter-spacing: 0.025em;">${scopeLabel}</p>
              </div>
              <div style="text-align: right; border-left: 2px solid #e2e8f0; padding-left: 15px; min-width: 90px;">
                <p style="margin: 0; font-size: 8px; font-weight: 950; text-transform: uppercase; color: #4b5563; letter-spacing: 0.05em;">TERLIBAT</p>
                <p style="margin: 2px 0 0 0; font-size: 26px; font-weight: 950; color: #dc2626; line-height: 1;">${segmentTotal}</p>
                <p style="margin: 0; font-size: 7.5px; font-weight: bold; color: #94a3b8; text-transform: uppercase;">MURID</p>
              </div>
            </div>

            <!-- Saringan Criteria Box -->
            <div style="background: #faf5ff; border: 1.5px solid #e9d5ff; border-radius: 14px; padding: 12px 16px; margin-bottom: 24px;">
              <p style="margin: 0 0 6px 0; font-size: 9.5px; font-weight: 900; color: #7c3aed; text-transform: uppercase; letter-spacing: 0.05em;">KRITERIA KELAYAKAN SARINGAN LITERASI MEMBACA SERQI:</p>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 9px; color: #475569; font-weight: bold;">
                <div>• TAHUN 2 & 3: Murid masih membaca <span style="color: #dc2626; font-weight: 800;">Iqra 1</span></div>
                <div>• TAHUN 4, 5 & 6: Murid masih membaca <span style="color: #dc2626; font-weight: 800;">Iqra 3 dan ke bawah</span></div>
              </div>
            </div>

            <!-- Table list -->
            <table style="width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; margin-bottom: 30px;">
              <thead>
                <tr style="background: #f1f5f9;">
                  <th style="padding: 10px; font-size: 8.5px; font-weight: 900; color: #1e1b4b; text-transform: uppercase; border: 1px solid #cbd5e1; width: 35px; text-align: center;">BIL</th>
                  <th style="padding: 10px; font-size: 8.5px; font-weight: 900; color: #1e1b4b; text-transform: uppercase; border: 1px solid #cbd5e1; text-align: left;">NAMA LENGKAP MURID</th>
                  <th style="padding: 10px; font-size: 8.5px; font-weight: 900; color: #1e1b4b; text-transform: uppercase; border: 1px solid #cbd5e1; width: 85px; text-align: center;">KELAS</th>
                  <th style="padding: 10px; font-size: 8.5px; font-weight: 900; color: #1e1b4b; text-transform: uppercase; border: 1px solid #cbd5e1; width: 120px; text-align: center;">BACAAN TERKINI</th>
                  <th style="padding: 10px; font-size: 8.5px; font-weight: 900; color: #1e1b4b; text-transform: uppercase; border: 1px solid #cbd5e1; width: 130px; text-align: center;">TANDA INTERVENSI</th>
                  <th style="padding: 10px; font-size: 8.5px; font-weight: 900; color: #1e1b4b; text-transform: uppercase; border: 1px solid #cbd5e1; text-align: left;">CATATAN GURU</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml || `<tr><td colspan="6" style="padding: 40px; text-align: center; color: #059669; font-weight: bold; font-size: 11px;">✓ ALHAMDULILLAH! TIADA MURID DALAM SENARAI SARINGAN UNTUK KUMPULAN INI.</td></tr>`}
              </tbody>
            </table>

            <!-- Footer of page -->
            <div style="position: absolute; bottom: 12mm; left: 15mm; right: 15mm; display: flex; justify-content: space-between; align-items: center; font-size: 8px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; font-weight: bold; text-transform: uppercase;">
              <span>Sistem Pengurusan e-Quran & Iqra (SERQI)</span>
              <span>Tarikh Dijana: ${dateStr}</span>
              <span>Mukasurat Saringan Laporan</span>
            </div>
          </div>
        `);
      });

      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlParts.join('');
      document.body.appendChild(tempDiv);

      const fileName = mode === 'CURRENT'
        ? `SERQI_LAPORAN_LITERASI_TAPISAN_${selectedYearFilter}_${Date.now()}.pdf`
        : `SERQI_LAPORAN_LITERASI_PUKAL_SEMUA_TAHUN_${Date.now()}.pdf`;

      const opt = {
        margin: 0,
        filename: fileName,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      // @ts-ignore
      await html2pdf().set(opt).from(tempDiv).save();
      document.body.removeChild(tempDiv);
    } catch (err) {
      console.error("Gagal menjana PDF saringan literasi:", err);
      alert("Maaf, ralat berlaku semasa menjana fail laporan PDF. Sila cuba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-300">
      {/* Banner / Title Panel */}
      <div className={`p-6 md:p-8 rounded-[2.5rem] border ${isDarkMode ? 'bg-indigo-950/20 border-indigo-500/20 text-white' : 'bg-indigo-50/50 border-indigo-100 text-slate-800'}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-indigo-600 text-white">
              <BookOpen size={10} /> Saringan Literasi Murid
            </span>
            <h2 className="text-2xl font-black uppercase tracking-tight">Status Penguasaan Asas</h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest max-w-xl">
              Paparan ini menyaring murid Tahun 2 hingga 6 secara automatik yang belum sedia atau masih berada di bawah zon penguasaan kemahiran membaca asas Iqra.
            </p>
          </div>
          <div className="bg-indigo-600/10 border border-indigo-600/20 rounded-[2rem] p-5 shrink-0 text-center min-w-[10rem]">
            <p className="text-[9px] font-black uppercase tracking-wider text-indigo-500">Jumlah Perlu Bimbingan</p>
            <p className="text-4xl font-black text-indigo-600 mt-1">{statsSummary.totalListed}</p>
            <p className="text-[8px] font-bold text-slate-400 mt-1 uppercase">MURID TAHUN 2 - 6</p>
          </div>
        </div>
      </div>

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'TAHUN 2', count: statsSummary.year2Count, desc: 'Masih Iqra 1', color: 'border-rose-500/20 bg-rose-500/5 text-rose-500' },
          { label: 'TAHUN 3', count: statsSummary.year3Count, desc: 'Masih Iqra 1', color: 'border-orange-500/20 bg-orange-500/5 text-orange-500' },
          { label: 'TAHUN 4', count: statsSummary.year4Count, desc: 'Masih ≤ Iqra 3', color: 'border-amber-500/20 bg-amber-500/5 text-amber-500' },
          { label: 'TAHUN 5', count: statsSummary.year5Count, desc: 'Masih ≤ Iqra 3', color: 'border-amber-500/20 bg-amber-500/5 text-amber-500' },
          { label: 'TAHUN 6', count: statsSummary.year6Count, desc: 'Masih ≤ Iqra 3', color: 'border-red-500/20 bg-red-500/5 text-red-500' },
        ].map((c, idx) => (
          <div key={idx} className={`p-4 rounded-3xl border ${c.color} flex flex-col justify-between h-28`}>
            <span className="text-[9px] font-bold tracking-widest uppercase opacity-70">{c.label}</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black">{c.count}</span>
              <span className="text-[8px] font-black uppercase opacity-60">murid</span>
            </div>
            <span className="text-[8px] font-black tracking-wider uppercase opacity-80">{c.desc}</span>
          </div>
        ))}
      </div>

      {/* Filter and Table Tools */}
      <div className={`p-6 rounded-[2.5rem] border ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} shadow-xl space-y-6`}>
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          <div className="w-full lg:w-auto flex flex-wrap gap-2 items-center">
            <button 
              onClick={() => setSelectedYearFilter('ALL')}
              className={`px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all ${selectedYearFilter === 'ALL' ? 'bg-indigo-600 text-white shadow-md' : (isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100')}`}
            >
              Semua Tahun
            </button>
            {[2, 3, 4, 5, 6].map(yr => (
              <button
                key={yr}
                onClick={() => setSelectedYearFilter(String(yr))}
                className={`px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all ${selectedYearFilter === String(yr) ? 'bg-indigo-600 text-white shadow-md' : (isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100')}`}
              >
                Tahun {yr}
              </button>
            ))}

            {/* Muat Turun PDF Dropdown */}
            <div className="relative inline-block text-left shrink-0 ml-2">
              <button
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                className="px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-wider bg-purple-600 hover:bg-purple-700 text-white shadow-md transition-all flex items-center gap-1.5"
              >
                <Download size={12} /> Muat Turun PDF
              </button>
              
              {showDownloadMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowDownloadMenu(false)} />
                  <div className={`absolute left-0 mt-2 w-56 rounded-2xl shadow-2xl border z-20 overflow-hidden ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-800'}`}>
                    <div className="p-2 space-y-1">
                      <button
                        onClick={() => generatePDF('CURRENT')}
                        className={`w-full text-left px-3 py-2 rounded-xl text-[9px] font-bold uppercase tracking-wider transition-colors flex items-center gap-2 ${isDarkMode ? 'hover:bg-slate-700 text-slate-200' : 'hover:bg-slate-50 text-slate-600'}`}
                      >
                        <FileText size={12} className="text-indigo-500" />
                        Pilihan Semasa ({selectedYearFilter === 'ALL' ? 'Semua Tahun' : `Tahun ${selectedYearFilter}`})
                      </button>
                      <button
                        onClick={() => generatePDF('BULK')}
                        className={`w-full text-left px-3 py-2 rounded-xl text-[9px] font-bold uppercase tracking-wider transition-colors flex items-center gap-2 ${isDarkMode ? 'hover:bg-slate-700 text-slate-200' : 'hover:bg-slate-50 text-slate-600'}`}
                      >
                        <LayoutGrid size={12} className="text-purple-500" />
                        Pukal (Semua Tahun 2-6)
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="w-full lg:w-auto flex flex-col md:flex-row gap-3 items-stretch lg:items-center">
            {/* Class Dropdown Selection */}
            <div className="relative">
              <select
                value={selectedClassId}
                onChange={e => setSelectedClassId(e.target.value)}
                className={`w-full md:w-48 px-4 py-3 rounded-xl text-[10px] uppercase font-black tracking-widest border focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-600'}`}
              >
                <option value="">Semua Kelas</option>
                {availableClasses.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
                ▼
              </div>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 md:w-64">
              <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="CARI NAMA / ID MURID..."
                className={`w-full pl-10 pr-4 py-3 rounded-xl border text-[9px] uppercase font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder-slate-400'}`}
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 hover:text-slate-600">×</button>
              )}
            </div>
          </div>
        </div>

        {/* Student Records List Table */}
        <div className="overflow-x-auto rounded-3xl border border-slate-100">
          {filteredLiteracyList.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto text-xl font-bold">
                ✓
              </div>
              <div className="space-y-1">
                <p className="font-black uppercase text-xs text-slate-800">Cemerlang! Tiada Murid Terlibat</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Sama ada semua murid melepasi tahap asas yang ditetapkan, atau tiada dalam kelas ini.
                </p>
              </div>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`${isDarkMode ? 'bg-slate-800/55' : 'bg-slate-50/70'} border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                  <th className="p-4 text-[9px] font-black uppercase tracking-wider text-slate-400">Peta Murid</th>
                  <th className="p-4 text-[9px] font-black uppercase tracking-wider text-slate-400">Kelas</th>
                  <th className="p-4 text-[9px] font-black uppercase tracking-wider text-slate-400">Target Literasi</th>
                  <th className="p-4 text-[9px] font-black uppercase tracking-wider text-slate-400">Bacaan Terkini</th>
                  <th className="p-4 text-[9px] font-black uppercase tracking-wider text-slate-400">Catatan Guru</th>
                  <th className="p-4 text-center text-[9px] font-black uppercase tracking-wider text-slate-400">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/50">
                {filteredLiteracyList.map(({ student, latestRecord, currentLevel, levelOrder, statusLabel }) => {
                  return (
                    <tr key={student.ID_MURID} className={`hover:bg-indigo-50/5/5 transition-colors group ${isDarkMode ? 'hover:bg-slate-800/30' : 'hover:bg-indigo-50/10'}`}>
                      {/* Name Card */}
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-[9px] shrink-0 border ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                            {student.ID_MURID}
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] font-black uppercase text-slate-800 block truncate group-hover:text-indigo-600 transition-colors">
                              {student.NAMA_MURID}
                            </span>
                            <span className="text-[7.5px] font-mono font-bold text-slate-400 tracking-wider uppercase">
                              ID: {student.ID_MURID}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Class */}
                      <td className="p-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-xl text-[9.5px] font-black uppercase tracking-wider ${isDarkMode ? 'bg-indigo-900/30 text-indigo-400' : 'bg-indigo-50 text-indigo-700'}`}>
                          {student.KELAS}
                        </span>
                      </td>

                      {/* Literacy Target */}
                      <td className="p-4">
                        <div className="space-y-1">
                          <span className="text-[8.5px] font-black uppercase tracking-wide text-rose-500 flex items-center gap-1">
                            <AlertTriangle size={11} className="shrink-0 animate-pulse text-rose-500" /> Perlu intervensi
                          </span>
                          <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest">{statusLabel}</span>
                        </div>
                      </td>

                      {/* Latest Reading Progress */}
                      <td className="p-4">
                        {latestRecord ? (
                          <div className="space-y-0.5">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-[10px] font-black uppercase text-slate-800">{latestRecord.readingType}</span>
                              <span className={`text-[8.5px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>MS {latestRecord.page}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[7px] font-black uppercase ${
                                latestRecord.readingStatus === 'LANCAR' 
                                  ? 'bg-emerald-50 text-emerald-800' 
                                  : latestRecord.readingStatus === 'KURANG LANCAR'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-rose-50 text-rose-800'
                              }`}>
                                {latestRecord.readingStatus || 'LANCAR'}
                              </span>
                              {latestRecord.juzuk && (
                                <span className={`inline-flex px-1.5 py-0.5 rounded text-[7px] font-black uppercase bg-indigo-50 text-indigo-800`}>
                                  JUZ {latestRecord.juzuk}
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="text-[10px] font-black text-slate-400 uppercase italic">Iqra 1 (Mula)</span>
                            <span className="block text-[7.5px] font-bold text-slate-400 uppercase">TIADA REKOD AKTIF</span>
                          </div>
                        )}
                      </td>

                      {/* Notes / Remarks */}
                      <td className="p-4">
                        <div className="max-w-xs min-w-[7rem]">
                          <p className="text-[9px] font-medium text-slate-500 uppercase leading-relaxed line-clamp-2">
                            {(!latestRecord?.notes || latestRecord.notes === 'Data hasil migrasi fail lampau.') ? (
                              <span className="text-slate-300 italic text-[8.5px]">belum ada catatan</span>
                            ) : (
                              latestRecord.notes
                            )}
                          </p>
                          {latestRecord?.timestamp && (
                            <span className="block mt-1 text-[7px] font-mono text-slate-400 uppercase font-black">
                              Kemas Kini: {latestRecord.timestamp}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Detailed History Action */}
                      <td className="p-4 text-center">
                        <button
                          onClick={() => setActiveStudentHistory(student)}
                          className={`px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800 rounded-xl font-black text-[8px] uppercase tracking-widest transition-all inline-flex items-center gap-1 border border-indigo-100/50`}
                        >
                          Sejarah <ChevronRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Detail History Drawer / Modal */}
      {activeStudentHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className={`w-full max-w-xl rounded-[2.5rem] border ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100 text-slate-900'} shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)] p-6 md:p-8 space-y-6 relative max-h-[85vh] overflow-y-auto custom-scrollbar animate-in zoom-in-95 duration-200`}>
            {/* Close Button */}
            <button 
              onClick={() => setActiveStudentHistory(null)}
              className={`absolute top-6 right-6 p-2 rounded-full border ${isDarkMode ? 'hover:bg-slate-800 border-slate-800 text-slate-400' : 'hover:bg-slate-50 border-slate-100 text-slate-600'} transition-all`}
            >
              <X size={16} />
            </button>

            {/* Title / Student Profile */}
            <div className="space-y-1.5 pr-8">
              <span className={`inline-flex px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${isDarkMode ? 'bg-indigo-950/60 text-indigo-300' : 'bg-indigo-50 text-indigo-700'}`}>
                Profil Rekod Saringan
              </span>
              <h3 className="text-xl font-black uppercase tracking-tight text-slate-900">{activeStudentHistory.NAMA_MURID}</h3>
              <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                KELAS: {activeStudentHistory.KELAS} • TAHUN {activeStudentHistory.TAHAP}
              </p>
            </div>

            {/* Timeline */}
            <div className="space-y-4">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.15em] border-b pb-2">Sejarah Pembacaan ({studentHistoryRecords.length})</p>
              
              {studentHistoryRecords.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-1.5">
                  <p className="text-[10px] font-black text-slate-700 uppercase">Tiada Rekod Lampau Ditemui</p>
                  <p className="text-[8.5px] font-bold text-slate-400 uppercase tracking-widest">Gunakan tab 'Input' untuk memulakan pendaftaran rekod bacaan.</p>
                </div>
              ) : (
                <div className="relative pl-6 space-y-5 border-l-2 border-indigo-100/50">
                  {studentHistoryRecords.map((rec, i) => {
                    return (
                      <div key={rec.id} className="relative space-y-1.5">
                        {/* Circle Bullet indicator */}
                        <div className={`absolute -left-[1.8rem] top-1 w-4 h-4 rounded-full border-4 ${
                          rec.readingStatus === 'LANCAR' 
                            ? 'bg-emerald-500 border-white' 
                            : rec.readingStatus === 'KURANG LANCAR'
                              ? 'bg-amber-500 border-white'
                              : 'bg-rose-500 border-white'
                        } shadow-sm`} />

                        <div className="flex items-center justify-between gap-4 flex-wrap">
                          <span className="text-[11px] font-black uppercase text-slate-800">
                            {rec.readingType} <span className="text-indigo-600 font-bold">MS {rec.page}</span>
                          </span>
                          <span className="text-[8px] font-black tracking-wider uppercase text-slate-400 flex items-center gap-1">
                            <Calendar size={10} /> {rec.timestamp}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`inline-flex px-1.5 py-0.5 rounded text-[7px] font-black uppercase uppercase ${
                            rec.readingStatus === 'LANCAR' 
                              ? 'bg-emerald-50 text-emerald-800' 
                              : rec.readingStatus === 'KURANG LANCAR'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-rose-50 text-rose-800'
                          }`}>
                            {rec.readingStatus || 'LANCAR'}
                          </span>
                          {rec.juzuk && (
                            <span className="inline-flex px-1.5 py-0.5 rounded text-[7px] font-black uppercase bg-indigo-50 text-indigo-700">
                              JUZUK {rec.juzuk}
                            </span>
                          )}
                          {rec.isKhatam && (
                            <span className="inline-flex px-1.5 py-0.5 rounded text-[7px] font-black uppercase bg-emerald-500 text-white font-bold">
                              KHATAM
                            </span>
                          )}
                        </div>

                        <div className={`p-3 rounded-xl text-[9px] font-medium leading-relaxed ${isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-50 text-slate-600'} flex items-start gap-2`}>
                          <MessageSquare size={12} className="text-slate-400 mt-0.5 shrink-0" />
                          <span>
                            {(!rec.notes || rec.notes === 'Data hasil migrasi fail lampau.') ? (
                              <span className="text-slate-300 italic">belum ada catatan</span>
                            ) : (
                              rec.notes
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Action Footer */}
            <div className="flex justify-end pt-2">
              <button 
                onClick={() => setActiveStudentHistory(null)}
                className={`px-6 py-3 w-full bg-slate-900 border border-transparent text-white rounded-2xl font-black text-[9px] uppercase tracking-widest transition-all hover:bg-slate-800 text-center`}
              >
                Tutup Pratonton
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {isGenerating && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center p-10 text-center text-white">
          <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center shadow-2xl mb-6">
            <Loader2 className="text-purple-600 animate-spin" size={40} />
          </div>
          <h3 className="font-black text-lg uppercase tracking-tight">Menjana Fail PDF Literasi...</h3>
          <p className="text-purple-300 text-[10px] font-black uppercase tracking-widest mt-2 animate-pulse">Sila tunggu sebentar, fail saringan literasi anda sedang disediakan</p>
        </div>
      )}
    </div>
  );
};
