# Harris Lin — Personal Academic Website

Academic portfolio for Zihan Harris Lin, an undergraduate robotics researcher at Purdue University interested in robot learning and autonomous systems.

The site uses plain HTML, CSS, and JavaScript with no build step. Its academic layout, light and dark themes, and interactive background are adapted from [Guanlin Derek Huang's website](https://github.com/GuanlinDerekHuang/GuanlinDerekHuang.github.io).

## Edit content

- `index.html`: biography, research themes, project summaries, experience, education, skills, publications, and CV availability.
- `projects/`: six dedicated project and investigation pages. Keep project summaries and status labels consistent with the homepage.
- `assets/site.css` and `assets/styles.css`: homepage and project-page layouts, respectively.
- `assets/theme.css` and `assets/site.js`: shared palettes, theme controls, and background animation. The site's theme follows the system setting until the visitor chooses a theme. The background respects reduced-motion preferences.

Use confirmed information only. The two hardware/perception projects have descriptive status labels because completion dates were not supplied. Memory-augmented RL and bimanual manipulation are ongoing; domain randomization and efficient perception are exploratory. Do not turn research goals into reported results.

## Personal assets and links

The homepage displays Harris's portrait from `assets/1757467432481.jfif`. The inherited `assets/photo.jpg`, `assets/cv.pdf`, and `assets/smartdata.jpg` are not linked or presented as Harris's materials.

Once verified materials are available:

- Replace `assets/cv.pdf` with Harris's actual academic CV, then add its download link to the CV section.
- Add confirmed email, GitHub, and academic-profile links to the profile.
- Add project media, repository links, and measured results to their relevant pages.
- Add publication entries only after verifying their bibliographic details and status. The supplied measurement manuscript is described on its project page without claiming publication.

## Project and leadership media

Each homepage project has a `media-slot` element, and the two BoilerBots leadership roles share one logo. Put media files in `assets/` and use one of these inside a slot. Replace the example filenames and descriptions with your own.

```html
<img src="assets/project-photo.jpg" alt="Describe what is visible in the photo" loading="lazy" decoding="async">

<video src="assets/project-demo.mp4" aria-label="Describe the demonstration" controls playsinline preload="none"></video>
```

For a hosted video, wrap its thumbnail image in a link to the video. Give the thumbnail descriptive alt text so the link has a clear label.

## Personal gallery

Put photos and video clips in `assets/personal/`. In the Personal section of `index.html`, add one figure inside `personal-gallery` for each item. Replace the example filenames, alt text, and captions with your own.

```html
<figure class="personal-card">
  <img src="assets/personal/my-photo.jpg" alt="Describe what is visible in the photo" loading="lazy" decoding="async">
  <figcaption>A short caption for the photo.</figcaption>
</figure>

<figure class="personal-card">
  <video controls playsinline preload="metadata" aria-labelledby="personal-clip-caption">
    <source src="assets/personal/my-clip.mp4" type="video/mp4">
    <a href="assets/personal/my-clip.mp4">Open the video</a>
  </video>
  <figcaption id="personal-clip-caption">A short caption for the video.</figcaption>
</figure>
```

Give each video caption its own ID. For clips with speech, add a caption track using a WebVTT file.

### Soccer videos

To add a clip, copy a `video-carousel-slide` figure inside `soccer-videos` in `index.html`. Update the YouTube video ID in both URLs, and give the iframe a title and the caption a short description. The carousel controls appear automatically once it contains two or more clips.

## Local preview

From the repository directory, run:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/#personal` to test the YouTube player. Opening `index.html` directly from disk shows the YouTube link because the player requires a web referrer. No dependencies or build command are required.

## Hosting

The files are compatible with GitHub Pages. Keep the homepage, `projects/`, and `assets/` together when deploying so that their relative links resolve. `.nojekyll` is retained for static hosting.
