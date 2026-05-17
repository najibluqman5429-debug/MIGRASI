import { useState, useMemo } from 'react';
import { Search, User, BookOpen, ChevronRight, CheckCircle2, History, Trophy } from 'lucide-react';
import { Student, ReadingRecord, ReadingType } from '../types';
import { cn, calculateJuz } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface InputFormProps {
  students: Student[];
  onAddRecord: (record: ReadingRecord) => void;
}

export default function InputForm({ students, onAddRecord }: InputFormProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [readingType, setReadingType] = useState<ReadingType>('IQRA');
  const [level, setLevel] = useState('Iqra 1');
  const [page, setPage] = useState<number>(1);
  const [note, setNote] = useState('');

  const filteredStudents = useMemo(() => {
    return students.filter(s => 
      !s.isArchived && 
      (s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.class.toLowerCase().includes(searchTerm.toLowerCase()))
    ).slice(0, 10);
  }, [students, searchTerm]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    const newRecord: ReadingRecord = {
      studentId: selectedStudent.id,
      timestamp: Date.now(),
      type: readingType,
      level: readingType === 'QURAN' ? `Juz ${calculateJuz(page)}` : level,
      page,
      note,
      teacherId: 'T1' // Mock teacher
    };

    onAddRecord(newRecord);
    
    // Reset form but keep same student for potential double data entry?
    // Usually teachers move to next student, so let's reset student
    setSelectedStudent(null);
    setSearchTerm('');
    setNote('');
  };

  const iqraLevels = ['Iqra 1', 'Iqra 2', 'Iqra 3', 'Iqra 4', 'Iqra 5', 'Iqra 6'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
      {/* Student Selection */}
      <div className="space-y-6">
        <div className="bento-card">
          <h3 className="text-2xl font-black mb-6">Cari Murid</h3>
          <div className="relative">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Masukkan nama atau kelas..."
              className="w-full bg-gray-100 dark:bg-gray-900 pl-14 pr-6 py-5 rounded-3xl outline-none focus:ring-4 focus:ring-emerald-500/20 transition-all font-bold"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="mt-8 space-y-3">
            {filteredStudents.map(s => (
              <button
                key={s.id}
                onClick={() => setSelectedStudent(s)}
                className={cn(
                  "w-full flex items-center justify-between p-5 rounded-3xl transition-all border-2",
                  selectedStudent?.id === s.id 
                    ? "bg-emerald-50 border-emerald-500 dark:bg-emerald-950/30" 
                    : "border-transparent hover:bg-gray-50 dark:hover:bg-white/5"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gray-200 dark:bg-gray-800 flex items-center justify-center">
                    <User className="w-6 h-6 text-gray-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-bold">{s.name}</p>
                    <p className="text-xs font-semibold text-gray-500">{s.class}</p>
                  </div>
                </div>
                {selectedStudent?.id === s.id && <CheckCircle2 className="text-emerald-500 w-6 h-6" />}
              </button>
            ))}
            {searchTerm && filteredStudents.length === 0 && (
              <p className="text-center py-6 text-gray-400 italic font-medium">Tiada murid ditemui.</p>
            )}
          </div>
        </div>
      </div>

      {/* Record Form */}
      <AnimatePresence mode="wait">
        {selectedStudent ? (
          <motion.form 
            key="form"
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -20, opacity: 0 }}
            onSubmit={handleSubmit}
            className="bento-card flex flex-col gap-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-black">Rekod Baru</h3>
              <div className="px-4 py-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-2xl text-emerald-700 dark:text-emerald-400 text-xs font-black uppercase">
                {selectedStudent.name}
              </div>
            </div>

            {/* Reading Type Toggle */}
            <div className="bg-gray-100 dark:bg-gray-900 p-2 rounded-3xl flex gap-2">
              <button 
                type="button"
                onClick={() => setReadingType('IQRA')}
                className={cn(
                  "flex-1 py-4 rounded-2xl font-black text-sm transition-all",
                  readingType === 'IQRA' ? "bg-white dark:bg-gray-800 shadow-sm" : "opacity-40"
                )}
              >
                IQRA
              </button>
              <button 
                type="button"
                onClick={() => setReadingType('QURAN')}
                className={cn(
                  "flex-1 py-4 rounded-2xl font-black text-sm transition-all",
                  readingType === 'QURAN' ? "bg-white dark:bg-gray-800 shadow-sm" : "opacity-40"
                )}
              >
                AL-QURAN
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              {readingType === 'IQRA' ? (
                <div className="col-span-2 space-y-4">
                  <label className="text-xs font-black uppercase tracking-widest text-gray-400">Tahap Iqra</label>
                  <div className="grid grid-cols-3 gap-3">
                    {iqraLevels.map(lvl => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevel(lvl)}
                        className={cn(
                          "py-4 rounded-2xl font-bold text-sm border-2 transition-all",
                          level === lvl ? "bg-emerald-500 text-white border-emerald-500" : "bg-gray-100 dark:bg-gray-900 border-transparent"
                        )}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="col-span-2 p-6 bg-amber-50 dark:bg-amber-900/10 rounded-3xl flex items-center justify-between border border-amber-200 dark:border-amber-900/30">
                  <div className="flex items-center gap-4">
                    <Trophy className="text-amber-500 w-8 h-8" />
                    <div>
                      <p className="font-black text-amber-800 dark:text-amber-400">Al-Quran</p>
                      <p className="text-xs font-bold text-amber-600">Juzuk akan dikira automatik</p>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 px-6 py-4 rounded-2xl font-black text-2xl text-amber-600">
                    Juz {calculateJuz(page)}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <label className="text-xs font-black uppercase tracking-widest text-gray-400">Muka Surat</label>
                <input 
                  type="number" 
                  min="1" 
                  max="604"
                  value={page}
                  onChange={(e) => setPage(parseInt(e.target.value) || 1)}
                  className="w-full bg-gray-100 dark:bg-gray-900 p-5 rounded-3xl font-black text-xl outline-none focus:ring-4 focus:ring-emerald-500/20"
                />
              </div>

              <div className="space-y-4">
                <label className="text-xs font-black uppercase tracking-widest text-gray-400">Status</label>
                 <div className="h-[68px] flex items-center justify-center bg-gray-100 dark:bg-gray-900 rounded-3xl font-bold text-sm gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    Boleh Terus
                 </div>
              </div>
            </div>

            <div className="space-y-4">
               <label className="text-xs font-black uppercase tracking-widest text-gray-400">Nota Tambahan</label>
               <textarea 
                placeholder="cth: Perlu fokus pada hukum tajwid Idgham..."
                className="w-full bg-gray-100 dark:bg-gray-900 p-6 rounded-3xl font-medium outline-none focus:ring-4 focus:ring-emerald-500/20 resize-none h-32"
                value={note}
                onChange={(e) => setNote(e.target.value)}
               />
            </div>

            <button 
              type="submit"
              className="mt-auto w-full py-6 rounded-3xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-lg shadow-xl shadow-emerald-500/30 transition-all active:scale-95"
            >
              Simpan Rekod
            </button>
          </motion.form>
        ) : (
          <motion.div 
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bento-card flex flex-col items-center justify-center text-center gap-6"
          >
            <div className="w-24 h-24 bg-gray-100 dark:bg-gray-900 rounded-[2rem] flex items-center justify-center">
              <User className="w-12 h-12 text-gray-300" />
            </div>
            <div>
              <h3 className="text-2xl font-black mb-2">Pilih Murid</h3>
              <p className="text-gray-400 max-w-xs font-medium">Sila pilih murid dari senarai di sebelah untuk mula merekod bacaan.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
