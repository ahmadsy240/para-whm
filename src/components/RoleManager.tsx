import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Shield, Plus, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';

type UserRole = 'admin' | 'supervisor' | 'pharmacy' | 'representative' | 'delivery' | 'warehouse_manager';

interface UserWithRoles {
  id: string;
  email: string;
  full_name: string | null;
  roles: UserRole[];
}

const roleLabels: Record<UserRole, string> = {
  admin: 'مدير النظام',
  supervisor: 'مشرف',
  pharmacy: 'صيدلية',
  representative: 'مندوب مبيعات',
  delivery: 'توصيل',
  warehouse_manager: 'مدير مستودع'
};

const RoleManager: React.FC = () => {
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [availableRoles] = useState<UserRole[]>(['admin', 'supervisor', 'pharmacy', 'representative', 'delivery', 'warehouse_manager']);
  const { userRole } = useAuth();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name');

      if (profilesError) throw profilesError;

      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      const usersWithRoles: UserWithRoles[] = (profiles || []).map(profile => ({
        id: profile.id,
        email: profile.email || '',
        full_name: profile.full_name,
        roles: (userRoles || [])
          .filter(r => r.user_id === profile.id)
          .map(r => r.role as UserRole)
      }));

      setUsers(usersWithRoles);
    } catch (error: any) {
      toast.error('خطأ في تحميل المستخدمين');
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const addRole = async (userId: string, role: UserRole) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role });

      if (error) throw error;

      toast.success('تم إضافة الصلاحية بنجاح');
      fetchUsers();
    } catch (error: any) {
      if (error.code === '23505') {
        toast.error('هذه الصلاحية موجودة بالفعل');
      } else {
        toast.error('خطأ في إضافة الصلاحية');
      }
      console.error('Error adding role:', error);
    }
  };

  const removeRole = async (userId: string, role: UserRole) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('role', role);

      if (error) throw error;

      toast.success('تم حذف الصلاحية بنجاح');
      fetchUsers();
    } catch (error: any) {
      toast.error('خطأ في حذف الصلاحية');
      console.error('Error removing role:', error);
    }
  };

  if (userRole !== 'admin') {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
        <Shield className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
        <p className="text-yellow-800 font-medium">هذه الميزة متاحة للمديرين فقط</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">💡 نصيحة</h3>
        <p className="text-blue-700 text-sm">
          لإنشاء أول مستخدم Admin، قم بتسجيل الدخول بحساب جديد، ثم استخدم صفحة Cloud لإضافة دور admin يدوياً في جدول user_roles.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {users.map((user) => (
          <div key={user.id} className="bg-white border border-gray-200 rounded-xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900">{user.full_name || 'بدون اسم'}</h3>
                <p className="text-sm text-gray-600">{user.email}</p>
              </div>
              <button
                onClick={() => setSelectedUser(selectedUser === user.id ? null : user.id)}
                className="text-green-600 hover:text-green-700 p-2 rounded-lg hover:bg-green-50"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700 mb-2">الصلاحيات الحالية:</p>
              <div className="flex flex-wrap gap-2">
                {user.roles.length === 0 ? (
                  <span className="text-sm text-gray-500">لا توجد صلاحيات</span>
                ) : (
                  user.roles.map((role) => (
                    <span
                      key={role}
                      className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                    >
                      {roleLabels[role]}
                      <button
                        onClick={() => removeRole(user.id, role)}
                        className="mr-1 hover:text-red-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {selectedUser === user.id && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm font-medium text-gray-700 mb-2">إضافة صلاحية:</p>
                <div className="grid grid-cols-2 gap-2">
                  {availableRoles
                    .filter(role => !user.roles.includes(role))
                    .map((role) => (
                      <button
                        key={role}
                        onClick={() => addRole(user.id, role)}
                        className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-green-50 hover:border-green-300 hover:text-green-700 transition-colors"
                      >
                        {roleLabels[role]}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default RoleManager;
