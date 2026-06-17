import React, { useEffect, useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { 
  Download, 
  TrendingUp, 
  Ticket, 
  DollarSign,
  Users,
  AlertCircle,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  BarChart3
} from 'lucide-react';
import { getTodayReport, getWeeklyReport, exportReport } from '../services/api';
import {
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis
} from 'recharts';

const Reports = () => {
  const [todayReport, setTodayReport] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('today');
  const [dateRange, setDateRange] = useState({
    start_date: new Date(new Date().setDate(new Date().getDate() - 6)).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (activeTab === 'today') {
      fetchTodayReport();
    }
  }, [activeTab]);

  const fetchTodayReport = async () => {
    setLoading(true);
    try {
      const response = await getTodayReport();
      setTodayReport(response.data);
    } catch (error) {
      console.error('Error fetching today report:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeeklyReport = async () => {
    setLoading(true);
    try {
      const response = await getWeeklyReport({
        start_date: dateRange.start_date,
        end_date: dateRange.end_date,
      });
      setWeeklyReport(response.data);
    } catch (error) {
      console.error('Error fetching weekly report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyDateRange = () => {
    fetchWeeklyReport();
  };

  const handleExportCSV = async () => {
    try {
      const response = await exportReport({
        start_date: dateRange.start_date,
        end_date: dateRange.end_date,
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report_${dateRange.start_date}_to_${dateRange.end_date}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Failed to export report');
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'paid': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'issued': return <Clock className="w-4 h-4 text-yellow-600" />;
      case 'contested': return <AlertCircle className="w-4 h-4 text-orange-600" />;
      case 'dismissed': return <XCircle className="w-4 h-4 text-red-600" />;
      default: return null;
    }
  };

  if (loading && !todayReport && !weeklyReport) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
        <Button onClick={handleExportCSV} variant="outline">
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <Tabs defaultValue="today" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="flex justify-between items-center">
          <TabsList>
            <TabsTrigger value="today">Today's Report</TabsTrigger>
            <TabsTrigger value="weekly">Weekly Report</TabsTrigger>
          </TabsList>
          
          {activeTab === 'weekly' && (
            <div className="flex gap-2 items-center">
              <Input
                type="date"
                value={dateRange.start_date}
                onChange={(e) => setDateRange({ ...dateRange, start_date: e.target.value })}
                className="w-40"
              />
              <span className="text-gray-500">to</span>
              <Input
                type="date"
                value={dateRange.end_date}
                onChange={(e) => setDateRange({ ...dateRange, end_date: e.target.value })}
                className="w-40"
              />
              <Button onClick={handleApplyDateRange} variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Apply
              </Button>
            </div>
          )}
        </div>

        {/* Today's Report Tab */}
        <TabsContent value="today">
          {todayReport ? (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Total Tickets</p>
                        <p className="text-3xl font-bold">{todayReport.summary?.total_tickets || 0}</p>
                      </div>
                      <Ticket className="w-10 h-10 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Total Fines</p>
                        <p className="text-3xl font-bold text-red-600">
                          ₱{(todayReport.summary?.total_fines || 0).toLocaleString()}
                        </p>
                      </div>
                      <DollarSign className="w-10 h-10 text-red-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Paid Tickets</p>
                        <p className="text-3xl font-bold text-green-600">{todayReport.summary?.paid_tickets || 0}</p>
                      </div>
                      <CheckCircle className="w-10 h-10 text-green-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Collection Rate</p>
                        <p className="text-3xl font-bold text-purple-600">{todayReport.summary?.collection_rate || 0}%</p>
                      </div>
                      <TrendingUp className="w-10 h-10 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Top Violations Today */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Top Violations Today</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {todayReport.top_violations?.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No violations recorded today</p>
                    ) : (
                      <div className="space-y-4">
                        {todayReport.top_violations?.map((violation, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-bold text-gray-400">#{idx + 1}</span>
                              <span className="text-sm">{violation.violation_name}</span>
                            </div>
                            <span className="text-sm font-semibold text-blue-600">{violation.count}×</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Enforcer Performance */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Enforcer Performance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {todayReport.enforcer_performance?.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No tickets issued today</p>
                    ) : (
                      <div className="space-y-4">
                        {todayReport.enforcer_performance?.map((enforcer, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Users className="w-4 h-4 text-gray-400" />
                              <span className="text-sm">{enforcer.name}</span>
                            </div>
                            <span className="text-sm font-semibold text-blue-600">{enforcer.tickets_count} tickets</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Recent Tickets Today */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recent Tickets Today</CardTitle>
                </CardHeader>
                <CardContent>
                  {todayReport.recent_tickets?.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No tickets issued today</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="border-b">
                          <tr>
                            <th className="text-left py-3">Ticket #</th>
                            <th className="text-left py-3">Violator</th>
                            <th className="text-left py-3">Plate</th>
                            <th className="text-left py-3">Fine</th>
                            <th className="text-left py-3">Status</th>
                            <th className="text-left py-3">Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {todayReport.recent_tickets?.map((ticket) => (
                            <tr key={ticket.ticket_id} className="border-b">
                              <td className="py-3 font-mono text-sm">{ticket.ticket_number}</td>
                              <td className="py-3">{ticket.violator?.firstname} {ticket.violator?.lastname}</td>
                              <td className="py-3 font-mono">{ticket.vehicle?.platenumber}</td>
                              <td className="py-3">
                                ₱{ticket.violations?.reduce((sum, v) => sum + (v.fine_amount || 0), 0).toLocaleString()}
                              </td>
                              <td className="py-3">
                                <div className="flex items-center gap-1">
                                  {getStatusIcon(ticket.status)}
                                  <span className="text-sm">{ticket.status?.toUpperCase()}</span>
                                </div>
                              </td>
                              <td className="py-3 text-sm">{new Date(ticket.created_at).toLocaleTimeString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">No data available</div>
          )}
        </TabsContent>

        {/* Weekly Report Tab */}
        <TabsContent value="weekly">
          {weeklyReport ? (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Total Tickets</p>
                        <p className="text-3xl font-bold">{weeklyReport.summary?.total_tickets || 0}</p>
                      </div>
                      <Ticket className="w-10 h-10 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Total Fines</p>
                        <p className="text-3xl font-bold text-red-600">
                          ₱{(weeklyReport.summary?.total_fines || 0).toLocaleString()}
                        </p>
                      </div>
                      <DollarSign className="w-10 h-10 text-red-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Avg Daily Tickets</p>
                        <p className="text-3xl font-bold text-purple-600">
                          {Math.round(weeklyReport.summary?.average_daily_tickets || 0)}
                        </p>
                      </div>
                      <BarChart3 className="w-10 h-10 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Collection Rate</p>
                        <p className="text-3xl font-bold text-green-600">{weeklyReport.summary?.collection_rate || 0}%</p>
                      </div>
                      <TrendingUp className="w-10 h-10 text-green-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Daily Breakdown Chart */}
              {weeklyReport.daily_breakdown && weeklyReport.daily_breakdown.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Daily Tickets Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={weeklyReport.daily_breakdown}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day_name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="tickets_count" fill="#3b82f6" name="Number of Tickets" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Top Violators */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Top Violators This Week</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {weeklyReport.top_violators?.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No violations this week</p>
                    ) : (
                      <div className="space-y-4">
                        {weeklyReport.top_violators?.map((violator, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-bold text-gray-400">#{idx + 1}</span>
                              <div>
                                <p className="text-sm font-medium">{violator.firstname} {violator.lastname}</p>
                                <p className="text-xs text-gray-500">{violator.license}</p>
                              </div>
                            </div>
                            <span className="text-sm font-semibold text-red-600">{violator.tickets_count} violations</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Top Violations */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Most Common Violations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {weeklyReport.top_violations?.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No violations this week</p>
                    ) : (
                      <div className="space-y-4">
                        {weeklyReport.top_violations?.map((violation, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium">{violation.violation_name}</p>
                              <p className="text-xs text-gray-500">Total: ₱{violation.total_fine?.toLocaleString()}</p>
                            </div>
                            <span className="text-sm font-semibold text-blue-600">{violation.count}×</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Status Breakdown */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Ticket Status Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="text-center p-4 bg-yellow-50 rounded-lg">
                      <Clock className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-yellow-600">{weeklyReport.summary?.issued_tickets || 0}</p>
                      <p className="text-xs text-gray-600">Issued</p>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-green-600">{weeklyReport.summary?.paid_tickets || 0}</p>
                      <p className="text-xs text-gray-600">Paid</p>
                    </div>
                    <div className="text-center p-4 bg-orange-50 rounded-lg">
                      <AlertCircle className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-orange-600">{weeklyReport.summary?.contested_tickets || 0}</p>
                      <p className="text-xs text-gray-600">Contested</p>
                    </div>
                    <div className="text-center p-4 bg-red-50 rounded-lg">
                      <XCircle className="w-8 h-8 text-red-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-red-600">{weeklyReport.summary?.dismissed_tickets || 0}</p>
                      <p className="text-xs text-gray-600">Dismissed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">Click "Apply" to load weekly report</div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Reports;