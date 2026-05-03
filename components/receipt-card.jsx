'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Calendar, MapPin, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

export function ReceiptCard({ receipt }) {
  const getStatusIcon = () => {
    switch (receipt.processingStatus) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-400" />;
      case 'processing':
        return <Loader2 className="h-4 w-4 text-yellow-400 animate-spin" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-400" />;
      default:
        return <Loader2 className="h-4 w-4 text-gray-400 animate-spin" />;
    }
  };

  const getStatusColor = () => {
    switch (receipt.processingStatus) {
      case 'completed':
        return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'processing':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'failed':
        return 'bg-red-500/20 text-red-300 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  return (
    <div>
      <motion.div
        whileHover={{ scale: 1.05, y: -5 }}
        whileTap={{ scale: 0.95 }}
        className="glass-card overflow-hidden cursor-pointer group transition-all"
      >
        {/* Image Thumbnail */}
        <div className="relative h-48 bg-gradient-to-br from-blue-500/20 to-teal-500/20 overflow-hidden">
          {receipt.imageUrl ? (
            <Image
              src={receipt.imageUrl}
              alt={receipt.merchantName || 'Receipt'}
              fill
              className="object-cover group-hover:scale-110 transition-transform duration-300"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 text-gray-400 animate-spin" />
            </div>
          )}
          
          {/* Status Badge */}
          <div className="absolute top-3 right-3">
            <Badge className={`flex items-center gap-1 ${getStatusColor()}`}>
              {getStatusIcon()}
              <span className="capitalize text-xs">
                {receipt.processingStatus === 'pending' ? 'Pending' : receipt.processingStatus}
              </span>
            </Badge>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-white truncate mb-2 group-hover:text-teal-400 transition-colors">
            {receipt.merchantName || 'Unknown Merchant'}
          </h3>

          <div className="space-y-2 mb-4">
            <div className="flex items-center text-sm text-gray-400">
              <Calendar className="h-4 w-4 mr-2" />
              {formatDate(receipt.createdAt)}
            </div>
            
            {receipt.address && (
              <div className="flex items-center text-sm text-gray-400 truncate">
                <MapPin className="h-4 w-4 mr-2 shrink-0" />
                <span className="truncate">{receipt.address}</span>
              </div>
            )}
          </div>

          {/* Amount */}
          <div className="pt-3 border-t border-white/10">
            <p className="text-xs text-gray-400 mb-1">Total Amount</p>
            <p className="text-2xl font-bold text-teal-400">
              {receipt.totalAmount ? formatCurrency(receipt.totalAmount) : '—'}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
