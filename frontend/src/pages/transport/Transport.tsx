import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/hooks/AuthProvider";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Loader2, Plus, Bus, MapPin, Phone, Users, ShieldAlert, Trash, Edit, CheckCircle, ChevronDown, ChevronUp } from "lucide-react";
import type { Vehicle, TransportRoute, user } from "@/types";

export default function Transport() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);
  
  // Tabs State
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [students, setStudents] = useState<user[]>([]);

  // Dialog State
  const [isVehOpen, setIsVehOpen] = useState(false);
  const [isRouteOpen, setIsRouteOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  
  const [selectedRoute, setSelectedRoute] = useState<TransportRoute | null>(null);
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>(null);

  // Form State - Vehicle
  const [savingVeh, setSavingVeh] = useState(false);
  const [vehForm, setVehForm] = useState({
    vehicleNumber: "",
    type: "bus",
    capacity: "",
    driverName: "",
    driverPhone: "",
    driverLicense: "",
    insuranceExpiry: "",
  });
  const [editingVehId, setEditingVehId] = useState<string | null>(null);

  // Form State - Route
  const [savingRoute, setSavingRoute] = useState(false);
  const [routeForm, setRouteForm] = useState<any>({
    name: "",
    vehicleId: "",
    monthlyFee: "0",
    stops: [{ name: "", pickupTime: "", dropTime: "", order: 1 }],
  });

  // Assign student state
  const [assignForm, setAssignForm] = useState({ studentId: "" });
  const [assigning, setAssigning] = useState(false);

  const fetchStats = async () => {
    try {
      const { data } = await api.get("/transport/stats");
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchVehicles = async () => {
    try {
      const { data } = await api.get("/transport/vehicles");
      setVehicles(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRoutes = async () => {
    try {
      const { data } = await api.get("/transport/routes");
      setRoutes(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchStats(),
        fetchVehicles(),
        fetchRoutes(),
        (async () => {
          const { data } = await api.get("/users?role=student&limit=100");
          setStudents(data.users || []);
        })(),
      ]);
    } catch (err) {
      toast.error("Failed to load transport details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const handleVehicleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingVeh(true);
      const payload = {
        ...vehForm,
        capacity: Number(vehForm.capacity),
        insuranceExpiry: vehForm.insuranceExpiry || undefined,
      };

      if (editingVehId) {
        await api.put(`/transport/vehicles/${editingVehId}`, payload);
        toast.success("Vehicle updated successfully");
      } else {
        await api.post("/transport/vehicles", payload);
        toast.success("Vehicle added successfully");
      }

      setIsVehOpen(false);
      resetVehForm();
      fetchVehicles();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save vehicle details");
    } finally {
      setSavingVeh(false);
    }
  };

  const handleEditVehClick = (veh: Vehicle) => {
    setEditingVehId(veh._id);
    setVehForm({
      vehicleNumber: veh.vehicleNumber,
      type: veh.type,
      capacity: veh.capacity.toString(),
      driverName: veh.driverName,
      driverPhone: veh.driverPhone,
      driverLicense: veh.driverLicense || "",
      insuranceExpiry: veh.insuranceExpiry ? new Date(veh.insuranceExpiry).toISOString().split("T")[0] : "",
    });
    setIsVehOpen(true);
  };

  const handleDeleteVeh = async (id: string) => {
    if (!confirm("Are you sure you want to remove this vehicle?")) return;
    try {
      await api.delete(`/transport/vehicles/${id}`);
      toast.success("Vehicle removed successfully");
      fetchVehicles();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete vehicle");
    }
  };

  const handleRouteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingRoute(true);
      await api.post("/transport/routes", {
        ...routeForm,
        monthlyFee: Number(routeForm.monthlyFee),
      });
      toast.success("Transport route defined successfully");
      setIsRouteOpen(false);
      setRouteForm({
        name: "",
        vehicleId: "",
        monthlyFee: "0",
        stops: [{ name: "", pickupTime: "", dropTime: "", order: 1 }],
      });
      fetchRoutes();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to create route");
    } finally {
      setSavingRoute(false);
    }
  };

  const handleAddStop = () => {
    setRouteForm((prev: any) => ({
      ...prev,
      stops: [...prev.stops, { name: "", pickupTime: "", dropTime: "", order: prev.stops.length + 1 }],
    }));
  };

  const handleStopChange = (index: number, field: string, value: string) => {
    setRouteForm((prev: any) => {
      const updatedStops = prev.stops.map((stop: any, idx: number) => {
        if (idx === index) {
          return { ...stop, [field]: value };
        }
        return stop;
      });
      return { ...prev, stops: updatedStops };
    });
  };

  const handleRemoveStop = (index: number) => {
    setRouteForm((prev: any) => {
      const updated = prev.stops.filter((_: any, idx: number) => idx !== index);
      const reordered = updated.map((stop: any, idx: number) => ({ ...stop, order: idx + 1 }));
      return { ...prev, stops: reordered };
    });
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoute) return;
    try {
      setAssigning(true);
      await api.post(`/transport/routes/${selectedRoute._id}/assign`, {
        studentId: assignForm.studentId,
      });
      toast.success("Student assigned to transport route");
      setIsAssignOpen(false);
      setAssignForm({ studentId: "" });
      fetchRoutes();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to assign student");
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassignStudent = async (routeId: string, studentId: string) => {
    if (!confirm("Are you sure you want to remove this student from this transport route?")) return;
    try {
      await api.post(`/transport/routes/${routeId}/unassign`, { studentId });
      toast.success("Student unassigned successfully");
      fetchRoutes();
      fetchStats();
    } catch (err) {
      toast.error("Failed to unassign student");
    }
  };

  const resetVehForm = () => {
    setVehForm({
      vehicleNumber: "",
      type: "bus",
      capacity: "",
      driverName: "",
      driverPhone: "",
      driverLicense: "",
      insuranceExpiry: "",
    });
    setEditingVehId(null);
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Transport Management</h1>
          <p className="text-muted-foreground">Manage routes, bus stops, vehicles, and student boarding assignments.</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" onClick={() => setIsRouteOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add Route
            </Button>
            <Button className="bg-indigo-600 text-white hover:bg-indigo-700" onClick={() => setIsVehOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add Vehicle
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <>
          {stats && (
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Vehicles</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <Bus className="h-8 w-8 text-[#3ecf8e]" />
                  <div className="text-3xl font-bold">{stats.totalVehicles}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Active Routes</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <MapPin className="h-8 w-8 text-indigo-500" />
                  <div className="text-3xl font-bold">{stats.totalRoutes}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Boarded Students</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <Users className="h-8 w-8 text-emerald-500" />
                  <div className="text-3xl font-bold">{stats.totalStudents}</div>
                </CardContent>
              </Card>
            </div>
          )}

          <Tabs defaultValue="routes" className="space-y-4">
            <TabsList>
              <TabsTrigger value="routes">Routes & Stops</TabsTrigger>
              <TabsTrigger value="vehicles">Fleet Vehicles</TabsTrigger>
            </TabsList>

            {/* Routes Tab */}
            <TabsContent value="routes" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Transport Routing Channels</h3>
                {isAdmin && (
                  <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" onClick={() => setIsRouteOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" /> Add Route
                  </Button>
                )}
              </div>

              {routes.length === 0 ? (
                <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
                  <MapPin className="h-10 w-10 text-muted-foreground mb-4" />
                  <h3 className="font-semibold text-lg">No Routes Configured</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mt-1">
                    Begin mapping stop timings, vehicle assignments, and routing directories here.
                  </p>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {routes.map((route) => {
                    const isExpanded = expandedRouteId === route._id;
                    return (
                      <Card key={route._id} className="hover:shadow-md transition-shadow border">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <CardTitle className="text-xl font-bold leading-tight">{route.name}</CardTitle>
                              <CardDescription className="text-xs mt-1">
                                Vehicle: <strong>{route.vehicle?.vehicleNumber || "None"}</strong> | Monthly Fee: <strong>${route.monthlyFee}</strong>
                              </CardDescription>
                            </div>
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setExpandedRouteId(isExpanded ? null : route._id)}>
                              {isExpanded ? <ChevronUp /> : <ChevronDown />}
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="py-2 text-xs space-y-4">
                          <div className="flex justify-between text-muted-foreground">
                            <span>Stops Count: <strong>{route.stops.length}</strong></span>
                            <span>Assigned Students: <strong>{route.students.length}</strong></span>
                          </div>

                          {isExpanded && (
                            <div className="space-y-4 pt-2 border-t animate-in fade-in slide-in-from-top-1 duration-200">
                              {/* Stops listings */}
                              <div className="space-y-1">
                                <h4 className="font-bold text-xs text-foreground uppercase tracking-wider">Stop Timings</h4>
                                <div className="space-y-1 max-h-40 overflow-y-auto">
                                  {route.stops.map((stop, idx) => (
                                    <div key={idx} className="flex justify-between items-center p-2 bg-muted/30 rounded border">
                                      <span className="font-semibold">{stop.name}</span>
                                      <span className="text-muted-foreground">Pickup: {stop.pickupTime} | Drop: {stop.dropTime}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Student listings */}
                              <div className="space-y-1">
                                <div className="flex justify-between items-center mb-1">
                                  <h4 className="font-bold text-xs text-foreground uppercase tracking-wider">Assigned Students</h4>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs px-2"
                                    onClick={() => { setSelectedRoute(route); setIsAssignOpen(true); }}
                                  >
                                    Assign Student
                                  </Button>
                                </div>
                                <div className="space-y-1 max-h-40 overflow-y-auto">
                                  {route.students.length === 0 ? (
                                    <div className="text-muted-foreground italic py-1 text-center">No students boarded to this route.</div>
                                  ) : (
                                    route.students.map((student) => (
                                      <div key={student._id} className="flex justify-between items-center p-2 bg-muted/20 border rounded">
                                        <span>{student.name}</span>
                                        <Button
                                          size="icon"
                                          variant="ghost"
                                          className="h-6 w-6 text-rose-500 hover:text-rose-600"
                                          onClick={() => handleUnassignStudent(route._id, student._id)}
                                        >
                                          <Trash className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* Vehicles Tab */}
            <TabsContent value="vehicles" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Fleet Management</h3>
                {isAdmin && (
                  <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" onClick={() => setIsVehOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" /> Add Vehicle
                  </Button>
                )}
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plate #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead>Driver Name</TableHead>
                    <TableHead>Driver Phone</TableHead>
                    <TableHead>Insurance Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vehicles.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                        No fleet vehicles registered.
                      </TableCell>
                    </TableRow>
                  ) : (
                    vehicles.map((v) => {
                      const isInsured = v.insuranceExpiry ? new Date(v.insuranceExpiry) > new Date() : true;
                      return (
                        <TableRow key={v._id}>
                          <TableCell className="font-mono text-xs font-bold text-indigo-500">{v.vehicleNumber}</TableCell>
                          <TableCell className="capitalize">{v.type}</TableCell>
                          <TableCell>{v.capacity} seats</TableCell>
                          <TableCell>{v.driverName}</TableCell>
                          <TableCell>
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3 text-muted-foreground" />
                              {v.driverPhone}
                            </span>
                          </TableCell>
                          <TableCell>
                            {v.insuranceExpiry ? (
                              isInsured ? (
                                <Badge className="bg-emerald-500">Insured</Badge>
                              ) : (
                                <Badge variant="destructive" className="flex items-center gap-1 w-max">
                                  <ShieldAlert className="h-3 w-3" /> Expired
                                </Badge>
                              )
                            ) : (
                              "-"
                            )}
                          </TableCell>
                          <TableCell className="text-right flex gap-2 justify-end">
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground" onClick={() => handleEditVehClick(v)}>
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-500 hover:text-rose-600" onClick={() => handleDeleteVeh(v._id)}>
                              <Trash className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>

          {/* Assign Student Dialog */}
          {selectedRoute && (
            <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
              <DialogContent className="max-w-md">
                <form onSubmit={handleAssignSubmit}>
                  <DialogHeader>
                    <DialogTitle>Assign Student to Transport</DialogTitle>
                    <DialogDescription>
                      Board a student to "<strong>{selectedRoute.name}</strong>". Monthly fee is <strong>${selectedRoute.monthlyFee}</strong>.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="assignStud" className="text-right">Student</Label>
                      <Select
                        value={assignForm.studentId}
                        onValueChange={(val) => setAssignForm({ studentId: val })}
                      >
                        <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Select Student" />
                        </SelectTrigger>
                        <SelectContent>
                          {students
                            .filter((s) => !selectedRoute.students.some((rs) => rs._id === s._id))
                            .map((stud) => (
                              <SelectItem key={stud._id} value={stud._id}>{stud.name} ({stud.email})</SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={assigning}>
                      {assigning && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Board Student
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </>
      )}

      {/* Define Route Dialog */}
      <Dialog open={isRouteOpen} onOpenChange={setIsRouteOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <form onSubmit={handleRouteSubmit}>
            <DialogHeader>
              <DialogTitle>Define Transport Route</DialogTitle>
              <DialogDescription>
                Create route paths, stop timings, and associate standard fleet vehicles.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="routeName" className="text-right">Route Name</Label>
                <Input
                  id="routeName"
                  className="col-span-3"
                  placeholder="e.g. Route A - North Side"
                  value={routeForm.name}
                  onChange={(e) => setRouteForm({ ...routeForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="routeVeh" className="text-right">Vehicle</Label>
                <Select
                  value={routeForm.vehicleId}
                  onValueChange={(val) => setRouteForm({ ...routeForm, vehicleId: val })}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select Vehicle" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v) => (
                      <SelectItem key={v._id} value={v._id}>{v.vehicleNumber} ({v.driverName})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="routeFee" className="text-right">Monthly Fee</Label>
                <Input
                  id="routeFee"
                  type="number"
                  className="col-span-3"
                  value={routeForm.monthlyFee}
                  onChange={(e) => setRouteForm({ ...routeForm, monthlyFee: e.target.value })}
                />
              </div>

              {/* Stops input header */}
              <div className="border-t pt-4 mt-2">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-bold text-sm">Stops & Timings</h4>
                  <Button type="button" size="sm" variant="outline" onClick={handleAddStop}>
                    Add Stop
                  </Button>
                </div>

                {routeForm.stops.map((stop: any, idx: number) => (
                  <div key={idx} className="flex gap-2 items-center mb-2">
                    <span className="text-xs font-bold text-muted-foreground w-6">#{idx + 1}</span>
                    <Input
                      placeholder="Stop name"
                      className="flex-grow"
                      value={stop.name}
                      onChange={(e) => handleStopChange(idx, "name", e.target.value)}
                      required
                    />
                    <Input
                      type="time"
                      className="w-24 text-xs"
                      value={stop.pickupTime}
                      onChange={(e) => handleStopChange(idx, "pickupTime", e.target.value)}
                      required
                    />
                    <Input
                      type="time"
                      className="w-24 text-xs"
                      value={stop.dropTime}
                      onChange={(e) => handleStopChange(idx, "dropTime", e.target.value)}
                      required
                    />
                    {routeForm.stops.length > 1 && (
                      <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-rose-500 hover:text-rose-600" onClick={() => handleRemoveStop(idx)}>
                        <Trash className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingRoute}>
                {savingRoute && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Route Config
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Define Vehicle Dialog */}
      <Dialog open={isVehOpen} onOpenChange={(open) => { setIsVehOpen(open); if (!open) resetVehForm(); }}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleVehicleSubmit}>
            <DialogHeader>
              <DialogTitle>{editingVehId ? "Edit Vehicle" : "Add Vehicle to Fleet"}</DialogTitle>
              <DialogDescription>Provide license, capacities, and driver assignments for transport routing.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="vehNum" className="text-right">Plate Number</Label>
                <Input
                  id="vehNum"
                  className="col-span-3"
                  placeholder="e.g. BA-1-PA-1234"
                  value={vehForm.vehicleNumber}
                  onChange={(e) => setVehForm({ ...vehForm, vehicleNumber: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="vehType" className="text-right">Type</Label>
                <Select
                  value={vehForm.type}
                  onValueChange={(val) => setVehForm({ ...vehForm, type: val })}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bus">School Bus</SelectItem>
                    <SelectItem value="van">Van</SelectItem>
                    <SelectItem value="car">Car</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="vehCap" className="text-right">Capacity</Label>
                <Input
                  id="vehCap"
                  type="number"
                  className="col-span-3"
                  value={vehForm.capacity}
                  onChange={(e) => setVehForm({ ...vehForm, capacity: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="driverName" className="text-right">Driver</Label>
                <Input
                  id="driverName"
                  className="col-span-3"
                  value={vehForm.driverName}
                  onChange={(e) => setVehForm({ ...vehForm, driverName: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="driverPhone" className="text-right">Phone</Label>
                <Input
                  id="driverPhone"
                  className="col-span-3"
                  value={vehForm.driverPhone}
                  onChange={(e) => setVehForm({ ...vehForm, driverPhone: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="driverLicense" className="text-right">License</Label>
                <Input
                  id="driverLicense"
                  className="col-span-3"
                  value={vehForm.driverLicense}
                  onChange={(e) => setVehForm({ ...vehForm, driverLicense: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="insExp" className="text-right">Insurance Exp</Label>
                <Input
                  id="insExp"
                  type="date"
                  className="col-span-3"
                  value={vehForm.insuranceExpiry}
                  onChange={(e) => setVehForm({ ...vehForm, insuranceExpiry: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingVeh}>
                {savingVeh && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Vehicle
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
