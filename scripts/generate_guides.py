#!/usr/bin/env python3
"""Generate crawlable bilingual study pages and the public sitemap."""

import html
import json
import re
import unicodedata
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
BASE_URL = "https://testforuhs.com"
ADSENSE_CLIENT = "ca-pub-4210272281940886"
ADSENSE_SCRIPT = (
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/'
    f'adsbygoogle.js?client={ADSENSE_CLIENT}" crossorigin="anonymous"></script>'
)
COMMON_STUDY_EN = (
    "Review this outline alongside your current course notes. Draw a concept map, "
    "explain the main ideas in your own words, and use practice questions to find "
    "gaps. Confirm detailed or changing information with your lecturer and official materials."
)
COMMON_STUDY_KM = (
    "រំលឹកសេចក្តីសង្ខេបនេះជាមួយកំណត់ត្រាមេរៀនបច្ចុប្បន្ន។ គូរផែនទីគំនិត "
    "ពន្យល់គំនិតសំខាន់ៗដោយពាក្យរបស់អ្នក ហើយប្រើសំណួរអនុវត្តដើម្បីរកចន្លោះចំណេះដឹង។ "
    "ផ្ទៀងផ្ទាត់ព័ត៌មានលម្អិត ឬព័ត៌មានដែលអាចផ្លាស់ប្តូរជាមួយគ្រូ និងឯកសារផ្លូវការ។"
)
SUBJECT_TITLES = {
    "ANATOMIE": ("Anatomy", "កាយវិភាគសាស្ត្រ"),
    "PHYSIOLOGIE": ("Physiology", "សរីរវិទ្យា"),
    "HISTOLOGIE": ("Histology", "ជាលិកាវិទ្យា"),
    "TP-ANATOMIE": ("Practical Anatomy", "កាយវិភាគសាស្ត្រអនុវត្ត"),
    "TP-HISTOLOGIE": ("Practical Histology", "ជាលិកាវិទ្យាអនុវត្ត"),
    "BIOCHIMIE": ("Biochemistry", "ជីវគីមីវិទ្យា"),
    "BIOPHYSIQUE": ("Biophysics", "ជីវរូបវិទ្យា"),
    "SÉMIOLOGIE": ("Semiology", "សេមីអូឡូស៊ី"),
    "SANTÉ-PUBLIQUE": ("Public Health", "សុខភាពសាធារណៈ"),
    "PHYSIOPATHOLOGIE": ("Pathophysiology", "រោគសរីរវិទ្យា"),
    "IMMUNOLOGIE": ("Immunology", "ភាពស៊ាំវិទ្យា"),
    "MICROBIOLOGIE": ("Microbiology", "មីក្រូជីវវិទ្យា"),
    "PATHOLOGIE-CHIRURGIE": ("Surgical Pathology", "រោគវិទ្យាវះកាត់"),
    "ANAPATHOLOGIE": ("Anatomic Pathology", "រោគវិទ្យាកាយវិភាគ"),
}


def read_json(path):
    with path.open(encoding="utf-8") as source:
        return json.load(source)


def slugify(value):
    normalized = unicodedata.normalize("NFKD", value)
    ascii_value = normalized.encode("ascii", "ignore").decode("ascii")
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", ascii_value.lower())).strip("-")


def escape(value):
    return html.escape(value, quote=True)


def guide_card(title, content):
    return (
        '<section class="info-card guide-content-card">'
        f'<h3>{escape(title)}</h3>{content}</section>'
    )


def language_toggle(en_title, km_title, en_content, km_content):
    return f"""
    <section data-guide-copy="en" lang="en">
      <h1>{escape(en_title)}</h1>
      <div class="guide-language-toggle" role="group" aria-label="Choose guide language">
        <button type="button" data-guide-language="en" aria-pressed="true">English</button>
        <button type="button" data-guide-language="km" aria-pressed="false" lang="km">ខ្មែរ</button>
      </div>
      {en_content}
    </section>
    <section data-guide-copy="km" lang="km" hidden>
      <h1>{escape(km_title)}</h1>
      <div class="guide-language-toggle" role="group" aria-label="Choose guide language">
        <button type="button" data-guide-language="en" aria-pressed="false">English</button>
        <button type="button" data-guide-language="km" aria-pressed="true" lang="km">ខ្មែរ</button>
      </div>
      {km_content}
    </section>
    <script>
      const initialLanguage = localStorage.getItem('app_language') === 'km' ? 'km' : 'en';
      document.documentElement.lang = initialLanguage;
      document.querySelectorAll('[data-guide-language]').forEach((button) => {{
        button.setAttribute('aria-pressed', String(button.dataset.guideLanguage === initialLanguage));
      }});
      document.querySelectorAll('[data-guide-copy]').forEach((section) => {{
        section.hidden = section.dataset.guideCopy !== initialLanguage;
      }});
      document.querySelectorAll('[data-guide-language]').forEach((button) => {{
        button.addEventListener('click', () => {{
          const language = button.dataset.guideLanguage;
          document.documentElement.lang = language;
          document.querySelectorAll('[data-guide-language]').forEach((item) => {{
            item.setAttribute('aria-pressed', String(item.dataset.guideLanguage === language));
          }});
          document.querySelectorAll('[data-guide-copy]').forEach((section) => {{
            section.hidden = section.dataset.guideCopy !== language;
          }});
        }});
      }});
    </script>
    """


def page_html(title, description, canonical_path, content):
    title = escape(title)
    description = escape(description)
    canonical_url = f"{BASE_URL}{canonical_path}"
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  {ADSENSE_SCRIPT}
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <link rel="canonical" href="{canonical_url}">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/logo-192.png">
  <script src="/design-bootstrap.js"></script>
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/new-dashboard.css">
  <link rel="stylesheet" href="/design-foundation.css">
  <link rel="stylesheet" href="/guides.css">
  <script src="/assets/lucide.js"></script>
</head>
<body>
  <div class="app-container">
    <nav class="main-navbar">
      <button class="dashboard-menu-toggle" type="button" aria-label="Open navigation menu" aria-expanded="false">
        <i data-lucide="menu" style="width: 20px; height: 20px;"></i>
      </button>
      <div class="nav-links">
        <a href="/" class="nav-item" data-i18n="nav_home">HOME</a>
        <a href="/about" class="nav-item" data-i18n="nav_about">ABOUT</a>
        <a href="/contact" class="nav-item" data-i18n="nav_contact">CONTACT US</a>
        <a href="/games" class="nav-item" data-i18n="nav_games">GAMES</a>
        <a href="/account" class="nav-item" data-i18n="nav_account">MY ACCOUNT</a>
        <button id="nav-donate-btn" class="nav-item" data-i18n="nav_donate"
          style="color: #f59e0b; font-weight: 700; background: none; border: none; cursor: pointer; display: flex; align-items: center; gap: 0.35rem;">
          <i data-lucide="coffee" style="width: 18px; height: 18px;"></i> Support Us
        </button>
      </div>
      <div class="nav-controls" style="display: flex; gap: 0.5rem; align-items: center;">
        <select id="language-select" class="lang-select">
          <option value="en">English</option>
          <option value="km">ភាសាខ្មែរ</option>
        </select>
        <button id="theme-toggle-btn" class="theme-btn" style="display: flex; align-items: center; gap: 0.35rem;">
          <i data-lucide="moon" style="width: 16px; height: 16px;"></i> Dark
        </button>
      </div>
    </nav>
    <main class="screen guide-page">
    {content}
    <p class="guide-disclaimer">These guides support revision and do not replace official course materials or instruction.</p>
    </main>
    <footer class="main-footer guide-site-footer"
      style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); text-align: center; font-size: 0.85rem; color: var(--text-sub);">
      <p>© 2026 TestforUHS. All rights reserved.</p>
      <div class="guide-footer-links" style="display: flex; justify-content: center; gap: 1rem; flex-wrap: wrap; margin-top: 0.5rem;">
        <a href="/about">About Us</a> |
        <a href="/contact">Contact Us</a> |
        <a href="/privacy">Privacy Policy</a> |
        <a href="/terms">Terms of Service</a>
      </div>
    </footer>
  </div>
  <div id="donate-modal" class="modal-overlay hidden" role="presentation">
    <div class="modal-card donate-card-wide" role="dialog" aria-modal="true" aria-labelledby="donate-modal-title"
      aria-describedby="donate-modal-desc">
      <button id="close-donate-btn" class="modal-close-icon" type="button" aria-label="Close support dialog">&times;</button>
      <div class="donate-header">
        <div class="donate-icon" aria-hidden="true"><i data-lucide="heart-handshake"></i></div>
        <div>
          <h2 id="donate-modal-title" data-i18n="donate_modal_title">Support testforuhs.com</h2>
          <p id="donate-modal-desc" data-i18n="donate_modal_desc">Your donations help keep the platform free, maintain servers, and add new study features!</p>
        </div>
      </div>
      <div class="donate-grid">
        <div class="donate-info">
          <p class="donate-tagline" data-i18n="donate_tagline">Every little bit is greatly appreciated! Thank you for your support</p>
          <h3 class="donate-cta" data-i18n="donate_cta">You may donate through our KHQR here.</h3>
        </div>
        <div class="donate-qr-wrapper"><img src="/assets/khqr.png" alt="KHQR donation code" class="khqr-card-img"></div>
      </div>
      <div class="donate-footer">
        <button id="bottom-close-donate-btn" class="btn secondary-btn donate-close-btn" type="button"
          data-i18n="btn_close">Close</button>
      </div>
    </div>
  </div>
  <script src="/storage.js"></script>
  <script src="/translations.js"></script>
  <script src="/shared.js"></script>
</body>
</html>
"""
    return "\n".join(line.rstrip() for line in html.splitlines()) + "\n"


def generate_subject_pages(manifest, content):
    paths = []
    seen_routes = set()
    for year, semesters in manifest["MED"].items():
        for semester, subjects in semesters.items():
            for subject, professors in subjects.items():
                if not professors:
                    continue
                key = f"{year}|{subject}"
                if key not in content:
                    raise ValueError(f"Missing English/Khmer guide content for {key}")
                if subject not in SUBJECT_TITLES:
                    raise ValueError(f"Missing translated title for {subject}")
                english_title, khmer_title = SUBJECT_TITLES[subject]
                slug = slugify(subject)
                route = f"/med/year-{year}/{slug}/"
                if route in seen_routes:
                    raise ValueError(f"Multiple subjects map to the same guide URL: {route}")
                seen_routes.add(route)
                destination = ROOT / route.lstrip("/") / "index.html"
                key_topics = content[key]
                en_body = "".join((
                    f'<p class="guide-subtitle">{escape("A concise introduction to support your course revision.")}</p>',
                    guide_card("What this subject covers", f'<p>{escape(key_topics["en"])}</p>'),
                    guide_card("How to study it", f'<p>{escape(COMMON_STUDY_EN)}</p>'),
                ))
                km_body = "".join((
                    f'<p class="guide-subtitle" lang="km">{escape("សេចក្តីណែនាំខ្លីៗដើម្បីជួយដល់ការរំលឹកមេរៀនរបស់អ្នក។")}</p>',
                    guide_card("មុខវិជ្ជានេះសិក្សាអំពីអ្វី", f'<p>{escape(key_topics["km"])}</p>'),
                    guide_card("របៀបសិក្សា", f'<p>{escape(COMMON_STUDY_KM)}</p>'),
                ))
                content_html = language_toggle(
                    f"MED Year {year} {english_title} Study Guide",
                    f"មេរៀនសង្ខេប {khmer_title} MED ឆ្នាំទី {year}",
                    en_body,
                    km_body,
                )
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_text(
                    page_html(
                        f"{english_title} - MED Year {year} Study Guide | TestforUHS",
                        key_topics["en"],
                        route,
                        content_html,
                    ),
                    encoding="utf-8",
                )
                paths.append(route)
    return paths


def generate_catalog_page(manifest, prep_guides):
    def localized_links(language):
        subject_groups = []
        for year, semesters in manifest["MED"].items():
            links = []
            for subjects in semesters.values():
                for subject, professors in subjects.items():
                    if not professors:
                        continue
                    title = SUBJECT_TITLES[subject][0 if language == "en" else 1]
                    route = f"/med/year-{year}/{slugify(subject)}/"
                    links.append(f'<li><a href="{route}">{escape(title)}</a></li>')
            if links:
                year_title = f"MED Year {year}" if language == "en" else f"MED ឆ្នាំទី {year}"
                subject_groups.append(guide_card(year_title, f'<ul>{"".join(links)}</ul>'))
        prep_links = "".join(
            f'<li><a href="/study-guides/{slugify(guide["slug"])}/">'
            f'{escape(guide["title"][language])}</a></li>'
            for guide in prep_guides
        )
        prep_title = "Exam preparation" if language == "en" else "ការត្រៀមប្រឡង"
        subject_groups.append(guide_card(prep_title, f'<ul>{prep_links}</ul>'))
        return "".join(subject_groups)

    content = language_toggle(
        "Medical Study Guides",
        "មេរៀនសង្ខេបវេជ្ជសាស្ត្រ",
        '<p class="guide-subtitle">Subject introductions and practical exam-preparation guides for medical students.</p>'
        + localized_links("en"),
        '<p class="guide-subtitle" lang="km">សេចក្តីណែនាំអំពីមុខវិជ្ជា និងមគ្គុទ្ទេសក៍ត្រៀមប្រឡងសម្រាប់និស្សិតវេជ្ជសាស្ត្រ។</p>'
        + localized_links("km"),
    )
    destination = ROOT / "study-guides/index.html"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(
        page_html(
            "Medical Study Guides | TestforUHS",
            "Bilingual medical subject summaries and practical UHS exam-preparation guides.",
            "/study-guides/",
            content,
        ),
        encoding="utf-8",
    )


def generate_prep_pages(prep_guides):
    paths = []
    for guide in prep_guides:
        route = f'/study-guides/{slugify(guide["slug"])}/'
        destination = ROOT / route.lstrip("/") / "index.html"
        en_sections = (
            f'<p class="guide-subtitle">{escape(guide["description"]["en"])}</p>'
            + "".join(
                guide_card(section["title"]["en"], f'<p>{escape(section["text"]["en"])}</p>')
                for section in guide["sections"]
            )
        )
        km_sections = (
            f'<p class="guide-subtitle" lang="km">{escape(guide["description"]["km"])}</p>'
            + "".join(
                guide_card(section["title"]["km"], f'<p>{escape(section["text"]["km"])}</p>')
                for section in guide["sections"]
            )
        )
        content_html = language_toggle(
            guide["title"]["en"],
            guide["title"]["km"],
            en_sections,
            km_sections,
        )
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(
            page_html(
                f'{guide["title"]["en"]} | TestforUHS',
                guide["description"]["en"],
                route,
                content_html,
            ),
            encoding="utf-8",
        )
        paths.append(route)
    return paths


def write_sitemap(paths):
    fixed_paths = ["/", "/about", "/contact", "/privacy", "/terms"]
    unique_paths = sorted(set(fixed_paths + paths))
    urls = "\n".join(f"  <url><loc>{BASE_URL}{path}</loc></url>" for path in unique_paths)
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}\n"
        "</urlset>\n"
    )
    (ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")


def main():
    manifest = read_json(ROOT / "data/manifest.json")
    subject_content = read_json(ROOT / "data/guide-content.json")
    prep_guides = read_json(ROOT / "data/prep-guides.json")
    subject_paths = generate_subject_pages(manifest, subject_content)
    prep_paths = generate_prep_pages(prep_guides)
    generate_catalog_page(manifest, prep_guides)
    write_sitemap(subject_paths + prep_paths + ["/study-guides/"])
    print(f"Generated {len(subject_paths)} subject guides and {len(prep_paths)} exam-prep guides.")


if __name__ == "__main__":
    main()
