let lastAnalyzedUrl = "";

// Helper: Grab ONLY the main product's gallery photos (ignores "Related Ads" thumbnails)
async function inspectListingPhotos() {
  const galleryImgs = Array.from(
    document.querySelectorAll('[data-aut-id="imageGallery"] img, [data-aut-id="carousel"] img')
  ).filter((el) => el.naturalWidth > 150 && el.naturalHeight > 150);

  // Fallback if OLX changes gallery attribute names
  const imgs =
    galleryImgs.length > 0
      ? galleryImgs
      : Array.from(document.querySelectorAll("main img")).filter(
          (el) => el.naturalWidth > 250 && el.naturalHeight > 250 && !el.src.includes("chrome-extension://")
        );

  const photoCount = imgs.length;
  const mainImg = imgs[0] || null;
  let photoPenalty = 0;
  let photoNote = "";

  if (photoCount === 0) {
    photoPenalty += 30;
    photoNote = "No real product photos";
  } else if (photoCount === 1) {
    photoPenalty += 12;
    photoNote = "Only 1 photo uploaded";
  }

  // Flag tall phone-screenshot aspect ratios (e.g., 9:19 screenshots)
  if (mainImg && mainImg.naturalHeight / mainImg.naturalWidth > 1.75) {
    photoPenalty += 20;
    photoNote = "Photo looks like a phone screenshot";
  }

  let imageInput = null;
  if (mainImg && mainImg.src) {
    try {
      const res = await fetch(mainImg.src);
      if (res.ok) imageInput = await res.blob();
    } catch (e) {
      // Fallback to passing the image element directly if fetch is blocked
      imageInput = mainImg;
    }
  }

  return { photoCount, photoPenalty, photoNote, imageInput };
}

function formatBannerText(score, reason, reports) {
  return score === 100
    ? `100% SCAM! (${reason}) | Flags: ${reports}`
    : `AI Suspect: ${score}% (${reason}) | Flags: ${reports}`;
}

async function checkAndRunOnProductPage() {
  const currentUrl = location.href;

  // 1. ONLY run on individual product pages ("/item/")
  if (!currentUrl.includes("/item/")) {
    const existingBanner = document.getElementById("tfp-banner");
    if (existingBanner) existingBanner.remove();
    lastAnalyzedUrl = "";
    return;
  }

  if (currentUrl === lastAnalyzedUrl && document.getElementById("tfp-banner")) {
    return;
  }
  lastAnalyzedUrl = currentUrl;

  const oldBanner = document.getElementById("tfp-banner");
  if (oldBanner) oldBanner.remove();

  // 2. Grab ONLY this product's title, price, and description
  const title =
    document.querySelector('[data-aut-id="itemTitle"]')?.innerText?.trim() ||
    document.querySelector("h1")?.innerText?.trim() ||
    "";
  const priceText = document.querySelector('[data-aut-id="itemPrice"]')?.innerText?.trim() || "";
  const description = document.querySelector('[data-aut-id="itemDescriptionContent"]')?.innerText?.trim() || "";

  if (!title && !priceText) {
    lastAnalyzedUrl = "";
    return;
  }

  // Create banner in "Scanning..." state
  const banner = document.createElement("div");
  banner.id = "tfp-banner";

  const img = document.createElement("img");
  img.src = chrome.runtime.getURL("assets/pan-caution.png");

  const label = document.createElement("span");
  const storageKey = "tfp_reports_" + location.pathname;
  let reports = Number(localStorage.getItem(storageKey) || 0);
  label.innerText = "AI Pan is inspecting text & photos...";

  const reportBtn = document.createElement("button");
  reportBtn.id = "tfp-report-btn";
  reportBtn.innerText = "Whack Scam";

  banner.appendChild(img);
  banner.appendChild(label);
  banner.appendChild(reportBtn);
  document.body.appendChild(banner);

  // Inspect photos
  const { photoCount, photoPenalty, photoNote, imageInput } = await inspectListingPhotos();

  let score = 12;
  let reason = "Text & photos look normal";

  // 3. Try Real Local Multimodal AI (Gemini Nano)
  try {
    if ("LanguageModel" in self) {
      const session = await LanguageModel.create({
        expectedInputs: [{ type: "text" }, { type: "image" }],
        systemPrompt:
          "You are a second-hand marketplace fraud detector in India. Inspect BOTH the listing photo and text. Flag stock/catalog photos, QR codes, phone screenshots, mismatched items, or scam scripts. Return ONLY valid JSON: {\"score\": 85, \"reason\": \"Stock catalog photo + unrealistic price\"}."
      });

      const promptContent = [
        {
          type: "text",
          value: `Title: ${title}\nPrice: ${priceText}\nPhoto count: ${photoCount}\nDescription: ${description}`
        }
      ];

      if (imageInput) {
        promptContent.push({ type: "image", value: imageInput });
      }

      const rawReply = await session.prompt([{ role: "user", content: promptContent }]);
      const cleanJson = rawReply.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleanJson);

      score = Math.min(95, Math.max(0, Number(parsed.score) || 15));
      reason = parsed.reason || "AI photo & text scan complete";
    } else {
      throw new Error("Multimodal AI not enabled");
    }
  } catch (err) {
    // 4. Smart Context + Photo Forensics Fallback
    score += photoPenalty;
    if (photoNote) reason = photoNote;

    const sellerText = `${title} ${description}`.toLowerCase();
    const priceNum = Number(priceText.replace(/[^0-9]/g, ""));

    const highRiskPhrases = ["scan qr", "token", "advance", "courier", "army", "cisf", "transfer", "whatsapp"];
    highRiskPhrases.forEach((p) => {
      if (sellerText.includes(p)) {
        score += 25;
        reason = `Mentions "${p}"`;
      }
    });

    if ((sellerText.includes("iphone") || sellerText.includes("macbook")) && priceNum > 0 && priceNum < 10000) {
      score = 95;
      reason = "Unrealistic price for device";
    }
    if (score > 95) score = 95;
  }

  // Stop if user navigated back to main page while AI was still thinking
  if (location.href !== currentUrl) {
    banner.remove();
    return;
  }

  if (reports >= 5) {
    score = 100;
    reason = "5+ Community Scam Reports";
  }

  // Pick matching cartoon frying pan PNG
  let panImage = "assets/pan-safe.png";
  let borderColor = "#2ecc71";

  if (score === 100) {
    panImage = "assets/pan-100.png";
    borderColor = "#b30000";
    banner.classList.add("tfp-100-alert");
  } else if (score >= 65) {
    panImage = "assets/pan-scam.png";
    borderColor = "#e74c3c";
  } else if (score >= 30) {
    panImage = "assets/pan-caution.png";
    borderColor = "#f1c40f";
  }

  img.src = chrome.runtime.getURL(panImage);
  banner.style.borderColor = borderColor;
  label.innerText = formatBannerText(score, reason, reports);

  reportBtn.onclick = () => {
    reports += 1;
    localStorage.setItem(storageKey, reports);
    if (reports >= 5) {
      score = 100;
      reason = "5+ Community Scam Reports";
      img.src = chrome.runtime.getURL("assets/pan-100.png");
      banner.style.borderColor = "#b30000";
      banner.classList.add("tfp-100-alert");
    }
    label.innerText = formatBannerText(score, reason, reports);
    reportBtn.innerText = "Whacked!";
    reportBtn.disabled = true;
  };
}

setInterval(checkAndRunOnProductPage, 1500);
