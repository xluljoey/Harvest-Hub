"use client";

import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import SearchBar from "@/components/ui/SearchBar";
import StatusBadge from "@/components/ui/StatusBadge";
import {
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  ShoppingBagIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";

const MOCK_CATEGORIES = [
  {
    id: "1",
    name: "Vegetables",
    slug: "vegetables",
    description: "Fresh and organic vegetables from local farms",
    icon: "🥬",
    products: 156,
    activeProducts: 142,
    status: "active",
    image:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&h=200&fit=crop",
    createdAt: "2024-01-15",
  },
  {
    id: "2",
    name: "Fruits",
    slug: "fruits",
    description: "Seasonal and tropical fruits",
    icon: "🍎",
    products: 98,
    activeProducts: 85,
    status: "active",
    image:
      "https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=200&h=200&fit=crop",
    createdAt: "2024-01-15",
  },
  {
    id: "3",
    name: "Grains & Cereals",
    slug: "grains-cereals",
    description: "Rice, maize, millet and other grains",
    icon: "🌾",
    products: 64,
    activeProducts: 58,
    status: "active",
    image:
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200&h=200&fit=crop",
    createdAt: "2024-02-10",
  },
  {
    id: "4",
    name: "Tubers & Roots",
    slug: "tubers-roots",
    description: "Yams, cassava, sweet potatoes and more",
    icon: "🥔",
    products: 42,
    activeProducts: 38,
    status: "active",
    image:
      "https://images.unsplash.com/photo-1590165482129-1b8b27698780?w=200&h=200&fit=crop",
    createdAt: "2024-02-10",
  },
  {
    id: "5",
    name: "Spices & Herbs",
    slug: "spices-herbs",
    description: "Fresh and dried spices and herbs",
    icon: "🌿",
    products: 35,
    activeProducts: 30,
    status: "active",
    image:
      "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=200&h=200&fit=crop",
    createdAt: "2024-03-05",
  },
  {
    id: "6",
    name: "Oils & Fats",
    slug: "oils-fats",
    description: "Palm oil, coconut oil, shea butter",
    icon: "🫒",
    products: 22,
    activeProducts: 18,
    status: "active",
    image:
      "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=200&h=200&fit=crop",
    createdAt: "2024-03-05",
  },
  {
    id: "7",
    name: "Dairy & Eggs",
    slug: "dairy-eggs",
    description: "Fresh milk, eggs and dairy products",
    icon: "🥚",
    products: 15,
    activeProducts: 12,
    status: "inactive",
    image: "",
    createdAt: "2024-04-20",
  },
  {
    id: "8",
    name: "Nuts & Seeds",
    slug: "nuts-seeds",
    description: "Groundnuts, cashews, tiger nuts and seeds",
    icon: "🥜",
    products: 28,
    activeProducts: 25,
    status: "active",
    image:
      "https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=200&h=200&fit=crop",
    createdAt: "2024-04-20",
  },
];

export default function CategoriesPage() {
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  const filteredCategories = MOCK_CATEGORIES.filter((cat) =>
    cat.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="mt-1 text-sm text-gray-500">
            Organize products into categories
          </p>
        </div>
        <Button icon={<PlusIcon className="h-4 w-4" />}>Add Category</Button>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search categories..."
          className="max-w-md"
        />
        <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
          <button
            onClick={() => setView("grid")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              view === "grid"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Grid
          </button>
          <button
            onClick={() => setView("list")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              view === "list"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            List
          </button>
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredCategories.map((category) => (
            <Card key={category.id} className="group relative overflow-hidden">
              <div className="mb-4 flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-2xl">
                  {category.icon}
                </div>
                <StatusBadge status={category.status} />
              </div>
              <h3 className="font-semibold text-gray-900">{category.name}</h3>
              <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                {category.description}
              </p>
              <div className="mt-4 flex items-center gap-4 border-t border-gray-100 pt-4">
                <div className="flex items-center gap-1.5 text-sm text-gray-500">
                  <ShoppingBagIcon className="h-4 w-4" />
                  <span>
                    <span className="font-semibold text-gray-900">
                      {category.activeProducts}
                    </span>
                    /{category.products}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" size="sm" className="flex-1">
                  <PencilSquareIcon className="mr-1 h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button variant="ghost" size="sm">
                  <TrashIcon className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="table-header">Category</th>
                  <th className="table-header hidden md:table-cell">
                    Description
                  </th>
                  <th className="table-header">Products</th>
                  <th className="table-header hidden sm:table-cell">Status</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredCategories.map((category) => (
                  <tr
                    key={category.id}
                    className="transition-colors hover:bg-gray-50/50"
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-lg">
                          {category.icon}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">
                            {category.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            /{category.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell max-w-xs truncate text-gray-500 md:table-cell">
                      {category.description}
                    </td>
                    <td className="table-cell">
                      <span className="font-semibold">
                        {category.activeProducts}
                      </span>
                      <span className="text-gray-400">
                        /{category.products}
                      </span>
                    </td>
                    <td className="table-cell sm:table-cell">
                      <StatusBadge status={category.status} />
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm">
                          <PencilSquareIcon className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <TrashIcon className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
