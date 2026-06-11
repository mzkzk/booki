import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '@/lib/api';
import { AdminLayout } from '@/components/admin/AdminLayout';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Search, Loader2, Edit, Power, Trash2, Shield, User } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { formatDate } from '@/lib/utils';
import type { User as UserType } from '@/types';

export default function UsersPage() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<UserType[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  // Edit Modal
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', password: '' });
  
  // Delete Modal
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserType | null>(null);

  const { toast } = useToast();

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users', { params: { search } });
      setUsers(data);
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: t('toast.error', { defaultValue: 'Failed to load users' }),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 500); // Debounce search
    return () => clearTimeout(timer);
  }, [search]);

  const toggleUserStatus = async (user: UserType) => {
    if (user.role === 'ADMIN') {
      toast({
        title: t('toast.error'),
        description: t('users.cannot_deactivate_admin', { defaultValue: 'Cannot deactivate an admin' }),
        variant: 'destructive'
      });
      return;
    }
    
    try {
      await api.put(`/users/${user.id}/status`, { isActive: !user.isActive });
      toast({ title: t('toast.success'), description: t('toast.updated', { defaultValue: 'Status updated successfully' }), variant: 'success' });
      fetchUsers();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    }
  };

  const openEditModal = (user: UserType) => {
    setEditingUser(user);
    setEditForm({ name: user.name, email: user.email, password: '' });
    setEditDialogOpen(true);
  };

  const handleEditUser = async () => {
    if (!editingUser) return;
    try {
      await api.put(`/users/${editingUser.id}`, editForm);
      toast({ title: t('toast.success'), description: t('toast.updated', { defaultValue: 'User updated successfully' }), variant: 'success' });
      setEditDialogOpen(false);
      fetchUsers();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    }
  };

  const confirmDelete = (user: UserType) => {
    if (user.role === 'ADMIN') {
      toast({
        title: t('toast.error'),
        description: t('users.cannot_delete_admin', { defaultValue: 'Cannot delete an admin' }),
        variant: 'destructive'
      });
      return;
    }
    setUserToDelete(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      await api.delete(`/users/${userToDelete.id}`);
      toast({ title: t('toast.success'), description: t('toast.deleted', { defaultValue: 'User deleted successfully' }), variant: 'success' });
      fetchUsers();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    } finally {
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    }
  };

  return (
    <AdminLayout title={t('users.title', { defaultValue: 'Users Management' })}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('users.search', { defaultValue: 'Search by name or email...' })}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pr-10"
              dir="rtl"
            />
          </div>
        </div>

        <div className="rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('users.user', { defaultValue: 'User' })}</TableHead>
                <TableHead>{t('users.role', { defaultValue: 'Role' })}</TableHead>
                <TableHead>{t('users.status', { defaultValue: 'Status' })}</TableHead>
                <TableHead>{t('users.date', { defaultValue: 'Joined Date' })}</TableHead>
                <TableHead className="text-end">{t('users.actions', { defaultValue: 'Actions' })}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <div className="flex items-center justify-center">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    {t('users.no_users', { defaultValue: 'No users found' })}
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          {user.role === 'ADMIN' ? (
                            <Shield className="h-5 w-5 text-primary" />
                          ) : (
                            <User className="h-5 w-5 text-primary" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{user.name}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.isActive ? 'success' : 'destructive'} className={user.isActive ? 'bg-green-500/10 text-green-500' : ''}>
                        {user.isActive ? t('users.active', { defaultValue: 'Active' }) : t('users.inactive', { defaultValue: 'Inactive' })}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {formatDate(user.createdAt || new Date().toISOString())}
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => openEditModal(user)}
                          title={t('common.edit', { defaultValue: 'Edit' })}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={user.isActive ? "outline" : "default"}
                          size="icon"
                          onClick={() => toggleUserStatus(user)}
                          disabled={user.role === 'ADMIN'}
                          title={user.isActive ? t('users.deactivate', { defaultValue: 'Deactivate' }) : t('users.activate', { defaultValue: 'Activate' })}
                          className={!user.isActive ? 'bg-green-600 hover:bg-green-700' : 'text-destructive hover:text-destructive'}
                        >
                          <Power className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => confirmDelete(user)}
                          disabled={user.role === 'ADMIN'}
                          title={t('common.delete', { defaultValue: 'Delete' })}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Edit User Modal */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.edit_user', { defaultValue: 'Edit User' })}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t('auth.fullName', { defaultValue: 'Full Name' })}</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('auth.email', { defaultValue: 'Email' })}</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('auth.password', { defaultValue: 'New Password (Optional)' })}</Label>
              <Input
                type="password"
                placeholder="******"
                value={editForm.password}
                onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">{t('users.password_hint', { defaultValue: 'Leave blank to keep current password' })}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              {t('common.cancel', { defaultValue: 'Cancel' })}
            </Button>
            <Button onClick={handleEditUser}>
              {t('common.save', { defaultValue: 'Save Changes' })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('users.delete_confirm_title', { defaultValue: 'Delete User?' })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('users.delete_confirm_desc', { defaultValue: 'This will permanently delete the user account, wallet, and all related data. This action cannot be undone.' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel', { defaultValue: 'Cancel' })}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t('common.delete', { defaultValue: 'Delete' })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
