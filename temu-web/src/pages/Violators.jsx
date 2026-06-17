import React, { useEffect, useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "../components/ui/table";
import {
  getViolators,
  createViolator,
  updateViolator,
  deleteViolator,
} from "../services/api";
import { Plus, Pencil, Trash2, Search } from "lucide-react";

const Violators = () => {
  const [violators, setViolators] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingViolator, setEditingViolator] = useState(null);
  const [formData, setFormData] = useState({
    firstname: "",
    middlename: "",
    lastname: "",
    license: "",
    expiry: "",
    birthday: "",
    gender: "Male",
    nationality: "Filipino",
  });

  useEffect(() => {
    fetchViolators();
  }, []);

  const fetchViolators = async () => {
    try {
      const response = await getViolators();
      setViolators(response.data);
    } catch (error) {
      console.error("Error fetching violators:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingViolator) {
        await updateViolator(editingViolator.violator_id, formData);
      } else {
        await createViolator(formData);
      }
      fetchViolators();
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving violator:", error);
      alert(error.response?.data?.message || "Error saving violator");
    }
  };

  const handleDelete = async (id) => {
    if (confirm("Are you sure you want to delete this violator?")) {
      try {
        await deleteViolator(id);
        fetchViolators();
      } catch (error) {
        console.error("Error deleting violator:", error);
        alert("Error deleting violator");
      }
    }
  };

  const handleEdit = (violator) => {
    setEditingViolator(violator);
    setFormData(violator);
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingViolator(null);
    setFormData({
      firstname: "",
      middlename: "",
      lastname: "",
      license: "",
      expiry: "",
      birthday: "",
      gender: "Male",
      nationality: "Filipino",
    });
  };

  const filteredViolators = violators.filter(
    (v) =>
      v.firstname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.lastname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.license.includes(searchTerm),
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Violators Management</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="w-4 h-4 mr-2" />
              Add Violator
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingViolator ? "Edit Violator" : "Add New Violator"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="First Name"
                  value={formData.firstname}
                  onChange={(e) =>
                    setFormData({ ...formData, firstname: e.target.value })
                  }
                  required
                />
                <Input
                  placeholder="Middle Name"
                  value={formData.middlename}
                  onChange={(e) =>
                    setFormData({ ...formData, middlename: e.target.value })
                  }
                />
              </div>
              <Input
                placeholder="Last Name"
                value={formData.lastname}
                onChange={(e) =>
                  setFormData({ ...formData, lastname: e.target.value })
                }
                required
              />
              <Input
                placeholder="License Number"
                value={formData.license}
                onChange={(e) =>
                  setFormData({ ...formData, license: e.target.value })
                }
                required
              />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm">Expiry Date</label>
                  <Input
                    type="date"
                    value={formData.expiry}
                    onChange={(e) =>
                      setFormData({ ...formData, expiry: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="text-sm">Birthday</label>
                  <Input
                    type="date"
                    value={formData.birthday}
                    onChange={(e) =>
                      setFormData({ ...formData, birthday: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value })
                  }
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
                <Input
                  placeholder="Nationality"
                  value={formData.nationality}
                  onChange={(e) =>
                    setFormData({ ...formData, nationality: e.target.value })
                  }
                />
              </div>
              <Button type="submit" className="w-full">
                {editingViolator ? "Update" : "Create"} Violator
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Violators List</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by name or license..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-80"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>License #</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Gender</TableHead>
                <TableHead>Nationality</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredViolators.map((violator) => (
                <TableRow key={violator.violator_id}>
                  <TableCell>
                    {violator.firstname} {violator.middlename}{" "}
                    {violator.lastname}
                  </TableCell>
                  <TableCell className="font-mono">
                    {violator.license}
                  </TableCell>
                  <TableCell>
                    {new Date(violator.expiry).toLocaleDateString()}
                  </TableCell>
                  <TableCell>{violator.gender}</TableCell>
                  <TableCell>{violator.nationality}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(violator)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(violator.violator_id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Violators;
