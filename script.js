(() => {
  'use strict';

  document.documentElement.classList.add('js-ready');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 1. Mobile Navigation Toggle
  const navToggle = document.querySelector('.nav-toggle');
  const primaryNav = document.getElementById('primary-nav');

  if (navToggle && primaryNav) {
    const closeNav = () => {
      navToggle.setAttribute('aria-expanded', 'false');
      primaryNav.classList.remove('is-open');
    };

    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      primaryNav.classList.toggle('is-open', !expanded);
    });

    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && primaryNav.classList.contains('is-open')) {
        closeNav();
        navToggle.focus();
      }
    });
  }

  // 2. Cursor-Following Soft Glow in Hero
  const hero = document.getElementById('hero');
  if (hero && !prefersReducedMotion.matches) {
    let rafId = null;
    let targetX = 55;
    let targetY = 35;

    const updateGlow = () => {
      hero.style.setProperty('--glow-x', `${targetX}%`);
      hero.style.setProperty('--glow-y', `${targetY}%`);
      rafId = null;
    };

    hero.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || prefersReducedMotion.matches) return;
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
      targetY = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));

      if (!rafId) {
        rafId = window.requestAnimationFrame(updateGlow);
      }
    });
  }

  // 3. Scroll Fade-In Observer
  let observer = null;
  const setupObserver = () => {
    const reveals = document.querySelectorAll('.reveal');
    if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (!observer) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
      );
    }

    reveals.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        observer.observe(el);
      }
    });
  };

  setupObserver();

  // 4. Helpers for Dynamic Portfolio Sections
  const setNavLinkVisibility = (sectionId, visible) => {
    const navLink = document.querySelector(`.nav-list a[href="#${sectionId}"]`);
    if (navLink && navLink.parentElement) {
      navLink.parentElement.hidden = !visible;
    }
  };

  const createExternalIcon = () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path1.setAttribute('d', 'M7 17L17 7');
    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'M7 7h10v10');
    svg.append(path1, path2);
    return svg;
  };

  const renderProjects = (projects) => {
    const section = document.getElementById('projects');
    const grid = document.getElementById('projects-grid');
    if (!section || !grid) return;
    grid.textContent = '';

    const validProjects = Array.isArray(projects)
      ? projects.filter((p) => p && p.title && p.url)
      : [];

    if (validProjects.length === 0) {
      section.hidden = true;
      setNavLinkVisibility('projects', false);
      return;
    }

    section.hidden = false;
    setNavLinkVisibility('projects', true);

    validProjects.forEach((project) => {
      const card = document.createElement('article');
      card.className = 'project-card reveal';

      if (project.screenshot) {
        const media = document.createElement('div');
        media.className = 'project-media';

        const frame = document.createElement('div');
        frame.className = 'project-frame';

        const img = document.createElement('img');
        img.src = project.screenshot;
        img.alt = project.screenshotAlt || `Screenshot of ${project.title}`;
        img.loading = 'lazy';
        img.width = 1280;
        img.height = 800;
        frame.appendChild(img);
        media.appendChild(frame);
        card.appendChild(media);
      }

      const body = document.createElement('div');
      body.className = 'project-body';

      const header = document.createElement('div');
      header.className = 'project-header';

      const title = document.createElement('h3');
      title.className = 'project-title';
      title.textContent = project.title;
      header.appendChild(title);

      const desc = document.createElement('p');
      desc.className = 'project-desc';
      desc.textContent = project.description || '';

      const techList = document.createElement('ul');
      techList.className = 'tech-list';
      techList.setAttribute('aria-label', `${project.title} technologies`);

      if (Array.isArray(project.tech)) {
        project.tech.forEach((item) => {
          if (!item) return;
          const li = document.createElement('li');
          li.className = 'tech-tag';
          li.textContent = item;
          techList.appendChild(li);
        });
      }

      const links = document.createElement('div');
      links.className = 'project-links';

      const anchor = document.createElement('a');
      anchor.className = 'project-link';
      anchor.href = project.url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.textContent = 'Visit Live Site';
      anchor.appendChild(createExternalIcon());
      links.appendChild(anchor);

      body.append(header, desc, techList, links);
      card.appendChild(body);
      grid.appendChild(card);
    });
  };

  const renderSkills = (skills) => {
    const section = document.getElementById('skills');
    const container = document.getElementById('skills-container');
    if (!section || !container) return;
    container.textContent = '';

    const featured = skills && Array.isArray(skills.featured)
      ? skills.featured.filter((f) => f && f.name)
      : [];
    const bars = skills && Array.isArray(skills.bars)
      ? skills.bars.filter((b) => b && b.name)
      : [];
    const tools = skills && skills.tools && Array.isArray(skills.tools.items)
      ? skills.tools
      : null;

    if (featured.length === 0 && bars.length === 0 && !tools) {
      section.hidden = true;
      setNavLinkVisibility('skills', false);
      return;
    }

    section.hidden = false;
    setNavLinkVisibility('skills', true);

    const clampLevel = (value) => {
      const n = Number(value);
      return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 0;
    };

    // Only local icon files and plain hex colours are accepted from data.json.
    const buildLogo = (item, sizeClass) => {
      const icon = item && typeof item.icon === 'string' ? item.icon : '';
      if (!/^assets\/icons\/[a-z0-9-]+\.svg$/i.test(icon)) return null;
      const logo = document.createElement('span');
      logo.className = 'skill-logo' + (sizeClass ? ' ' + sizeClass : '');
      logo.setAttribute('aria-hidden', 'true');
      logo.style.setProperty('--icon', 'url("' + icon + '")');
      if (typeof item.color === 'string' && /^#[0-9a-f]{6}$/i.test(item.color)) {
        logo.style.setProperty('--brand', item.color);
      }
      return logo;
    };

    const buildBar = (label, level, extraClass, index) => {
      const pct = clampLevel(level);
      const row = document.createElement('div');
      row.className = 'skill-bar' + (extraClass ? ' ' + extraClass : '');
      row.style.setProperty('--i', String(index || 0));

      const top = document.createElement('div');
      top.className = 'skill-bar-top';

      const name = document.createElement('span');
      name.className = 'skill-bar-name';
      name.textContent = label;

      const value = document.createElement('span');
      value.className = 'skill-bar-value';
      value.textContent = pct + '%';

      top.append(name, value);

      const track = document.createElement('div');
      track.className = 'skill-bar-track';
      track.style.setProperty('--level', pct + '%');
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-label', label);
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      track.setAttribute('aria-valuenow', String(pct));

      const fill = document.createElement('span');
      fill.className = 'skill-bar-fill';

      const knob = document.createElement('span');
      knob.className = 'skill-bar-knob';

      track.append(fill, knob);
      row.append(top, track);
      return row;
    };

    const wrapper = document.createElement('div');
    wrapper.className = 'skills-showcase';

    if (featured.length > 0) {
      const tiles = document.createElement('ul');
      tiles.className = 'skill-tiles reveal';

      featured.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'skill-tile';
        li.style.setProperty('--i', String(index));

        let mark = buildLogo(item, 'skill-logo-lg');
        if (!mark) {
          mark = document.createElement('span');
          mark.className = 'skill-tile-glyph';
          mark.setAttribute('aria-hidden', 'true');
          mark.textContent = item.glyph || '</>';
        }

        const label = document.createElement('span');
        label.className = 'skill-tile-label';
        label.textContent = item.name;

        li.append(mark, label);
        tiles.appendChild(li);
      });

      wrapper.appendChild(tiles);
    }

    if (bars.length > 0 || tools) {
      const grid = document.createElement('div');
      grid.className = 'skill-bars reveal';

      const colA = document.createElement('div');
      colA.className = 'skill-bars-col';
      const colB = document.createElement('div');
      colB.className = 'skill-bars-col';

      const half = Math.ceil(bars.length / 2);
      bars.slice(0, half).forEach((b, i) => colA.appendChild(buildBar(b.name, b.level, '', i)));
      bars.slice(half).forEach((b, i) => colB.appendChild(buildBar(b.name, b.level, '', i)));

      if (tools) {
        const box = document.createElement('div');
        box.className = 'skill-tools-box';
        box.style.setProperty('--i', String(Math.max(colB.children.length, 3)));
        box.appendChild(buildBar(tools.title || 'Tools', tools.level, '', 0));

        const chips = document.createElement('ul');
        chips.className = 'skills-tags';
        tools.items.forEach((entry) => {
          const item = typeof entry === 'string' ? { name: entry } : entry;
          if (!item || !item.name) return;
          const li = document.createElement('li');
          li.className = 'skill-pill';
          const logo = buildLogo(item, 'skill-logo-sm');
          if (logo) li.appendChild(logo);
          li.appendChild(document.createTextNode(item.name));
          chips.appendChild(li);
        });
        box.appendChild(chips);
        colB.appendChild(box);
      }

      grid.append(colA, colB);
      wrapper.appendChild(grid);
    }

    const essentials = skills && skills.essentials;
    if (essentials && Array.isArray(essentials.items) && essentials.items.length > 0) {
      const box = document.createElement('div');
      box.className = 'skill-essentials reveal';

      const title = document.createElement('h3');
      title.className = 'skill-essentials-title';
      title.textContent = essentials.title || 'Web Dev Essentials';

      const list = document.createElement('ul');
      list.className = 'skill-essentials-list';
      essentials.items.forEach((text, index) => {
        if (!text) return;
        const li = document.createElement('li');
        li.className = 'skill-check';
        li.style.setProperty('--i', String(index));
        li.textContent = text;
        list.appendChild(li);
      });

      box.append(title, list);
      wrapper.appendChild(box);
    }

    // Soft light that glides with the cursor over the cards (mouse/pen only).
    wrapper.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const card = e.target.closest('.skill-tile, .skill-tools-box, .skill-essentials');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', e.clientX - rect.left + 'px');
      card.style.setProperty('--my', e.clientY - rect.top + 'px');
    });

    container.appendChild(wrapper);
  };

  const renderContacts = (contacts) => {
    const section = document.getElementById('contact');
    const list = document.getElementById('contact-list');
    if (!section || !list) return;
    list.textContent = '';

    const validContacts = Array.isArray(contacts)
      ? contacts.filter((c) => c && typeof c.href === 'string' && c.href.trim() !== '')
      : [];

    if (validContacts.length === 0) {
      section.hidden = true;
      setNavLinkVisibility('contact', false);
      return;
    }

    section.hidden = false;
    setNavLinkVisibility('contact', true);

    validContacts.forEach((item) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'contact-card';
      a.href = item.href.trim();

      if (!a.href.startsWith('mailto:') && !a.href.startsWith('tel:')) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }

      const meta = document.createElement('span');
      meta.className = 'contact-meta';
      meta.textContent = item.label || 'Contact';

      const val = document.createElement('span');
      val.className = 'contact-value';
      val.textContent = item.display || item.href;

      a.append(meta, val);
      li.appendChild(a);
      list.appendChild(li);
    });
  };

  // 5. Discord Presence via Lanyard (Coding editors only; hides on error or unconfigured ID)
  const CODE_EDITORS = [
    'visual studio code',
    'vs code',
    'vscode',
    'code',
    'cursor',
    'neovim',
    'nvim',
    'vim',
    'webstorm',
    'intellij idea',
    'pycharm',
    'phpstorm',
    'goland',
    'rustrover',
    'android studio',
    'zed',
    'sublime text',
    'windsurf',
    'antigravity',
    'emacs',
    'xcode',
    'eclipse',
    'replit'
  ];

  const STATUS_LABELS = {
    online: 'Online',
    idle: 'Idle',
    dnd: 'Do Not Disturb',
    offline: 'Offline'
  };

  let discordTimerId = null;

  const getCodeEditorActivity = (activities) => {
    if (!Array.isArray(activities)) return null;

    return activities.find((activity) => {
      if (!activity || activity.type !== 0 || typeof activity.name !== 'string') {
        return false;
      }
      const name = activity.name.trim().toLowerCase();
      return CODE_EDITORS.some((editor) => name === editor || name.includes(editor));
    }) || null;
  };

  const getDiscordAvatarUrl = (user) => {
    if (user.avatar) {
      const ext = user.avatar.startsWith('a_') ? 'gif' : 'png';
      return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=128`;
    }
    try {
      const defaultIndex = Number((BigInt(user.id) >> 22n) % 6n);
      return `https://cdn.discordapp.com/embed/avatars/${defaultIndex}.png`;
    } catch {
      return 'https://cdn.discordapp.com/embed/avatars/0.png';
    }
  };

  const initDiscordPresence = (discordUserId) => {
    const widget = document.getElementById('discord-presence');
    const avatarEl = document.getElementById('discord-avatar');
    const statusDotEl = document.getElementById('discord-status-dot');
    const usernameEl = document.getElementById('discord-username');
    const statusLabelEl = document.getElementById('discord-status-label');
    const activityEl = document.getElementById('discord-activity');

    if (!widget || !avatarEl || !statusDotEl || !usernameEl ||
        !statusLabelEl || !activityEl) return;

    const cleanId = String(discordUserId || '').trim();

    if (!/^\d{17,20}$/.test(cleanId)) {
      console.error('Discord: Invalid User ID.');
      return;
    }

    const endpoint = `https://api.lanyard.rest/v1/users/${cleanId}`;

    // Show the card immediately while connecting.
    widget.hidden = false;
    usernameEl.textContent = 'Brian Ekpa';
    statusLabelEl.textContent = 'Connecting to Discord...';
    activityEl.textContent = 'Loading presence...';
    activityEl.hidden = false;
    statusDotEl.dataset.status = 'offline';

    const fetchPresence = async () => {
      try {
        const res = await fetch(endpoint, { cache: 'no-store' });

        if (!res.ok) {
          throw new Error(`Lanyard returned HTTP ${res.status}`);
        }

        const payload = await res.json();

        if (!payload.success || !payload.data?.discord_user) {
          throw new Error('Invalid Lanyard response.');
        }

        const { discord_user: user, discord_status: status, activities } = payload.data;

        const normalizedStatus = STATUS_LABELS[status] ? status : 'offline';
        const displayName = user.global_name || user.username || 'Brian Ekpa';

        avatarEl.src = getDiscordAvatarUrl(user);
        avatarEl.alt = `${displayName} Discord avatar`;

        usernameEl.textContent = displayName;
        statusLabelEl.textContent = STATUS_LABELS[normalizedStatus];
        statusDotEl.dataset.status = normalizedStatus;

        const editorActivity = getCodeEditorActivity(activities);

        if (editorActivity) {
          const details = editorActivity.details || editorActivity.state;
          activityEl.textContent = details
            ? `Coding in ${editorActivity.name} — ${details}`
            : `Coding in ${editorActivity.name}`;
          activityEl.hidden = false;
        } else {
          activityEl.textContent = 'Not currently coding';
          activityEl.hidden = false;
        }

        widget.hidden = false;
      } catch (error) {
        console.error('Discord presence error:', error);

        // Keep the card visible instead of silently hiding it.
        widget.hidden = false;
        usernameEl.textContent = 'Brian Ekpa';
        statusLabelEl.textContent = 'Presence unavailable';
        statusDotEl.dataset.status = 'offline';
        activityEl.textContent = 'Unable to connect to Discord right now.';
        activityEl.hidden = false;
      }
    };

    fetchPresence();

    if (discordTimerId) {
      clearInterval(discordTimerId);
    }

    discordTimerId = setInterval(fetchPresence, 30000);
  };

  // 6. Load Portfolio Data
  const loadPortfolioData = async () => {
    let data = null;
    try {
      // "no-cache" makes the browser re-check data.json so it never uses a stale copy.
      const response = await fetch('data.json', { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      data = await response.json();
    } catch (error) {
      console.error('Could not load data.json:', error);
    }

    // Each section is rendered on its own, so one problem can never hide the others.
    const safely = (name, render) => {
      try {
        render();
      } catch (error) {
        console.error(`Could not render ${name}:`, error);
      }
    };

    safely('projects', () => renderProjects(data ? data.projects : []));
    safely('skills', () => renderSkills(data ? data.skills : []));
    if (data) {
      safely('contacts', () => renderContacts(data.contacts));
    }
    safely('discord', () => initDiscordPresence(data ? data.discordUserId : ''));
    setupObserver();
  };

  loadPortfolioData();

  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();

// Umami web click tracker
document.addEventListener("click", (e) => {
  const el = e.target.closest("a, button, [data-track]");
  if (!el || !window.umami) return;

  const label =
    el.dataset.track ||
    el.getAttribute("aria-label") ||
    el.textContent.trim().slice(0, 50) ||
    el.id ||
    "unnamed";

  umami.track("click", {
    label: label,
    link: el.href || "",
    page: location.pathname,
  });
});
