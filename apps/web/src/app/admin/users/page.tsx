'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import { DataTable } from '@/components/admin/DataTable';
import { Search, Shield, User, ChevronDown } from 'lucide-react';

interface User {
  id: string;
  full_name: string;
  email: string;
  role: 'client' | 'admin';
  created_at: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [toggling, setToggling] = useState<string | null>(null);

  const fetchUsers = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('USERS')
      .select('*')
      .order('created_at', { ascending: false });
    
    setUsers(data || []);
    setLoading(false);
  };

  const handleToggleRole = async (user: User) => {
    setToggling(user.id);
    const supabase = createClient();
    const newRole = user.role === 'admin' ? 'client' : 'admin';
    
    const { error } = await supabase
      .from('USERS')
      .update({ role: newRole })
      .eq('id', user.id);
    
    if (error) {
      alert('Error: ' + error.message);
    } else {
      setUsers(users.map(u => u.id === user.id ? { ...u, role: newRole } : u));
    }
    setToggling(null);
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch = user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const columns = [
    {
      key: 'full_name',
      header: 'Name',
      render: (row: User) => (
        <div className="flex items-center gap-2">
          <User className="w-5 h-5 text-secondary-400" />
          <span className="font-medium">{row.full_name}</span>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (row: User) => row.email,
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      render: (row: User) => (
        <div className="flex items-center gap-2">
          <Shield className={`w-4 h-4 ${row.role === 'admin' ? 'text-purple-600' : 'text-gray-400'}`} />
          <span className={`font-medium ${row.role === 'admin' ? 'text-purple-700' : 'text-gray-700'}`}>
            {row.role.charAt(0).toUpperCase() + row.role.slice(1)}
          </span>
        </div>
      ),
    },
    {
      key: 'created_at',
      header: 'Joined',
      sortable: true,
      render: (row: User) => new Date(row.created_at).toLocaleDateString(),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Users</h1>
        <p className="mt-1 text-secondary-600">Manage user accounts and roles</p>
      </div>

      <div className="card">
        <div className="p-4 border-b border-secondary-200 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="relative max-w-md w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <div className="relative">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="pl-10 pr-8 py-2 text-sm border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 appearance-none bg-white"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admins</option>
              <option value="client">Clients</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400 pointer-events-none" />
          </div>
        </div>
        <DataTable<User>
          data={filteredUsers}
          columns={columns}
          keyField="id"
          searchable={false}
          emptyMessage="No users found"
          actions={[
            {
              label: 'Toggle Role',
              onClick: handleToggleRole,
              variant: 'default',
            },
          ]}
        />
      </div>
    </div>
  );
}