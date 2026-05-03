'use client';

import { useUser, useAuth } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { ReceiptCard } from '@/components/receipt-card';
import { Button } from '@/components/ui/button';
import { 
  Upload, 
  FileText, 
  ArrowRight,
  TrendingUp,
  CheckCircle,
  Sparkles,
  Trash2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { formatCurrency } from '@/lib/utils';
import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ReceiptsPage() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const deleteReceiptMutation = useMutation(api.receipts.deleteReceipt);

  if (!isSignedIn) {
    redirect('/sign-in');
  }

  const receipts = useQuery(
    api.receipts.getReceipts,
    user?.id ? { userId: user.id } : 'skip'
  );

  // Calculate stats
  const stats = useMemo(() => {
    if (!receipts) return { total: 0, processed: 0, totalSpent: 0, pending: 0, failed: 0 };
    
    return {
      total: receipts.length,
      processed: receipts.filter(r => r.processingStatus === 'completed').length,
      pending: receipts.filter(r => r.processingStatus === 'pending').length,
      failed: receipts.filter(r => r.processingStatus === 'failed').length,
      totalSpent: receipts.reduce((sum, r) => sum + (r.totalAmount || 0), 0),
    };
  }, [receipts]);

  const handleDeleteReceipt = async (receiptId) => {
    setDeleting(receiptId);
    try {
      await deleteReceiptMutation({ receiptId });
      setShowDeleteConfirm(null);
    } catch (error) {
      console.error('Failed to delete receipt:', error);
      alert('Failed to delete receipt');
    } finally {
      setDeleting(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <Badge className="bg-green-100 text-green-700 border-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Processed
          </Badge>
        );
      case 'processing':
        return (
          <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Processing
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-red-100 text-red-700 border-red-200">
            <AlertCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge className="bg-gray-100 text-gray-700 border-gray-200">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Pending
          </Badge>
        );
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 ">
      {/* Page Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-4xl font-bold text-blue-700  mb-2">Your Receipts</h1>
              <p className="text-gray-600">Manage and organize all your receipts in one place</p>
            </div>
            <Link href="/upload">
              <Button size="lg" className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all">
                <Upload className="mr-2 h-5 w-5" />
                Upload Receipt
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-12"
        >
          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Total Receipts</p>
                <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Processed</p>
                <p className="text-3xl font-bold text-green-600">{stats.processed}</p>
              </div>
              <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Pending</p>
                <p className="text-3xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <div className="h-12 w-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Loader2 className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Failed</p>
                <p className="text-3xl font-bold text-red-600">{stats.failed}</p>
              </div>
              <div className="h-12 w-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="bg-linear-to-br from-blue-600 to-blue-700 rounded-lg p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm mb-1">Total Spent</p>
                <p className="text-2xl font-bold text-white">{formatCurrency(stats.totalSpent)}</p>
              </div>
              <div className="h-10 w-10 bg-white/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-6 w-6  text-white" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Receipts List */}
        {receipts === undefined ? (
          // Loading State
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-4"
          >
            {[...Array(6)].map((_, i) => (
              <motion.div key={i} variants={item} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
                <div className="h-8 w-1/2 bg-gray-200 rounded mb-4" />
                <div className="h-4 w-full bg-gray-200 rounded mb-2" />
                <div className="h-4 w-3/4 bg-gray-200 rounded" />
              </motion.div>
            ))}
          </motion.div>
        ) : receipts && receipts.length > 0 ? (
          // Receipts Grid
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-4"
          >
            {receipts.map((receipt, index) => (
  <motion.div
    key={receipt._id}
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.05 }}
  >
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="p-6">
        {/* Header Section */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">
              {receipt.merchantName || 'Unknown Store'}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {new Date(receipt.createdAt).toLocaleDateString()}
            </p>
            {receipt.totalAmount && (
              <p className="text-2xl font-bold text-gray-900 mt-2">
                {formatCurrency(receipt.totalAmount)}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {getStatusBadge(receipt.processingStatus)}
            
            <Link href={`/receipts/${receipt._id}`}>
              <Button
                variant="outline"
                size="sm"
                className="text-blue-600 hover:text-blue-700"
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(receipt._id)}
              className="text-red-600 hover:text-red-700 border-red-200"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* AI Summary Card - Full Width Below */}
        {receipt.processingStatus === 'completed' && receipt.summary && (
          <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 rounded-lg border border-blue-200 p-4 mt-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <Sparkles className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-blue-900 mb-2 uppercase tracking-wide">
                  AI Summary
                </p>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {receipt.summary}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  </motion.div>
))}


            {/* {receipts.map((receipt, index) => (
              <motion.div
                key={receipt._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {receipt.merchantName || 'Unknown Store'}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">
                          {new Date(receipt.createdAt).toLocaleDateString()}
                        </p>
                        {receipt.totalAmount && (
                          <p className="text-2xl font-bold text-gray-900 mt-2">
                            {formatCurrency(receipt.totalAmount)}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-4">
                        {getStatusBadge(receipt.processingStatus)}
                        
                        <Link href={`/receipts/${receipt._id}`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowDeleteConfirm(receipt._id)}
                          className="text-red-600 hover:text-red-700 border-red-200"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))} */}
          </motion.div>
        ) : (
          // Empty State
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gradient-to-br from-white to-gray-50 rounded-xl border-2 border-dashed border-gray-300 p-12 text-center"
          >
            <div className="h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Upload className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              No receipts yet
            </h3>
            <p className="text-gray-600 mb-8">
              Start by uploading your first receipt to begin tracking expenses
            </p>
            <Link href="/upload">
              <Button size="lg" className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                <Upload className="mr-2 h-5 w-5" />
                Upload Your First Receipt
              </Button>
            </Link>
          </motion.div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowDeleteConfirm(null)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative max-w-md w-full bg-white rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Delete Receipt?
              </h3>
              <p className="text-gray-600 mb-6">
                This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowDeleteConfirm(null)}
                  variant="outline"
                  disabled={deleting === showDeleteConfirm}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => handleDeleteReceipt(showDeleteConfirm)}
                  className="bg-red-600 hover:bg-red-700 text-white flex-1"
                  disabled={deleting === showDeleteConfirm}
                >
                  {deleting === showDeleteConfirm ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    'Delete'
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
