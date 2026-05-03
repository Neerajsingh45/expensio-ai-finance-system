'use client';

import { motion } from 'framer-motion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils';

export function ReceiptTable({ items = [], loading = false }) {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, x: -20 },
    show: { opacity: 1, x: 0 },
  };

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        No items found
      </div>
    );
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-gray-400">Item</TableHead>
            <TableHead className="text-gray-400 text-center">Quantity</TableHead>
            <TableHead className="text-gray-400 text-right">Price</TableHead>
            <TableHead className="text-gray-400 text-right">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((itemData, index) => (
            <motion.tr key={index} variants={item}>
              <TableCell className="text-white font-medium">
                {itemData.name}
              </TableCell>
              <TableCell className="text-gray-300 text-center">
                {itemData.quantity}
              </TableCell>
              <TableCell className="text-gray-300 text-right">
                {formatCurrency(itemData.price)}
              </TableCell>
              <TableCell className="text-white font-semibold text-right">
                {formatCurrency(itemData.price * itemData.quantity)}
              </TableCell>
            </motion.tr>
          ))}
        </TableBody>
      </Table>
    </motion.div>
  );
}
