# Very Simple Slider (VSS)

A lightweight, responsive and secure slider with smooth transitions and multiple modes.

It is responsive, it slides, and it does it well. No dependency, two files.



## Features
- Responsive design - Works on all device sizes
- Customizable - Width, height, ratio, transition speed, interval and more
- Two display modes - Fullscreen and responsive
- Three effects
    - `slide` - Classic rewind or infinite scrolling (no cloned slide in the DOM)
    - `fade` - Cross-fade between slides
    - `card` - Coverflow: centre card flat, neighbours turned in 3D, optional captions
- Simple navigation
    - Previous/next buttons and indicators
    - Keyboard: Arrow keys
    - Touchscreen: Swipe (vertical page scroll is left alone)
    - Indicator dots, automatically replaced by `3 / 15` when there are more than 12 slides
- Auto-play, paused while the slider is off-screen, in a hidden tab, or hovered (optional)
- Overlay
    - Text overlay
    - Event blocking overlay
- Accessible - ARIA labels, focusable controls, honours `prefers-reduced-motion`
- Security - Sanitizes slides to help prevent XSS
- Life cycle - `setSize()`, `resize()`, `destroy()`, `slider:change` event



## Installation

1. Include the CSS file in your `<head>`:
```html
<link rel="stylesheet" href="/verySimpleSlider.css">
```

2. Add the HTML structure:
```html
<!-- slider-container -->
<!-- data-mode: 'responsive' or 'fullscreen' — data-width / data-height: size -->
<div id="slider1" class="slider-container" data-mode="responsive" data-width="70%" data-height="500px">
    <!-- add or remove the auto-play / infinite-loop / hover-pause classes -->
    <div class="slider infinite-loop auto-play">
        <div class="slide">
            <!-- Event blocking overlay (optional) -->
            <div class="slide-overlay"></div>

            <!-- Text overlay (optional) -->
            <div class="slide-text"><h1>Welcome to Slide 1</h1></div>

            <!-- Slide image -->
            <img src="image1.jpg" alt="image1">
        </div>
        <div class="slide">
            <img src="image2.jpg" alt="image2">
        </div>
        <div class="slide">
            <img src="image3.jpg" alt="image3">
        </div>
    </div>
    <!-- Optional: navigation buttons -->
    <div class="slider-nav prev">&#10094;</div>
    <div class="slider-nav next">&#10095;</div>
    <!-- Optional: indicators -->
    <div class="slide-indicators"></div>
</div>
```

3. Include the JavaScript file:
```html
<script src="/verySimpleSlider.js"></script>
```

4. Initialize the slider:
```html
<script>new Slider('slider1');</script>
```

A working demo with several examples is available in `demo.html`.



## Configuration

The slider can be configured with HTML attributes, JavaScript, or both.
When both are given, the JavaScript option wins.

### JavaScript options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `mode` | string | `'responsive'` | `'responsive'` or `'fullscreen'` |
| `effect` | string | `'slide'` | `'slide'`, `'fade'` or `'card'` |
| `width` | string | `'100%'` | Width in responsive mode. Any CSS length, `clamp()`, `min()`, `max()`, `calc()` |
| `height` | string | `'450px'` | Height in responsive mode. Same values, plus `'auto'` (height of the tallest slide) |
| `ratio` | string | none | `'16:9'`: the height follows the width, whatever the unit of `width` |
| `infinite` | boolean | false | Loop for ever instead of rewinding |
| `autoPlay` | boolean | false | Automatic slide progression |
| `hoverPause` | boolean | false | Pause auto-play while the mouse is over the slider |
| `interval` | number | 5 | Time between slides, in seconds |
| `transitionSpeed` | number | 0.5 | Transition time, in seconds |
| `diaporama` | boolean | false | Slideshow: auto-play on, no navigation, no indicator, no keyboard/swipe |
| `startAt` | number | 0 | Index of the first slide shown |
| `keyboard` | boolean | true | Arrow keys |
| `swipe` | boolean | true | Touch swipe |
| `maxIndicators` | number | 12 | Above this number of slides, dots become `3 / 15` |
| `security` | string | `'default'` | `'strict'` removes all `href` and non-image `src` from slide content |
| `labels` | object | auto | ARIA labels: `{ region, prev, next, goTo, slide }` (English, or French when `<html lang="fr">`) |
| `onChange` | function | none | Called with `{ index, previousIndex, slide }` after each change |
| `transitionEffect` | string | none | Former name of `effect`: `'fade-in'` still works |

Options of the `card` effect:

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `cardWidth` | string | `'min(50%, 640px)'` | Width of a card |
| `height` | string | `'auto'` | Height of the pictures (they are cropped, never distorted) |
| `ratio` | string | none | Ratio of the pictures, instead of `height` |
| `cardRotate` | number | 70 | Angle of the neighbours, in degrees (0 = flat) |
| `cardDepth` | number | 0.1 | How far back the neighbours sit, as a fraction of the card width |
| `cardGap` | number | 0 | Space between the centre card and its neighbours, in px |
| `cardVisible` | number | 1 | Number of neighbours shown on each side (1 to 3) |

```javascript
const slider1 = new Slider('slider1', {
    mode: 'fullscreen',
    infinite: true,
    autoPlay: true,
    interval: 3,
    transitionSpeed: 1
});

const slider2 = new Slider('slider2', {
    width: '70%',
    ratio: '16:9',                // height follows the width
    effect: 'fade',
    autoPlay: true,
    hoverPause: true
});

const slider3 = new Slider('slideshow', {
    width: '70%',
    height: 'clamp(260px, 40vw, 600px)',
    diaporama: true,              // auto-play, no control
    interval: 2
});
```

### HTML configuration

| Attribute (on `.slider-container`) | Description |
|------------|-------------|
| `data-mode` | `responsive` or `fullscreen` |
| `data-width`, `data-height` | Size in responsive mode |
| `data-ratio` | e.g. `16:9` |
| `data-effect` | `slide`, `fade` or `card` |

| Class (on `.slider`) | Description |
|------------|-------------|
| `.infinite-loop` | Infinite loop |
| `.auto-play` | Auto-play |
| `.hover-pause` | Pause auto-play on hover |

```html
<div id="slider1" class="slider-container" data-width="600px" data-height="300px">
    <div class="slider infinite-loop auto-play hover-pause">
        <!-- Slides here -->
    </div>
</div>
```

Setting `data-mode="fullscreen"` or `data-effect="card"` in the HTML (even when the same
option is given in JavaScript) gives the slider its final size before the script runs,
which avoids a layout shift while the page loads.

**Fullscreen mode** is `100vw` × `100svh`, never wider than its parent.
The slider no longer touches the margins of `<body>`: reset them yourself if you want an
edge-to-edge slider (`body { margin: 0 }`).

**Rewind or infinite**: without `infinite`, "next" on the last slide goes back to the first one.



## Card effect


```html
<div id="cards" class="slider-container" data-effect="card">
    <div class="slider">
        <div class="slide">
            <img src="blue.jpg" alt="Blue powder">
            <p class="slide-caption">Blue</p>   <!-- optional -->
        </div>
        <div class="slide">
            <img src="yellow.jpg" alt="Yellow powder">
            <p class="slide-caption">Yellow</p>
        </div>
        <!-- at least 3 cards to loop -->
    </div>
    <div class="slider-nav prev">&#10094;</div>
    <div class="slider-nav next">&#10095;</div>
</div>

<script>
new Slider('cards', {
    effect: 'card',
    infinite: true,
    autoPlay: true,
    height: 'clamp(220px, 32vw, 350px)'   // height of the pictures
});
</script>
```

- A click on a side card brings it to the centre.
- A caption belongs to its card: it is turned with it, and straight only under the centre card.
  Because a turned card is seen almost edge-on, the caption is widened in the plane of the card
  so that it stays readable (`--vss-caption-stretch`, 1.6 by default, 1 = no correction).
  When the side cards are too narrow (phones) only the centre caption is shown.
- The geometry is proportional to the card width: same look on a phone and on a wide screen.
- The arrows are centred on the pictures, captions excluded.



## Overlay

### Text overlay
Add a `slide-text` div inside the `slide`:
```html
<div class="slide">
    <div class="slide-text">Your overlay text here</div>
    <img src="image.jpg" alt="Description">
</div>
```
The text of the current slide fades in. Pictures inside the text keep their own size
(`max-width: 350px` by default, see `.slide .slide-text img`).

### Event blocking overlay
Add a `slide-overlay` div inside the `slide`: a transparent layer above the picture.
```html
<div class="slide">
    <div class="slide-overlay"></div>
    <div class="slide-text">Your overlay text here</div>
    <img src="image1.jpg" alt="image1">
</div>
```



## Keyboard & touchscreen

- Left / Right arrow: previous / next slide (the slider must have the focus: click it or reach it with Tab)
- Enter / Space on an arrow button
- Swipe left: next slide — swipe right: previous slide



## JavaScript API

| Method | Description |
|---------|-------------|
| `nextSlide()` | Next slide |
| `prevSlide()` | Previous slide |
| `goToSlide(index, animate)` | Show slide `index` (0-based). `animate = false` jumps without transition |
| `startAutoPlay()` | Start (or resume) auto-play |
| `pauseAutoPlay()` | Stop auto-play until `startAutoPlay()` |
| `setSize({ width, height, ratio })` | Change the size after creation (e.g. from a media query listener) |
| `resize()` | Recompute the layout (automatic when the container is resized) |
| `destroy()` | Remove listeners, timers and everything the slider added |

| Property | Description |
|---------|-------------|
| `currentIndex` | Index of the current slide (0-based) |
| `totalSlides` | Number of slides |
| `ready` | `false` when the container or the slides were not found: every method is then a no-op |

```javascript
const slider = new Slider('slider1');

document.getElementById('slider1').addEventListener('slider:change', (e) => {
    console.log(e.detail.index, e.detail.previousIndex, e.detail.slide);
});
```

`new Slider()` also accepts the container element itself instead of its id.
Creating a slider on a container that already has one replaces it.



## Styling

Sizes and colours are CSS custom properties:

| Property | Set it on | Default |
|----------|-----------|---------|
| `--vss-nav-size` | `.slider-nav` | 50px (40px ≤ 768px, 35px ≤ 480px) |
| `--vss-nav-bg`, `--vss-nav-bg-hover`, `--vss-nav-color` | `.slider-nav` | translucent black, white |
| `--vss-dot-color`, `--vss-dot-active` | `.slider-container` | grey, light blue |
| `--vss-card-radius` | `.slider-container` | 8px |
| `--vss-caption-stretch` | `.slider-container` | 1.6 (widening of the captions of turned cards) |
| `--vss-card-pad` | `.slider-container` | 20px (space above and below the cards) |

```css
.slider-nav { --vss-nav-size: 46px; --vss-nav-bg-hover: #ff3d77; }
```

| Class | Description |
|------------|-------------|
| `.slider-container` | Main container |
| `.slider` | Slider wrapper |
| `.slide` | Individual slide |
| `.slide.is-active` | Current slide |
| `.slide-text` (`.show` on the current slide) | Text overlay |
| `.slide-overlay` | Event blocking overlay |
| `.slide-caption` | Caption under a card |
| `.slider-nav.prev`, `.slider-nav.next` | Navigation buttons |
| `.slide-indicators`, `.indicator`, `.indicator.active` | Indicators |
| `.vss-ready`, `.vss-slide`, `.vss-fade`, `.vss-card`, `.vss-fullscreen` | State classes set on the container |



## Security

At initialization the slider cleans the markup of every slide:

- removes `<script>`, `<iframe>`, `<object>`, `<embed>`, `<applet>`, `<link>`, `<meta>`, `<base>`
- removes every inline event handler (`onclick`, `onerror`, any `on*`)
- removes `action`, `formaction` and `data` attributes
- removes `javascript:`, `vbscript:` and `data:text/html` URLs from `href` and `src`

### Strict mode
By default regular links (`<a href>`) are kept. If the slides come from an untrusted or
external source:

```javascript
const slider = new Slider('slider1', { security: 'strict' });
```

Strict mode also removes every `href`, and every `src` except on `<img>`.

Note: this cleaning runs on markup that is already in the page. For fully untrusted HTML,
sanitize it **before** inserting it into the DOM as well.



## Upgrading from 1.x

Same markup, same class names, same options, same methods. What changed:

- Infinite mode no longer clones the first and last slides (no duplicated ids, pictures or text).
- Sizes are CSS custom properties on the container instead of inline styles on every picture:
  they can be overridden in CSS, and changed with `setSize()`.
- `ratio` works with any width; `height` accepts `auto`, `clamp()`, `min()`, `max()`, `calc()`.
- `fade` is a real cross-fade and can loop.
- A missing container no longer leaves a half-built object: `ready` is `false` and methods do nothing.
- `pauseAutoPlay()` really stops auto-play until `startAutoPlay()`; an explicit `infinite: false`,
  `autoPlay: false` or `hoverPause: false` wins over the HTML class.
- The slider no longer changes the margins of `<body>` in fullscreen mode.
- Indicator dots are `<button>` elements; above `maxIndicators` the counter reads `3 / 15`.
- Arrow size is `--vss-nav-size`; arrows are positioned without `transform`, so a hover
  `transform: scale()` cannot move them.



## About VSS
Why reinvent the wheel?

There are already countless sliders available. But sometimes you can't find what you need,
or find it but struggle with poor documentation.

That's why I created **Very Simple Slider**, to provide a clean, straightforward solution that just works.

I hope you find it helpful and enjoy using it!



## License
MIT
