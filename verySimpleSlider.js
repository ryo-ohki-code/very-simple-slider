/*!
 * Very Simple Slider (VSS) 2.0.1
 * A lightweight, dependency-free slider: slide, fade and card (coverflow) effects.
 * MIT License
 */
(function (global) {
	'use strict';

	const SIZE_RE = /^\d+(\.\d+)?(%|px|em|rem|vw|vh|svh|dvh|lvh|pt|cm|mm|in|pc|ex|ch|vmin|vmax)$/;
	const SIZE_FN_RE = /^(clamp|min|max|calc)\(/;
	const DANGEROUS_TAGS = 'script,iframe,object,embed,applet,link,meta,base';
	const DANGEROUS_ATTRS = ['action', 'formaction', 'data'];
	const URL_ATTRS = ['href', 'src', 'xlink:href'];
	const EFFECTS = { slide: 'slide', fade: 'fade', 'fade-in': 'fade', card: 'card', cards: 'card', coverflow: 'card' };
	const LABELS = {
		en: { region: 'Slideshow', prev: 'Previous slide', next: 'Next slide', goTo: 'Go to slide', slide: 'Slide' },
		fr: { region: 'Diaporama', prev: 'Image précédente', next: 'Image suivante', goTo: 'Aller à l\'image', slide: 'Image' }
	};

	function warn(message) {
		if (global.console) console.warn('Slider: ' + message);
	}

	// A CSS length is accepted when it is a plain value ("70%", "450px") or a
	// clamp()/min()/max()/calc() expression the browser understands.
	function cssSize(value, fallback, allowAuto) {
		if (typeof value === 'number' && isFinite(value) && value > 0) return value + 'px';
		if (typeof value !== 'string') return fallback;
		const v = value.trim();
		if (allowAuto && v === 'auto') return v;
		if (SIZE_RE.test(v)) return v;
		if (SIZE_FN_RE.test(v) && global.CSS && CSS.supports && CSS.supports('width', v)) return v;
		return fallback;
	}

	function number(value, fallback, min, max) {
		const n = Number(value);
		if (value === undefined || value === null || value === '' || isNaN(n) || n < min || n > max) return fallback;
		return n;
	}

	// "16:9" or "16/9" -> "16 / 9" (CSS aspect-ratio), null when invalid.
	function cssRatio(value) {
		if (typeof value !== 'string') return null;
		const parts = value.split(/[:/]/).map(Number);
		if (parts.length !== 2 || !(parts[0] > 0) || !(parts[1] > 0)) return null;
		return parts[0] + ' / ' + parts[1];
	}

	class Slider {
		/**
		 * @param {string|HTMLElement} target  id of the .slider-container (or the element itself)
		 * @param {object} [options]
		 */
		constructor(target, options) {
			this.ready = false;
			this.currentIndex = 0;
			this.totalSlides = 0;

			this.container = typeof target === 'string' ? document.getElementById(target) : target;
			if (!this.container || !this.container.querySelector) {
				warn('container \'' + target + '\' not found');
				return;
			}
			this.slider = this.container.querySelector('.slider');
			this.slides = this.slider
				? Array.prototype.filter.call(this.slider.children, (el) => el.classList.contains('slide'))
				: [];
			if (!this.slides.length) {
				warn('no .slider > .slide found in \'' + (this.container.id || target) + '\'');
				return;
			}

			// One instance per container: a second call replaces the first.
			if (this.container.__vss) this.container.__vss.destroy();
			this.container.__vss = this;

			this.totalSlides = this.slides.length;
			this.options = this._readOptions(options || {});
			this.currentIndex = Math.min(this.options.startAt, this.totalSlides - 1);

			this._off = [];           // listener removers
			this._pause = {};         // reasons why auto-play is currently suspended
			this._auto = this.options.autoPlay;
			this._sliding = false;
			this._autoTimer = null;
			this._slideTimer = null;

			this._sanitize();
			this._build();
			this._bind();
			this._paint(false);
			this.ready = true;
			this._schedule();
		}

		/* ------------------------------------------------------------------ *
		 * Options
		 * ------------------------------------------------------------------ */

		_readOptions(options) {
			const c = this.container;
			const data = c.dataset;
			const flag = (name, cls) => options[name] === true ||
				(options[name] !== false && (c.classList.contains(cls) || c.querySelector('.' + cls) !== null));

			const effect = EFFECTS[options.effect || data.effect || options.transitionEffect] || 'slide';
			const isCard = effect === 'card';
			const diaporama = options.diaporama === true;
			const lang = (document.documentElement.lang || '').toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en';

			let mode = options.mode || data.mode || 'responsive';
			if (mode !== 'responsive' && mode !== 'fullscreen') mode = 'responsive';
			if (isCard) mode = 'responsive';

			return {
				effect: effect,
				mode: mode,
				width: cssSize(options.width || data.width, '100%', false),
				height: cssSize(options.height || data.height, isCard ? 'auto' : '450px', true),
				ratio: cssRatio(options.ratio || data.ratio),
				// The card effect needs at least 3 slides to loop.
				infinite: flag('infinite', 'infinite-loop') && (!isCard || this.totalSlides > 2),
				autoPlay: diaporama || flag('autoPlay', 'auto-play'),
				hoverPause: flag('hoverPause', 'hover-pause'),
				diaporama: diaporama,
				interval: number(options.interval, 5, 0.5, 100) * 1000,
				speed: number(options.transitionSpeed, 0.5, 0, 100),
				security: options.security === 'strict' ? 'strict' : 'default',
				keyboard: options.keyboard !== false && !diaporama,
				swipe: options.swipe !== false && !diaporama,
				maxIndicators: number(options.maxIndicators, 12, 1, 100),
				startAt: Math.floor(number(options.startAt, 0, 0, 100000)),
				cardWidth: cssSize(options.cardWidth, 'min(50%, 640px)', false),
				cardRotate: number(options.cardRotate, 70, 0, 85),
				cardDepth: number(options.cardDepth, 0.1, 0, 2),
				cardGap: number(options.cardGap, 0, -500, 500),
				cardVisible: Math.floor(number(options.cardVisible, 1, 1, 3)),
				labels: Object.assign({}, LABELS[lang], options.labels || {}),
				onChange: typeof options.onChange === 'function' ? options.onChange : null
			};
		}

		/* ------------------------------------------------------------------ *
		 * Security: slides often come from a CMS or an import, so anything
		 * able to run code is removed before the slider is built.
		 * ------------------------------------------------------------------ */

		_sanitize() {
			const strict = this.options.security === 'strict';
			this.slides.forEach((slide) => {
				slide.querySelectorAll(DANGEROUS_TAGS).forEach((el) => el.remove());

				[slide].concat(Array.from(slide.querySelectorAll('*'))).forEach((el) => {
					Array.from(el.attributes).forEach((attr) => {
						const name = attr.name.toLowerCase();
						if (name.indexOf('on') === 0 || DANGEROUS_ATTRS.indexOf(name) !== -1) el.removeAttribute(attr.name);
					});
					URL_ATTRS.forEach((name) => {
						const value = el.getAttribute(name);
						// Control characters and spaces are ignored by browsers inside a scheme.
						if (value && /^(javascript|vbscript|data:text\/html)/i.test(value.replace(/[\u0000- ]/g, ''))) {
							el.removeAttribute(name);
						}
					});
					// Strict mode: no link at all, and only images keep their source.
					if (strict) {
						if (el.hasAttribute('href')) el.removeAttribute('href');
						if (el.tagName !== 'IMG' && el.hasAttribute('src')) el.removeAttribute('src');
					}
				});
			});
		}

		/* ------------------------------------------------------------------ *
		 * Build
		 * ------------------------------------------------------------------ */

		_build() {
			const o = this.options;
			const c = this.container;
			const single = this.totalSlides < 2;

			c.classList.add('vss-ready', 'vss-' + o.effect);
			if (o.mode === 'fullscreen') c.classList.add('vss-fullscreen');
			else if (c.dataset.mode === 'fullscreen') c.dataset.mode = o.mode; // the option wins over the attribute
			if (o.ratio) c.classList.add('vss-ratio');
			this._applySize();
			c.style.setProperty('--vss-speed', o.speed + 's');
			if (o.effect === 'card') c.style.setProperty('--vss-card-width', o.cardWidth);

			if (!c.hasAttribute('role')) c.setAttribute('role', 'region');
			if (!c.hasAttribute('aria-roledescription')) c.setAttribute('aria-roledescription', 'carousel');
			if (!c.hasAttribute('aria-label') && !c.hasAttribute('aria-labelledby')) c.setAttribute('aria-label', o.labels.region);

			this.slides.forEach((slide, i) => {
				if (!slide.hasAttribute('aria-label')) {
					slide.setAttribute('role', 'group');
					slide.setAttribute('aria-label', o.labels.slide + ' ' + (i + 1) + ' / ' + this.totalSlides);
				}
				// The overlay sits above the picture: its slide must be its reference box.
				if (slide.querySelector('.slide-overlay')) slide.classList.add('has-overlay');
			});

			// Navigation arrows
			this.prevBtn = c.querySelector('.slider-nav.prev') || c.querySelector('.prev');
			this.nextBtn = c.querySelector('.slider-nav.next') || c.querySelector('.next');
			if (o.diaporama || single) {
				// A slideshow (or a single picture) has no controls.
				c.querySelectorAll('.slider-nav').forEach((el) => el.remove());
				this.prevBtn = this.nextBtn = null;
			}
			[[this.prevBtn, o.labels.prev], [this.nextBtn, o.labels.next]].forEach((pair) => {
				const el = pair[0];
				if (!el) return;
				if (el.tagName !== 'BUTTON' && el.tagName !== 'A') {
					el.setAttribute('role', 'button');
					el.tabIndex = 0;
				}
				if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', pair[1]);
			});

			// Indicators: dots, or "3 / 15" when there are too many slides.
			this.indicatorsContainer = c.querySelector('.slide-indicators');
			this.indicators = [];
			if (this.indicatorsContainer) {
				this.indicatorsContainer.textContent = '';
				if (o.diaporama || single) {
					this.indicatorsContainer.remove();
					this.indicatorsContainer = null;
				} else if (this.totalSlides <= o.maxIndicators) {
					this.slides.forEach((slide, i) => {
						const dot = document.createElement('button');
						dot.type = 'button';
						dot.className = 'indicator';
						dot.setAttribute('aria-label', o.labels.goTo + ' ' + (i + 1));
						dot.addEventListener('click', () => this.goToSlide(i));
						this.indicatorsContainer.appendChild(dot);
						this.indicators.push(dot);
					});
				} else {
					this.indicatorsContainer.classList.add('is-numeric');
				}
			}

			if (o.keyboard && !single) c.tabIndex = 0;
		}

		_applySize() {
			const o = this.options;
			const c = this.container;
			if (o.effect === 'card') {
				// Width of the whole carousel, height of the pictures.
				c.style.setProperty('--vss-width', o.width);
				c.style.setProperty('--vss-card-height', o.height);
				if (o.ratio) c.style.setProperty('--vss-ratio', o.ratio);
				else c.style.removeProperty('--vss-ratio');
				return;
			}
			if (o.mode === 'fullscreen') return; // sized by the stylesheet
			c.style.setProperty('--vss-width', o.width);
			if (o.ratio) {
				c.style.setProperty('--vss-ratio', o.ratio);
				c.style.setProperty('--vss-height', 'auto');
			} else {
				c.style.removeProperty('--vss-ratio');
				c.style.setProperty('--vss-height', o.height);
			}
		}

		/* ------------------------------------------------------------------ *
		 * Events
		 * ------------------------------------------------------------------ */

		_on(el, type, handler, options) {
			if (!el) return;
			el.addEventListener(type, handler, options);
			this._off.push(() => el.removeEventListener(type, handler, options));
		}

		_bind() {
			const o = this.options;
			const c = this.container;

			[[this.prevBtn, () => this.prevSlide()], [this.nextBtn, () => this.nextSlide()]].forEach((pair) => {
				const el = pair[0];
				const action = pair[1];
				this._on(el, 'click', (e) => { e.preventDefault(); action(); });
				// <div class="slider-nav"> behaves like a real button.
				this._on(el, 'keydown', (e) => {
					if (el.tagName === 'BUTTON' || (e.key !== 'Enter' && e.key !== ' ')) return;
					e.preventDefault();
					action();
				});
			});

			if (o.keyboard) {
				this._on(c, 'keydown', (e) => {
					if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
					if (e.key === 'ArrowLeft') { e.preventDefault(); this.prevSlide(); }
					if (e.key === 'ArrowRight') { e.preventDefault(); this.nextSlide(); }
				});
			}

			if (o.swipe) {
				let startX = 0;
				let startY = 0;
				this._on(c, 'touchstart', (e) => {
					startX = e.changedTouches[0].clientX;
					startY = e.changedTouches[0].clientY;
				}, { passive: true });
				this._on(c, 'touchend', (e) => {
					const dx = e.changedTouches[0].clientX - startX;
					const dy = e.changedTouches[0].clientY - startY;
					// Mostly horizontal gestures only: the page keeps scrolling vertically.
					if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
					if (dx < 0) this.nextSlide(); else this.prevSlide();
				}, { passive: true });
			}

			if (o.effect === 'card') {
				// A click on a side card brings it to the centre.
				this.slides.forEach((slide, i) => {
					this._on(slide, 'click', (e) => {
						if (i === this.currentIndex) return;
						e.preventDefault();
						this.goToSlide(i);
					});
				});
				// Pictures give the cards their height: lay out again once loaded.
				this._on(c, 'load', () => this._layoutCards(false), true);
			}

			// Auto-play is suspended while it cannot be seen or while the user is busy with the slider.
			if (o.hoverPause) {
				this._on(c, 'mouseenter', () => this._setPause('hover', true));
				this._on(c, 'mouseleave', () => this._setPause('hover', false));
			}
			// Keyboard users get time to read; a mouse click or a tap does not stop auto-play.
			this._on(c, 'focusin', (e) => {
				let keyboard = false;
				try { keyboard = e.target.matches(':focus-visible'); } catch (err) { /* old browser */ }
				this._setPause('focus', keyboard);
			});
			this._on(c, 'focusout', () => this._setPause('focus', false));
			this._on(document, 'visibilitychange', () => this._setPause('hidden', document.hidden));

			if (global.IntersectionObserver) {
				this._io = new IntersectionObserver((entries) => {
					this._setPause('offscreen', !entries[entries.length - 1].isIntersecting);
				});
				this._io.observe(c);
			}
			if (global.ResizeObserver) {
				this._ro = new ResizeObserver(() => this.resize());
				this._ro.observe(c);
			} else {
				this._on(global, 'resize', () => this.resize());
			}
		}

		/* ------------------------------------------------------------------ *
		 * Rendering
		 * ------------------------------------------------------------------ */

		_reducedMotion() {
			return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
		}

		// Draws the current state. `from` and `direction` describe the move that led to it.
		_paint(animate, from, direction) {
			const o = this.options;
			const current = this.currentIndex;
			if (this._reducedMotion() || o.speed === 0) animate = false;

			if (o.effect === 'card') {
				this._layoutCards(animate, from);
			} else if (o.effect === 'slide' && animate && from !== undefined && from !== current) {
				this._slide(from, current, direction);
			} else {
				this._endSlide();
				if (!animate) this._withoutTransition(() => this._markActive());
			}
			this._markActive();

			this.indicators.forEach((dot, i) => {
				dot.classList.toggle('active', i === current);
				if (i === current) dot.setAttribute('aria-current', 'true');
				else dot.removeAttribute('aria-current');
			});
			if (this.indicatorsContainer && !this.indicators.length) {
				this.indicatorsContainer.textContent = (current + 1) + ' / ' + this.totalSlides;
			}
		}

		_markActive() {
			const current = this.currentIndex;
			const isCard = this.options.effect === 'card';
			this.slides.forEach((slide, i) => {
				const active = i === current;
				slide.classList.toggle('is-active', active);
				// In card mode the neighbours stay visible, hence readable.
				if (active || (isCard && !slide.classList.contains('is-hidden'))) slide.removeAttribute('aria-hidden');
				else slide.setAttribute('aria-hidden', 'true');
				const text = slide.querySelector('.slide-text');
				if (text) text.classList.toggle('show', active);
			});
		}

		_withoutTransition(callback) {
			const c = this.container;
			c.classList.add('vss-no-anim');
			callback();
			void c.offsetWidth; // flush styles before transitions come back
			c.classList.remove('vss-no-anim');
		}

		// Slide effect: only two slides move, the incoming one is first parked
		// on the side it comes from. No cloned slide is ever needed.
		_slide(from, to, direction) {
			this._endSlide();
			const out = this.slides[from];
			const inc = this.slides[to];
			const transition = 'transform ' + this.options.speed + 's ease-in-out';

			inc.style.transition = 'none';
			inc.style.transform = 'translateX(' + (direction * 100) + '%)';
			inc.classList.add('is-active');
			out.classList.add('is-leaving');
			void inc.offsetWidth;

			inc.style.transition = out.style.transition = transition;
			inc.style.transform = 'translateX(0)';
			out.style.transform = 'translateX(' + (-direction * 100) + '%)';

			this._sliding = true;
			this._slideTimer = setTimeout(() => this._endSlide(), this.options.speed * 1000 + 40);
		}

		_endSlide() {
			clearTimeout(this._slideTimer);
			this._sliding = false;
			if (this.options.effect !== 'slide') return;
			this.slides.forEach((slide) => {
				slide.classList.remove('is-leaving');
				slide.style.transition = '';
				slide.style.transform = '';
			});
		}

		// Position of slide i relative to the centre card: 0, ±1, ±2…
		_offset(i, current) {
			const n = this.totalSlides;
			if (!this.options.infinite) return i - current;
			const half = Math.floor(n / 2);
			return ((i - current + half) % n + n) % n - half;
		}

		// Card effect: every card is placed from its distance to the centre.
		_layoutCards(animate, from) {
			const o = this.options;
			const n = this.totalSlides;
			const current = this.currentIndex;
			const width = this.slides[current].offsetWidth;
			if (!width) return; // hidden container: laid out again when it becomes visible

			// Everything is proportional to the card width, so the carousel looks
			// the same on a phone and on a wide screen.
			const perspective = width * 3.4;
			const rho = o.cardRotate * Math.PI / 180;
			const halfSpan = (width / 2) * Math.sin(rho);       // how deep a turned card reaches
			const depth = halfSpan + o.cardDepth * width;       // its outer edge stays just behind the centre card
			// Distance at which the inner edge of a neighbour, once projected, meets
			// the edge of the centre card (plus cardGap).
			const first = (width / 2 + o.cardGap) * (perspective + depth + halfSpan) / perspective +
				(width / 2) * Math.cos(rho);
			const step = Math.max(width * Math.cos(rho) * 0.9, 24) + o.cardGap;
			this.slider.style.perspective = perspective.toFixed(0) + 'px';
			// Width a neighbour really takes on screen.
			const outer = (first + (width / 2) * Math.cos(rho)) * perspective / (perspective + depth - halfSpan);
			const sideWidth = Math.max(outer - width / 2 - o.cardGap, 40);
			// Too narrow to hold a readable caption (phones): only the centre card keeps its caption.
			this.container.classList.toggle('vss-compact', sideWidth < 120);

			const place = (slide, offset) => {
				const abs = Math.abs(offset);
				const sign = offset < 0 ? -1 : 1;
				const x = abs === 0 ? 0 : sign * (first + (abs - 1) * step);
				const z = abs === 0 ? 0 : -(depth + (abs - 1) * width * 0.25);
				slide.style.setProperty('--vss-x', x.toFixed(1) + 'px');
				slide.style.setProperty('--vss-z', z.toFixed(1) + 'px');
				slide.style.setProperty('--vss-r', (abs === 0 ? 0 : -sign * o.cardRotate) + 'deg');
				slide.style.zIndex = String(n - abs);
				slide.classList.toggle('is-hidden', abs > o.cardVisible);
			};

			// How far the carousel moved (signed, shortest way round when looping).
			let shift = 0;
			if (animate && from !== undefined) {
				shift = current - from;
				if (o.infinite) shift = this._offset(current, from);
			}

			const moves = this.slides.map((slide, i) => {
				const offset = this._offset(i, current);
				const previous = slide.__vssOffset;
				slide.__vssOffset = offset;
				// A card that jumps from one end to the other must not fly across the stage.
				const wrapped = shift !== 0 && previous !== undefined && offset !== previous - shift;
				return { slide: slide, offset: offset, wrapped: wrapped };
			});

			if (!animate) {
				this._withoutTransition(() => moves.forEach((m) => place(m.slide, m.offset)));
			} else {
				const wrapped = moves.filter((m) => m.wrapped);
				if (wrapped.length) {
					// Park them, unseen, just outside the side they will come in from.
					wrapped.forEach((m) => {
						m.slide.classList.add('vss-jump');
						place(m.slide, m.offset + (shift > 0 ? 1 : -1));
						m.slide.classList.add('is-hidden');
					});
					void this.container.offsetWidth;
					wrapped.forEach((m) => m.slide.classList.remove('vss-jump'));
				}
				moves.forEach((m) => place(m.slide, m.offset));
			}

			// Arrows are centred on the picture, not on picture + caption.
			const active = this.slides[current];
			const img = active.querySelector('img');
			if (img && img.offsetHeight) {
				const top = this.slider.offsetTop + active.offsetTop + img.offsetTop + img.offsetHeight / 2;
				this.container.style.setProperty('--vss-nav-top', top.toFixed(1) + 'px');
			}
		}

		/* ------------------------------------------------------------------ *
		 * Navigation
		 * ------------------------------------------------------------------ */

		_go(index, direction, animate) {
			const from = this.currentIndex;
			if (index === from) return;
			this.currentIndex = index;
			this._paint(animate, from, direction);
			this._schedule();

			const detail = { index: index, previousIndex: from, slide: this.slides[index] };
			if (this.options.onChange) this.options.onChange(detail);
			if (typeof global.CustomEvent === 'function') {
				this.container.dispatchEvent(new CustomEvent('slider:change', { detail: detail }));
			}
		}

		/** Next slide. After the last one: loops (infinite) or rewinds to the first. */
		nextSlide() {
			if (!this.ready || this.totalSlides < 2 || this._sliding) return;
			const last = this.currentIndex === this.totalSlides - 1;
			this._go(last ? 0 : this.currentIndex + 1, last && !this.options.infinite ? -1 : 1, true);
		}

		/** Previous slide. Before the first one: loops (infinite) or jumps to the last. */
		prevSlide() {
			if (!this.ready || this.totalSlides < 2 || this._sliding) return;
			const first = this.currentIndex === 0;
			this._go(first ? this.totalSlides - 1 : this.currentIndex - 1, first && !this.options.infinite ? 1 : -1, true);
		}

		/**
		 * Shows slide `index` (0-based).
		 * @param {number} index
		 * @param {boolean} [animate=true]  false = immediate, without transition
		 */
		goToSlide(index, animate) {
			index = Number(index);
			if (!this.ready || !Number.isInteger(index) || index < 0 || index >= this.totalSlides) return;
			if (animate === false) {
				this._go(index, 1, false);
				return;
			}
			if (this._sliding) return;
			this._go(index, index > this.currentIndex ? 1 : -1, true);
		}

		/* ------------------------------------------------------------------ *
		 * Auto-play
		 * ------------------------------------------------------------------ */

		_setPause(reason, paused) {
			this._pause[reason] = paused;
			this._schedule();
		}

		// (Re)starts the countdown to the next slide, if nothing suspends auto-play.
		_schedule() {
			clearTimeout(this._autoTimer);
			if (!this.ready || !this._auto || this.totalSlides < 2) return;
			for (const reason in this._pause) {
				if (this._pause[reason]) return;
			}
			this._autoTimer = setTimeout(() => {
				this.nextSlide();
				this._schedule(); // also covers a tick skipped during a transition
			}, this.options.interval);
		}

		/** Starts (or resumes) auto-play. */
		startAutoPlay() {
			if (!this.ready) return;
			this._auto = true;
			this._schedule();
		}

		/** Stops auto-play until startAutoPlay() is called. */
		pauseAutoPlay() {
			if (!this.ready) return;
			this._auto = false;
			clearTimeout(this._autoTimer);
		}

		/* ------------------------------------------------------------------ *
		 * Size and life cycle
		 * ------------------------------------------------------------------ */

		/**
		 * Changes the size after creation, e.g. from a media query listener.
		 * @param {{width?: string, height?: string, ratio?: string}} size
		 */
		setSize(size) {
			if (!this.ready || !size) return;
			const o = this.options;
			if (size.width !== undefined) o.width = cssSize(size.width, o.width, false);
			if (size.height !== undefined) o.height = cssSize(size.height, o.height, true);
			if (size.ratio !== undefined) {
				o.ratio = cssRatio(size.ratio);
				this.container.classList.toggle('vss-ratio', !!o.ratio);
			}
			this._applySize();
			this.resize();
		}

		/** Recomputes the layout (called automatically when the container is resized). */
		resize() {
			if (this.ready && this.options.effect === 'card') this._layoutCards(false);
		}

		update() {
			this.resize();
		}

		/** Removes listeners, timers and everything the slider added to the markup. */
		destroy() {
			if (!this.container || !this.container.__vss) return;
			this.ready = false;
			clearTimeout(this._autoTimer);
			clearTimeout(this._slideTimer);
			this._off.forEach((off) => off());
			this._off = [];
			if (this._io) this._io.disconnect();
			if (this._ro) this._ro.disconnect();

			const c = this.container;
			c.classList.remove('vss-ready', 'vss-slide', 'vss-fade', 'vss-card', 'vss-fullscreen', 'vss-ratio', 'vss-no-anim', 'vss-compact');
			['--vss-width', '--vss-height', '--vss-ratio', '--vss-speed', '--vss-card-width', '--vss-card-height', '--vss-nav-top']
				.forEach((name) => c.style.removeProperty(name));
			this.slides.forEach((slide) => {
				slide.classList.remove('is-active', 'is-leaving', 'is-hidden', 'vss-jump', 'has-overlay');
				slide.removeAttribute('aria-hidden');
				['--vss-x', '--vss-z', '--vss-r', 'z-index', 'transform', 'transition'].forEach((name) => slide.style.removeProperty(name));
				delete slide.__vssOffset;
				const text = slide.querySelector('.slide-text');
				if (text) text.classList.remove('show');
			});
			if (this.indicatorsContainer) {
				this.indicatorsContainer.textContent = '';
				this.indicatorsContainer.classList.remove('is-numeric');
			}
			this.indicators = [];
			if (this.slider) this.slider.style.removeProperty('perspective');
			delete c.__vss;
		}
	}

	Slider.version = '2.0.1';

	if (typeof module === 'object' && module.exports) module.exports = Slider;
	global.Slider = Slider;
	global.VerySimpleSlider = Slider;
})(typeof window !== 'undefined' ? window : this);
