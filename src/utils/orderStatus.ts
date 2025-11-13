import type { Database } from '@/integrations/supabase/types';

export type OrderStatus = Database['public']['Enums']['order_status'];

interface StatusConfig {
  label: string;
  badgeClassName: string;
  description: string;
}

const ORDER_STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  pending: {
    label: 'Pending Review',
    badgeClassName: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    description: 'Awaiting supervisor review.',
  },
  under_review: {
    label: 'Under Review',
    badgeClassName: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Supervisor is reviewing this order.',
  },
  approved: {
    label: 'Approved',
    badgeClassName: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Order approved and ready for warehouse processing.',
  },
  rejected: {
    label: 'Rejected',
    badgeClassName: 'bg-red-100 text-red-800 border-red-200',
    description: 'Order rejected by supervisor.',
  },
  preparing: {
    label: 'Preparing',
    badgeClassName: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Warehouse is preparing the shipment.',
  },
  ready_for_delivery: {
    label: 'Ready for Delivery',
    badgeClassName: 'bg-teal-100 text-teal-800 border-teal-200',
    description: 'Order is prepared and ready to be delivered.',
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    badgeClassName: 'bg-orange-100 text-orange-800 border-orange-200',
    description: 'Driver is currently delivering the order.',
  },
  delivered: {
    label: 'Delivered',
    badgeClassName: 'bg-green-100 text-green-800 border-green-200',
    description: 'Order delivered to the pharmacy.',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClassName: 'bg-gray-100 text-gray-700 border-gray-200',
    description: 'Order was cancelled.',
  },
};

export const getOrderStatusConfig = (status: OrderStatus): StatusConfig => ORDER_STATUS_CONFIG[status];

export const getOrderStatusLabel = (status: OrderStatus) => ORDER_STATUS_CONFIG[status].label;

export const getOrderStatusDescription = (status: OrderStatus) =>
  ORDER_STATUS_CONFIG[status].description;

