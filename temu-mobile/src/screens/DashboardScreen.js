import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Platform,
  ActivityIndicator
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { getMyTickets, getTodayAttendance } from '../api/client';
import Card from '../components/Card';
import Button from '../components/Button';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/client';

const DashboardScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [ticketCount, setTicketCount] = useState(0);
  const [recentTickets, setRecentTickets] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch tickets and attendance with error handling
      const ticketsPromise = getMyTickets();
      const attendancePromise = getTodayAttendance().catch(error => {
        // Handle 404 as null (no attendance record for today)
        if (error.response?.status === 404) {
          console.log('No attendance record found for today');
          return { data: null };
        }
        // Handle network errors
        if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
          console.log('Network error, using null for attendance');
          return { data: null };
        }
        // Re-throw other errors
        throw error;
      });
      
      const [ticketsRes, attendanceRes] = await Promise.all([
        ticketsPromise,
        attendancePromise
      ]);
      
      setTicketCount(ticketsRes.data.length);
      setRecentTickets(ticketsRes.data.slice(0, 5));
      setTodayAttendance(attendanceRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', onPress: () => logout() },
    ]);
  };

  const menuItems = [
    {
      title: 'Encode Violation',
      icon: 'create-outline',
      color: '#2563eb',
      description: 'Issue new traffic ticket',
      onPress: () => navigation.navigate('EncodeViolation'),
    },
    {
      title: 'My Tickets',
      icon: 'ticket-outline',
      color: '#16a34a',
      description: 'View issued tickets',
      onPress: () => navigation.navigate('MyTickets'),
    },
    {
      title: 'Attendance',
      icon: 'calendar-outline',
      color: '#8b5cf6',
      description: 'Time in / Time out',
      onPress: () => navigation.navigate('Attendance'),
    },
  ];

  const getStatusColor = (status) => {
    switch(status) {
      case 'present': return '#16a34a';
      case 'late': return '#eab308';
      case 'absent': return '#ef4444';
      default: return '#6b7280';
    }
  };

  // Helper function to safely format time
  const formatTime = (datetime) => {
    if (!datetime) return '—';
    try {
      return new Date(datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
      return '—';
    }
  };

  // Helper to safely get status display
  const getAttendanceStatus = () => {
    if (!todayAttendance) return 'Not Started';
    if (todayAttendance.time_in && !todayAttendance.time_out) return 'In Progress';
    if (todayAttendance.time_in && todayAttendance.time_out) return 'Completed';
    return 'Not Started';
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 10 }}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Welcome back,</Text>
          <Text style={styles.name}>
            {user?.firstname} {user?.lastname}
          </Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{user?.role?.toUpperCase()}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color="#ef4444" />
        </TouchableOpacity>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <View style={styles.statContent}>
            <View style={[styles.statIcon, { backgroundColor: '#2563eb' }]}>
              <Ionicons name="document-text-outline" size={24} color="#ffffff" />
            </View>
            <View>
              <Text style={styles.statNumber}>{ticketCount}</Text>
              <Text style={styles.statLabel}>Total Tickets</Text>
            </View>
          </View>
        </Card>

        <Card style={styles.statCard}>
          <View style={styles.statContent}>
            <View style={[styles.statIcon, { backgroundColor: '#8b5cf6' }]}>
              <Ionicons name="calendar-outline" size={24} color="#ffffff" />
            </View>
            <View>
              <Text style={styles.statNumber}>
                {todayAttendance?.time_in ? (todayAttendance?.time_out ? '✓' : '⏳') : '✗'}
              </Text>
              <Text style={styles.statLabel}>Today's Status</Text>
            </View>
          </View>
        </Card>
      </View>

      {/* Today's Attendance Summary - Handles null properly */}
      <Card style={styles.attendanceCard}>
        <Text style={styles.sectionTitle}>Today's Attendance</Text>
        
        {!todayAttendance ? (
          // Show when no attendance record exists
          <View style={styles.noAttendanceContainer}>
            <Ionicons name="calendar-outline" size={48} color="#d1d5db" />
            <Text style={styles.noAttendanceText}>No attendance record for today</Text>
            <Text style={styles.noAttendanceSubtext}>Tap "Attendance" to time in</Text>
            <TouchableOpacity 
              style={styles.goToAttendanceButton}
              onPress={() => navigation.navigate('Attendance')}
            >
              <Text style={styles.goToAttendanceText}>Go to Attendance →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          // Show when attendance record exists
          <View style={styles.attendanceRow}>
            <View style={styles.attendanceItem}>
              <Ionicons name="log-in-outline" size={20} color="#6b7280" />
              <Text style={styles.attendanceLabel}>Time In:</Text>
              <Text style={styles.attendanceValue}>
                {formatTime(todayAttendance?.time_in)}
              </Text>
            </View>
            <View style={styles.attendanceItem}>
              <Ionicons name="log-out-outline" size={20} color="#6b7280" />
              <Text style={styles.attendanceLabel}>Time Out:</Text>
              <Text style={styles.attendanceValue}>
                {formatTime(todayAttendance?.time_out)}
              </Text>
            </View>
            {todayAttendance?.status && (
              <View style={styles.attendanceItem}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#6b7280" />
                <Text style={styles.attendanceLabel}>Status:</Text>
                <Text style={[styles.attendanceValue, { color: getStatusColor(todayAttendance.status) }]}>
                  {todayAttendance.status.toUpperCase()}
                </Text>
              </View>
            )}
          </View>
        )}
      </Card>

      {/* Menu Grid */}
      <View style={styles.menuGrid}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.menuItem, { backgroundColor: `${item.color}10` }]}
            onPress={item.onPress}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIcon, { backgroundColor: item.color }]}>
              <Ionicons name={item.icon} size={28} color="#ffffff" />
            </View>
            <Text style={styles.menuTitle}>{item.title}</Text>
            <Text style={styles.menuDescription}>{item.description}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Recent Tickets */}
      {recentTickets.length > 0 && (
        <Card>
          <View style={styles.recentHeader}>
            <Text style={styles.sectionTitle}>Recent Tickets</Text>
            <TouchableOpacity onPress={() => navigation.navigate('MyTickets')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {recentTickets.map((ticket) => (
            <TouchableOpacity
              key={ticket.ticket_id}
              style={styles.ticketItem}
              onPress={() => navigation.navigate('TicketDetail', { ticketId: ticket.ticket_id })}
            >
              <View>
                <Text style={styles.ticketNumber}>{ticket.ticket_number}</Text>
                <Text style={styles.ticketViolation}>
                  {ticket.violations?.[0]?.violation_type?.violation_name || ticket.violation?.violation_name || 'Violation'}
                </Text>
                <Text style={styles.ticketLocation}>{ticket.location}</Text>
              </View>
              <View style={styles.ticketStatus}>
                <Text
                  style={[
                    styles.statusText,
                    ticket.status === 'paid' && styles.statusPaid,
                    ticket.status === 'issued' && styles.statusIssued,
                    ticket.status === 'contested' && styles.statusContested,
                  ]}
                >
                  {ticket.status?.toUpperCase()}
                </Text>
                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
              </View>
            </TouchableOpacity>
          ))}
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#ffffff',
  },
  welcome: {
    fontSize: 14,
    color: '#6b7280',
  },
  name: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  roleBadge: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#4338ca',
  },
  logoutButton: {
    padding: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    padding: 16,
  },
  statContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  attendanceCard: {
    marginHorizontal: 16,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  attendanceRow: {
    gap: 8,
  },
  attendanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attendanceLabel: {
    fontSize: 14,
    color: '#6b7280',
    width: 70,
  },
  attendanceValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
  },
  noAttendanceContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noAttendanceText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6b7280',
    marginTop: 12,
  },
  noAttendanceSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  goToAttendanceButton: {
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#8b5cf6',
    borderRadius: 8,
  },
  goToAttendanceText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
  },
  menuItem: {
    width: '31%',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  menuIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  menuTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1f2937',
    textAlign: 'center',
  },
  menuDescription: {
    fontSize: 10,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 2,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAllText: {
    fontSize: 12,
    color: '#2563eb',
  },
  ticketItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  ticketNumber: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  ticketViolation: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  ticketLocation: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 2,
  },
  ticketStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusPaid: {
    color: '#16a34a',
  },
  statusIssued: {
    color: '#eab308',
  },
  statusContested: {
    color: '#f97316',
  },
});

export default DashboardScreen;