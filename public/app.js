const form = document.getElementById("birthForm");
const formMessage = document.getElementById("formMessage");
const submitButton = document.getElementById("submitButton");
const resultArea = document.getElementById("resultArea");
const resultContent = document.getElementById("resultContent");
const compatibilityForm = document.getElementById("compatibilityForm");
const compatibilityMessage = document.getElementById("compatibilityMessage");
const compatibilityButton = document.getElementById("compatibilityButton");
const compatibilityResult = document.getElementById("compatibilityResult");

const monthNames = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
];

const aspectColors = {
  conjunction: "#ffd77a",
  trine: "#77e6cb",
  sextile: "#77c7ff",
  square: "#ff7198",
  opposition: "#ff926f",
  quincunx: "#c99bff"
};

let provinces = [];

init();

async function init() {
  populateAllDateFields();
  setupAllTimeMasks();
  setupProvinceListeners();
  await loadProvinces();
}

function populateAllDateFields() {
  document.querySelectorAll(".js-day").forEach((select) => {
    for (let day = 1; day <= 31; day += 1) {
      select.insertAdjacentHTML("beforeend", `<option value="${day}">${day}</option>`);
    }
  });

  document.querySelectorAll(".js-month").forEach((select) => {
    monthNames.forEach((month, index) => {
      select.insertAdjacentHTML("beforeend", `<option value="${index + 1}">${month}</option>`);
    });
  });

  const currentYear = new Date().getFullYear();
  document.querySelectorAll(".js-year").forEach((select) => {
    for (let year = currentYear; year >= 1900; year -= 1) {
      select.insertAdjacentHTML("beforeend", `<option value="${year}">${year}</option>`);
    }
  });
}

function setupAllTimeMasks() {
  document.querySelectorAll(".js-time").forEach((input) => {
    input.addEventListener("input", () => {
      const digits = input.value.replace(/\D/g, "").slice(0, 4);
      input.value = digits.length > 2
        ? `${digits.slice(0, 2)}.${digits.slice(2)}`
        : digits;
    });

    input.addEventListener("blur", () => {
      const match = input.value.match(/^(\d{1,2})[.:](\d{2})$/);
      if (match) input.value = `${match[1].padStart(2, "0")}.${match[2]}`;
    });
  });
}

async function loadProvinces() {
  try {
    const response = await fetch("/api/locations/provinces");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "İller yüklenemedi.");

    provinces = data.provinces;
    document.querySelectorAll(".js-province").forEach((select) => {
      select.innerHTML = "<option value=\"\">İl seçiniz</option>";
      provinces.forEach((province) => {
        select.insertAdjacentHTML(
          "beforeend",
          `<option value="${escapeHtml(province.code)}">${escapeHtml(province.name)}</option>`
        );
      });
    });
  } catch (error) {
    showMessage(formMessage, "İl listesi yüklenemedi. Sunucunun çalıştığından emin ol.");
    showMessage(compatibilityMessage, "İl listesi yüklenemedi. Sunucunun çalıştığından emin ol.");
  }
}

function setupProvinceListeners() {
  document.querySelectorAll(".js-province[data-district-target]").forEach((provinceSelect) => {
    provinceSelect.addEventListener("change", async () => {
      const districtSelect = document.getElementById(provinceSelect.dataset.districtTarget);
      await loadDistricts(provinceSelect.value, districtSelect);
    });
  });
}

async function loadDistricts(provinceCode, districtSelect) {
  districtSelect.innerHTML = "<option value=\"\">İlçe yükleniyor...</option>";
  districtSelect.disabled = true;

  if (!provinceCode) {
    districtSelect.innerHTML = "<option value=\"\">Önce il seçiniz</option>";
    return;
  }

  try {
    const response = await fetch(`/api/locations/provinces/${encodeURIComponent(provinceCode)}/districts`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "İlçeler yüklenemedi.");

    districtSelect.innerHTML = "<option value=\"\">İlçe seçiniz</option>";
    data.districts.forEach((district) => {
      districtSelect.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(district)}">${escapeHtml(district)}</option>`);
    });
    districtSelect.disabled = false;
  } catch (error) {
    districtSelect.innerHTML = "<option value=\"\">İlçeler yüklenemedi</option>";
    showMessage(formMessage, error.message);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage(formMessage);

  const payload = {
    name: document.getElementById("name").value.trim(),
    motherName: document.getElementById("motherName").value.trim(),
    gender: document.getElementById("gender").value,
    birthDate: {
      day: document.getElementById("birthDay").value,
      month: document.getElementById("birthMonth").value,
      year: document.getElementById("birthYear").value
    },
    birthTime: document.getElementById("birthTime").value.trim(),
    provinceCode: document.getElementById("province").value,
    district: document.getElementById("district").value
  };

  const validationError = validatePersonPayload(payload, true, true);
  if (validationError) {
    showMessage(formMessage, validationError);
    return;
  }

  setButtonLoading(submitButton, true, "Gökyüzü hesaplanıyor...", "Doğum Haritamı Oluştur");

  try {
    const response = await fetch("/api/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Hesaplama tamamlanamadı.");
    renderResults(data);
  } catch (error) {
    showMessage(formMessage, error.message);
  } finally {
    setButtonLoading(submitButton, false, "Gökyüzü hesaplanıyor...", "Doğum Haritamı Oluştur");
  }
});

compatibilityForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage(compatibilityMessage);

  const personA = getCompatibilityPerson("A");
  const personB = getCompatibilityPerson("B");
  const errorA = validatePersonPayload(personA, false, false);
  const errorB = validatePersonPayload(personB, false, false);

  if (errorA || errorB) {
    showMessage(compatibilityMessage, errorA ? `Kişi A: ${errorA}` : `Kişi B: ${errorB}`);
    return;
  }

  setButtonLoading(compatibilityButton, true, "İki harita karşılaştırılıyor...", "İlişki Uyumunu Hesapla");

  try {
    const response = await fetch("/api/compatibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personA, personB })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "İlişki uyumu hesaplanamadı.");
    renderCompatibility(data);
  } catch (error) {
    showMessage(compatibilityMessage, error.message);
  } finally {
    setButtonLoading(compatibilityButton, false, "İki harita karşılaştırılıyor...", "İlişki Uyumunu Hesapla");
  }
});

function getCompatibilityPerson(prefix) {
  return {
    name: document.getElementById(`compat${prefix}Name`).value.trim(),
    birthDate: {
      day: document.getElementById(`compat${prefix}Day`).value,
      month: document.getElementById(`compat${prefix}Month`).value,
      year: document.getElementById(`compat${prefix}Year`).value
    },
    birthTime: document.getElementById(`compat${prefix}Time`).value.trim(),
    provinceCode: document.getElementById(`compat${prefix}Province`).value
  };
}

function validatePersonPayload(payload, requireGender, requireDistrict = true) {
  if (!payload.name) return "Ad soyad alanını doldur.";
  if (requireGender && !payload.gender) return "Cinsiyet seçimini yap.";
  if (!payload.birthDate.day || !payload.birthDate.month || !payload.birthDate.year) return "Doğum günü, ayı ve yılını seç.";
  if (!/^\d{1,2}[.:]\d{2}$/.test(payload.birthTime)) return "Doğum saatini saat ve dakika olarak gir.";
  if (!payload.provinceCode) return "Doğum ilini seç.";
  if (requireDistrict && !payload.district) return "Doğum ilçesini seç.";
  return null;
}

function setButtonLoading(button, isLoading, loadingText, idleText) {
  button.disabled = isLoading;
  button.classList.toggle("is-loading", isLoading);
  button.querySelector(".button-label").textContent = isLoading ? loadingText : idleText;
}

function showMessage(element, message) {
  element.textContent = message;
  element.classList.remove("hidden");
}

function hideMessage(element) {
  element.classList.add("hidden");
  element.textContent = "";
}

function renderResults(data) {
  const { sun, moon, rising } = data.bigThree;
  const daily = data.dailyHoroscope;

  resultContent.innerHTML = `
    <div class="result-intro glass-card">
      <div>
        <p class="eyebrow"><span>✦</span> Kişisel astro profil</p>
        <h2>${escapeHtml(data.name)}, gökyüzü imzan hazır.</h2>
        <p>${escapeHtml(data.birth.date)} • ${escapeHtml(data.birth.time)} • ${escapeHtml(data.birth.district)}, ${escapeHtml(data.birth.province)}</p>
      </div>
      <div class="location-pill">
        <span>⌖</span>
        <div><small>Hesaplanan konum</small><strong>${data.birth.latitude}, ${data.birth.longitude}</strong></div>
      </div>
    </div>

    ${data.cuspNote ? `<div class="cusp-note"><span>✦</span><p>${escapeHtml(data.cuspNote)}</p></div>` : ""}

    <div class="big-three-grid refined-big-three">
      ${createBigThreeCard("Güneş Burcun", sun, "Temel kimliğin ve yaşam enerjin", "Kimliğini nasıl kurduğunu ve hedeflerini nasıl sahiplendiğini anlatır.")}
      ${createBigThreeCard("Ay Burcun", moon, "İç dünyan ve duygusal ihtiyaçların", "Stres altında verdiğin otomatik tepkileri ve huzur bulma biçimini anlatır.")}
      ${createBigThreeCard("Yükselen Burcun", rising, "Dışarı verdiğin ilk izlenim", "Yeni ortamlara nasıl girdiğini ve insanların seni ilk bakışta nasıl algıladığını anlatır.")}
    </div>

    <div class="analysis-grid">
      <article class="glass-card dominance-card">
        <div class="card-heading-row">
          <div><p class="mini-label">BASKIN ENERJİN</p><h3>${escapeHtml(data.dominance.element)} elementi</h3></div>
          <span class="dominant-symbol">${escapeHtml(data.dominance.signSymbol)}</span>
        </div>
        <p>${escapeHtml(data.dominance.comment)}</p>
        <div class="element-bars">
          ${Object.entries(data.dominance.elementScores).map(([element, score]) => `
            <div class="element-row"><span>${escapeHtml(element)}</span><div><i style="width:${Math.min(score * 6, 100)}%"></i></div><b>${score}</b></div>
          `).join("")}
        </div>
        <div class="dominant-sign-note">Haritada en belirgin burç vurgusu: <strong>${escapeHtml(data.dominance.sign)}</strong></div>
      </article>

      <article class="glass-card daily-card">
        <div class="daily-header">
          <div><p class="mini-label">${escapeHtml(daily.date)}</p><h3>${escapeHtml(daily.title)}</h3></div>
          <span>${escapeHtml(sun.signSymbol)}</span>
        </div>
        <p class="daily-general">${escapeHtml(daily.general)}</p>
        <div class="daily-grid">
          ${dailyItem("♡", "Aşk", daily.love)}
          ${dailyItem("⌁", "Kariyer", daily.career)}
          ${dailyItem("◈", "Para", daily.money)}
        </div>
        <div class="luck-row">
          <span>Enerji <strong>%${daily.energy}</strong></span>
          <span>Şanslı renk <strong>${escapeHtml(daily.luckyColor)}</strong></span>
          <span>Şanslı sayı <strong>${daily.luckyNumber}</strong></span>
        </div>
      </article>
    </div>

    <div class="profile-details-grid enhanced-details-grid">
      ${createCareerCard(data.careerDetails)}
      ${createColorsStonesCard(sun.profile)}
      ${createCompatibilityCard(sun.profile)}
      ${createStrengthCard(sun.profile)}
    </div>

    <div class="mystic-grid">
      ${createNumerologyCard(data.numerology)}
      ${createYildiznameCard(data.yildizname)}
    </div>

    <section class="chart-panel glass-card">
      <div class="panel-heading chart-heading-extended">
        <div>
          <p class="mini-label">DOĞUM HARİTASI</p>
          <h3>Gezegenler, evler ve açılar</h3>
          <p>Sol tarafta gökyüzü çemberi, sağ tarafta ise her gezegenin burç ve ev yerleşiminin ne anlama geldiği bulunur.</p>
        </div>
        <div class="chart-legend">
          <span><i class="legend-dot harmonious"></i> Uyumlu açı</span>
          <span><i class="legend-dot dynamic"></i> Dinamik açı</span>
        </div>
      </div>
      <div class="chart-layout explanatory-chart-layout">
        <div class="chart-svg-wrap" id="chartSvgWrap"></div>
        <div class="planet-table-wrap">
          <div class="planet-guide-head"><strong>Yerleşim rehberi</strong><small>Gezegen = konu • Burç = ifade biçimi • Ev = yaşam alanı · Ayrıntı için kartın üzerine gel</small></div>
          <div class="planet-table" id="planetTable"></div>
        </div>
      </div>
    </section>

    <div class="lower-results-grid">
      <section class="glass-card">
        <div class="panel-heading compact"><div><p class="mini-label">EVLER</p><h3>12 yaşam alanı</h3></div></div>
        <div class="house-grid explanatory-house-grid">
          ${data.chart.houses.map((house) => `
            <div class="house-item explanatory-house-item">
              <span>${house.id}. Ev</span>
              <strong>${escapeHtml(house.signSymbol)} ${escapeHtml(house.sign)}</strong>
              <small>${escapeHtml(house.degree)}</small>
              <p>${escapeHtml(house.meaning)}</p>
            </div>
          `).join("")}
        </div>
      </section>

      <section class="glass-card">
        <div class="panel-heading compact"><div><p class="mini-label">AÇILAR</p><h3>En güçlü gezegen bağlantıları</h3></div></div>
        <div class="aspect-list explanatory-aspect-list">
          ${data.chart.aspects.length ? data.chart.aspects.map((aspect) => `
            <div class="aspect-item explanatory-aspect-item">
              <span class="aspect-line" style="background:${aspectColors[aspect.type] || "#b98cff"}"></span>
              <div><strong>${escapeHtml(aspect.point1)} – ${escapeHtml(aspect.point2)}</strong><small>${escapeHtml(aspect.typeName)} • ${aspect.orb}° orb</small><p>${escapeHtml(aspect.meaning)}</p></div>
            </div>
          `).join("") : "<p class=\"empty-text\">Seçilen orb aralığında güçlü ana açı bulunamadı.</p>"}
        </div>
      </section>
    </div>

    <section class="role-section glass-card">
      <div class="panel-heading compact"><div><p class="mini-label">ASTROLOJİK GÖSTERGELER</p><h3>Her gösterge hangi soruya cevap verir?</h3></div></div>
      <div class="role-grid detailed-role-grid">
        ${data.roleExplanations.map((role) => `
          <article><span>${escapeHtml(role.symbol)}</span><div><h4>${escapeHtml(role.title)}</h4><p>${escapeHtml(role.text)}</p><small>${escapeHtml(role.question)}</small></div></article>
        `).join("")}
      </div>
    </section>

    <p class="result-source-note">Konum kaynağı: ${escapeHtml(data.birth.coordinateSource)}. Astroloji, numeroloji ve yıldızname yorumları eğlence ve kişisel farkındalık amaçlıdır.</p>
  `;

  renderChart(data.chart);
  renderPlanetTable(data.chart.planets, data.midheaven);
  resultArea.classList.remove("hidden");
  resultArea.scrollIntoView({ behavior: "smooth", block: "start" });
}

function createBigThreeCard(title, placement, subtitle, detail) {
  const technicalNote = placement.differsFromChart
    ? `<div class="technical-placement-note"><span>Teknik harita konumu</span><strong>${escapeHtml(placement.chartSignSymbol)} ${escapeHtml(placement.chartSign)} ${escapeHtml(placement.chartDegree)}</strong></div>`
    : "";

  return `
    <article class="big-three-card glass-card">
      <div class="big-three-top"><span class="big-three-symbol">${escapeHtml(placement.signSymbol)}</span><span class="degree-badge">${escapeHtml(placement.displayDegree || placement.degree)}</span></div>
      <p class="mini-label">${escapeHtml(title)}</p>
      <h3>${escapeHtml(placement.sign)}</h3>
      <p class="placement-subtitle">${escapeHtml(subtitle)}</p>
      <p>${escapeHtml(placement.profile.summary)}</p>
      <p class="placement-detail">${escapeHtml(detail)}</p>
      <div class="keyword-row">${placement.profile.keywords.map((keyword) => `<span>${escapeHtml(keyword)}</span>`).join("")}</div>
      <div class="sign-meta"><span>${escapeHtml(placement.profile.element)}</span><span>${escapeHtml(placement.profile.quality)}</span><span>${escapeHtml(placement.profile.ruler)}</span></div>
      ${technicalNote}
    </article>
  `;
}

function dailyItem(icon, title, text) {
  return `<div class="daily-item"><span>${icon}</span><div><strong>${title}</strong><p>${escapeHtml(text)}</p></div></div>`;
}

function createCareerCard(careerDetails) {
  return `
    <article class="glass-card detail-card career-detail-card">
      <span class="detail-icon">⌘</span>
      <h3>Uygun Meslek Alanları</h3>
      <p class="detail-intro">Burç özelliklerinin doğal olarak destekleyebileceği alanlar ve somut rol örnekleri:</p>
      <div class="career-list">
        ${careerDetails.map((career) => `
          <details class="career-item">
            <summary><strong>${escapeHtml(career.field)}</strong><span>+</span></summary>
            <p>${escapeHtml(career.reason)}</p>
            <div class="chip-list">${career.examples.map((example) => `<span>${escapeHtml(example)}</span>`).join("")}</div>
          </details>
        `).join("")}
      </div>
    </article>
  `;
}

function createColorsStonesCard(profile) {
  return `
    <article class="glass-card detail-card color-stone-card">
      <span class="detail-icon">◇</span>
      <h3>Renkler ve Doğal Taşlar</h3>
      <p class="detail-label">Renkler</p>
      <div class="chip-list color-chips">${profile.colors.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
      <p class="detail-label">Doğal taşlar</p>
      <div class="chip-list stone-chips">${profile.stones.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
      <p class="tiny-note">Bu eşleştirmeler geleneksel astrolojik sembolizme dayanır.</p>
    </article>
  `;
}

function createCompatibilityCard(profile) {
  return `
    <article class="glass-card detail-card compatibility-card">
      <span class="detail-icon">♡</span>
      <h3>Burçlarla İlişki Akışı</h3>
      <p class="detail-label">Daha akıcı enerji</p>
      <div class="chip-list positive">${profile.compatible.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
      <p class="detail-label">Daha fazla emek isteyebilir</p>
      <div class="chip-list challenging">${profile.challenging.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
      <p class="detail-label">Karşıt burç</p>
      <div class="opposite-chip">${escapeHtml(profile.opposite)}</div>
    </article>
  `;
}

function createStrengthCard(profile) {
  return `
    <article class="glass-card detail-card">
      <span class="detail-icon">✦</span>
      <h3>Güçlü ve Gölge Yönler</h3>
      <p class="detail-label">Güçlü taraflar</p>
      <div class="chip-list positive">${profile.strengths.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
      <p class="detail-label">Dengelemek gerekenler</p>
      <div class="chip-list challenging">${profile.shadows.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
    </article>
  `;
}

function createNumerologyCard(numerology) {
  const items = [
    ["Yaşam Yolu", numerology.lifePath],
    ["Doğum Günü", numerology.birthday],
    ["İfade / Kader", numerology.expression],
    ["Ruh Arzusu", numerology.soulUrge],
    ["Kişilik", numerology.personality],
    [`${numerology.year} Kişisel Yılı`, numerology.personalYear]
  ];

  return `
    <article class="glass-card mystic-card numerology-card">
      <div class="mystic-card-heading"><span>∞</span><div><p class="mini-label">NUMEROLOJİ</p><h3>Sayıların kişisel temaları</h3></div></div>
      <div class="numerology-grid">
        ${items.map(([label, item]) => `
          <div class="number-item"><span>${item.number}</span><div><small>${escapeHtml(label)}</small><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.text)}</p></div></div>
        `).join("")}
      </div>
    </article>
  `;
}

function createYildiznameCard(yildizname) {
  return `
    <article class="glass-card mystic-card yildizname-card">
      <div class="mystic-card-heading"><span>✧</span><div><p class="mini-label">YILDIZNAME</p><h3>${escapeHtml(yildizname.starName)}</h3></div></div>
      <div class="star-number-orbit"><span>${yildizname.starNumber}</span><small>Yıldız sayısı</small></div>
      <p class="star-main-text">${escapeHtml(yildizname.starText)}</p>
      <div class="star-facts">
        <div><small>Doğduğun gün</small><strong>${escapeHtml(yildizname.birthDay)}</strong></div>
        <div><small>Gün gezegeni</small><strong>${escapeHtml(yildizname.dayPlanet)}</strong></div>
        <div><small>Burç yöneticisi</small><strong>${escapeHtml(yildizname.signRuler)}</strong></div>
      </div>
      <p class="star-focus">${escapeHtml(yildizname.focus)}</p>
      <p class="tiny-note">${yildizname.motherNameUsed ? "Anne adı hesaplamaya dahil edildi." : "Anne adı girilmediği için ad ve doğum bilgileriyle sembolik yorum oluşturuldu."}</p>
    </article>
  `;
}

function renderPlanetTable(planets, midheaven) {
  const table = document.getElementById("planetTable");
  const rows = [...planets, { ...midheaven, house: 10, houseMeaning: "Kariyer, hedefler, toplumdaki yer ve görünür başarı", retrograde: false }];

  table.innerHTML = rows.map((planet) => {
    const interpretation = planet.interpretation || `${planet.name}, ${planet.sign} burcunda kariyer ve görünürlük alanına kendine özgü bir ifade katar.`;
    const houseText = planet.houseMeaning || "Bu gösterge haritadaki bulunduğu yaşam alanını belirginleştirir.";
    const placementText = `${planet.signSymbol} ${planet.sign} ${planet.degree}${planet.house ? ` • ${planet.house}. Ev` : ""}${planet.retrograde ? " • Retro" : ""}`;

    return `
      <article
        class="planet-row explanatory-planet-row"
        tabindex="0"
        aria-label="${escapeHtml(planet.name)} yerleşimi: ${escapeHtml(placementText)}. Ayrıntıyı görmek için üzerine gelin veya odaklanın."
      >
        <div class="planet-row-head">
          <span class="planet-symbol">${escapeHtml(planet.symbol)}</span>
          <div class="planet-name">
            <strong>${escapeHtml(planet.name)}</strong>
            <small>${escapeHtml(planet.meaning || "Kariyer ve görünürlük")}</small>
          </div>
          <div class="planet-position">
            <strong>${escapeHtml(planet.signSymbol)} ${escapeHtml(planet.sign)}</strong>
            <small>${escapeHtml(planet.degree)}${planet.house ? ` • ${planet.house}. Ev` : ""}${planet.retrograde ? " • Retro" : ""}</small>
          </div>
          <span class="planet-info-hint" aria-hidden="true">i</span>
        </div>

        <div class="planet-hover-card" role="tooltip">
          <div class="planet-tooltip-heading">
            <span>${escapeHtml(planet.symbol)}</span>
            <div>
              <small>${escapeHtml(planet.name)} ${escapeHtml(planet.sign)} burcunda</small>
              <strong>Bu yerleşim ne anlatıyor?</strong>
            </div>
          </div>
          <p>${escapeHtml(interpretation)}</p>
          <div class="planet-tooltip-house">
            <span>${planet.house ? `${planet.house}. Ev` : "Harita noktası"}</span>
            <p>${escapeHtml(houseText)}</p>
          </div>
        </div>
      </article>`;
  }).join("");
}

function renderCompatibility(data) {
  compatibilityResult.innerHTML = `
    <div class="glass-card compatibility-summary-card">
      <div class="compatibility-score-wrap">
        <div class="score-ring" style="--score:${data.score}"><span>%${data.score}</span><small>Genel uyum</small></div>
        <div><p class="mini-label">İLİŞKİ ANALİZİ</p><h3>${escapeHtml(data.level)}</h3><p>${escapeHtml(data.summary)}</p></div>
      </div>
      <div class="placement-comparison">
        ${createPersonPlacementColumn(data.placements.personA)}
        <div class="comparison-heart">♡</div>
        ${createPersonPlacementColumn(data.placements.personB)}
      </div>
    </div>

    <div class="compatibility-breakdown-grid">
      ${data.breakdown.map((item) => `
        <article class="glass-card compatibility-metric">
          <div><span>${escapeHtml(item.title)}</span><strong>%${item.score}</strong></div>
          <div class="metric-bar"><i style="width:${item.score}%"></i></div>
          <p>${escapeHtml(item.text)}</p>
        </article>
      `).join("")}
    </div>

    <div class="compatibility-notes-grid">
      <article class="glass-card"><p class="mini-label">GÜÇLÜ ALANLAR</p><h3>İlişkiyi akıtan temalar</h3><ul>${data.strengths.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></article>
      <article class="glass-card"><p class="mini-label">EMEK İSTEYEN ALANLAR</p><h3>Bilerek yönetilmesi gerekenler</h3><ul>${data.challenges.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></article>
    </div>
    <p class="result-source-note">Uyum puanı kesin ilişki sonucu değildir; temel astrolojik göstergelerin sembolik karşılaştırmasıdır.</p>
  `;

  compatibilityResult.classList.remove("hidden");
  compatibilityResult.scrollIntoView({ behavior: "smooth", block: "start" });
}

function createPersonPlacementColumn(person) {
  const placements = [
    ["Güneş", person.sun],
    ["Ay", person.moon],
    ["Yükselen", person.rising],
    ["Venüs", person.venus],
    ["Mars", person.mars]
  ];

  return `
    <div class="person-placement-column">
      <h4>${escapeHtml(person.name)}</h4>
      ${placements.map(([label, placement]) => `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(placement.signSymbol)} ${escapeHtml(placement.sign)}</strong></div>`).join("")}
    </div>
  `;
}

function renderChart(chart) {
  const wrap = document.getElementById("chartSvgWrap");
  const size = 640;
  const center = size / 2;
  const asc = chart.ascendantLongitude;
  const majorPlanetKeys = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
  const planets = chart.planets.filter((planet) => majorPlanetKeys.includes(planet.key));

  const toAngle = (longitude) => 180 - (longitude - asc);
  const point = (radius, longitude) => {
    const radians = toAngle(longitude) * Math.PI / 180;
    return { x: center + Math.cos(radians) * radius, y: center + Math.sin(radians) * radius };
  };

  const sectorLines = Array.from({ length: 12 }, (_, index) => {
    const p1 = point(220, index * 30);
    const p2 = point(294, index * 30);
    return `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="zodiac-sector-line" />`;
  }).join("");

  const signs = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  const signLabels = signs.map((symbol, index) => {
    const p = point(258, index * 30 + 15);
    return `<text x="${p.x}" y="${p.y}" class="zodiac-label">${symbol}</text>`;
  }).join("");

  const houseLines = chart.houses.map((house) => {
    const p1 = point(78, house.longitude);
    const p2 = point(220, house.longitude);
    return `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="house-line ${[1, 4, 7, 10].includes(house.id) ? "major-house-line" : ""}" />`;
  }).join("");

  const houseLabels = chart.houses.map((house) => {
    const nextHouse = chart.houses[house.id % 12];
    let start = house.longitude;
    let end = nextHouse.longitude;
    if (end <= start) end += 360;
    const p = point(104, ((start + end) / 2) % 360);
    return `<text x="${p.x}" y="${p.y}" class="house-label">${house.id}</text>`;
  }).join("");

  const planetPoints = Object.fromEntries(planets.map((planet) => [planet.key, point(158, planet.longitude)]));
  const aspectLines = chart.aspects
    .filter((aspect) => planetPoints[aspect.point1Key] && planetPoints[aspect.point2Key])
    .map((aspect) => {
      const p1 = planetPoints[aspect.point1Key];
      const p2 = planetPoints[aspect.point2Key];
      return `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="aspect-svg-line" style="stroke:${aspectColors[aspect.type] || "#a988ff"}" />`;
    }).join("");

  const occupied = [];
  const planetLabels = planets.map((planet, index) => {
    let radius = 174 + (index % 3) * 16;
    let p = point(radius, planet.longitude);
    for (const previous of occupied) {
      if (Math.hypot(previous.x - p.x, previous.y - p.y) < 33) {
        radius += 24;
        p = point(radius, planet.longitude);
      }
    }
    occupied.push(p);
    return `<g class="planet-marker"><circle cx="${p.x}" cy="${p.y}" r="17"></circle><text x="${p.x}" y="${p.y}" class="planet-glyph">${escapeHtml(planet.symbol)}</text><title>${escapeHtml(planet.name)}: ${escapeHtml(planet.sign)} ${escapeHtml(planet.degree)}</title></g>`;
  }).join("");

  const ascPoint = point(304, asc);
  const descPoint = point(304, (asc + 180) % 360);
  const mcHouse = chart.houses.find((house) => house.id === 10);
  const mcPoint = point(304, mcHouse.longitude);

  wrap.innerHTML = `
    <svg class="birth-chart-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Astrolojik doğum haritası">
      <defs>
        <radialGradient id="chartCore" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#24104f" stop-opacity="0.96" /><stop offset="100%" stop-color="#0b061d" stop-opacity="0.8" /></radialGradient>
        <filter id="planetGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="${center}" cy="${center}" r="304" class="chart-outer" />
      <circle cx="${center}" cy="${center}" r="294" class="chart-ring" />
      <circle cx="${center}" cy="${center}" r="220" class="chart-ring inner" />
      <circle cx="${center}" cy="${center}" r="78" fill="url(#chartCore)" class="chart-core-circle" />
      ${sectorLines}${signLabels}${houseLines}${houseLabels}${aspectLines}${planetLabels}
      <text x="${center}" y="${center - 6}" class="chart-center-title">ASTRONAZ</text>
      <text x="${center}" y="${center + 18}" class="chart-center-subtitle">DOĞUM HARİTASI</text>
      <text x="${ascPoint.x}" y="${ascPoint.y}" class="angle-label">ASC</text>
      <text x="${descPoint.x}" y="${descPoint.y}" class="angle-label">DSC</text>
      <text x="${mcPoint.x}" y="${mcPoint.y}" class="angle-label">MC</text>
    </svg>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
