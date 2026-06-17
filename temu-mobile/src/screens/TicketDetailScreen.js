import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Platform,
  Modal,
  Share,
} from 'react-native';
import { getTicket } from '../api/client';
import Card from '../components/Card';
import LoadingSpinner from '../components/LoadingSpinner';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';

const TicketDetailScreen = ({ route }) => {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showQRModal, setShowQRModal] = useState(false);
  const ticketId = route?.params?.ticketId;

  useEffect(() => {
    if (!ticketId) {
      Alert.alert('Error', 'No ticket ID provided');
      setLoading(false);
      return;
    }
    fetchTicket();
  }, [ticketId]);

  const fetchTicket = async () => {
    try {
      const response = await getTicket(ticketId);
      setTicket(response.data);
    } catch (error) {
      console.error('Error fetching ticket:', error);
      Alert.alert('Error', 'Failed to load ticket details');
    } finally {
      setLoading(false);
    }
  };

  const handleSharePDF = async () => {
    try {
      // Create ticket data string to share
      const ticketData = `
TEMU Traffic Ticket
═══════════════════════════
Ticket Number: ${ticket.ticket_number}
Status: ${ticket.status?.toUpperCase()}
═══════════════════════════

VIOLATOR INFORMATION
───────────────────
Name: ${ticket.violator?.firstname} ${ticket.violator?.lastname}
License: ${ticket.violator?.license}
Expiry: ${new Date(ticket.violator?.expiry).toLocaleDateString()}

VEHICLE INFORMATION
───────────────────
Plate Number: ${ticket.vehicle?.platenumber}
Owner: ${ticket.vehicle?.owner}
Make/Model: ${ticket.vehicle?.make} ${ticket.vehicle?.model}

VIOLATION DETAILS
───────────────────
${ticket.violations?.map((v, i) => `${i + 1}. ${v.violation_type?.violation_name} - ₱${v.fine_amount?.toLocaleString()}`).join('\n')}

Total Fine: ₱${getTotalFine().toLocaleString()}
Location: ${ticket.location}
Date & Time: ${new Date(ticket.violation_datetime).toLocaleString()}

ENFORCER
───────────────────
Name: ${ticket.enforcer?.firstname} ${ticket.enforcer?.lastname}
Email: ${ticket.enforcer?.email}

═══════════════════════════
Official TEMU Traffic System
      `;
      
      await Share.share({
        message: ticketData,
        title: `Ticket ${ticket.ticket_number}`,
      });
    } catch (error) {
      console.error('Error sharing ticket:', error);
      Alert.alert('Error', 'Failed to share ticket');
    }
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

  const getTotalFine = () => {
    return ticket?.violations?.reduce((sum, v) => sum + (v.fine_amount || 0), 0) || 0;
  };

  // Generate QR Code value (ticket details)
  const getQRCodeValue = () => {
    if (!ticket) return '';
    return JSON.stringify({
      ticket_number: ticket.ticket_number,
      violator: `${ticket.violator?.firstname} ${ticket.violator?.lastname}`,
      plate_number: ticket.vehicle?.platenumber,
      total_fine: getTotalFine(),
      status: ticket.status,
      date: ticket.violation_datetime,
      location: ticket.location,
    });
  };

  if (loading) return <LoadingSpinner />;

  if (!ticket) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#ef4444" />
        <Text style={styles.errorText}>Ticket not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.buttonRow}>
        <TouchableOpacity style={[styles.actionButton, styles.qrButton]} onPress={() => setShowQRModal(true)}>
          <Ionicons name="qr-code-outline" size={24} color="#ffffff" />
          <Text style={styles.actionButtonText}>QR Code</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionButton, styles.pdfButton]} onPress={handleSharePDF}>
          <Ionicons name="share-outline" size={24} color="#ffffff" />
          <Text style={styles.actionButtonText}>Share Ticket</Text>
        </TouchableOpacity>
      </View>

      <Card>
        <View style={styles.header}>
          <Text style={styles.label}>Ticket Number</Text>
          <Text style={styles.ticketNumber}>{ticket.ticket_number}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(ticket.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(ticket.status) }]}>
              {ticket.status.toUpperCase()}
            </Text>
          </View>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>
          <Ionicons name="person-outline" size={18} color="#2563eb" /> Violator Information
        </Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Full Name:</Text>
          <Text style={styles.infoValue}>
            {ticket.violator?.firstname} {ticket.violator?.middlename} {ticket.violator?.lastname}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>License Number:</Text>
          <Text style={styles.infoValue}>{ticket.violator?.license}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>License Expiry:</Text>
          <Text style={styles.infoValue}>{ticket.violator?.expiry ? new Date(ticket.violator.expiry).toLocaleDateString() : '—'}</Text>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>
          <Ionicons name="car-outline" size={18} color="#2563eb" /> Vehicle Information
        </Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Plate Number:</Text>
          <Text style={styles.infoValue}>{ticket.vehicle?.platenumber}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Owner:</Text>
          <Text style={styles.infoValue}>{ticket.vehicle?.owner}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Make & Model:</Text>
          <Text style={styles.infoValue}>{ticket.vehicle?.make} {ticket.vehicle?.model}</Text>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>
          <Ionicons name="alert-circle-outline" size={18} color="#2563eb" /> Violation Details
        </Text>
        {ticket.violations?.map((violation, index) => (
          <View key={index} style={styles.violationItem}>
            <View style={styles.violationHeader}>
              <Text style={styles.violationName}>{violation.violation_type?.violation_name}</Text>
              <Text style={styles.violationFine}>₱{violation.fine_amount?.toLocaleString()}</Text>
            </View>
            {violation.violation_type?.description && (
              <Text style={styles.violationDesc}>{violation.violation_type.description}</Text>
            )}
          </View>
        ))}
        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Total Fine:</Text>
          <Text style={styles.totalAmount}>₱{getTotalFine().toLocaleString()}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Location:</Text>
          <Text style={styles.infoValue}>{ticket.location}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Date & Time:</Text>
          <Text style={styles.infoValue}>{new Date(ticket.violation_datetime).toLocaleString()}</Text>
        </View>
        {ticket.remarks && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Remarks:</Text>
            <Text style={styles.infoValue}>{ticket.remarks}</Text>
          </View>
        )}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>
          <Ionicons name="shield-outline" size={18} color="#2563eb" /> Enforcer Information
        </Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Enforcer:</Text>
          <Text style={styles.infoValue}>{ticket.enforcer?.firstname} {ticket.enforcer?.lastname}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Email:</Text>
          <Text style={styles.infoValue}>{ticket.enforcer?.email}</Text>
        </View>
      </Card>

      {/* QR Code Modal */}
      <Modal
        visible={showQRModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowQRModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ticket QR Code</Text>
              <TouchableOpacity onPress={() => setShowQRModal(false)}>
                <Ionicons name="close" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.qrContainer}>
              <QRCode
                value={getQRCodeValue()}
                size={250}
                color="#000000"
                backgroundColor="#ffffff"
                logo={null}
              />
            </View>
            
            <View style={styles.qrInfo}>
              <Text style={styles.qrTicketNumber}>{ticket.ticket_number}</Text>
              <Text style={styles.qrLabel}>Scan to view ticket details</Text>
            </View>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.modalButton}
                onPress={() => {
                  setShowQRModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ef4444',
    marginTop: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  qrButton: {
    backgroundColor: '#2563eb',
  },
  pdfButton: {
    backgroundColor: '#dc2626',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  header: {
    alignItems: 'center',
  },
  label: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  ticketNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
    width: '35%',
  },
  infoValue: {
    fontSize: 14,
    color: '#1f2937',
    fontWeight: '500',
    width: '65%',
    textAlign: 'right',
  },
  violationItem: {
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  violationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  violationName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
    flex: 1,
  },
  violationFine: {
    fontSize: 14,
    fontWeight: '600',
    color: '#dc2626',
  },
  violationDesc: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '85%',
    maxWidth: 350,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  qrInfo: {
    alignItems: 'center',
    marginTop: 16,
  },
  qrTicketNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  qrLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  modalFooter: {
    marginTop: 20,
    alignItems: 'center',
  },
  modalButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default TicketDetailScreen;