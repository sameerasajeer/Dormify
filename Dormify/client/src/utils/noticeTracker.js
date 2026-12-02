/**
 * Shared utility to track read/viewed notices and keep the Navbar "Requests" count in sync.
 */

export const getStoredReadNoticeIds = (user) => {
  const ids = new Set();
  const uid = user?._id || user?.id;
  const keys = ['dormify_read_notices_default'];
  if (uid) {
    keys.push(`dormify_read_notices_${uid}`);
  }

  // Scan all localStorage keys starting with dormify_read_notices_
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('dormify_read_notices_')) {
        keys.push(k);
      }
    }
  } catch (e) {}

  for (const k of keys) {
    try {
      const item = localStorage.getItem(k);
      if (item) {
        const parsed = JSON.parse(item);
        if (Array.isArray(parsed)) {
          parsed.forEach((id) => ids.add(String(id)));
        }
      }
    } catch (e) {}
  }
  return ids;
};

export const markNoticeReadInStorage = (user, noticeId) => {
  if (!noticeId) return;
  const nid = String(noticeId);
  const uid = user?._id || user?.id;
  const keys = ['dormify_read_notices_default'];
  if (uid) {
    keys.push(`dormify_read_notices_${uid}`);
  }

  for (const k of keys) {
    try {
      let arr = [];
      const item = localStorage.getItem(k);
      if (item) {
        const parsed = JSON.parse(item);
        if (Array.isArray(parsed)) arr = parsed;
      }
      if (!arr.includes(nid)) {
        arr.push(nid);
        localStorage.setItem(k, JSON.stringify(arr));
      }
    } catch (e) {}
  }
};

export const markAllNoticesReadInStorage = (user, noticeIds = []) => {
  const uid = user?._id || user?.id;
  const keys = ['dormify_read_notices_default'];
  if (uid) {
    keys.push(`dormify_read_notices_${uid}`);
  }

  for (const k of keys) {
    try {
      let arr = [];
      const item = localStorage.getItem(k);
      if (item) {
        const parsed = JSON.parse(item);
        if (Array.isArray(parsed)) arr = parsed;
      }
      noticeIds.forEach((id) => {
        const strId = String(id);
        if (strId && !arr.includes(strId)) arr.push(strId);
      });
      localStorage.setItem(k, JSON.stringify(arr));
    } catch (e) {}
  }
};

