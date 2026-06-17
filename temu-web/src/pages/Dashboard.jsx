import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { getTicketStatistics, getTickets } from '../services/api';
import { 
  Ticket, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  XCircle, 
  TrendingUp,
  DollarSign,
  RefreshCw,
  Users,
  Car,
  Calendar,
  PhilippinePeso
} from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const Dashboard = () => {
  const [stats, setStats] = useState({
    total_tickets: 0,
    paid_tickets: 0,
    issued_tickets: 0,
    contested_tickets: 0,
    dismissed_tickets: 0,
    total_fines: 0,
    collected_fines: 0,
    collection_rate: 0,
  });
  const [recentTickets, setRecentTickets] = useState([]);
  const [ticketsByMonth, setTicketsByMonth] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Try to get statistics, fallback to calculating from tickets if endpoint fails
      let statsData;
      try {
        const statsRes = await getTicketStatistics();
        statsData = statsRes.data;
        setTicketsByMonth(statsData.tickets_by_month || []);
      } catch (statsErr) {
        console.warn('Statistics endpoint failed, calculating from tickets:', statsErr);
        const ticketsRes = await getTickets();
        const tickets = ticketsRes.data;
        statsData = calculateStatsFromTickets(tickets);
      }
      
      // Get recent tickets
      const ticketsRes = await getTickets();
      const tickets = ticketsRes.data;
      
      setStats(statsData);
      setRecentTickets(tickets.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data. Please make sure the API is running.');
    } finally {
      setLoading(false);
    }
  };

  // Fallback function to calculate stats from tickets
  const calculateStatsFromTickets = (tickets) => {
    const total = tickets.length;
    const paid = tickets.filter(t => t.status === 'paid').length;
    const issued = tickets.filter(t => t.status === 'issued').length;
    const contested = tickets.filter(t => t.status === 'contested').length;
    const dismissed = tickets.filter(t => t.status === 'dismissed').length;
    
    let totalFines = 0;
    let collectedFines = 0;
    
    tickets.forEach(ticket => {
      const ticketTotal = ticket.total_fine || ticket.violations?.reduce((sum, v) => sum + (v.fine_amount || 0), 0) || 0;
      totalFines += ticketTotal;
      if (ticket.status === 'paid') {
        collectedFines += ticketTotal;
      }
    });
    
    const collectionRate = totalFines > 0 ? Math.round((collectedFines / totalFines) * 100) : 0;
    
    // Calculate monthly breakdown
    const monthlyMap = new Map();
    tickets.forEach(ticket => {
      const date = new Date(ticket.violation_datetime);
      const monthYear = `${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`;
      monthlyMap.set(monthYear, (monthlyMap.get(monthYear) || 0) + 1);
    });
    
    const monthlyData = Array.from(monthlyMap.entries()).map(([name, tickets]) => ({
      name,
      tickets
    })).slice(-6);
    
    setTicketsByMonth(monthlyData);
    
    return {
      total_tickets: total,
      paid_tickets: paid,
      issued_tickets: issued,
      contested_tickets: contested,
      dismissed_tickets: dismissed,
      total_fines: totalFines,
      collected_fines: collectedFines,
      collection_rate: collectionRate,
    };
  };

  // Status pie chart data
  const pieData = [
    { name: 'Paid', value: stats.paid_tickets, color: '#16a34a' },
    { name: 'Issued', value: stats.issued_tickets, color: '#eab308' },
    { name: 'Contested', value: stats.contested_tickets, color: '#f97316' },
    { name: 'Dismissed', value: stats.dismissed_tickets, color: '#ef4444' },
  ].filter(item => item.value > 0);

  const statCards = [
    { 
      title: 'Total Tickets', 
      value: stats.total_tickets, 
      icon: Ticket, 
      color: 'bg-blue-500',
      bgLight: 'bg-blue-50',
      textColor: 'text-blue-600'
    },
    { 
      title: 'Paid Tickets', 
      value: stats.paid_tickets, 
      icon: CheckCircle, 
      color: 'bg-green-500',
      bgLight: 'bg-green-50',
      textColor: 'text-green-600'
    },
    { 
      title: 'Issued/Pending', 
      value: stats.issued_tickets, 
      icon: Clock, 
      color: 'bg-yellow-500',
      bgLight: 'bg-yellow-50',
      textColor: 'text-yellow-600'
    },
    { 
      title: 'Contested', 
      value: stats.contested_tickets, 
      icon: AlertTriangle, 
      color: 'bg-orange-500',
      bgLight: 'bg-orange-50',
      textColor: 'text-orange-600'
    },
    { 
      title: 'Dismissed', 
      value: stats.dismissed_tickets, 
      icon: XCircle, 
      color: 'bg-red-500',
      bgLight: 'bg-red-50',
      textColor: 'text-red-600'
    },
    { 
      title: 'Collection Rate', 
      value: `{stats.collection_rate}%`, 
      icon: TrendingUp, 
      color: 'bg-purple-500',
      bgLight: 'bg-purple-50',
      textColor: 'text-purple-600'
    },
  ];

  const getStatusColor = (status) => {
    switch(status) {
      case 'paid': return 'bg-green-100 text-green-700';
      case 'issued': return 'bg-yellow-100 text-yellow-700';
      case 'contested': return 'bg-orange-100 text-orange-700';
      case 'dismissed': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'paid': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'issued': return <Clock className="w-4 h-4 text-yellow-600" />;
      case 'contested': return <AlertTriangle className="w-4 h-4 text-orange-600" />;
      case 'dismissed': return <XCircle className="w-4 h-4 text-red-600" />;
      default: return null;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="text-red-500 mb-4 text-lg">⚠️ {error}</div>
        <Button onClick={fetchData} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome back! Here's what's happening with your traffic enforcement today.</p>
        </div>
        <Button onClick={fetchData} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="overflow-hidden">
            <CardContent className="p-0">
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className={`p-2 rounded-lg ${stat.bgLight}`}>
                    <stat.icon className={`w-5 h-5 ${stat.textColor}`} />
                  </div>
                  <span className="text-2xl font-bold text-gray-800">{stat.value}</span>
                </div>
                <p className="text-xs text-gray-500">{stat.title}</p>
              </div>
              <div className={`h-1 w-full ${stat.color}`} />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Tickets Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-500" />
              Monthly Ticket Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {ticketsByMonth.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={ticketsByMonth}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="tickets" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    name="Tickets Issued"
                    dot={{ fill: '#3b82f6', r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Status Distribution Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-500" />
              Ticket Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Financial Summary and Recent Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <PhilippinePeso className="w-5 h-5 text-green-500" />
              Financial Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Collection Rate</span>
                  <span className="font-semibold text-purple-600">{stats.collection_rate}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-purple-500 rounded-full h-2 transition-all duration-500" 
                    style={{ width: `{Math.min(stats.collection_rate, 100)}%` }}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="text-center p-4 bg-green-50 rounded-xl">
                  <DollarSign className="w-6 h-6 text-green-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-green-600">₱{stats.collected_fines?.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Collected Fines</p>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-xl">
                  <Clock className="w-6 h-6 text-yellow-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-yellow-600">₱{(stats.total_fines - stats.collected_fines)?.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Pending Collection</p>
                </div>
              </div>
              
              <div className="border-t pt-4 mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total Fines Issued</span>
                  <span className="text-xl font-bold text-gray-800">₱{stats.total_fines?.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Tickets */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg flex items-center gap-2">
                <Ticket className="w-5 h-5 text-blue-500" />
                Recent Tickets
              </CardTitle>
              <span className="text-xs text-gray-400">Last 5 tickets</span>
            </div>
          </CardHeader>
          <CardContent>
            {recentTickets.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No tickets found</div>
            ) : (
              <div className="space-y-3">
                {recentTickets.map((ticket) => (
                  <div key={ticket.ticket_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-sm font-semibold text-gray-800">{ticket.ticket_number}</span>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(ticket.status)}
                          <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(ticket.status)}`}>
                            {ticket.status?.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">
                        {ticket.violator?.firstname} {ticket.violator?.lastname}
                      </p>
                      <div className="flex items-center gap-4 mt-1">
                        <p className="text-xs text-gray-400">
                          <Car className="w-3 h-3 inline mr-1" />
                          {ticket.vehicle?.platenumber}
                        </p>
                        <p className="text-xs text-gray-400">
                          <Clock className="w-3 h-3 inline mr-1" />
                          {new Date(ticket.violation_datetime).toLocaleDateString()}
                        </p>
                        <p className="text-xs font-semibold text-red-600">
                          ₱{ticket.violations?.reduce((sum, v) => sum + (v.fine_amount || 0), 0).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.total_tickets}</p>
              <p className="text-xs text-gray-500">Total Violations</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.paid_tickets}</p>
              <p className="text-xs text-gray-500">Resolved Cases</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.issued_tickets}</p>
              <p className="text-xs text-gray-500">Active Cases</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.collection_rate}%</p>
              <p className="text-xs text-gray-500">Efficiency Rate</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;