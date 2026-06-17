import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system/legacy';
import { timeIn, timeOut, getTodayAttendance, getMyAttendanceHistory } from '../api/client';
import { Ionicons } from '@expo/vector-icons';

const AttendanceScreen = ({ navigation }) => {
  const [hasCameraPermission, setHasCameraPermission] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [location, setLocation] = useState(null);
  const [locationAddress, setLocationAddress] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    requestPermissions();
    fetchAllData();
  }, []);

  const requestPermissions = async () => {
    try {
      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      setHasCameraPermission(cameraStatus.status === 'granted');

      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const currentLocation = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High
          });
          setLocation(currentLocation);
          
          const address = await Location.reverseGeocodeAsync({
            latitude: currentLocation.coords.latitude,
            longitude: currentLocation.coords.longitude,
          });
          if (address[0]) {
            const addr = address[0];
            setLocationAddress(`${addr.street || ''}, ${addr.city || ''}, ${addr.region || ''}`);
          }
        }
      } catch (locationError) {
        console.log('Location error:', locationError.message);
      }
    } catch (error) {
      console.error('Permission error:', error);
    }
  };

  const fetchAllData = async () => {
    setError(null);
    await Promise.all([
      fetchTodayAttendance(),
      fetchAttendanceHistory()
    ]);
  };

  const fetchTodayAttendance = async () => {
    try {
      const response = await getTodayAttendance();
      setTodayAttendance(response.data);
    } catch (error) {
      if (error.response?.status === 404) {
        setTodayAttendance(null);
      } else {
        setError('Failed to load today\'s attendance');
      }
    }
  };

  const fetchAttendanceHistory = async () => {
    try {
      const response = await getMyAttendanceHistory();
      const historyData = Array.isArray(response.data) ? response.data : [];
      setAttendanceHistory(historyData);
    } catch (error) {
      if (error.response?.status !== 404) {
        setError('Failed to load attendance history');
      }
      setAttendanceHistory([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllData();
    setRefreshing(false);
  };

  // Save photo to device storage using legacy API
  const savePhotoLocally = async (base64Data, type) => {
    try {
      const date = new Date();
      const filename = `attendance_${type}_${date.getFullYear()}${date.getMonth() + 1}${date.getDate()}_${date.getTime()}.jpg`;
      const directory = `${FileSystem.documentDirectory}attendance/`;
      
      // Check if directory exists using legacy API
      const dirInfo = await FileSystem.getInfoAsync(directory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
      }
      
      const filePath = directory + filename;
      await FileSystem.writeAsStringAsync(filePath, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      console.log('Photo saved locally:', filePath);
      return filePath;
    } catch (error) {
      console.error('Error saving photo locally:', error);
      return null;
    }
  };

  // Alternative: Save to camera roll instead of custom directory
  const saveToCameraRoll = async (uri) => {
    try {
      if (Platform.OS === 'ios') {
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status !== 'granted') {
          console.log('Permission to save to camera roll denied');
          return null;
        }
      }
      const asset = await MediaLibrary.saveToLibraryAsync(uri);
      console.log('Saved to camera roll:', asset);
      return asset;
    } catch (error) {
      console.error('Error saving to camera roll:', error);
      return null;
    }
  };

  const takePicture = async (type) => {
    if (!hasCameraPermission) {
      Alert.alert('Permission Required', 'Camera permission is needed', [
        { text: 'OK', onPress: () => requestPermissions() }
      ]);
      return;
    }

    setLoading(true);
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const photo = result.assets[0];
        
        // Try to save locally (optional - continue even if fails)
        try {
          await savePhotoLocally(photo.base64, type);
        } catch (saveError) {
          console.log('Local save failed but continuing:', saveError.message);
        }
        
        setPreviewImage(photo.uri);
        
        // Get location string
        const locationStr = location && location.coords 
          ? `${location.coords.latitude},${location.coords.longitude}|${locationAddress || ''}`
          : null;
        
        setTimeout(async () => {
          setPreviewImage(null);
          await submitAttendance(photo.base64, type, locationStr);
        }, 1000);
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error('Error taking picture:', error);
      Alert.alert('Error', 'Failed to take picture');
      setLoading(false);
    }
  };

  const submitAttendance = async (photoBase64, type, locationStr) => {
    try {
      let response;
      if (type === 'in') {
        response = await timeIn(photoBase64, locationStr);
        Alert.alert('Success', `Time In recorded at ${new Date().toLocaleTimeString()}`);
      } else {
        response = await timeOut(photoBase64, locationStr);
        Alert.alert('Success', `Time Out recorded at ${new Date().toLocaleTimeString()}`);
      }
      
      await fetchAllData();
      
    } catch (error) {
      console.error('Submit error:', error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Failed to record attendance');
    } finally {
      setLoading(false);
    }
  };

  const handleTimeIn = () => {
    if (todayAttendance?.time_in) {
      Alert.alert('Already Timed In', `You already timed in at ${formatTime(todayAttendance.time_in)}`);
      return;
    }
    takePicture('in');
  };

  const handleTimeOut = () => {
    if (!todayAttendance?.time_in) {
      Alert.alert('Not Timed In', 'Please time in first');
      return;
    }
    if (todayAttendance?.time_out) {
      Alert.alert('Already Timed Out', `You already timed out at ${formatTime(todayAttendance.time_out)}`);
      return;
    }
    takePicture('out');
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'present': return '#16a34a';
      case 'late': return '#eab308';
      case 'absent': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'present': return 'Present';
      case 'late': return 'Late';
      case 'absent': return 'Absent';
      default: return status?.toUpperCase() || '—';
    }
  };

  const formatTime = (datetime) => {
    if (!datetime) return '—';
    try {
      return new Date(datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '—';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleDateString();
    } catch {
      return '—';
    }
  };

  if (hasCameraPermission === null) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {previewImage && (
        <View style={styles.previewOverlay}>
          <Image source={{ uri: previewImage }} style={styles.previewImage} />
          <View style={styles.previewTextContainer}>
            <Text style={styles.previewText}>Photo captured!</Text>
            <ActivityIndicator size="small" color="#ffffff" />
          </View>
        </View>
      )}

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Attendance Monitoring</Text>
        <Text style={styles.headerSubtitle}>Track your daily attendance</Text>
      </View>

      {locationAddress && (
        <View style={styles.locationCard}>
          <Ionicons name="location-outline" size={16} color="#6b7280" />
          <Text style={styles.locationText} numberOfLines={1}>
            📍 {locationAddress}
          </Text>
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Today's Attendance</Text>
          <View style={styles.dateBadge}>
            <Ionicons name="calendar-outline" size={12} color="#6b7280" />
            <Text style={styles.dateText}>{new Date().toLocaleDateString()}</Text>
          </View>
        </View>

        <View style={styles.timeSection}>
          <View style={styles.timeInfo}>
            <View style={styles.timeIconContainer}>
              <Ionicons name="log-in-outline" size={20} color="#2563eb" />
              <Text style={styles.timeLabel}>Time In</Text>
            </View>
            <Text style={styles.timeValue}>
              {todayAttendance?.time_in ? formatTime(todayAttendance.time_in) : '— : —'}
            </Text>
            {todayAttendance?.late_minutes > 0 && (
              <Text style={styles.lateText}>⏰ Late by {todayAttendance.late_minutes} minutes</Text>
            )}
          </View>
          <TouchableOpacity
            style={[
              styles.timeButton, 
              todayAttendance?.time_in ? styles.timeButtonDisabled : styles.timeButtonActive
            ]}
            onPress={handleTimeIn}
            disabled={!!todayAttendance?.time_in || loading}
          >
            <Text style={styles.timeButtonText}>
              {todayAttendance?.time_in ? '✅ Completed' : '📸 Time In'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        <View style={styles.timeSection}>
          <View style={styles.timeInfo}>
            <View style={styles.timeIconContainer}>
              <Ionicons name="log-out-outline" size={20} color="#ef4444" />
              <Text style={styles.timeLabel}>Time Out</Text>
            </View>
            <Text style={styles.timeValue}>
              {todayAttendance?.time_out ? formatTime(todayAttendance.time_out) : '— : —'}
            </Text>
            {todayAttendance?.overtime_minutes > 0 && (
              <Text style={styles.overtimeText}>⏰ Overtime by {todayAttendance.overtime_minutes} minutes</Text>
            )}
          </View>
          <TouchableOpacity
            style={[
              styles.timeButton,
              (!todayAttendance?.time_in || todayAttendance?.time_out) ? styles.timeButtonDisabled : styles.timeButtonActive
            ]}
            onPress={handleTimeOut}
            disabled={!todayAttendance?.time_in || !!todayAttendance?.time_out || loading}
          >
            <Text style={styles.timeButtonText}>
              {todayAttendance?.time_out ? '✅ Completed' : '📸 Time Out'}
            </Text>
          </TouchableOpacity>
        </View>

        {todayAttendance?.status && (
          <View style={[styles.statusBox, { backgroundColor: getStatusColor(todayAttendance.status) + '15' }]}>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor(todayAttendance.status) }]} />
            <Text style={[styles.statusText, { color: getStatusColor(todayAttendance.status) }]}>
              Status: {getStatusText(todayAttendance.status)}
            </Text>
          </View>
        )}

        {!todayAttendance && (
          <View style={styles.noAttendanceContainer}>
            <Ionicons name="camera-outline" size={40} color="#d1d5db" />
            <Text style={styles.noAttendanceText}>No attendance recorded today</Text>
            <Text style={styles.noAttendanceSubtext}>Tap "Time In" to take a photo and start your day</Text>
          </View>
        )}
      </View>

      <View style={styles.historyCard}>
        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>Attendance History</Text>
          <Text style={styles.historyCount}>{attendanceHistory.length} records</Text>
        </View>
        
        {attendanceHistory.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No records found</Text>
            <Text style={styles.emptySubtext}>Your attendance history will appear here</Text>
          </View>
        ) : (
          attendanceHistory.slice(0, 10).map((record) => (
            <View key={record.attendance_id} style={styles.historyItem}>
              <View style={styles.historyLeft}>
                <Text style={styles.historyDate}>{formatDate(record.date)}</Text>
                <View style={styles.historyTimes}>
                  <View style={styles.historyTimeItem}>
                    <Ionicons name="log-in-outline" size={12} color="#16a34a" />
                    <Text style={styles.historyTimeIn}>In: {formatTime(record.time_in)}</Text>
                  </View>
                  <View style={styles.historyTimeItem}>
                    <Ionicons name="log-out-outline" size={12} color="#dc2626" />
                    <Text style={styles.historyTimeOut}>Out: {formatTime(record.time_out) || '—'}</Text>
                  </View>
                </View>
              </View>
              <View style={[styles.historyStatus, { backgroundColor: getStatusColor(record.status) + '15' }]}>
                <View style={[styles.historyStatusDot, { backgroundColor: getStatusColor(record.status) }]} />
                <Text style={[styles.historyStatusText, { color: getStatusColor(record.status) }]}>
                  {getStatusText(record.status)}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#ffffff" />
          <Text style={styles.loadingOverlayText}>Processing photo...</Text>
        </View>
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 10,
    borderRadius: 10,
    gap: 8,
  },
  locationText: {
    flex: 1,
    fontSize: 12,
    color: '#2563eb',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  historyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },
  dateText: {
    fontSize: 12,
    color: '#6b7280',
  },
  timeSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  timeInfo: {
    flex: 1,
  },
  timeIconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  timeLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  timeValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 2,
  },
  lateText: {
    fontSize: 11,
    color: '#eab308',
    marginTop: 4,
  },
  overtimeText: {
    fontSize: 11,
    color: '#8b5cf6',
    marginTop: 4,
  },
  timeButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 100,
    alignItems: 'center',
  },
  timeButtonActive: {
    backgroundColor: '#2563eb',
  },
  timeButtonDisabled: {
    backgroundColor: '#e5e7eb',
  },
  timeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  divider: {
    height: 1,
    backgroundColor: '#f3f4f6',
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  noAttendanceContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 8,
  },
  noAttendanceText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#9ca3af',
  },
  noAttendanceSubtext: {
    fontSize: 13,
    color: '#d1d5db',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  historyCount: {
    fontSize: 12,
    color: '#9ca3af',
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  historyLeft: {
    flex: 1,
  },
  historyDate: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 6,
  },
  historyTimes: {
    flexDirection: 'row',
    gap: 16,
  },
  historyTimeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  historyTimeIn: {
    fontSize: 13,
    color: '#16a34a',
  },
  historyTimeOut: {
    fontSize: 13,
    color: '#dc2626',
  },
  historyStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  historyStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  historyStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#9ca3af',
  },
  emptySubtext: {
    fontSize: 13,
    color: '#d1d5db',
    textAlign: 'center',
  },
  previewOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  previewImage: {
    width: '80%',
    height: '60%',
    borderRadius: 20,
    resizeMode: 'contain',
  },
  previewTextContainer: {
    position: 'absolute',
    bottom: 100,
    alignItems: 'center',
  },
  previewText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  loadingOverlayText: {
    color: '#ffffff',
    marginTop: 12,
    fontSize: 16,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
});

export default AttendanceScreen;