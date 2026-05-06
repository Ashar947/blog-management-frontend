import { Link } from "react-router-dom";
import { Post } from "@/hooks/usePosts";
import { Badge } from "@/components/ui/badge";
import { Calendar, User } from "lucide-react";

export const PostCard = ({ post }: { post: Post }) => {
  const date = new Date(
    post.published_at ?? post.created_at,
  ).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return (
    <Link to={`/post/${post?.id}`} className="group block">
      <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-card transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-elegant">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {post.tags.slice(0, 3).map((t) => (
            <Badge key={t} variant="secondary" className="font-normal">
              {t}
            </Badge>
          ))}
          {post.status === "DRAFT" && (
            <Badge variant="outline" className="border-primary/40 text-primary">
              Draft
            </Badge>
          )}
        </div>
        <h3 className="font-display text-2xl font-semibold leading-tight tracking-tight text-foreground transition-colors group-hover:text-primary">
          {post.title}
        </h3>
        <div className="mt-auto flex items-center gap-4 pt-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" />
            {post?.authorId?.name || "Anonymous"}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            {date}
          </span>
        </div>
      </article>
    </Link>
  );
};
