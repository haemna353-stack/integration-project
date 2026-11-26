'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import { DataTable } from '@/components/admin/DataTable';
import { ProductForm } from '@/components/admin/ProductForm';
import { Plus, Search } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  stock: number;
  category_id: string;
  created_at: string;
  category?: { name: string };
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = async () => {
    const supabase = createClient();
    const [productsRes, categoriesRes] = await Promise.all([
      supabase
        .from('PRODUCTS')
        .select(`
          *,
          category: CATEGORIES (name)
        `)
        .order('created_at', { ascending: false }),
      supabase.from('CATEGORIES').select('id, name').order('name'),
    ]);

    setProducts(productsRes.data || []);
    setCategories(categoriesRes.data || []);
    setLoading(false);
  };

  const handleSubmit = async (formData: FormData): Promise<{ success: boolean; error?: string }> => {
    setFormLoading(true);
    const supabase = createClient();
    const id = formData.get('id') as string;
    const imageFile = formData.get('image') as File | null;
    let imageUrl = formData.get('image_url') as string | undefined;

    // Upload image if provided
    if (imageFile) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(fileName, imageFile);

      if (uploadError) {
        alert('Failed to upload image: ' + uploadError.message);
        setFormLoading(false);
        return { success: false, error: uploadError.message };
      }

      const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(uploadData.path);
      imageUrl = publicUrl;
    }

    const productData = {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      price: parseFloat(formData.get('price') as string),
      category_id: formData.get('category_id') as string,
      stock: parseInt(formData.get('stock') as string),
      image_url: imageUrl,
    };

    let error;
    if (id) {
      const { error: updateError } = await supabase
        .from('PRODUCTS')
        .update(productData)
        .eq('id', id);
      error = updateError;
    } else {
      const { error: insertError } = await supabase
        .from('PRODUCTS')
        .insert({ ...productData, created_at: new Date().toISOString() });
      error = insertError;
    }

    if (error) {
      alert('Error: ' + error.message);
      setFormLoading(false);
      return { success: false, error: error.message };
    } else {
      setShowForm(false);
      setEditingProduct(null);
      fetchData();
      setFormLoading(false);
      return { success: true };
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    
    const supabase = createClient();
    const { error } = await supabase.from('PRODUCTS').delete().eq('id', product.id);
    
    if (error) {
      alert('Error: ' + error.message);
    } else {
      fetchData();
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleNew = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (row: Product) => (
        <div className="flex items-center gap-3">
          {row.image_url && (
            <img src={row.image_url} alt={row.name} className="w-10 h-10 rounded-lg object-cover" />
          )}
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-secondary-500">{row.category?.name || 'Uncategorized'}</p>
          </div>
        </div>
      ),
    },
    { key: 'price', header: 'Price', render: (row: Product) => `$${row.price.toFixed(2)}` },
    { key: 'stock', header: 'Stock', render: (row: Product) => (
      <span className={row.stock === 0 ? 'text-red-600 font-medium' : row.stock < 10 ? 'text-yellow-600' : ''}>
        {row.stock}
      </span>
    )},
    { key: 'created_at', header: 'Created', render: (row: Product) => new Date(row.created_at).toLocaleDateString() },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Products</h1>
          <p className="mt-1 text-secondary-600">Manage your product catalog</p>
        </div>
        <button onClick={handleNew} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      <div className="card">
        <div className="p-4 border-b border-secondary-200">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>
        <DataTable<Product>
          data={filteredProducts}
          columns={columns}
          keyField="id"
          searchable={false}
          emptyMessage="No products found"
          actions={[
            { label: 'Edit', onClick: handleEdit },
            { label: 'Delete', onClick: handleDelete, variant: 'danger' },
          ]}
        />
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-secondary-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-secondary-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button onClick={handleCancel} className="text-secondary-400 hover:text-secondary-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ProductForm
              initialData={editingProduct}
              categories={categories}
              onSubmit={handleSubmit}
              onCancel={handleCancel}
              isLoading={formLoading}
            />
          </div>
        </div>
      )}
    </div>
  );
}