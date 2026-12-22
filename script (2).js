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

  // 2. Scroll Progress, Header Elevation & Active Nav Indicator
  const siteHeader = document.querySelector('.site-header');
  const navIndicator = document.querySelector('.nav-indicator');
  const navLinks = Array.from(document.querySelectorAll('.nav-list a[href^="#"]'));
  let activeNavId = '';

  const moveNavIndicator = (link) => {
    if (!navIndicator || !primaryNav) return;
    if (!link || window.innerWidth < 860 || link.classList.contains('nav-cta')) {
      navIndicator.style.opacity = '0';
      return;
    }
    const navRect = primaryNav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    if (!linkRect.width) {
      navIndicator.style.opacity = '0';
      return;
    }
    navIndicator.style.width = `${linkRect.width}px`;
    navIndicator.style.transform = `translateX(${linkRect.left - navRect.left}px)`;
    navIndicator.style.opacity = '1';
  };

  const setActiveNav = (id) => {
    if (id === activeNavId) return;
    activeNavId = id;
    let activeLink = null;
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) activeLink = link;
    });
    moveNavIndicator(activeLink);
  };

  let scrollRafId = null;
  const updateScrollUI = () => {
    const scrollY = window.scrollY || window.pageYOffset;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;

    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', scrollY > 12);
      siteHeader.style.setProperty('--scroll-progress', progress.toFixed(4));
    }

    const probeY = scrollY + Math.min(220, window.innerHeight * 0.32);
    let current = '';

    navLinks.forEach((link) => {
      const li = link.parentElement;
      if (li && li.hidden) return;
      const targetId = link.getAttribute('href').slice(1);
      const section = document.getElementById(targetId);
      if (!section || section.hidden) return;
      if (section.offsetTop <= probeY) {
        current = targetId;
      }
    });

    if (docHeight > 0 && scrollY >= docHeight - 8) {
      const lastVisible = [...navLinks].reverse().find((l) => !l.parentElement?.hidden);
      if (lastVisible) current = lastVisible.getAttribute('href').slice(1);
    }

    setActiveNav(current);
    scrollRafId = null;
  };

  const onScroll = () => {
    if (!scrollRafId) {
      scrollRafId = window.requestAnimationFrame(updateScrollUI);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    const currentLink = navLinks.find((l) => l.classList.contains('is-active'));
    moveNavIndicator(currentLink || null);
    onScroll();
  }, { passive: true });

  updateScrollUI();

  // 2b. Cursor-Following Soft Glow in Hero & Spotlight on Cards
  const hero = document.getElementById('hero');
  if (hero) {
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

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || prefersReducedMotion.matches) return;
    const card = event.target.closest('.service-card, .process-step, .project-card, .contact-form-panel');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    card.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }, { passive: true });

  // 3. Reveal hook (scroll animation removed; content is always visible)
  const setupObserver = () => {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
  };

  setupObserver();

  // 3b. About headline reveal (lines rise from behind a mask, news-title style)
  const setupAboutRise = () => {
    const section = document.querySelector('.about-rise');
    if (!section || prefersReducedMotion.matches) return;

    const heading = section.querySelector('.about-heading');
    const copy = section.querySelector('.about-copy');
    if (!heading || !copy) return;

    const timing = {
      headingStart: 160,
      headingStep: 105,
      copyStart: 560,
      copyStep: 85,
      duration: 880,
      settle: 220
    };

    const originals = new Map();
    let started = false;
    let headingLines = 0;
    let copyLines = 0;

    const buildLines = (el, baseLine) => {
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
      if (!text) return baseLine;
      const words = text.split(' ');
      originals.set(el, text);

      // First wrap each word, so we can measure where each visual line breaks.
      el.textContent = '';
      const fragment = document.createDocumentFragment();
      const spans = words.map((word) => {
        const span = document.createElement('span');
        span.textContent = word;
        return span;
      });
      spans.forEach((span, index) => {
        fragment.appendChild(span);
        if (index < spans.length - 1) {
          fragment.appendChild(document.createTextNode(' '));
        }
      });
      el.appendChild(fragment);

      const lines = [];
      let lastTop = null;
      spans.forEach((span) => {
        const top = span.getBoundingClientRect().top;
        if (lastTop === null || Math.abs(top - lastTop) > 2) {
          lines.push([]);
          lastTop = top;
        }
        lines[lines.length - 1].push(span);
      });

      // Rebuild the element as one masked block per visual line.
      el.textContent = '';
      lines.forEach((lineSpans, lineIndex) => {
        const line = document.createElement('span');
        line.className = 'rline';
        const inner = document.createElement('span');
        inner.className = 'rline-in';
        inner.style.setProperty('--l', String(baseLine + lineIndex));
        lineSpans.forEach((span, index) => {
          inner.appendChild(span);
          if (index < lineSpans.length - 1) {
            inner.appendChild(document.createTextNode(' '));
          }
        });
        line.appendChild(inner);
        el.appendChild(line);
      });

      return baseLine + lines.length;
    };

    const buildAll = () => {
      headingLines = 0;
      copyLines = 0;
      heading.querySelectorAll('.section-title').forEach((el) => {
        headingLines = buildLines(el, headingLines);
      });
      copy.querySelectorAll('.body-text').forEach((el) => {
        copyLines = buildLines(el, copyLines);
      });
    };

    const restore = () => {
      originals.forEach((text, el) => {
        el.textContent = text;
      });
    };

    const totalMs = () => (
      Math.max(
        timing.headingStart + Math.max(headingLines - 1, 0) * timing.headingStep,
        timing.copyStart + Math.max(copyLines - 1, 0) * timing.copyStep
      ) + timing.duration + timing.settle
    );

    const runRise = () => {
      if (started) return;
      started = true;
      section.classList.add('is-rising');
      window.setTimeout(restore, totalMs());
    };

    const init = () => {
      heading.style.setProperty('--w-start', `${timing.headingStart}ms`);
      heading.style.setProperty('--w-step', `${timing.headingStep}ms`);
      copy.style.setProperty('--w-start', `${timing.copyStart}ms`);
      copy.style.setProperty('--w-step', `${timing.copyStep}ms`);

      buildAll();
      if (!headingLines && !copyLines) return;

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        if (started) return;
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          restore();
          buildAll();
        }, 150);
      });

      if (!('IntersectionObserver' in window)) {
        runRise();
        return;
      }

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          runRise();
          observer.disconnect();
        });
      }, { threshold: 0.3 });

      observer.observe(section);
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(init);
    } else {
      init();
    }
  };

  setupAboutRise();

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

    validProjects.forEach((project, index) => {
      const card = document.createElement('article');
      card.className = 'project-card reveal';
      card.style.setProperty('--i', String(index % 4));

      if (project.screenshot) {
        const media = document.createElement('div');
        media.className = 'project-media';

        const frame = document.createElement('div');
        frame.className = 'project-frame';

        const img = document.createElement('img');
        img.alt = project.screenshotAlt || `Screenshot of ${project.title}`;
        img.loading = 'lazy';
        img.width = 1280;
        img.height = 800;
        img.addEventListener('error', () => {
          img.remove();
          const placeholder = document.createElement('div');
          placeholder.className = 'project-placeholder';
          placeholder.setAttribute('aria-hidden', 'true');
          const mark = document.createElement('span');
          mark.className = 'project-placeholder-mark';
          mark.textContent = (project.title || 'P').trim().charAt(0).toUpperCase();
          const name = document.createElement('span');
          name.className = 'project-placeholder-name';
          name.textContent = project.title;
          placeholder.append(mark, name);
          frame.appendChild(placeholder);
        });
        img.src = project.screenshot;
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

  const createSvgEl = (viewBox, attrs, children) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    Object.entries(attrs).forEach(([k, v]) => svg.setAttribute(k, v));
    children.forEach(([tag, cAttrs]) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(cAttrs).forEach(([k, v]) => node.setAttribute(k, v));
      svg.appendChild(node);
    });
    return svg;
  };

  const getContactIcon = (id) => {
    const key = String(id || '').toLowerCase();
    const strokeAttrs = {
      width: '18',
      height: '18',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.8',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    };

    if (key === 'email' || key === 'mail') {
      return createSvgEl('0 0 24 24', strokeAttrs, [
        ['rect', { x: '2', y: '4', width: '20', height: '16', rx: '2' }],
        ['path', { d: 'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7' }]
      ]);
    }
    if (key === 'whatsapp') {
      return createSvgEl('0 0 24 24', strokeAttrs, [
        ['path', { d: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z' }]
      ]);
    }
    if (key === 'github') {
      return createSvgEl('0 0 24 24', { width: '18', height: '18', fill: 'currentColor' }, [
        ['path', { d: 'M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z' }]
      ]);
    }
    if (key === 'x' || key === 'twitter') {
      return createSvgEl('0 0 24 24', { width: '16', height: '16', fill: 'currentColor' }, [
        ['path', { d: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' }]
      ]);
    }
    if (key === 'instagram') {
      return createSvgEl('0 0 24 24', strokeAttrs, [
        ['rect', { x: '2', y: '2', width: '20', height: '20', rx: '5' }],
        ['path', { d: 'M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z' }],
        ['line', { x1: '17.5', y1: '6.5', x2: '17.51', y2: '6.5' }]
      ]);
    }
    return createSvgEl('0 0 24 24', strokeAttrs, [
      ['path', { d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' }],
      ['path', { d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' }]
    ]);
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
      const href = item.href.trim();
      const isMail = href.toLowerCase().startsWith('mailto:');
      const isTel = href.toLowerCase().startsWith('tel:');
      const id = (item.id || item.label || '').toLowerCase();

      const li = document.createElement('li');

      const iconWrap = document.createElement('span');
      iconWrap.className = 'contact-icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.appendChild(getContactIcon(id || (isMail ? 'email' : '')));

      const textWrap = document.createElement('span');
      textWrap.className = 'contact-text';

      const meta = document.createElement('span');
      meta.className = 'contact-meta';
      meta.textContent = item.label || 'Contact';

      const val = document.createElement('span');
      val.className = 'contact-value';
      val.textContent = item.display || href;

      textWrap.append(meta, val);

      if (isMail) {
        const emailAddress = href.slice(7).split('?')[0].trim();
        const card = document.createElement('div');
        card.className = 'contact-card contact-card--email';

        const link = document.createElement('a');
        link.className = 'contact-card-link';
        link.href = href;
        link.append(iconWrap, textWrap);

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'contact-copy-btn';
        copyBtn.dataset.copy = emailAddress;
        copyBtn.setAttribute('aria-label', 'Copy email address');
        copyBtn.title = 'Copy email';

        const copySvg = createSvgEl('0 0 24 24', {
          class: 'icon-copy',
          width: '15',
          height: '15',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '1.8',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        }, [
          ['rect', { x: '9', y: '9', width: '13', height: '13', rx: '2' }],
          ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }]
        ]);

        const checkSvg = createSvgEl('0 0 24 24', {
          class: 'icon-check',
          width: '15',
          height: '15',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2.2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        }, [
          ['polyline', { points: '20 6 9 17 4 12' }]
        ]);

        const copyLabel = document.createElement('span');
        copyLabel.className = 'copy-label';
        copyLabel.textContent = 'Copy';

        copyBtn.append(copySvg, checkSvg, copyLabel);
        card.append(link, copyBtn);
        li.appendChild(card);
      } else {
        const a = document.createElement('a');
        a.className = 'contact-card';
        a.href = href;

        if (!isTel) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }

        const arrow = createExternalIcon();
        arrow.classList.add('contact-arrow');

        a.append(iconWrap, textWrap, arrow);
        li.appendChild(a);
      }

      list.appendChild(li);
    });
  };

  // Copy-to-clipboard handler (works for both static fallback & dynamically rendered button)
  const copyText = async (text) => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (!ok) throw new Error('Copy failed');
  };

  document.addEventListener('click', async (event) => {
    const btn = event.target.closest('.contact-copy-btn');
    if (!btn) return;
    const text = btn.dataset.copy;
    if (!text) return;

    const labelEl = btn.querySelector('.copy-label');
    try {
      await copyText(text);
      btn.classList.add('is-copied');
      if (labelEl) labelEl.textContent = 'Copied!';
      window.clearTimeout(btn._copyTimer);
      btn._copyTimer = window.setTimeout(() => {
        btn.classList.remove('is-copied');
        if (labelEl) labelEl.textContent = 'Copy';
      }, 2200);
    } catch {
      if (labelEl) labelEl.textContent = 'Error';
      window.clearTimeout(btn._copyTimer);
      btn._copyTimer = window.setTimeout(() => {
        if (labelEl) labelEl.textContent = 'Copy';
      }, 2000);
    }
  });

  // 4b. Contact Form Validation & Submission (Netlify Forms + Honest Fallbacks)
  const initContactForm = () => {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    const topicSelect = document.getElementById('contact-topic');
    const messageInput = document.getElementById('contact-message');
    const messageCount = document.getElementById('message-count');
    const submitBtn = document.getElementById('contact-submit');
    const statusEl = document.getElementById('form-status');

    const MAX_MESSAGE = 2000;
    const CONTACT_EMAIL = 'Brianekpa40@gmail.com';
    const WHATSAPP_NUMBER = '2348169020467';
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const updateCharCount = () => {
      if (!messageInput || !messageCount) return;
      const len = messageInput.value.length;
      messageCount.textContent = `${len} / ${MAX_MESSAGE}`;
      messageCount.classList.toggle('is-near-limit', len >= MAX_MESSAGE * 0.9);
    };

    const setFieldError = (input, message) => {
      if (!input) return;
      const field = input.closest('.form-field');
      const errorId = input.getAttribute('aria-describedby');
      const errorEl = errorId ? document.getElementById(errorId) : null;

      if (message) {
        input.setAttribute('aria-invalid', 'true');
        if (field) field.classList.add('has-error');
        if (errorEl) {
          errorEl.textContent = message;
          errorEl.hidden = false;
        }
      } else {
        input.removeAttribute('aria-invalid');
        if (field) field.classList.remove('has-error');
        if (errorEl) {
          errorEl.textContent = '';
          errorEl.hidden = true;
        }
      }
    };

    const validateField = (input) => {
      if (!input) return true;
      const value = input.value.trim();

      if (input === nameInput) {
        if (!value) {
          setFieldError(input, 'Please enter your name.');
          return false;
        }
        if (value.length < 2) {
          setFieldError(input, 'Name must be at least 2 characters.');
          return false;
        }
      }

      if (input === emailInput) {
        if (!value) {
          setFieldError(input, 'Please enter your email address.');
          return false;
        }
        if (!EMAIL_REGEX.test(value)) {
          setFieldError(input, 'Please enter a valid email address.');
          return false;
        }
      }

      if (input === messageInput) {
        if (!value) {
          setFieldError(input, 'Please write a short message about your project.');
          return false;
        }
        if (value.length < 10) {
          setFieldError(input, 'Please share a bit more detail (at least 10 characters).');
          return false;
        }
        if (value.length > MAX_MESSAGE) {
          setFieldError(input, `Message must be ${MAX_MESSAGE} characters or fewer.`);
          return false;
        }
      }

      setFieldError(input, '');
      return true;
    };

    const setLoading = (loading) => {
      if (!submitBtn) return;
      submitBtn.classList.toggle('is-loading', loading);
      submitBtn.disabled = loading;
      const label = submitBtn.querySelector('.submit-label');
      if (label) {
        label.textContent = loading ? 'Sending message…' : 'Send message';
      }
    };

    const clearStatus = () => {
      if (!statusEl) return;
      statusEl.hidden = true;
      statusEl.className = 'form-status';
      statusEl.textContent = '';
    };

    const showSuccessStatus = (senderName) => {
      if (!statusEl) return;
      statusEl.className = 'form-status is-success';
      statusEl.textContent = '';

      const title = document.createElement('p');
      title.className = 'form-status-title';
      title.textContent = 'Message sent';

      const body = document.createElement('p');
      body.className = 'form-status-body';
      body.textContent = `Thanks, ${senderName}! Your message has been received. I’ll reply within 24 hours.`;

      const actions = document.createElement('div');
      actions.className = 'form-status-actions';

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'status-btn';
      resetBtn.textContent = 'Dismiss';
      resetBtn.addEventListener('click', clearStatus);

      actions.appendChild(resetBtn);
      statusEl.append(title, body, actions);
      statusEl.hidden = false;
    };

    const showErrorStatus = (payload) => {
      if (!statusEl) return;
      statusEl.className = 'form-status is-error';
      statusEl.textContent = '';

      const title = document.createElement('p');
      title.className = 'form-status-title';
      title.textContent = 'Unable to send directly right now';

      const body = document.createElement('p');
      body.className = 'form-status-body';
      body.textContent =
        'This form could not deliver your message from the current host or connection. Nothing was lost — send your pre-filled message instantly via Email or WhatsApp:';

      const subject = `Project inquiry: ${payload.topic}`;
      const composed =
        `Hi Brian,\n\n` +
        `Name: ${payload.name}\n` +
        `Email: ${payload.email}\n` +
        `Project type: ${payload.topic}\n\n` +
        `${payload.message}`;

      const actions = document.createElement('div');
      actions.className = 'form-status-actions';

      const mailBtn = document.createElement('a');
      mailBtn.className = 'status-btn status-btn--primary';
      mailBtn.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(composed)}`;
      mailBtn.textContent = 'Send via Email';

      const waBtn = document.createElement('a');
      waBtn.className = 'status-btn';
      waBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(composed)}`;
      waBtn.target = '_blank';
      waBtn.rel = 'noopener noreferrer';
      waBtn.textContent = 'Send via WhatsApp';

      actions.append(mailBtn, waBtn);
      statusEl.append(title, body, actions);
      statusEl.hidden = false;
    };

    [nameInput, emailInput, messageInput].forEach((input) => {
      if (!input) return;
      input.addEventListener('blur', () => validateField(input));
      input.addEventListener('input', () => {
        if (input === messageInput) updateCharCount();
        if (input.getAttribute('aria-invalid') === 'true') {
          validateField(input);
        }
      });
    });

    updateCharCount();

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearStatus();

      const botField = form.querySelector('input[name="bot-field"]');
      if (botField && botField.value.trim() !== '') {
        return;
      }

      const validName = validateField(nameInput);
      const validEmail = validateField(emailInput);
      const validMessage = validateField(messageInput);

      if (!validName || !validEmail || !validMessage) {
        const firstInvalid = [nameInput, emailInput, messageInput].find(
          (el) => el && el.getAttribute('aria-invalid') === 'true'
        );
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        topic: topicSelect ? topicSelect.value : 'General Inquiry',
        message: messageInput.value.trim()
      };

      const formData = new FormData(form);
      const encoded = new URLSearchParams(formData).toString();

      setLoading(true);
      try {
        if (window.location.protocol === 'file:') {
          throw new Error('Cannot POST form over file:// protocol');
        }

        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: encoded
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        form.reset();
        updateCharCount();
        showSuccessStatus(payload.name);
      } catch {
        showErrorStatus(payload);
      } finally {
        setLoading(false);
      }
    });
  };

  initContactForm();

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
    updateScrollUI();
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
