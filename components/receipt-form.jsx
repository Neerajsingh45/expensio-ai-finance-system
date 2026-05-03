'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileImage, X, AlertCircle, CheckCircle } from 'lucide-react';

export function ReceiptForm({ onUpload, loading = false, progress = 0, error = null, success = false }) {
  const [file, setFile] = useState(null);
  const [localError, setLocalError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    validateAndSetFile(selectedFile);
  };

  const validateAndSetFile = (selectedFile) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!validTypes.includes(selectedFile.type)) {
      setLocalError('Invalid file type. Please use JPG, PNG, or PDF.');
      setFile(null);
      return;
    }

    if (selectedFile.size > maxSize) {
      setLocalError('File size exceeds 10MB limit.');
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setLocalError('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const handleSubmit = () => {
    if (file && !loading) {
      onUpload(file);
    }
  };

  const handleClear = () => {
    setFile(null);
    setLocalError('');
  };

  return (
    <div className="space-y-6">
      {/* Drop Zone */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer ${
          dragActive
            ? 'border-blue-400 bg-blue-500/10 scale-105'
            : file
              ? 'border-teal-500 bg-teal-500/10'
              : 'border-gray-600 hover:border-gray-500 hover:bg-gray-900/50'
        }`}
      >
        <input
          type="file"
          id="file-input"
          className="hidden"
          accept="image/jpeg,image/png,image/jpg,application/pdf"
          onChange={handleFileChange}
          disabled={loading}
        />

        <label htmlFor="file-input" className="cursor-pointer block">
          <AnimatePresence mode="wait">
            {!file ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Upload className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                </motion.div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  {dragActive ? 'Drop your receipt here' : 'Drop receipt here'}
                </h3>
                <p className="text-gray-400">
                  {dragActive
                    ? 'Release to upload'
                    : 'or click to select from your computer'}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Supports JPG, PNG, PDF (max 10MB)
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="file"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <FileImage className="h-16 w-16 text-teal-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white truncate px-4">
                  {file.name}
                </h3>
                <p className="text-gray-400 mt-2">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </label>
      </motion.div>

      {/* Error Message */}
      <AnimatePresence>
        {(localError || error) && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            className="p-4 bg-red-500/20 border border-red-500 rounded-lg flex items-start gap-3"
          >
            <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-red-400">{localError || error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Message */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            className="p-4 bg-green-500/20 border border-green-500 rounded-lg flex items-start gap-3"
          >
            <CheckCircle className="h-5 w-5 text-green-400 mt-0.5 flex-shrink-0" />
            <p className="text-green-400">Receipt uploaded successfully! Redirecting...</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Bar */}
      <AnimatePresence>
        {loading && progress > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex justify-between text-sm text-gray-400 mb-2">
              <span>Uploading and processing...</span>
              <span className="font-semibold">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-gray-500 mt-2">
              {progress < 30
                ? 'Preparing upload...'
                : progress < 60
                  ? 'Uploading file...'
                  : progress < 80
                    ? 'Saving receipt...'
                    : 'Finalizing...'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Buttons */}
      <div className="flex gap-4">
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex-1"
        >
          <Button
            onClick={handleSubmit}
            disabled={!file || loading}
            size="lg"
            className="w-full bg-gradient-to-r from-blue-500 to-teal-500 hover:opacity-90 disabled:opacity-50"
          >
            {loading ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                >
                  <Upload className="h-5 w-5 mr-2" />
                </motion.div>
                Processing...
              </>
            ) : (
              <>
                <Upload className="h-5 w-5 mr-2" />
                Upload & Extract
              </>
            )}
          </Button>
        </motion.div>

        {file && !loading && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
          >
            <Button
              onClick={handleClear}
              variant="outline"
              size="lg"
            >
              <X className="h-5 w-5" />
            </Button>
          </motion.div>
        )}
      </div>

      {/* File Requirements */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg"
      >
        <p className="text-sm text-green-400">
          <span className="text-blue-400 font-semibold">💡 Tip:</span> For best results,
          upload clear, well-lit photos of your receipts. Both digital and physical receipts work!
        </p>
      </motion.div>
    </div>
  );
}
