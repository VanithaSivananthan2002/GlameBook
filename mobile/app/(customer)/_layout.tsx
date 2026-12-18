import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Colors } from '../../constants/theme';

export default function CustomerTabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textLight,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopColor: Colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="services/index"
        options={{
          title: 'Services',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sparkles-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="sarees/index"
        options={{
          title: 'Sarees',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="ribbon-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings/index"
        options={{
          title: 'Bookings',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={color} />
          ),
        }}
      />

      {/* Hidden nested customer routes */}
      <Tabs.Screen name="services/[id]" options={{ href: null }} />
      <Tabs.Screen name="artists/index" options={{ href: null }} />
      <Tabs.Screen name="artists/[id]" options={{ href: null }} />
      <Tabs.Screen name="artists/portfolio/[id]" options={{ href: null }} />
      <Tabs.Screen name="booking/create" options={{ href: null }} />
      <Tabs.Screen name="booking/confirmation" options={{ href: null }} />
      <Tabs.Screen name="sarees/[id]" options={{ href: null }} />
      <Tabs.Screen name="sarees/reserve/[id]" options={{ href: null }} />
      <Tabs.Screen name="sarees/checkout/[id]" options={{ href: null }} />
      <Tabs.Screen name="packages/index" options={{ href: null }} />
      <Tabs.Screen name="packages/[id]" options={{ href: null }} />
      <Tabs.Screen name="bookings/[id]" options={{ href: null }} />
      <Tabs.Screen name="rentals/index" options={{ href: null }} />
      <Tabs.Screen name="rentals/[id]" options={{ href: null }} />
    </Tabs>
  );
}
