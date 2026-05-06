import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { usePost } from "@/hooks/usePosts";
import { commentsApi, Comment as ApiComment, postsApi, Post } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Calendar, User, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const PostDetail = () => {
  const { id } = useParams();
  const { post, loading } = usePost(id ?? "");
  const [postData, setPostData] = useState<Post | null>(null);
  const { user } = useAuth();
  const [comments, setComments] = useState<ApiComment[]>([]);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);

  const postDataFunc = async () => {
    const data = await postsApi.get(id ?? "");
    setPostData(data?.data?.post);
  };

  const loadComments = async () => {
    if (!id) return;
    try {
      const data = await commentsApi.list(id);
      setComments(data?.data?.comments ?? []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load comments");
    }
  };

  useEffect(() => {
    postDataFunc(); /* eslint-disable-next-line react-hooks/exhaustive-deps */
    loadComments(); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return toast.error("Sign in to comment");
    const trimmed = text.trim();
    if (!trimmed) return;
    if (trimmed.length > 1000)
      return toast.error("Comment too long (1000 chars max)");
    if (!id) return;
    setPosting(true);
    try {
      const created = await commentsApi
        .create(id, trimmed)
        .then((res) => res.data.comment);
      setComments((c) => [created, ...c]);
      setText("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to post");
    } finally {
      setPosting(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container py-20 text-center text-muted-foreground">
          Loading…
        </div>
      </div>
    );
  if (!post)
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container py-20 text-center">Post not found.</div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <article className="container max-w-3xl py-12">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to blog
        </Link>
        <div className="mb-4 flex flex-wrap gap-2">
          {post?.tags?.map((t) => (
            <Badge key={t} variant="secondary">
              {t}
            </Badge>
          ))}
        </div>
        <h1 className="font-display text-4xl font-bold leading-tight md:text-5xl">
          {post.title}
        </h1>
        <div className="mt-6 flex items-center gap-6 border-y border-border py-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <User className="h-4 w-4" />
            {postData?.authorId?.name ?? "No Author"}
          </span>
          <span className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {postData?.createdAt
              ? new Date(postData.createdAt).toLocaleDateString()
              : ""}
          </span>
        </div>
        <div className="prose prose-lg mt-10 max-w-none whitespace-pre-wrap text-foreground">
          {postData?.content}
        </div>

        <section className="mt-16 border-t border-border pt-10">
          <h2 className="font-display text-2xl font-semibold">
            Comments ({comments.length})
          </h2>
          {user ? (
            <form onSubmit={submit} className="mt-6 space-y-3">
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Share your thoughts…"
                maxLength={1000}
                rows={3}
              />
              <Button type="submit" disabled={posting}>
                {posting ? "Posting…" : "Post comment"}
              </Button>
            </form>
          ) : (
            <p className="mt-6 text-muted-foreground">
              <Link to="/auth" className="text-primary hover:underline">
                Sign in
              </Link>{" "}
              to comment.
            </p>
          )}
          <ul className="mt-8 space-y-4">
            {comments?.map((c) => (
              <li
                key={c._id}
                className="rounded-xl border border-border bg-card p-4"
              >
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium">
                    {c.userId?.name ?? "User"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(c.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-foreground whitespace-pre-wrap">
                  {c.content}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
};

export default PostDetail;
