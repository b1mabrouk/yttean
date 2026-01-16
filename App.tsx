
import React, { useState, useCallback } from 'react';
import { GeminiService } from './services/geminiService';
import { ProcessingStep, ProcessingState } from './types';

// Components
const Header: React.FC = () => (
  <header className="mb-8 text-center">
    <h1 className="text-4xl font-bold text-gray-900 mb-2">ترجمة ذكية <span className="text-blue-600">Translate-AI</span></h1>
    <p className="text-gray-600 text-lg">استخرج، فرّغ، وترجم محتوى الفيديو إلى العربية الفصحى بضغطة واحدة</p>
  </header>
);

const Footer: React.FC = () => (
  <footer className="mt-12 text-center text-gray-500 text-sm pb-8">
    <p>© {new Date().getFullYear()} نظام معالجة الصوت المتقدم. جميع الحقوق محفوظة.</p>
  </footer>
);

const App: React.FC = () => {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<ProcessingState>({
    step: ProcessingStep.IDLE,
    progress: 0,
    message: 'جاهز للبدء'
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setYoutubeUrl('');
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const startProcessing = async () => {
    if (!file && !youtubeUrl) {
      alert('يرجى اختيار ملف أو إدخال رابط يوتيوب');
      return;
    }

    setStatus({ step: ProcessingStep.EXTRACTING, progress: 20, message: 'جاري تحليل المحتوى...' });

    try {
      const gemini = new GeminiService();
      let base64Data = '';
      let mimeType = '';

      if (file) {
        base64Data = await fileToBase64(file);
        mimeType = file.type;
      } else if (youtubeUrl) {
        setStatus({ step: ProcessingStep.EXTRACTING, progress: 30, message: 'جاري تحميل الصوت من يوتيوب...' });
        
        try {
          const response = await fetch('http://localhost:5000/api/process-youtube', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url: youtubeUrl }),
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to process YouTube video');
          }

          const data = await response.json();
          base64Data = data.audioBase64;
          mimeType = data.mimeType;

        } catch (error: any) {
           console.error('SERVER ERROR:', error);
           // Show the actual error message from the server if it exists
           throw new Error(error.message || 'فشل في الاتصال بالخادم المحلي. تأكد من تشغيل "python server.py"');
        }
      }

      setStatus({ step: ProcessingStep.TRANSCRIBING, progress: 50, message: 'جاري التفريغ والترجمة بواسطة الذكاء الاصطناعي...' });

      const result = await gemini.processMedia(base64Data, mimeType);

      setStatus({
        step: ProcessingStep.COMPLETED,
        progress: 100,
        message: 'تمت العملية بنجاح!',
        originalResult: result.original,
        translatedResult: result.translated
      });

    } catch (error: any) {
      setStatus({
        step: ProcessingStep.ERROR,
        progress: 0,
        message: 'حدث خطأ أثناء المعالجة: ' + error.message,
        error: error.message
      });
    }
  };

  const downloadSrt = (content: string, filename: string) => {
    if (!content) return;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4 bg-slate-50">
      <div className="w-full max-w-3xl">
        <Header />

        <main className="glass p-8 rounded-3xl shadow-xl space-y-6 transition-all duration-300">
          {/* YouTube Input Area */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-gray-700">رابط فيديو يوتيوب</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={youtubeUrl}
                onChange={(e) => {
                  setYoutubeUrl(e.target.value);
                  setFile(null);
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                className="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-left dir-ltr"
              />
              <button 
                onClick={startProcessing}
                disabled={status.step !== ProcessingStep.IDLE && status.step !== ProcessingStep.COMPLETED && status.step !== ProcessingStep.ERROR}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50"
              >
                معالجة
              </button>
            </div>
          </div>

          <div className="relative flex py-5 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink mx-4 text-gray-400 text-sm">أو</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          {/* File Upload Area */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-gray-700">رفع ملف (فيديو أو صوت)</label>
            <div className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${file ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}`}>
              <input
                type="file"
                accept="video/*,audio/*"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                {file ? (
                  <div className="space-y-2">
                    <p className="text-blue-600 font-medium">{file.name}</p>
                    <p className="text-xs text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                      <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <p className="text-gray-600 font-medium">اضغط هنا لرفع ملف</p>
                    <p className="text-xs text-gray-400">يدعم MP4, MP3, WAV, MKV وأكثر</p>
                  </div>
                )}
              </label>
            </div>
          </div>

          {/* Status and Progress */}
          {status.step !== ProcessingStep.IDLE && (
            <div className="mt-8 space-y-4 animate-fade-in">
              <div className="flex justify-between items-center text-sm mb-1">
                <span className={`font-semibold ${status.step === ProcessingStep.ERROR ? 'text-red-500' : 'text-blue-600'}`}>
                  {status.message}
                </span>
                <span className="text-gray-500">{status.progress}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 ${status.step === ProcessingStep.ERROR ? 'bg-red-500' : 'bg-blue-600'}`}
                  style={{ width: `${status.progress}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Results Area */}
          {(status.originalResult || status.translatedResult) && (
            <div className="mt-8 space-y-6 animate-slide-up">
              {/* Original Transcription */}
              {status.originalResult && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-bold text-gray-800">النص الأصلي (Original)</h3>
                    <button 
                      onClick={() => downloadSrt(status.originalResult!, 'original.srt')}
                      className="flex items-center gap-2 text-sm bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      تحميل SRT
                    </button>
                  </div>
                  <div className="bg-gray-900 rounded-xl p-4 h-48 overflow-y-auto font-mono text-sm text-gray-300 dir-ltr text-left">
                    <pre>{status.originalResult}</pre>
                  </div>
                </div>
              )}
              
              {/* Arabic Translation */}
              {status.translatedResult && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-bold text-gray-800">الترجمة العربية (Arabic)</h3>
                    <button 
                      onClick={() => downloadSrt(status.translatedResult!, 'arabic.srt')}
                      className="flex items-center gap-2 text-sm bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      تحميل SRT
                    </button>
                  </div>
                  <div className="bg-gray-900 rounded-xl p-4 h-48 overflow-y-auto font-mono text-sm text-gray-300 dir-ltr text-left">
                    <pre>{status.translatedResult}</pre>
                  </div>
                </div>
              )}
            </div>
          )}

          {status.step === ProcessingStep.IDLE || status.step === ProcessingStep.COMPLETED || status.step === ProcessingStep.ERROR ? (
            file && (
              <button 
                onClick={startProcessing}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-blue-200 transition-all transform hover:-translate-y-1"
              >
                ابدأ المعالجة الآن
              </button>
            )
          ) : null}
        </main>

        <Footer />
      </div>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fade-in 0.5s ease-out; }
        .animate-slide-up { animation: slide-up 0.5s ease-out; }
        .dir-ltr { direction: ltr; }
      `}</style>
    </div>
  );
};

export default App;
