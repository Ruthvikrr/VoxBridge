import React, { useState, useCallback } from 'react';
import axios from 'axios';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, CheckCircle, Loader2, Key, Download } from 'lucide-react';

const API_URL = 'http://localhost:3001/api/process';

function App() {
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState(localStorage.getItem('vox_password') || '');
  const [targetLang, setTargetLang] = useState('');
  const [status, setStatus] = useState('idle'); // idle, processing, success, error
  const [progressText, setProgressText] = useState('');
  const [result, setResult] = useState(null);
  const [dirHandle, setDirHandle] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setStatus('idle');
      setResult(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.ogg', '.flac'],
      'video/*': ['.mp4', '.mov', '.avi']
    },
    maxFiles: 1
  });

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    localStorage.setItem('vox_password', e.target.value);
  };

  const selectDirectory = async () => {
    if ('showDirectoryPicker' in window) {
      try {
        const handle = await window.showDirectoryPicker();
        setDirHandle(handle);
      } catch (err) {
        console.error('Directory selection cancelled or failed', err);
      }
    } else {
      alert('Your browser does not support selecting a directory. Files will be downloaded normally.');
    }
  };

  const saveToDirectory = async (filename, content) => {
    if (dirHandle) {
      try {
        // Request write permission if not already granted
        const options = { mode: 'readwrite' };
        if ((await dirHandle.queryPermission(options)) !== 'granted') {
          if ((await dirHandle.requestPermission(options)) !== 'granted') {
            throw new Error('Permission not granted');
          }
        }
        const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(content);
        await writable.close();
        return true;
      } catch (err) {
        console.error('Failed to save to directory, falling back to download', err);
      }
    }
    
    // Fallback normal download
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleProcess = async () => {
    if (!file) return;
    if (!password) {
      alert('Please enter the API password.');
      return;
    }

    setStatus('processing');
    setProgressText('Uploading and processing... This can take several minutes based on file size.');
    
    const formData = new FormData();
    formData.append('audio', file);
    if (targetLang) {
      formData.append('targetLang', targetLang);
    }

    try {
      const response = await axios.post(API_URL, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'x-api-key': password,
        },
      });

      const data = response.data;
      setResult(data);
      setStatus('success');
      
      const basename = file.name.replace(/\.[^/.]+$/, "");
      
      // Auto-save outputs
      if (data.correctedText) {
         await saveToDirectory(`${basename}_transcribed.txt`, data.correctedText);
      }
      if (data.translatedText) {
         await saveToDirectory(`${basename}_translated.txt`, data.translatedText);
      }
      
    } catch (err) {
      console.error(err);
      setStatus('error');
      setProgressText(err.response?.data?.error || err.message || 'An error occurred');
    }
  };

  return (
    <div className="min-h-screen bg-background text-text selection:bg-primary/30 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center">
          <h1 className="text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">
            VoxBridge AI
          </h1>
          <p className="mt-4 text-lg text-gray-400">
            High-accuracy, noise-resistant transcription & translation.
          </p>
        </div>

        <div className="glass rounded-2xl p-8 shadow-2xl shadow-primary/10">
          
          {/* Auth & Settings */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Key className="h-5 w-5 text-gray-500" />
              </div>
              <input
                type="password"
                value={password}
                onChange={handlePasswordChange}
                placeholder="Access Password"
                className="pl-10 block w-full bg-secondary/50 border border-gray-700 rounded-xl py-3 focus:ring-primary focus:border-primary sm:text-sm text-gray-200"
              />
            </div>
            <div className="flex-1 relative">
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="block w-full appearance-none bg-secondary/50 border border-gray-700 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-primary focus:border-primary sm:text-sm text-gray-200 cursor-pointer transition-all disabled:opacity-50"
              >
                <option value="">Original Language (No translation)</option>
                <option value="English">English</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="German">German</option>
                <option value="Italian">Italian</option>
                <option value="Hindi">Hindi</option>
                <option value="Telugu">Telugu</option>
                <option value="Tamil">Tamil</option>
                <option value="Kannada">Kannada</option>
                <option value="Malayalam">Malayalam</option>
                <option value="Japanese">Japanese</option>
                <option value="Korean">Korean</option>
                <option value="Chinese (Mandarin)">Chinese (Mandarin)</option>
                <option value="Arabic">Arabic</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-400">
                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
              </div>
            </div>
          </div>

          {/* Directory Picker */}
          <div className="mb-8 flex items-center justify-between bg-secondary/30 p-4 rounded-xl border border-gray-800">
            <div className="text-sm">
              <span className="font-semibold text-gray-300">Auto-Save Destination:</span>
              <p className="text-gray-500 text-xs mt-1">
                {dirHandle ? dirHandle.name : 'Browser default Downloads'}
              </p>
            </div>
            <button 
              onClick={selectDirectory}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Choose Folder
            </button>
          </div>

          {/* Dropzone */}
          {status !== 'processing' && (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200 ease-in-out ${
                isDragActive ? 'border-primary bg-primary/5' : 'border-gray-700 hover:border-gray-500 hover:bg-secondary/30'
              }`}
            >
              <input {...getInputProps()} />
              <UploadCloud className={`mx-auto h-16 w-16 mb-4 ${isDragActive ? 'text-primary' : 'text-gray-500'}`} />
              <p className="text-lg font-medium text-gray-300">
                {file ? file.name : 'Drag & drop an audio/video file here'}
              </p>
              <p className="text-sm text-gray-500 mt-2">or click to select a file (up to 100MB)</p>
            </div>
          )}

          {/* Process Button */}
          {file && status !== 'processing' && (
            <div className="mt-8 text-center">
               <button
                  onClick={handleProcess}
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-primary to-blue-500 hover:from-blue-400 hover:to-primary text-white font-bold rounded-xl shadow-lg hover:shadow-primary/25 transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
               >
                 Transcribe & Process
               </button>
            </div>
          )}

          {/* Status Processing */}
          {status === 'processing' && (
             <div className="py-12 text-center animate-pulse">
                <Loader2 className="mx-auto h-16 w-16 text-primary animate-spin mb-4" />
                <p className="text-xl font-medium text-gray-200">{progressText}</p>
                <div className="mt-6 w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                   <div className="bg-primary h-2 rounded-full animate-[progress_2s_ease-in-out_infinite]" style={{ width: '50%' }}></div>
                </div>
             </div>
          )}

          {/* Status Error */}
          {status === 'error' && (
             <div className="mt-8 p-4 bg-red-900/30 border border-red-500/50 rounded-xl text-center">
               <p className="text-red-400 font-medium">Error: {progressText}</p>
               <button onClick={() => setStatus('idle')} className="mt-4 text-sm text-red-300 underline hover:text-red-200">Try again</button>
             </div>
          )}

          {/* Results */}
          {status === 'success' && result && (
             <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-3 text-green-400 justify-center">
                  <CheckCircle className="w-8 h-8" />
                  <h3 className="text-2xl font-bold">Processing Complete!</h3>
                </div>
                <p className="text-center text-gray-400">Results have been saved to your selected directory.</p>
                
                <div className="bg-secondary/40 border border-gray-700 rounded-xl p-6">
                  <h4 className="font-semibold text-primary mb-2">Final Transcription Preview:</h4>
                  <p className="text-gray-300 text-sm leading-relaxed max-h-48 overflow-y-auto">
                    {result.correctedText}
                  </p>
                </div>

                {result.translatedText && (
                  <div className="bg-secondary/40 border border-gray-700 rounded-xl p-6">
                    <h4 className="font-semibold text-blue-400 mb-2">Translation Preview:</h4>
                    <p className="text-gray-300 text-sm leading-relaxed max-h-48 overflow-y-auto">
                      {result.translatedText}
                    </p>
                  </div>
                )}
             </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default App;
