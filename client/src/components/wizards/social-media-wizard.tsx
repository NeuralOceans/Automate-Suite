import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Check, 
  Loader2, 
  Link2, 
  ExternalLink,
  Calendar,
  Send,
  Image,
  Clock,
  Sparkles,
  PenLine,
  ImagePlus,
  Eye,
  Copy,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import { SiFacebook, SiInstagram, SiLinkedin } from "react-icons/si";
import { FaXTwitter } from "react-icons/fa6";

type SocialPlatform = {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  connected: boolean;
  username?: string;
};

type WizardStep = "connect" | "create" | "compose" | "schedule" | "confirm";

type CaptionData = {
  hook: string;
  body: string;
  cta: string;
  hashtags: string[];
};

export function SocialMediaWizard() {
  const { toast } = useToast();
  const [step, setStep] = useState<WizardStep>("connect");
  const [connecting, setConnecting] = useState<string | null>(null);
  const [platforms, setPlatforms] = useState<SocialPlatform[]>([
    { id: "facebook", name: "Facebook", icon: <SiFacebook className="h-5 w-5" />, color: "bg-blue-600", connected: false },
    { id: "instagram", name: "Instagram", icon: <SiInstagram className="h-5 w-5" />, color: "bg-gradient-to-br from-purple-600 to-pink-500", connected: false },
    { id: "twitter", name: "X (Twitter)", icon: <FaXTwitter className="h-5 w-5" />, color: "bg-black dark:bg-white dark:text-black", connected: false },
    { id: "linkedin", name: "LinkedIn", icon: <SiLinkedin className="h-5 w-5" />, color: "bg-blue-700", connected: false },
  ]);
  const [postContent, setPostContent] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("professional");
  const [audience, setAudience] = useState("");
  const [contentFormat, setContentFormat] = useState("single image");
  const [imageStyle, setImageStyle] = useState("modern and clean");

  const [isGeneratingCaption, setIsGeneratingCaption] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [captionData, setCaptionData] = useState<CaptionData | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [captionError, setCaptionError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  const connectedPlatforms = platforms.filter(p => p.connected);

  const handleConnect = async (platformId: string) => {
    setConnecting(platformId);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setPlatforms(prev => prev.map(p => 
      p.id === platformId 
        ? { ...p, connected: true, username: `@user_${platformId}` }
        : p
    ));
    setConnecting(null);
    toast({
      title: "Account Connected",
      description: `Your ${platforms.find(p => p.id === platformId)?.name} account has been linked successfully.`,
    });
  };

  const handleDisconnect = (platformId: string) => {
    setPlatforms(prev => prev.map(p => 
      p.id === platformId 
        ? { ...p, connected: false, username: undefined }
        : p
    ));
    setSelectedPlatforms(prev => prev.filter(id => id !== platformId));
    toast({
      title: "Account Disconnected",
      description: `Your ${platforms.find(p => p.id === platformId)?.name} account has been unlinked.`,
    });
  };

  const togglePlatformSelection = (platformId: string) => {
    setSelectedPlatforms(prev => 
      prev.includes(platformId) 
        ? prev.filter(id => id !== platformId)
        : [...prev, platformId]
    );
  };

  const handleGenerateCaption = async () => {
    setIsGeneratingCaption(true);
    setCaptionError(null);
    try {
      const response = await apiRequest("POST", "/api/social-media/generate-caption", {
        topic,
        tone,
        audience,
        format: contentFormat,
      });
      const data = await response.json();
      setCaptionData(data.caption);

      const fullCaption = `${data.caption.hook}\n\n${data.caption.body}\n\n${data.caption.cta}\n\n${data.caption.hashtags.map((h: string) => `#${h}`).join(" ")}`;
      setPostContent(fullCaption);
    } catch (error: any) {
      const msg = error?.message || "Failed to generate caption. Please try again.";
      setCaptionError(msg);
      toast({ title: "Caption Generation Failed", description: msg, variant: "destructive" });
    } finally {
      setIsGeneratingCaption(false);
    }
  };

  const handleGenerateImage = async () => {
    setIsGeneratingImage(true);
    setImageError(null);
    try {
      const response = await apiRequest("POST", "/api/social-media/generate-image", {
        topic,
        tone,
        format: contentFormat,
        style: imageStyle,
      });
      const data = await response.json();
      setGeneratedImage(data.image);
    } catch (error: any) {
      const msg = error?.message || "Failed to generate image. Please try again.";
      setImageError(msg);
      toast({ title: "Image Generation Failed", description: msg, variant: "destructive" });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleCopyCaption = () => {
    if (postContent) {
      navigator.clipboard.writeText(postContent);
      toast({ title: "Copied", description: "Caption copied to clipboard." });
    }
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    await new Promise(resolve => setTimeout(resolve, 3000));
    setIsPublishing(false);
    
    toast({
      title: scheduleDate ? "Post Scheduled" : "Post Published",
      description: scheduleDate 
        ? `Your post has been scheduled for ${scheduleDate} at ${scheduleTime || "12:00 PM"}.`
        : `Your post has been published to ${selectedPlatforms.length} platform(s).`,
    });
    
    setPostContent("");
    setSelectedPlatforms([]);
    setScheduleDate("");
    setScheduleTime("");
    setCaptionData(null);
    setGeneratedImage(null);
    setTopic("");
    setAudience("");
    setStep("connect");
  };

  const steps = [
    { id: "connect", label: "Connect", icon: Link2 },
    { id: "create", label: "Create", icon: Sparkles },
    { id: "compose", label: "Preview", icon: Eye },
    { id: "schedule", label: "Schedule", icon: Calendar },
    { id: "confirm", label: "Publish", icon: Send },
  ];

  const canAccessStep = (stepId: string) => {
    if (stepId === "connect") return true;
    if (connectedPlatforms.length === 0) return false;
    return true;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center">
            <button
              onClick={() => {
                if (canAccessStep(s.id)) setStep(s.id as WizardStep);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                step === s.id 
                  ? "bg-primary text-primary-foreground" 
                  : canAccessStep(s.id)
                    ? "bg-muted hover-elevate cursor-pointer"
                    : "bg-muted/50 text-muted-foreground cursor-not-allowed"
              }`}
              disabled={!canAccessStep(s.id)}
              data-testid={`wizard-step-${s.id}`}
            >
              <s.icon className="h-4 w-4" />
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < steps.length - 1 && (
              <div className="w-8 h-px bg-border mx-2" />
            )}
          </div>
        ))}
      </div>

      {step === "connect" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-primary" />
              Connect Your Social Accounts
            </CardTitle>
            <CardDescription>
              Link your social media accounts to enable automated posting and management.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {platforms.map(platform => (
              <div 
                key={platform.id}
                className="flex items-center justify-between p-4 border rounded-lg"
                data-testid={`platform-${platform.id}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${platform.color} text-white`}>
                    {platform.icon}
                  </div>
                  <div>
                    <p className="font-medium">{platform.name}</p>
                    {platform.connected && platform.username && (
                      <p className="text-sm text-muted-foreground">{platform.username}</p>
                    )}
                  </div>
                </div>
                
                {platform.connected ? (
                  <div className="flex items-center gap-2">
                    <Badge className="bg-accent text-accent-foreground">
                      <Check className="h-3 w-3 mr-1" />
                      Connected
                    </Badge>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleDisconnect(platform.id)}
                      data-testid={`disconnect-${platform.id}`}
                    >
                      Disconnect
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={() => handleConnect(platform.id)}
                    disabled={connecting === platform.id}
                    data-testid={`connect-${platform.id}`}
                  >
                    {connecting === platform.id ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Connect
                      </>
                    )}
                  </Button>
                )}
              </div>
            ))}

            {connectedPlatforms.length > 0 && (
              <div className="pt-4 border-t">
                <Button 
                  onClick={() => setStep("create")} 
                  className="w-full"
                  data-testid="button-next-create"
                >
                  Continue to Create Content
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {step === "create" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                AI Content Creation
              </CardTitle>
              <CardDescription>
                Describe your post and let AI generate a caption and image for Instagram.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="content-topic">Post Topic</Label>
                  <Input
                    id="content-topic"
                    placeholder="e.g., Summer product launch, Fitness tips..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    data-testid="input-topic"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="content-audience">Target Audience</Label>
                  <Input
                    id="content-audience"
                    placeholder="e.g., Small business owners, fitness enthusiasts..."
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    data-testid="input-audience"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Tone</Label>
                  <Select value={tone} onValueChange={setTone} data-testid="select-tone">
                    <SelectTrigger data-testid="select-tone-trigger">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                      <SelectItem value="humorous">Humorous</SelectItem>
                      <SelectItem value="inspirational">Inspirational</SelectItem>
                      <SelectItem value="educational">Educational</SelectItem>
                      <SelectItem value="bold">Bold</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Content Format</Label>
                  <Select value={contentFormat} onValueChange={setContentFormat}>
                    <SelectTrigger data-testid="select-format-trigger">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single image">Single Image</SelectItem>
                      <SelectItem value="carousel">Carousel</SelectItem>
                      <SelectItem value="reel">Reel</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Image Style</Label>
                  <Select value={imageStyle} onValueChange={setImageStyle}>
                    <SelectTrigger data-testid="select-style-trigger">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="modern and clean">Modern & Clean</SelectItem>
                      <SelectItem value="bold and vibrant">Bold & Vibrant</SelectItem>
                      <SelectItem value="minimalist">Minimalist</SelectItem>
                      <SelectItem value="lifestyle photography">Lifestyle</SelectItem>
                      <SelectItem value="flat illustration">Flat Illustration</SelectItem>
                      <SelectItem value="3d render">3D Render</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  onClick={handleGenerateCaption}
                  disabled={!topic.trim() || !audience.trim() || isGeneratingCaption}
                  data-testid="button-generate-caption"
                >
                  {isGeneratingCaption ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating Caption...
                    </>
                  ) : (
                    <>
                      <PenLine className="h-4 w-4 mr-2" />
                      Generate Caption
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleGenerateImage}
                  disabled={!topic.trim() || isGeneratingImage}
                  variant="secondary"
                  data-testid="button-generate-image"
                >
                  {isGeneratingImage ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating Image...
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-4 w-4 mr-2" />
                      Generate Image
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {captionError && (
            <div className="flex items-center gap-2 p-4 border border-destructive/50 bg-destructive/10 rounded-lg" data-testid="text-caption-error">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive">{captionError}</p>
            </div>
          )}

          {imageError && (
            <div className="flex items-center gap-2 p-4 border border-destructive/50 bg-destructive/10 rounded-lg" data-testid="text-image-error">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive">{imageError}</p>
            </div>
          )}

          {captionData && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <PenLine className="h-4 w-4 text-primary" />
                    Generated Caption
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleCopyCaption} data-testid="button-copy-caption">
                      <Copy className="h-3 w-3 mr-1" />
                      Copy
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleGenerateCaption}
                      disabled={isGeneratingCaption}
                      data-testid="button-regenerate-caption"
                    >
                      <RefreshCw className={`h-3 w-3 mr-1 ${isGeneratingCaption ? "animate-spin" : ""}`} />
                      Regenerate
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Hook</Label>
                    <p className="text-sm font-medium" data-testid="text-caption-hook">{captionData.hook}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Body</Label>
                    <p className="text-sm" data-testid="text-caption-body">{captionData.body}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Call to Action</Label>
                    <p className="text-sm" data-testid="text-caption-cta">{captionData.cta}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Hashtags</Label>
                    <div className="flex flex-wrap gap-1" data-testid="text-caption-hashtags">
                      {captionData.hashtags.map((tag, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">#{tag}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {generatedImage && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ImagePlus className="h-4 w-4 text-primary" />
                    Generated Image
                  </CardTitle>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleGenerateImage}
                    disabled={isGeneratingImage}
                    data-testid="button-regenerate-image"
                  >
                    <RefreshCw className={`h-3 w-3 mr-1 ${isGeneratingImage ? "animate-spin" : ""}`} />
                    Regenerate
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg overflow-hidden border">
                  <img 
                    src={generatedImage} 
                    alt="AI generated content" 
                    className="w-full max-w-md mx-auto"
                    data-testid="img-generated"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep("connect")} data-testid="button-back-connect">
              Back
            </Button>
            <Button 
              onClick={() => setStep("compose")} 
              className="flex-1"
              disabled={!captionData && !postContent.trim()}
              data-testid="button-next-preview"
            >
              <Eye className="h-4 w-4 mr-2" />
              Preview Post
            </Button>
          </div>
        </div>
      )}

      {step === "compose" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-primary" />
              Preview & Edit
            </CardTitle>
            <CardDescription>
              Review your content, make any edits, and select which platforms to publish to.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Select Platforms</Label>
              <div className="flex flex-wrap gap-2">
                {connectedPlatforms.map(platform => (
                  <button
                    key={platform.id}
                    onClick={() => togglePlatformSelection(platform.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                      selectedPlatforms.includes(platform.id)
                        ? "border-primary bg-primary/10"
                        : "border-border hover-elevate"
                    }`}
                    data-testid={`select-platform-${platform.id}`}
                  >
                    <div className={`p-1.5 rounded ${platform.color} text-white`}>
                      {platform.icon}
                    </div>
                    <span className="text-sm">{platform.name}</span>
                    {selectedPlatforms.includes(platform.id) && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {generatedImage && (
              <div className="space-y-2">
                <Label>Image</Label>
                <div className="rounded-lg overflow-hidden border max-w-sm">
                  <img 
                    src={generatedImage} 
                    alt="Post image" 
                    className="w-full"
                    data-testid="img-preview"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="post-content">Caption</Label>
              <Textarea
                id="post-content"
                placeholder="Write or edit your post caption..."
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                rows={8}
                data-testid="input-post-content"
              />
              <p className="text-xs text-muted-foreground text-right">
                {postContent.length} characters
              </p>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("create")} data-testid="button-back-create">
                Back to Create
              </Button>
              <Button 
                onClick={() => setStep("schedule")} 
                className="flex-1"
                disabled={selectedPlatforms.length === 0 || !postContent.trim()}
                data-testid="button-next-schedule"
              >
                Continue to Schedule
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "schedule" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Schedule Your Post
            </CardTitle>
            <CardDescription>
              Choose when to publish your post or post immediately.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="schedule-date">Date (Optional)</Label>
                <Input
                  id="schedule-date"
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  data-testid="input-schedule-date"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="schedule-time">Time</Label>
                <Input
                  id="schedule-time"
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  data-testid="input-schedule-time"
                />
              </div>
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  {scheduleDate ? `Scheduled for ${scheduleDate}` : "Post Immediately"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {scheduleDate 
                  ? `Your post will be published on ${scheduleDate} at ${scheduleTime || "12:00 PM"}`
                  : "Your post will be published as soon as you confirm."
                }
              </p>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("compose")} data-testid="button-back-compose">
                Back
              </Button>
              <Button 
                onClick={() => setStep("confirm")} 
                className="flex-1"
                data-testid="button-next-confirm"
              >
                Review & Publish
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "confirm" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-primary" />
              Review & Publish
            </CardTitle>
            <CardDescription>
              Review your post before publishing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Platforms</p>
                <div className="flex flex-wrap gap-2">
                  {selectedPlatforms.map(id => {
                    const platform = platforms.find(p => p.id === id);
                    if (!platform) return null;
                    return (
                      <Badge key={id} variant="secondary" className="flex items-center gap-1">
                        {platform.icon}
                        {platform.name}
                      </Badge>
                    );
                  })}
                </div>
              </div>

              {generatedImage && (
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm font-medium mb-2">Image</p>
                  <div className="rounded-lg overflow-hidden max-w-xs">
                    <img src={generatedImage} alt="Post image" className="w-full" />
                  </div>
                </div>
              )}

              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Caption</p>
                <p className="text-sm whitespace-pre-wrap" data-testid="text-final-caption">{postContent}</p>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Timing</p>
                <p className="text-sm">
                  {scheduleDate 
                    ? `Scheduled: ${scheduleDate} at ${scheduleTime || "12:00 PM"}`
                    : "Publish immediately"
                  }
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("schedule")} data-testid="button-back-schedule">
                Back
              </Button>
              <Button 
                onClick={handlePublish} 
                className="flex-1"
                disabled={isPublishing}
                data-testid="button-publish"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {scheduleDate ? "Scheduling..." : "Publishing..."}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    {scheduleDate ? "Schedule Post" : "Send to Instagram"}
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
