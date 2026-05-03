'use client';

import { Skeleton } from '@/components/ui/skeleton';

export function ReceiptSkeleton() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-4 w-1/4" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Image Skeleton */}
        <div className="glass-card p-6">
          <Skeleton className="h-6 w-32 mb-4" />
          <Skeleton className="w-full aspect-3/4 rounded-lg" />
        </div>

        {/* Info Skeleton */}
        <div className="space-y-6">
          {/* Merchant Info */}
          <div className="glass-card p-6 space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="pt-4 border-t border-white/10">
              <Skeleton className="h-8 w-32" />
            </div>
          </div>

          {/* Summary Skeleton */}
          <div className="glass-card p-6 space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </div>

      {/* Table Skeleton */}
      <div className="glass-card p-6 space-y-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}
