import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Trash2,
  Loader2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Edit,
} from "lucide-react";

interface FormField {
  id: string;
  type: string;
  label: string;
  placeholder: string;
  required: boolean;
}

interface FormItem {
  id: string;
  name: string;
  fields: FormField[];
}

interface FormBuilderPanelProps {
  projectId: string;
}

export default function FormBuilderPanel({ projectId }: FormBuilderPanelProps) {
  const { toast } = useToast();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [fields, setFields] = useState<FormField[]>([]);
  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [newField, setNewField] = useState<Omit<FormField, "id">>({
    type: "text",
    label: "",
    placeholder: "",
    required: false,
  });

  const { data: forms = [], isLoading: formsLoading } = useQuery<FormItem[]>({
    queryKey: ["/api/website-forms", projectId],
  });

  const { data: submissions = [] } = useQuery<any[]>({
    queryKey: ["/api/form-submissions", projectId],
    enabled: showSubmissions,
  });

  const createFormMutation = useMutation({
    mutationFn: async (data: { name: string; fields: FormField[] }) => {
      const res = await apiRequest("POST", `/api/website-forms/${projectId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-forms", projectId] });
      setFormName("");
      setFields([]);
      setShowCreateForm(false);
      toast({ title: "Form Created" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create form", description: error.message, variant: "destructive" });
    },
  });

  const deleteFormMutation = useMutation({
    mutationFn: async (formId: string) => {
      await apiRequest("DELETE", `/api/website-forms/${formId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/website-forms", projectId] });
      toast({ title: "Form Deleted" });
    },
  });

  const addField = () => {
    if (!newField.label.trim()) return;
    setFields([
      ...fields,
      { ...newField, id: `field-${Date.now()}` },
    ]);
    setNewField({ type: "text", label: "", placeholder: "", required: false });
  };

  const removeField = (id: string) => {
    setFields(fields.filter((f) => f.id !== id));
  };

  const copyEmbedCode = (form: FormItem) => {
    const baseUrl = window.location.origin;
    const fieldsHtml = form.fields
      .map((f) => {
        if (f.type === "textarea") {
          return `  <label>${f.label}${f.required ? " *" : ""}</label>\n  <textarea name="${f.label.toLowerCase().replace(/\s+/g, "_")}" placeholder="${f.placeholder}" ${f.required ? "required" : ""}></textarea>`;
        }
        if (f.type === "checkbox") {
          return `  <label><input type="checkbox" name="${f.label.toLowerCase().replace(/\s+/g, "_")}" ${f.required ? "required" : ""} /> ${f.label}</label>`;
        }
        if (f.type === "select") {
          return `  <label>${f.label}${f.required ? " *" : ""}</label>\n  <select name="${f.label.toLowerCase().replace(/\s+/g, "_")}" ${f.required ? "required" : ""}>\n    <option value="">Select...</option>\n  </select>`;
        }
        return `  <label>${f.label}${f.required ? " *" : ""}</label>\n  <input type="${f.type}" name="${f.label.toLowerCase().replace(/\s+/g, "_")}" placeholder="${f.placeholder}" ${f.required ? "required" : ""} />`;
      })
      .join("\n");

    const html = `<form action="${baseUrl}/api/forms/${form.id}/submit" method="POST">\n${fieldsHtml}\n  <button type="submit">Submit</button>\n</form>`;
    navigator.clipboard.writeText(html);
    setCopiedId(form.id);
    setTimeout(() => setCopiedId(null), 2000);
    toast({ title: "Embed code copied" });
  };

  const fieldTypeOptions = [
    { value: "text", label: "Text" },
    { value: "email", label: "Email" },
    { value: "textarea", label: "Textarea" },
    { value: "select", label: "Select" },
    { value: "checkbox", label: "Checkbox" },
    { value: "phone", label: "Phone" },
    { value: "number", label: "Number" },
  ];

  return (
    <div className="p-3 space-y-3" data-testid="form-builder-panel">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Forms</span>
        </div>
        <Badge variant="secondary" className="text-xs">{forms.length}</Badge>
      </div>

      {formsLoading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-2">
          {forms.map((form) => (
            <Card key={form.id} data-testid={`card-form-${form.id}`}>
              <CardContent className="p-2">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{form.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {form.fields?.length || 0} fields
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => copyEmbedCode(form)}
                      data-testid={`button-copy-embed-${form.id}`}
                    >
                      {copiedId === form.id ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => setEditingFormId(editingFormId === form.id ? null : form.id)}
                      data-testid={`button-edit-form-${form.id}`}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => deleteFormMutation.mutate(form.id)}
                      data-testid={`button-delete-form-${form.id}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                {editingFormId === form.id && (
                  <div className="mt-2 pt-2 border-t space-y-1">
                    {form.fields?.map((f, i) => (
                      <div key={f.id || i} className="flex items-center gap-1 text-xs">
                        <Badge variant="outline" className="text-xs">{f.type}</Badge>
                        <span className="truncate flex-1">{f.label}</span>
                        {f.required && <Badge variant="secondary" className="text-xs">req</Badge>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showCreateForm ? (
        <div className="space-y-3 border rounded-md p-3">
          <div className="space-y-1">
            <Label className="text-xs">Form Name</Label>
            <Input
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Contact Form"
              data-testid="input-form-name"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium">Fields ({fields.length})</Label>
            {fields.map((f) => (
              <div key={f.id} className="flex items-center gap-1 text-xs bg-muted rounded p-1.5">
                <Badge variant="outline" className="text-xs">{f.type}</Badge>
                <span className="truncate flex-1">{f.label}</span>
                {f.required && <Badge variant="secondary" className="text-xs">req</Badge>}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={() => removeField(f.id)}
                  data-testid={`button-remove-field-${f.id}`}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t pt-2">
            <Select
              value={newField.type}
              onValueChange={(val) => setNewField({ ...newField, type: val })}
            >
              <SelectTrigger data-testid="select-field-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {fieldTypeOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={newField.label}
              onChange={(e) => setNewField({ ...newField, label: e.target.value })}
              placeholder="Field label"
              data-testid="input-field-label"
            />
            <Input
              value={newField.placeholder}
              onChange={(e) => setNewField({ ...newField, placeholder: e.target.value })}
              placeholder="Placeholder text"
              data-testid="input-field-placeholder"
            />
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs">Required</Label>
              <Switch
                checked={newField.required}
                onCheckedChange={(checked) => setNewField({ ...newField, required: checked })}
                data-testid="switch-field-required"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={addField}
              disabled={!newField.label.trim()}
              data-testid="button-add-field"
            >
              <Plus className="h-3 w-3 mr-1" />
              Add Field
            </Button>
          </div>

          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1"
              onClick={() => createFormMutation.mutate({ name: formName, fields })}
              disabled={!formName.trim() || fields.length === 0 || createFormMutation.isPending}
              data-testid="button-create-form"
            >
              {createFormMutation.isPending ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : null}
              Create Form
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setShowCreateForm(false);
                setFormName("");
                setFields([]);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setShowCreateForm(true)}
          data-testid="button-show-create-form"
        >
          <Plus className="h-3 w-3 mr-1" />
          Create Form
        </Button>
      )}

      <div className="border-t pt-3">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-between"
          onClick={() => setShowSubmissions(!showSubmissions)}
          data-testid="button-toggle-submissions"
        >
          <span className="text-xs">Submissions</span>
          {showSubmissions ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </Button>
        {showSubmissions && (
          <div className="mt-2 space-y-2">
            {submissions.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-2">
                No submissions yet
              </p>
            ) : (
              submissions.map((sub: any, i: number) => (
                <Card key={sub.id || i} data-testid={`card-submission-${i}`}>
                  <CardContent className="p-2">
                    <p className="text-xs text-muted-foreground mb-1">
                      {sub.createdAt ? new Date(sub.createdAt).toLocaleString() : "Unknown date"}
                    </p>
                    {Object.entries(sub.data || sub).map(([key, value]) => {
                      if (["id", "formId", "createdAt", "projectId"].includes(key)) return null;
                      return (
                        <div key={key} className="flex gap-1 text-xs">
                          <span className="font-medium text-muted-foreground">{key}:</span>
                          <span className="truncate">{String(value)}</span>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
