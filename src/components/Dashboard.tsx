
import React, { useMemo, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { ReadingRecord, Student } from '../types';
import { BookOpen, Users, Target, TrendingUp, Percent, Trophy, CheckCircle2, AlertCircle, Calendar, Download, Loader2 } from 'lucide-react';

interface DashboardProps {
  records: ReadingRecord[];
  students: Student[];
  isDarkMode?: boolean;
  logoUrl?: string;
}

const COLORS = [
  '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16', '#10B981', '#06B6D4', '#3B82F6', '#6366F1', '#A855F7'
];

const Dashboard: React.FC<DashboardProps> = ({ records: allRecords, students, isDarkMode, logoUrl }) => {
  // Filter records to only include active students
  const records = useMemo(() => {
    const activeStudentIds = new Set(students.map(s => s.ID_MURID));
    return allRecords.filter(r => activeStudentIds.has(r.studentId));
  }, [allRecords, students]);

  // State untuk pemilihan bulan statistik sejarah
  const [selectedMonth, setSelectedMonth] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Dummy declarations to satisfy linter for hidden legacy section
  const selectedPerkasaClass = '';
  const setSelectedPerkasaClass = (_val?: any) => {};
  const perkasaData = { allPerkasa: [], availableClasses: [] };
  const filteredPerkasa: any[] = [];
  const Layers = (_props: any) => null;

  const stats = useMemo(() => {
    const latestRecordsMap = new Map<string, ReadingRecord>();
    [...records].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()).forEach(r => {
      latestRecordsMap.set(r.studentId, r);
    });

    const totalStudents = students.length || 0;
    const studentsWithRecords = new Set(records.map(r => r.studentId)).size;
    const coveragePercent = totalStudents > 0 ? ((studentsWithRecords / totalStudents) * 100).toFixed(1) : "0";
    
    const year6Students = students.filter(s => s.TAHAP === 6);
    const year6KhatamCount = year6Students.filter(s => latestRecordsMap.get(s.ID_MURID)?.isKhatam).length;
    const year6Total = year6Students.length || 0;
    const year6KhatamPercent = year6Total > 0 ? ((year6KhatamCount / year6Total) * 100) : 0;
    
    const targetPercent = 54;
    const progressToTarget = Math.min(100, (year6KhatamPercent / targetPercent) * 100);
    const isTargetAchieved = year6KhatamPercent >= targetPercent;
    const year6RequiredCount = Math.ceil(year6Total * 0.54);

    return {
      totalRecords: records.length,
      totalStudents,
      studentsWithRecords,
      coveragePercent,
      year6KhatamPercent: year6KhatamPercent.toFixed(1),
      year6KhatamCount,
      year6Total,
      year6TargetPercent: targetPercent,
      progressToTarget,
      isTargetAchieved,
      year6RequiredCount,
      activeToday: new Set(records.filter(r => r.timestamp.startsWith(new Date().toISOString().split('T')[0])).map(r => r.studentId)).size
    };
  }, [records, students]);

  // Fungsi utiliti untuk proses data carta berdasarkan filter masa
  const processChartData = (recordsToProcess: ReadingRecord[], studentList: Student[]) => {
    const latestRecordsMap = new Map<string, ReadingRecord>();
    
    // Sort ikut masa untuk pastikan rekod paling akhir disimpan dalam map
    [...recordsToProcess]
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .forEach(r => {
        latestRecordsMap.set(r.studentId, r);
      });

    return [1, 2, 3, 4, 5, 6].map(grade => {
      const studentsInGrade = studentList.filter(s => s.TAHAP === grade);
      const totalInGrade = studentsInGrade.length || 1;
      const gradeRecords = studentsInGrade.map(s => latestRecordsMap.get(s.ID_MURID)).filter(Boolean) as ReadingRecord[];
      
      const counts = {
        'Iqra 1': gradeRecords.filter(r => r.readingType === 'Iqra 1').length,
        'Iqra 2': gradeRecords.filter(r => r.readingType === 'Iqra 2').length,
        'Iqra 3': gradeRecords.filter(r => r.readingType === 'Iqra 3').length,
        'Iqra 4': gradeRecords.filter(r => r.readingType === 'Iqra 4').length,
        'Iqra 5': gradeRecords.filter(r => r.readingType === 'Iqra 5').length,
        'Iqra 6': gradeRecords.filter(r => r.readingType === 'Iqra 6').length,
        'Juz 1-10': gradeRecords.filter(r => r.readingType === 'Al-Quran' && r.juzuk! <= 10 && !r.isKhatam).length,
        'Juz 11-20': gradeRecords.filter(r => r.readingType === 'Al-Quran' && r.juzuk! > 10 && r.juzuk! <= 20 && !r.isKhatam).length,
        'Juz 21-30': gradeRecords.filter(r => r.readingType === 'Al-Quran' && r.juzuk! > 20 && !r.isKhatam).length,
        'Khatam': gradeRecords.filter(r => r.isKhatam).length,
      };

      const percentages: any = {};
      Object.entries(counts).forEach(([key, value]) => {
        percentages[`${key}_pct`] = ((value / totalInGrade) * 100).toFixed(1);
      });

      return {
        grade: `T${grade}`,
        ...counts,
        ...percentages,
        total: totalInGrade
      };
    });
  };

  // 1. Live Data (Status Terkini Mutlak)
  const rumusanData = useMemo(() => processChartData(records, students), [records, students]);

  // 2. Monthly Data (Status pada akhir bulan yang dipilih)
  const monthlyRumusanData = useMemo(() => {
    if (!selectedMonth) return [];
    
    // Cari tarikh akhir bulan yang dipilih (e.g. 2024-02-29T23:59:59)
    const [year, month] = selectedMonth.split('-').map(Number);
    const lastDay = new Date(year, month, 0, 23, 59, 59, 999).toISOString();
    
    // Filter rekod yang berlaku pada atau sebelum tarikh tersebut sahaja
    const filteredRecords = records.filter(r => r.timestamp <= lastDay);
    
    return processChartData(filteredRecords, students);
  }, [records, students, selectedMonth]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-xl max-w-[200px]">
          <p className="font-black text-[8px] uppercase tracking-widest text-slate-400 mb-2 border-b border-white/5 pb-1">{label}</p>
          <div className="space-y-1.5">
            {payload.map((entry: any, index: number) => {
              if (entry.value === 0) return null;
              const percentage = entry.payload[`${entry.name}_pct`];
              return (
                <div key={index} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 overflow-hidden">
                    <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                    <span className="text-[8px] font-bold uppercase tracking-tight truncate">{entry.name}</span>
                  </div>
                  <span className="text-[8px] font-black shrink-0">{entry.value} <span className="text-emerald-400">({percentage}%)</span></span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    return null;
  };

  const handleExportPDF = async (title: string, data: any[]) => {
    setIsGenerating(true);
    const dateStr = new Date().toLocaleString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const currentYear = new Date().getFullYear();

    const tableRows = data.map((d) => {
      const getCellHtml = (val: number, pct: string, type: 'literacy' | 'mid' | 'quran' | 'khatam') => {
        if (val === 0) {
          return `
            <td style="padding: 10px 4px; font-size: 10px; font-weight: normal; text-align: center; border: 1px solid #cbd5e1; color: #94a3b8; background-color: #f8fafc;">
              -
            </td>
          `;
        }

        let bg = 'white';
        let text = '#1e293b';
        let subText = '#64748b';

        if (type === 'literacy') {
          bg = '#fff1f2'; // soft red/rose
          text = '#be123c'; // rose-700
          subText = '#f43f5e';
        } else if (type === 'mid') {
          bg = '#fffbeb'; // soft amber
          text = '#b45309'; // amber-700
          subText = '#f59e0b';
        } else if (type === 'quran') {
          bg = '#f0f9ff'; // soft blue
          text = '#0369a1'; // sky-700
          subText = '#3b82f6';
        } else if (type === 'khatam') {
          bg = '#ecfdf5'; // soft green
          text = '#047857'; // emerald-700
          subText = '#10b981';
        }

        return `
          <td style="padding: 10px 4px; font-size: 10px; font-weight: 800; text-align: center; border: 1px solid #cbd5e1; background-color: ${bg}; color: ${text};">
            <span style="font-size: 11px;">${val}</span>
            <div style="font-size: 8px; font-weight: bold; color: ${subText}; margin-top: 2px;">(${pct || '0.0'}%)</div>
          </td>
        `;
      };

      return `
        <tr style="border-bottom: 1px solid #cbd5e1;">
          <td style="padding: 12px 6px; font-size: 11px; font-weight: 950; text-align: center; border: 1px solid #cbd5e1; background-color: #f1f5f9; color: #1e1b4b; text-transform: uppercase;">
            TAHUN ${d.grade.replace('T', '')}
          </td>
          ${getCellHtml(d['Iqra 1'], d['Iqra 1_pct'], 'literacy')}
          ${getCellHtml(d['Iqra 2'], d['Iqra 2_pct'], 'literacy')}
          ${getCellHtml(d['Iqra 3'], d['Iqra 3_pct'], 'literacy')}
          ${getCellHtml(d['Iqra 4'], d['Iqra 4_pct'], 'mid')}
          ${getCellHtml(d['Iqra 5'], d['Iqra 5_pct'], 'mid')}
          ${getCellHtml(d['Iqra 6'], d['Iqra 6_pct'], 'mid')}
          ${getCellHtml(d['Juz 1-10'], d['Juz 1-10_pct'], 'quran')}
          ${getCellHtml(d['Juz 11-20'], d['Juz 11-20_pct'], 'quran')}
          ${getCellHtml(d['Juz 21-30'], d['Juz 21-30_pct'], 'quran')}
          ${getCellHtml(d['Khatam'], d['Khatam_pct'], 'khatam')}
          <td style="padding: 12px 6px; font-size: 11px; font-weight: 950; text-align: center; border: 1px solid #cbd5e1; background-color: #e2e8f0; color: #0f172a;">
            ${d.total}
          </td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <div style="width: 210mm; min-height: 297mm; padding: 20mm 15mm; margin: 0 auto; background: white; box-sizing: border-box; font-family: 'Helvetica Neue', Arial, sans-serif; position: relative; color: #0f172a;">
        <!-- Header Panel -->
        <div style="display: flex; align-items: center; gap: 20px; padding-bottom: 20px; border-bottom: 4px solid #7c3aed; margin-bottom: 25px;">
          <img src="/pwa-512x512.png" style="width: 65px; height: 65px; object-fit: contain; border-radius: 12px;" onerror="this.src='${logoUrl}'" />
          <div style="flex: 1;">
            <h1 style="margin: 0; font-size: 17px; font-weight: 900; letter-spacing: -0.025em; color: #1e1b4b; text-transform: uppercase;">SK BUKIT RAMBAI, MELAKA</h1>
            <h2 style="margin: 4px 0; font-size: 11px; font-weight: 800; color: #7c3aed; text-transform: uppercase; letter-spacing: 0.05em;">LAPORAN ANALISIS STATISTIK SERQI</h2>
            <p style="margin: 0; font-size: 8px; font-weight: bold; color: #64748b; text-transform: uppercase; letter-spacing: 0.025em;">${title} | TAHUN: ${currentYear}</p>
          </div>
        </div>

        <!-- Petunjuk Kategori / Legend -->
        <div style="display: flex; gap: 15px; flex-wrap: wrap; margin-bottom: 20px; padding: 12px 16px; background-color: #faf5ff; border: 1.5px solid #e9d5ff; border-radius: 12px; font-size: 9px; font-weight: bold; font-family: sans-serif;">
          <span style="color: #64748b; text-transform: uppercase; margin-right: 5px;">Petunjuk Meja Rujukan:</span>
          <span style="display: inline-flex; align-items: center; gap: 4px; color: #be123c;"><span style="display: inline-block; width: 8px; height: 8px; background: #fff1f2; border: 1px solid #fca5a5; border-radius: 2px; margin-right: 2px;"></span> IQRA 1-3 (Saringan Asas)</span>
          <span style="display: inline-flex; align-items: center; gap: 4px; color: #b45309;"><span style="display: inline-block; width: 8px; height: 8px; background: #fffbeb; border: 1px solid #fde047; border-radius: 2px; margin-right: 2px;"></span> IQRA 4-6 (Penguasaan Semasa)</span>
          <span style="display: inline-flex; align-items: center; gap: 4px; color: #0369a1;"><span style="display: inline-block; width: 8px; height: 8px; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 2px; margin-right: 2px;"></span> AL-QURAN (JUZ 1-30)</span>
          <span style="display: inline-flex; align-items: center; gap: 4px; color: #047857;"><span style="display: inline-block; width: 8px; height: 8px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 2px; margin-right: 2px;"></span> KHATAM AL-QURAN</span>
        </div>

        <!-- Table list -->
        <table style="width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; margin-bottom: 30px;">
          <thead>
            <tr style="background: #7c3aed; color: white;">
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 12%;">ALIRAN</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8%;">IQ1</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8%;">IQ2</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8%;">IQ3</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8%;">IQ4</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8%;">IQ5</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8%;">IQ6</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8.5%;">JUZ 1-10</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8.5%;">JUZ 11-20</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 8.5%;">JUZ 21-30</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 9%;">KHATAM</th>
              <th style="padding: 12px 4px; font-size: 8.5px; font-weight: 900; border: 1px solid #cbd5e1; text-transform: uppercase; text-align: center; width: 10%;">JUMLAH</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>

        <!-- Footer of page -->
        <div style="position: absolute; bottom: 12mm; left: 15mm; right: 15mm; display: flex; justify-content: space-between; align-items: center; font-size: 8px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; font-weight: bold; text-transform: uppercase;">
          <span>Sistem Pengurusan e-Quran & Iqra (SERQI)</span>
          <span>Tarikh Dijana: ${dateStr}</span>
          <span>Laporan Analisis Statistik</span>
        </div>
      </div>
    `;

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    document.body.appendChild(tempDiv);

    const opt = {
      margin: 0,
      filename: `SERQI_STATISTIK_${title.replace(/\s+/g, '_')}_${Date.now()}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    try {
      // @ts-ignore
      await html2pdf().set(opt).from(tempDiv).save();
    } catch (err) {
      console.error("PDF Generation Error:", err);
      alert("Ralat menjana PDF.");
    } finally {
      document.body.removeChild(tempDiv);
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 pb-20">
      {/* LOADING OVERLAY */}
      {isGenerating && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center p-10 text-center">
           <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center shadow-2xl mb-6">
              <Loader2 className="text-indigo-600 animate-spin" size={40} />
           </div>
           <h3 className="text-white font-black text-lg uppercase tracking-tight">Menjana Fail PDF...</h3>
           <p className="text-indigo-300 text-[10px] font-black uppercase tracking-widest mt-2 animate-pulse">Sila tunggu sebentar, fail akan dimuat turun secara automatik</p>
        </div>
      )}

      {/* KPI Section */}
      <div className="bg-slate-900 p-6 md:p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700">
           <Trophy size={120} className="text-white" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-slate-900 shadow-lg shadow-amber-500/20">
              <Target size={20} />
            </div>
            <div>
              <h3 className="text-white font-black text-xs md:text-sm uppercase tracking-tight">SASARAN KHATAM TAHUN 6 (KPI 54%)</h3>
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Sk Bukit Rambai • Sesi Semasa • Diperlukan: {stats.year6RequiredCount} Murid (54%)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <div>
                  <span className="text-4xl md:text-5xl font-black text-white tracking-tighter">{stats.year6KhatamPercent}%</span>
                  <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest ml-3">Pencapaian Semasa</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-black text-slate-300 tracking-tight">{stats.year6KhatamCount} / {stats.year6Total}</span>
                  <p className="text-[7px] font-bold text-slate-500 uppercase tracking-widest">Bilangan Murid</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden border border-white/10 p-0.5">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ease-out relative ${stats.isTargetAchieved ? 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]'}`}
                    style={{ width: `${stats.progressToTarget}%` }}
                  >
                  </div>
                </div>
              </div>
            </div>

            <div className={`p-5 rounded-2xl border-2 flex items-center gap-4 transition-all ${stats.isTargetAchieved ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-slate-800 border-slate-700'}`}>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${stats.isTargetAchieved ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-500'}`}>
                {stats.isTargetAchieved ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
              </div>
              <div>
                <h4 className={`font-black text-[10px] uppercase tracking-widest ${stats.isTargetAchieved ? 'text-emerald-400' : 'text-slate-300'}`}>
                  {stats.isTargetAchieved ? 'SASARAN DICAPAI!' : 'BELUM MENCAPAI SASARAN'}
                </h4>
                <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1 leading-relaxed">
                  {stats.isTargetAchieved 
                    ? `Tahniah! KPI 54% untuk murid Tahun 6 telah berjaya dipenuhkan (${stats.year6KhatamCount} / ${stats.year6RequiredCount} murid).` 
                    : `Diperlukan sekurang-kurangnya ${stats.year6RequiredCount} murid untuk mencapai KPI 54%. Kini ${stats.year6KhatamCount} murid khatam. Kurang ${Math.max(0, stats.year6RequiredCount - stats.year6KhatamCount)} murid lagi.`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
        {[
          { label: 'Jumlah Murid', val: stats.totalStudents, icon: Users, color: isDarkMode ? 'bg-blue-500' : 'bg-blue-600' },
          { label: 'Jumlah Rekod', val: stats.totalRecords, icon: BookOpen, color: isDarkMode ? 'bg-indigo-500' : 'bg-indigo-600' },
        ].map((item, i) => {
          const IconComponent = item.icon;
          return (
            <div key={i} className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} p-4 md:p-6 rounded-2xl md:rounded-[2rem] shadow-sm border group transition-all`}>
              <div className={`w-8 h-8 md:w-10 md:h-10 ${item.color} rounded-xl flex items-center justify-center text-white mb-3 md:mb-4 shadow-md group-hover:scale-110 transition-transform`}>
                <IconComponent className="w-4 h-4 md:w-5 md:h-5" />
              </div>
              <p className={`text-[7px] md:text-[8px] font-black ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest mb-0.5`}>{item.label}</p>
              <p className={`text-lg md:text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} tracking-tight`}>{item.val}</p>
            </div>
          );
        })}
      </div>

      {/* CARTA 1: LIVE DATA */}
      <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} p-4 md:p-10 rounded-2xl md:rounded-[2.5rem] shadow-xl border`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 md:mb-10">
           <div className="flex items-center gap-3">
              <h3 className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-tighter text-sm md:text-lg flex items-center gap-2`}>
                 <TrendingUp className="text-emerald-600 w-4 h-4 md:w-6 md:h-6" /> Statistik Aliran (Terkini)
              </h3>
              <button 
                onClick={() => handleExportPDF('Statistik Aliran Terkini', rumusanData)}
                className={`p-2 rounded-lg ${isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'} transition-all flex items-center gap-2 border ${isDarkMode ? 'border-slate-700' : 'border-slate-200'}`}
                title="Save PDF"
              >
                <Download size={14} />
                <span className="text-[8px] font-black uppercase">PDF</span>
              </button>
           </div>
           <div className={`flex items-center gap-2 px-3 py-1.5 ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-100'} rounded-lg border w-fit`}>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className={`text-[8px] font-black ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'} uppercase tracking-widest`}>Live Data</span>
           </div>
        </div>
        
        <div className="h-[300px] md:h-[450px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rumusanData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#1e293b' : '#f1f5f9'} />
              <XAxis dataKey="grade" axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 800, fill: isDarkMode ? '#64748b' : '#94a3b8'}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fontSize: 8, fontWeight: 800, fill: isDarkMode ? '#475569' : '#cbd5e1'}} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 10 }} />
              <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: '7px', fontWeight: '900', textTransform: 'uppercase', paddingBottom: '20px' }} />
              <Bar dataKey="Iqra 1" stackId="a" fill={COLORS[0]} />
              <Bar dataKey="Iqra 2" stackId="a" fill={COLORS[1]} />
              <Bar dataKey="Iqra 3" stackId="a" fill={COLORS[2]} />
              <Bar dataKey="Iqra 4" stackId="a" fill={COLORS[3]} />
              <Bar dataKey="Iqra 5" stackId="a" fill={COLORS[4]} />
              <Bar dataKey="Iqra 6" stackId="a" fill={COLORS[5]} />
              <Bar dataKey="Juz 1-10" stackId="a" fill={COLORS[6]} />
              <Bar dataKey="Juz 11-20" stackId="a" fill={COLORS[7]} />
              <Bar dataKey="Juz 21-30" stackId="a" fill={COLORS[8]} />
              <Bar dataKey="Khatam" stackId="a" fill={COLORS[9]} radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* CARTA 2: MONTHLY DATA */}
      <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} p-4 md:p-10 rounded-2xl md:rounded-[2.5rem] shadow-xl border border-t-4 ${isDarkMode ? 'border-t-indigo-600' : 'border-t-indigo-500'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-10">
           <div className="flex items-center gap-3">
              <div>
                <h3 className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-tighter text-sm md:text-lg flex items-center gap-2`}>
                   <Calendar className="text-indigo-600 w-4 h-4 md:w-6 md:h-6" /> Statistik Aliran Bulanan
                </h3>
                <p className={`text-[8px] font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest mt-1`}>Rujukan data prestasi bulan lepas</p>
              </div>
              {selectedMonth && (
                <button 
                  onClick={() => handleExportPDF(`Statistik Aliran Bulanan (${selectedMonth})`, monthlyRumusanData)}
                  className={`p-2 rounded-lg ${isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'} transition-all flex items-center gap-2 border ${isDarkMode ? 'border-slate-700' : 'border-slate-200'}`}
                  title="Save PDF"
                >
                  <Download size={14} />
                  <span className="text-[8px] font-black uppercase">PDF</span>
                </button>
              )}
           </div>
           
           <div className="relative group">
              <select 
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(e.target.value)}
                className={`appearance-none ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-100 text-slate-600'} rounded-xl px-4 py-3 pr-10 font-black text-[9px] uppercase tracking-widest outline-none focus:border-indigo-300 transition-all cursor-pointer shadow-inner`}
              >
                <option value="">-- PILIH BULAN --</option>
                {(() => {
                  const options = [];
                  const currentDate = new Date();
                  const startYear = 2026;
                  const startMonth = 0; 
                  
                  let y = currentDate.getFullYear();
                  let m = currentDate.getMonth();
                  
                  if (y < startYear) {
                    const val = `${y}-${String(m + 1).padStart(2, '0')}`;
                    const label = currentDate.toLocaleDateString('ms-MY', { month: 'long', year: 'numeric' }).toUpperCase();
                    return <option value={val}>{label}</option>;
                  }

                  while (y > startYear || (y === startYear && m >= startMonth)) {
                    const val = `${y}-${String(m + 1).padStart(2, '0')}`;
                    const d = new Date(y, m, 15); 
                    const label = d.toLocaleDateString('ms-MY', { month: 'long', year: 'numeric' }).toUpperCase();
                    options.push(<option key={val} value={val}>{label}</option>);
                    
                    m--;
                    if (m < 0) {
                      m = 11;
                      y--;
                    }
                  }
                  return options;
                })()}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-indigo-400">
                <Calendar size={14} />
              </div>
           </div>
        </div>
        
        <div className="h-[300px] md:h-[450px] flex items-center justify-center">
          {selectedMonth ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRumusanData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#1e293b' : '#f1f5f9'} />
                <XAxis dataKey="grade" axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 800, fill: isDarkMode ? '#64748b' : '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 8, fontWeight: 800, fill: isDarkMode ? '#475569' : '#cbd5e1'}} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 10 }} />
                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: '7px', fontWeight: '900', textTransform: 'uppercase', paddingBottom: '20px' }} />
                <Bar dataKey="Iqra 1" stackId="b" fill={COLORS[0]} />
                <Bar dataKey="Iqra 2" stackId="b" fill={COLORS[1]} />
                <Bar dataKey="Iqra 3" stackId="b" fill={COLORS[2]} />
                <Bar dataKey="Iqra 4" stackId="b" fill={COLORS[3]} />
                <Bar dataKey="Iqra 5" stackId="b" fill={COLORS[4]} />
                <Bar dataKey="Iqra 6" stackId="b" fill={COLORS[5]} />
                <Bar dataKey="Juz 1-10" stackId="b" fill={COLORS[6]} />
                <Bar dataKey="Juz 11-20" stackId="b" fill={COLORS[7]} />
                <Bar dataKey="Juz 21-30" stackId="b" fill={COLORS[8]} />
                <Bar dataKey="Khatam" stackId="b" fill={COLORS[9]} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center space-y-4 animate-pulse">
              <div className={`w-16 h-16 ${isDarkMode ? 'bg-indigo-500/10' : 'bg-indigo-50'} rounded-full flex items-center justify-center mx-auto`}>
                <Calendar className={isDarkMode ? 'text-indigo-400' : 'text-indigo-300'} size={32} />
              </div>
              <div>
                <p className={`text-[10px] font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-widest`}>Sila Pilih Bulan</p>
                <p className={`text-[8px] font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest mt-1`}>Pilih bulan di atas untuk melihat statistik aliran</p>
              </div>
            </div>
          )}
        </div>
        
        <div className={`mt-8 p-4 ${isDarkMode ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-indigo-50/50 border-indigo-100'} rounded-2xl border flex items-start gap-3`}>
           <Percent size={14} className="text-indigo-500 mt-0.5 shrink-0" />
           <p className={`text-[9px] font-bold ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'} uppercase tracking-wide leading-relaxed`}>
             Data di atas menunjukkan status bacaan murid pada <b>hari terakhir</b> bulan yang dipilih. Jika murid belum mempunyai rekod pada bulan tersebut, status terakhir sebelum tarikh tersebut akan digunakan.
           </p>
        </div>
      </div>

      {/* SEKSYEN MURID PERKASA AL-QURAN - HIDDEN */}
      <div className="hidden">
        <div className="hidden">
           <div>
              <h3 className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-tighter text-sm md:text-lg flex items-center gap-2`}>
                 <Trophy className="text-rose-600 w-4 h-4 md:w-6 md:h-6" /> Murid Perkasa Al-Quran (Tahun 6)
              </h3>
              <p className={`text-[8px] font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest mt-1`}>Senarai murid Tahun 6 yang masih di tahap Iqra 1-3</p>
           </div>
           
           <div className="flex items-center gap-4">
             <div className={`${isDarkMode ? 'bg-rose-500/10 border-rose-500/20' : 'bg-rose-50 border-rose-100'} px-4 py-2 rounded-xl border`}>
                <span className={`text-[10px] font-black ${isDarkMode ? 'text-rose-400' : 'text-rose-600'} uppercase tracking-widest`}>{perkasaData.allPerkasa.length} Murid</span>
             </div>
             <div className="relative">
                <select 
                  value={selectedPerkasaClass} 
                  onChange={(e) => setSelectedPerkasaClass(e.target.value)}
                  className={`appearance-none ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-100 text-slate-600'} rounded-xl px-4 py-3 pr-10 font-black text-[9px] uppercase tracking-widest outline-none focus:border-rose-300 transition-all cursor-pointer shadow-inner`}
                >
                  <option value="">-- PILIH KELAS --</option>
                  {perkasaData.availableClasses.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-rose-400">
                  <Layers size={14} />
                </div>
             </div>
           </div>
        </div>

        {selectedPerkasaClass ? (
          filteredPerkasa.length > 0 ? (
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full border-collapse">
                <thead>
                  <tr className={`${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'} border-b-2`}>
                    <th className={`px-4 py-4 text-left text-[9px] font-black ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest w-16`}>Bil</th>
                    <th className={`px-4 py-4 text-left text-[9px] font-black ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest`}>Nama Murid</th>
                    <th className={`px-4 py-4 text-left text-[9px] font-black ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest`}>Tahap Bacaan</th>
                    <th className={`px-4 py-4 text-left text-[9px] font-black ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest`}>Kelas</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-50'}`}>
                  {filteredPerkasa.map((s, idx) => (
                    <tr key={s.ID_MURID} className={`${isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50/50'} transition-colors`}>
                      <td className={`px-4 py-4 text-[10px] font-black ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>{idx + 1}</td>
                      <td className={`px-4 py-4 text-[10px] font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-tight`}>{s.NAMA_MURID}</td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-1 ${isDarkMode ? 'bg-rose-900/30 text-rose-400' : 'bg-rose-100 text-rose-600'} rounded-md text-[8px] font-black uppercase tracking-widest`}>
                          {s.readingType}
                        </span>
                      </td>
                      <td className={`px-4 py-4 text-[10px] font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-500'} uppercase tracking-widest`}>{s.KELAS}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-20 text-center">
              <div className={`w-16 h-16 ${isDarkMode ? 'bg-emerald-500/10' : 'bg-emerald-50'} rounded-full flex items-center justify-center mx-auto mb-4`}>
                <CheckCircle2 className="text-emerald-500" size={32} />
              </div>
              <p className={`text-[10px] font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-widest`}>Tiada Murid Perkasa</p>
              <p className={`text-[8px] font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest mt-1`}>Semua murid Tahun 6 di kelas ini telah melepasi Iqra 3</p>
            </div>
          )
        ) : (
          <div className="py-20 text-center space-y-4 animate-pulse">
            <div className={`w-16 h-16 ${isDarkMode ? 'bg-rose-500/10' : 'bg-rose-50'} rounded-full flex items-center justify-center mx-auto`}>
              <Layers className={isDarkMode ? 'text-rose-400' : 'text-rose-300'} size={32} />
            </div>
            <div>
              <p className={`text-[10px] font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} uppercase tracking-widest`}>Sila Pilih Kelas</p>
              <p className={`text-[8px] font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest mt-1`}>Pilih kelas untuk melihat senarai Murid Perkasa</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
