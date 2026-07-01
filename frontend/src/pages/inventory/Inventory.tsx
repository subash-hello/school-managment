import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Archive, Settings, Trash, Edit, AlertCircle } from "lucide-react";

export default function Inventory() {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({ totalItems: 0, damagedItems: 0, lostItems: 0 });

  // Dialog states
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [form, setForm] = useState({
    itemName: "",
    category: "Electronics",
    totalQuantity: "1",
    availableQuantity: "1",
    department: "",
    shelfLocation: "",
    condition: "Good",
  });

  const fetchStats = async () => {
    try {
      const { data } = await api.get("/inventory/stats");
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchItems = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/inventory");
      setItems(data);
    } catch (err) {
      toast.error("Failed to load inventory assets list");
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    await Promise.all([fetchStats(), fetchItems()]);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        totalQuantity: Number(form.totalQuantity),
        availableQuantity: Number(form.availableQuantity || form.totalQuantity),
      };

      if (editingId) {
        await api.put(`/inventory/${editingId}`, payload);
        toast.success("Asset updated successfully");
      } else {
        await api.post("/inventory", payload);
        toast.success("Asset added to inventory");
      }

      setIsOpen(false);
      resetForm();
      fetchItems();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save asset");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: any) => {
    setEditingId(item._id);
    setForm({
      itemName: item.itemName,
      category: item.category,
      totalQuantity: item.totalQuantity.toString(),
      availableQuantity: item.availableQuantity.toString(),
      department: item.department,
      shelfLocation: item.shelfLocation || "",
      condition: item.condition,
    });
    setIsOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this asset from inventory?")) return;
    try {
      await api.delete(`/inventory/${id}`);
      toast.success("Asset deleted successfully");
      fetchItems();
      fetchStats();
    } catch (err) {
      toast.error("Failed to delete asset");
    }
  };

  const resetForm = () => {
    setForm({
      itemName: "",
      category: "Electronics",
      totalQuantity: "1",
      availableQuantity: "1",
      department: "",
      shelfLocation: "",
      condition: "Good",
    });
    setEditingId(null);
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory & Supply Management</h1>
          <p className="text-muted-foreground">Manage school physical supplies, lab equipment, and logistics assets.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
              <Plus className="mr-2 h-4 w-4" /> Add Asset
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>{editingId ? "Edit Supply Asset" : "Add New Supply Asset"}</DialogTitle>
                <DialogDescription>Log stocks, locations, and quality of school items.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="itemName" className="text-right">Item Name</Label>
                  <Input
                    id="itemName"
                    className="col-span-3"
                    placeholder="e.g. Dell Monitor / Chemistry Beakers"
                    value={form.itemName}
                    onChange={(e) => setForm({ ...form, itemName: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="category" className="text-right">Category</Label>
                  <Select value={form.category} onValueChange={(val) => setForm({ ...form, category: val })}>
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Electronics">Electronics</SelectItem>
                      <SelectItem value="Furniture">Furniture</SelectItem>
                      <SelectItem value="Lab Equipment">Lab Equipment</SelectItem>
                      <SelectItem value="Stationery">Stationery</SelectItem>
                      <SelectItem value="Sports">Sports</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="totalQty" className="text-right">Total Qty</Label>
                  <Input
                    id="totalQty"
                    type="number"
                    className="col-span-3"
                    value={form.totalQuantity}
                    onChange={(e) => setForm({ ...form, totalQuantity: e.target.value })}
                    required
                    min={0}
                  />
                </div>
                {editingId && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="availQty" className="text-right">Available Qty</Label>
                    <Input
                      id="availQty"
                      type="number"
                      className="col-span-3"
                      value={form.availableQuantity}
                      onChange={(e) => setForm({ ...form, availableQuantity: e.target.value })}
                      required
                      min={0}
                    />
                  </div>
                )}
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="dept" className="text-right">Department</Label>
                  <Input
                    id="dept"
                    className="col-span-3"
                    placeholder="e.g. Science Lab / Admin Office"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location" className="text-right">Location</Label>
                  <Input
                    id="location"
                    className="col-span-3"
                    placeholder="e.g. Shelf A-3"
                    value={form.shelfLocation}
                    onChange={(e) => setForm({ ...form, shelfLocation: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="condition" className="text-right">Condition</Label>
                  <Select value={form.condition} onValueChange={(val) => setForm({ ...form, condition: val })}>
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select Condition" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="New">New</SelectItem>
                      <SelectItem value="Good">Good</SelectItem>
                      <SelectItem value="Damaged">Damaged</SelectItem>
                      <SelectItem value="Lost">Lost</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Asset
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Supply Categories</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            <Archive className="h-8 w-8 text-[#3ecf8e]" />
            <div className="text-3xl font-bold">{stats.totalItems}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Damaged Assets</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            <AlertCircle className="h-8 w-8 text-rose-500" />
            <div className="text-3xl font-bold text-rose-500">{stats.damagedItems}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Lost Assets</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            <Settings className="h-8 w-8 text-indigo-500 animate-spin-slow" />
            <div className="text-3xl font-bold text-indigo-500">{stats.lostItems}</div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Available / Total</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Condition</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                  No assets currently recorded in school inventory.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item._id}>
                  <TableCell className="font-semibold">{item.itemName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{item.category}</Badge>
                  </TableCell>
                  <TableCell className="font-bold">
                    {item.availableQuantity} / {item.totalQuantity}
                  </TableCell>
                  <TableCell>{item.department}</TableCell>
                  <TableCell>{item.shelfLocation || <span className="text-muted-foreground italic">-</span>}</TableCell>
                  <TableCell>
                    <Badge className={
                      item.condition === "New" || item.condition === "Good"
                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                        : item.condition === "Damaged"
                        ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                        : "bg-slate-500/10 text-slate-500 border-slate-500/20"
                    } variant="outline">
                      {item.condition}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right flex justify-end gap-1">
                    <Button size="icon" variant="ghost" onClick={() => handleEdit(item)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="text-rose-500 hover:text-rose-600" onClick={() => handleDelete(item._id)}>
                      <Trash className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
