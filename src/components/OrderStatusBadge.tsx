import React from 'react';
import { getOrderStatusConfig, type OrderStatus } from '@/utils/orderStatus';

interface OrderStatusBadgeProps {
  status: OrderStatus;
}

const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({ status }) => {
  const config = getOrderStatusConfig(status);

  if (!config) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-gray-100 text-gray-700 border-gray-200">
        {status}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.badgeClassName}`}
      title={config.description}
    >
      {config.label}
    </span>
  );
};

export default OrderStatusBadge;