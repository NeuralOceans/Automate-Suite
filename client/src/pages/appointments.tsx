import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar, Clock, Plus, Trash2, Check, X, User } from "lucide-react";
import type { WebsiteProject, BookingAvailability, Appointment } from "@shared/schema";

const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return <Badge variant="secondary">Pending</Badge>;
    case "confirmed":
      return <Badge variant="default">Confirmed</Badge>;
    case "cancelled":
      return <Badge variant="destructive">Cancelled</Badge>;
    case "completed":
      return <Badge variant="outline">Completed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default function AppointmentsPage() {
  const { toast } = useToast();
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSlot, setNewSlot] = useState({
    dayOfWeek: "0",
    startTime: "09:00",
    endTime: "17:00",
    slotDuration: "30",
    bufferTime: "15",
    enabled: true,
  });

  const { data: projects, isLoading: projectsLoading } = useQuery<WebsiteProject[]>({
    queryKey: ["/api/website-projects"],
  });

  const { data: availability, isLoading: availabilityLoading } = useQuery<BookingAvailability[]>({
    queryKey: ["/api/booking-availability", selectedProject],
    enabled: !!selectedProject,
  });

  const { data: appointmentsList, isLoading: appointmentsLoading } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments", selectedProject],
    enabled: !!selectedProject,
  });

  const createAvailabilityMutation = useMutation({
    mutationFn: (data: {
      projectId: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      slotDuration: number;
      bufferTime: number;
      enabled: boolean;
    }) => apiRequest("POST", "/api/booking-availability", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/booking-availability", selectedProject] });
      toast({ title: "Availability slot added" });
      setShowAddForm(false);
      setNewSlot({
        dayOfWeek: "0",
        startTime: "09:00",
        endTime: "17:00",
        slotDuration: "30",
        bufferTime: "15",
        enabled: true,
      });
    },
    onError: () => toast({ title: "Failed to add availability", variant: "destructive" }),
  });

  const deleteAvailabilityMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/booking-availability/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/booking-availability", selectedProject] });
      toast({ title: "Availability slot deleted" });
    },
    onError: () => toast({ title: "Failed to delete slot", variant: "destructive" }),
  });

  const updateAppointmentStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest("PATCH", `/api/appointments/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments", selectedProject] });
      toast({ title: "Appointment status updated" });
    },
    onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
  });

  const deleteAppointmentMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/appointments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments", selectedProject] });
      toast({ title: "Appointment deleted" });
    },
    onError: () => toast({ title: "Failed to delete appointment", variant: "destructive" }),
  });

  const handleAddAvailability = () => {
    createAvailabilityMutation.mutate({
      projectId: selectedProject,
      dayOfWeek: parseInt(newSlot.dayOfWeek),
      startTime: newSlot.startTime,
      endTime: newSlot.endTime,
      slotDuration: parseInt(newSlot.slotDuration),
      bufferTime: parseInt(newSlot.bufferTime),
      enabled: newSlot.enabled,
    });
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-appointments-title">
            <Calendar className="h-6 w-6 text-primary" />
            Appointment Booking
          </h1>
          <p className="text-sm text-muted-foreground">Manage your booking availability and appointments</p>
        </div>
        <Select value={selectedProject} onValueChange={setSelectedProject} data-testid="select-project">
          <SelectTrigger className="w-[220px]" data-testid="trigger-select-project">
            <SelectValue placeholder="Select a project" />
          </SelectTrigger>
          <SelectContent>
            {projectsLoading ? (
              <SelectItem value="loading" disabled>Loading...</SelectItem>
            ) : projects?.length ? (
              projects.map((p) => (
                <SelectItem key={p.id} value={p.id} data-testid={`select-project-option-${p.id}`}>
                  {p.businessName}
                </SelectItem>
              ))
            ) : (
              <SelectItem value="none" disabled>No projects</SelectItem>
            )}
          </SelectContent>
        </Select>
      </div>

      {!selectedProject ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Select a Project</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Choose a website project to manage booking availability and view appointments.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Booking Availability
              </CardTitle>
              <Button
                size="sm"
                onClick={() => setShowAddForm(!showAddForm)}
                data-testid="button-add-availability"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Slot
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {showAddForm && (
                <Card>
                  <CardContent className="p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-sm font-medium">Day of Week</label>
                        <Select
                          value={newSlot.dayOfWeek}
                          onValueChange={(val) => setNewSlot({ ...newSlot, dayOfWeek: val })}
                        >
                          <SelectTrigger data-testid="select-day-of-week">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {dayNames.map((day, i) => (
                              <SelectItem key={i} value={String(i)}>{day}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium">Start Time</label>
                        <Input
                          type="time"
                          value={newSlot.startTime}
                          onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                          data-testid="input-start-time"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium">End Time</label>
                        <Input
                          type="time"
                          value={newSlot.endTime}
                          onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                          data-testid="input-end-time"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium">Slot Duration (min)</label>
                        <Input
                          type="number"
                          value={newSlot.slotDuration}
                          onChange={(e) => setNewSlot({ ...newSlot, slotDuration: e.target.value })}
                          min="5"
                          max="120"
                          data-testid="input-slot-duration"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium">Buffer Time (min)</label>
                        <Input
                          type="number"
                          value={newSlot.bufferTime}
                          onChange={(e) => setNewSlot({ ...newSlot, bufferTime: e.target.value })}
                          min="0"
                          max="60"
                          data-testid="input-buffer-time"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium">Enabled</label>
                        <Select
                          value={newSlot.enabled ? "true" : "false"}
                          onValueChange={(val) => setNewSlot({ ...newSlot, enabled: val === "true" })}
                        >
                          <SelectTrigger data-testid="select-enabled">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="true">Yes</SelectItem>
                            <SelectItem value="false">No</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Button
                        onClick={handleAddAvailability}
                        disabled={createAvailabilityMutation.isPending}
                        data-testid="button-save-availability"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Save
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowAddForm(false)}
                        data-testid="button-cancel-availability"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {availabilityLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-14" />
                  ))}
                </div>
              ) : availability && availability.length > 0 ? (
                <div className="space-y-2">
                  {availability.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-4 p-3 border rounded-md flex-wrap"
                      data-testid={`availability-slot-${slot.id}`}
                    >
                      <div className="flex items-center gap-3 flex-wrap">
                        <Badge variant={slot.enabled ? "default" : "secondary"}>
                          {dayNames[slot.dayOfWeek]}
                        </Badge>
                        <span className="text-sm">
                          {slot.startTime} - {slot.endTime}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {slot.slotDuration}min slots
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {slot.bufferTime}min buffer
                        </span>
                        {!slot.enabled && (
                          <Badge variant="outline">Disabled</Badge>
                        )}
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteAvailabilityMutation.mutate(slot.id)}
                        disabled={deleteAvailabilityMutation.isPending}
                        data-testid={`button-delete-availability-${slot.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <h3 className="font-medium mb-1">No availability slots</h3>
                  <p className="text-sm text-muted-foreground">
                    Add availability slots to let visitors book appointments.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4" />
                Appointments
              </CardTitle>
            </CardHeader>
            <CardContent>
              {appointmentsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : appointmentsList && appointmentsList.length > 0 ? (
                <div className="space-y-3">
                  {appointmentsList.map((appt) => (
                    <div
                      key={appt.id}
                      className="flex items-center justify-between gap-4 p-4 border rounded-md flex-wrap"
                      data-testid={`appointment-row-${appt.id}`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm" data-testid={`text-appointment-name-${appt.id}`}>
                            {appt.visitorName}
                          </span>
                          {getStatusBadge(appt.status)}
                        </div>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {appt.appointmentDate}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {appt.startTime} - {appt.endTime}
                          </span>
                          <span>{appt.visitorEmail}</span>
                          {appt.visitorPhone && <span>{appt.visitorPhone}</span>}
                        </div>
                        {appt.notes && (
                          <p className="text-xs text-muted-foreground">{appt.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Select
                          value={appt.status}
                          onValueChange={(val) =>
                            updateAppointmentStatusMutation.mutate({ id: appt.id, status: val })
                          }
                        >
                          <SelectTrigger className="w-[140px]" data-testid={`select-status-${appt.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteAppointmentMutation.mutate(appt.id)}
                          disabled={deleteAppointmentMutation.isPending}
                          data-testid={`button-delete-appointment-${appt.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <h3 className="font-medium mb-1">No appointments yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Appointments will appear here when visitors book through your website.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
