import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { postsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

const schema = z.object({
  title: z.string().trim().min(3).max(160),
  content: z.string().trim().min(10).max(50000),
});

const Editor = () => {
  const { id } = useParams();
  const editing = !!id;
  const { user } = useAuth();
  const nav = useNavigate();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!editing || !id) return;
    postsApi
      .get(id)
      .then((res) => {
        const p = res.data.post;
        setTitle(p.title);
        setContent(p.content);
        setTags(p.tags ?? []);
        setStatus(p.status);
      })
      .catch((e) =>
        toast.error(e instanceof Error ? e.message : "Failed to load post"),
      );
  }, [id, editing]);

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (!t || tags.includes(t) || tags.length >= 6) return;
    setTags([...tags, t]);
    setTagInput("");
  };

  const save = async (publish: boolean) => {
    const parsed = schema.safeParse({ title, content });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);
    if (!user) return;
    setLoading(true);
    const newStatus: "DRAFT" | "PUBLISHED" = publish ? "PUBLISHED" : status;
    try {
      if (editing && id) {
        await postsApi.update(id, {
          title: parsed.data.title,
          content: parsed.data.content,
          tags,
        });
        if (newStatus !== status) await postsApi.setStatus(id, newStatus);
      } else {
        await postsApi.create({
          title: parsed.data.title,
          content: parsed.data.content,
          tags,
          status: newStatus,
        });
      }
      toast.success(
        editing ? "Post updated" : publish ? "Post PUBLISHED" : "Draft saved",
      );
      nav("/dashboard");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container max-w-3xl py-10">
        <button
          onClick={() => nav("/dashboard")}
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </button>
        <h1 className="font-display text-3xl font-bold">
          {editing ? "Edit post" : "New post"}
        </h1>

        <div className="mt-8 space-y-5">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A compelling headline…"
              className="text-lg"
            />
          </div>

          <div>
            <Label htmlFor="content">Content</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={16}
              placeholder="Tell your story…"
              className="resize-y"
            />
          </div>
          <div>
            <Label>Tags (max 6)</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((t) => (
                <Badge key={t} variant="secondary" className="gap-1">
                  {t}
                  <button onClick={() => setTags(tags.filter((x) => x !== t))}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Add tag + Enter"
                className="border-0 bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
            <div className="text-sm text-muted-foreground">
              Status:{" "}
              <span className="font-medium capitalize text-foreground">
                {status}
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={loading}
                onClick={() => save(false)}
              >
                Save DRAFT
              </Button>
              <Button disabled={loading} onClick={() => save(true)}>
                {loading ? "Saving…" : "Publish"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Editor;
