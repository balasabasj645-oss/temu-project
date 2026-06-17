import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Modal,
  FlatList,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuth } from '../contexts/AuthContext';
import {
  searchViolatorByLicense,
  searchVehicleByPlate,
  getViolations,
  createTicket,
} from '../api/client';
import Input from '../components/Input';
import Button from '../components/Button';
import Card from '../components/Card';
import { Ionicons } from '@expo/vector-icons';

const EncodeViolationScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [violations, setViolations] = useState([]);
  
  // Form state
  const [licenseSearch, setLicenseSearch] = useState('');
  const [violator, setViolator] = useState(null);
  const [plateSearch, setPlateSearch] = useState('');
  const [vehicle, setVehicle] = useState(null);
  const [selectedViolations, setSelectedViolations] = useState([]);
  const [showViolationModal, setShowViolationModal] = useState(false);
  const [location, setLocation] = useState('');
  const [violationDate, setViolationDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    loadViolations();
  }, []);

  const loadViolations = async () => {
    try {
      const response = await getViolations();
      setViolations(response.data);
    } catch (error) {
      console.error('Error loading violations:', error);
      Alert.alert('Error', 'Failed to load violations');
    }
  };

  const searchViolator = async () => {
    if (!licenseSearch) {
      Alert.alert('Error', 'Please enter license number');
      return;
    }
    
    try {
      const response = await searchViolatorByLicense(licenseSearch);
      if (response.data.length > 0) {
        setViolator(response.data[0]);
        Alert.alert('Success', 'Violator found!');
      } else {
        Alert.alert('Not Found', 'No violator found. Click "Create New Violator" to add.');
        setViolator(null);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to search violator');
    }
  };

  const searchVehicle = async () => {
    if (!plateSearch) {
      Alert.alert('Error', 'Please enter plate number');
      return;
    }
    
    try {
      const response = await searchVehicleByPlate(plateSearch);
      if (response.data.length > 0) {
        setVehicle(response.data[0]);
        Alert.alert('Success', 'Vehicle found!');
      } else {
        Alert.alert('Not Found', 'No vehicle found. Click "Create New Vehicle" to add.');
        setVehicle(null);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to search vehicle');
    }
  };

  const toggleViolation = (violation) => {
    const exists = selectedViolations.find(v => v.violation_id === violation.violation_id);
    if (exists) {
      setSelectedViolations(selectedViolations.filter(v => v.violation_id !== violation.violation_id));
    } else {
      setSelectedViolations([...selectedViolations, violation]);
    }
  };

  const removeViolation = (violationId) => {
    setSelectedViolations(selectedViolations.filter(v => v.violation_id !== violationId));
  };

  const getTotalFine = () => {
    return selectedViolations.reduce((total, v) => total + (parseFloat(v.fine_amount) || 0), 0);
  };

  const handleCreateViolator = () => {
    navigation.navigate('CreateViolator', {
      onViolatorCreated: (newViolator) => {
        setViolator(newViolator);
        setLicenseSearch(newViolator.license);
        Alert.alert('Success', 'Violator added and selected!');
      }
    });
  };

  const handleCreateVehicle = () => {
    navigation.navigate('CreateVehicle', {
      onVehicleCreated: (newVehicle) => {
        setVehicle(newVehicle);
        setPlateSearch(newVehicle.platenumber);
        Alert.alert('Success', 'Vehicle added and selected!');
      }
    });
  };

  const formatDateTimeToSQL = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    setShowTimePicker(false);
    
    if (event.type === 'set' && selectedDate) {
      const newDate = new Date(violationDate);
      if (showDatePicker) {
        newDate.setFullYear(selectedDate.getFullYear());
        newDate.setMonth(selectedDate.getMonth());
        newDate.setDate(selectedDate.getDate());
      } else if (showTimePicker) {
        newDate.setHours(selectedDate.getHours());
        newDate.setMinutes(selectedDate.getMinutes());
      }
      setViolationDate(newDate);
    }
  };

  const handleSubmit = async () => {
    if (!violator) {
      Alert.alert('Error', 'Please search and select a violator');
      return;
    }
    if (!vehicle) {
      Alert.alert('Error', 'Please search and select a vehicle');
      return;
    }
    if (selectedViolations.length === 0) {
      Alert.alert('Error', 'Please select at least one violation');
      return;
    }
    if (!location) {
      Alert.alert('Error', 'Please enter location');
      return;
    }

    setLoading(true);
    try {
      const violationIds = selectedViolations.map(v => v.violation_id);
      
      await createTicket({
        violator_id: violator.violator_id,
        vehicle_id: vehicle.vehicle_id,
        violation_ids: violationIds,
        location: location,
        violation_datetime: formatDateTimeToSQL(violationDate),
        remarks: remarks,
      });
      
      Alert.alert('Success', `Ticket created successfully!\nTotal Fine: ₱${getTotalFine().toLocaleString()}`, [
        { text: 'OK', onPress: () => {
          setViolator(null);
          setVehicle(null);
          setSelectedViolations([]);
          setLocation('');
          setRemarks('');
          setLicenseSearch('');
          setPlateSearch('');
          navigation.goBack();
        }}
      ]);
    } catch (error) {
      console.error('Error:', error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Failed to create ticket');
    } finally {
      setLoading(false);
    }
  };

  const renderViolationItem = ({ item }) => {
    const isSelected = selectedViolations.find(v => v.violation_id === item.violation_id);
    return (
      <TouchableOpacity
        style={[styles.modalItem, isSelected && styles.modalItemSelected]}
        onPress={() => toggleViolation(item)}
      >
        <View style={styles.modalItemContent}>
          <Text style={styles.modalItemName}>{item.violation_name}</Text>
          <Text style={styles.modalItemFine}>₱{item.fine_amount?.toLocaleString()}</Text>
        </View>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={24} color="#2563eb" />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Encode Violation</Text>
        <Text style={styles.subtitle}>Issue a new traffic ticket</Text>
      </View>

      {/* Violator Section */}
      <Card>
        <Text style={styles.sectionTitle}>1. Violator Information</Text>
        <View style={styles.searchRow}>
          <View style={styles.searchInput}>
            <Input
              placeholder="Search by License Number"
              value={licenseSearch}
              onChangeText={setLicenseSearch}
            />
          </View>
          <TouchableOpacity style={styles.searchButton} onPress={searchViolator}>
            <Ionicons name="search" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
        
        {!violator && (
          <TouchableOpacity style={styles.createButton} onPress={handleCreateViolator}>
            <Ionicons name="person-add-outline" size={20} color="#2563eb" />
            <Text style={styles.createButtonText}>Create New Violator</Text>
          </TouchableOpacity>
        )}
        
        {violator && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.resultName}>
                {violator.firstname} {violator.middlename} {violator.lastname}
              </Text>
              <TouchableOpacity onPress={() => setViolator(null)}>
                <Ionicons name="close-circle" size={24} color="#ef4444" />
              </TouchableOpacity>
            </View>
            <Text style={styles.resultDetail}>License: {violator.license}</Text>
            <Text style={styles.resultDetail}>Expiry: {new Date(violator.expiry).toLocaleDateString()}</Text>
          </View>
        )}
      </Card>

      {/* Vehicle Section */}
      <Card>
        <Text style={styles.sectionTitle}>2. Vehicle Information</Text>
        <View style={styles.searchRow}>
          <View style={styles.searchInput}>
            <Input
              placeholder="Search by Plate Number"
              value={plateSearch}
              onChangeText={setPlateSearch}
            />
          </View>
          <TouchableOpacity style={styles.searchButton} onPress={searchVehicle}>
            <Ionicons name="search" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
        
        {!vehicle && (
          <TouchableOpacity style={styles.createButton} onPress={handleCreateVehicle}>
            <Ionicons name="car-sport-outline" size={20} color="#2563eb" />
            <Text style={styles.createButtonText}>Create New Vehicle</Text>
          </TouchableOpacity>
        )}
        
        {vehicle && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.resultName}>{vehicle.platenumber}</Text>
              <TouchableOpacity onPress={() => setVehicle(null)}>
                <Ionicons name="close-circle" size={24} color="#ef4444" />
              </TouchableOpacity>
            </View>
            <Text style={styles.resultDetail}>Owner: {vehicle.owner}</Text>
            <Text style={styles.resultDetail}>
              {vehicle.make} {vehicle.model} ({vehicle.color})
            </Text>
          </View>
        )}
      </Card>

      {/* Violation Details */}
      <Card>
        <Text style={styles.sectionTitle}>3. Violation Details</Text>
        
        <TouchableOpacity style={styles.selectViolationButton} onPress={() => setShowViolationModal(true)}>
          <Ionicons name="add-circle-outline" size={24} color="#2563eb" />
          <Text style={styles.selectViolationText}>Select Violations</Text>
        </TouchableOpacity>
        
        {selectedViolations.length > 0 && (
          <View style={styles.selectedViolationsContainer}>
            <Text style={styles.selectedViolationsTitle}>Selected Violations:</Text>
            {selectedViolations.map((violation) => (
              <View key={violation.violation_id} style={styles.selectedViolationItem}>
                <View style={styles.selectedViolationInfo}>
                  <Text style={styles.selectedViolationName}>{violation.violation_name}</Text>
                  <Text style={styles.selectedViolationFine}>₱{violation.fine_amount?.toLocaleString()}</Text>
                </View>
                <TouchableOpacity onPress={() => removeViolation(violation.violation_id)}>
                  <Ionicons name="trash-outline" size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))}
            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Total Fine:</Text>
              <Text style={styles.totalAmount}>₱{getTotalFine().toLocaleString()}</Text>
            </View>
          </View>
        )}
        
        <Input
          label="Location"
          placeholder="Where did the violation occur?"
          value={location}
          onChangeText={setLocation}
        />
        
        <Text style={styles.label}>Date & Time</Text>
        <View style={styles.datetimeRow}>
          <TouchableOpacity
            style={styles.datetimeButton}
            onPress={() => {
              setShowDatePicker(true);
              setShowTimePicker(false);
            }}
          >
            <Ionicons name="calendar-outline" size={20} color="#6b7280" />
            <Text style={styles.datetimeText}>
              {violationDate.toLocaleDateString()}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.datetimeButton}
            onPress={() => {
              setShowTimePicker(true);
              setShowDatePicker(false);
            }}
          >
            <Ionicons name="time-outline" size={20} color="#6b7280" />
            <Text style={styles.datetimeText}>
              {violationDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </TouchableOpacity>
        </View>
        
        {showDatePicker && (
          <DateTimePicker value={violationDate} mode="date" display="default" onChange={onDateChange} />
        )}
        
        {showTimePicker && (
          <DateTimePicker value={violationDate} mode="time" display="default" onChange={onDateChange} />
        )}
        
        <Input
          label="Remarks (Optional)"
          placeholder="Additional notes"
          value={remarks}
          onChangeText={setRemarks}
          multiline
        />
      </Card>

      <Button
        title={`Issue Ticket ${selectedViolations.length > 0 ? `(₱${getTotalFine().toLocaleString()})` : ''}`}
        onPress={handleSubmit}
        loading={loading}
        style={styles.submitButton}
      />

      {/* Violation Selection Modal */}
      <Modal visible={showViolationModal} transparent={true} animationType="slide" onRequestClose={() => setShowViolationModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Violations</Text>
              <TouchableOpacity onPress={() => setShowViolationModal(false)}>
                <Ionicons name="close" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={violations}
              keyExtractor={(item) => item.violation_id.toString()}
              renderItem={renderViolationItem}
              style={{ maxHeight: 400 }}
            />
            
            <View style={styles.modalFooter}>
              <Button title="Done" onPress={() => setShowViolationModal(false)} style={styles.modalDoneButton} />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1f2937' },
  subtitle: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1f2937', marginBottom: 16 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1 },
  searchButton: { backgroundColor: '#2563eb', width: 48, height: 48, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  createButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, paddingVertical: 10, borderWidth: 1, borderColor: '#2563eb', borderStyle: 'dashed', borderRadius: 8, backgroundColor: '#eff6ff' },
  createButtonText: { fontSize: 14, fontWeight: '500', color: '#2563eb' },
  resultCard: { backgroundColor: '#eff6ff', padding: 12, borderRadius: 8, marginTop: 12 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  resultName: { fontSize: 16, fontWeight: '600', color: '#1e3a8a' },
  resultDetail: { fontSize: 14, color: '#3b82f6', marginTop: 2 },
  selectViolationButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: '#2563eb', borderStyle: 'dashed', borderRadius: 8, padding: 12, marginBottom: 16, backgroundColor: '#eff6ff' },
  selectViolationText: { fontSize: 16, fontWeight: '500', color: '#2563eb' },
  selectedViolationsContainer: { marginBottom: 16, padding: 12, backgroundColor: '#f0fdf4', borderRadius: 8 },
  selectedViolationsTitle: { fontSize: 14, fontWeight: '600', color: '#166534', marginBottom: 8 },
  selectedViolationItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#dcfce7' },
  selectedViolationInfo: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectedViolationName: { fontSize: 14, color: '#1f2937', flex: 1 },
  selectedViolationFine: { fontSize: 14, fontWeight: '500', color: '#16a34a' },
  totalContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#dcfce7' },
  totalLabel: { fontSize: 16, fontWeight: '600', color: '#1f2937' },
  totalAmount: { fontSize: 18, fontWeight: 'bold', color: '#2563eb' },
  label: { fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#374151' },
  datetimeRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  datetimeButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingVertical: 10, backgroundColor: '#ffffff' },
  datetimeText: { fontSize: 14, color: '#1f2937' },
  submitButton: { marginHorizontal: 20, marginBottom: 40 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { backgroundColor: '#ffffff', borderRadius: 12, width: '90%', maxHeight: '80%', overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#1f2937' },
  modalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  modalItemSelected: { backgroundColor: '#eff6ff' },
  modalItemContent: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalItemName: { fontSize: 14, color: '#1f2937', flex: 1 },
  modalItemFine: { fontSize: 14, fontWeight: '500', color: '#16a34a' },
  modalFooter: { padding: 16, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  modalDoneButton: { backgroundColor: '#2563eb' },
});

export default EncodeViolationScreen;