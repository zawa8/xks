export const MAX_POST = 500;
export const MAX_IMAGES = 4;

export type PostRow = {
  id: string;
  body: string;
  created_at: Date;
  handle: string;
  display_name: string;
  user_id: string;
};

export type ImageRow = { id: string; post_id: string; width: number | null; height: number | null };

export const publicImage = (i: { id: string; width: number | null; height: number | null }) => ({
  id: i.id,
  width: i.width,
  height: i.height,
});

export const publicPost = (p: PostRow, meId: string | null, images: ImageRow[] = []) => ({
  id: p.id,
  body: p.body,
  createdAt: new Date(p.created_at).toISOString(),
  author: { handle: p.handle, displayName: p.display_name },
  mine: meId !== null && p.user_id === meId,
  images: images.map(publicImage),
});

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
