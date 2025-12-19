document.addEventListener('DOMContentLoaded', () => {
  const actionBtn = document.getElementById('actionBtn');
  const themeToggle = document.getElementById('themeToggle');

  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      const now = new Date();
      alert('Button clicked at ' + now.toLocaleTimeString());
    });
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      document.documentElement.classList.toggle('theme-dark');
      const isDark = document.documentElement.classList.contains('theme-dark');
      themeToggle.textContent = isDark ? 'Switch to light' : 'Switch to dark';
    });
  }

  // clicking the site title reloads the page
  const siteTitle = document.getElementById('siteTitle');
  if (siteTitle) {
    siteTitle.addEventListener('click', () => {
      // use location.reload to refresh the page
      location.reload();
    });
  }

  // --- Leaflet map template ---
  // load map if Leaflet is available
  function initMap() {
    if (typeof L === 'undefined') return;

    // center roughly on Virginia
    const map = L.map('map').setView([37.5, -78.5], 7);

    // base OpenStreetMap layer
    const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // satellite imagery (Esri World Imagery)
    const satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    });

    // custom control: a simple button to toggle base layers
    const ToggleControl = L.Control.extend({
      options: { position: 'bottomleft' },
      onAdd: function () {
        const btn = L.DomUtil.create('button', 'map-toggle-btn');
        btn.textContent = 'Satellite';
        L.DomEvent.on(btn, 'click', (e) => {
          L.DomEvent.stopPropagation(e);
          if (map.hasLayer(satLayer)) {
            map.removeLayer(satLayer);
            osmLayer.addTo(map);
            btn.textContent = 'Satellite';
          } else {
            map.removeLayer(osmLayer);
            satLayer.addTo(map);
            btn.textContent = 'Map';
          }
        });
        return btn;
      }
    });
    map.addControl(new ToggleControl());

    // Search control (top-right) with suggestions
    const SearchControl = L.Control.extend({
      options: { position: 'topright' },
      onAdd: function () {
        const wrap = L.DomUtil.create('div');
        wrap.style.minWidth = '240px';
        const input = L.DomUtil.create('input', 'map-search-input', wrap);
        input.type = 'search';
        input.placeholder = 'Search places...';
        const list = L.DomUtil.create('ul', 'map-search-suggestions', wrap);
        list.style.display = 'none';

        // prevent map interactions while focusing input
        L.DomEvent.disableClickPropagation(wrap);

        let items = [];
        let active = -1;

        function renderSuggestions(matches) {
          list.innerHTML = '';
          if (!matches.length) {
            list.style.display = 'none';
            return;
          }
          matches.forEach((s, idx) => {
            const li = document.createElement('li');
            li.className = 'map-search-item';
            li.textContent = s.title;
            li.addEventListener('click', () => selectIndex(idx));
            list.appendChild(li);
          });
          items = Array.from(list.querySelectorAll('.map-search-item'));
          active = -1;
          list.style.display = 'block';
        }

        function selectIndex(i) {
          if (i < 0 || i >= items.length) return;
          const text = items[i].textContent;
          input.value = text;
          list.style.display = 'none';
          const found = spots.find(s => s.title === text);
          if (found) {
            map.setView(found.coords, 13);
            const m = markersMap[found.id];
            if (m) { m.openPopup(); openPanel(found); }
          }
        }

        input.addEventListener('input', (e) => {
          const q = input.value.trim().toLowerCase();
          if (!q) { renderSuggestions([]); return; }
          const matches = spots.filter(s => s.title.toLowerCase().includes(q));
          renderSuggestions(matches.slice(0,8));
        });

        input.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!items.length) return;
            active = Math.min(items.length - 1, active + 1);
            items.forEach(it => it.classList.remove('active'));
            items[active].classList.add('active');
            items[active].scrollIntoView({ block: 'nearest' });
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!items.length) return;
            active = Math.max(0, active - 1);
            items.forEach(it => it.classList.remove('active'));
            items[active].classList.add('active');
            items[active].scrollIntoView({ block: 'nearest' });
          } else if (e.key === 'Enter') {
            e.preventDefault();
            if (active >= 0) selectIndex(active);
            else {
              const q = input.value.trim().toLowerCase();
              if (!q) return;
              const found = spots.find(s => s.title.toLowerCase().includes(q));
              if (found) {
                map.setView(found.coords, 13);
                const m = markersMap[found.id];
                if (m) { m.openPopup(); openPanel(found); }
              }
            }
            list.style.display = 'none';
          } else if (e.key === 'Escape') {
            list.style.display = 'none';
          }
        });

        // close suggestions when clicking elsewhere
        document.addEventListener('click', (ev) => {
          if (!wrap.contains(ev.target)) list.style.display = 'none';
        });

        return wrap;
      }
    });
    map.addControl(new SearchControl());

    // spots data — start with Union Level. Replace filenames with actual images in the folders.
    const spots = [
      {
        id: 'union-level',
        title: 'Union Level',
        coords: [36.708, -78.2095],
        groups: [
          {
            title: 'Union Level Nowadays',
            // actual filenames in ./union_now/
            images: ['union_now/Union Level in the winter.png', 'union_now/Union Level.png']
          },
          {
            title: 'History of Union Level',
            // actual filenames in ./union_past/
            images: [
              'union_past/1940.png',
              'union_past/Resident of Union Level in the past 1.png',
              'union_past/Resident of Union Level in the past 2.png',
              'union_past/Resident of Union Level in the past 3.png',
              'union_past/Resident of Union Level in the past 4.png',
              'union_past/cp-jones-store.png'
            ]
          }
        ],
        description: 'Union Level was once a thriving tobacco and railroad town in Mecklenburg County. It grew in the 1800s, saw a boom when the Southern Railroad arrived, then declined after the Depression and the railroad ceased regular service.'
      },
      {
        id: 'elko-tract',
        title: 'The Elko Tract',
        // exact coordinates for Elko Tract Rd provided by user
        coords: [37.4987055, -77.243788],
        address: 'Elko Tract Rd, Virginia 23150',
        groups: [
          {
            title: 'Nowadays',
            images: [
              'Elko/An old sewer on the Elko Tract.jpg',
              'Elko/Decoy Airfield Marker.jpg',
              'Elko/Elko Tract.png'
            ]
          }
        ],
        description: 'The Elko Tract is a large, overgrown piece of land east of Richmond, Virginia, that appears today as abandoned streets, sidewalks, sewers, and a rusted water tower cutting through the woods. Locally known as the “Lost City,” it attracts ghost hunters, explorers, and unfortunately, illegal dumpers who leave trash behind.',
        timeline: [
          { when: 'Pre-1942', text: 'Rural land east of Richmond, Virginia, privately owned and lightly developed.' },
          { when: '1942', text: 'The federal government condemns the land during World War II. The U.S. Army builds a decoy airfield operated by the 936th Camouflage Battalion to mislead potential German attacks away from the real Richmond Army Air Base.' },
          { when: '1945 (Post-WWII)', text: 'The decoy airfield becomes obsolete; military use ends.' },
          { when: 'Late 1940s–1950s', text: 'Plans emerge to build state hospitals for African Americans on the tract. Roads, sidewalks, sewers, and utilities are partially constructed.' },
          { when: 'Mid-20th century', text: 'Due to segregation-era politics, local resistance, and shifting priorities, the hospital project is abandoned before buildings are completed.' },
          { when: 'Late 20th century', text: 'The unfinished infrastructure deteriorates and becomes overgrown, earning the nickname “The Lost City.” The area attracts explorers, ghost hunters, and illegal dumping.' },
          { when: '2000s–present', text: 'Henrico County begins limited redevelopment nearby (including a technology park), but much of the tract remains wooded and restricted. A historical marker acknowledges the WWII decoy airfield, while most physical traces continue to fade.' }
        ]
  ,
  source: 'https://www.abandonedcountry.com/2013/10/28/the-elko-tract-a-lost-city-thats-too-well-known/'
      }
      ,
      {
        id: 'rosewell-plantation',
        title: 'Rosewell Plantation',
  // updated coords provided by user
  coords: [37.3309334, -76.5789161],
        address: '',
        groups: [
          {
            title: 'Nowadays',
            images: [
              'Rosewell/Rosewell Plantation in the past.jpeg',
              'Rosewell/Rosewell Plantation now-1.jpeg',
              'Rosewell/Rosewell Plantation now-2.jpeg'
            ]
          }
        ],
  description: 'Rosewell Plantation was a grand 18th-century estate in Gloucester County, Virginia, built around 1725–1730 by Mann Page I. Once among the largest and most impressive mansions in colonial America, it symbolized the wealth and power of the Virginia planter elite and was sustained by enslaved labor. The plantation declined in the 19th century, and a 1916 fire left the mansion in ruins. Today, the remaining brick walls stand as a historic site, reflecting both colonial grandeur and the legacy of slavery.'
        ,
        timeline: [
          { when: '1639', text: 'George Menefie patents 3,000 acres that later become known as Rosewell plantation, encompassing three peninsulas of land: Timberneck, Shelly, and Rosewell.' },
          { when: '1721', text: 'Fire consumes the first house at Rosewell.' },
          { when: '1725', text: 'Mann Page I begins construction on the Rosewell Mansion.' },
          { when: '1730', text: 'Mann Page I dies, bequeathing life rights to the mansion and house tract to his widow Judith Carter Page.' },
          { when: '1737', text: 'Judith Carter Page receives a bequest from the estate of her father, Robert Carter, for house construction to continue.' },
          { when: '1737', text: 'Mann Page II inherits his parents\' estate and completes the Rosewell mansion.' },
          { when: '1765', text: 'Mann Page II and his family leave Rosewell for Mannfield. Their eldest son, John Page, moves into Rosewell with his wife, Frances Burwell Page.' },
          { when: '1771', text: 'John Page begins renovation and redecoration of Rosewell. He also becomes a member of the House of Burgesses.' },
          { when: '1808', text: 'John Page dies and his second wife, Margaret, inherits the 750 acre Rosewell house tract and numerous slaves. She resides in Williamsburg after his death.' },
          { when: '1837', text: 'Thomas B. Booth purchases Rosewell from John Page\'s executors. Thomas begins to dismantle some aspects of the house, selling the lead roof, the carved marble mantels, and the wainscoted mahogany wall panels.' },
          { when: '1847', text: 'Thomas B. Booth conveys Rosewell to John T. Catlett, his cousin.' },
          { when: '1850', text: 'John T. Catlett takes up residence at Rosewell and enhances the value of the buildings.' },
          { when: '1853', text: 'John T. Catlett sells Rosewell to Josiah L. Deans.' },
          { when: '1881', text: 'Josiah L. Deans dies. Frederick Deans and siblings agree to oversee the care of Rosewell for two years.' },
          { when: '1884', text: 'The Deans siblings subdivide the property and attempt to sell Rosewell.' },
          { when: '1904', text: 'Ellen Y. Taylor and her husband, Judge Fielding Taylor are in possession of the 247.17 acres of Rosewell, that portion which contains the mansion.' },
          { when: '1916', text: 'The mansion is gutted by fire.' }
        ]
  ,
  source: 'http://www.rosewell.org/history2.html'
      }
      ,
      {
        id: 'matildaville',
        title: 'Matildaville',
        // updated coords provided by user
        coords: [38.9973, -77.2628],
        address: '',
        groups: [
          {
            title: 'Nowadays',
            images: [
              'Matildavile/Ruins of Matildaville.png'
            ]
          }
        ],
  description: 'Matildaville was a small town that grew up around the Patowmack Canal at Great Falls, Virginia, serving as the headquarters and workers’ community for the canal project in the late 18th and early 19th centuries. Founded and named by Revolutionary War hero “Light Horse” Harry Lee for his wife Matilda, the town once included a superintendent’s house, mills, a foundry, an inn, and housing for workers. The canal company went bankrupt in 1828, and the canal and town were soon abandoned. Today, only a few fragile ruins of Matildaville remain within Great Falls Park, reflecting its connection to early American engineering and commerce.'
  ,
  source: 'https://www.nps.gov/grfa/learn/historyculture/matildaville.htm'
      }
      ,
      {
        id: 'dejarnette-sanitarium',
        title: 'DeJarnette Sanitarium',
        coords: [38.131497, -79.044353],
        address: '',
        groups: [
          {
            title: 'Nowadays',
            images: [
              'DeJar/Facade.png',
              'DeJar/Most windows are sealed off.png',
              'DeJar/The DeJarnette Sanitarium Perry Building.png',
              'DeJar/Hallway towards the balcony.png'
            ]
          }
        ],
  description: 'The DeJarnette Sanitarium is a long‑empty former mental hospital on a hill in Staunton that once served as a semi‑private facility for middle‑income patients and became linked with the eugenics movement due to its founder, Dr. Joseph DeJarnette, who was a vocal advocate of forced sterilization of people he deemed “unfit.” After decades of operation and a later role as a state children’s psychiatric center, the original building was closed in 1996 when services moved to a new facility. Today the deteriorating brick complex remains abandoned, its sealed windows and crumbling walls a stark reminder of both local history and controversial practices in early‑to‑mid‑20th‑century mental health care.',
  timeline: [
    { when: '1932', text: 'DeJarnette Sanitarium opens in Staunton, Virginia, founded by psychiatrist Dr. Joseph DeJarnette as a private mental‑health facility for middle‑income patients.' },
    { when: '1930s–1940s', text: 'The sanitarium operates alongside DeJarnette’s controversial advocacy for eugenics and forced sterilization of people deemed “unfit.”' },
    { when: '1975', text: 'The state of Virginia takes control of the facility, converting it into a children’s psychiatric hospital named the DeJarnette Center for Human Development.' },
    { when: '1996', text: 'The center is relocated to a new facility near Western State Hospital; the original sanitarium buildings are closed and abandoned.' },
    { when: '2001', text: 'The relocated facility is renamed the Commonwealth Center for Children and Adolescents to distance it from DeJarnette’s eugenics legacy.' }
  ],
  source: 'https://www.atlasobscura.com/places/abandoned-dejarnette-sanitarium',
      }
    ];

    // Attach detailed timeline to the Union Level spot
    spots.forEach(s => {
      if (s.id === 'union-level') {
        s.timeline = [
          { when: 'Before 1765', text: 'The area that would become Union Level was part of rapidly expanding European settlement in what was then Lunenburg County.' },
          { when: '1765', text: 'Mecklenburg County is formed from part of Lunenburg by the Virginia General Assembly as settlement increased.' },
          { when: 'Early 1800s', text: 'A horse and carriage line came through the area, increasing travel and prompting the first cluster of services and stores to appear.' },
          { when: '1836', text: 'Union Level officially established with James Bridgeforth as its first postmaster — marking its recognition as a community.' },
          { when: 'Post-Civil War (after 1865)', text: 'The agricultural economy shifted. Larger investors began buying farmland for tobacco warehouses, prompting many farmers to relocate to nearby South Hill, VA.' },
          { when: 'Early 1900s / Turn of the Century', text: 'The Southern Railroad (later part of the Atlantic & Danville system) reached Union Level, giving the town a major commercial boost. By about 1920, Union Level had become a thriving small town with 20+ businesses.' },
          { when: '1930s (The Great Depression)', text: 'The economic downturn caused major closures — beginning with the bank and general store. Many other businesses soon followed, dramatically shrinking the town’s economy and population.' },
          { when: 'Mid-1900s to 1970s', text: 'A few businesses managed to linger into the 1970s, but the community was far smaller and quieter than its earlier heyday.' },
          { when: 'Mid-1980s', text: 'The railroad stopped running through Union Level, removing a key lifeline for commerce and travel.' },
          { when: '1990', text: 'The post office closed, with mail service rerouted through South Hill — often considered the final institutional closure marking Union Level’s transition toward ghost town status.' },
          { when: 'Today', text: 'Union Level remains a ghost town attraction: rows of abandoned buildings still stand along the old road, drawing visitors interested in historic and forgotten places.' }
        ];
        }
    });

    // panel DOM references (needed by openPanel)
    const infoPanel = document.getElementById('infoPanel');
    const infoTitle = infoPanel ? infoPanel.querySelector('.info-title') : null;
    const infoMeta = infoPanel ? infoPanel.querySelector('.info-meta') : null;
    const infoGallery = infoPanel ? infoPanel.querySelector('.info-gallery') : null;
    const infoDescription = infoPanel ? infoPanel.querySelector('.info-description') : null;
    const closePanel = document.getElementById('closePanel');

    function openPanel(spot) {
      infoTitle.textContent = spot.title;
      if (spot.address) {
        infoMeta.innerHTML = `${spot.address} — ${spot.coords[0].toFixed(4)}, ${spot.coords[1].toFixed(4)}`;
        if (spot.mapsUrl) {
          infoMeta.innerHTML += ` <a class="meta-map-link" href="${spot.mapsUrl}" target="_blank" rel="noopener noreferrer">(Open in Google Maps)</a>`;
        }
      } else {
        infoMeta.textContent = `${spot.coords[0].toFixed(4)}, ${spot.coords[1].toFixed(4)}`;
      }
      infoDescription.innerHTML = `<p>${spot.description}</p>`;
      // If a spot has a source but no timeline (like Matildaville), show a simple Source line below the description
      if (spot.source && !(spot.timeline && spot.timeline.length)) {
        let linkText = spot.source;
        if (spot.id === 'matildaville') linkText = 'National Park Service';
        if (spot.id === 'dejarnette-sanitarium') linkText = 'Atlas Obscura';
        infoDescription.innerHTML += `<div class="info-source" style="margin-top:.5rem;font-size:.9rem;">Source: <a href="${spot.source}" target="_blank" rel="noopener noreferrer">${linkText}</a></div>`;
      }
  // do not populate images in the side panel; gallery is shown in the map popup
  infoGallery.innerHTML = '';
      // render timeline if present
      const timelineEl = infoPanel.querySelector('.info-timeline');
      if (spot.timeline && spot.timeline.length) {
        let tHtml = '<div class="timeline-card card"><h4>Historical timeline</h4><ol class="timeline-list">';
        spot.timeline.forEach(item => {
          tHtml += `<li><strong class="timeline-when">${item.when}</strong><div class="timeline-text">${item.text}</div></li>`;
        });
  const sourceUrl = spot.source || 'https://theforgottensouth.com/union-level-virginia-ghost-town-history/';
  let sourceText = spot.source ? 'Abandoned Country — The Elko Tract' : 'The Forgotten South — Union Level — Ghost Town History';
  if (spot.id === 'rosewell-plantation') sourceText = 'Roswell Organization';
  tHtml += `</ol><div class="timeline-source" style="margin-top:.5rem;font-size:.85rem;color:rgba(255,255,255,0.8)">Source: <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">${sourceText}</a></div></div>`;
        timelineEl.innerHTML = tHtml;
      } else {
        timelineEl.innerHTML = '';
      }
      infoPanel.setAttribute('aria-hidden', 'false');
    }

    // create markers
    const markersMap = {};
    spots.forEach(spot => {
      const marker = L.marker(spot.coords).addTo(map).bindTooltip(spot.title);
      markersMap[spot.id] = marker;

      // popup with gallery preview - clicking marker also opens the side panel
      const popupContent = document.createElement('div');
      const popupTitle = document.createElement('strong');
      popupTitle.textContent = spot.title;
      popupContent.appendChild(popupTitle);

      // build popup HTML string (more robust especially in Leaflet popups)
      let html = `<div class="popup-root"><strong>${spot.title}</strong>`;
      (spot.groups || []).forEach(group => {
        html += `<div class="popup-group-title">${group.title}</div>`;
        html += `<div class="popup-grid">`;
        (group.images || []).slice(0,4).forEach(src => {
          const url = src; // use raw filename; avoid percent-double-encoding
          // derive a caption from the filename (basename)
          const parts = src.split('/');
          let basename = parts[parts.length - 1];
          // remove common extensions for caption display
          basename = basename.replace(/\.(png|jpg|jpeg|gif)$/i, '');
          html += `<figure class="popup-figure"><a class="popup-thumb-link" href="${url}" target="_blank" rel="noopener noreferrer"><img class=\"popup-thumb\" src=\"${url}\"/></a><figcaption class=\"popup-caption\">${basename}</figcaption></figure>`;
        });
        html += `</div>`;
      });
      // if spot has a mapsUrl, include a quick link in the popup
      if (spot.mapsUrl) {
        html += `<div style="margin-top:6px;"><a href=\"${spot.mapsUrl}\" target=\"_blank\" rel=\"noopener noreferrer\">Open in Google Maps</a></div>`;
      }
      html += `</div>`;

  // helpful debug: show final HTML bound to the popup in console
  console.debug('Binding popup HTML for', spot.id, html);
  marker.bindPopup(html, { maxWidth: 460 });

      marker.on('click', () => {
        // open popup and populate side panel
        marker.openPopup();
        openPanel(spot);
      });
    });
  }

  // try to initialize map; if Leaflet script not loaded yet, wait a moment
  if (typeof L === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = initMap;
    document.body.appendChild(script);
  } else {
    initMap();
  }

  // --- Lightbox implementation ---
  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightboxImage');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const btnClose = document.querySelector('.lightbox-close');
  const btnNext = document.querySelector('.lightbox-next');
  const btnPrev = document.querySelector('.lightbox-prev');

  let lbImages = [];
  let lbIndex = 0;

  function renderLightbox() {
  const src = lbImages[lbIndex];
  // ensure src is encoded for the image element
  lightboxImage.src = encodeURI(src || '');
  // caption is the basename of the file
  const parts = (src || '').split('/');
  let basename = parts[parts.length - 1] || '';
  basename = basename.replace(/\.(png|jpg|jpeg|gif)$/i, '');
  lightboxCaption.textContent = `${basename} — ${lbIndex + 1} / ${lbImages.length}`;
  }

  function openLightbox(images, index) {
  // images are already encoded when anchors are created; avoid double-encoding
  lbImages = Array.isArray(images) ? images.slice() : [];
  lbIndex = Math.max(0, Math.min(index || 0, lbImages.length - 1));
  console.debug('openLightbox', { images: lbImages, index: lbIndex });
    renderLightbox();
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    lightbox.setAttribute('aria-hidden', 'true');
    lightboxImage.src = '';
  }

  function nextLightbox() {
    if (!lbImages.length) return;
    lbIndex = (lbIndex + 1) % lbImages.length;
    renderLightbox();
  }

  function prevLightbox() {
    if (!lbImages.length) return;
    lbIndex = (lbIndex - 1 + lbImages.length) % lbImages.length;
    renderLightbox();
  }

  btnClose.addEventListener('click', closeLightbox);
  btnNext.addEventListener('click', nextLightbox);
  btnPrev.addEventListener('click', prevLightbox);

  // close when clicking outside image
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (lightbox.getAttribute('aria-hidden') === 'true') return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') nextLightbox();
    if (e.key === 'ArrowLeft') prevLightbox();
  });

  // helper: attach lightbox to popup-generated anchor elements when a popup opens
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('.popup-thumb-link');
    if (!a) return;
    e.preventDefault();
    // find all thumbnails in the same popup grid (gather images from groups nearby)
    const popupRoot = a.closest('.leaflet-popup-content');
    if (!popupRoot) return;
    const anchors = Array.from(popupRoot.querySelectorAll('.popup-thumb-link'));
    const images = anchors.map(x => x.getAttribute('href'));
    const idx = anchors.indexOf(a);
    openLightbox(images, idx);
  });
});
