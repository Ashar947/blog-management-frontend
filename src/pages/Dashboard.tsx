import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { postsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  FileText,
  Users,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { userApi } from "@/lib/api";

interface Row {
  id: string;
  title: string;
  status: "DRAFT" | "PUBLISHED";
  tags: string[];
  created_at: string;
  author_id: string;
  author_name?: string;
}

const Dashboard = () => {
  const { user, isAdmin, profile, role } = useAuth();
  const nav = useNavigate();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    PUBLISHED: 0,
    drafts: 0,
    authors: 0,
  });
  const [view, setView] = useState<"mine" | "all">(isAdmin ? "all" : "mine");

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res =
        view === "all" && isAdmin
          ? await postsApi.list({ pageSize: 100 })
          : await postsApi.mine({ pageSize: 100 });
      console.log({ res });

      const list: Row[] = res?.data?.posts?.map((p) => ({
        id: p?._id,
        title: p.title,
        status: p.status,
        tags: p.tags ?? [],
        created_at: p.createdAt,
        author_id: p.authorId?._id ?? "",
        author_name: p.authorId?.name,
      }));
      setRows(list);

      if (isAdmin && view === "all") {
        setStats({
          total: res?.data?.posts.length,
          PUBLISHED: list.filter((r) => r.status === "PUBLISHED").length,
          drafts: list.filter((r) => r.status === "DRAFT").length,
          authors: new Set(list.map((r) => r.author_id)).size,
        });
      } else {
        const dashboardData = await userApi.dashboard();
        setStats({
          total: dashboardData?.data?.totalPosts ?? 0,
          PUBLISHED: dashboardData?.data?.totalPublishedPosts ?? 0,
          drafts: dashboardData?.data?.totalDraftPosts ?? 0,
          authors: 1,
        });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [user, view, isAdmin]);

  const remove = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    const prev = rows;
    setRows((r) => r.filter((x) => x.id !== id));
    try {
      await postsApi.remove(id);
      toast.success("Post deleted");
    } catch (e) {
      setRows(prev);
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const togglePublish = async (id: string, current: "DRAFT" | "PUBLISHED") => {
    const next = current === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setRows((r) => r.map((x) => (x.id === id ? { ...x, status: next } : x)));
    try {
      await postsApi.setStatus(id, next);
      toast.success(next === "PUBLISHED" ? "Published" : "Moved to drafts");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
      load();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container py-10">
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-muted-foreground">
              Welcome back, {profile?.name}
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight">
              {isAdmin ? "Admin" : "Author"} Dashboard
            </h1>
          </div>
          <Button
            onClick={() => nav("/dashboard/editor")}
            size="lg"
            className="gap-2"
          >
            <Plus className="h-4 w-4" /> New post
          </Button>
        </div>

        <div className="mb-8 grid gap-4 md:grid-cols-4">
          <StatCard
            label="Total posts"
            value={stats.total}
            icon={<FileText className="h-5 w-5" />}
          />
          <StatCard
            label="Published"
            value={stats.PUBLISHED}
            icon={<Eye className="h-5 w-5" />}
          />
          <StatCard
            label="Drafts"
            value={stats.drafts}
            icon={<Edit2 className="h-5 w-5" />}
          />
          <StatCard
            label={isAdmin ? "Authors" : "Your role"}
            value={isAdmin ? stats.authors : (role ?? "")}
            icon={
              isAdmin ? (
                <Users className="h-5 w-5" />
              ) : (
                <BarChart3 className="h-5 w-5" />
              )
            }
          />
        </div>

        {isAdmin && (
          <Tabs
            value={view}
            onValueChange={(v) => setView(v as "mine" | "all")}
            className="mb-6"
          >
            <TabsList>
              <TabsTrigger value="all">All posts</TabsTrigger>
              <TabsTrigger value="mine">My posts</TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          {loading ? (
            <div className="py-20 text-center text-muted-foreground">
              Loading…
            </div>
          ) : rows.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-muted-foreground">
                No posts yet. Start writing!
              </p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="border-b border-border bg-muted/30 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-6 py-3">Title</th>
                  {isAdmin && view === "all" && (
                    <th className="px-6 py-3">Author</th>
                  )}
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Created</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-border last:border-0 hover:bg-muted/20"
                  >
                    <td className="px-6 py-4">
                      <Link
                        to={`/post/${r.id}`}
                        className="font-medium hover:text-primary"
                      >
                        {r.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {r.tags.slice(0, 3).map((t) => (
                          <Badge
                            key={t}
                            variant="secondary"
                            className="text-xs"
                          >
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    {isAdmin && view === "all" && (
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {r.author_name}
                      </td>
                    )}
                    <td className="px-6 py-4">
                      <Badge
                        variant={
                          r.status === "PUBLISHED" ? "default" : "outline"
                        }
                        className={
                          r.status === "PUBLISHED"
                            ? "bg-primary/15 text-primary hover:bg-primary/20"
                            : ""
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => togglePublish(r.id, r.status)}
                        >
                          {r.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => nav(`/dashboard/editor/${r.id}`)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => remove(r.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
}) => (
  <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
    <div className="mb-2 flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        {icon}
      </div>
    </div>
    <div className="font-display text-3xl font-bold capitalize">{value}</div>
  </div>
);

export default Dashboard;
