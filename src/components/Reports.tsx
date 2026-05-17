import { useState } from 'react';
import { FileText, Printer, Search, Download, CheckCircle2, AlertTriangle, Calendar } from 'lucide-react';
import { Student, ReadingRecord } from '../types';
import { cn, formatDate } from '../lib/utils';
import { motion } from 'motion/react';

interface ReportsProps {
  students: Student[];
  records: ReadingRecord[];
}

export default function Reports({ students, records }: ReportsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('Semua');

  const classes = ['Semua', ...Array.from(new Set(students.map(s => s.class)))];

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = selectedClass === 'Semua' || s.class === selectedClass;
    return matchesSearch && matchesClass;
  });

  const generatePDF = (student: Student) => {
    const studentRecords = records.filter(r => r.studentId === student.id).sort((a, b) => b.timestamp - a.timestamp);
    const lastRecord = studentRecords[0];

    // Simple implementation using print view for now (in a real app we'd use html2pdf.js)
    const content = `
      <div id="report-content" style="padding: 40px; font-family: sans-serif; color: #1a1a1a;">
        <div style="display: flex; justify-between; align-items: start; border-bottom: 2px solid #10b981; padding-bottom: 20px;">
          <div>
            <h1 style="margin: 0; font-size: 32px; font-weight: 800;">SLIP PRESTASI SERQI</h1>
            <p style="margin: 5px 0; color: #666; font-weight: 600;">Sistem E-Rekod Quran Iqra</p>
          </div>
          <div style="text-align: right;">
            <p style="margin: 0; font-weight: 700;">TARIKH: ${formatDate(new Date())}</p>
            <p style="margin: 0; color: #10b981; font-weight: 800;">STATUS: ${student.isKhatam ? 'KHATAM' : 'DALAM PROSES'}</p>
          </div>
        </div>

        <div style="margin: 30px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; background: #f9fafb; padding: 25px; border-radius: 20px;">
          <div>
            <p style="margin: 0; font-size: 12px; font-weight: 800; color: #9ca3af; text-transform: uppercase;">Nama Murid</p>
            <p style="margin: 5px 0; font-size: 18px; font-weight: 700;">${student.name}</p>
          </div>
          <div>
            <p style="margin: 0; font-size: 12px; font-weight: 800; color: #9ca3af; text-transform: uppercase;">Kelas</p>
            <p style="margin: 5px 0; font-size: 18px; font-weight: 700;">${student.class}</p>
          </div>
        </div>

        <h2 style="font-size: 18px; font-weight: 800; border-left: 5px solid #10b981; padding-left: 15px;">RINGKASAN BACAAN</h2>
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
           <thead>
             <tr style="background: #10b981; color: white;">
               <th style="padding: 12px; text-align: left;">TARIKH</th>
               <th style="padding: 12px; text-align: left;">ALIRAN</th>
               <th style="padding: 12px; text-align: left;">TAHAP / JUZUK</th>
               <th style="padding: 12px; text-align: left;">MUKA SURAT</th>
             </tr>
           </thead>
           <tbody>
             ${studentRecords.slice(0, 10).map(r => `
               <tr style="border-bottom: 1px solid #e5e7eb;">
                 <td style="padding: 12px;">${new Date(r.timestamp).toLocaleDateString('ms-MY')}</td>
                 <td style="padding: 12px; font-weight: 600;">${r.type}</td>
                 <td style="padding: 12px; font-weight: 600;">${r.level}</td>
                 <td style="padding: 12px;">${r.page}</td>
               </tr>
             `).join('')}
           </tbody>
        </table>

        <div style="margin-top: 50px; text-align: center; border-top: 1px dashed #ccc; padding-top: 20px; color: #999; font-size: 12px;">
          Slip ini dijana secara automatik oleh Sistem SERQI. Tiada tandatangan diperlukan.
          <br/>ID Pengetua/Guru: T1 | ID Pengesahan: ${Math.random().toString(36).substring(7).toUpperCase()}
        </div>
      </div>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`<html><head><title>Slip Prestasi - ${student.name}</title></head><body>${content}</body></html>`);
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <div className="space-y-8">
      <div className="bento-card">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-10">
          <div>
            <h3 className="text-3xl font-black mb-2">Penjanaan Laporan</h3>
            <p className="text-gray-400 font-medium">Muat turun slip prestasi murid atau data kelas secara pukal.</p>
          </div>
          <button className="flex items-center gap-3 px-8 py-5 bg-emerald-500 rounded-[2rem] text-white font-black shadow-xl shadow-emerald-500/30 hover:scale-105 transition-transform active:scale-95">
            <Printer className="w-6 h-6" />
            Cetak Pukal ({filteredStudents.length})
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Cari murid..." 
              className="w-full bg-gray-100 dark:bg-gray-900 pl-14 pr-6 py-5 rounded-3xl outline-none focus:ring-4 focus:ring-emerald-500/20 transition-all font-bold"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select 
            className="bg-gray-100 dark:bg-gray-900 py-5 px-8 rounded-3xl outline-none focus:ring-4 focus:ring-emerald-500/20 font-bold appearance-none cursor-pointer"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
          >
            {classes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStudents.map(s => {
            const lastRec = records.filter(r => r.studentId === s.id).sort((a, b) => b.timestamp - a.timestamp)[0];
            return (
              <motion.div 
                key={s.id}
                whileHover={{ y: -5 }}
                className="p-6 glass-panel rounded-[2.5rem] flex flex-col gap-5 border border-gray-100 dark:border-white/10"
              >
                <div className="flex items-center justify-between">
                  <div className={cn(
                    "px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest",
                    s.isKhatam ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600"
                  )}>
                    {s.isKhatam ? 'Khatam' : 'Aktif'}
                  </div>
                  <div className="text-xs font-black text-gray-400">{s.class}</div>
                </div>
                
                <div>
                  <h4 className="font-black text-lg leading-tight uppercase mb-1">{s.name}</h4>
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                    <Calendar className="w-3 h-3" />
                    Kemaskini: {lastRec ? new Date(lastRec.timestamp).toLocaleDateString() : 'Tiada rekod'}
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between pt-4 border-t border-gray-100 dark:border-white/5">
                  <div className="text-xs font-bold">
                    <p className="text-gray-400 uppercase tracking-widest leading-none mb-1">Tahap</p>
                    <p className="text-emerald-500 dark:text-emerald-400 font-black">{lastRec?.level || 'Mula'}</p>
                  </div>
                  <button 
                    onClick={() => generatePDF(s)}
                    className="p-4 bg-gray-100 dark:bg-white/5 hover:bg-emerald-500 hover:text-white rounded-2xl transition-all"
                    title="Cetak Slip"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
