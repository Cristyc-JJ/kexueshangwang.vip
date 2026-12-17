(function () {
  // 1. 阅读进度条（不隐藏或阻塞任何正文内容）
  const progressBar = document.getElementById('bookProgressBar');
  if (progressBar) {
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollTop = doc.scrollTop || document.body.scrollTop;
      const maxScroll = doc.scrollHeight - doc.clientHeight;
      const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
      progressBar.style.width = pct.toFixed(1) + '%';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // 2. 书籍目录抽屉开关（移动端与桌面端全书目录）
  const tocToggle = document.getElementById('bookTocToggle');
  const tocClose = document.getElementById('bookTocClose');
  const tocDrawer = document.getElementById('bookTocDrawer');

  function setDrawer(open) {
    if (!tocDrawer || !tocToggle) return;
    tocDrawer.hidden = !open;
    tocToggle.setAttribute('aria-expanded', String(open));
  }

  tocToggle?.addEventListener('click', () => {
    const isOpen = tocToggle.getAttribute('aria-expanded') === 'true';
    setDrawer(!isOpen);
  });
  tocClose?.addEventListener('click', () => setDrawer(false));

  // 3. 可操作书签（保存在 localStorage，零上传）
  const bookmarkBtn = document.getElementById('bookBookmarkBtn');
  if (bookmarkBtn) {
    const KEY = 'ksw_book_bookmarks_v2';
    const currentPath = window.location.pathname;
    const currentTitle = document.title.split('｜')[0] || currentPath;

    const getBookmarks = () => {
      try {
        return JSON.parse(localStorage.getItem(KEY) || '[]');
      } catch {
        return [];
      }
    };

    const renderBookmarkState = () => {
      const list = getBookmarks();
      const saved = list.some((b) => b.path === currentPath);
      bookmarkBtn.setAttribute('aria-pressed', String(saved));
      bookmarkBtn.textContent = saved ? '已夹入书签 ★' : '夹入书签 ☆';
    };

    bookmarkBtn.addEventListener('click', () => {
      const list = getBookmarks();
      const idx = list.findIndex((b) => b.path === currentPath);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.unshift({ path: currentPath, title: currentTitle, savedAt: new Date().toISOString().slice(0, 10) });
      }
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, 20)));
      renderBookmarkState();
    });

    renderBookmarkState();
  }
})();
