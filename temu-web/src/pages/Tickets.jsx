import React, { useEffect, useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../components/ui/table';
import { getTickets, updateTicketStatus, deleteTicket } from '../services/api';
import { Search, CheckCircle, XCircle, AlertCircle, Trash2, Eye } from 'lucide-react';

const Tickets = () => {
  const [tickets, setTickets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const response = await getTickets();
      setTickets(response.data);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    if (window.confirm(`Change ticket status to ${status.toUpperCase()}?`)) {
      try {
        await updateTicketStatus(id, status);
        fetchTickets();
      } catch (error) {
        console.error('Error updating ticket status:', error);
        alert('Failed to update ticket status');
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this ticket? This action cannot be undone.')) {
      try {
        await deleteTicket(id);
        fetchTickets();
      } catch (error) {
        console.error('Error deleting ticket:', error);
        alert('Failed to delete ticket');
      }
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'paid': return 'bg-green-100 text-green-700';
      case 'issued': return 'bg-yellow-100 text-yellow-700';
      case 'contested': return 'bg-orange-100 text-orange-700';
      case 'dismissed': return 'bg-red-100 text-red-700';
      case 'partial_paid': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'paid': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'issued': return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      case 'contested': return <AlertCircle className="w-4 h-4 text-orange-600" />;
      case 'dismissed': return <XCircle className="w-4 h-4 text-red-600" />;
      default: return null;
    }
  };

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = 
      ticket.ticket_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.violator?.firstname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.violator?.lastname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.vehicle?.platenumber?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === '' || ticket.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Tickets Management</h1>
        <Button onClick={fetchTickets} variant="outline">Refresh</Button>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by ticket #, violator name, or plate #..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <select
              className="flex h-10 w-48 rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="issued">Issued</option>
              <option value="paid">Paid</option>
              <option value="partial_paid">Partial Paid</option>
              <option value="contested">Contested</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket #</TableHead>
                <TableHead>Violator</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Violations</TableHead>
                <TableHead>Total Fine</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    Loading tickets...
                  </TableCell>
                </TableRow>
              ) : filteredTickets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                    No tickets found
                  </TableCell>
                </TableRow>
              ) : (
                filteredTickets.map((ticket) => (
                  <TableRow key={ticket.ticket_id}>
                    <TableCell className="font-mono text-sm font-medium">{ticket.ticket_number}</TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {ticket.violator?.firstname} {ticket.violator?.lastname}
                      </div>
                      <div className="text-xs text-gray-500">{ticket.violator?.license}</div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{ticket.vehicle?.platenumber}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {ticket.violations?.map((v, idx) => (
                          <div key={idx} className="text-xs">
                            <span className="font-medium">{v.violation_type?.violation_name}</span>
                            <span className="text-gray-500 ml-2">₱{v.fine_amount?.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-bold text-red-600">
                      ₱{ticket.total_fine?.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(ticket.violation_datetime).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {getStatusIcon(ticket.status)}
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(ticket.status)}`}>
                          {ticket.status?.toUpperCase().replace('_', ' ')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {ticket.status === 'issued' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStatusUpdate(ticket.ticket_id, 'paid')}
                              className="text-green-600"
                              title="Mark as Paid"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStatusUpdate(ticket.ticket_id, 'contested')}
                              className="text-orange-600"
                              title="Mark as Contested"
                            >
                              <AlertCircle className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                        {(ticket.status === 'paid' || ticket.status === 'partial_paid') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStatusUpdate(ticket.ticket_id, 'dismissed')}
                            className="text-red-600"
                            title="Dismiss Ticket"
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        )}
                        {ticket.status === 'contested' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStatusUpdate(ticket.ticket_id, 'issued')}
                            className="text-yellow-600"
                            title="Re-open Ticket"
                          >
                            <AlertCircle className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(ticket.ticket_id)}
                          className="text-red-500"
                          title="Delete Ticket"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Tickets;