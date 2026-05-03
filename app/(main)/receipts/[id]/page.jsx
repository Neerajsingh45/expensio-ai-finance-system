'use client';

import { use, useEffect, useState } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { useRouter } from 'next/navigation';
import { api } from '@/convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Loader2,
  AlertCircle,
  CheckCircle,
  FileText,
  MapPin,
  Phone,
  Calendar,
  DollarSign,
  Eye,
  Download,
  Sparkles,
  Trash2,
  ChevronLeft,
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { processReceiptAction } from '@/app/actions/processReceipt';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function ReceiptDetailPage({ params }) {
  const router = useRouter();
  const { id } = use(params);
  const receipt = useQuery(api.receipts.getReceiptById, { receiptId: id });
  const updateReceipt = useMutation(api.receipts.updateReceipt);
  const deleteReceiptMutation = useMutation(api.receipts.deleteReceipt);
  
  const [processing, setProcessing] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const [fileType, setFileType] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Auto-process receipt when loaded
  useEffect(() => {
    if (receipt && receipt.processingStatus === 'pending' && !processing) {
      handleAutoProcess();
    }
  }, [receipt, processing]);

  // Detect file type
  useEffect(() => {
    if (receipt?.storageId) {
      fetch(`/api/storage/${receipt.storageId}`, { method: 'HEAD' })
        .then(res => {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('pdf')) {
            setFileType('pdf');
          } else if (contentType.includes('image')) {
            setFileType('image');
          } else {
            setFileType('image');
          }
        })
        .catch(err => {
          console.error('File type detection failed:', err);
          setFileType('image');
        });
    }
  }, [receipt?.storageId]);

  // Close modal on ESC key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setShowImage(false);
      }
    };

    if (showImage) {
      window.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [showImage]);

  const handleAutoProcess = async () => {
    if (!receipt || receipt.processingStatus !== 'pending') return;

    setProcessing(true);

    try {
      console.log(`[${id}] Starting auto-processing`);
      console.log(`[${id}] Receipt:`, receipt);
      const fileUrl = `/api/storage/${receipt.storageId}`;
      console.log(`[${id}] File URL:`, fileUrl);
      
      await updateReceipt({
        receiptId: id,
        processingStatus: 'processing',
      });

      console.log(`[${id}] Status updated to processing`);
      console.log(`[${id}] Calling Server Action with URL:`, fileUrl);
      
      const result = await processReceiptAction(fileUrl, id);
      console.log(`[${id}] Server Action result:`, result);

      if (!result || !result.success) {
        throw new Error(result?.error || 'Processing failed');
      }

      const extractedData = result.data;
      console.log(`[${id}] Extracted data:`, extractedData);

      await updateReceipt({
        receiptId: id,
        merchantName: extractedData?.merchantName || 'Unknown',
        address: extractedData?.address || '',
        contact: extractedData?.contact || '',
        totalAmount: extractedData?.totalAmount || 0,
        items: extractedData?.items || [],
        summary: extractedData?.summary || 'Receipt processed successfully',
        processingStatus: 'completed',
      });

      console.log(`[${id}] Processing complete`);
    } catch (error) {
      console.error(`[${id}] Error occurred during processing:`, error);
      console.error(`[${id}] Error message:`, error.message);
      console.error(`[${id}] Error stack:`, error.stack);
      
      await updateReceipt({
        receiptId: id,
        processingStatus: 'failed',
        errorMessage: error.message || 'Unknown error occurred',
      });
    } finally {
      setProcessing(false);
    }
  };




  const handleDeleteReceipt = async () => {
    setDeleting(true);
    try {
      await deleteReceiptMutation({ receiptId: id });
      router.push('/receipts');
    } catch (error) {
      console.error('Failed to delete receipt:', error);
      alert('Failed to delete receipt');
      setDeleting(false);
    }
  };

  const getStatusBadge = () => {
    switch (receipt?.processingStatus) {
      case 'completed':
        return (
          <Badge className="bg-green-100 text-green-700 border-green-200 px-3 py-1">
            <CheckCircle className="h-3 w-3 mr-1" />
            Processed
          </Badge>
        );
      case 'processing':
        return (
          <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 px-3 py-1">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Processing
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-red-100 text-red-700 border-red-200 px-3 py-1">
            <AlertCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge className="bg-gray-100 text-gray-700 border-gray-200 px-3 py-1">
            Pending
          </Badge>
        );
    }
  };

  if (receipt === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Receipt not found</h2>
          <Link href="/receipts">
            <Button className="mt-4 bg-blue-600 hover:bg-blue-700">
              Back to Receipts
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const imageUrl = `/api/storage/${receipt.storageId}`;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Back Button */}
        <Button 
          variant="ghost" 
          onClick={() => router.back()}
          className="mb-6 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back to Receipts
        </Button>

        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {receipt.merchantName || 'Receipt Details'}
            </h1>
            <p className="text-gray-500 text-sm">
              Uploaded {formatDateTime(receipt.createdAt)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {getStatusBadge()}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              className="border-red-200 text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - File Info & Preview */}
          <div className="lg:col-span-1 space-y-6">
            {/* File Information Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg border border-gray-200 p-6"
            >
              <h3 className="text-sm font-semibold text-gray-900 mb-4">File Information</h3>
              
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Uploaded</span>
                  <span className="text-gray-900 font-medium">
                    {new Date(receipt.createdAt).toLocaleDateString()}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-500">Type</span>
                  <span className="text-gray-900 font-medium capitalize">
                    {fileType || 'Detecting...'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">ID</span>
                  <span className="text-gray-900 font-mono text-xs truncate ml-2">
                    {receipt.storageId.slice(0, 12)}...
                  </span>
                </div>
              </div>

              {/* Preview Section */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <FileText className="h-8 w-8 text-blue-600" />
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    {fileType === 'pdf' ? 'PDF' : 'Image'} Preview
                  </p>
                  <Button
                    onClick={() => setShowImage(true)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Receipt
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Column - Receipt Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Receipt Details Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-lg border border-gray-200 p-6"
            >
              <h3 className="text-sm font-semibold text-gray-900 mb-6">Receipt Details</h3>

              {receipt.processingStatus === 'completed' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Merchant Information */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
                      Merchant Information
                    </h4>
                    
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Name</p>
                        <p className="text-sm font-semibold text-gray-900">
                          {receipt.merchantName || 'N/A'}
                        </p>
                      </div>

                      {receipt.address && (
                        <div>
                          <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            Address
                          </p>
                          <p className="text-sm text-gray-700">{receipt.address}</p>
                        </div>
                      )}

                      {receipt.contact && (
                        <div>
                          <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            Contact
                          </p>
                          <p className="text-sm text-gray-700">{receipt.contact}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Transaction Details */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
                      Transaction Details
                    </h4>
                    
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Date
                        </p>
                        <p className="text-sm text-gray-900">
                          {new Date(receipt.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit'
                          })}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          Amount
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatCurrency(receipt.totalAmount || 0)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : receipt.processingStatus === 'processing' ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader2 className="h-12 w-12 animate-spin text-blue-500 mb-4" />
                  <p className="text-gray-600 text-sm">Processing your receipt...</p>
                  <p className="text-gray-400 text-xs mt-2">This may take a few seconds</p>
                </div>
              ) : receipt.processingStatus === 'failed' ? (
                <div className="text-center py-12">
                  <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-3" />
                  <p className="text-red-600 font-medium mb-2">Processing Failed</p>
                  {receipt.errorMessage && (
                    <p className="text-gray-500 text-sm mb-4">{receipt.errorMessage}</p>
                  )}
                  <Button
                    onClick={handleAutoProcess}
                    disabled={processing}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {processing ? 'Retrying...' : 'Retry Processing'}
                  </Button>
                </div>
              ) : (
                <div className="text-center py-12">
                  <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-4">Receipt processing pending</p>
                  <Button
                    onClick={handleAutoProcess}
                    disabled={processing}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {processing ? 'Processing...' : 'Process Now'}
                  </Button>
                </div>
              )}
            </motion.div>

            {/* AI Summary Card */}
            {receipt.summary && receipt.processingStatus === 'completed' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200 p-6"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="h-5 w-5 text-blue-600" />
                  <h3 className="text-sm font-semibold text-blue-900">AI Summary</h3>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {receipt.summary}
                </p>
                <p className="text-xs text-blue-600 mt-3 italic">
                  ✨ AI-generated summary based on receipt data
                </p>
              </motion.div>
            )}

            {/* Items Table */}
            {receipt.items && receipt.items.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden"
              >
                <div className="p-6 pb-4">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Items ({receipt.items.length})
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50 border-t border-b border-gray-200">
                        <TableHead className="text-gray-700 font-medium">Item</TableHead>
                        <TableHead className="text-gray-700 font-medium text-center">Quantity</TableHead>
                        <TableHead className="text-gray-700 font-medium text-right">Unit Price</TableHead>
                        <TableHead className="text-gray-700 font-medium text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receipt.items.map((item, index) => (
                        <TableRow key={index} className="border-b border-gray-100">
                          <TableCell className="text-gray-900 font-medium py-4">
                            {item.name}
                          </TableCell>
                          <TableCell className="text-gray-600 text-center py-4">
                            {item.quantity}
                          </TableCell>
                          <TableCell className="text-gray-600 text-right py-4">
                            {formatCurrency(item.price)}
                          </TableCell>
                          <TableCell className="text-gray-900 font-semibold text-right py-4">
                            {formatCurrency(item.price * item.quantity)}
                          </TableCell>
                        </TableRow>
                      ))}
                      
                      {/* Total Row */}
                      <TableRow className="bg-gray-50 border-t-2 border-gray-300">
                        <TableCell colSpan={3} className="text-right font-semibold text-gray-900 py-4">
                          Total
                        </TableCell>
                        <TableCell className="text-right font-bold text-gray-900 text-lg py-4">
                          {formatCurrency(receipt.totalAmount || 0)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Image/PDF Modal Viewer */}
        {showImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
            onClick={() => setShowImage(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", duration: 0.3 }}
              className="relative max-w-5xl w-full bg-white rounded-xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Receipt Preview
                </h3>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(imageUrl, '_blank')}
                    className="text-blue-600 hover:text-blue-700 border-blue-200"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Open Full
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowImage(false)}
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 w-8 h-8 p-0"
                  >
                    <span className="text-2xl leading-none">×</span>
                  </Button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 bg-gray-100 max-h-[75vh] overflow-auto">
                <div className="bg-white rounded-lg shadow-lg w-full flex items-center justify-center" style={{ minHeight: '500px' }}>
                  {fileType === 'pdf' ? (
                    <iframe
                      src={`${imageUrl}#toolbar=0&navpanes=0`}
                      className="w-full rounded"
                      style={{ height: '500px', minHeight: '500px', border: 'none' }}
                      title="Receipt PDF"
                    />
                  ) : fileType === 'image' ? (
                    <img
                      src={imageUrl}
                      alt="Receipt"
                      className="max-w-full h-auto max-h-[65vh] rounded object-contain p-4"
                    />
                  ) : (
                    <div className="text-center py-12">
                      <Loader2 className="h-12 w-12 animate-spin text-blue-500 mx-auto mb-3" />
                      <p className="text-gray-600">Loading receipt...</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 text-center">
                <p className="text-xs text-gray-500">
                  Press <kbd className="px-2 py-1 bg-gray-200 rounded text-gray-700 font-mono text-xs">ESC</kbd> or click outside to close
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative max-w-md w-full bg-white rounded-xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-200 bg-red-50">
                <h3 className="text-lg font-semibold text-red-900 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Delete Receipt
                </h3>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                <p className="text-gray-700 mb-4">
                  Are you sure you want to delete this receipt? This action cannot be undone.
                </p>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-red-800">
                    <strong>{receipt.merchantName}</strong> - {formatCurrency(receipt.totalAmount || 0)}
                  </p>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex gap-3">
                <Button
                  onClick={() => setShowDeleteConfirm(false)}
                  variant="outline"
                  className="flex-1"
                  disabled={deleting}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDeleteReceipt}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  disabled={deleting}
                >
                  {deleting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
