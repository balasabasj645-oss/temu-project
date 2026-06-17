import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import { getMyTickets } from '../api/client';
import Card from '../components/Card';
import LoadingSpinner from '../components/LoadingSpinner';
import { Ionicons } from '@expo/vector-icons';

const MyTicketsScreen = ({ navigation }) => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await getMyTickets();
      setTickets(response.data);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchTickets();
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'paid': return '#16a34a';
      case 'issued': return '#eab308';
      case 'contested': return '#f97316';
      case 'dismissed': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getTotalFine = (ticket) => {
    return ticket.violations?.reduce((sum, v) => sum + (v.fine_amount || 0), 0) || ticket.total_fine || 0;
  };

  const renderTicket = ({ item }) => (
    <TouchableOpacity onPress={() => navigation.navigate('TicketDetail', { ticketId: item.ticket_id })}>
      <Card>
        <View style={styles.ticketHeader}>
          <Text style={styles.ticketNumber}>{item.ticket_number}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>
        
        <View style={styles.ticketBody}>
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={16} color="#6b7280" />
            <Text style={styles.detailText}>
              {item.violator?.firstname} {item.violator?.lastname}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="car-outline" size={16} color="#6b7280" />
            <Text style={styles.detailText}>{item.vehicle?.platenumber}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="alert-circle-outline" size={16} color="#6b7280" />
            <Text style={styles.detailText}>
              {item.violations?.[0]?.violation_type?.violation_name || 'Multiple violations'}
              {item.violations?.length > 1 && ` +${item.violations.length - 1} more`}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={16} color="#6b7280" />
            <Text style={styles.detailText}>{item.location}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={16} color="#6b7280" />
            <Text style={styles.detailText}>
              {new Date(item.violation_datetime).toLocaleString()}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="cash-outline" size={16} color="#6b7280" />
            <Text style={[styles.detailText, styles.fineText]}>₱{getTotalFine(item).toLocaleString()}</Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <View style={styles.container}>
      {tickets.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={64} color="#d1d5db" />
          <Text style={styles.emptyText}>No tickets issued yet</Text>
          <Text style={styles.emptySubtext}>Go to Encode Violation to issue your first ticket</Text>
        </View>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item) => item.ticket_id.toString()}
          renderItem={renderTicket}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  listContent: { padding: 16 },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  ticketNumber: { fontSize: 16, fontWeight: '600', color: '#1f2937', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  ticketBody: { gap: 8 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailText: { fontSize: 14, color: '#4b5563' },
  fineText: { color: '#dc2626', fontWeight: '600' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyText: { fontSize: 18, fontWeight: '500', color: '#9ca3af', marginTop: 16 },
  emptySubtext: { fontSize: 14, color: '#d1d5db', textAlign: 'center', marginTop: 8 },
});

export default MyTicketsScreen;