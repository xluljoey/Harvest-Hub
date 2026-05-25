"use client";

import Card from "@/components/ui/Card";
import { TopProduct } from "@/lib/api/dashboard";
import { StarIcon } from "@heroicons/react/24/solid";
import Image from "next/image";

interface TopProductsProps {
  products: TopProduct[];
}

export default function TopProducts({ products }: TopProductsProps) {
  return (
    <Card padding="none">
      <div className="border-b border-gray-100 px-6 py-4">
        <h3 className="text-lg font-semibold text-gray-900">Top Products</h3>
      </div>
      <div className="divide-y divide-gray-50">
        {products.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-400">
            No product data yet
          </div>
        ) : (
          products.map((product, index) => (
            <div
              key={product.productId}
              className="flex items-center gap-3 px-6 py-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500">
                {index + 1}
              </span>
              {product.image ? (
                <Image
                  src={product.image}
                  alt={product.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                  N/A
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">
                  {product.name}
                </p>
                <p className="text-xs text-gray-500">{product.farmName}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">
                  {product.totalQuantitySold} sold
                </p>
                <div className="flex items-center justify-end gap-0.5">
                  <StarIcon className="h-3 w-3 text-amber-400" />
                  <span className="text-xs text-gray-500">
                    {product.averageRating.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
