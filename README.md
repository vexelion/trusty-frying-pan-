# trusty-frying-pan-
🍳 Trusty Frying Pan

"I'll use my trusty frying pan... as a scam-detecting pan!"
Hi! I'm a 10th grader, and this is the very first thing I've ever built—put together in under 15 minutes with zero prior HTML/CSS experience, pure curiosity, and a lot of duct tape.
Trusty Frying Pan is a browser extension that automatically inspects individual second-hand listings on OLX using free on-device AI and community scam flags, slapping a custom cartoon frying pan badge right onto sketchy ads.
This is some thing i like todo but i dont have time for it so hopefully i get a new laptop and learn to code more than basic javascript (css and json was written using claude and copilot)  

Why Does This Exist?

Scrolling through second-hand listings means dodging "army transfer" stories, fake QR code traps, and ₹8,000 iPhone 15s. Instead of getting scammed, I made a frying pan whack suspicious listings for me.

 What It Actually Does (Somehow)

•  Automatic AI Suspect %: Wakes up only when you click an individual product (/item/) and uses Chrome's free built-in local AI + photo forensics to score the ad from 0% to 100%.
•  Custom Cartoon Pan Badges: Swaps between safe, suspicious, and a pulsing 100% SCAM ALERT pan depending on how sus the listing looks.
•  "Whack Scam" Button: Lets users flag sketchy listings right on the page.
•  ₹0 Cost: Runs 100% locally in the browser—no paid APIs, no servers, no subscriptions.

Built With

• Chrome Manifest V3 (manifest.json, content.js, styles.css)
• Chrome Built-in Multimodal AI (LanguageModel API) + fallback rules
• Custom Cartoon Pan PNGs

Try It Yourself (Developer Mode)

1. Download this repo.
2. Open chrome://extensions (or edge://extensions) and turn ON Developer mode.
3. Click Load unpacked and select the trusty-frying-pan folder.
4. Click into any individual item on olx.in and watch the pan work.

🙏 Help Me Improve This! (PRs & Issues Welcome)

Since this is my first project ever, the code is definitely rough around the edges! If you're a developer or just have cool ideas, please open an Issue or submit a Pull Request to help me make it better:
• [ ] Connect a free cloud database (like Supabase) so "Whack Scam" reports sync globally across all users
• [ ] Add support for Facebook Marketplace & other second-hand sites
• [ ] Improve the AI prompt & photo-checking accuracy
• [ ] Clean up my beginner JavaScript/CSS

👨‍💻 Made By

[Your Name / GitHub Handle] — 10th Grade Student & First-Time Builder
