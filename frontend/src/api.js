async function request(method, path, body) {
  const res = await fetch(`/api${path}`, {
    method, credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.details?.join('; ') || data.error || 'Request failed'), { status: res.status });
  return data;
}
export const api = {
  get: (p) => request('GET', p), post: (p, b) => request('POST', p, b ?? {}),
  patch: (p, b) => request('PATCH', p, b), put: (p, b) => request('PUT', p, b ?? {}), del: (p) => request('DELETE', p),
};

export const toGo = (ts) => {
  const ms = ts - Date.now();
  if (ms <= 0) return 'Expired';
  const d = Math.ceil(ms / 864e5), h = Math.floor(ms / 36e5);
  return ms < 864e5 ? `${Math.max(h, 1)} hour${h === 1 ? '' : 's'} to go` : `${d} day${d === 1 ? '' : 's'} to go`;
};
export const timeLeft = (ts) => {
  const ms = ts - Date.now();
  if (ms <= 0) return 'expired';
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
  return d ? `${d}d ${h}h left` : `${h}h left`;
};

export async function uploadImages(postId, files) {
  const fd = new FormData();
  files.forEach((f) => fd.append('images', f));
  const res = await fetch(`/api/posts/${postId}/images`, { method: 'POST', credentials: 'include', body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Image upload failed');
  return data.images;
}
export const MAX_IMAGES = 4, MAX_IMAGE_MB = 5;
