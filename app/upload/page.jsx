'use client';

import { useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileImage, X, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function UploadPage() {
  const { user } = useUser();
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const generateUploadUrl = useMutation(api.receipts.generateUploadUrl);
  const createReceipt = useMutation(api.receipts.createReceipt);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    const maxSize = 10 * 1024 * 1024;

    if (!validTypes.includes(selectedFile.type)) {
      setError('Invalid file type. Use JPG, PNG, or PDF');
      return;
    }

    if (selectedFile.size > maxSize) {
      setError('File too large (max 10MB)');
      return;
    }

    setFile(selectedFile);
    setError('');
  };

  const handleUpload = async () => {
    if (!file || !user) return;

    try {
      setUploading(true);
      setProgress(10);

      // Step 1: Get upload URL
      const uploadUrl = await generateUploadUrl();
      setProgress(30);

      // Step 2: Upload file to Convex storage
      const response = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file,
      });

      if (!response.ok) throw new Error('Upload failed');
      const { storageId } = await response.json();
      setProgress(60);

      // Step 3: Create receipt record
      const receiptId = await createReceipt({
        storageId,
        userId: user.id,
      });
      setProgress(100);

      // Step 4: Redirect to receipt detail page (processing happens there automatically!)
      setTimeout(() => {
        router.push(`/receipts/${receiptId}`);
      }, 500);

    } catch (err) {
      console.error('Upload error:', err);
      setError(err.message || 'Upload failed');
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">Upload Receipt</h1>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-8"
        >
          {/* Drop Zone */}
          <div
            className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
              file ? 'border-teal-500 bg-teal-500/10' : 'border-gray-600 hover:border-gray-500'
            }`}
          >
            <input
              type="file"
              id="file-upload"
              className="hidden"
              accept="image/jpeg,image/png,image/jpg,application/pdf"
              onChange={handleFileChange}
              disabled={uploading}
            />
            
            {!file ? (
              <label htmlFor="file-upload" className="cursor-pointer block">
                <Upload className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Drop receipt here</h3>
                <p className="text-gray-400">or click to browse</p>
              </label>
            ) : (
              <div>
                <FileImage className="h-16 w-16 text-teal-400 mx-auto mb-4" />
                <h3 className="text-white font-semibold mb-2">{file.name}</h3>
                <p className="text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 bg-red-500/20 border border-red-500 rounded-lg flex gap-3"
            >
              <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-red-400">{error}</p>
            </motion.div>
          )}

          {/* Progress Bar */}
          {uploading && progress > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-6"
            >
              <div className="flex justify-between text-sm text-gray-400 mb-2">
                <span>Uploading...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </motion.div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex gap-4">
            <Button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="flex-1 bg-gradient-to-r from-blue-500 to-teal-500 hover:opacity-90 disabled:opacity-50"
              size="lg"
            >
              {uploading ? 'Uploading...' : 'Upload & Process'}
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push('/')}
              disabled={uploading}
              size="lg"
            >
              Cancel
            </Button>
          </div>

          <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded text-sm text-gray-300">
            Receipt will be processed automatically after upload
          </div>
        </motion.div>
      </div>
    </div>
  );
}
