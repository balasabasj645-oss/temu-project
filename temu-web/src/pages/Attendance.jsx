import React, { useEffect, useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import api from '../services/api';
import { Search, Calendar, User, Camera, Clock, Download, RefreshCw, Eye, Filter, X, Image as ImageIcon } from 'lucide-react';

const Attendance = () => {
  const [attendances, setAttendances] = useState([]);
  const [enforcers, setEnforcers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAttendance, setSelectedAttendance] = useState(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoType, setPhotoType] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState('');
  const [imageLoading, setImageLoading] = useState(false);
  const [filters, setFilters] = useState({
    date_from: '',
    date_to: '',
    enforcer_id: '',
    status: '',
  });
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  // Get API base URL from your Laravel backend
  const API_BASE_URL = 'http://localhost:8000';

  useEffect(() => {
    fetchAttendances();
    fetchEnforcers();
  }, []);

  // Count active filters
  useEffect(() => {
    let count = 0;
    if (filters.date_from) count++;
    if (filters.date_to) count++;
    if (filters.enforcer_id) count++;
    if (filters.status) count++;
    setActiveFiltersCount(count);
  }, [filters]);

  const fetchAttendances = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.date_from) params.date_from = filters.date_from;
      if (filters.date_to) params.date_to = filters.date_to;
      if (filters.enforcer_id) params.enforcer_id = filters.enforcer_id;
      if (filters.status) params.status = filters.status;
      
      console.log('Fetching with params:', params);
      const response = await api.get('/attendance', { params });
      console.log('Attendance data:', response.data);
      setAttendances(response.data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEnforcers = async () => {
    try {
      const response = await api.get('/users');
      const enforcerUsers = response.data.filter(user => user.role === 'enforcer');
      setEnforcers(enforcerUsers);
    } catch (error) {
      console.error('Error fetching enforcers:', error);
    }
  };

  const handleViewPhoto = (attendance, type) => {
    setSelectedAttendance(attendance);
    setPhotoType(type);
    setImageLoading(true);
    
    // Get the photo path
    const photoPath = type === 'in' ? attendance.time_in_photo : attendance.time_out_photo;
    
    if (photoPath) {
      // Clean the path
      let cleanPath = photoPath;
      if (cleanPath.startsWith('public/')) {
        cleanPath = cleanPath.substring(7);
      }
      if (cleanPath.startsWith('storage/')) {
        cleanPath = cleanPath.substring(8);
      }
      
      // Construct the full URL
      const fullUrl = `${API_BASE_URL}/storage/${cleanPath}`;
      console.log('Loading photo from:', fullUrl);
      setCurrentImageUrl(fullUrl);
      
      // Preload image to check if it exists
      const img = new Image();
      img.onload = () => {
        setImageLoading(false);
        setShowPhotoModal(true);
      };
      img.onerror = () => {
        console.error('Image failed to load:', fullUrl);
        setImageLoading(false);
        setCurrentImageUrl('');
        alert('Photo not found on server. The file may have been deleted or not saved properly.');
      };
      img.src = fullUrl;
    } else {
      alert('No photo available for this attendance record.');
      setImageLoading(false);
    }
  };

  const handleResetFilters = () => {
    setFilters({
      date_from: '',
      date_to: '',
      enforcer_id: '',
      status: '',
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      present: 'bg-green-100 text-green-700',
      late: 'bg-yellow-100 text-yellow-700',
      absent: 'bg-red-100 text-red-700',
      on_leave: 'bg-blue-100 text-blue-700',
      half_day: 'bg-orange-100 text-orange-700',
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  const formatDateTime = (datetime) => {
    if (!datetime) return '—';
    return new Date(datetime).toLocaleString();
  };

  const formatTime = (datetime) => {
    if (!datetime) return '—';
    return new Date(datetime).toLocaleTimeString();
  };

  const filteredAttendances = attendances.filter(att => 
    att.enforcer?.firstname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    att.enforcer?.lastname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    att.status?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Attendance Monitoring</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowFilters(!showFilters)} variant="outline">
            <Filter className="w-4 h-4 mr-2" />
            Filters
            {activeFiltersCount > 0 && (
              <span className="ml-2 bg-blue-500 text-white text-xs rounded-full px-2 py-0.5">
                {activeFiltersCount}
              </span>
            )}
          </Button>
          <Button onClick={fetchAttendances} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">Filter Attendance Records</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setShowFilters(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Date From</label>
                <Input
                  type="date"
                  value={filters.date_from}
                  onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Date To</label>
                <Input
                  type="date"
                  value={filters.date_to}
                  onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Enforcer</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={filters.enforcer_id}
                  onChange={(e) => setFilters({ ...filters, enforcer_id: e.target.value })}
                >
                  <option value="">All Enforcers</option>
                  {enforcers.map(enforcer => (
                    <option key={enforcer.user_id} value={enforcer.user_id}>
                      {enforcer.firstname} {enforcer.lastname}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Status</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                  <option value="">All Status</option>
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="absent">Absent</option>
                  <option value="on_leave">On Leave</option>
                  <option value="half_day">Half Day</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={fetchAttendances}>
                <Search className="w-4 h-4 mr-2" />
                Apply Filters
              </Button>
              <Button onClick={handleResetFilters} variant="ghost">
                Reset
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Filters Display */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {filters.date_from && (
            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md text-xs flex items-center gap-1">
              From: {filters.date_from}
              <button onClick={() => setFilters({ ...filters, date_from: '' })} className="hover:text-blue-900">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.date_to && (
            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md text-xs flex items-center gap-1">
              To: {filters.date_to}
              <button onClick={() => setFilters({ ...filters, date_to: '' })} className="hover:text-blue-900">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.enforcer_id && (
            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md text-xs flex items-center gap-1">
              Enforcer: {enforcers.find(e => e.user_id == filters.enforcer_id)?.firstname}
              <button onClick={() => setFilters({ ...filters, enforcer_id: '' })} className="hover:text-blue-900">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filters.status && (
            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md text-xs flex items-center gap-1">
              Status: {filters.status}
              <button onClick={() => setFilters({ ...filters, status: '' })} className="hover:text-blue-900">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* Search */}
      <div className="mb-4">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search by enforcer name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Attendance Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Enforcer</TableHead>
                <TableHead>Time In</TableHead>
                <TableHead>Time Out</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Late</TableHead>
                <TableHead>Overtime</TableHead>
                <TableHead>Photos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredAttendances.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                    No attendance records found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAttendances.map((att) => (
                  <TableRow key={att.attendance_id}>
                    <TableCell className="font-medium">
                      {new Date(att.date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {att.enforcer?.firstname} {att.enforcer?.lastname}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3 text-gray-400" />
                        <span>{formatTime(att.time_in)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {att.time_out ? (
                        <div className="flex items-center gap-2">
                          <Clock className="w-3 h-3 text-gray-400" />
                          <span>{formatTime(att.time_out)}</span>
                        </div>
                      ) : '—'}
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(att.status)}`}>
                        {att.status?.toUpperCase()}
                      </span>
                    </TableCell>
                    <TableCell>
                      {att.late_minutes > 0 ? `${att.late_minutes} min` : '—'}
                    </TableCell>
                    <TableCell>
                      {att.overtime_minutes > 0 ? `${att.overtime_minutes} min` : '—'}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {att.time_in_photo && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewPhoto(att, 'in')}
                            title="View Time In Photo"
                            className="h-8 w-8 p-0"
                          >
                            <Camera className="w-4 h-4 text-blue-500" />
                          </Button>
                        )}
                        {att.time_out_photo && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewPhoto(att, 'out')}
                            title="View Time Out Photo"
                            className="h-8 w-8 p-0"
                          >
                            <Camera className="w-4 h-4 text-green-500" />
                          </Button>
                        )}
                        {!att.time_in_photo && !att.time_out_photo && (
                          <span className="text-xs text-gray-400">No photos</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Photo Modal */}
      <Dialog open={showPhotoModal} onOpenChange={setShowPhotoModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {photoType === 'in' ? 'Time In Photo' : 'Time Out Photo'}
            </DialogTitle>
          </DialogHeader>
          {selectedAttendance && currentImageUrl && (
            <div className="flex flex-col items-center">
              {imageLoading ? (
                <div className="flex justify-center items-center h-96">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <>
                  <img
                    src={currentImageUrl}
                    alt={`Time ${photoType} photo`}
                    className="w-full max-h-96 object-contain rounded-lg shadow-lg mb-4"
                    onError={(e) => {
                      console.error('Failed to load image:', currentImageUrl);
                      e.target.style.display = 'none';
                      const errorMsg = document.createElement('div');
                      errorMsg.className = 'text-red-500 text-center p-4';
                      errorMsg.innerHTML = 'Failed to load image. The file may be missing.';
                      e.target.parentNode.appendChild(errorMsg);
                    }}
                  />
                  <div className="w-full bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">
                      <strong>Time:</strong> {formatDateTime(photoType === 'in' ? selectedAttendance.time_in : selectedAttendance.time_out)}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      <strong>Enforcer:</strong> {selectedAttendance.enforcer?.firstname} {selectedAttendance.enforcer?.lastname}
                    </p>
                    <p className="text-sm text-gray-600">
                      <strong>Date:</strong> {new Date(selectedAttendance.date).toLocaleDateString()}
                    </p>
                    {(photoType === 'in' && selectedAttendance.time_in_location) && (
                      <p className="text-sm text-gray-600 mt-1">
                        <strong>📍 Location:</strong> {selectedAttendance.time_in_location}
                      </p>
                    )}
                    {(photoType === 'out' && selectedAttendance.time_out_location) && (
                      <p className="text-sm text-gray-600 mt-1">
                        <strong>📍 Location:</strong> {selectedAttendance.time_out_location}
                      </p>
                    )}
                    <div className="mt-4 pt-3 border-t">
                      <a 
                        href={currentImageUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-2"
                      >
                        <ImageIcon className="w-4 h-4" />
                        Open image in new tab
                      </a>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Attendance;