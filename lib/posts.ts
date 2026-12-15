export const MAX_POST = 500;

export type PostRow = {
  id: string;
  body: string;
  created_at: Date;
  handle: string;
  display_name: string;
  user_id: string;
};

export const publicPost = (p: PostRow, meId: string | null) => ({
  id: p.id,
  body: p.body,
  createdAt: new Date(p.created_at).toISOString(),
  author: { handle: p.handle, displayName: p.display_name },
  mine: meId !== null && p.user_id === meId,
});
