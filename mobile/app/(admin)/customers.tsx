import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Header,
  Input,
  LoadingState,
  Screen,
} from '../../components/UI';
import { Colors, Typography } from '../../constants/theme';
import { api, extractErrorMessage } from '../../services/api';
import { User } from '../../types';

export default function AdminCustomerManagementScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCustomers = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/users', {
        params: { role: 'customer', ...(search.trim() ? { search: search.trim() } : {}) },
      });
      setUsers(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const toggleActive = async (id: string) => {
    try {
      await api.patch(`/admin/users/${id}/toggle-active`);
      loadCustomers();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Screen>
      <Header title="Customer Management" showBack />
      <Input placeholder="Search customers..." value={search} onChangeText={setSearch} />
      <ErrorBanner message={error} onRetry={loadCustomers} />

      {loading ? (
        <LoadingState message="Loading customers..." />
      ) : users.length === 0 ? (
        <EmptyState title="No customers found" />
      ) : (
        users.map((u) => (
          <Card key={u._id || u.id}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{u.name}</Text>
                <Text style={styles.meta}>{u.email}</Text>
                <Text style={styles.meta}>{u.phone} · {u.city}</Text>
              </View>
              <Badge
                label={u.isActive !== false ? 'Active' : 'Disabled'}
                tone={u.isActive !== false ? 'success' : 'danger'}
              />
            </View>
            <Button
              title={u.isActive !== false ? 'Deactivate' : 'Activate'}
              variant="outline"
              onPress={() => toggleActive((u._id || u.id) as string)}
              style={{ marginTop: 10, paddingVertical: 8 }}
            />
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontFamily: Typography.serif, fontSize: 16, fontWeight: '700', color: Colors.text },
  meta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
});
