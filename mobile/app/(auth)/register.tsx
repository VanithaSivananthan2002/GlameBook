import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Chip, ErrorBanner, Header, Input, Screen } from '../../components/UI';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { extractErrorMessage } from '../../services/api';

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();

  const [role, setRole] = useState<'customer' | 'artist'>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Colombo');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [studioAddress, setStudioAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');
    if (!name.trim() || !email.trim() || !phone.trim() || password.length < 6) {
      setError('Please fill name, email, phone, and a password of at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const user = await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
        role,
        city: city.trim(),
        address: address.trim(),
        ...(role === 'artist'
          ? {
              bio: bio.trim(),
              studioAddress: studioAddress.trim() || address.trim(),
            }
          : {}),
      });

      if (user.role === 'artist') {
        router.replace('/(artist)');
      } else {
        router.replace('/(customer)');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header
        title="Create Account"
        subtitle="Join GlamBook as a customer or beauty artist"
        showBack
      />

      <View style={styles.roleRow}>
        <Chip label="I'm a Customer" active={role === 'customer'} onPress={() => setRole('customer')} />
        <Chip label="I'm a Beauty Artist" active={role === 'artist'} onPress={() => setRole('artist')} />
      </View>

      <Card>
        <ErrorBanner message={error} />

        <Input label="Full Name" placeholder="e.g. Kavya Silva" value={name} onChangeText={setName} />
        <Input
          label="Email Address"
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          label="Phone Number"
          placeholder="+94 77 123 4567"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />
        <Input label="City / District" placeholder="Colombo" value={city} onChangeText={setCity} />
        <Input label="Address" placeholder="Street & area" value={address} onChangeText={setAddress} />

        {role === 'artist' ? (
          <>
            <Input
              label="Studio Address"
              placeholder="Where studio appointments are hosted"
              value={studioAddress}
              onChangeText={setStudioAddress}
            />
            <Input
              label="Artist Bio & Specialties"
              placeholder="Tell brides & clients about your experience"
              multiline
              value={bio}
              onChangeText={setBio}
            />
          </>
        ) : null}

        <Input
          label="Password"
          placeholder="Minimum 6 characters"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Button
          title={role === 'artist' ? 'Register as Artist' : 'Create Customer Account'}
          onPress={handleRegister}
          loading={loading}
        />
      </Card>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Link href="/(auth)/login" asChild>
          <Pressable>
            <Text style={styles.linkText}>Sign In</Text>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  roleRow: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  footerText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
});
