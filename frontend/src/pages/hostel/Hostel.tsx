import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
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
import { Progress } from "@/components/ui/progress";
import { Loader2, Plus, Home, Users, CheckCircle, Bed, ShieldAlert, Trash, Edit, Wifi, HelpCircle } from "lucide-react";
import type { Room, HostelAllocation, user } from "@/types";

const AMENITIES_LIST = ["WiFi", "AC", "Attached Bathroom", "Study Table", "Geyser"];

export default function Hostel() {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);
  
  // Tabs state
  const [rooms, setRooms] = useState<Room[]>([]);
  const [allocations, setAllocations] = useState<HostelAllocation[]>([]);
  const [students, setStudents] = useState<user[]>([]);

  // Dialog state
  const [isRoomOpen, setIsRoomOpen] = useState(false);
  const [isAllocOpen, setIsAllocOpen] = useState(false);

  // Form State - Room
  const [savingRoom, setSavingRoom] = useState(false);
  const [roomForm, setRoomForm] = useState<any>({
    roomNumber: "",
    building: "",
    floor: "",
    type: "double",
    capacity: "2",
    monthlyRent: "0",
    amenities: [],
  });
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);

  // Form State - Allocate
  const [savingAlloc, setSavingAlloc] = useState(false);
  const [allocForm, setAllocForm] = useState({
    studentId: "",
    roomId: "",
    remarks: "",
  });

  const [deallocatingId, setDeallocatingId] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      const { data } = await api.get("/hostel/stats");
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRooms = async () => {
    try {
      const { data } = await api.get("/hostel/rooms");
      setRooms(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAllocations = async () => {
    try {
      const { data } = await api.get("/hostel/allocations");
      setAllocations(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchStats(),
        fetchRooms(),
        fetchAllocations(),
        (async () => {
          const { data } = await api.get("/users?role=student&limit=100");
          setStudents(data.users || []);
        })(),
      ]);
    } catch (err) {
      toast.error("Failed to load hostel data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const handleRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingRoom(true);
      const payload = {
        ...roomForm,
        floor: Number(roomForm.floor),
        capacity: Number(roomForm.capacity),
        monthlyRent: Number(roomForm.monthlyRent),
      };

      if (editingRoomId) {
        await api.put(`/hostel/rooms/${editingRoomId}`, payload);
        toast.success("Room updated successfully");
      } else {
        await api.post("/hostel/rooms", payload);
        toast.success("Room added successfully");
      }

      setIsRoomOpen(false);
      resetRoomForm();
      fetchRooms();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save room");
    } finally {
      setSavingRoom(false);
    }
  };

  const handleEditRoomClick = (room: Room) => {
    setEditingRoomId(room._id);
    setRoomForm({
      roomNumber: room.roomNumber,
      building: room.building,
      floor: room.floor.toString(),
      type: room.type,
      capacity: room.capacity.toString(),
      monthlyRent: room.monthlyRent.toString(),
      amenities: room.amenities || [],
    });
    setIsRoomOpen(true);
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm("Are you sure you want to delete this room?")) return;
    try {
      await api.delete(`/hostel/rooms/${id}`);
      toast.success("Room deleted successfully");
      fetchRooms();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete room");
    }
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingAlloc(true);
      await api.post("/hostel/allocate", allocForm);
      toast.success("Student allocated successfully");
      setIsAllocOpen(false);
      setAllocForm({ studentId: "", roomId: "", remarks: "" });
      fetchAllocations();
      fetchRooms();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to allocate student");
    } finally {
      setSavingAlloc(false);
    }
  };

  const handleDeallocate = async (allocation: HostelAllocation) => {
    if (!confirm(`Are you sure you want to deallocate student ${allocation.student.name}?`)) return;
    try {
      setDeallocatingId(allocation._id);
      await api.post("/hostel/deallocate", {
        studentId: allocation.student._id,
        roomId: allocation.room._id,
      });
      toast.success("Student check-out processed");
      fetchAllocations();
      fetchRooms();
      fetchStats();
    } catch (err) {
      toast.error("Failed to check out student");
    } finally {
      setDeallocatingId(null);
    }
  };

  const handleAmenityToggle = (amenity: string) => {
    setRoomForm((prev: any) => {
      const alreadyHas = prev.amenities.includes(amenity);
      const updated = alreadyHas
        ? prev.amenities.filter((a: string) => a !== amenity)
        : [...prev.amenities, amenity];
      return { ...prev, amenities: updated };
    });
  };

  const resetRoomForm = () => {
    setRoomForm({
      roomNumber: "",
      building: "",
      floor: "",
      type: "double",
      capacity: "2",
      monthlyRent: "0",
      amenities: [],
    });
    setEditingRoomId(null);
  };

  const getOccupancyColor = (current: number, total: number) => {
    if (current === 0) return "text-emerald-500";
    if (current >= total) return "text-rose-500";
    return "text-amber-500";
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Hostel & Accommodation</h1>
          <p className="text-muted-foreground">Manage rooms, buildings, amenities, and boarding allocations.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <>
          {stats && (
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Rooms</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <Home className="h-8 w-8 text-[#3ecf8e]" />
                  <div className="text-3xl font-bold">{stats.totalRooms}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Occupied Rooms</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <CheckCircle className="h-8 w-8 text-emerald-500" />
                  <div className="text-3xl font-bold">{stats.occupiedRooms}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Residents</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <Users className="h-8 w-8 text-indigo-500" />
                  <div className="text-3xl font-bold">{stats.occupiedBeds}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Vacant Beds</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <Bed className="h-8 w-8 text-teal-500" />
                  <div className="text-3xl font-bold text-teal-500">{stats.vacantBeds}</div>
                </CardContent>
              </Card>
            </div>
          )}

          <Tabs defaultValue="rooms" className="space-y-4">
            <TabsList>
              <TabsTrigger value="rooms">Rooms Inventory</TabsTrigger>
              <TabsTrigger value="allocations">Student Allocations</TabsTrigger>
            </TabsList>

            {/* Rooms Tab */}
            <TabsContent value="rooms" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Room Index</h3>
                <Dialog open={isRoomOpen} onOpenChange={(open) => { setIsRoomOpen(open); if (!open) resetRoomForm(); }}>
                  <DialogTrigger asChild>
                    <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                      <Plus className="mr-2 h-4 w-4" /> Add Room
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <form onSubmit={handleRoomSubmit}>
                      <DialogHeader>
                        <DialogTitle>{editingRoomId ? "Edit Room" : "Add Room"}</DialogTitle>
                        <DialogDescription>Define layout, rates, and amenities for hostel boarders.</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="roomNum" className="text-right">Room #</Label>
                          <Input
                            id="roomNum"
                            className="col-span-3"
                            placeholder="e.g. 101"
                            value={roomForm.roomNumber}
                            onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="building" className="text-right">Building</Label>
                          <Input
                            id="building"
                            className="col-span-3"
                            placeholder="e.g. Block A"
                            value={roomForm.building}
                            onChange={(e) => setRoomForm({ ...roomForm, building: e.target.value })}
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="floor" className="text-right">Floor</Label>
                          <Input
                            id="floor"
                            type="number"
                            className="col-span-3"
                            value={roomForm.floor}
                            onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="roomType" className="text-right">Room Type</Label>
                          <Select
                            value={roomForm.type}
                            onValueChange={(val) => setRoomForm({ ...roomForm, type: val })}
                          >
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select Type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="single">Single Bed</SelectItem>
                              <SelectItem value="double">Double Bed</SelectItem>
                              <SelectItem value="dormitory">Dormitory</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="capacity" className="text-right">Capacity</Label>
                          <Input
                            id="capacity"
                            type="number"
                            className="col-span-3"
                            value={roomForm.capacity}
                            onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })}
                            required
                            min={1}
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="rent" className="text-right">Monthly Rent</Label>
                          <Input
                            id="rent"
                            type="number"
                            className="col-span-3"
                            value={roomForm.monthlyRent}
                            onChange={(e) => setRoomForm({ ...roomForm, monthlyRent: e.target.value })}
                          />
                        </div>

                        {/* Amenities */}
                        <div className="grid grid-cols-4 gap-4 items-start border-t pt-4">
                          <Label className="text-right pt-1">Amenities</Label>
                          <div className="col-span-3 flex flex-wrap gap-2">
                            {AMENITIES_LIST.map((amenity) => {
                              const checked = roomForm.amenities.includes(amenity);
                              return (
                                <Button
                                  key={amenity}
                                  type="button"
                                  size="sm"
                                  variant={checked ? "default" : "outline"}
                                  onClick={() => handleAmenityToggle(amenity)}
                                  className="text-xs"
                                >
                                  {amenity}
                                </Button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingRoom}>
                          {savingRoom && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Save Room
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {rooms.length === 0 ? (
                <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
                  <Home className="h-10 w-10 text-muted-foreground mb-4" />
                  <h3 className="font-semibold text-lg">No Rooms Registered</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mt-1">
                    Add single/double bed capacities, building locations, and pricing metrics here.
                  </p>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                  {rooms.map((room) => {
                    const currentCount = room.occupants.length;
                    const totalCount = room.capacity;
                    const fillPercentage = Math.round((currentCount / totalCount) * 100);
                    
                    return (
                      <Card key={room._id} className="hover:shadow-md transition-shadow border flex flex-col">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start gap-2">
                            <Badge variant="outline" className="capitalize">
                              {room.type} Room
                            </Badge>
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground" onClick={() => handleEditRoomClick(room)}>
                                <Edit className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-500 hover:text-rose-600" onClick={() => handleDeleteRoom(room._id)}>
                                <Trash className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                          <CardTitle className="text-xl font-bold leading-tight mt-1">
                            Room {room.roomNumber}
                          </CardTitle>
                          <CardDescription className="text-xs">
                            {room.building} | Floor {room.floor}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="py-2 flex-grow text-xs space-y-3">
                          <div className="space-y-1">
                            <div className="flex justify-between font-medium">
                              <span>Occupancy Status:</span>
                              <span className={getOccupancyColor(currentCount, totalCount)}>
                                {currentCount} / {totalCount} beds
                              </span>
                            </div>
                            <Progress value={fillPercentage} className="h-2" />
                          </div>

                          <div className="flex flex-wrap gap-1 pt-2">
                            {room.amenities.map((amenity) => (
                              <Badge key={amenity} variant="secondary" className="text-[10px]">
                                {amenity === "WiFi" && <Wifi className="h-2.5 w-2.5 mr-0.5 inline-block" />}
                                {amenity}
                              </Badge>
                            ))}
                          </div>
                        </CardContent>
                        <CardFooter className="pt-2 border-t mt-auto flex justify-between items-center bg-muted/10 text-xs p-3">
                          <span className="text-muted-foreground font-semibold">Monthly Rent:</span>
                          <span className="font-extrabold text-indigo-500">${room.monthlyRent}</span>
                        </CardFooter>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* Allocations Tab */}
            <TabsContent value="allocations" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Room Allotments</h3>
                <Dialog open={isAllocOpen} onOpenChange={setIsAllocOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                      <Plus className="mr-2 h-4 w-4" /> Allocate Room
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <form onSubmit={handleAllocateSubmit}>
                      <DialogHeader>
                        <DialogTitle>Allocate Student to Room</DialogTitle>
                        <DialogDescription>Assign vacant beds matching building preferences to enrolled students.</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="student" className="text-right">Student</Label>
                          <Select
                            value={allocForm.studentId}
                            onValueChange={(val) => setAllocForm({ ...allocForm, studentId: val })}
                          >
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select Student" />
                            </SelectTrigger>
                            <SelectContent>
                              {students
                                .filter((s) => !allocations.some((al) => al.student._id === s._id && al.status === "active"))
                                .map((stud) => (
                                  <SelectItem key={stud._id} value={stud._id}>{stud.name} ({stud.email})</SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="room" className="text-right">Room</Label>
                          <Select
                            value={allocForm.roomId}
                            onValueChange={(val) => setAllocForm({ ...allocForm, roomId: val })}
                          >
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select Room" />
                            </SelectTrigger>
                            <SelectContent>
                              {rooms
                                .filter((r) => r.occupants.length < r.capacity)
                                .map((room) => (
                                  <SelectItem key={room._id} value={room._id}>
                                    Room {room.roomNumber} ({room.building} - {room.capacity - room.occupants.length} vacant)
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="remarks" className="text-right">Remarks</Label>
                          <Input
                            id="remarks"
                            className="col-span-3"
                            value={allocForm.remarks}
                            onChange={(e) => setAllocForm({ ...allocForm, remarks: e.target.value })}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingAlloc}>
                          {savingAlloc && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Allocate Room
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Room #</TableHead>
                    <TableHead>Building</TableHead>
                    <TableHead>Monthly Rent</TableHead>
                    <TableHead>Check-in Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allocations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                        No active allotments found in database.
                      </TableCell>
                    </TableRow>
                  ) : (
                    allocations.map((alloc) => (
                      <TableRow key={alloc._id}>
                        <TableCell className="font-semibold">{alloc.student?.name || "Student"}</TableCell>
                        <TableCell>Room {alloc.room?.roomNumber}</TableCell>
                        <TableCell>{alloc.room?.building}</TableCell>
                        <TableCell className="font-bold text-indigo-500">${alloc.room?.monthlyRent}</TableCell>
                        <TableCell>{new Date(alloc.checkInDate).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={alloc.status === "active" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-slate-500/10 text-slate-500 border-slate-500/20"}>
                            {alloc.status === "active" ? "Active" : "Checked Out"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {alloc.status === "active" ? (
                            <Button
                              size="sm"
                              className="bg-rose-500 hover:bg-rose-600 text-white"
                              onClick={() => handleDeallocate(alloc)}
                              disabled={deallocatingId === alloc._id}
                            >
                              {deallocatingId === alloc._id && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                              Check Out
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">Checked Out</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
