import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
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
  Bot,
  Plus,
  Trash2,
  Save,
  Send,
  Loader2,
  Code,
  MessageCircle,
  Copy,
  Check,
  X,
} from "lucide-react";
import type { ChatbotConfig, ChatbotTrainingData } from "@shared/schema";

type ChatbotConfigWithTraining = ChatbotConfig & {
  trainingData: ChatbotTrainingData[];
};

type ActiveTab = "settings" | "training" | "test" | "embed";

interface ChatbotConfigPanelProps {
  projectId: string;
}

export default function ChatbotConfigPanel({ projectId }: ChatbotConfigPanelProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>("settings");
  const [testMessage, setTestMessage] = useState("");
  const [testMessages, setTestMessages] = useState<{ role: string; content: string }[]>([]);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [newFaq, setNewFaq] = useState({ question: "", answer: "", type: "faq" });

  const { data: config, isLoading } = useQuery<ChatbotConfigWithTraining>({
    queryKey: ["/api/chatbot-config", projectId],
  });

  const updateConfigMutation = useMutation({
    mutationFn: (data: Partial<ChatbotConfig>) =>
      apiRequest("PATCH", `/api/chatbot-config/${config?.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chatbot-config", projectId] });
      toast({ title: "Settings saved" });
    },
    onError: () => toast({ title: "Failed to save settings", variant: "destructive" }),
  });

  const addTrainingMutation = useMutation({
    mutationFn: (data: { question?: string; answer: string; type: string }) =>
      apiRequest("POST", `/api/chatbot-training/${config?.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chatbot-config", projectId] });
      setNewFaq({ question: "", answer: "", type: "faq" });
      toast({ title: "Training data added" });
    },
    onError: () => toast({ title: "Failed to add training data", variant: "destructive" }),
  });

  const deleteTrainingMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/chatbot-training-data/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chatbot-config", projectId] });
      toast({ title: "Training data removed" });
    },
  });

  const testChatMutation = useMutation({
    mutationFn: (message: string) =>
      apiRequest("POST", `/api/chatbot-preview/${config?.id}/chat`, { message }),
    onSuccess: async (res) => {
      const data = await res.json();
      setTestMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
    },
    onError: () => {
      setTestMessages(prev => [...prev, { role: "assistant", content: "Failed to get response. Please try again." }]);
    },
  });

  const { data: embedData } = useQuery<{ embedScript: string; chatbotId: string }>({
    queryKey: ["/api/chatbot-embed", config?.id],
    enabled: !!config?.id && activeTab === "embed",
  });

  const handleTestSend = () => {
    if (!testMessage.trim()) return;
    setTestMessages(prev => [...prev, { role: "user", content: testMessage }]);
    testChatMutation.mutate(testMessage);
    setTestMessage("");
  };

  const handleCopyEmbed = () => {
    if (embedData?.embedScript) {
      navigator.clipboard.writeText(embedData.embedScript);
      setCopiedEmbed(true);
      setTimeout(() => setCopiedEmbed(false), 2000);
    }
  };

  if (isLoading) {
    return <div className="p-4 text-center text-muted-foreground">Loading chatbot settings...</div>;
  }

  if (!config) return null;

  const tabs: { id: ActiveTab; label: string }[] = [
    { id: "settings", label: "Settings" },
    { id: "training", label: "Train" },
    { id: "test", label: "Test" },
    { id: "embed", label: "Embed" },
  ];

  return (
    <div className="flex flex-col h-full" data-testid="chatbot-config-panel">
      <div className="flex gap-1 p-2 border-b flex-wrap">
        {tabs.map(tab => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setActiveTab(tab.id)}
            data-testid={`chatbot-tab-${tab.id}`}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === "settings" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Label>Enable Chatbot</Label>
              <Switch
                checked={config.enabled}
                onCheckedChange={(checked) =>
                  updateConfigMutation.mutate({ enabled: checked })
                }
                data-testid="chatbot-enabled-toggle"
              />
            </div>

            <div className="space-y-2">
              <Label>Bot Name</Label>
              <Input
                defaultValue={config.botName}
                onBlur={(e) => {
                  if (e.target.value !== config.botName) {
                    updateConfigMutation.mutate({ botName: e.target.value });
                  }
                }}
                data-testid="input-bot-name"
              />
            </div>

            <div className="space-y-2">
              <Label>Welcome Message</Label>
              <Textarea
                defaultValue={config.welcomeMessage}
                className="resize-none"
                rows={2}
                onBlur={(e) => {
                  if (e.target.value !== config.welcomeMessage) {
                    updateConfigMutation.mutate({ welcomeMessage: e.target.value });
                  }
                }}
                data-testid="input-welcome-message"
              />
            </div>

            <div className="space-y-2">
              <Label>Personality</Label>
              <Select
                defaultValue={config.personality}
                onValueChange={(val) => updateConfigMutation.mutate({ personality: val })}
              >
                <SelectTrigger data-testid="select-personality">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="friendly">Friendly & Casual</SelectItem>
                  <SelectItem value="professional">Professional & Formal</SelectItem>
                  <SelectItem value="enthusiastic">Enthusiastic & Energetic</SelectItem>
                  <SelectItem value="helpful">Helpful & Supportive</SelectItem>
                  <SelectItem value="witty">Witty & Clever</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Widget Color</Label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  defaultValue={config.primaryColor}
                  className="h-9 w-12 rounded-md border cursor-pointer"
                  onBlur={(e) => {
                    if (e.target.value !== config.primaryColor) {
                      updateConfigMutation.mutate({ primaryColor: e.target.value });
                    }
                  }}
                  data-testid="input-primary-color"
                />
                <Input
                  defaultValue={config.primaryColor}
                  className="flex-1"
                  onBlur={(e) => {
                    if (e.target.value !== config.primaryColor) {
                      updateConfigMutation.mutate({ primaryColor: e.target.value });
                    }
                  }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Widget Position</Label>
              <Select
                defaultValue={config.position}
                onValueChange={(val) => updateConfigMutation.mutate({ position: val })}
              >
                <SelectTrigger data-testid="select-position">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottom-right">Bottom Right</SelectItem>
                  <SelectItem value="bottom-left">Bottom Left</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t">
              <div>
                <Label>Collect Leads</Label>
                <p className="text-xs text-muted-foreground">Ask visitors for their contact info</p>
              </div>
              <Switch
                checked={config.collectLeads}
                onCheckedChange={(checked) =>
                  updateConfigMutation.mutate({ collectLeads: checked })
                }
                data-testid="chatbot-collect-leads-toggle"
              />
            </div>

            {config.collectLeads && (
              <div className="space-y-2">
                <Label>Lead Capture Prompt</Label>
                <Textarea
                  defaultValue={config.leadPrompt}
                  className="resize-none"
                  rows={2}
                  onBlur={(e) => {
                    if (e.target.value !== config.leadPrompt) {
                      updateConfigMutation.mutate({ leadPrompt: e.target.value });
                    }
                  }}
                  data-testid="input-lead-prompt"
                />
              </div>
            )}
          </div>
        )}

        {activeTab === "training" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="font-semibold">Add Knowledge</Label>
              <p className="text-xs text-muted-foreground">
                Teach your chatbot about your business. Add FAQs or general info.
              </p>
            </div>

            <Select
              value={newFaq.type}
              onValueChange={(val) => setNewFaq(prev => ({ ...prev, type: val }))}
            >
              <SelectTrigger data-testid="select-training-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="faq">FAQ (Question & Answer)</SelectItem>
                <SelectItem value="info">Business Info</SelectItem>
              </SelectContent>
            </Select>

            {newFaq.type === "faq" && (
              <Input
                placeholder="e.g. What are your business hours?"
                value={newFaq.question}
                onChange={(e) => setNewFaq(prev => ({ ...prev, question: e.target.value }))}
                data-testid="input-faq-question"
              />
            )}

            <Textarea
              placeholder={newFaq.type === "faq" ? "e.g. We're open Mon-Fri 9am-5pm" : "e.g. We offer free shipping on orders over $50"}
              value={newFaq.answer}
              onChange={(e) => setNewFaq(prev => ({ ...prev, answer: e.target.value }))}
              className="resize-none"
              rows={3}
              data-testid="input-faq-answer"
            />

            <Button
              onClick={() => addTrainingMutation.mutate({
                type: newFaq.type,
                question: newFaq.type === "faq" ? newFaq.question : undefined,
                answer: newFaq.answer,
              })}
              disabled={!newFaq.answer.trim() || addTrainingMutation.isPending}
              className="w-full"
              data-testid="button-add-training"
            >
              {addTrainingMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              Add Knowledge
            </Button>

            <div className="border-t pt-3 space-y-2">
              <Label className="font-semibold">
                Training Data ({config.trainingData?.length || 0})
              </Label>

              {(!config.trainingData || config.trainingData.length === 0) ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No training data yet. Add FAQs or business info above.
                </p>
              ) : (
                config.trainingData.map((td) => (
                  <Card key={td.id} className="relative">
                    <CardContent className="p-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <Badge variant="outline" className="mb-1">
                            {td.type === "faq" ? "FAQ" : "Info"}
                          </Badge>
                          {td.question && (
                            <p className="text-sm font-medium truncate">{td.question}</p>
                          )}
                          <p className="text-xs text-muted-foreground line-clamp-2">{td.answer}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteTrainingMutation.mutate(td.id)}
                          data-testid={`button-delete-training-${td.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "test" && (
          <div className="flex flex-col h-full">
            <div className="flex-1 space-y-2 min-h-[200px] max-h-[400px] overflow-y-auto mb-3">
              <div className="bg-muted rounded-lg p-3 text-sm" data-testid="test-welcome-message">
                <span className="font-medium text-xs text-muted-foreground block mb-1">{config.botName}</span>
                {config.welcomeMessage}
              </div>

              {testMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`rounded-lg p-3 text-sm ${msg.role === "user" ? "bg-primary text-primary-foreground ml-8" : "bg-muted mr-8"}`}
                  data-testid={`test-message-${i}`}
                >
                  {msg.content}
                </div>
              ))}

              {testChatMutation.isPending && (
                <div className="bg-muted rounded-lg p-3 text-sm mr-8">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Input
                placeholder="Type a test message..."
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleTestSend(); }}
                disabled={testChatMutation.isPending}
                data-testid="input-test-message"
              />
              <Button
                onClick={handleTestSend}
                disabled={!testMessage.trim() || testChatMutation.isPending}
                data-testid="button-test-send"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => setTestMessages([])}
              data-testid="button-clear-test"
            >
              Clear conversation
            </Button>
          </div>
        )}

        {activeTab === "embed" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="font-semibold">Embed Script</Label>
              <p className="text-xs text-muted-foreground">
                Copy this code and paste it before the closing &lt;/body&gt; tag on your website to add the chatbot.
              </p>
            </div>

            {!config.enabled && (
              <Card className="border-amber-500/30 bg-amber-500/5">
                <CardContent className="p-3 text-sm text-amber-700 dark:text-amber-400">
                  Your chatbot is currently disabled. Enable it in Settings to make it available to visitors.
                </CardContent>
              </Card>
            )}

            {embedData?.embedScript ? (
              <div className="space-y-2">
                <div className="relative">
                  <pre className="bg-muted p-3 rounded-md text-xs overflow-x-auto whitespace-pre-wrap break-all font-mono" data-testid="text-embed-script">
                    {embedData.embedScript}
                  </pre>
                  <Button
                    variant="outline"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={handleCopyEmbed}
                    data-testid="button-copy-embed"
                  >
                    {copiedEmbed ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Loading embed code...</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
