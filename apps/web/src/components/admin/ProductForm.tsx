'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';

interface ProductFormProps {
  initialData?: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    category_id: string;
    stock: number;
    image_url: string | null;
  } | null;
  categories: Array<{ id: string; name: string }>;
  onSubmit: (data: FormData) => Promise<{ success: boolean; error?: string }>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function ProductForm({ initialData, categories, onSubmit, onCancel, isLoading = false }: ProductFormProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [price, setPrice] = useState(initialData?.price || '');
  const [category_id, setCategoryId] = useState(initialData?.category_id || '');
  const [stock, setStock] = useState(initialData?.stock || '');
  const [image_url, setImageUrl] = useState(initialData?.image_url || '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(initialData?.image_url || null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    if (!description.trim()) newErrors.description = 'Description is required';
    if (!price || parseFloat(String(price)) <= 0) newErrors.price = 'Valid price is required';
    if (!category_id) newErrors.category_id = 'Category is required';
    if (!stock || parseInt(String(stock)) < 0) newErrors.stock = 'Valid stock quantity is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('price', String(price));
    formData.append('category_id', category_id);
    formData.append('stock', String(stock));
    if (imageFile) {
      formData.append('image', imageFile);
    } else if (image_url) {
      formData.append('image_url', image_url);
    }
    if (initialData?.id) {
      formData.append('id', initialData.id);
    }

    await onSubmit(formData);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({ ...prev, image: 'Image must be less than 5MB' }));
        return;
      }
      if (!file.type.startsWith('image/')) {
        setErrors((prev) => ({ ...prev, image: 'File must be an image' }));
        return;
      }
      setImageFile(file);
      setErrors((prev) => ({ ...prev, image: '' }));
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImageUrl('');
    setImagePreview(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-secondary-700 mb-1">
            Product Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
              errors.name ? 'border-red-500' : 'border-secondary-300'
            }`}
            disabled={isLoading}
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="category_id" className="block text-sm font-medium text-secondary-700 mb-1">
            Category <span className="text-red-500">*</span>
          </label>
          <select
            id="category_id"
            value={category_id}
            onChange={(e) => setCategoryId(e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
              errors.category_id ? 'border-red-500' : 'border-secondary-300'
            }`}
            disabled={isLoading}
          >
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.category_id && <p className="mt-1 text-sm text-red-600">{errors.category_id}</p>}
        </div>

        <div>
          <label htmlFor="price" className="block text-sm font-medium text-secondary-700 mb-1">
            Price ($) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            id="price"
            step="0.01"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
              errors.price ? 'border-red-500' : 'border-secondary-300'
            }`}
            disabled={isLoading}
          />
          {errors.price && <p className="mt-1 text-sm text-red-600">{errors.price}</p>}
        </div>

        <div>
          <label htmlFor="stock" className="block text-sm font-medium text-secondary-700 mb-1">
            Stock Quantity <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            id="stock"
            min="0"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
              errors.stock ? 'border-red-500' : 'border-secondary-300'
            }`}
            disabled={isLoading}
          />
          {errors.stock && <p className="mt-1 text-sm text-red-600">{errors.stock}</p>}
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-secondary-700 mb-1">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
              errors.description ? 'border-red-500' : 'border-secondary-300'
            }`}
            disabled={isLoading}
          />
          {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
        </div>

        <div className="lg:col-span-2">
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            Product Image
          </label>
          <div className="flex items-center gap-4">
            <div className="relative w-32 h-32 border-2 border-dashed border-secondary-300 rounded-lg overflow-hidden flex items-center justify-center bg-secondary-50">
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ×
                  </button>
                </>
              ) : (
                <svg className="w-8 h-8 text-secondary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              )}
            </div>
            <div className="flex-1">
              <input
                type="file"
                id="image"
                accept="image/*"
                onChange={handleImageChange}
                className="sr-only"
                disabled={isLoading}
              />
              <label
                htmlFor="image"
                className="btn-outline cursor-pointer"
              >
                {imagePreview ? 'Change Image' : 'Upload Image'}
              </label>
              <p className="mt-1 text-sm text-secondary-500">PNG, JPG up to 5MB</p>
              {errors.image && <p className="mt-1 text-sm text-red-600">{errors.image}</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-4 pt-4 border-t border-secondary-200">
        <button
          type="button"
          onClick={onCancel}
          className="btn-outline"
          disabled={isLoading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn-primary"
          disabled={isLoading}
        >
          {isLoading ? 'Saving...' : initialData ? 'Update Product' : 'Create Product'}
        </button>
      </div>
    </form>
  );
}