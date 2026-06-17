import React, { useEffect, useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../components/ui/table';
import { getViolations, createViolation, updateViolation, deleteViolation } from '../services/api';
import { Plus, Pencil, Trash2, Search, RefreshCw, AlertCircle } from 'lucide-react';

const Violations = () => {
  const [violations, setViolations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingViolation, setEditingViolation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    violation_code: '',
    violation_name: '',
    fine_amount: '',
    description: '',
    category: '',
    demerit_points: 0,
  });

  useEffect(() => {
    fetchViolations();
  }, []);

  const fetchViolations = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getViolations();
      console.log('Violations fetched:', response.data);
      setViolations(response.data);
    } catch (error) {
      console.error('Error fetching violations:', error);
      setError(error.response?.data?.message || 'Failed to load violations. Please check if the API is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const dataToSend = {
        ...formData,
        fine_amount: parseFloat(formData.fine_amount) || 0,
        demerit_points: parseInt(formData.demerit_points) || 0,
      };
      
      if (editingViolation) {
        await updateViolation(editingViolation.violation_id, dataToSend);
        alert('Violation updated successfully');
      } else {
        await createViolation(dataToSend);
        alert('Violation created successfully');
      }
      fetchViolations();
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error saving violation:', error);
      alert(error.response?.data?.message || 'Error saving violation');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      try {
        await deleteViolation(id);
        fetchViolations();
        alert('Violation deleted successfully');
      } catch (error) {
        console.error('Error deleting violation:', error);
        alert(error.response?.data?.message || 'Error deleting violation');
      }
    }
  };

  const handleEdit = (violation) => {
    setEditingViolation(violation);
    setFormData({
      violation_code: violation.violation_code || '',
      violation_name: violation.violation_name || '',
      fine_amount: violation.fine_amount || '',
      description: violation.description || '',
      category: violation.category || '',
      demerit_points: violation.demerit_points || 0,
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingViolation(null);
    setFormData({
      violation_code: '',
      violation_name: '',
      fine_amount: '',
      description: '',
      category: '',
      demerit_points: 0,
    });
  };

  const getCategoryBadgeColor = (category) => {
    switch(category) {
      case 'Traffic Rules': return 'bg-red-100 text-red-700';
      case 'Documents': return 'bg-blue-100 text-blue-700';
      case 'Vehicle Condition': return 'bg-yellow-100 text-yellow-700';
      case 'Motorcycle': return 'bg-purple-100 text-purple-700';
      case 'Loading/Unloading': return 'bg-orange-100 text-orange-700';
      case 'Attire/Conduct': return 'bg-pink-100 text-pink-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const filteredViolations = violations.filter(v => 
    v.violation_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.violation_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <p className="text-red-500 text-center mb-4">{error}</p>
        <p className="text-sm text-gray-500 mb-4">Make sure Laravel API is running on port 8000</p>
        <Button onClick={fetchViolations} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Violations Management</h1>
        <div className="flex gap-2">
          <Button onClick={fetchViolations} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="w-4 h-4 mr-2" />
                Add Violation
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>{editingViolation ? 'Edit Violation' : 'Add New Violation'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    placeholder="Violation Code *"
                    value={formData.violation_code}
                    onChange={(e) => setFormData({ ...formData, violation_code: e.target.value.toUpperCase() })}
                    required
                  />
                  <Input
                    placeholder="Category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    list="categories"
                  />
                  <datalist id="categories">
                    <option value="Traffic Rules" />
                    <option value="Documents" />
                    <option value="Vehicle Condition" />
                    <option value="Motorcycle" />
                    <option value="Loading/Unloading" />
                    <option value="Attire/Conduct" />
                  </datalist>
                </div>
                <Input
                  placeholder="Violation Name *"
                  value={formData.violation_name}
                  onChange={(e) => setFormData({ ...formData, violation_name: e.target.value })}
                  required
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    type="number"
                    placeholder="Fine Amount (₱)"
                    value={formData.fine_amount}
                    onChange={(e) => setFormData({ ...formData, fine_amount: e.target.value })}
                    required
                  />
                  <Input
                    type="number"
                    placeholder="Demerit Points"
                    value={formData.demerit_points}
                    onChange={(e) => setFormData({ ...formData, demerit_points: e.target.value })}
                  />
                </div>
                <textarea
                  className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Description (optional)"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Saving...' : (editingViolation ? 'Update Violation' : 'Create Violation')}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Violations List</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by code, name, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-80"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading && violations.length === 0 ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Violation Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Fine Amount</TableHead>
                  <TableHead>Points</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredViolations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      No violations found. Click "Add Violation" to create one.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredViolations.map((violation) => (
                    <TableRow key={violation.violation_id}>
                      <TableCell className="font-mono text-sm font-medium">{violation.violation_code}</TableCell>
                      <TableCell>{violation.violation_name}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryBadgeColor(violation.category)}`}>
                          {violation.category || 'Uncategorized'}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium text-red-600">
                        ₱{violation.fine_amount?.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${violation.demerit_points > 0 ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-500'}`}>
                          {violation.demerit_points || 0}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(violation)}
                            title="Edit Violation"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(violation.violation_id, violation.violation_name)}
                            title="Delete Violation"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Violations;