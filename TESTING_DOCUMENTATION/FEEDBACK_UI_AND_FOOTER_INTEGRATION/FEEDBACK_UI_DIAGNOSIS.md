# NutanCollegeCMS — Feedback UI Diagnosis

- **Root Cause:** `PublicFeedbackPage.jsx` used `.public-about-page` without `.without-sidebar`, causing `.public-main.public-about-page` to apply a 2-column grid (`280px` left sidebar + content) and leaving the form compressed on the left.
- **Footer:** `PublicFooter.jsx` `.public-footer-bottom` only rendered the copyright text and MPSeDC link without a `Feedback` link.
