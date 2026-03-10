import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { CalendarDays, Plus, ChevronLeft, ChevronRight, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";

interface ContentCalendarItem {
  id: string;
  orgId: string;
  userId: string;
  title: string;
  content: string;
  channel: string;
  contentType: string;
  scheduledDate: string;
  scheduledTime: string;
  status: string;
  aiGenerated: boolean;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
}

const CHANNELS = [
  { value: "all", label: "All" },
  { value: "social_media", label: "Social Media" },
  { value: "blog", label: "Blog" },
  { value: "email", label: "Email" },
  { value: "newsletter", label: "Newsletter" },
];

const STATUSES = [
  { value: "idea", label: "Idea" },
  { value: "draft", label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Published" },
];

const CONTENT_TYPES = [
  { value: "post", label: "Post" },
  { value: "story", label: "Story" },
  { value: "reel", label: "Reel" },
  { value: "article", label: "Article" },
  { value: "newsletter", label: "Newsletter" },
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getStatusBadgeVariant(status: string): "secondary" | "default" | "outline" | "destructive" {
  switch (status) {
    case "idea":
      return "secondary";
    case "draft":
      return "default";
    case "scheduled":
      return "outline";
    case "published":
      return "default";
    default:
      return "secondary";
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case "idea":
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
    case "draft":
      return "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300";
    case "scheduled":
      return "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300";
    case "published":
      return "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300";
    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
  }
}

function formatChannelLabel(channel: string): string {
  return CHANNELS.find((c) => c.value === channel)?.label || channel;
}

function formatDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export default function ContentCalendarPage() {
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [channelFilter, setChannelFilter] = useState("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ContentCalendarItem | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    channel: "social_media",
    contentType: "post",
    scheduledDate: "",
    scheduledTime: "09:00",
    status: "draft",
  });

  const [aiFormData, setAiFormData] = useState({
    topic: "",
    channel: "social_media",
    startDate: "",
    numberOfItems: "3",
  });

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
  const startDayOfWeek = firstDayOfMonth.getDay();
  const daysInMonth = lastDayOfMonth.getDate();

  const startDate = formatDate(currentYear, currentMonth, 1);
  const endDate = formatDate(currentYear, currentMonth, daysInMonth);

  const { data: items, isLoading } = useQuery<ContentCalendarItem[]>({
    queryKey: ["/api/content-calendar", `?startDate=${startDate}&endDate=${endDate}`],
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) =>
      apiRequest("POST", "/api/content-calendar", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-calendar"] });
      toast({ title: "Content item created" });
      setCreateDialogOpen(false);
      resetForm();
    },
    onError: () => toast({ title: "Failed to create item", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof formData }) =>
      apiRequest("PATCH", `/api/content-calendar/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-calendar"] });
      toast({ title: "Content item updated" });
      setEditDialogOpen(false);
      setSelectedItem(null);
    },
    onError: () => toast({ title: "Failed to update item", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("DELETE", `/api/content-calendar/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-calendar"] });
      toast({ title: "Content item deleted" });
      setEditDialogOpen(false);
      setSelectedItem(null);
    },
    onError: () => toast({ title: "Failed to delete item", variant: "destructive" }),
  });

  const aiGenerateMutation = useMutation({
    mutationFn: (data: { topic: string; channel: string; startDate: string; numberOfItems: number }) =>
      apiRequest("POST", "/api/content-calendar/generate", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-calendar"] });
      toast({ title: "AI content generated successfully" });
      setAiDialogOpen(false);
      setAiFormData({ topic: "", channel: "social_media", startDate: "", numberOfItems: "3" });
    },
    onError: () => toast({ title: "Failed to generate content", variant: "destructive" }),
  });

  function resetForm() {
    setFormData({
      title: "",
      content: "",
      channel: "social_media",
      contentType: "post",
      scheduledDate: "",
      scheduledTime: "09:00",
      status: "draft",
    });
  }

  function handlePrevMonth() {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  }

  function handleNextMonth() {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  }

  function handleDayClick(day: number) {
    const dateStr = formatDate(currentYear, currentMonth, day);
    resetForm();
    setFormData((prev) => ({ ...prev, scheduledDate: dateStr }));
    setCreateDialogOpen(true);
  }

  function handleItemClick(item: ContentCalendarItem, e: React.MouseEvent) {
    e.stopPropagation();
    setSelectedItem(item);
    setFormData({
      title: item.title || "",
      content: item.content || "",
      channel: item.channel || "social_media",
      contentType: item.contentType || "post",
      scheduledDate: item.scheduledDate || "",
      scheduledTime: item.scheduledTime || "09:00",
      status: item.status || "draft",
    });
    setEditDialogOpen(true);
  }

  function handleCreate() {
    createMutation.mutate(formData);
  }

  function handleUpdate() {
    if (!selectedItem) return;
    updateMutation.mutate({ id: selectedItem.id, data: formData });
  }

  function handleDelete() {
    if (!selectedItem) return;
    deleteMutation.mutate(selectedItem.id);
  }

  function handleAiGenerate() {
    aiGenerateMutation.mutate({
      ...aiFormData,
      numberOfItems: parseInt(aiFormData.numberOfItems),
    });
  }

  const filteredItems = items?.filter(
    (item) => channelFilter === "all" || item.channel === channelFilter
  );

  const itemsByDate: Record<string, ContentCalendarItem[]> = {};
  filteredItems?.forEach((item) => {
    const date = item.scheduledDate;
    if (!itemsByDate[date]) itemsByDate[date] = [];
    itemsByDate[date].push(item);
  });

  const calendarCells: { day: number | null; dateStr: string }[] = [];
  for (let i = 0; i < startDayOfWeek; i++) {
    calendarCells.push({ day: null, dateStr: "" });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push({ day: d, dateStr: formatDate(currentYear, currentMonth, d) });
  }
  const remaining = 7 - (calendarCells.length % 7);
  if (remaining < 7) {
    for (let i = 0; i < remaining; i++) {
      calendarCells.push({ day: null, dateStr: "" });
    }
  }

  const monthLabel = firstDayOfMonth.toLocaleString("default", { month: "long", year: "numeric" });

  const today = new Date();
  const todayStr = formatDate(today.getFullYear(), today.getMonth(), today.getDate());

  function renderFormFields() {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Content title"
            data-testid="input-title"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="content">Content</Label>
          <Textarea
            id="content"
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Write your content..."
            rows={4}
            data-testid="input-content"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Channel</Label>
            <Select
              value={formData.channel}
              onValueChange={(val) => setFormData({ ...formData, channel: val })}
            >
              <SelectTrigger data-testid="select-channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHANNELS.filter((c) => c.value !== "all").map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Content Type</Label>
            <Select
              value={formData.contentType}
              onValueChange={(val) => setFormData({ ...formData, contentType: val })}
            >
              <SelectTrigger data-testid="select-content-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONTENT_TYPES.map((ct) => (
                  <SelectItem key={ct.value} value={ct.value}>{ct.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="scheduledDate">Date</Label>
            <Input
              id="scheduledDate"
              type="date"
              value={formData.scheduledDate}
              onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
              data-testid="input-scheduled-date"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scheduledTime">Time</Label>
            <Input
              id="scheduledTime"
              type="time"
              value={formData.scheduledTime}
              onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
              data-testid="input-scheduled-time"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select
            value={formData.status}
            onValueChange={(val) => setFormData({ ...formData, status: val })}
          >
            <SelectTrigger data-testid="select-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-content-calendar-title">
            <CalendarDays className="h-6 w-6 text-primary" />
            Content Calendar
          </h1>
          <p className="text-sm text-muted-foreground">Plan and schedule your content across channels</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            onClick={() => {
              resetForm();
              setFormData((prev) => ({ ...prev, scheduledDate: todayStr }));
              setCreateDialogOpen(true);
            }}
            data-testid="button-create-item"
          >
            <Plus className="h-4 w-4 mr-1" />
            New Item
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setAiFormData((prev) => ({ ...prev, startDate: todayStr }));
              setAiDialogOpen(true);
            }}
            data-testid="button-ai-generate"
          >
            <Sparkles className="h-4 w-4 mr-1" />
            AI Generate
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {CHANNELS.map((ch) => (
          <Button
            key={ch.value}
            variant={channelFilter === ch.value ? "default" : "outline"}
            size="sm"
            onClick={() => setChannelFilter(ch.value)}
            data-testid={`button-filter-${ch.value}`}
          >
            {ch.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={handlePrevMonth}
              data-testid="button-prev-month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-lg" data-testid="text-current-month">
              {monthLabel}
            </CardTitle>
            <Button
              size="icon"
              variant="ghost"
              onClick={handleNextMonth}
              data-testid="button-next-month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-7 gap-px border-b">
                {DAY_NAMES.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-sm font-medium text-muted-foreground"
                    data-testid={`text-day-header-${day}`}
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-px">
                {calendarCells.map((cell, idx) => {
                  const dayItems = cell.dateStr ? (itemsByDate[cell.dateStr] || []) : [];
                  const isToday = cell.dateStr === todayStr;
                  return (
                    <div
                      key={idx}
                      className={`min-h-[100px] border p-1 cursor-pointer hover-elevate ${
                        cell.day === null
                          ? "bg-muted/30"
                          : isToday
                          ? "bg-primary/5"
                          : ""
                      }`}
                      onClick={() => cell.day && handleDayClick(cell.day)}
                      data-testid={cell.day ? `cell-day-${cell.day}` : `cell-empty-${idx}`}
                    >
                      {cell.day !== null && (
                        <>
                          <div
                            className={`text-xs font-medium mb-1 ${
                              isToday ? "text-primary font-bold" : "text-muted-foreground"
                            }`}
                            data-testid={`text-day-number-${cell.day}`}
                          >
                            {cell.day}
                          </div>
                          <div className="space-y-1">
                            {dayItems.map((item) => (
                              <div
                                key={item.id}
                                className={`text-xs rounded-md px-1.5 py-0.5 truncate cursor-pointer ${getStatusColor(item.status)}`}
                                onClick={(e) => handleItemClick(item, e)}
                                title={item.title}
                                data-testid={`calendar-item-${item.id}`}
                              >
                                <span className="font-medium">{item.title}</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent data-testid="dialog-create-item">
          <DialogHeader>
            <DialogTitle>Create Content Item</DialogTitle>
          </DialogHeader>
          {renderFormFields()}
          <div className="flex justify-end gap-2 flex-wrap">
            <Button
              variant="outline"
              onClick={() => setCreateDialogOpen(false)}
              data-testid="button-cancel-create"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={createMutation.isPending || !formData.title || !formData.scheduledDate}
              data-testid="button-submit-create"
            >
              {createMutation.isPending ? "Creating..." : "Create"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent data-testid="dialog-edit-item">
          <DialogHeader>
            <DialogTitle>Edit Content Item</DialogTitle>
          </DialogHeader>
          {renderFormFields()}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              data-testid="button-delete-item"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                onClick={() => setEditDialogOpen(false)}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdate}
                disabled={updateMutation.isPending || !formData.title || !formData.scheduledDate}
                data-testid="button-submit-edit"
              >
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
        <DialogContent data-testid="dialog-ai-generate">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              AI Content Generator
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ai-topic">Topic</Label>
              <Input
                id="ai-topic"
                value={aiFormData.topic}
                onChange={(e) => setAiFormData({ ...aiFormData, topic: e.target.value })}
                placeholder="e.g., Summer product launch campaign"
                data-testid="input-ai-topic"
              />
            </div>
            <div className="space-y-2">
              <Label>Channel</Label>
              <Select
                value={aiFormData.channel}
                onValueChange={(val) => setAiFormData({ ...aiFormData, channel: val })}
              >
                <SelectTrigger data-testid="select-ai-channel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.filter((c) => c.value !== "all").map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ai-start-date">Start Date</Label>
              <Input
                id="ai-start-date"
                type="date"
                value={aiFormData.startDate}
                onChange={(e) => setAiFormData({ ...aiFormData, startDate: e.target.value })}
                data-testid="input-ai-start-date"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ai-count">Number of Items</Label>
              <Input
                id="ai-count"
                type="number"
                min="1"
                max="10"
                value={aiFormData.numberOfItems}
                onChange={(e) => setAiFormData({ ...aiFormData, numberOfItems: e.target.value })}
                data-testid="input-ai-count"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 flex-wrap">
            <Button
              variant="outline"
              onClick={() => setAiDialogOpen(false)}
              data-testid="button-cancel-ai"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAiGenerate}
              disabled={aiGenerateMutation.isPending || !aiFormData.topic || !aiFormData.startDate}
              data-testid="button-submit-ai"
            >
              <Sparkles className="h-4 w-4 mr-1" />
              {aiGenerateMutation.isPending ? "Generating..." : "Generate"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
