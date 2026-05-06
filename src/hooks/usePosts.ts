import { useCallback, useEffect, useState } from "react";
import { postsApi, Post as ApiPost, AppRole } from "@/lib/api";

// Re-export a frontend-friendly Post shape that mirrors what components used before.
export interface Post {
  id: string;
  title: string;
  content: string;
  status: "DRAFT" | "PUBLISHED";
  tags: string[];
  published_at: string | null;
  created_at: string;
  updated_at: string;
  authorId: {
    email: string;
    name: string;
    role: AppRole;
    _id: string;
  } | null;
}

const adapt = (p: ApiPost): Post => ({
  id: p._id,
  title: p.title,
  content: p.content,
  status: p.status,
  tags: p.tags ?? [],
  published_at: p.publishedAt,
  created_at: p.createdAt,
  updated_at: p.updatedAt,
  authorId: p.authorId,
});

interface Filters {
  search?: string;
  tag?: string;
  status?: "DRAFT" | "PUBLISHED" | "all";
  page?: number;
  pageSize?: number;
  mine?: boolean;
}

export const usePosts = (filters: Filters = {}) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { search, tag, page = 1, pageSize = 9, mine } = filters;

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = mine
        ? await postsApi.mine({ search, tag, page, pageSize })
        : await postsApi.list({ search, tag, page, pageSize });
      setPosts(res?.data?.posts?.map(adapt) ?? []);
      setCount(res?.data?.posts?.length ?? 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load posts");
    } finally {
      setLoading(false);
    }
  }, [search, tag, page, pageSize, mine]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  return { posts, count, loading, error, refetch: fetchPosts };
};

export const usePost = (id?: string) => {
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    postsApi
      .get(id)
      .then((res) => setPost(adapt(res.data.post)))
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Failed to load post"),
      )
      .finally(() => setLoading(false));
  }, [id]);

  return { post, loading, error };
};
